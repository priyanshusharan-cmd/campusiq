package com.priyanshusharan.campusiq.app.sky

import androidx.compose.ui.graphics.Color
import com.priyanshusharan.campusiq.app.theme.toColor
import com.priyanshusharan.campusiq.theme.Rgb
import com.priyanshusharan.campusiq.theme.mix
import com.priyanshusharan.campusiq.today.SkyMode

/** Colours from top to bottom and back to front. */
class SkyPalette(
    val sky: List<Color>,
    val hills: List<Color>,
    val wall: Color,
    val tower: Color,
    val trim: Color,
    val opening: Color,
    val dome: Color,
    val treeLeft: List<Color>,
    val treeRight: List<Color>,
    val trunk: Color,
)

/** What dark mode mixes into every colour of the scene except the sun, so it does not glare. */
private val DARK = Rgb.parse("#0C1124")

internal fun skyColor(hex: String, dimmed: Boolean): Color = Rgb.parse(hex).let { if (dimmed) mix(it, DARK, 0.34) else it }.toColor()

/** What is over the campus: the time of day on Home, a subject's outlook on its page. */
enum class Sky { DAY, EVENING, NIGHT, CLOUDY, RAIN }

fun SkyMode.toSky(): Sky = when (this) {
    SkyMode.DAY -> Sky.DAY
    SkyMode.EVENING -> Sky.EVENING
    SkyMode.NIGHT -> Sky.NIGHT
}

/** In the order of `SkyPalette`: three for the sky, three hills, five for the campus, two trees of two, the trunk. */
private fun hexColors(sky: Sky): String = when (sky) {
    Sky.DAY -> "1C66CC 5FA2EE D3E9FF 9ED3A0 5FB074 3B8F5A EFB27C E29A60 B9532F 8C3F27 FBE3C8 2F8455 49A06E E4572E F47B4F 5B4636"
    Sky.EVENING -> "33408F A05A93 FFB37A 7F8F86 4F7A6C 335E55 DE9468 C87D52 8E3D2C FFD98A F6CDA8 2C6555 3D7B69 B9482F D2654A 42332B"
    Sky.NIGHT -> "0B1030 1B2558 3B4A8F 232C5B 1B2349 141A38 2A3260 222A53 1A2146 FFD977 343D72 1D2650 27316A 171E44 212B5E 141A38"
    Sky.CLOUDY -> "33689F 7FA5C9 DDE9F3 9CC4A6 669F7D 477F62 EFB27C E29A60 B9532F 8C3F27 FBE3C8 2F8455 49A06E E4572E F47B4F 5B4636"
    Sky.RAIN -> "3F5570 5F7892 B4C3D0 7E9C93 5E8076 466459 B9866B A67258 7A4A3B 5E4038 CFA893 4F7567 5E8576 9A5B4C AE6E5E 4A3B33"
}

fun skyPalette(sky: Sky, dimmed: Boolean): SkyPalette {
    val c = hexColors(sky).split(' ').map { skyColor(it, dimmed) }
    return SkyPalette(c.subList(0, 3), c.subList(3, 6), c[6], c[7], c[8], c[9], c[10], c.subList(11, 13), c.subList(13, 15), c[15])
}
