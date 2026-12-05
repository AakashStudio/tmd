package com.tmd.thematchdate

import android.content.Intent
import android.graphics.Color
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.SystemBarStyle
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.Surface
import androidx.compose.ui.Modifier
import com.tmd.thematchdate.ui.theme.ObsidianCanvas
import com.tmd.thematchdate.ui.theme.TMDTheme

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        handleDeepLink(intent)

        enableEdgeToEdge(
            statusBarStyle = SystemBarStyle.dark(Color.TRANSPARENT),
            navigationBarStyle = SystemBarStyle.dark(Color.parseColor("#121217")),
        )
        setContent {
            TMDTheme {
                Surface(
                    modifier = Modifier.fillMaxSize(),
                    color = ObsidianCanvas,
                ) {
                    MainNavigation()
                }
            }
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        handleDeepLink(intent)
    }

    private fun handleDeepLink(intent: Intent?) {
        val data = intent?.data ?: return
        if (data.scheme != "tmd" || data.host != "auth") return

        val token = data.getQueryParameter("token")
        val error = data.getQueryParameter("error")
        when {
            !token.isNullOrBlank() -> TmdApplication.instance.emitOAuthSuccess(token)
            !error.isNullOrBlank() -> TmdApplication.instance.emitOAuthError(error)
        }
    }
}
