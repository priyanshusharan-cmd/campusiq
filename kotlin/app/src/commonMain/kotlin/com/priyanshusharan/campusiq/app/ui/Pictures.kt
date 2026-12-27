package com.priyanshusharan.campusiq.app.ui

import androidx.compose.animation.core.*
import androidx.compose.foundation.*
import androidx.compose.foundation.gestures.*
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.semantics.*
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import com.priyanshusharan.campusiq.app.shell.*
import com.priyanshusharan.campusiq.app.theme.*
import androidx.compose.foundation.text.BasicText
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import campusiq.app.generated.resources.Res
import campusiq.app.generated.resources.ionicons
import campusiq.app.generated.resources.logo_dark
import campusiq.app.generated.resources.logo_light
import com.priyanshusharan.campusiq.model.Subject
import com.priyanshusharan.campusiq.subjects.suggestIcon
import com.priyanshusharan.campusiq.theme.Rgb
import com.priyanshusharan.campusiq.theme.WHITE
import com.priyanshusharan.campusiq.theme.ensureReadable
import com.priyanshusharan.campusiq.theme.mix
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.IO
import kotlinx.coroutines.withContext
import org.jetbrains.compose.resources.Font
import org.jetbrains.compose.resources.painterResource

/** An icon saved with a subject. Text that does not grow with the student's text size, because it is a picture. */
@Composable
fun SubjectGlyph(name: String, color: Rgb, size: Dp) {
    val fontSize = with(LocalDensity.current) { size.toSp() }
    BasicText(
        subjectGlyphs[name] ?: subjectGlyphs.getValue("book"),
        Modifier.silent(),
        style = TextStyle(color = color.toColor(), fontSize = fontSize, lineHeight = fontSize, fontFamily = FontFamily(Font(Res.font.ionicons))),
    )
}

/** A quiet tinted square with the subject's icon. Decorative: the subject's name is always beside it. */
@Composable
fun SubjectTile(name: String, code: String, color: String, icon: String?, size: Dp = 40.dp) {
    val (colors, isDark) = LocalTheme.current
    val own = Rgb.parse(color.ifEmpty { "#2050E0" })
    val background = mix(colors.surface, own, if (isDark) 0.28 else 0.14)
    Box(Modifier.size(size).clip(RoundedCornerShape(size * 0.3f)).background(background.toColor()), Alignment.Center) {
        SubjectGlyph(icon?.takeIf { it in subjectGlyphs } ?: suggestIcon(name, code), ensureReadable(own, background, colors.textPrimary), size * 0.52f)
    }
}

@Composable
fun SubjectTile(subject: Subject, size: Dp = 40.dp) = SubjectTile(subject.name, subject.code, subject.color, subject.icon, size)

private val SKY_INK = Rgb.parse("#174F9E")

/** Photo, then first initial, then a person icon. Decorative: label the control that holds it. */
@Composable
fun Avatar(name: String?, uri: String?, size: Dp = 40.dp, onSky: Boolean = false) {
    val colors = LocalTheme.current.colors
    val device = LocalDevice.current
    val ink = if (onSky) SKY_INK else colors.onPrimarySoft
    val photo by produceState<ImageBitmap?>(null, uri) { value = uri?.ifEmpty { null }?.let { withContext(Dispatchers.IO) { device.loadAvatar(it) } } }
    val shape = Modifier.size(size).clip(CircleShape).silent()
    photo?.let {
        Image(it, null, shape, contentScale = ContentScale.Crop)
        return
    }
    val initial = name?.trim()?.take(1)?.uppercase().orEmpty()
    Box(shape.background((if (onSky) WHITE else colors.primarySoft).toColor()), Alignment.Center) {
        if (initial.isEmpty()) Icon(AppIcon.PERSON, ink, size = size * 0.5f)
        else with(LocalDensity.current) {
            BasicText(initial, style = TextStyle(color = ink.toColor(), fontSize = (size * 0.42f).toSp(), fontFamily = LocalTheme.current.fonts, fontWeight = TextVariant.BODY_SEMIBOLD.weight))
        }
    }
}

/** The app icon: the campus in the morning, or at night in dark mode. */
@Composable
fun Logo(size: Dp) = Image(painterResource(if (LocalTheme.current.isDark) Res.drawable.logo_dark else Res.drawable.logo_light), "CampusIQ logo", Modifier.size(size))
