package com.priyanshusharan.campusiq.transfer

import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.doubleOrNull

/** Reads fields of unknown JSON, and says in plain words what is wrong with one. */

/** Something in a file that stops it from being imported. The message is shown to the student. */
class FileProblem(message: String) : Exception(message)

internal val JsonElement?.asText: String? get() = (this as? JsonPrimitive)?.takeIf { it.isString }?.content

internal val JsonElement?.asNumber: Double? get() = (this as? JsonPrimitive)?.takeUnless { it.isString }?.doubleOrNull?.takeIf { it.isFinite() }

private fun JsonObject.field(name: String): JsonElement? = this[name]?.takeUnless { it is JsonNull }

/** Text without outer spaces. Empty when the field is missing. */
internal fun JsonObject.readText(name: String, where: String): String {
    val value = field(name) ?: return ""
    return value.asText?.trim() ?: throw FileProblem("$where has a $name that is not text.")
}

/** Null when the field is missing. */
internal fun JsonObject.readNumber(name: String, where: String): Double? {
    val value = field(name) ?: return null
    return value.asNumber ?: throw FileProblem("$where has a $name that is not a number.")
}

internal fun JsonObject.readList(name: String, itemName: String): List<JsonObject> {
    val list = this[name] as? JsonArray ?: throw FileProblem("Its list of ${if (name == "entries") "classes" else name} is missing.")
    return list.mapIndexed { index, item -> item as? JsonObject ?: throw FileProblem("$itemName ${index + 1} cannot be read.") }
}
