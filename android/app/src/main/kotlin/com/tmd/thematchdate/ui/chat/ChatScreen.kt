package com.tmd.thematchdate.ui.chat

import android.app.Activity
import android.view.WindowManager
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
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowBack
import androidx.compose.material.icons.automirrored.rounded.Send
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.Lock
import androidx.compose.material.icons.rounded.Verified
import androidx.compose.material.icons.rounded.Visibility
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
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
import androidx.compose.ui.draw.clip
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import coil3.compose.AsyncImage
import com.tmd.thematchdate.data.model.ChatMessageDto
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
fun ChatScreen(
    conversationId: String,
    uiState: ChatUiState,
    resolveMediaUrl: (String?) -> String?,
    onOpenConversation: (String) -> Unit,
    onCloseConversation: () -> Unit,
    onBack: () -> Unit,
    onSendMessage: (String) -> Unit,
    onOpenViewOnce: (String) -> Unit,
    onDismissViewOnce: () -> Unit,
) {
    var draft by remember { mutableStateOf("") }
    val listState = rememberLazyListState()

    LaunchedEffect(conversationId) {
        onOpenConversation(conversationId)
    }

    DisposableEffect(conversationId) {
        onDispose { onCloseConversation() }
    }

    LaunchedEffect(uiState.messages.size) {
        if (uiState.messages.isNotEmpty()) {
            listState.animateScrollToItem(uiState.messages.lastIndex)
        }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(ObsidianCanvas)
            .safeDrawingPadding()
            .imePadding(),
    ) {
        // Header
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .background(OnyxSurface)
                .border(1.dp, BorderCard)
                .padding(horizontal = 8.dp, vertical = 10.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            IconButton(onClick = onBack) {
                Icon(Icons.AutoMirrored.Rounded.ArrowBack, contentDescription = "Back", tint = TextPrimary)
            }
            AvatarImage(
                url = resolveMediaUrl(uiState.partner?.photoUrl),
                name = uiState.partner?.name ?: "Match",
                sizeDp = 40,
            )
            Spacer(modifier = Modifier.width(10.dp))
            Column {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text(
                        text = uiState.partner?.name ?: "Chat",
                        style = MaterialTheme.typography.titleMedium,
                        color = TextPrimary,
                    )
                    if (uiState.partner?.isVerified == true) {
                        Spacer(modifier = Modifier.width(5.dp))
                        Icon(
                            imageVector = Icons.Rounded.Verified,
                            contentDescription = "Verified",
                            tint = BumbleGold,
                            modifier = Modifier.size(16.dp),
                        )
                    }
                }
                Text(
                    text = "Active match",
                    style = MaterialTheme.typography.labelSmall,
                    color = TextMuted,
                )
            }
        }

        if (!uiState.error.isNullOrBlank()) {
            Text(
                text = uiState.error,
                color = ErrorRed,
                style = MaterialTheme.typography.bodyMedium,
                modifier = Modifier
                    .fillMaxWidth()
                    .background(ElevatedSlate)
                    .padding(horizontal = 16.dp, vertical = 8.dp),
            )
        }

        // Messages
        Box(modifier = Modifier.weight(1f).fillMaxWidth()) {
            when {
                uiState.isLoading && uiState.messages.isEmpty() -> {
                    CircularProgressIndicator(
                        color = BumbleGold,
                        modifier = Modifier.align(Alignment.Center),
                    )
                }
                uiState.messages.isEmpty() -> {
                    Text(
                        text = "Break the ice — send the first message!",
                        color = TextMuted,
                        modifier = Modifier.align(Alignment.Center),
                    )
                }
                else -> {
                    LazyColumn(
                        state = listState,
                        modifier = Modifier
                            .fillMaxSize()
                            .padding(horizontal = 12.dp, vertical = 8.dp),
                        verticalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                        items(uiState.messages, key = { it.id }) { msg ->
                            MessageBubble(
                                msg = msg,
                                onOpenViewOnce = { mediaId -> onOpenViewOnce(mediaId) },
                            )
                        }
                    }
                }
            }
        }

        // Composer
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .background(OnyxSurface)
                .padding(horizontal = 12.dp, vertical = 10.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            OutlinedTextField(
                value = draft,
                onValueChange = { if (it.length <= 2000) draft = it },
                placeholder = { Text("Type a message...", color = TextMuted) },
                modifier = Modifier.weight(1f),
                maxLines = 4,
                keyboardOptions = KeyboardOptions(imeAction = ImeAction.Send),
                keyboardActions = KeyboardActions(
                    onSend = {
                        if (draft.isNotBlank()) {
                            onSendMessage(draft)
                            draft = ""
                        }
                    },
                ),
                shape = RoundedCornerShape(24.dp),
                colors = OutlinedTextFieldDefaults.colors(
                    focusedContainerColor = InputSurface,
                    unfocusedContainerColor = InputSurface,
                    focusedBorderColor = BumbleGold,
                    unfocusedBorderColor = BorderCard,
                    focusedTextColor = TextPrimary,
                    unfocusedTextColor = TextPrimary,
                ),
            )
            Spacer(modifier = Modifier.width(8.dp))
            IconButton(
                onClick = {
                    if (draft.isNotBlank() && !uiState.isSending) {
                        onSendMessage(draft)
                        draft = ""
                    }
                },
                enabled = draft.isNotBlank() && !uiState.isSending,
                modifier = Modifier
                    .size(48.dp)
                    .clip(CircleShape)
                    .background(if (draft.isNotBlank()) BumbleGold else ElevatedSlate),
            ) {
                Icon(
                    imageVector = Icons.AutoMirrored.Rounded.Send,
                    contentDescription = "Send",
                    tint = if (draft.isNotBlank()) TextOnGold else TextMuted,
                )
            }
        }
    }

    // Native FLAG_SECURE View-Once Photo Viewer (Blocks Screenshots & Screen Recording!)
    uiState.viewOnceStreamUrl?.let { streamUrl ->
        ViewOnceSecureDialog(
            streamUrl = streamUrl,
            onDismiss = onDismissViewOnce,
        )
    }
}

