package com.priyanshusharan.campusiq.app.assistant

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.text.selection.SelectionContainer
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import com.priyanshusharan.campusiq.ai.LOCAL_MODEL
import com.priyanshusharan.campusiq.ai.ask.normalizeAddress
import com.priyanshusharan.campusiq.ai.changes.ActionProblem
import com.priyanshusharan.campusiq.ai.info
import com.priyanshusharan.campusiq.ai.keyMismatch
import com.priyanshusharan.campusiq.ai.modelOf
import com.priyanshusharan.campusiq.ai.withModel
import com.priyanshusharan.campusiq.app.form.*
import com.priyanshusharan.campusiq.app.shell.*
import com.priyanshusharan.campusiq.app.theme.*
import com.priyanshusharan.campusiq.app.ui.*
import com.priyanshusharan.campusiq.data.moveProvider
import com.priyanshusharan.campusiq.model.AiProvider
import com.priyanshusharan.campusiq.model.AiProviderChoice
import com.priyanshusharan.campusiq.model.Settings
import com.priyanshusharan.campusiq.text.capitalise
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.IO
import kotlinx.coroutines.Job
import kotlinx.coroutines.withContext

private val PLACES = listOf("Asked first", "Asked second", "Asked third", "Asked last")

private fun AppModel.setProviders(choices: List<AiProviderChoice>) = changeSettings { it.copy(aiProviders = choices) }
private fun AppModel.changeSettings(change: (Settings) -> Settings) = change { it.copy(settings = change(it.settings)) }

/** The student's own AI keys, and the order in which they are asked. */
@Composable
internal fun AssistantSettingsScreen() {
    val app = LocalApp.current
    val settings = app.data.settings
    val choices = settings.aiProviders
    // Raised after a key was saved or removed.
    var version by remember { mutableIntStateOf(0) }
    val setUp = app.providersSetUp(version)
    val ready = choices.filter { it.enabled && it.id in setUp }.map { it.id }
    val sheet = rememberSheetItem<AiProvider>()

    fun describe(choice: AiProviderChoice) = when {
        choice.id !in setUp -> if (choice.id == AiProvider.COMPUTER) "not connected" else "no key yet"
        !choice.enabled -> "turned off"
        choice.id == AiProvider.GOOGLE -> "free key"
        choice.id == AiProvider.COMPUTER -> "connected"
        else -> settings.modelOf(choice.id)?.label.orEmpty()
    }

    Screen("AI Settings", gap = Space.lg) {
        Section("Who Answers", footnote = "The first one is asked. If it's busy or can't answer, the next one is asked.") {
            Card(padding = 0.dp) {
                DividedList(choices, Space.lg) { choice ->
                    val index = choices.indexOf(choice)
                    val name = choice.id.info.name
                    val status = describe(choice)
                    Row(Modifier.padding(end = Space.sm), verticalAlignment = Alignment.CenterVertically) {
                        Box(Modifier.weight(1f)) {
                            ListRow(name, if (choice.id in ready) "${PLACES[ready.indexOf(choice.id)]}, $status" else capitalise(status), icon = if (choice.id == AiProvider.COMPUTER) AppIcon.DESKTOP else AppIcon.CLOUD, trailing = {}) { sheet.open(choice.id) }
                        }
                        IconButton(AppIcon.CHEVRON_UP, "Ask $name Earlier", { app.setProviders(moveProvider(choices, choice.id, -1)) }, enabled = index > 0)
                        IconButton(AppIcon.CHEVRON_DOWN, "Ask $name Later", { app.setProviders(moveProvider(choices, choice.id, 1)) }, enabled = index < choices.lastIndex)
                    }
                }
            }
        }
        RowGroup({ SwitchRow("Offline Help", settings.basicOfflineHelp, { isOn -> app.changeSettings { it.copy(basicOfflineHelp = isOn) } }, "Answers about classes, attendance and grades when no AI can", AppIcon.CALCULATOR) })
        RowGroup({
            Disclosure("What Gets Shared?") {
                val color = LocalTheme.current.colors.textSecondary
                Text("A question sends your words, the recent chat, a summary of your subjects, attendance and grades, and any photo you attach. It goes straight to the AI that answers: Google, Anthropic, OpenAI or your own computer.", color = color)
                Text("If the first one can't answer, the same goes to the next one. Turn off or remove those you don't want to use.", color = color)
                Text("Adding a timetable or marksheet from a photo sends only the photo and the names of your saved subjects or results.", color = color)
                Text("Each key is only ever sent to the company it belongs to. Basic offline help sends nothing.", color = color)
            }
        })
    }
    sheet.item?.let { provider ->
        key(provider) {
            val isEnabled = choices.any { it.id == provider && it.enabled }
            val setEnabled = { isOn: Boolean -> app.setProviders(choices.map { if (it.id == provider) it.copy(enabled = isOn) else it }) }
            if (provider == AiProvider.COMPUTER) ComputerSheet(sheet.isOpen, sheet::close, isEnabled, setEnabled)
            else KeySheet(provider, sheet.isOpen, sheet::close, provider in setUp, isEnabled, setEnabled) { version++ }
        }
    }
}

