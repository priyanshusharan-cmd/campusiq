package com.priyanshusharan.campusiq.ai

import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.put

/** The pieces of a JSON Schema, which tells a model the shape its answer must have. */

internal val textSchema: JsonObject = buildJsonObject { put("type", "string") }
internal val numberOrNullSchema: JsonObject = buildJsonObject { put("type", texts("number", "null")) }

private fun texts(vararg values: String) = JsonArray(values.map(::JsonPrimitive))

internal fun choiceSchema(vararg values: String): JsonObject = buildJsonObject {
    put("type", "string")
    put("enum", texts(*values))
}

internal fun arraySchema(items: JsonElement): JsonObject = buildJsonObject {
    put("type", "array")
    put("items", items)
}

/** Every field is asked for, and no others are allowed. */
internal fun objectSchema(vararg fields: Pair<String, JsonElement>): JsonObject = buildJsonObject {
    put("type", "object")
    put("properties", JsonObject(linkedMapOf(*fields)))
    put("required", texts(*fields.map { it.first }.toTypedArray()))
    put("additionalProperties", false)
}
