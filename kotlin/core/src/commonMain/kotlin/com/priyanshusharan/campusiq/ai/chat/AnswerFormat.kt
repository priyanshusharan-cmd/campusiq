package com.priyanshusharan.campusiq.ai.chat

/** The parts of an answer. Only a small part of Markdown is understood, and everything else stays plain text. */
sealed interface AnswerBlock {
    data class Paragraph(val text: String) : AnswerBlock
    data class Heading(val text: String) : AnswerBlock
    data class Quote(val text: String) : AnswerBlock
    data class Code(val text: String) : AnswerBlock
    data class Item(val marker: String, val text: String) : AnswerBlock
    data class Table(val headers: List<String>, val rows: List<List<String>>) : AnswerBlock
}

/** Splits a row at its bars. A bar inside `code`, or after a backslash, belongs to the text. */
internal fun tableCells(line: String): List<String> {
    var text = line.trim().removePrefix("|")
    if (text.endsWith("|") && !text.endsWith("\\|")) text = text.dropLast(1)
    val cells = mutableListOf(StringBuilder())
    text.forEachIndexed { index, letter ->
        val isInCode = text.drop(index).count { it == '`' } % 2 == 1
        if (letter == '|' && !isInCode && text.getOrNull(index - 1) != '\\') cells += StringBuilder() else cells.last().append(letter)
    }
    return cells.map { it.toString().trim().replace("\\|", "|") }
}

private val DIVIDER_CELL = Regex("""^:?-{3,}:?$""")
private fun isDivider(line: String) = '|' in line && tableCells(line).all(DIVIDER_CELL::matches)

private val CODE = Regex("""```[\s\S]*?```|`[^`\n]+`""")
private val ARROWS = listOf(
    // JSON can read the start of "\rightarrow" as a line break.
    Regex("""\$\s*(?:\\(?:rightarrow|longrightarrow|to)|\rightarrow)\s*\$""") to "→",
    Regex("""\$\s*\\(?:leftarrow|longleftarrow)\s*\$""") to "←",
    Regex("""\$\s*\\(?:leftrightarrow|Leftrightarrow)\s*\$""") to "↔",
)

private fun showArrows(text: String) = ARROWS.fold(text) { result, (pattern, arrow) -> pattern.replace(result, arrow) }

/** Shows the arrows models write as formulas, outside of code. */
private fun withArrows(source: String): String = buildString {
    var from = 0
    for (code in CODE.findAll(source)) {
        append(showArrows(source.substring(from, code.range.first)))
        append(code.value)
        from = code.range.last + 1
    }
    append(showArrows(source.substring(from)))
}

private val HEADING = Regex("""^#{1,6}\s+(.+?)(?:\s+#+)?$""")
private val LIST_ITEM = Regex("""^([-+*]|\d+[.)])\s+(.+)$""")
private val LINE_BREAK = Regex("\r\n?")

fun parseAnswer(source: String): List<AnswerBlock> {
    val lines = withArrows(source).replace(LINE_BREAK, "\n").split('\n')
    val blocks = mutableListOf<AnswerBlock>()
    var index = 0
    while (index < lines.size) {
        val line = lines[index].trim()
        if (line.startsWith("```")) {
            val code = lines.drop(index + 1).takeWhile { !it.trim().startsWith("```") }
            blocks += AnswerBlock.Code(code.joinToString("\n"))
            index += code.size + 2
            continue
        }
        if ('|' in line && index + 1 < lines.size && isDivider(lines[index + 1])) {
            val rows = lines.drop(index + 2).takeWhile { it.isNotBlank() && '|' in it }.map(::tableCells)
            val headers = tableCells(line)
            // Cells without a title are kept, so that nothing of the answer is lost.
            blocks += AnswerBlock.Table(headers + List(((rows.maxOfOrNull { it.size } ?: 0) - headers.size).coerceAtLeast(0)) { "" }, rows)
            index += rows.size + 2
            continue
        }
        val heading = HEADING.find(line)
        val item = LIST_ITEM.find(line)
        val previous = blocks.lastOrNull()
        when {
            line.isEmpty() -> {}
            heading != null -> blocks += AnswerBlock.Heading(heading.groupValues[1])
            item != null -> blocks += AnswerBlock.Item(if (item.groupValues[1][0].isDigit()) item.groupValues[1] else "•", item.groupValues[2])
            line.startsWith("> ") -> blocks += AnswerBlock.Quote(line.drop(2))
            previous is AnswerBlock.Paragraph && lines[index - 1].isNotBlank() -> blocks[blocks.lastIndex] = AnswerBlock.Paragraph("${previous.text}\n$line")
            else -> blocks += AnswerBlock.Paragraph(line)
        }
        index++
    }
    return blocks
}

enum class TextLook { PLAIN, BOLD, ITALIC, CODE }
data class InlinePart(val text: String, val look: TextLook)

private val INLINE = Regex("""\*\*[^*]+\*\*|__[^_]+__|`[^`]+`|\*[^*\n]+\*""")

/** Bold, italic and code inside a line. */
fun inlineParts(text: String): List<InlinePart> = buildList {
    var from = 0
    for (match in INLINE.findAll(text)) {
        if (match.range.first > from) add(InlinePart(text.substring(from, match.range.first), TextLook.PLAIN))
        val part = match.value
        add(
            when {
                part.startsWith("**") || part.startsWith("__") -> InlinePart(part.drop(2).dropLast(2), TextLook.BOLD)
                part.startsWith("`") -> InlinePart(part.drop(1).dropLast(1), TextLook.CODE)
                else -> InlinePart(part.drop(1).dropLast(1), TextLook.ITALIC)
            },
        )
        from = match.range.last + 1
    }
    if (from < text.length) add(InlinePart(text.substring(from), TextLook.PLAIN))
}
