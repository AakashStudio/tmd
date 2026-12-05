package com.tmd.thematchdate.data.network

import com.tmd.thematchdate.BuildConfig
import com.tmd.thematchdate.data.model.ApiErrorResponse
import com.tmd.thematchdate.data.model.AuthMeResponse
import com.tmd.thematchdate.data.model.ChatMessagesResponse
import com.tmd.thematchdate.data.model.ChatRequestsResponse
import com.tmd.thematchdate.data.model.DiscoveryFeedResponse
import com.tmd.thematchdate.data.model.DiscoveryHistoryResponse
import com.tmd.thematchdate.data.model.EventsResponse
import com.tmd.thematchdate.data.model.MatchesResponse
import com.tmd.thematchdate.data.model.PlansResponse
import com.tmd.thematchdate.data.model.RequestActionRequest
import com.tmd.thematchdate.data.model.RequestActionResponse
import com.tmd.thematchdate.data.model.RewindResponse
import com.tmd.thematchdate.data.model.SendMessageRequest
import com.tmd.thematchdate.data.model.SendMessageResponse
import com.tmd.thematchdate.data.model.SendOtpRequest
import com.tmd.thematchdate.data.model.SendOtpResponse
import com.tmd.thematchdate.data.model.SwipeRequest
import com.tmd.thematchdate.data.model.SwipeResponse
import com.tmd.thematchdate.data.model.VerifyOtpRequest
import com.tmd.thematchdate.data.model.VerifyOtpResponse
import com.tmd.thematchdate.data.model.ViewOnceOpenResponse
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json
import okhttp3.Cookie
import okhttp3.HttpUrl.Companion.toHttpUrlOrNull
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import java.io.IOException
import java.util.concurrent.TimeUnit

sealed class ApiResult<out T> {
    data class Success<T>(val data: T) : ApiResult<T>()
    data class Error(
        val message: String,
        val statusCode: Int = 0,
        val errorBody: ApiErrorResponse? = null,
    ) : ApiResult<Nothing>()
}

