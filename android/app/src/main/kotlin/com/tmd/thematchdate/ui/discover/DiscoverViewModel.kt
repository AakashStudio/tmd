package com.tmd.thematchdate.ui.discover

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.tmd.thematchdate.TmdApplication
import com.tmd.thematchdate.data.model.CandidateCardDto
import com.tmd.thematchdate.data.model.MatchPopupDto
import com.tmd.thematchdate.data.network.ApiResult
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

data class DiscoverUiState(
    val candidates: List<CandidateCardDto> = emptyList(),
    val isLoading: Boolean = true,
    val error: String? = null,
    val swipesRemaining: Int? = null,
    val totalLimit: Int? = null,
    val cityFiltered: String = "",
    val matchPopup: MatchPopupDto? = null,
    val limitReachedMessage: String? = null,
    val bannerMessage: String? = null,
)

class DiscoverViewModel : ViewModel() {
    private val api = TmdApplication.instance.apiClient

    private val _uiState = MutableStateFlow(DiscoverUiState())
    val uiState: StateFlow<DiscoverUiState> = _uiState.asStateFlow()

    init {
        loadFeed()
    }

    fun resolvePhotoUrl(url: String?): String? = api.resolveMediaUrl(url)

    fun loadFeed(city: String? = null) {
        viewModelScope.launch {
            _uiState.update { it.copy(isLoading = true, error = null) }
            when (val res = api.getDiscoveryFeed(city = city, limit = 20)) {
                is ApiResult.Success -> {
                    _uiState.update {
                        it.copy(
                            candidates = res.data.candidates,
                            isLoading = false,
                            swipesRemaining = res.data.swipesRemaining,
                            totalLimit = res.data.totalLimit,
                            cityFiltered = res.data.cityFiltered,
                        )
                    }
                }
                is ApiResult.Error -> {
                    _uiState.update {
                        it.copy(isLoading = false, error = res.message)
                    }
                }
            }
        }
    }

    fun onSwipe(candidate: CandidateCardDto, direction: SwipeDirection, comment: String? = null) {
        val action = if (direction == SwipeDirection.RIGHT) "LIKE" else "PASS"

        // Optimistically remove card immediately so 60fps flow never stutters
        _uiState.update { state ->
            state.copy(
                candidates = state.candidates.filterNot { it.userId == candidate.userId },
                bannerMessage = null,
            )
        }

        viewModelScope.launch {
            when (val res = api.swipe(candidate.userId, action, comment)) {
                is ApiResult.Success -> {
                    _uiState.update { state ->
                        state.copy(
                            swipesRemaining = res.data.swipesRemaining,
                            totalLimit = res.data.totalLimit,
                            matchPopup = if (res.data.isMatch) res.data.match else state.matchPopup,
                        )
                    }
                    if (_uiState.value.candidates.size <= 3) {
                        appendMoreIfAvailable()
                    }
                }
                is ApiResult.Error -> {
                    if (res.statusCode == 429 || res.errorBody?.limitReached == true) {
                        // Restore card & show limit modal
                        _uiState.update { state ->
                            state.copy(
                                candidates = listOf(candidate) + state.candidates,
                                limitReachedMessage = res.message,
                                swipesRemaining = 0,
                            )
                        }
                    } else {
                        _uiState.update { it.copy(bannerMessage = res.message) }
                    }
                }
            }
        }
    }

    private fun appendMoreIfAvailable() {
        viewModelScope.launch {
            val res = api.getDiscoveryFeed(limit = 15)
            if (res is ApiResult.Success) {
                _uiState.update { state ->
                    val existingIds = state.candidates.map { it.userId }.toSet()
                    val fresh = res.data.candidates.filterNot { it.userId in existingIds }
                    state.copy(
                        candidates = state.candidates + fresh,
                        swipesRemaining = res.data.swipesRemaining,
                        totalLimit = res.data.totalLimit,
                    )
                }
            }
        }
    }

    fun rewindLastPass() {
        viewModelScope.launch {
            _uiState.update { it.copy(bannerMessage = null) }
            when (val res = api.rewind()) {
                is ApiResult.Success -> {
                    val restored = res.data.candidate
                    if (restored != null) {
                        _uiState.update { state ->
                            val deduped = state.candidates.filterNot { it.userId == restored.userId }
                            state.copy(candidates = listOf(restored) + deduped)
                        }
                    } else {
                        _uiState.update { it.copy(bannerMessage = "Rewound last pass") }
                    }
                }
                is ApiResult.Error -> {
                    _uiState.update { it.copy(bannerMessage = res.message) }
                }
            }
        }
    }

    fun dismissMatchPopup() {
        _uiState.update { it.copy(matchPopup = null) }
    }

    fun dismissLimitModal() {
        _uiState.update { it.copy(limitReachedMessage = null) }
    }

    fun clearBanner() {
        _uiState.update { it.copy(bannerMessage = null) }
    }
}
