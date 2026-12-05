package com.tmd.thematchdate.ui.chat

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.ChatBubbleOutline
import androidx.compose.material.icons.rounded.FavoriteBorder
import androidx.compose.material.icons.rounded.Person
import androidx.compose.material.icons.rounded.Refresh
import androidx.compose.material.icons.rounded.Verified
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import coil3.compose.AsyncImage
import com.tmd.thematchdate.data.model.HistoryItemDto
import com.tmd.thematchdate.data.model.IncomingRequestDto
import com.tmd.thematchdate.data.model.MatchItemDto
import com.tmd.thematchdate.ui.theme.BorderCard
import com.tmd.thematchdate.ui.theme.BumbleGold
import com.tmd.thematchdate.ui.theme.ElevatedSlate
import com.tmd.thematchdate.ui.theme.ObsidianCanvas
import com.tmd.thematchdate.ui.theme.OnyxSurface
import com.tmd.thematchdate.ui.theme.TextMuted
import com.tmd.thematchdate.ui.theme.TextOnGold
import com.tmd.thematchdate.ui.theme.TextPrimary
import com.tmd.thematchdate.ui.theme.TextSecondary

private enum class MatchesSubTab(val label: String) {
    MATCHES("Matches"),
    REQUESTS("Requests"),
    LIKED("Liked"),
    PASSED("Passed"),
}

