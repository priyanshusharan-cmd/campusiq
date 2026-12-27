package com.priyanshusharan.campusiq.theme

import kotlin.math.abs
import kotlin.math.pow

/** A solid colour, or one with `alpha` below 1. Kept free of Compose so the rules can be tested without a screen. */
data class Rgb(val red: Int, val green: Int, val blue: Int, val alpha: Double = 1.0) {
    fun toHex(): String = "#" + listOf(red, green, blue).joinToString("") { it.toString(16).padStart(2, '0') }

    companion object {
        /** Reads "#1C66CC" or "#16C". Anything else is black. */
        fun parse(hex: String): Rgb {
            val digits = hex.replace("#", "")
            val full = if (digits.length == 3) digits.map { "$it$it" }.joinToString("") else digits.take(6)
            val value = full.takeIf { it.length == 6 }?.toIntOrNull(16) ?: return Rgb(0, 0, 0)
            return Rgb(value shr 16 and 255, value shr 8 and 255, value and 255)
        }
    }
}

private fun rgb(hex: String) = Rgb.parse(hex)

data class ThemeColors(
    /** Screen ground, behind cards. */
    val bg: Rgb,
    /** Cards, sheets, tab bar. */
    val surface: Rgb,
    /** The selected part of a control, lighter than its track in both themes. */
    val raised: Rgb,
    /** Fields, steppers and quiet buttons on a surface. */
    val surfaceMuted: Rgb,
    /** Pressed state of a row. */
    val surfacePressed: Rgb,
    val border: Rgb,
    val divider: Rgb,
    /** Unfilled part of a meter. */
    val track: Rgb,
    val textPrimary: Rgb,
    val textSecondary: Rgb,
    /** Placeholders and axis labels. Still readable, never for meaning alone. */
    val textTertiary: Rgb,
    /** Anything that can be pressed or is selected. */
    val primary: Rgb,
    val onPrimary: Rgb,
    val primarySoft: Rgb,
    val onPrimarySoft: Rgb,
    val success: Rgb,
    val successSoft: Rgb,
    val warning: Rgb,
    val warningSoft: Rgb,
    val danger: Rgb,
    val dangerSoft: Rgb,
    val onDanger: Rgb,
    /** Forecast palette: sun means fine, rain means below target. */
    val sun: Rgb = rgb("#FFC72E"),
    val rain: Rgb,
    val rainDrop: Rgb,
    val cloud: Rgb,
    val scrim: Rgb,
)

val WHITE = rgb("#FFFFFF")
private val INK = rgb("#10192B")
private val BLACK = rgb("#000000")

val lightColors = ThemeColors(
    bg = rgb("#F1F5FA"), surface = WHITE, raised = WHITE, surfaceMuted = rgb("#EDF2F8"), surfacePressed = rgb("#F1F5FA"),
    border = rgb("#D8E1EC"), divider = rgb("#E4EAF2"), track = rgb("#E3EAF3"),
    textPrimary = INK, textSecondary = rgb("#526075"), textTertiary = rgb("#667389"),
    primary = rgb("#1C66CC"), onPrimary = WHITE, primarySoft = rgb("#E3EEFC"), onPrimarySoft = rgb("#174F9E"),
    success = rgb("#1A7548"), successSoft = rgb("#E1F4E9"), warning = rgb("#855600"), warningSoft = rgb("#FFF1CC"),
    danger = rgb("#B3322A"), dangerSoft = rgb("#FBE8E6"), onDanger = WHITE,
    rain = rgb("#6F86A6"), rainDrop = rgb("#2F7DE1"), cloud = rgb("#9DB4CF"),
    scrim = Rgb(11, 24, 54, 0.5),
)

