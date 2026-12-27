package com.priyanshusharan.campusiq.app.ui

import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.LineBreak
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.sp
import com.priyanshusharan.campusiq.app.theme.LocalTheme
import com.priyanshusharan.campusiq.app.theme.toColor
import com.priyanshusharan.campusiq.theme.Rgb

/** Every text style in the app. Screens never set a size or weight themselves. */
enum class TextVariant(val weight: FontWeight, val size: Double, val lineHeight: Double, val spacing: Double = 0.0) {
    /** One headline number per screen, such as overall attendance. */
    FIGURE(FontWeight.ExtraBold, 58.0, 60.0, -2.3),

    /** Headline on the sky. */
    HERO(FontWeight.ExtraBold, 33.0, 38.0, -0.66),

    /** Screen titles. */
    H1(FontWeight.ExtraBold, 30.0, 38.0, -0.6),

    /** The answer on a card, sheet titles. */
    H2(FontWeight.ExtraBold, 23.0, 29.0, -0.23),

    /** Section titles. */
    H3(FontWeight.Bold, 18.0, 24.0, -0.1),

    /** Numbers inside rows and cards. */
    STAT(FontWeight.ExtraBold, 21.0, 25.0),
    BODY(FontWeight.Normal, 16.0, 23.0),
    BODY_MEDIUM(FontWeight.Medium, 17.0, 22.0),

    /** Names in rows. */
    BODY_SEMIBOLD(FontWeight.SemiBold, 17.0, 22.0),
    BUTTON(FontWeight.Bold, 17.0, 22.0),
    BUTTON_SMALL(FontWeight.Bold, 16.0, 20.0),

    /** The line beside a big figure or a grade. */
    DETAIL(FontWeight.Normal, 15.0, 21.0),
    SMALL(FontWeight.Normal, 14.0, 19.0),
    SMALL_MEDIUM(FontWeight.Medium, 14.0, 19.0),
    SMALL_SEMIBOLD(FontWeight.SemiBold, 14.0, 19.0),

    /** Smallest size in the app: tab labels, calendar weekdays, axis labels. */
    CAPTION(FontWeight.Medium, 12.0, 15.0),
    CAPTION_BOLD(FontWeight.Bold, 12.0, 15.0),
}

@Composable
fun Text(
    text: String,
    modifier: Modifier = Modifier,
    variant: TextVariant = TextVariant.BODY,
    color: Rgb = LocalTheme.current.colors.textPrimary,
    align: TextAlign = TextAlign.Start,
    /** Same-width digits, for numbers that sit in columns or change in place. */
    tabular: Boolean = false,
    /** Marks a heading for screen readers. */
    heading: Boolean = false,
    maxLines: Int = Int.MAX_VALUE,
    strike: Boolean = false,
    /** Where there is no room for the student's full text size. */
    maxScale: Float? = null,
) {
    val scale = LocalDensity.current.fontScale
    val fit = if (maxScale != null && scale > maxScale) maxScale / scale else 1f
    BasicText(
        text = text,
        modifier = if (heading) modifier.semantics { heading() } else modifier,
        maxLines = maxLines,
        overflow = TextOverflow.Ellipsis,
        style = TextStyle(
            color = color.toColor(),
            fontFamily = LocalTheme.current.fonts,
            fontWeight = variant.weight,
            fontSize = (variant.size * fit).sp,
            lineHeight = (variant.lineHeight * fit).sp,
            letterSpacing = variant.spacing.sp,
            textAlign = align,
            textDecoration = if (strike) TextDecoration.LineThrough else null,
            lineBreak = if (align == TextAlign.Center) LineBreak.Heading else LineBreak.Simple,
            fontFeatureSettings = if (tabular) "tnum" else null,
        ),
    )
}