@Composable
fun MatchesScreen(
    uiState: MatchesUiState,
    resolvePhotoUrl: (String?) -> String?,
    onRefresh: () -> Unit,
    onOpenChat: (String) -> Unit,
    onAcceptRequest: (String) -> Unit = {},
    onDeclineRequest: (String) -> Unit = {},
    modifier: Modifier = Modifier,
) {
    var activeTab by remember { mutableStateOf(MatchesSubTab.MATCHES) }

    LaunchedEffect(Unit) {
        onRefresh()
    }

    LaunchedEffect(activeTab) {
        onRefresh()
    }

    Column(
        modifier = modifier
            .fillMaxSize()
            .background(ObsidianCanvas)
            .padding(horizontal = 16.dp, vertical = 10.dp),
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Text(
                text = "Matches & Chat",
                style = MaterialTheme.typography.headlineMedium,
                color = TextPrimary,
            )
            IconButton(onClick = onRefresh) {
                Icon(Icons.Rounded.Refresh, contentDescription = "Refresh", tint = BumbleGold)
            }
        }

        Spacer(modifier = Modifier.height(6.dp))

        LazyRow(
            horizontalArrangement = Arrangement.spacedBy(8.dp),
            contentPadding = PaddingValues(end = 8.dp),
        ) {
            items(MatchesSubTab.entries) { tab ->
                val count = when (tab) {
                    MatchesSubTab.MATCHES -> uiState.matches.size
                    MatchesSubTab.REQUESTS -> uiState.requests.size
                    MatchesSubTab.LIKED -> uiState.likedProfiles.size
                    MatchesSubTab.PASSED -> uiState.passedProfiles.size
                }
                val selected = activeTab == tab
                Box(
                    modifier = Modifier
                        .clip(RoundedCornerShape(50))
                        .background(if (selected) BumbleGold else OnyxSurface)
                        .border(1.dp, if (selected) BumbleGold else BorderCard, RoundedCornerShape(50))
                        .clickable { activeTab = tab }
                        .padding(horizontal = 14.dp, vertical = 7.dp),
                ) {
                    Text(
                        text = if (count > 0) "${tab.label} ($count)" else tab.label,
                        color = if (selected) TextOnGold else TextSecondary,
                        style = MaterialTheme.typography.labelLarge,
                        fontWeight = FontWeight.Bold,
                    )
                }
            }
        }

        Spacer(modifier = Modifier.height(12.dp))

        when (activeTab) {
            MatchesSubTab.MATCHES -> {
                when {
                    uiState.isLoading && uiState.matches.isEmpty() -> {
                        Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                            CircularProgressIndicator(color = BumbleGold)
                        }
                    }
                    uiState.matches.isEmpty() -> {
                        EmptySubTabState(
                            icon = Icons.Rounded.ChatBubbleOutline,
                            title = "No matches yet",
                            subtitle = "Keep swiping on Discover to spark a conversation.",
                        )
                    }
                    else -> {
                        val freshMatches = uiState.matches.filter { it.lastMessage == null }
                        val conversations = uiState.matches

                        if (freshMatches.isNotEmpty()) {
                            Text(
                                text = "New Matches",
                                style = MaterialTheme.typography.labelLarge,
                                color = BumbleGold,
                            )
                            Spacer(modifier = Modifier.height(10.dp))
                            LazyRow(
                                horizontalArrangement = Arrangement.spacedBy(14.dp),
                                contentPadding = PaddingValues(end = 8.dp),
                            ) {
                                items(freshMatches, key = { it.matchId }) { item ->
                                    Column(
                                        horizontalAlignment = Alignment.CenterHorizontally,
                                        modifier = Modifier
                                            .width(72.dp)
                                            .clickable { onOpenChat(item.conversationId) },
                                    ) {
                                        AvatarImage(
                                            url = resolvePhotoUrl(item.partner.photoUrl),
                                            name = item.partner.name,
                                            sizeDp = 64,
                                            highlightBorder = true,
                                        )
                                        Spacer(modifier = Modifier.height(6.dp))
                                        Text(
                                            text = item.partner.name,
                                            color = TextPrimary,
                                            style = MaterialTheme.typography.labelSmall,
                                            maxLines = 1,
                                            overflow = TextOverflow.Ellipsis,
                                        )
                                    }
                                }
                            }
                            Spacer(modifier = Modifier.height(18.dp))
                        }

                        Text(
                            text = "Messages",
                            style = MaterialTheme.typography.labelLarge,
                            color = TextSecondary,
                        )
                        Spacer(modifier = Modifier.height(10.dp))

                        LazyColumn(
                            verticalArrangement = Arrangement.spacedBy(10.dp),
                            modifier = Modifier.fillMaxSize(),
                        ) {
                            items(conversations, key = { it.conversationId }) { item ->
                                ConversationRow(
                                    item = item,
                                    photoUrl = resolvePhotoUrl(item.partner.photoUrl),
                                    onClick = { onOpenChat(item.conversationId) },
                                )
                            }
                        }
                    }
                }
            }

            MatchesSubTab.REQUESTS -> {
                when {
                    uiState.isLoading && uiState.requests.isEmpty() -> {
                        Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                            CircularProgressIndicator(color = BumbleGold)
                        }
                    }
                    uiState.requests.isEmpty() -> {
                        EmptySubTabState(
                            icon = Icons.Rounded.FavoriteBorder,
                            title = "No incoming requests yet",
                            subtitle = "Likes and notes sent to you will appear here.",
                        )
                    }
                    else -> {
                        LazyColumn(
                            verticalArrangement = Arrangement.spacedBy(10.dp),
                            modifier = Modifier.fillMaxSize(),
                        ) {
                            items(uiState.requests, key = { it.id }) { req ->
                                RequestRow(
                                    req = req,
                                    photoUrl = resolvePhotoUrl(req.sender.photoUrl),
                                    onAccept = { onAcceptRequest(req.id) },
                                    onDecline = { onDeclineRequest(req.id) },
                                )
                            }
                        }
                    }
                }
            }

            MatchesSubTab.LIKED -> {
                when {
                    uiState.isLoadingHistory && uiState.likedProfiles.isEmpty() -> {
                        Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                            CircularProgressIndicator(color = BumbleGold)
                        }
                    }
                    uiState.likedProfiles.isEmpty() -> {
                        EmptySubTabState(
                            icon = Icons.Rounded.FavoriteBorder,
                            title = "No Liked Profiles Yet",
                            subtitle = "Profiles you swipe right on or send notes to will appear here.",
                        )
                    }
                    else -> {
                        LazyColumn(
                            verticalArrangement = Arrangement.spacedBy(10.dp),
                            modifier = Modifier.fillMaxSize(),
                        ) {
                            items(uiState.likedProfiles, key = { it.id }) { item ->
                                HistoryRow(item = item, photoUrl = resolvePhotoUrl(item.photoUrl))
                            }
                        }
                    }
                }
            }

            MatchesSubTab.PASSED -> {
                when {
                    uiState.isLoadingHistory && uiState.passedProfiles.isEmpty() -> {
                        Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                            CircularProgressIndicator(color = BumbleGold)
                        }
                    }
                    uiState.passedProfiles.isEmpty() -> {
                        EmptySubTabState(
                            icon = Icons.Rounded.Person,
                            title = "No Passed Profiles Yet",
                            subtitle = "Profiles you skip will appear here.",
                        )
                    }
                    else -> {
                        LazyColumn(
                            verticalArrangement = Arrangement.spacedBy(10.dp),
                            modifier = Modifier.fillMaxSize(),
                        ) {
                            items(uiState.passedProfiles, key = { it.id }) { item ->
                                HistoryRow(item = item, photoUrl = resolvePhotoUrl(item.photoUrl))
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun EmptySubTabState(
    icon: androidx.compose.ui.graphics.vector.ImageVector,
    title: String,
    subtitle: String,
) {
    Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            Icon(
                imageVector = icon,
                contentDescription = null,
                tint = BumbleGold,
                modifier = Modifier.size(48.dp),
            )
            Spacer(modifier = Modifier.height(12.dp))
            Text(title, style = MaterialTheme.typography.titleLarge, color = TextPrimary)
            Spacer(modifier = Modifier.height(4.dp))
            Text(
                subtitle,
                style = MaterialTheme.typography.bodyMedium,
                color = TextMuted,
            )
        }
    }
}

@Composable
private fun RequestRow(
    req: IncomingRequestDto,
    photoUrl: String?,
    onAccept: () -> Unit,
    onDecline: () -> Unit,
) {
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(18.dp))
            .background(OnyxSurface)
            .border(1.dp, BorderCard, RoundedCornerShape(18.dp))
            .padding(12.dp),
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            AvatarImage(url = photoUrl, name = req.sender.name, sizeDp = 52)
            Spacer(modifier = Modifier.width(12.dp))
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = "${req.sender.name}, ${req.sender.age}",
                    style = MaterialTheme.typography.titleMedium,
                    color = TextPrimary,
                )
                if (req.sender.city.isNotBlank()) {
                    Text(
                        text = req.sender.city,
                        style = MaterialTheme.typography.bodySmall,
                        color = TextMuted,
                    )
                }
                if (!req.comment.isNullOrBlank()) {
                    Spacer(modifier = Modifier.height(4.dp))
                    Text(
                        text = "\"${req.comment}\"",
                        style = MaterialTheme.typography.bodyMedium,
                        color = BumbleGold,
                    )
                }
            }
        }
        Spacer(modifier = Modifier.height(10.dp))
        Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            OutlinedButton(
                onClick = onDecline,
                shape = RoundedCornerShape(50),
                modifier = Modifier.weight(1f),
            ) {
                Text("Decline", color = TextSecondary)
            }
            Button(
                onClick = onAccept,
                shape = RoundedCornerShape(50),
                colors = ButtonDefaults.buttonColors(
                    containerColor = BumbleGold,
                    contentColor = TextOnGold,
                ),
                modifier = Modifier.weight(1f),
            ) {
                Text("Accept", fontWeight = FontWeight.Bold)
            }
        }
    }
}

