package com.priyanshusharan.campusiq.ai.ask

import com.priyanshusharan.campusiq.ai.info
import com.priyanshusharan.campusiq.model.AiProvider

/** A request a provider refused, with the HTTP status and the reason it gave. */
internal class ProviderError(val status: Int, val detail: String = "") : Exception("HTTP $status")

/** An answer that came but can't be used, or that never came. */
internal class AnswerError(val problem: Problem, val isTimeout: Boolean = false) : Exception(problem.name)

/** The answer got stuck repeating itself. Asking someone else would only do the same again. */
internal class RepetitionError : Exception("The answer started repeating itself, so it was stopped. Nothing was saved. Try again in a new chat.")

internal enum class Problem { BUSY, LIMIT, CREDIT, KEY, MODEL, REQUEST, REFUSED, CUT, UNREACHABLE }

private val NO_CREDIT = Regex("credit balance|insufficient_quota|billing", RegexOption.IGNORE_CASE)

internal fun problemOf(error: Throwable): Problem = when (error) {
    is AnswerError -> error.problem
    is ProviderError -> when {
        error.status == 402 || NO_CREDIT.containsMatchIn(error.detail) -> Problem.CREDIT
        error.status == 429 -> Problem.LIMIT
        error.status == 401 || error.status == 403 -> Problem.KEY
        // Google answers 400 instead of 401 when a key is wrong.
        error.status == 400 && error.detail.contains("api key", ignoreCase = true) -> Problem.KEY
        error.status == 404 -> Problem.MODEL
        error.status >= 500 -> Problem.BUSY
        else -> Problem.REQUEST
    }
    else -> Problem.UNREACHABLE
}

internal fun explainProblem(provider: AiProvider, error: Throwable): String {
    val problem = problemOf(error)
    val name = provider.info.name
    if (provider == AiProvider.COMPUTER && (problem == Problem.UNREACHABLE || problem == Problem.BUSY)) return "Your computer can't be reached. Check its address and Wi-Fi, and that Ollama is running."
    return when (problem) {
        Problem.BUSY -> "$name is very busy right now."
        Problem.LIMIT -> "You reached your $name limit for now."
        Problem.CREDIT -> "Your $name account has no credit left."
        Problem.KEY -> "$name didn't accept your key."
        Problem.MODEL -> "Your $name key can't use this model. Pick another one in Settings."
        Problem.REQUEST -> "$name couldn't read this request."
        Problem.REFUSED -> "$name declined to answer this."
        Problem.CUT -> "The answer from $name was cut short."
        Problem.UNREACHABLE -> "$name can't be reached. Check your internet connection."
    }
}
