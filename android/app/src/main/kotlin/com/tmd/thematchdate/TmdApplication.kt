package com.tmd.thematchdate

import android.app.Application
import android.webkit.CookieManager
import coil3.ImageLoader
import coil3.SingletonImageLoader
import coil3.network.okhttp.OkHttpNetworkFetcherFactory
import com.tmd.thematchdate.data.network.PersistentCookieJar
import com.tmd.thematchdate.data.network.TmdApiClient
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow

sealed class OAuthCallbackEvent {
    data class Success(val token: String) : OAuthCallbackEvent()
    data class Failure(val error: String) : OAuthCallbackEvent()
}

class TmdApplication : Application(), SingletonImageLoader.Factory {
    lateinit var cookieJar: PersistentCookieJar
        private set

    lateinit var apiClient: TmdApiClient
        private set

    private val _oauthEvents = MutableStateFlow<OAuthCallbackEvent?>(null)
    val oauthEvents: StateFlow<OAuthCallbackEvent?> = _oauthEvents.asStateFlow()

    override fun onCreate() {
        super.onCreate()
        instance = this
        cookieJar = PersistentCookieJar(this)
        apiClient = TmdApiClient(cookieJar)
    }

    fun emitOAuthSuccess(token: String) {
        apiClient.setSessionToken(token)
        runCatching {
            val baseUrl = BuildConfig.BASE_URL.trimEnd('/')
            val cm = CookieManager.getInstance()
            cm.setAcceptCookie(true)
            val secureFlag = if (baseUrl.startsWith("https://")) "; Secure" else ""
            cm.setCookie(baseUrl, "tmd_session=$token; Path=/; Max-Age=2592000; HttpOnly; SameSite=Lax$secureFlag")
            cm.flush()
        }
        _oauthEvents.value = OAuthCallbackEvent.Success(token)
    }

    fun emitOAuthError(error: String) {
        _oauthEvents.value = OAuthCallbackEvent.Failure(error)
    }

    fun consumeOAuthEvent() {
        _oauthEvents.value = null
    }

    override fun newImageLoader(context: android.content.Context): ImageLoader {
        return ImageLoader.Builder(context)
            .components {
                add(OkHttpNetworkFetcherFactory(callFactory = { apiClient.okHttpClient }))
            }
            .build()
    }

    companion object {
        lateinit var instance: TmdApplication
            private set
    }
}
