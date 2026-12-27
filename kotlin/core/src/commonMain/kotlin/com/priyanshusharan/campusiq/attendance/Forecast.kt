package com.priyanshusharan.campusiq.attendance

import com.priyanshusharan.campusiq.model.UNLIMITED
import com.priyanshusharan.campusiq.text.formatPercent
import com.priyanshusharan.campusiq.text.plainNumber

/** How an attendance situation is shown: as weather, and in one plain sentence. */
enum class Weather { CLEAR, CLOUDY, RAIN, UNKNOWN }

/** A headline and the line under it. */
data class Answer(val title: String, val detail: String)

/** At or below this many misses left, the forecast turns cloudy. */
private const val FEW_MISSES = 2

interface Outlook {
    val totalClasses: Int
    val percentage: Double
    val target: Double

    /** `UNLIMITED` when the target is 0. */
    val canMiss: Int

    /** `UNLIMITED` when the target can no longer be reached. */
    val needToAttend: Int
}

data class AttendanceOutlook(
    override val totalClasses: Int,
    override val percentage: Double,
    override val target: Double,
    override val canMiss: Int,
    override val needToAttend: Int,
) : Outlook

val Outlook.isBelowTarget: Boolean get() = percentage < target

val Outlook.weather: Weather
    get() = when {
        totalClasses == 0 -> Weather.UNKNOWN
        isBelowTarget -> Weather.RAIN
        canMiss <= FEW_MISSES -> Weather.CLOUDY
        else -> Weather.CLEAR
    }

/** Row-length status, such as "Can Miss 3 More" or "Attend the Next 4 Classes". */
fun describeOutlook(outlook: Outlook): String = with(outlook) {
    when {
        totalClasses == 0 -> "No Classes Yet"
        isBelowTarget && needToAttend == UNLIMITED -> "Can't Get Back to ${plainNumber(target)}%"
        isBelowTarget -> if (needToAttend == 1) "Attend the Next Class" else "Attend the Next $needToAttend Classes"
        canMiss == UNLIMITED -> "No Limit on Misses"
        canMiss == 0 -> "Can't Miss the Next One"
        else -> "Can Miss $canMiss More"
    }
}

/** The same status in a few words, to follow a room: "Room 202, Can Miss 3". */
fun describeOutlookBriefly(outlook: Outlook): String = with(outlook) {
    when {
        totalClasses == 0 -> "No Classes Yet"
        isBelowTarget || canMiss == 0 -> "Don't Miss It"
        canMiss == UNLIMITED -> "No Limit on Misses"
        else -> "Can Miss $canMiss"
    }
}

/** The answer to "can I skip the next class?", with what it costs. */
fun answerSkip(outlook: Outlook, percentageIfSkipped: Double): Answer = with(outlook) {
    val goal = "${plainNumber(target)}%"
    val now = formatPercent(percentage, target)
    val after = formatPercent(percentageIfSkipped, target)
    when {
        totalClasses == 0 -> Answer("Go to This One", "It is your first class in this subject, so it sets your attendance.")
        isBelowTarget -> {
            val recovery = when (needToAttend) {
                UNLIMITED -> "You can no longer reach $goal, so every class counts."
                1 -> "Attend it to get back to $goal."
                else -> "Attend the next $needToAttend to get back to $goal."
            }
            Answer("Don't Miss This One", "You are at $now. $recovery")
        }
        canMiss == 0 -> Answer("Don't Miss This One", "Skipping it takes you from $now to $after, below your $goal target.")
        canMiss == UNLIMITED -> Answer("You Can Skip This One", "It takes you from $now to $after.")
        else -> {
            val left = when (canMiss) {
                1 -> "That would be your last miss."
                2 -> "You would have 1 miss left."
                else -> "You would have ${canMiss - 1} misses left."
            }
            Answer("You Can Skip This One", "It takes you from $now to $after. $left")
        }
    }
}
