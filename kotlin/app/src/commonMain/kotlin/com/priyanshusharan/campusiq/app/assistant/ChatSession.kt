package com.priyanshusharan.campusiq.app.assistant

import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import com.priyanshusharan.campusiq.ai.ask.Moment
import com.priyanshusharan.campusiq.ai.ask.Progress
import com.priyanshusharan.campusiq.ai.changes.ActionDraft
import com.priyanshusharan.campusiq.ai.changes.ActionProblem
import com.priyanshusharan.campusiq.ai.chat.ChatMessage
import com.priyanshusharan.campusiq.ai.chat.Proposal
import com.priyanshusharan.campusiq.ai.chat.Question
import com.priyanshusharan.campusiq.ai.chat.SavedChat
import com.priyanshusharan.campusiq.ai.chat.openDraft
import com.priyanshusharan.campusiq.ai.chat.saveChat
import com.priyanshusharan.campusiq.ai.chat.toText
import com.priyanshusharan.campusiq.ai.chat.toTurn
import com.priyanshusharan.campusiq.app.shell.AppModel
import com.priyanshusharan.campusiq.model.newId
import com.priyanshusharan.campusiq.schedule.localNow
import kotlin.coroutines.cancellation.CancellationException
import kotlin.time.Clock
import kotlinx.coroutines.Job

/** One conversation with the assistant. */
@Stable
class ChatSession(private val app: AppModel) {
    private var chatId = newId()
    private var request: Job? = null

    var messages by mutableStateOf(emptyList<ChatMessage>())
        private set
    var isAnswering by mutableStateOf(false)
        private set

    /** Whether the student lets the assistant prepare changes in this chat. */
    var canChangeData by mutableStateOf(false)

    /** The answer whose changes should be shown as soon as the chat is in view. */
    var toReview by mutableStateOf<String?>(null)

    fun send(question: Question) = ask(question, messages)

    /** Asks the question of the last answer again, in place of that answer. */
    fun retry() {
        messages.lastOrNull()?.question?.let { ask(it, messages.dropLast(2)) }
    }

    fun stop() {
        val running = request ?: return
        request = null
        running.cancel()
        isAnswering = false
        messages = messages.map { if (it.isPending) it.copy(status = null, hasFailed = true, notice = "Stopped before the end.") else it }
        save()
    }

    fun startNew() = show(newId(), emptyList())
    fun open(chat: SavedChat) = show(chat.id, chat.messages)

    private fun show(id: String, next: List<ChatMessage>) {
        stop()
        chatId = id
        messages = next
        toReview = null
    }

    private fun save() = app.change { it.saveChat(chatId, messages, Clock.System.now()) }

    private fun update(id: String, change: (ChatMessage) -> ChatMessage) {
        messages = messages.map { if (it.id == id) change(it) else it }
    }

    private fun ask(question: Question, history: List<ChatMessage>) {
        if (request != null) return
        val asked = history + ChatMessage(newId(), isUser = true, question.text.trim(), question.photo)
        messages = asked
        // The question is safe even if the app closes before the answer is there.
        save()
        val answer = ChatMessage(newId(), isUser = false, "", question = question, status = if (question.changes) "Preparing your changes…" else "Preparing your answer…")
        messages = asked + answer
        isAnswering = true
        request = app.launch {
            val done = try {
                finish(answer, question, history) { progress -> update(answer.id) { it.copy(content = progress.content, answerer = progress.answerer, status = progress.status) } }
            } catch (stopped: CancellationException) {
                throw stopped
            } catch (error: Exception) {
                answer.copy(status = null, hasFailed = true, content = (error as? ActionProblem)?.message ?: "No answer came back. Check your AI keys in Settings.")
            }
            request = null
            isAnswering = false
            update(answer.id) { done }
            save()
            if (done.proposal != null) toReview = answer.id
        }
    }

    private suspend fun finish(answer: ChatMessage, question: Question, history: List<ChatMessage>, onProgress: (Progress) -> Unit): ChatMessage {
        val text = question.toText()
        val turns = history.map { it.toTurn() }
        val moment = Moment(app.data, localNow())
        if (!question.changes) {
            val reply = app.assistant.ask(text, question.photo, turns, moment, onProgress)
            return answer.copy(content = reply.text, answerer = reply.answerer, notice = reply.notice, status = null, question = null)
        }
        val prepared = app.assistant.prepareChanges(text, question.photo, turns, openDraft(history, question), moment, onProgress)
        val hasChanges = prepared.draft.count > 0
        return answer.copy(
            content = prepared.draft.message.ifEmpty { if (hasChanges) "Your changes are ready to check." else "What would you like to change?" },
            answerer = prepared.answerer, notice = prepared.notice, status = null, question = null, proposal = if (hasChanges) Proposal(prepared.draft, isSaved = false) else null,
        )
    }

    fun draftOf(id: String): ActionDraft? = messages.find { it.id == id }?.proposal?.draft

    fun updateDraft(id: String, draft: ActionDraft) = setProposal(id, draft, isSaved = false)

    fun markSaved(id: String, draft: ActionDraft, summary: List<String>) = setProposal(id, draft, isSaved = true, "Saved:\n\n${summary.joinToString("\n") { "- $it" }}")

    fun markUndone(id: String, draft: ActionDraft) = setProposal(id, draft, isSaved = false, "Undone. Everything is as it was before.")

    private fun setProposal(id: String, draft: ActionDraft, isSaved: Boolean, content: String? = null) {
        update(id) { it.copy(proposal = Proposal(draft, isSaved), content = content ?: it.content) }
        save()
    }
}