@Composable
private fun HistoryRow(
    item: HistoryItemDto,
    photoUrl: String?,
) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(18.dp))
            .background(OnyxSurface)
            .border(1.dp, BorderCard, RoundedCornerShape(18.dp))
            .padding(12.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        AvatarImage(url = photoUrl, name = item.name, sizeDp = 52)
        Spacer(modifier = Modifier.width(12.dp))
        Column(modifier = Modifier.weight(1f)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(
                    text = "${item.name}, ${item.age}",
                    style = MaterialTheme.typography.titleMedium,
                    color = TextPrimary,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                )
                if (item.isVerified) {
                    Spacer(modifier = Modifier.width(4.dp))
                    Icon(
                        imageVector = Icons.Rounded.Verified,
                        contentDescription = "Verified",
                        tint = BumbleGold,
                        modifier = Modifier.size(16.dp),
                    )
                }
            }
            val meta = listOfNotNull(
                item.city.takeIf { it.isNotBlank() },
                item.profession?.takeIf { it.isNotBlank() },
            ).joinToString(" • ")
            if (meta.isNotBlank()) {
                Text(
                    text = meta,
                    color = TextMuted,
                    style = MaterialTheme.typography.bodySmall,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                )
            }
            if (item.statusLabel.isNotBlank()) {
                Spacer(modifier = Modifier.height(4.dp))
                Text(
                    text = item.statusLabel,
                    color = BumbleGold,
                    style = MaterialTheme.typography.labelSmall,
                    fontWeight = FontWeight.SemiBold,
                )
            }
        }
    }
}

