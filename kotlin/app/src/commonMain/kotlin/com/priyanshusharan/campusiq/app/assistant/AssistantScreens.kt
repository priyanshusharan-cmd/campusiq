package com.priyanshusharan.campusiq.app.assistant

import androidx.compose.foundation.*
import androidx.compose.foundation.interaction.collectIsDraggedAsState
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.text.selection.SelectionContainer
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.layout.onPlaced
import androidx.compose.ui.layout.positionInParent
import androidx.compose.ui.platform.LocalSoftwareKeyboardController
import androidx.compose.ui.semantics.*
import androidx.compose.ui.text.TextRange
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.input.TextFieldValue
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.priyanshusharan.campusiq.ai.ask.AiImage
import com.priyanshusharan.campusiq.ai.changes.describeContents
import com.priyanshusharan.campusiq.ai.changes.isActionRequest
import com.priyanshusharan.campusiq.ai.chat.*
import com.priyanshusharan.campusiq.ai.info
import com.priyanshusharan.campusiq.app.form.Choice
import com.priyanshusharan.campusiq.app.form.RadioRows
import com.priyanshusharan.campusiq.app.shell.*
import com.priyanshusharan.campusiq.app.theme.*
import com.priyanshusharan.campusiq.app.ui.*
import com.priyanshusharan.campusiq.model.AiProvider
import com.priyanshusharan.campusiq.model.AiProviderChoice
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.withContext

/** Who receives what the student sends. */
internal val AiProvider.company: String
    get() = when (this) {
        AiProvider.GOOGLE -> "Google"
        AiProvider.CLAUDE -> "Anthropic"
        AiProvider.OPENAI -> "OpenAI"
        AiProvider.COMPUTER -> "your computer"
    }

private val PhotoTask.icon get() = if (this == PhotoTask.TIMETABLE) AppIcon.CAMERA else AppIcon.IMAGE

/** Lets the student choose a photo, and explains when one can't be used. */
private suspend fun AppModel.choosePhoto(pick: suspend Device.() -> Photo?): AiImage? = try {
    device.pick()?.let { AiImage(it.base64, it.mimeType) }
} catch (stopped: CancellationException) {
    throw stopped
} catch (error: Exception) {
    device.alert("Couldn't add this photo", error.message ?: "Try another one.")
    null
}

@Composable
private fun rememberPicture(photo: AiImage): ImageBitmap? {
    val device = LocalDevice.current
    return produceState<ImageBitmap?>(null, photo) { value = withContext(Dispatchers.Default) { runCatching { device.decodePhoto(Photo(photo.data, photo.mimeType)) }.getOrNull() } }.value
}

/** Shows the changes of an answer as soon as they are ready and the chat is in view. */
@Composable
private fun OpenReview(chat: ChatSession) {
    val nav = LocalApp.current.nav
    val id = chat.toReview
    val keyboard = LocalSoftwareKeyboardController.current
    if (LocalIsFront.current && id != null) LaunchedEffect(id) {
        keyboard?.hide()
        chat.toReview = null
        nav.open(Place.Review(chat, id))
    }
}