@Composable
private fun MessageBubble(
    msg: ChatMessageDto,
    onOpenViewOnce: (String) -> Unit,
) {
    val alignment = if (msg.isFromMe) Alignment.CenterEnd else Alignment.CenterStart
    val bubbleBg = if (msg.isFromMe) BumbleGold else ElevatedSlate
    val textColor = if (msg.isFromMe) TextOnGold else TextPrimary

    Box(
        modifier = Modifier.fillMaxWidth(),
        contentAlignment = alignment,
    ) {
        if (msg.type == "VIEW_ONCE_PHOTO" && msg.media != null) {
            val media = msg.media
            val canTap = media.canOpen && !media.isOpened && !media.isExpired && !msg.isFromMe
            Row(
                modifier = Modifier
                    .widthIn(max = 260.dp)
                    .clip(RoundedCornerShape(18.dp))
                    .background(if (msg.isFromMe) BumbleGold.copy(alpha = 0.2f) else ElevatedSlate)
                    .border(
                        1.dp,
                        if (canTap) BumbleGold else BorderCard,
                        RoundedCornerShape(18.dp),
                    )
                    .clickable(enabled = canTap) { onOpenViewOnce(media.id) }
                    .padding(horizontal = 14.dp, vertical = 10.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Icon(
                    imageVector = if (canTap) Icons.Rounded.Visibility else Icons.Rounded.Lock,
                    contentDescription = null,
                    tint = if (canTap) BumbleGold else TextMuted,
                    modifier = Modifier.size(18.dp),
                )
                Spacer(modifier = Modifier.width(8.dp))
                Text(
                    text = when {
                        msg.isFromMe -> "View-Once Photo Sent"
                        media.isOpened -> "Opened"
                        media.isExpired -> "Expired"
                        else -> "Tap to View Photo (1x)"
                    },
                    color = if (canTap) BumbleGold else TextSecondary,
                    fontWeight = FontWeight.SemiBold,
                    style = MaterialTheme.typography.bodyMedium,
                )
            }
        } else {
            Box(
                modifier = Modifier
                    .widthIn(max = 280.dp)
                    .clip(
                        RoundedCornerShape(
                            topStart = 18.dp,
                            topEnd = 18.dp,
                            bottomStart = if (msg.isFromMe) 18.dp else 4.dp,
                            bottomEnd = if (msg.isFromMe) 4.dp else 18.dp,
                        ),
                    )
                    .background(bubbleBg)
                    .padding(horizontal = 14.dp, vertical = 10.dp),
            ) {
                Text(
                    text = msg.content,
                    color = textColor,
                    style = MaterialTheme.typography.bodyLarge,
                )
            }
        }
    }
}

@Composable
private fun ViewOnceSecureDialog(
    streamUrl: String,
    onDismiss: () -> Unit,
) {
    val context = LocalContext.current
    DisposableEffect(Unit) {
        val window = (context as? Activity)?.window
        window?.addFlags(WindowManager.LayoutParams.FLAG_SECURE)
        onDispose {
            window?.clearFlags(WindowManager.LayoutParams.FLAG_SECURE)
        }
    }

    Dialog(
        onDismissRequest = onDismiss,
        properties = DialogProperties(usePlatformDefaultWidth = false),
    ) {
        Box(
            modifier = Modifier
                .fillMaxSize()
                .background(ObsidianCanvas),
        ) {
            AsyncImage(
                model = streamUrl,
                contentDescription = "View Once Photo",
                contentScale = ContentScale.Fit,
                modifier = Modifier.fillMaxSize(),
            )
            IconButton(
                onClick = onDismiss,
                modifier = Modifier
                    .align(Alignment.TopEnd)
                    .safeDrawingPadding()
                    .padding(16.dp)
                    .clip(CircleShape)
                    .background(ElevatedSlate.copy(alpha = 0.85f)),
            ) {
                Icon(Icons.Rounded.Close, contentDescription = "Close", tint = TextPrimary)
            }
            Text(
                text = "Protected View-Once • Screenshots Disabled",
                color = BumbleGold,
                style = MaterialTheme.typography.labelSmall,
                modifier = Modifier
                    .align(Alignment.BottomCenter)
                    .safeDrawingPadding()
                    .padding(bottom = 18.dp),
            )
        }
    }
}
