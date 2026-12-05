package com.tmd.thematchdate.ui.auth

import android.content.Intent
import android.net.Uri
import androidx.browser.customtabs.CustomTabsIntent
import androidx.compose.animation.AnimatedContent
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowBack
import androidx.compose.material.icons.rounded.Favorite
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Checkbox
import androidx.compose.material3.CheckboxDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.tmd.thematchdate.TmdApplication
import com.tmd.thematchdate.ui.theme.AmberGold
import com.tmd.thematchdate.ui.theme.BorderCard
import com.tmd.thematchdate.ui.theme.BumbleGold
import com.tmd.thematchdate.ui.theme.ElevatedSlate
import com.tmd.thematchdate.ui.theme.ErrorRed
import com.tmd.thematchdate.ui.theme.InputSurface
import com.tmd.thematchdate.ui.theme.ObsidianCanvas
import com.tmd.thematchdate.ui.theme.OnyxSurface
import com.tmd.thematchdate.ui.theme.TextMuted
import com.tmd.thematchdate.ui.theme.TextOnGold
import com.tmd.thematchdate.ui.theme.TextPrimary
import com.tmd.thematchdate.ui.theme.TextSecondary

@Composable
fun SplashScreen() {
    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(ObsidianCanvas),
        contentAlignment = Alignment.Center,
    ) {
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            Box(
                modifier = Modifier
                    .size(84.dp)
                    .clip(CircleShape)
                    .background(Brush.linearGradient(listOf(AmberGold, BumbleGold))),
                contentAlignment = Alignment.Center,
            ) {
                Icon(
                    imageVector = Icons.Rounded.Favorite,
                    contentDescription = "TMD",
                    tint = TextOnGold,
                    modifier = Modifier.size(44.dp),
                )
            }
            Spacer(modifier = Modifier.height(18.dp))
            Text(
                text = "TMD",
                style = MaterialTheme.typography.displaySmall,
                color = BumbleGold,
            )
            Text(
                text = "The Match Date",
                style = MaterialTheme.typography.bodyMedium,
                color = TextMuted,
            )
            Spacer(modifier = Modifier.height(28.dp))
            CircularProgressIndicator(
                color = BumbleGold,
                modifier = Modifier.size(28.dp),
                strokeWidth = 3.dp,
            )
        }
    }
}