val darkColors = ThemeColors(
    bg = rgb("#0C1124"), surface = rgb("#161C36"), raised = rgb("#414C7E"), surfaceMuted = rgb("#222A4C"), surfacePressed = rgb("#1D2443"),
    border = rgb("#323C64"), divider = rgb("#262E50"), track = rgb("#2B345A"),
    textPrimary = rgb("#F3F6FF"), textSecondary = rgb("#AAB4D2"), textTertiary = rgb("#8F9BBE"),
    primary = rgb("#8DB8FF"), onPrimary = rgb("#0C1124"), primarySoft = rgb("#22305C"), onPrimarySoft = rgb("#C2D9FF"),
    success = rgb("#6FD6A0"), successSoft = rgb("#143829"), warning = rgb("#FFD06B"), warningSoft = rgb("#3B2F10"),
    danger = rgb("#FF9C92"), dangerSoft = rgb("#43201F"), onDanger = rgb("#2B0906"),
    rain = rgb("#8CA1C2"), rainDrop = rgb("#6BA8FF"), cloud = rgb("#A9BCD6"),
    scrim = Rgb(3, 6, 18, 0.66),
)

/** Saved as "no custom accent chosen". Kept from earlier versions so saved settings still work. */
const val DEFAULT_ACCENT = "#7C5CFC"

/** Offered for new subjects. Saturated enough to carry white or ink text. */
val subjectColors = listOf(
    "#2050E0", "#D8401F", "#0A7A5E", "#B52A78", "#FFBE1A", "#0B7C93", "#6A3FC4", "#A8480B", "#3F7D20", "#C22B45", "#3A5A8C", "#8A5A00",
)

/** Picks a stable colour for a subject from its name. */
fun colorFor(name: String): String {
    // Counts an emoji once, as the TypeScript app does.
    val hash = name.filterNot { it.isLowSurrogate() }.fold(0) { hash, char -> hash * 31 + char.code }
    return subjectColors[(abs(hash.toLong()) % subjectColors.size).toInt()]
}

/** WCAG AA contrast for normal-size text. */
private const val AA_TEXT = 4.5

/** Blends `from` towards `to`. `amount` 0 returns `from`, 1 returns `to`. */
fun mix(from: Rgb, to: Rgb, amount: Double): Rgb {
    fun channel(a: Int, b: Int) = (a + (b - a) * amount + 0.5).toInt()
    return Rgb(channel(from.red, to.red), channel(from.green, to.green), channel(from.blue, to.blue))
}

private fun luminance(color: Rgb): Double {
    fun linear(channel: Int): Double {
        val c = channel / 255.0
        return if (c <= 0.04045) c / 12.92 else ((c + 0.055) / 1.055).pow(2.4)
    }
    return 0.2126 * linear(color.red) + 0.7152 * linear(color.green) + 0.0722 * linear(color.blue)
}

fun contrastRatio(a: Rgb, b: Rgb): Double {
    val (dark, light) = listOf(luminance(a), luminance(b)).sorted()
    return (light + 0.05) / (dark + 0.05)
}

/** Text colour for a solid background. Every colour is readable with either white or black. */
fun readableOn(background: Rgb): Rgb = listOf(WHITE, INK).find { contrastRatio(it, background) >= AA_TEXT } ?: BLACK

/** Shifts a colour towards `towards` until it is readable as text on `background`. */
fun ensureReadable(color: Rgb, background: Rgb, towards: Rgb): Rgb =
    (0..9).map { mix(color, towards, it / 10.0) }.find { contrastRatio(it, background) >= AA_TEXT } ?: towards

/** Applies the student's accent while keeping text on it, and in it, readable. */
fun ThemeColors.withAccent(accent: String, isDark: Boolean): ThemeColors {
    if (accent.isEmpty() || accent == DEFAULT_ACCENT) return this
    val color = Rgb.parse(accent)
    val primary = ensureReadable(color, surface, textPrimary)
    val soft = mix(surface, color, if (isDark) 0.24 else 0.13)
    return copy(primary = primary, onPrimary = readableOn(primary), primarySoft = soft, onPrimarySoft = ensureReadable(color, soft, textPrimary))
}
