package com.tmd.thematchdate.ui.web

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.content.Intent
import android.graphics.Color
import android.net.Uri
import android.os.Message
import android.view.ViewGroup
import android.webkit.CookieManager
import android.webkit.GeolocationPermissions
import android.webkit.PermissionRequest
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.compose.BackHandler
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.browser.customtabs.CustomTabsIntent
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.WifiOff
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.compose.LocalLifecycleOwner
import com.tmd.thematchdate.BuildConfig
import com.tmd.thematchdate.OAuthCallbackEvent
import com.tmd.thematchdate.TmdApplication
import com.tmd.thematchdate.ui.auth.SplashScreen
import com.tmd.thematchdate.ui.theme.BumbleGold
import com.tmd.thematchdate.ui.theme.ObsidianCanvas
import com.tmd.thematchdate.ui.theme.OnyxSurface
import com.tmd.thematchdate.ui.theme.TextMuted
import com.tmd.thematchdate.ui.theme.TextOnGold
import com.tmd.thematchdate.ui.theme.TextPrimary
import kotlinx.coroutines.delay

@SuppressLint("SetJavaScriptEnabled")
@Composable
fun TmdWebViewScreen(
    modifier: Modifier = Modifier,
) {
    val context = LocalContext.current
    val lifecycleOwner = LocalLifecycleOwner.current
    val baseUrl = remember { BuildConfig.BASE_URL.trimEnd('/') }

    var webViewRef by remember { mutableStateOf<WebView?>(null) }
    var popupWebView by remember { mutableStateOf<WebView?>(null) }
    var canGoBack by remember { mutableStateOf(false) }
    var isInitialLoad by remember { mutableStateOf(true) }
    var hasMainFrameError by remember { mutableStateOf(false) }

    var pendingFileCallback by remember { mutableStateOf<ValueCallback<Array<Uri>>?>(null) }
    var pendingWebPermissionRequest by remember { mutableStateOf<PermissionRequest?>(null) }
    var pendingGeoOrigin by remember { mutableStateOf<String?>(null) }
    var pendingGeoCallback by remember { mutableStateOf<GeolocationPermissions.Callback?>(null) }

    val fileChooserLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.StartActivityForResult(),
    ) { result ->
        val callback = pendingFileCallback
        pendingFileCallback = null
        if (callback == null) return@rememberLauncherForActivityResult

        val uris = WebChromeClient.FileChooserParams.parseResult(result.resultCode, result.data)
        if (uris != null) {
            callback.onReceiveValue(uris)
        } else if (result.resultCode == Activity.RESULT_OK && result.data?.data != null) {
            callback.onReceiveValue(arrayOf(result.data!!.data!!))
        } else {
            callback.onReceiveValue(null)
        }
    }

    val mediaPermissionLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.RequestMultiplePermissions(),
    ) { grants ->
        val webReq = pendingWebPermissionRequest
        pendingWebPermissionRequest = null
        if (webReq != null) {
            val allGranted = grants.values.any { it }
            if (allGranted) {
                runCatching { webReq.grant(webReq.resources) }
            } else {
                runCatching { webReq.deny() }
            }
        }
    }

    val locationPermissionLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.RequestMultiplePermissions(),
    ) { grants ->
        val cb = pendingGeoCallback
        val origin = pendingGeoOrigin
        pendingGeoCallback = null
        pendingGeoOrigin = null
        val granted = grants.values.any { it }
        cb?.invoke(origin, granted, false)
    }

    // Fail-safe: dismiss splash after 4 seconds even on slow network so WebView is visible
    LaunchedEffect(Unit) {
        delay(4000L)
        isInitialLoad = false
    }

    // Listen for tmd://auth OAuth deep-link handoffs and sync cookie directly into WebView
    LaunchedEffect(Unit) {
        TmdApplication.instance.oauthEvents.collect { event ->
            if (event == null) return@collect
            val wv = webViewRef ?: return@collect
            when (event) {
                is OAuthCallbackEvent.Success -> {
                    val cookieManager = CookieManager.getInstance()
                    cookieManager.setAcceptCookie(true)
                    val secureFlag = if (baseUrl.startsWith("https://")) "; Secure" else ""
                    val cookieValue = "tmd_session=${event.token}; Path=/; Max-Age=2592000; HttpOnly; SameSite=Lax$secureFlag"
                    cookieManager.setCookie(baseUrl, cookieValue)
                    cookieManager.flush()
                    hasMainFrameError = false
                    wv.loadUrl("$baseUrl/")
                    TmdApplication.instance.consumeOAuthEvent()
                }
                is OAuthCallbackEvent.Failure -> {
                    hasMainFrameError = false
                    wv.loadUrl("$baseUrl/?auth_error=${Uri.encode(event.error)}")
                    TmdApplication.instance.consumeOAuthEvent()
                }
            }
        }
    }

    DisposableEffect(lifecycleOwner) {
        val observer = LifecycleEventObserver { _, event ->
            when (event) {
                Lifecycle.Event.ON_RESUME -> webViewRef?.onResume()
                Lifecycle.Event.ON_PAUSE -> {
                    webViewRef?.onPause()
                    runCatching { CookieManager.getInstance().flush() }
                }
                else -> Unit
            }
        }
        lifecycleOwner.lifecycle.addObserver(observer)
        onDispose {
            lifecycleOwner.lifecycle.removeObserver(observer)
        }
    }

    BackHandler(enabled = popupWebView != null || canGoBack) {
        val popup = popupWebView
        if (popup != null) {
            if (popup.canGoBack()) {
                popup.goBack()
            } else {
                popup.destroy()
                popupWebView = null
            }
            return@BackHandler
        }

        val wv = webViewRef
        if (wv != null && wv.canGoBack()) {
            wv.goBack()
        }
    }

    fun launchGoogleAuthCustomTab(rawUri: Uri) {
        val targetUri = if (rawUri.getQueryParameter("platform") == "android") {
            rawUri
        } else {
            rawUri.buildUpon().appendQueryParameter("platform", "android").build()
        }
        runCatching {
            val customTabs = CustomTabsIntent.Builder()
                .setShowTitle(false)
                .build()
            customTabs.launchUrl(context, targetUri)
        }.onFailure {
            runCatching {
                context.startActivity(Intent(Intent.ACTION_VIEW, targetUri))
            }
        }
    }

    fun handleUrlRouting(url: String?): Boolean {
        if (url.isNullOrBlank()) return false
        val uri = Uri.parse(url)
        val scheme = uri.scheme?.lowercase().orEmpty()
        val host = uri.host?.lowercase().orEmpty()
        val path = uri.path.orEmpty()

        // 1. Custom TMD auth callback deep link
        if (scheme == "tmd" && host == "auth") {
            val token = uri.getQueryParameter("token")
            val err = uri.getQueryParameter("error")
            if (!token.isNullOrBlank()) TmdApplication.instance.emitOAuthSuccess(token)
            else if (!err.isNullOrBlank()) TmdApplication.instance.emitOAuthError(err)
            return true
        }

        // 2. Non-HTTP schemes (UPI, PhonePe, GPay, Paytm, tel, mailto, WhatsApp, intent://)
        if (scheme !in setOf("http", "https")) {
            runCatching {
                if (scheme == "intent") {
                    val intent = Intent.parseUri(url, Intent.URI_INTENT_SCHEME)
                    context.startActivity(intent)
                } else {
                    context.startActivity(Intent(Intent.ACTION_VIEW, uri))
                }
            }
            return true
        }

        // 3. Google OAuth must run in Chrome Custom Tabs because Google blocks embedded WebViews
        val isGoogleOAuthStart = path.startsWith("/api/auth/google") && !path.startsWith("/api/auth/google/callback")
        if (isGoogleOAuthStart || host == "accounts.google.com") {
            val authUri = if (isGoogleOAuthStart) uri else Uri.parse("$baseUrl/api/auth/google?platform=android")
            launchGoogleAuthCustomTab(authUri)
            return true
        }

        // 4. External Maps & WhatsApp links open native apps
        if (host in setOf("wa.me", "api.whatsapp.com", "maps.google.com", "goo.gl", "maps.app.goo.gl")) {
            runCatching {
                context.startActivity(Intent(Intent.ACTION_VIEW, uri))
            }
            return true
        }

        return false
    }

    Box(
        modifier = modifier
            .fillMaxSize()
            .background(ObsidianCanvas)
            .statusBarsPadding()
            .navigationBarsPadding()
            .imePadding(),
    ) {
        AndroidView(
            modifier = Modifier.fillMaxSize(),
            factory = { ctx ->
                WebView(ctx).apply {
                    layoutParams = ViewGroup.LayoutParams(
                        ViewGroup.LayoutParams.MATCH_PARENT,
                        ViewGroup.LayoutParams.MATCH_PARENT,
                    )
                    setBackgroundColor(Color.parseColor("#08080B"))

                    val cookieManager = CookieManager.getInstance()
                    cookieManager.setAcceptCookie(true)
                    cookieManager.setAcceptThirdPartyCookies(this, true)

                    settings.apply {
                        javaScriptEnabled = true
                        domStorageEnabled = true
                        allowFileAccess = true
                        allowContentAccess = true
                        javaScriptCanOpenWindowsAutomatically = true
                        setSupportMultipleWindows(true)
                        mediaPlaybackRequiresUserGesture = false
                        loadWithOverviewMode = true
                        useWideViewPort = true
                        setGeolocationEnabled(true)
                        mixedContentMode = WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE
                    }

                    webViewClient = object : WebViewClient() {
                        override fun shouldOverrideUrlLoading(
                            view: WebView?,
                            request: WebResourceRequest?,
                        ): Boolean {
                            return handleUrlRouting(request?.url?.toString())
                        }

                        override fun onPageFinished(view: WebView?, url: String?) {
                            super.onPageFinished(view, url)
                            canGoBack = view?.canGoBack() == true
                            isInitialLoad = false
                            runCatching { CookieManager.getInstance().flush() }
                        }

                        override fun doUpdateVisitedHistory(
                            view: WebView?,
                            url: String?,
                            isReload: Boolean,
                        ) {
                            super.doUpdateVisitedHistory(view, url, isReload)
                            canGoBack = view?.canGoBack() == true
                        }

                        override fun onReceivedError(
                            view: WebView?,
                            request: WebResourceRequest?,
                            error: WebResourceError?,
                        ) {
                            super.onReceivedError(view, request, error)
                            if (request?.isForMainFrame == true) {
                                hasMainFrameError = true
                                isInitialLoad = false
                            }
                        }
                    }

                    webChromeClient = object : WebChromeClient() {
                        override fun onShowFileChooser(
                            webView: WebView?,
                            filePathCallback: ValueCallback<Array<Uri>>?,
                            fileChooserParams: FileChooserParams?,
                        ): Boolean {
                            pendingFileCallback?.onReceiveValue(null)
                            pendingFileCallback = filePathCallback
                            val chooserIntent = runCatching {
                                fileChooserParams?.createIntent()
                            }.getOrNull() ?: Intent(Intent.ACTION_GET_CONTENT).apply {
                                addCategory(Intent.CATEGORY_OPENABLE)
                                type = "image/*"
                            }
                            return try {
                                fileChooserLauncher.launch(chooserIntent)
                                true
                            } catch (_: Exception) {
                                pendingFileCallback = null
                                false
                            }
                        }

                        override fun onPermissionRequest(request: PermissionRequest?) {
                            if (request == null) return
                            val needed = mutableListOf<String>()
                            if (PermissionRequest.RESOURCE_VIDEO_CAPTURE in request.resources) {
                                needed.add(Manifest.permission.CAMERA)
                            }
                            if (PermissionRequest.RESOURCE_AUDIO_CAPTURE in request.resources) {
                                needed.add(Manifest.permission.RECORD_AUDIO)
                            }
                            if (needed.isEmpty()) {
                                request.grant(request.resources)
                            } else {
                                pendingWebPermissionRequest = request
                                mediaPermissionLauncher.launch(needed.toTypedArray())
                            }
                        }

                        override fun onGeolocationPermissionsShowPrompt(
                            origin: String?,
                            callback: GeolocationPermissions.Callback?,
                        ) {
                            pendingGeoOrigin = origin
                            pendingGeoCallback = callback
                            locationPermissionLauncher.launch(
                                arrayOf(
                                    Manifest.permission.ACCESS_FINE_LOCATION,
                                    Manifest.permission.ACCESS_COARSE_LOCATION,
                                ),
                            )
                        }

                        override fun onCreateWindow(
                            view: WebView?,
                            isDialog: Boolean,
                            isUserGesture: Boolean,
                            resultMsg: Message?,
                        ): Boolean {
                            val transport = resultMsg?.obj as? WebView.WebViewTransport ?: return false
                            val child = WebView(ctx).apply {
                                settings.javaScriptEnabled = true
                                settings.domStorageEnabled = true
                                setBackgroundColor(Color.parseColor("#08080B"))
                                CookieManager.getInstance().setAcceptThirdPartyCookies(this, true)
                                webViewClient = object : WebViewClient() {
                                    override fun shouldOverrideUrlLoading(
                                        v: WebView?,
                                        req: WebResourceRequest?,
                                    ): Boolean {
                                        return handleUrlRouting(req?.url?.toString())
                                    }
                                }
                                webChromeClient = object : WebChromeClient() {
                                    override fun onCloseWindow(window: WebView?) {
                                        popupWebView?.destroy()
                                        popupWebView = null
                                    }
                                }
                            }
                            popupWebView = child
                            transport.webView = child
                            resultMsg.sendToTarget()
                            return true
                        }
                    }

                    webViewRef = this
                    loadUrl("$baseUrl/")
                }
            },
        )

        if (hasMainFrameError) {
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .background(ObsidianCanvas)
                    .padding(24.dp),
                contentAlignment = Alignment.Center,
            ) {
                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    Icon(
                        imageVector = Icons.Rounded.WifiOff,
                        contentDescription = null,
                        tint = BumbleGold,
                        modifier = Modifier.size(54.dp),
                    )
                    Spacer(modifier = Modifier.height(14.dp))
                    Text(
                        text = "Unable to connect to TMD",
                        style = MaterialTheme.typography.headlineSmall,
                        color = TextPrimary,
                        textAlign = TextAlign.Center,
                    )
                    Spacer(modifier = Modifier.height(6.dp))
                    Text(
                        text = "Please check your internet connection and tap Retry.",
                        style = MaterialTheme.typography.bodyMedium,
                        color = TextMuted,
                        textAlign = TextAlign.Center,
                    )
                    Spacer(modifier = Modifier.height(22.dp))
                    Button(
                        onClick = {
                            hasMainFrameError = false
                            webViewRef?.loadUrl("$baseUrl/")
                        },
                        shape = RoundedCornerShape(50),
                        colors = ButtonDefaults.buttonColors(
                            containerColor = BumbleGold,
                            contentColor = TextOnGold,
                        ),
                    ) {
                        Text("Retry", fontWeight = FontWeight.Bold)
                    }
                }
            }
        }

        if (isInitialLoad) {
            SplashScreen()
        }
    }

    val activePopup = popupWebView
    if (activePopup != null) {
        Dialog(
            onDismissRequest = {
                activePopup.destroy()
                popupWebView = null
            },
            properties = DialogProperties(usePlatformDefaultWidth = false),
        ) {
            Column(
                modifier = Modifier
                    .fillMaxSize()
                    .background(OnyxSurface)
                    .statusBarsPadding()
                    .navigationBarsPadding(),
            ) {
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 8.dp, vertical = 4.dp),
                    contentAlignment = Alignment.CenterEnd,
                ) {
                    IconButton(
                        onClick = {
                            activePopup.destroy()
                            popupWebView = null
                        },
                    ) {
                        Icon(
                            imageVector = Icons.Rounded.Close,
                            contentDescription = "Close",
                            tint = TextPrimary,
                        )
                    }
                }
                AndroidView(
                    modifier = Modifier
                        .fillMaxWidth()
                        .weight(1f),
                    factory = { activePopup },
                )
            }
        }
    }
}