/** Questions about the student's college life, and changes to it that they check before saving. */
@Composable
internal fun AskScreen() {
    val app = LocalApp.current
    val chat = app.chat
    val ready = app.readyProviders()
    var text by remember { mutableStateOf(TextFieldValue()) }
    var photo by remember { mutableStateOf<AiImage?>(null) }
    var isExplaining by remember { mutableStateOf(false) }
    var isAskingAboutChange by remember { mutableStateOf(false) }
    val focus = remember { FocusRequester() }
    val follow = remember { FollowLatest() }

    fun send(changes: Boolean) {
        isAskingAboutChange = false
        chat.canChangeData = changes
        follow.follows = true
        chat.send(Question(text.text, photo, changes))
        text = TextFieldValue()
        photo = null
    }

    fun startPhotoTask(task: PhotoTask) {
        if (ready.isEmpty()) return app.nav.open(Place.AssistantSettings)
        app.launch {
            val picked = app.choosePhoto { pickPhoto() } ?: return@launch
            chat.canChangeData = true
            follow.follows = true
            chat.send(Question(task.request, picked, changes = true))
        }
    }

    OpenReview(chat)
    val isEmpty = chat.messages.isEmpty()
    FilledScreen(
        "Ask", isTab = true,
        actions = {
            if (ready.isNotEmpty()) AnswererButton(ready.first().id)
            IconButton(AppIcon.TIME, "Past Chats", { app.nav.open(Place.Chats) })
            if (!isEmpty) IconButton(AppIcon.CREATE, "New Chat", chat::startNew)
        },
        footer = {
            Composer(
                text, { text = it }, photo, { photo = it }, focus, chat,
                onPhotoTask = ::startPhotoTask,
                onToggleChanges = { if (chat.canChangeData) chat.canChangeData = false else isExplaining = true },
                onSend = { if (!chat.canChangeData && isActionRequest(text.text)) isAskingAboutChange = true else send(chat.canChangeData) },
            )
        },
    ) {
        if (isEmpty) ChatStart(isWriting = text.text.isNotBlank() || photo != null) {
            text = TextFieldValue(it, TextRange(it.length))
            focus.requestFocus()
        }
        else MessageList(chat, follow)
    }

    Sheet(isExplaining, { isExplaining = false }, "Let It Change My Data?", footer = { Button("Turn On for This Chat", { chat.canChangeData = true; isExplaining = false }, Modifier.fillMaxWidth()) }) {
        val color = LocalTheme.current.colors.textSecondary
        Text("You can then write things like “Move Friday's lab to 2 PM” or “I was absent today”, or send a photo of your timetable.", color = color)
        Text("The assistant prepares the change and you check it. Nothing is saved until you confirm.", color = color)
        Text("It can misread photos and get dates wrong, so look closely before you save.", color = color)
    }
    Sheet(isAskingAboutChange, { isAskingAboutChange = false }, "Prepare This Change?", "You check it first. Nothing is saved until you confirm.", footer = {
        Button("Prepare the Change", { send(changes = true) }, Modifier.fillMaxWidth())
        Button("Just Answer", { send(changes = false) }, Modifier.fillMaxWidth(), ButtonStyle.SECONDARY)
    }) { Text("This also turns on “Change my data” for the rest of this chat.", color = LocalTheme.current.colors.textSecondary) }
}

/** Reads one photo of a timetable or marksheet. Saving its changes closes it. */
@Composable
internal fun ReadPhotoScreen(task: PhotoTask) {
    val app = LocalApp.current
    val chat = remember { ChatSession(app).apply { canChangeData = true } }
    val ready = app.readyProviders()
    val follow = remember { FollowLatest() }
    val color = LocalTheme.current.colors.textSecondary
    val focus = remember { FocusRequester() }
    var text by remember { mutableStateOf(TextFieldValue()) }
    var photo by remember { mutableStateOf<AiImage?>(null) }
    var isAskingAboutChange by remember { mutableStateOf(false) }
    DisposableEffect(chat) { onDispose { chat.stop() } }

    fun start(from: PhotoTask = task) {
        if (ready.isEmpty()) return app.nav.open(Place.AssistantSettings)
        app.launch { app.choosePhoto { pickPhoto() }?.let { follow.follows = true; chat.canChangeData = true; chat.send(Question(from.request, it, changes = true)) } }
    }

    fun send(changes: Boolean) {
        isAskingAboutChange = false
        chat.canChangeData = changes
        follow.follows = true
        chat.send(Question(text.text, photo, changes))
        text = TextFieldValue()
        photo = null
    }

    OpenReview(chat)
    val isEmpty = chat.messages.isEmpty()
    FilledScreen(
        task.screen, isTab = false,
        footer = if (isEmpty) null else {
            {
                Composer(
                    text, { text = it }, photo, { photo = it }, focus, chat, onPhotoTask = ::start, onToggleChanges = { chat.canChangeData = !chat.canChangeData },
                    onSend = { if (!chat.canChangeData && isActionRequest(text.text)) isAskingAboutChange = true else send(chat.canChangeData) },
                )
            }
        },
    ) { if (isEmpty) PhotoTaskIntro(task, ready.firstOrNull(), ::start) else MessageList(chat, follow) }
    Sheet(isAskingAboutChange, { isAskingAboutChange = false }, "Prepare This Change?", "You check it first. Nothing is saved until you confirm.", footer = {
        Button("Prepare the Change", { send(changes = true) }, Modifier.fillMaxWidth())
        Button("Just Answer", { send(changes = false) }, Modifier.fillMaxWidth(), ButtonStyle.SECONDARY)
    }) { Text("This also turns on “Change my data” for the rest of this chat.", color = color) }
}

/** The photos cannot open while the screen is still sliding in. */
private const val SCREEN_TRANSITION = 500L

