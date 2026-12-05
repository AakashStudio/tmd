package com.tmd.thematchdate.ui.auth

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.tmd.thematchdate.OAuthCallbackEvent
import com.tmd.thematchdate.TmdApplication
import com.tmd.thematchdate.data.model.AuthenticatedUserDto
import com.tmd.thematchdate.data.network.ApiResult
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

enum class AuthStep {
    SPLASH,
    INPUT_IDENTIFIER,
    VERIFY_OTP,
    AUTHENTICATED,
}

enum class AuthMethod(val provider: String, val label: String) {
    PHONE("PHONE_OTP", "Phone"),
    EMAIL("EMAIL_OTP", "Email"),
}

data class AuthUiState(
    val step: AuthStep = AuthStep.SPLASH,
    val method: AuthMethod = AuthMethod.PHONE,
    val identifier: String = "",
    val otp: String = "",
    val devOtpHint: String? = null,
    val isLoading: Boolean = false,
    val error: String? = null,
    val currentUser: AuthenticatedUserDto? = null,
    val hasProfile: Boolean = false,
)

class AuthViewModel : ViewModel() {
    private val api = TmdApplication.instance.apiClient

    private val _uiState = MutableStateFlow(AuthUiState())
    val uiState: StateFlow<AuthUiState> = _uiState.asStateFlow()

    init {
        checkSession()
        observeOAuthDeepLinks()
    }

    private fun observeOAuthDeepLinks() {
        viewModelScope.launch {
            TmdApplication.instance.oauthEvents.collect { event ->
                when (event) {
                    is OAuthCallbackEvent.Success -> checkSession()
                    is OAuthCallbackEvent.Failure -> {
                        _uiState.update {
                            it.copy(
                                step = AuthStep.INPUT_IDENTIFIER,
                                isLoading = false,
                                error = "Google Sign-In failed (${event.error}). Please try again.",
                            )
                        }
                    }
                    null -> Unit
                }
            }
        }
    }

    fun checkSession() {
        viewModelScope.launch {
            _uiState.update { it.copy(step = AuthStep.SPLASH, error = null) }
            when (val res = api.getMe()) {
                is ApiResult.Success -> {
                    if (res.data.user != null) {
                        _uiState.update {
                            it.copy(
                                step = AuthStep.AUTHENTICATED,
                                currentUser = res.data.user,
                                hasProfile = res.data.hasProfile,
                                isLoading = false,
                            )
                        }
                    } else {
                        _uiState.update { it.copy(step = AuthStep.INPUT_IDENTIFIER, isLoading = false) }
                    }
                }
                is ApiResult.Error -> {
                    _uiState.update { it.copy(step = AuthStep.INPUT_IDENTIFIER, isLoading = false) }
                }
            }
        }
    }

    fun setMethod(method: AuthMethod) {
        _uiState.update { it.copy(method = method, identifier = "", error = null) }
    }

    fun updateIdentifier(value: String) {
        _uiState.update { it.copy(identifier = value, error = null) }
    }

    fun updateOtp(value: String) {
        val digits = value.filter { it.isDigit() }.take(6)
        _uiState.update { it.copy(otp = digits, error = null) }
    }

    fun backToIdentifier() {
        _uiState.update { it.copy(step = AuthStep.INPUT_IDENTIFIER, otp = "", devOtpHint = null, error = null) }
    }

    fun sendOtp() {
        val state = _uiState.value
        val trimmed = state.identifier.trim()
        if (trimmed.length < 3) {
            _uiState.update { it.copy(error = "Please enter a valid ${state.method.label.lowercase()}") }
            return
        }
        viewModelScope.launch {
            _uiState.update { it.copy(isLoading = true, error = null) }
            when (val res = api.sendOtp(state.method.provider, trimmed)) {
                is ApiResult.Success -> {
                    _uiState.update {
                        it.copy(
                            step = AuthStep.VERIFY_OTP,
                            isLoading = false,
                            devOtpHint = res.data.devOtp,
                            otp = res.data.devOtp ?: "",
                        )
                    }
                }
                is ApiResult.Error -> {
                    _uiState.update { it.copy(isLoading = false, error = res.message) }
                }
            }
        }
    }

    fun verifyOtp() {
        val state = _uiState.value
        if (state.otp.length != 6) {
            _uiState.update { it.copy(error = "Enter the 6-digit OTP") }
            return
        }
        viewModelScope.launch {
            _uiState.update { it.copy(isLoading = true, error = null) }
            when (val res = api.verifyOtp(state.method.provider, state.identifier.trim(), state.otp)) {
                is ApiResult.Success -> {
                    when (val me = api.getMe()) {
                        is ApiResult.Success -> {
                            _uiState.update {
                                it.copy(
                                    step = AuthStep.AUTHENTICATED,
                                    currentUser = me.data.user,
                                    hasProfile = me.data.hasProfile,
                                    isLoading = false,
                                )
                            }
                        }
                        is ApiResult.Error -> {
                            _uiState.update {
                                it.copy(
                                    step = AuthStep.AUTHENTICATED,
                                    hasProfile = res.data.hasProfile,
                                    isLoading = false,
                                )
                            }
                        }
                    }
                }
                is ApiResult.Error -> {
                    _uiState.update { it.copy(isLoading = false, error = res.message) }
                }
            }
        }
    }

    fun logout() {
        viewModelScope.launch {
            api.logout()
            _uiState.value = AuthUiState(step = AuthStep.INPUT_IDENTIFIER)
        }
    }
}
