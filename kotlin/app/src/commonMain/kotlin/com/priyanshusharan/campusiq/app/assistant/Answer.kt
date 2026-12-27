package com.priyanshusharan.campusiq.app.assistant

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.foundation.text.selection.SelectionContainer
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.priyanshusharan.campusiq.ai.chat.AnswerBlock
import com.priyanshusharan.campusiq.ai.chat.TextLook
import com.priyanshusharan.campusiq.ai.chat.inlineParts
import com.priyanshusharan.campusiq.ai.chat.parseAnswer
import com.priyanshusharan.campusiq.app.theme.*
import com.priyanshusharan.campusiq.app.ui.*
import com.priyanshusharan.campusiq.theme.Rgb

/** Text with bold, italic and code parts. */
@Composable
private fun AnswerText(text: String, modifier: Modifier = Modifier, variant: TextVariant = TextVariant.BODY, color: Rgb = LocalTheme.current.colors.textPrimary, font: FontFamily = LocalTheme.current.fonts) {
    val muted = LocalTheme.current.colors.surfaceMuted.toColor()
    val styled = remember(text, muted) {
        buildAnnotatedString {
            for (part in inlineParts(text)) when (part.look) {
                TextLook.PLAIN -> append(part.text)
                TextLook.BOLD -> withStyle(SpanStyle(fontWeight = FontWeight.Bold)) { append(part.text) }
                TextLook.ITALIC -> withStyle(SpanStyle(fontStyle = FontStyle.Italic)) { append(part.text) }
                TextLook.CODE -> withStyle(SpanStyle(fontFamily = FontFamily.Monospace, background = muted)) { append(part.text) }
            }
        }
    }
    BasicText(styled, modifier, TextStyle(color.toColor(), variant.size.sp, variant.weight, fontFamily = font, lineHeight = variant.lineHeight.sp))
}

/** Scrolls sideways, because a timetable has more columns than a phone has room for. */
@Composable
private fun AnswerTable(table: AnswerBlock.Table) {
    val colors = LocalTheme.current.colors
    val shape = RoundedCornerShape(Corner.lg)
    Column(
        Modifier.semantics { contentDescription = "Table. Scroll sideways to see every column." }.clip(shape).background(colors.surface.toColor()).border(1.dp, colors.border.toColor(), shape)
            .horizontalScroll(rememberScrollState()).width(IntrinsicSize.Max),
    ) {
        (listOf(table.headers) + table.rows).forEachIndexed { index, row ->
            if (index > 0) Divider()
            Row(if (index == 0) Modifier.fillMaxWidth().background(colors.surfaceMuted.toColor()) else Modifier) {
                table.headers.indices.forEach { column ->
                    AnswerText(row.getOrElse(column) { "" }, Modifier.width(if (column == 0) 108.dp else 140.dp).padding(12.dp, 9.dp), if (index == 0) TextVariant.SMALL_SEMIBOLD else TextVariant.SMALL)
                }
            }
        }
    }
}

/** An answer with headings, lists, quotes, code and tables. Can be selected and copied. */
@Composable
internal fun AssistantAnswer(content: String) {
    val colors = LocalTheme.current.colors
    val blocks = remember(content) { parseAnswer(content) }
    SelectionContainer {
        Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
            for (block in blocks) when (block) {
                is AnswerBlock.Table -> AnswerTable(block)
                is AnswerBlock.Paragraph -> AnswerText(block.text)
                is AnswerBlock.Heading -> AnswerText(block.text, Modifier.semantics { heading() }, TextVariant.BODY_SEMIBOLD)
                is AnswerBlock.Item -> Row {
                    Text(block.marker, Modifier.widthIn(min = 24.dp), color = colors.textSecondary)
                    AnswerText(block.text, Modifier.weight(1f))
                }
                is AnswerBlock.Quote -> AnswerText(
                    block.text, color = colors.textSecondary,
                    modifier = Modifier.drawBehind { drawLine(colors.border.toColor(), Offset(1.5.dp.toPx(), 0f), Offset(1.5.dp.toPx(), size.height), 3.dp.toPx()) }.padding(start = 15.dp),
                )
                is AnswerBlock.Code -> Box(Modifier.fillMaxWidth().clip(RoundedCornerShape(12.dp)).background(colors.surfaceMuted.toColor()).horizontalScroll(rememberScrollState()).padding(Space.md)) {
                    BasicText(block.text, style = TextStyle(colors.textPrimary.toColor(), TextVariant.SMALL.size.sp, fontFamily = FontFamily.Monospace, lineHeight = TextVariant.SMALL.lineHeight.sp), softWrap = false)
                }
            }
        }
    }
}