/** Opens the photos right away. This page is what is left when the student closes them, or has no AI yet. */
@Composable
private fun PhotoTaskIntro(task: PhotoTask, reader: AiProviderChoice?, onChoose: () -> Unit) {
    val nav = LocalApp.current.nav
    val openPhotos by rememberUpdatedState(onChoose)
    var hasOpened by remember { mutableStateOf(false) }
    if (reader != null && LocalIsFront.current && !hasOpened) LaunchedEffect(Unit) {
        delay(SCREEN_TRANSITION)
        hasOpened = true
        openPhotos()
    }
    val isTimetable = task == PhotoTask.TIMETABLE
    val message = if (isTimetable) "Choose a clear, straight photo. AI reads it, and you check every class before it is saved." else "Choose a clear photo of the whole marksheet. AI reads it, and you check every row before it is saved."
    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState())) {
        EmptyState(
            task.icon, if (isTimetable) "Add Your Timetable" else "Add Your Results",
            if (reader != null) "$message It is sent to ${reader.id.company} as soon as you choose it." else "Reading a photo needs AI, which is not set up yet. A free key from Google takes about a minute.",
            if (reader != null) EmptyAction("Choose a Photo", onChoose) else EmptyAction("Set Up AI") { nav.open(Place.AssistantSettings) },
        )
    }
}

/** Shows who answers first, and changes it. */
@Composable
private fun AnswererButton(first: AiProvider) {
    val app = LocalApp.current
    val colors = LocalTheme.current.colors
    val setUp = app.providersSetUp()
    var isOpen by remember { mutableStateOf(false) }
    val name = first.info.name
    Row(
        Modifier.pressable("$name answers. Change") { isOpen = true }.clip(CircleShape).background(colors.primarySoft.toColor()).heightIn(min = 36.dp).padding(horizontal = Space.md),
        Arrangement.spacedBy(4.dp), Alignment.CenterVertically,
    ) {
        Text(name, variant = TextVariant.BUTTON_SMALL, color = colors.onPrimarySoft)
        Icon(AppIcon.CHEVRON_DOWN, colors.onPrimarySoft, size = 16.dp)
    }
    val choices = app.data.settings.aiProviders
    val options = choices.filter { it.id in setUp }.map { Choice<AiProvider?>(it.id, it.id.info.name, "Sends your question to ${it.id.company}") } +
        Choice<AiProvider?>(null, "Without AI", "Classes, attendance and grades, from your saved data")
    Sheet(isOpen, { isOpen = false }, "Who Answers First?", footer = {
        Button("AI Settings", { isOpen = false; app.nav.open(Place.AssistantSettings) }, Modifier.fillMaxWidth(), ButtonStyle.SECONDARY)
    }) {
        RadioRows<AiProvider?>("Who Answers First", options, first) { chosen ->
            isOpen = false
            val next = if (chosen == null) choices.map { it.copy(enabled = false) } else listOf(AiProviderChoice(chosen, true)) + choices.filter { it.id != chosen }
            app.change { it.copy(settings = it.settings.copy(aiProviders = next)) }
        }
    }
}

/** A new chat: a few ideas in quiet text under the title, and a greeting. */
@Composable
private fun ChatStart(isWriting: Boolean, onSuggest: (String) -> Unit) = BoxWithConstraints(Modifier.fillMaxSize()) {
    val colors = LocalTheme.current.colors
    val firstName = LocalApp.current.data.profile?.name?.trim()?.substringBefore(' ').orEmpty()
    Column(Modifier.fillMaxWidth().verticalScroll(rememberScrollState()).heightIn(min = maxHeight)) {
        // The ideas make room once the student begins to write.
        if (!isWriting) Column(Modifier.padding(horizontal = Space.gutter - Space.cardGutter)) {
            for (idea in STARTER_QUESTIONS) {
                Box(Modifier.pressable(hint = "Puts this question in the message field") { onSuggest(idea) }.heightIn(min = MIN_TOUCH), Alignment.CenterStart) { Text(idea, color = colors.textSecondary) }
            }
        }
        Column(Modifier.weight(1f, fill = true).fillMaxWidth().padding(Space.xxl), Arrangement.spacedBy(Space.lg, Alignment.CenterVertically), Alignment.CenterHorizontally) {
            Logo(56.dp)
            Text(if (firstName.isEmpty()) "What do you want to know?" else "Hi $firstName, what do you want to know?", variant = TextVariant.H2, align = TextAlign.Center, heading = true)
        }
    }
}