/** The result of testing a connection. */
@Stable
private class ConnectionCheck(private val app: AppModel, private val unreachable: String) {
    var isChecking by mutableStateOf(false)
        private set
    var passed by mutableStateOf<Boolean?>(null)
        private set
    var message by mutableStateOf("")
        private set
    private var job: Job? = null

    fun reset() {
        job?.cancel()
        isChecking = false
        passed = null
    }

    fun run(check: suspend () -> String) {
        reset()
        isChecking = true
        job = app.launch {
            try {
                message = check()
                passed = true
            } catch (stopped: CancellationException) {
                throw stopped
            } catch (error: Exception) {
                message = (error as? ActionProblem)?.message ?: unreachable
                passed = false
            }
            isChecking = false
        }
    }
}

@Composable
private fun CheckResult(check: ConnectionCheck) {
    val colors = LocalTheme.current.colors
    val passed = check.passed
    if (!check.isChecking && passed == null) return
    Row(Modifier.fillMaxWidth().semantics { liveRegion = LiveRegionMode.Polite }, Arrangement.spacedBy(Space.sm)) {
        if (check.isChecking) Spinner(colors.primary, 18.dp) else Icon(if (passed == true) AppIcon.CHECKMARK_CIRCLE else AppIcon.ALERT_CIRCLE, if (passed == true) colors.success else colors.danger, size = 20.dp)
        Text(if (check.isChecking) "Testing the connection…" else check.message, Modifier.weight(1f), variant = TextVariant.SMALL, color = if (!check.isChecking && passed == false) colors.danger else colors.textSecondary)
    }
}

/** Adds, tests, replaces or removes one key, and picks the model. A saved key is never shown again. */
@Composable
private fun KeySheet(provider: AiProvider, visible: Boolean, onClose: () -> Unit, hasKey: Boolean, isEnabled: Boolean, onEnable: (Boolean) -> Unit, onKeyChange: () -> Unit) {
    val app = LocalApp.current
    val info = provider.info
    val name = info.name
    var draft by remember { mutableStateOf("") }
    var error by remember { mutableStateOf<String?>(null) }
    val check = remember { ConnectionCheck(app, "$name can't be reached. Check your internet connection and try again.") }
    val key = draft.trim()
    val model = app.data.settings.modelOf(provider)

    suspend fun store(value: String): Boolean = try {
        withContext(Dispatchers.IO) { app.device.writeKey(provider, value) }
        onKeyChange()
        true
    } catch (stopped: CancellationException) {
        throw stopped
    } catch (_: Exception) {
        error = "The key could not be saved. Try again."
        false
    }

    fun submit() {
        val problem = if (key.isNotEmpty()) keyMismatch(provider, key) else if (hasKey) null else "Enter your key first."
        if (problem != null) {
            error = problem
            return
        }
        app.launch {
            if (key.isNotEmpty() && !store(key)) return@launch
            draft = ""
            check.run { app.assistant.checkKey(provider, withContext(Dispatchers.IO) { app.device.readKey(provider) }, model?.value) }
        }
    }
    Sheet(
        visible, onClose, "$name key", info.cost,
        footer = {
            Button(if (hasKey && key.isEmpty()) "Test Connection" else "Save and Test", ::submit, Modifier.fillMaxWidth(), isLoading = check.isChecking)
            if (hasKey) Button("Remove Key", { check.reset(); app.launch { store("") } }, Modifier.fillMaxWidth(), ButtonStyle.DANGER)
        },
    ) {
        Button("Get a Key", { info.keyPage?.let(app.device::openLink) }, style = ButtonStyle.SECONDARY, size = ButtonSize.SM, icon = AppIcon.OPEN)
        TextField(
            if (hasKey) "New API Key" else "API Key", draft, { draft = it; error = null }, placeholder = "Enter your $name API key", isRequired = !hasKey, error = error,
            hint = "Your key is kept in this phone's secure storage and only sent to the company it belongs to.", keyboard = KeyboardType.Password, isPlain = true, maxLength = 500, transformation = PasswordVisualTransformation(),
        )
        if (model != null) SegmentedField("Model", info.models.map { it.value to it.label }, model.value, { chosen -> app.changeSettings { it.withModel(provider, chosen) }; check.reset() }, model.hint)
        if (hasKey) SwitchRow("Let $name Answer", isEnabled, onEnable, "Turn it off to keep the key without using it")
        CheckResult(check)
    }
}

