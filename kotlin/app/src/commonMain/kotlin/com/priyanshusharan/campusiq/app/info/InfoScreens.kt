package com.priyanshusharan.campusiq.app.info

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
import com.priyanshusharan.campusiq.app.ui.*
import androidx.compose.foundation.text.selection.SelectionContainer
import com.priyanshusharan.campusiq.app.more.APP_VERSION

/** Long text as a list of headings that open one by one. */
@Composable
private fun InfoSections(title: String, sections: List<InfoSection>) = Section(title) {
    Card(padding = 0.dp) {
        DividedList(sections, Space.lg) { section ->
            Disclosure(section.title) { SelectionContainer { Column(verticalArrangement = Arrangement.spacedBy(Space.sm)) { section.paragraphs.forEach { Text(it, color = LocalTheme.current.colors.textSecondary) } } } }
        }
    }
}

/** Opens a web page outside the app, which its icon says before the student presses it. */
@Composable
private fun LinkRow(title: String, url: String) {
    val device = LocalDevice.current
    ListRow(title, trailing = { Icon(AppIcon.OPEN, LocalTheme.current.colors.textTertiary, size = 18.dp) }, hint = "Opens in the browser") { device.openLink(url) }
}

@Composable
fun AboutScreen() {
    val nav = LocalApp.current.nav
    Screen("About", gap = Space.lg) {
        Row(Modifier.padding(horizontal = Space.gutter - Space.cardGutter), Arrangement.spacedBy(Space.lg), Alignment.CenterVertically) {
            Logo(64.dp)
            Column(Modifier.weight(1f)) {
                Text("CampusIQ", variant = TextVariant.H2)
                Text("Version $APP_VERSION, by Priyanshu Sharan", color = LocalTheme.current.colors.textSecondary)
            }
        }
        RowGroup(
            { ListRow("Works on Your Device", "No sign-up, and no CampusIQ server", icon = AppIcon.PHONE_PORTRAIT) },
            { ListRow("You Approve Every AI Change", "Nothing is saved before you check it", icon = AppIcon.SHIELD_CHECKMARK) },
            { ListRow("Your Own AI", "Gemma, Claude or ChatGPT with your key, or your computer", icon = AppIcon.KEY) },
        )
        RowGroup({ ListRow("Award", value = "3rd, Hacktoberfest 2026") }, { ListRow("Licence", value = "All Rights Reserved") })
        InfoSections("More About It", aboutSections)
        Section(footnote = "CampusIQ is not an official college system.") {
            RowGroup(
                { ListRow("Privacy") { nav.open(Place.Privacy) } },
                { LinkRow("User Manual", "$REPOSITORY/blob/main/docs/USER_MANUAL.md") },
                { LinkRow("Report a Problem or Idea", "$REPOSITORY/issues") },
                { LinkRow("Latest Android, iOS and Web Release", "$REPOSITORY/releases/latest") },
                { LinkRow("Source Code", REPOSITORY) },
            )
        }
    }
}

@Composable
fun PrivacyScreen() = Screen("Privacy", gap = Space.lg) {
    Text(
        "Your academic records are personal. This page explains what stays on your device, what optional AI connections send, and the controls you have.",
        Modifier.padding(horizontal = Space.gutter - Space.cardGutter), color = LocalTheme.current.colors.textSecondary,
    )
    RowGroup(
        { ListRow("Your Data Stays on Your Device", "Timetable, attendance, grades and settings", icon = AppIcon.PHONE_PORTRAIT) },
        { ListRow("Calculations Run There Too", "Attendance and GPA never need the internet", icon = AppIcon.CALCULATOR) },
        { ListRow("AI Is Your Choice", "Only then your message and photo are sent", icon = AppIcon.SEND) },
        { ListRow("Your Key, Your Control", "Secure on phones, never stored on the web", icon = AppIcon.KEY) },
        { ListRow("No Ads and No Trackers", "And no CampusIQ servers", icon = AppIcon.SHIELD_CHECKMARK) },
    )
    InfoSections("Full Privacy Policy", privacySections)
    Section(footnote = "Last updated 23 December 2026. CampusIQ is a student planning tool, not an official college record system.") {
        RowGroup(
            { LinkRow("Google Privacy Policy", "https://policies.google.com/privacy") },
            { LinkRow("Google AI Terms and Data Use", "https://ai.google.dev/gemini-api/terms") },
            { LinkRow("Anthropic Privacy Policy", "https://www.anthropic.com/legal/privacy") },
            { LinkRow("OpenAI Privacy Policy", "https://openai.com/policies/privacy-policy") },
            { LinkRow("Ask a Privacy Question", "$REPOSITORY/issues") },
            { LinkRow("This Policy on GitHub", "$REPOSITORY/blob/main/docs/PRIVACY_POLICY.md") },
        )
    }
}
