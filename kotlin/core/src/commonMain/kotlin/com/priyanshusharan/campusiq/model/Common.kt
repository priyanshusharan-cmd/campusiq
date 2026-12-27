package com.priyanshusharan.campusiq.model

import kotlin.random.Random
import kotlin.time.Clock

/** Stands for "no limit" and "can never be reached". Compare with it before showing a count. */
const val UNLIMITED: Int = Int.MAX_VALUE

/** Anything with a start and an end, as "09:00". */
interface TimeSlot {
    val startTime: String
    val endTime: String
}

data class Hours(override val startTime: String, override val endTime: String) : TimeSlot

/** Unique, and in the same form as the IDs the TypeScript app has saved. */
fun newId(): String = Clock.System.now().toEpochMilliseconds().toString(36) + Random.nextLong(0, 101_559_956_668_416L).toString(36)