private val CONNECT_STEPS = listOf(
    "Install Ollama on your computer and download the model with: ollama pull $LOCAL_MODEL",
    "Let Ollama accept connections from your network by starting it with OLLAMA_HOST=0.0.0.0:11434.",
    "Find your computer's Wi-Fi address in its network settings, such as 192.168.1.52, and enter it here. \"localhost\" won't work from a phone.",
    "Keep the computer awake, and both devices on the same trusted Wi-Fi. The address can change when you switch networks.",
)

/** Connects a computer at home that runs Gemma with Ollama. */
@Composable
private fun ComputerSheet(visible: Boolean, onClose: () -> Unit, isEnabled: Boolean, onEnable: (Boolean) -> Unit) {
    val app = LocalApp.current
    val color = LocalTheme.current.colors.textSecondary
    val address = app.data.settings.macOllamaUrl
    var draft by remember { mutableStateOf(address) }
    var error by remember { mutableStateOf<String?>(null) }
    val check = remember { ConnectionCheck(app, "Your computer can't be reached. Check the address, that both devices use the same Wi-Fi, and that Ollama is running.") }

    fun submit() {
        try {
            val next = normalizeAddress(draft)
            app.changeSettings { it.copy(macOllamaUrl = next) }
            draft = next
            check.run { app.assistant.checkComputer(next) }
        } catch (problem: ActionProblem) {
            error = problem.message
        }
    }
    Sheet(
        visible, onClose, "Your Computer", "Gemma runs on a computer at home, so your questions stay on your own network.",
        footer = {
            Button("Save and Test", ::submit, Modifier.fillMaxWidth(), isLoading = check.isChecking)
            if (address.isNotEmpty()) Button("Disconnect", { app.changeSettings { it.copy(macOllamaUrl = "") }; draft = ""; check.reset() }, Modifier.fillMaxWidth(), ButtonStyle.SECONDARY)
        },
    ) {
        TextField("Wi-Fi Address", draft, { draft = it; error = null }, placeholder = "Enter IP address, such as 192.168.1.52", isRequired = true, error = error, keyboard = KeyboardType.Uri, isPlain = true)
        if (address.isNotEmpty()) SwitchRow("Let Your Computer Answer", isEnabled, onEnable, "Turn it off to keep the address without using it")
        CheckResult(check)
        Disclosure("How to Connect") {
            SelectionContainer {
                Column(verticalArrangement = Arrangement.spacedBy(Space.md)) {
                    CONNECT_STEPS.forEachIndexed { index, step ->
                        Row(horizontalArrangement = Arrangement.spacedBy(Space.sm)) {
                            Text("${index + 1}.", color = color)
                            Text(step, Modifier.weight(1f), color = color)
                        }
                    }
                    Text("Testing only reads the list of installed models.", variant = TextVariant.SMALL, color = color)
                }
            }
        }
    }
}
