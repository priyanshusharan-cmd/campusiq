package com.priyanshusharan.campusiq

import com.priyanshusharan.campusiq.attendance.Answer
import com.priyanshusharan.campusiq.data.savedJson
import com.priyanshusharan.campusiq.model.UNLIMITED
import java.io.File
import kotlin.math.abs
import kotlin.test.assertTrue
import kotlin.test.fail
import kotlinx.serialization.KSerializer
import kotlinx.serialization.json.*
import kotlinx.serialization.serializer

/** Expects the same answers as the TypeScript app, which `parity/generate.mjs` has just asked for them. */
abstract class Parity {
    protected val answers by lazy { Json.parseToJsonElement(File(System.getProperty("parity.file")).readText()).jsonObject }

    protected fun compare(name: String, check: Checker.(JsonObject) -> Unit) {
        val cases = answers.getValue(name).jsonArray
        assertTrue(cases.size >= 200, "too few cases to mean anything")
        val checker = Checker()
        cases.forEachIndexed { index, case ->
            checker.case = "$name[$index]"
            checker.check(case.jsonObject)
        }
        if (checker.count > 0) fail("${checker.count} differences from TypeScript:\n${checker.first.joinToString("\n")}")
    }

    protected class Checker {
        var case = ""
        var count = 0
        val first = mutableListOf<String>()

        fun JsonObject.expect(field: String, actual: Any?) {
            if (isSame(getValue(field), actual)) return
            count++
            if (first.size < 12) first += "$case.$field\n   TypeScript ${show(getValue(field), actual)}\n   Kotlin     ${show(actual, getValue(field))}"
        }

        /** Long texts from just before the place where they part. */
        private fun show(value: Any?, other: Any?): String {
            fun text(item: Any?) = if (item is JsonPrimitive) item.content else item.toString()
            val (own, its) = text(value) to text(other)
            return if (own.length < 1000) own else "…" + own.drop((own.commonPrefixWith(its).length - 60).coerceAtLeast(0)).take(160)
        }

        private fun isSame(expected: JsonElement, actual: Any?): Boolean = when (actual) {
            null, UNLIMITED -> expected is JsonNull
            is Number -> expected is JsonPrimitive && !expected.isString && expected.doubleOrNull?.let { abs(it - actual.toDouble()) < 1e-9 } == true
            is Boolean -> expected is JsonPrimitive && expected.booleanOrNull == actual
            is Enum<*> -> isSame(expected, actual.name)
            is String -> expected is JsonPrimitive && expected.isString && expected.content == actual
            is List<*> -> expected is JsonArray && expected.size == actual.size && expected.zip(actual).all { (a, b) -> isSame(a, b) }
            is Map<*, *> -> expected is JsonObject && expected.keys == actual.keys && expected.all { (key, value) -> isSame(value, actual[key]) }
            else -> error("cannot compare $actual")
        }
    }

    protected fun JsonObject.text(field: String) = getValue(field).jsonPrimitive.content
    protected fun JsonObject.textOrNull(field: String) = getValue(field).jsonPrimitive.contentOrNull
    protected fun JsonObject.int(field: String) = getValue(field).jsonPrimitive.int
    protected fun JsonObject.double(field: String) = getValue(field).jsonPrimitive.double
    protected inline fun <reified T> JsonObject.read(field: String): T = decode(serializer(), getValue(field))
    protected fun <T> decode(serializer: KSerializer<T>, value: JsonElement): T = savedJson.decodeFromJsonElement(serializer, value)
    protected val Answer.lines get() = listOf(title, detail)
}
