package com.tmd.thematchdate.ui.chat

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.tmd.thematchdate.TmdApplication
import com.tmd.thematchdate.data.model.ChatMessageDto
import com.tmd.thematchdate.data.model.ChatPartnerHeaderDto
import com.tmd.thematchdate.data.model.HistoryItemDto
import com.tmd.thematchdate.data.model.IncomingRequestDto
import com.tmd.thematchdate.data.model.MatchItemDto
import com.tmd.thematchdate.data.network.ApiResult
import kotlinx.coroutines.Job
import kotlinx.coroutines.async
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch

data class MatchesUiState(
    val matches: List<MatchItemDto> = emptyList(),
    val likedProfiles: List<HistoryItemDto> = emptyList(),
    val passedProfiles: List<HistoryItemDto> = emptyList(),
    val requests: List<IncomingRequestDto> = emptyList(),
    val isPaidForRequests: Boolean = false,
    val isLoading: Boolean = false,
    val isLoadingHistory: Boolean = false,
    val error: String? = null,
)

data class ChatUiState(
    val conversationId: String = "",
    val partner: ChatPartnerHeaderDto? = null,
    val messages: List<ChatMessageDto> = emptyList(),
    val isLoading: Boolean = false,
    val isSending: Boolean = false,
    val error: String? = null,
    val viewOnceStreamUrl: String? = null,
    val isOpeningViewOnce: Boolean = false,
)

class MatchesViewModel : ViewModel() {
    private val api = TmdApplication.instance.apiClient

    private val _matchesState = MutableStateFlow(MatchesUiState())
    val matchesState: StateFlow<MatchesUiState> = _matchesState.asStateFlow()

    private val _chatState = MutableStateFlow(ChatUiState())
    val chatState: StateFlow<ChatUiState> = _chatState.asStateFlow()

    private var pollingJob: Job? = null

    fun resolveMediaUrl(url: String?): String? = api.resolveMediaUrl(url)

    fun loadMatches() {
        viewModelScope.launch {
            _matchesState.update {
                it.copy(
                    isLoading = it.matches.isEmpty(),
                    isLoadingHistory = it.likedProfiles.isEmpty() && it.passedProfiles.isEmpty(),
                    error = null,
                )
            }
            coroutineScope {
                val matchesDeferred = async { api.getMatches() }
                val likedDeferred = async { api.getDiscoveryHistory("liked") }
                val passedDeferred = async { api.getDiscoveryHistory("passed") }
                val requestsDeferred = async { api.getChatRequests() }

                val matchesRes = matchesDeferred.await()
                val likedRes = likedDeferred.await()
                val passedRes = passedDeferred.await()
                val reqRes = requestsDeferred.await()

                _matchesState.update { cur ->
                    cur.copy(
                        matches = (matchesRes as? ApiResult.Success)?.data?.matches ?: cur.matches,
                        likedProfiles = (likedRes as? ApiResult.Success)?.data?.items ?: cur.likedProfiles,
                        passedProfiles = (passedRes as? ApiResult.Success)?.data?.items ?: cur.passedProfiles,
                        requests = (reqRes as? ApiResult.Success)?.data?.requests ?: cur.requests,
                        isPaidForRequests = (reqRes as? ApiResult.Success)?.data?.isPaid ?: cur.isPaidForRequests,
                        isLoading = false,
                        isLoadingHistory = false,
                        error = (matchesRes as? ApiResult.Error)?.message,
                    )
                }
            }
        }
    }

    fun acceptRequest(likeId: String, onMatched: (String?) -> Unit = {}) {
        viewModelScope.launch {
            when (val res = api.acceptRequest(likeId)) {
                is ApiResult.Success -> {
                    loadMatches()
                    onMatched(res.data.conversationId)
                }
                is ApiResult.Error -> {
                    _matchesState.update { it.copy(error = res.message) }
                }
            }
        }
    }

    fun declineRequest(likeId: String) {
        viewModelScope.launch {
            when (api.declineRequest(likeId)) {
                is ApiResult.Success -> loadMatches()
                is ApiResult.Error -> Unit
            }
        }
    }

    fun openConversation(conversationId: String) {
        pollingJob?.cancel()
        _chatState.value = ChatUiState(conversationId = conversationId, isLoading = true)

        viewModelScope.launch {
            when (val res = api.getMessages(conversationId = conversationId, includePartner = true)) {
                is ApiResult.Success -> {
                    _chatState.update {
                        it.copy(
                            partner = res.data.partner,
                            messages = res.data.messages,
                            isLoading = false,
                        )
                    }
                }
                is ApiResult.Error -> {
                    _chatState.update { it.copy(isLoading = false, error = res.message) }
                }
            }
        }

        // Poll every 3 seconds while conversation is open
        pollingJob = viewModelScope.launch {
            while (isActive) {
                delay(3000L)
                val currentConv = _chatState.value.conversationId
                if (currentConv != conversationId) break
                val res = api.getMessages(conversationId = conversationId, includePartner = false)
                if (res is ApiResult.Success) {
                    _chatState.update { it.copy(messages = res.data.messages) }
                }
            }
        }
    }

    fun closeConversation() {
        pollingJob?.cancel()
        pollingJob = null
    }

    fun sendMessage(text: String) {
        val trimmed = text.trim()
        val convId = _chatState.value.conversationId
        if (trimmed.isEmpty() || convId.isBlank()) return

        viewModelScope.launch {
            _chatState.update { it.copy(isSending = true, error = null) }
            when (val res = api.sendTextMessage(convId, trimmed)) {
                is ApiResult.Success -> {
                    val msg = res.data.message
                    _chatState.update { state ->
                        val updated = if (msg != null && state.messages.none { it.id == msg.id }) {
                            state.messages + msg
                        } else {
                            state.messages
                        }
                        state.copy(messages = updated, isSending = false)
                    }
                    loadMatches()
                }
                is ApiResult.Error -> {
                    _chatState.update { it.copy(isSending = false, error = res.message) }
                }
            }
        }
    }

    fun openViewOnce(mediaId: String) {
        viewModelScope.launch {
            _chatState.update { it.copy(isOpeningViewOnce = true, error = null) }
            when (val res = api.openViewOnceMedia(mediaId)) {
                is ApiResult.Success -> {
                    val token = res.data.streamToken
                    if (!token.isNullOrBlank()) {
                        val url = api.buildViewOnceStreamUrl(mediaId, token)
                        _chatState.update {
                            it.copy(
                                isOpeningViewOnce = false,
                                viewOnceStreamUrl = url,
                            )
                        }
                    } else {
                        _chatState.update {
                            it.copy(isOpeningViewOnce = false, error = "Unable to stream view-once photo")
                        }
                    }
                }
                is ApiResult.Error -> {
                    _chatState.update { it.copy(isOpeningViewOnce = false, error = res.message) }
                }
            }
        }
    }

    fun dismissViewOnce() {
        _chatState.update { it.copy(viewOnceStreamUrl = null) }
        val convId = _chatState.value.conversationId
        if (convId.isNotBlank()) {
            viewModelScope.launch {
                val res = api.getMessages(convId, includePartner = false)
                if (res is ApiResult.Success) {
                    _chatState.update { it.copy(messages = res.data.messages) }
                }
            }
        }
    }

    override fun onCleared() {
        super.onCleared()
        pollingJob?.cancel()
    }
}