/** Keeps the newest text in view while an answer grows, but never pushes the question it answers out of view. */
@Stable
private class FollowLatest {
    var follows by mutableStateOf(true)
    var questionTop by mutableIntStateOf(0)
    val scroll = ScrollState(0)
}

private val NEAR_END = 64.dp

@Composable
private fun MessageList(chat: ChatSession, follow: FollowLatest) {
    val scroll = follow.scroll
    val isDragged by scroll.interactionSource.collectIsDraggedAsState()
    val nearEnd = with(androidx.compose.ui.platform.LocalDensity.current) { NEAR_END.roundToPx() }
    // Only the student decides to look at something else. Growing text alone never stops the following.
    LaunchedEffect(isDragged, scroll.isScrollInProgress) {
        if (isDragged) follow.follows = false
        else if (!scroll.isScrollInProgress && scroll.maxValue - scroll.value <= nearEnd) follow.follows = true
    }
    LaunchedEffect(follow) {
        snapshotFlow { Triple(scroll.maxValue, follow.questionTop, follow.follows) }.collect { (end, top, follows) ->
            if (follows && end != Int.MAX_VALUE && !scroll.isScrollInProgress) scroll.scrollTo(minOf(end, top))
        }
    }
    val messages = chat.messages
    val lastQuestion = messages.indexOfLast { it.isUser }
    val nav = LocalApp.current.nav
    Column(Modifier.fillMaxSize().verticalScroll(scroll).padding(bottom = Space.xxl), Arrangement.spacedBy(Space.xxl)) {
        messages.forEachIndexed { index, message ->
            key(message.id) {
                if (message.isUser) Box(Modifier.fillMaxWidth().onPlaced { if (index == lastQuestion) follow.questionTop = it.positionInParent().y.toInt() }) { UserMessage(message) }
                else AssistantMessage(message, onRetry = if (index == messages.lastIndex) chat::retry else null) { nav.open(Place.Review(chat, message.id)) }
            }
        }
    }
}

