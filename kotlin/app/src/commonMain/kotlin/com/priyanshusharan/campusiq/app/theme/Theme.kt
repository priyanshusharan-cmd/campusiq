package com.priyanshusharan.campusiq.app.theme

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.remember
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.dp
import campusiq.app.generated.resources.Res
import campusiq.app.generated.resources.figtree_bold
import campusiq.app.generated.resources.figtree_extrabold
import campusiq.app.generated.resources.figtree_medium
import campusiq.app.generated.resources.figtree_regular
import campusiq.app.generated.resources.figtree_semibold
import com.priyanshusharan.campusiq.model.Settings
import com.priyanshusharan.campusiq.model.ThemeMode
import com.priyanshusharan.campusiq.theme.Rgb
import com.priyanshusharan.campusiq.theme.ThemeColors
import com.priyanshusharan.campusiq.theme.darkColors
import com.priyanshusharan.campusiq.theme.lightColors
import com.priyanshusharan.campusiq.theme.withAccent
import org.jetbrains.compose.resources.Font

fun Rgb.toColor(): Color = Color(red, green, blue, (alpha * 255).toInt())

data class Theme(val colors: ThemeColors, val isDark: Boolean, val fonts: FontFamily)

val LocalTheme = staticCompositionLocalOf<Theme> { error("CampusTheme is missing") }

/** Large type settings are respected up to the point where fixed layouts would break. */
private const val MAX_FONT_SCALE = 1.5f

@Composable
fun CampusTheme(settings: Settings, content: @Composable () -> Unit) {
    val isDark = when (settings.theme) {
        ThemeMode.SYSTEM -> isSystemInDarkTheme()
        ThemeMode.DARK -> true
        ThemeMode.LIGHT -> false
    }
    val colors = remember(isDark, settings.accentColor) { (if (isDark) darkColors else lightColors).withAccent(settings.accentColor, isDark) }
    val fonts = FontFamily(
        Font(Res.font.figtree_regular, FontWeight.Normal),
        Font(Res.font.figtree_medium, FontWeight.Medium),
        Font(Res.font.figtree_semibold, FontWeight.SemiBold),
        Font(Res.font.figtree_bold, FontWeight.Bold),
        Font(Res.font.figtree_extrabold, FontWeight.ExtraBold),
    )
    val density = LocalDensity.current
    CompositionLocalProvider(
        LocalTheme provides Theme(colors, isDark, fonts),
        LocalDensity provides Density(density.density, density.fontScale.coerceAtMost(MAX_FONT_SCALE)),
        content = content,
    )
}

object Space {
    val xs = 4.dp
    val sm = 8.dp
    val md = 12.dp
    val lg = 16.dp
    val xl = 20.dp
    val xxl = 24.dp
    val xxxl = 32.dp

    /** Left and right edge of text on a screen. */
    val gutter = 20.dp

    /** Left and right edge of cards on a screen. */
    val cardGutter = 12.dp
}

object Corner {
    val lg = 16.dp
    val card = 22.dp
    val sheet = 28.dp
}

/** Smallest comfortable touch target. */
val MIN_TOUCH = 44.dp