@Composable
fun AuthScreen(
    uiState: AuthUiState,
    onSelectMethod: (AuthMethod) -> Unit,
    onIdentifierChange: (String) -> Unit,
    onOtpChange: (String) -> Unit,
    onSendOtp: () -> Unit,
    onVerifyOtp: () -> Unit,
    onBackToIdentifier: () -> Unit,
) {
    val context = LocalContext.current
    var consentAccepted by remember { mutableStateOf(false) }
    var consentNotice by remember { mutableStateOf<String?>(null) }

    fun launchGoogleAuth() {
        val uri = Uri.parse(TmdApplication.instance.apiClient.googleAuthUrl())
        runCatching {
            val customTabs = CustomTabsIntent.Builder()
                .setShowTitle(true)
                .build()
            customTabs.launchUrl(context, uri)
        }.onFailure {
            runCatching {
                context.startActivity(Intent(Intent.ACTION_VIEW, uri))
            }
        }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(ObsidianCanvas)
            .safeDrawingPadding()
            .verticalScroll(rememberScrollState())
            .padding(horizontal = 24.dp, vertical = 20.dp),
        verticalArrangement = Arrangement.SpaceBetween,
    ) {
        Column {
            Spacer(modifier = Modifier.height(16.dp))
            Row(verticalAlignment = Alignment.CenterVertically) {
                Box(
                    modifier = Modifier
                        .size(46.dp)
                        .clip(CircleShape)
                        .background(Brush.linearGradient(listOf(AmberGold, BumbleGold))),
                    contentAlignment = Alignment.Center,
                ) {
                    Icon(
                        imageVector = Icons.Rounded.Favorite,
                        contentDescription = null,
                        tint = TextOnGold,
                        modifier = Modifier.size(24.dp),
                    )
                }
                Spacer(modifier = Modifier.size(12.dp))
                Column {
                    Text(
                        text = "The Match Date",
                        style = MaterialTheme.typography.titleLarge,
                        color = TextPrimary,
                    )
                    Text(
                        text = "India's Curated Dating & Mixers",
                        style = MaterialTheme.typography.labelSmall,
                        color = BumbleGold,
                    )
                }
            }

            Spacer(modifier = Modifier.height(32.dp))

            AnimatedContent(targetState = uiState.step, label = "auth_step") { step ->
                when (step) {
                    AuthStep.INPUT_IDENTIFIER -> {
                        Column {
                            Text(
                                text = "Sign in to TMD",
                                style = MaterialTheme.typography.headlineMedium,
                                color = TextPrimary,
                            )
                            Spacer(modifier = Modifier.height(6.dp))
                            Text(
                                text = "Real Dates. Real Chemistry.",
                                style = MaterialTheme.typography.bodyMedium,
                                color = TextMuted,
                            )
                            Spacer(modifier = Modifier.height(22.dp))

                            // Primary Action: Continue with Google (Chrome Custom Tabs -> tmd://auth)
                            OutlinedButton(
                                onClick = {
                                    if (!consentAccepted) {
                                        consentNotice = "Confirm 18+ below to continue with Google."
                                    } else {
                                        consentNotice = null
                                        launchGoogleAuth()
                                    }
                                },
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .height(54.dp),
                                shape = RoundedCornerShape(50),
                            ) {
                                Box(
                                    modifier = Modifier
                                        .size(24.dp)
                                        .clip(CircleShape)
                                        .background(Color.White),
                                    contentAlignment = Alignment.Center,
                                ) {
                                    Text(
                                        text = "G",
                                        color = Color(0xFF4285F4),
                                        fontWeight = FontWeight.Black,
                                        fontSize = 14.sp,
                                    )
                                }
                                Spacer(modifier = Modifier.width(10.dp))
                                Text(
                                    text = "Continue with Google",
                                    color = TextPrimary,
                                    fontWeight = FontWeight.Bold,
                                    fontSize = 15.sp,
                                )
                            }

                            if (!consentNotice.isNullOrBlank()) {
                                Spacer(modifier = Modifier.height(12.dp))
                                Column(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .clip(RoundedCornerShape(14.dp))
                                        .background(ElevatedSlate)
                                        .border(1.dp, BumbleGold.copy(alpha = 0.6f), RoundedCornerShape(14.dp))
                                        .padding(12.dp),
                                ) {
                                    Text(
                                        text = consentNotice!!,
                                        color = BumbleGold,
                                        style = MaterialTheme.typography.bodyMedium,
                                    )
                                    Spacer(modifier = Modifier.height(6.dp))
                                    TextButton(
                                        onClick = {
                                            consentAccepted = true
                                            consentNotice = null
                                            launchGoogleAuth()
                                        },
                                    ) {
                                        Text(
                                            text = "I confirm 18+ & Continue with Google ->",
                                            color = BumbleGold,
                                            fontWeight = FontWeight.ExtraBold,
                                        )
                                    }
                                }
                            }

                            Spacer(modifier = Modifier.height(18.dp))
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                verticalAlignment = Alignment.CenterVertically,
                            ) {
                                HorizontalDivider(modifier = Modifier.weight(1f), color = BorderCard)
                                Text(
                                    text = "  OR OTP SIGN IN  ",
                                    color = TextMuted,
                                    style = MaterialTheme.typography.labelSmall,
                                )
                                HorizontalDivider(modifier = Modifier.weight(1f), color = BorderCard)
                            }
                            Spacer(modifier = Modifier.height(18.dp))

                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .clip(RoundedCornerShape(50))
                                    .background(OnyxSurface)
                                    .border(1.dp, BorderCard, RoundedCornerShape(50))
                                    .padding(4.dp),
                            ) {
                                AuthMethod.entries.forEach { method ->
                                    val selected = uiState.method == method
                                    Box(
                                        modifier = Modifier
                                            .weight(1f)
                                            .clip(RoundedCornerShape(50))
                                            .background(if (selected) BumbleGold else OnyxSurface)
                                            .clickable { onSelectMethod(method) }
                                            .padding(vertical = 11.dp),
                                        contentAlignment = Alignment.Center,
                                    ) {
                                        Text(
                                            text = method.label,
                                            fontWeight = FontWeight.Bold,
                                            color = if (selected) TextOnGold else TextSecondary,
                                        )
                                    }
                                }
                            }

                            Spacer(modifier = Modifier.height(16.dp))

                            OutlinedTextField(
                                value = uiState.identifier,
                                onValueChange = onIdentifierChange,
                                modifier = Modifier.fillMaxWidth(),
                                singleLine = true,
                                label = {
                                    Text(
                                        if (uiState.method == AuthMethod.PHONE) "WhatsApp Number (e.g. 9876543210)"
                                        else "Email Address",
                                    )
                                },
                                keyboardOptions = KeyboardOptions(
                                    keyboardType = if (uiState.method == AuthMethod.PHONE) {
                                        KeyboardType.Phone
                                    } else {
                                        KeyboardType.Email
                                    },
                                    imeAction = ImeAction.Done,
                                ),
                                keyboardActions = KeyboardActions(
                                    onDone = {
                                        if (consentAccepted) onSendOtp()
                                        else consentNotice = "Please confirm 18+ below before continuing."
                                    },
                                ),
                                shape = RoundedCornerShape(14.dp),
                                colors = OutlinedTextFieldDefaults.colors(
                                    focusedContainerColor = InputSurface,
                                    unfocusedContainerColor = InputSurface,
                                    focusedBorderColor = BumbleGold,
                                    unfocusedBorderColor = BorderCard,
                                    focusedTextColor = TextPrimary,
                                    unfocusedTextColor = TextPrimary,
                                    focusedLabelColor = BumbleGold,
                                    unfocusedLabelColor = TextMuted,
                                ),
                            )

                            if (!uiState.error.isNullOrBlank()) {
                                Spacer(modifier = Modifier.height(10.dp))
                                Text(
                                    text = uiState.error,
                                    color = ErrorRed,
                                    style = MaterialTheme.typography.bodyMedium,
                                )
                            }

                            Spacer(modifier = Modifier.height(18.dp))

                            Button(
                                onClick = {
                                    if (!consentAccepted) {
                                        consentNotice = "Please confirm 18+ below before continuing."
                                    } else {
                                        consentNotice = null
                                        onSendOtp()
                                    }
                                },
                                enabled = !uiState.isLoading,
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .height(52.dp),
                                shape = RoundedCornerShape(50),
                                colors = ButtonDefaults.buttonColors(
                                    containerColor = BumbleGold,
                                    contentColor = TextOnGold,
                                ),
                            ) {
                                if (uiState.isLoading) {
                                    CircularProgressIndicator(
                                        color = TextOnGold,
                                        modifier = Modifier.size(22.dp),
                                        strokeWidth = 2.5.dp,
                                    )
                                } else {
                                    Text(
                                        text = if (uiState.method == AuthMethod.PHONE) "Send WhatsApp OTP" else "Send Email OTP",
                                        fontWeight = FontWeight.ExtraBold,
                                        fontSize = 15.sp,
                                    )
                                }
                            }

                            Spacer(modifier = Modifier.height(14.dp))

                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .clip(RoundedCornerShape(12.dp))
                                    .clickable {
                                        consentAccepted = !consentAccepted
                                        if (consentAccepted) consentNotice = null
                                    }
                                    .padding(vertical = 4.dp),
                                verticalAlignment = Alignment.CenterVertically,
                            ) {
                                Checkbox(
                                    checked = consentAccepted,
                                    onCheckedChange = {
                                        consentAccepted = it
                                        if (it) consentNotice = null
                                    },
                                    colors = CheckboxDefaults.colors(
                                        checkedColor = BumbleGold,
                                        checkmarkColor = TextOnGold,
                                        uncheckedColor = TextMuted,
                                    ),
                                )
                                Text(
                                    text = "I confirm I am 18+ and agree to TMD's Terms & Privacy Policy.",
                                    color = TextSecondary,
                                    style = MaterialTheme.typography.labelSmall,
                                )
                            }
                        }
                    }

                    AuthStep.VERIFY_OTP -> {
                        Column {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                IconButton(
                                    onClick = onBackToIdentifier,
                                    modifier = Modifier
                                        .clip(CircleShape)
                                        .background(ElevatedSlate),
                                ) {
                                    Icon(
                                        imageVector = Icons.AutoMirrored.Rounded.ArrowBack,
                                        contentDescription = "Back",
                                        tint = TextPrimary,
                                    )
                                }
                                Spacer(modifier = Modifier.size(12.dp))
                                Text(
                                    text = "Verify 6-digit OTP",
                                    style = MaterialTheme.typography.headlineMedium,
                                    color = TextPrimary,
                                )
                            }

                            Spacer(modifier = Modifier.height(10.dp))
                            Text(
                                text = "Code sent to ${uiState.identifier}",
                                style = MaterialTheme.typography.bodyMedium,
                                color = TextMuted,
                            )

                            if (!uiState.devOtpHint.isNullOrBlank()) {
                                Spacer(modifier = Modifier.height(10.dp))
                                Box(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .clip(RoundedCornerShape(12.dp))
                                        .background(ElevatedSlate)
                                        .border(1.dp, BumbleGold.copy(alpha = 0.45f), RoundedCornerShape(12.dp))
                                        .padding(12.dp),
                                ) {
                                    Text(
                                        text = "Test/Dev OTP auto-filled: ${uiState.devOtpHint}",
                                        color = BumbleGold,
                                        style = MaterialTheme.typography.bodyMedium,
                                    )
                                }
                            }

                            Spacer(modifier = Modifier.height(20.dp))

                            OutlinedTextField(
                                value = uiState.otp,
                                onValueChange = onOtpChange,
                                modifier = Modifier.fillMaxWidth(),
                                singleLine = true,
                                label = { Text("6-Digit OTP") },
                                keyboardOptions = KeyboardOptions(
                                    keyboardType = KeyboardType.NumberPassword,
                                    imeAction = ImeAction.Done,
                                ),
                                keyboardActions = KeyboardActions(onDone = { onVerifyOtp() }),
                                shape = RoundedCornerShape(14.dp),
                                colors = OutlinedTextFieldDefaults.colors(
                                    focusedContainerColor = InputSurface,
                                    unfocusedContainerColor = InputSurface,
                                    focusedBorderColor = BumbleGold,
                                    unfocusedBorderColor = BorderCard,
                                    focusedTextColor = TextPrimary,
                                    unfocusedTextColor = TextPrimary,
                                    focusedLabelColor = BumbleGold,
                                    unfocusedLabelColor = TextMuted,
                                ),
                            )

                            if (!uiState.error.isNullOrBlank()) {
                                Spacer(modifier = Modifier.height(12.dp))
                                Text(
                                    text = uiState.error,
                                    color = ErrorRed,
                                    style = MaterialTheme.typography.bodyMedium,
                                )
                            }

                            Spacer(modifier = Modifier.height(24.dp))

                            Button(
                                onClick = onVerifyOtp,
                                enabled = !uiState.isLoading && uiState.otp.length == 6,
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .height(54.dp),
                                shape = RoundedCornerShape(50),
                                colors = ButtonDefaults.buttonColors(
                                    containerColor = BumbleGold,
                                    contentColor = TextOnGold,
                                ),
                            ) {
                                if (uiState.isLoading) {
                                    CircularProgressIndicator(
                                        color = TextOnGold,
                                        modifier = Modifier.size(22.dp),
                                        strokeWidth = 2.5.dp,
                                    )
                                } else {
                                    Text(
                                        text = "Verify & Enter TMD",
                                        fontWeight = FontWeight.ExtraBold,
                                        fontSize = 16.sp,
                                    )
                                }
                            }

                            Spacer(modifier = Modifier.height(10.dp))
                            TextButton(
                                onClick = onSendOtp,
                                enabled = !uiState.isLoading,
                                modifier = Modifier.align(Alignment.CenterHorizontally),
                            ) {
                                Text("Resend OTP", color = BumbleGold, fontWeight = FontWeight.Bold)
                            }
                        }
                    }

                    else -> Unit
                }
            }
        }

        Text(
            text = "18+ Only • Safe & Verified Dating Community",
            style = MaterialTheme.typography.labelSmall,
            color = TextMuted,
            textAlign = TextAlign.Center,
            modifier = Modifier
                .fillMaxWidth()
                .padding(top = 16.dp, bottom = 8.dp),
        )
    }
}