@Composable
private fun ConversationRow(
    item: MatchItemDto,
    photoUrl: String?,
    onClick: () -> Unit,
) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(18.dp))
            .background(OnyxSurface)
            .border(1.dp, BorderCard, RoundedCornerShape(18.dp))
            .clickable(onClick = onClick)
            .padding(12.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        AvatarImage(
            url = photoUrl,
            name = item.partner.name,
            sizeDp = 56,
            highlightBorder = item.lastMessage == null,
        )
        Spacer(modifier = Modifier.width(12.dp))
        Column(modifier = Modifier.weight(1f)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(
                    text = item.partner.name,
                    style = MaterialTheme.typography.titleMedium,
                    color = TextPrimary,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                )
                if (item.partner.isVerified) {
                    Spacer(modifier = Modifier.width(4.dp))
                    Icon(
                        imageVector = Icons.Rounded.Verified,
                        contentDescription = "Verified",
                        tint = BumbleGold,
                        modifier = Modifier.size(16.dp),
                    )
                }
            }
            Spacer(modifier = Modifier.height(3.dp))
            val preview = item.lastMessage?.let { msg ->
                if (msg.isFromMe) "You: ${msg.content}" else msg.content
            } ?: "Tap to say hi!"
            Text(
                text = preview,
                color = if (item.lastMessage == null) BumbleGold else TextMuted,
                style = MaterialTheme.typography.bodyMedium,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
            )
        }
    }
}

@Composable
fun AvatarImage(
    url: String?,
    name: String,
    sizeDp: Int,
    highlightBorder: Boolean = false,
) {
    val borderColor = if (highlightBorder) BumbleGold else BorderCard
    var hasLoadError by remember(url) { mutableStateOf(false) }

    if (!url.isNullOrBlank() && !hasLoadError) {
        AsyncImage(
            model = url,
            contentDescription = name,
            contentScale = ContentScale.Crop,
            onError = { hasLoadError = true },
            modifier = Modifier
                .size(sizeDp.dp)
                .clip(CircleShape)
                .border(if (highlightBorder) 2.dp else 1.dp, borderColor, CircleShape),
        )
    } else {
        Box(
            modifier = Modifier
                .size(sizeDp.dp)
                .clip(CircleShape)
                .background(ElevatedSlate)
                .border(if (highlightBorder) 2.dp else 1.dp, borderColor, CircleShape),
            contentAlignment = Alignment.Center,
        ) {
            Icon(
                imageVector = Icons.Rounded.Person,
                contentDescription = name.ifBlank { "User" },
                tint = TextSecondary,
                modifier = Modifier.size((sizeDp * 0.56f).dp),
            )
        }
    }
}