class TmdApiClient(
    private val cookieJar: PersistentCookieJar,
    val baseUrl: String = BuildConfig.BASE_URL,
) {
    val json = Json {
        ignoreUnknownKeys = true
        coerceInputValues = true
        isLenient = true
    }

    val okHttpClient: OkHttpClient = OkHttpClient.Builder()
        .cookieJar(cookieJar)
        .connectTimeout(20, TimeUnit.SECONDS)
        .readTimeout(25, TimeUnit.SECONDS)
        .writeTimeout(25, TimeUnit.SECONDS)
        .build()

    private val jsonMediaType = "application/json; charset=utf-8".toMediaType()

    fun resolveMediaUrl(url: String?): String? {
        if (url.isNullOrBlank()) return null
        return if (url.startsWith("http://") || url.startsWith("https://")) {
            url
        } else {
            val cleanBase = baseUrl.trimEnd('/')
            val cleanPath = if (url.startsWith("/")) url else "/$url"
            "$cleanBase$cleanPath"
        }
    }

    fun setSessionToken(token: String) {
        val url = baseUrl.toHttpUrlOrNull() ?: return
        val expiresAt = System.currentTimeMillis() + (30L * 24 * 60 * 60 * 1000)
        val cookie = Cookie.Builder()
            .name("tmd_session")
            .value(token)
            .domain(url.host)
            .path("/")
            .expiresAt(expiresAt)
            .httpOnly()
            .apply { if (url.isHttps) secure() }
            .build()
        cookieJar.saveFromResponse(url, listOf(cookie))
    }

    fun googleAuthUrl(): String = "${baseUrl.trimEnd('/')}/api/auth/google?platform=android"

    private suspend inline fun <reified T> get(path: String): ApiResult<T> = withContext(Dispatchers.IO) {
        val req = Request.Builder()
            .url("${baseUrl.trimEnd('/')}$path")
            .get()
            .build()
        execute(req)
    }

    private suspend inline fun <reified Req, reified Res> post(
        path: String,
        bodyObj: Req,
    ): ApiResult<Res> = withContext(Dispatchers.IO) {
        val rawBody = json.encodeToString(bodyObj)
        val req = Request.Builder()
            .url("${baseUrl.trimEnd('/')}$path")
            .post(rawBody.toRequestBody(jsonMediaType))
            .build()
        execute(req)
    }

    private suspend inline fun <reified Res> postEmpty(path: String): ApiResult<Res> = withContext(Dispatchers.IO) {
        val req = Request.Builder()
            .url("${baseUrl.trimEnd('/')}$path")
            .post("{}".toRequestBody(jsonMediaType))
            .build()
        execute(req)
    }

    private inline fun <reified T> execute(request: Request): ApiResult<T> {
        return try {
            okHttpClient.newCall(request).execute().use { response ->
                val raw = response.body?.string().orEmpty()
                if (response.isSuccessful) {
                    val parsed = json.decodeFromString<T>(raw)
                    ApiResult.Success(parsed)
                } else {
                    val errObj = runCatching { json.decodeFromString<ApiErrorResponse>(raw) }.getOrNull()
                    ApiResult.Error(
                        message = errObj?.error ?: "Request failed (${response.code})",
                        statusCode = response.code,
                        errorBody = errObj,
                    )
                }
            }
        } catch (e: IOException) {
            ApiResult.Error("Network error: ${e.localizedMessage ?: "Check your internet connection"}")
        } catch (e: Exception) {
            ApiResult.Error("Unexpected error: ${e.localizedMessage ?: "Unknown"}")
        }
    }

    // --- Auth ---
    suspend fun getMe(): ApiResult<AuthMeResponse> = get("/api/auth/me")

    suspend fun sendOtp(provider: String, identifier: String): ApiResult<SendOtpResponse> =
        post("/api/auth/send-otp", SendOtpRequest(provider = provider, identifier = identifier))

    suspend fun verifyOtp(provider: String, identifier: String, otp: String): ApiResult<VerifyOtpResponse> =
        post("/api/auth/verify-otp", VerifyOtpRequest(provider = provider, identifier = identifier, otp = otp))

    suspend fun logout() {
        withContext(Dispatchers.IO) {
            runCatching {
                val req = Request.Builder()
                    .url("${baseUrl.trimEnd('/')}/api/auth/logout")
                    .post("{}".toRequestBody(jsonMediaType))
                    .build()
                okHttpClient.newCall(req).execute().close()
            }
            cookieJar.clear()
        }
    }

    // --- Discovery ---
    suspend fun getDiscoveryFeed(city: String? = null, limit: Int = 20): ApiResult<DiscoveryFeedResponse> {
        val query = buildString {
            append("/api/discovery/feed?limit=$limit")
            if (!city.isNullOrBlank()) {
                append("&city=${java.net.URLEncoder.encode(city, "UTF-8")}")
            }
        }
        return get(query)
    }

    suspend fun swipe(
        targetUserId: String,
        action: String,
        comment: String? = null,
    ): ApiResult<SwipeResponse> = post(
        "/api/discovery/swipe",
        SwipeRequest(targetUserId = targetUserId, action = action, comment = comment),
    )

    suspend fun rewind(): ApiResult<RewindResponse> = postEmpty("/api/discovery/rewind")

    // --- Matches & Chat ---
    suspend fun getMatches(): ApiResult<MatchesResponse> = get("/api/matches")

    suspend fun getDiscoveryHistory(type: String): ApiResult<DiscoveryHistoryResponse> =
        get("/api/discovery/history?type=$type")

    suspend fun getChatRequests(): ApiResult<ChatRequestsResponse> = get("/api/chat/requests")

    suspend fun acceptRequest(likeId: String): ApiResult<RequestActionResponse> =
        post("/api/chat/accept-request", RequestActionRequest(likeId = likeId))

    suspend fun declineRequest(likeId: String): ApiResult<RequestActionResponse> =
        post("/api/chat/decline-request", RequestActionRequest(likeId = likeId))

    suspend fun getMessages(
        conversationId: String,
        cursor: String? = null,
        direction: String = "before",
        includePartner: Boolean = true,
    ): ApiResult<ChatMessagesResponse> {
        val query = buildString {
            append("/api/chat/$conversationId/messages?limit=50&direction=$direction&includePartner=$includePartner")
            if (!cursor.isNullOrBlank()) append("&cursor=$cursor")
        }
        return get(query)
    }

    suspend fun sendTextMessage(conversationId: String, text: String): ApiResult<SendMessageResponse> =
        post("/api/chat/$conversationId/messages", SendMessageRequest(type = "TEXT", content = text))

    suspend fun openViewOnceMedia(mediaId: String): ApiResult<ViewOnceOpenResponse> =
        postEmpty("/api/chat/view-once/$mediaId/open")

    fun buildViewOnceStreamUrl(mediaId: String, token: String): String =
        "${baseUrl.trimEnd('/')}/api/chat/view-once/$mediaId/stream?token=${java.net.URLEncoder.encode(token, "UTF-8")}"

    // --- Events & Plans ---
    suspend fun getEvents(category: String? = null, scope: String? = null): ApiResult<EventsResponse> {
        val params = mutableListOf<String>()
        if (!category.isNullOrBlank() && category != "ALL") params.add("category=$category")
        if (!scope.isNullOrBlank()) params.add("scope=$scope")
        val suffix = if (params.isNotEmpty()) "?${params.joinToString("&")}" else ""
        return get("/api/events$suffix")
    }

    suspend fun getPlans(): ApiResult<PlansResponse> = get("/api/plans")
}