@Composable
private fun UserMessage(message: ChatMessage) = Column(Modifier.fillMaxWidth(), Arrangement.spacedBy(Space.sm), Alignment.End) {
    val colors = LocalTheme.current.colors
    val picture = message.photo?.let { rememberPicture(it) }
    if (picture != null) Image(picture, "The photo you sent", Modifier.size(200.dp, 150.dp).clip(RoundedCornerShape(Corner.card)), contentScale = ContentScale.Crop)
    else if (message.photo != null || message.hadPhoto) Text("You Sent a Photo", variant = TextVariant.SMALL, color = colors.textSecondary)
    if (message.content.isNotEmpty()) Row(Modifier.fillMaxWidth(0.86f), Arrangement.End) {
        SelectionContainer { Text(message.content, Modifier.clip(RoundedCornerShape(Corner.card)).background(colors.primarySoft.toColor()).padding(Space.lg, 10.dp), color = colors.onPrimarySoft) }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun AssistantMessage(message: ChatMessage, onRetry: (() -> Unit)?, onReview: () -> Unit) {
    val colors = LocalTheme.current.colors
    val nav = LocalApp.current.nav
    val setUp = { nav.open(Place.AssistantSettings) }
    // Answers have no card, so their text lines up with the title.
    val inset = Space.gutter - Space.cardGutter
    Column(verticalArrangement = Arrangement.spacedBy(Space.md)) {
        Column(Modifier.padding(horizontal = inset), Arrangement.spacedBy(6.dp)) {
            message.answerer?.let { Text(it.label, variant = TextVariant.SMALL_SEMIBOLD, color = colors.textSecondary) }
            message.status?.let { AssistantActivity(it) }
            if (message.content.isNotEmpty()) AssistantAnswer(message.content)
            message.notice?.let { Text(it, variant = TextVariant.SMALL, color = colors.textSecondary) }
        }
        val proposal = message.proposal
        // Once the changes are saved, the answer itself says so.
        if (proposal != null && !proposal.isSaved) Card {
            Text(describeContents(proposal.draft), variant = TextVariant.BODY_SEMIBOLD)
            Text("Not Saved Yet", variant = TextVariant.SMALL, color = colors.textSecondary)
            Button("Check the Changes", onReview, Modifier.fillMaxWidth().padding(top = Space.md))
        }
        if (message.hasFailed && onRetry != null) FlowRow(Modifier.padding(horizontal = inset), Arrangement.spacedBy(Space.sm), Arrangement.spacedBy(Space.sm)) {
            if (message.question != null) Button("Try Again", onRetry, style = ButtonStyle.SECONDARY, size = ButtonSize.SM, icon = AppIcon.REFRESH)
            Button("Set Up AI", setUp, style = ButtonStyle.SECONDARY, size = ButtonSize.SM)
        }
        else if (!message.hasFailed && message.notice != null && message.answerer == Answerer.SAVED_DATA) Button("Set Up AI", setUp, Modifier.padding(start = inset), ButtonStyle.SECONDARY, ButtonSize.SM)
    }
}

/** What is happening while an answer is being written. Pressing it explains the wait. */
@Composable
private fun AssistantActivity(status: String) {
    val colors = LocalTheme.current.colors
    var isOpen by remember { mutableStateOf(false) }
    Row(
        Modifier.pressable(status) { isOpen = !isOpen }.semantics { liveRegion = LiveRegionMode.Polite; stateDescription = if (isOpen) "Expanded" else "Collapsed" }.heightIn(min = MIN_TOUCH),
        Arrangement.spacedBy(Space.sm), Alignment.CenterVertically,
    ) {
        Spinner(colors.primary, 18.dp)
        Text(status, variant = TextVariant.SMALL_MEDIUM, color = colors.textSecondary)
        Icon(if (isOpen) AppIcon.CHEVRON_UP else AppIcon.CHEVRON_DOWN, colors.textSecondary, size = 16.dp)
    }
    if (isOpen) Text("Reading a photo can take a minute or two. Changes to your data are checked first and shown to you. Nothing is saved until you confirm.", variant = TextVariant.SMALL, color = colors.textSecondary)
}

/** About five lines, then the text scrolls inside. */
private val TALLEST_INPUT = 132.dp

/** One line to write on. Everything that can be added to it is behind the plus. */
@Composable
private fun Composer(
    text: TextFieldValue, onChangeText: (TextFieldValue) -> Unit, photo: AiImage?, onChangePhoto: (AiImage?) -> Unit, focus: FocusRequester, chat: ChatSession, onPhotoTask: (PhotoTask) -> Unit, onToggleChanges: () -> Unit, onSend: () -> Unit,
) {
    val app = LocalApp.current
    val theme = LocalTheme.current
    val colors = theme.colors
    val keyboard = LocalSoftwareKeyboardController.current
    var isMenuOpen by remember { mutableStateOf(false) }
    val length = text.text.trim().length
    val excess = length - MAX_QUESTION_LENGTH
    val canSend = !chat.isAnswering && excess <= 0 && (length > 0 || photo != null)

    if (photo != null) Row(Modifier.fillMaxWidth(), Arrangement.spacedBy(Space.md), Alignment.CenterVertically) {
        Box(Modifier.size(56.dp).clip(RoundedCornerShape(12.dp)).background(colors.surfaceMuted.toColor())) {
            rememberPicture(photo)?.let { Image(it, "Photo to send", Modifier.fillMaxSize(), contentScale = ContentScale.Crop) }
        }
        Text("Photo Added", Modifier.weight(1f), variant = TextVariant.SMALL, color = colors.textSecondary)
        IconButton(AppIcon.CLOSE, "Remove Photo", { onChangePhoto(null) })
    }
    if (chat.canChangeData) Row { Chip("Can Change My Data", onToggleChanges, selected = true, icon = AppIcon.CLOSE) }
    Row(Modifier.fillMaxWidth(), Arrangement.spacedBy(Space.sm), Alignment.Bottom) {
        IconButton(AppIcon.ADD, "Add a Photo or a Change", { isMenuOpen = true }, Modifier.padding(bottom = 3.dp), background = colors.surfaceMuted, enabled = !chat.isAnswering)
        Row(Modifier.weight(1f).clip(RoundedCornerShape(MIN_TOUCH / 2 + 3.dp)).background(colors.surfaceMuted.toColor()).padding(start = Space.lg, end = 3.dp), verticalAlignment = Alignment.Bottom) {
            BasicTextField(
                text, onChangeText,
                Modifier.weight(1f).focusRequester(focus).heightIn(min = MIN_TOUCH + 6.dp, max = TALLEST_INPUT).padding(vertical = 13.dp).semantics { contentDescription = "Message CampusIQ" },
                textStyle = TextStyle(colors.textPrimary.toColor(), TextVariant.BODY.size.sp, TextVariant.BODY.weight, fontFamily = theme.fonts, lineHeight = TextVariant.BODY.lineHeight.sp),
                keyboardOptions = KeyboardOptions(KeyboardCapitalization.Sentences),
                cursorBrush = SolidColor(colors.primary.toColor()),
            ) { field ->
                Box {
                    if (text.text.isEmpty()) Text("Ask anything", color = colors.textTertiary, maxLines = 1)
                    field()
                }
            }
            if (chat.isAnswering) IconButton(AppIcon.STOP, "Stop", chat::stop, Modifier.padding(bottom = 3.dp), background = colors.primary, color = colors.onPrimary)
            else IconButton(AppIcon.ARROW_UP, "Send", onSend, Modifier.padding(bottom = 3.dp), background = if (canSend) colors.primary else null, color = colors.onPrimary, enabled = canSend)
        }
        // Return starts a new line in the chat, and an iPhone has no other way to put its keyboard away.
        if (app.device.isIphone && WindowInsets.ime.asPaddingValues().calculateBottomPadding() > 0.dp) IconButton(AppIcon.CHEVRON_DOWN, "Hide Keyboard", { keyboard?.hide() }, Modifier.padding(bottom = 3.dp))
    }
    if (excess > 0) Text("Shorten this by $excess characters to send it.", Modifier.semantics { liveRegion = LiveRegionMode.Polite }, variant = TextVariant.SMALL, color = colors.danger)

    fun choose(pick: suspend Device.() -> Photo?, missing: String? = null) {
        app.launch {
            val chosen = app.choosePhoto(pick)
            if (chosen != null) onChangePhoto(chosen) else if (missing != null) app.showToast(missing)
        }
    }
    ActionMenu(
        isMenuOpen, { isMenuOpen = false }, "Add to This Chat",
        actions = listOfNotNull(
            MenuAction("Add a Photo", AppIcon.IMAGE) { choose({ pickPhoto() }) },
            MenuAction("Paste a Photo", AppIcon.ATTACH, "One you have copied") { choose({ pastePhoto() }, "No photo is copied") },
            MenuAction(PhotoTask.TIMETABLE.title, PhotoTask.TIMETABLE.icon) { onPhotoTask(PhotoTask.TIMETABLE) },
            MenuAction(PhotoTask.MARKSHEET.title, PhotoTask.MARKSHEET.icon) { onPhotoTask(PhotoTask.MARKSHEET) },
            if (chat.canChangeData) null else MenuAction("Change My Data", AppIcon.FLASH, "Write what to change, then check it", onClick = onToggleChanges),
        ),
    )
}

/** Every chat that is kept, newest first. */
@Composable
internal fun ChatsScreen() {
    val app = LocalApp.current
    val chats = remember(app.data.chats) { app.data.chats.mapNotNull(::readChat) }
    Screen("Past Chats") {
        if (chats.isEmpty()) return@Screen EmptyState(AppIcon.CHATBUBBLE_ELLIPSES, "No Chats Yet", "What you ask is saved on this device, so you can come back to it.", EmptyAction("Ask Something") { app.nav.openTab(Tab.ASK) })
        Section(footnote = "The last 50 chats are saved on this device only. Photos you sent are not kept.") {
            Card(padding = 0.dp) {
                DividedList(chats, Space.lg) { chat ->
                    Row(Modifier.padding(end = Space.sm), verticalAlignment = Alignment.CenterVertically) {
                        Box(Modifier.weight(1f)) {
                            ListRow(chat.title, describeChatTime(chat.updatedAt, app.today), hint = "Continues this chat", trailing = {}) {
                                app.chat.open(chat)
                                app.nav.openTab(Tab.ASK)
                            }
                        }
                        IconButton(AppIcon.TRASH, "Delete the Chat ${chat.title}", { app.changeWithUndo("Chat deleted") { it.removeChat(chat.id) } })
                    }
                }
            }
        }
        Button("Delete All Chats", {
            app.launch {
                val question = com.priyanshusharan.campusiq.transfer.Question("Delete All Chats?", "You can't undo this. Changes the assistant saved for you stay.", "Delete All", isDestructive = true)
                if (app.device.confirm(question)) app.change { it.copy(chats = emptyList()) }
            }
        }, style = ButtonStyle.DANGER, icon = AppIcon.TRASH)
    }
}
