package com.tmd.thematchdate.data.network

import android.content.Context
import kotlinx.serialization.Serializable
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json
import okhttp3.Cookie
import okhttp3.CookieJar
import okhttp3.HttpUrl
import java.util.concurrent.ConcurrentHashMap

@Serializable
private data class StoredCookie(
    val name: String,
    val value: String,
    val expiresAt: Long,
    val domain: String,
    val path: String,
    val secure: Boolean,
    val httpOnly: Boolean,
    val hostOnly: Boolean,
) {
    fun toOkHttpCookie(): Cookie {
        val builder = Cookie.Builder()
            .name(name)
            .value(value)
            .expiresAt(expiresAt)
            .path(path)
        if (hostOnly) builder.hostOnlyDomain(domain) else builder.domain(domain)
        if (secure) builder.secure()
        if (httpOnly) builder.httpOnly()
        return builder.build()
    }

    companion object {
        fun fromOkHttpCookie(cookie: Cookie): StoredCookie = StoredCookie(
            name = cookie.name,
            value = cookie.value,
            expiresAt = cookie.expiresAt,
            domain = cookie.domain,
            path = cookie.path,
            secure = cookie.secure,
            httpOnly = cookie.httpOnly,
            hostOnly = cookie.hostOnly,
        )
    }
}

/**
 * Persists OkHttp cookies (including the HttpOnly `tmd_session` JWT cookie)
 * in SharedPreferences so sessions survive app restarts.
 */
class PersistentCookieJar(context: Context) : CookieJar {
    private val prefs = context.applicationContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
    private val json = Json { ignoreUnknownKeys = true }
    private val cache = ConcurrentHashMap<String, MutableList<Cookie>>()

    init {
        loadFromPrefs()
    }

    private fun loadFromPrefs() {
        val raw = prefs.getString(KEY_COOKIES, null) ?: return
        runCatching {
            val map = json.decodeFromString<Map<String, List<StoredCookie>>>(raw)
            val now = System.currentTimeMillis()
            map.forEach { (host, list) ->
                val valid = list.filter { it.expiresAt > now }.map { it.toOkHttpCookie() }.toMutableList()
                if (valid.isNotEmpty()) cache[host] = valid
            }
        }
    }

    private fun persistToPrefs() {
        val now = System.currentTimeMillis()
        val snapshot = cache.mapValues { (_, cookies) ->
            cookies.filter { it.expiresAt > now }.map { StoredCookie.fromOkHttpCookie(it) }
        }.filterValues { it.isNotEmpty() }
        prefs.edit().putString(KEY_COOKIES, json.encodeToString(snapshot)).apply()
    }

    @Synchronized
    override fun saveFromResponse(url: HttpUrl, cookies: List<Cookie>) {
        if (cookies.isEmpty()) return
        val host = url.host
        val current = cache.getOrPut(host) { mutableListOf() }
        cookies.forEach { incoming ->
            current.removeAll { it.name == incoming.name && it.domain == incoming.domain && it.path == incoming.path }
            if (incoming.expiresAt > System.currentTimeMillis() && incoming.value.isNotEmpty()) {
                current.add(incoming)
            }
        }
        persistToPrefs()
    }

    @Synchronized
    override fun loadForRequest(url: HttpUrl): List<Cookie> {
        val now = System.currentTimeMillis()
        val valid = mutableListOf<Cookie>()
        cache.forEach { (_, list) ->
            val iter = list.iterator()
            while (iter.hasNext()) {
                val c = iter.next()
                if (c.expiresAt <= now) {
                    iter.remove()
                } else if (c.matches(url)) {
                    valid.add(c)
                }
            }
        }
        return valid
    }

    @Synchronized
    fun clear() {
        cache.clear()
        prefs.edit().remove(KEY_COOKIES).apply()
    }

    companion object {
        private const val PREFS_NAME = "tmd_cookie_store"
        private const val KEY_COOKIES = "cookies_json"
    }
}
