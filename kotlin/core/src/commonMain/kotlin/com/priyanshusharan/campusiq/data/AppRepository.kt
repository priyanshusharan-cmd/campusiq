package com.priyanshusharan.campusiq.data

import kotlin.concurrent.Volatile
import kotlinx.coroutines.CoroutineDispatcher
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock

sealed interface AppState {
    data object Loading : AppState

    /** The data could not be read. Nothing was changed. */
    data class Failed(val reason: String) : AppState

    data class Ready(
        val data: AppData,
        val problems: Set<StoreName> = emptySet(),
        /** The last change is not on the device. It is tried again with the next one. */
        val isUnsaved: Boolean = false,
    ) : AppState
}

/** The one place that holds the app's data. Changes show at once and are saved in the background. */
class AppRepository(private val storage: AppStorage, private val scope: CoroutineScope, private val io: CoroutineDispatcher) {
    private val mutableState = MutableStateFlow<AppState>(AppState.Loading)
    val state: StateFlow<AppState> = mutableState.asStateFlow()
    private val writing = Mutex()

    @Volatile
    private var isLoading = false

    fun load() {
        if (isLoading || state.value is AppState.Ready) return
        isLoading = true
        mutableState.value = AppState.Loading
        scope.launch(io) {
            mutableState.value = runCatching { storage.load() }.fold(
                onSuccess = { AppState.Ready(it.data, it.problems) },
                onFailure = { AppState.Failed(it.message ?: it.toString()) },
            )
            isLoading = false
        }
    }

    fun change(transform: (AppData) -> AppData) {
        mutableState.update { if (it is AppState.Ready) it.copy(data = transform(it.data)) else it }
        scope.launch(io) {
            // One at a time, and always the newest, so an older change can never overwrite a later one.
            writing.withLock {
                val data = (state.value as? AppState.Ready)?.data ?: return@withLock
                val isSaved = runCatching { storage.save(data) }.isSuccess
                mutableState.update { if (it is AppState.Ready) it.copy(isUnsaved = !isSaved) else it }
            }
        }
    }
}
