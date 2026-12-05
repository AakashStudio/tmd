package com.tmd.thematchdate.ui.discover

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.Undo
import androidx.compose.material.icons.rounded.AutoAwesome
import androidx.compose.material.icons.rounded.ChatBubble
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.Favorite
import androidx.compose.material.icons.rounded.LocationOn
import androidx.compose.material.icons.rounded.Refresh
import androidx.compose.material.icons.rounded.School
import androidx.compose.material.icons.rounded.Verified
import androidx.compose.material.icons.rounded.WorkOutline
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.rememberModalBottomSheetState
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
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import coil3.compose.AsyncImage
import com.tmd.thematchdate.data.model.CandidateCardDto
import com.tmd.thematchdate.data.model.MatchPopupDto
import com.tmd.thematchdate.ui.theme.AmberGold
import com.tmd.thematchdate.ui.theme.BorderCard
import com.tmd.thematchdate.ui.theme.BumbleGold
import com.tmd.thematchdate.ui.theme.ElevatedSlate
import com.tmd.thematchdate.ui.theme.ErrorRed
import com.tmd.thematchdate.ui.theme.InputSurface
import com.tmd.thematchdate.ui.theme.LikeGreen
import com.tmd.thematchdate.ui.theme.NopeRed
import com.tmd.thematchdate.ui.theme.ObsidianCanvas
import com.tmd.thematchdate.ui.theme.OnyxSurface
import com.tmd.thematchdate.ui.theme.TextMuted
import com.tmd.thematchdate.ui.theme.TextOnGold
import com.tmd.thematchdate.ui.theme.TextPrimary
import com.tmd.thematchdate.ui.theme.TextSecondary

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun DiscoverScreen(
    uiState: DiscoverUiState,
    resolvePhotoUrl: (String?) -> String?,
    onSwiped: (CandidateCardDto, SwipeDirection, String?) -> Unit,
    onRewind: () -> Unit,
    onRefresh: () -> Unit,
    onDismissMatch: () -> Unit,
    onOpenMatchChat: (String) -> Unit,
    onDismissLimitModal: () -> Unit,
    onClearBanner: () -> Unit,
    modifier: Modifier = Modifier,
) {
    var pendingSwipe by remember { mutableStateOf<SwipeDirection?>(null) }
    var detailCandidate by remember { mutableStateOf<CandidateCardDto?>(null) }
    var replyCandidate by remember { mutableStateOf<CandidateCardDto?>(null) }
    var replyText by remember { mutableStateOf("") }

    Column(
        modifier = modifier
            .fillMaxSize()
            .background(ObsidianCanvas)
            .padding(horizontal = 14.dp, vertical = 8.dp),
    ) {
        // Top Header
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 4.dp, vertical = 6.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(
                    text = "TMD",
                    fontSize = 24.sp,
                    fontWeight = FontWeight.Black,
                    color = BumbleGold,
                    letterSpacing = 1.sp,
                )
                if (uiState.cityFiltered.isNotBlank()) {
                    Spacer(modifier = Modifier.width(10.dp))
                    Box(
                        modifier = Modifier
                            .clip(RoundedCornerShape(50))
                            .background(ElevatedSlate)
                            .border(1.dp, BorderCard, RoundedCornerShape(50))
                            .padding(horizontal = 10.dp, vertical = 4.dp),
                    ) {
                        Text(
                            text = uiState.cityFiltered,
                            style = MaterialTheme.typography.labelSmall,
                            color = TextSecondary,
                        )
                    }
                }
            }

            Row(verticalAlignment = Alignment.CenterVertically) {
                if (uiState.swipesRemaining != null) {
                    Box(
                        modifier = Modifier
                            .clip(RoundedCornerShape(50))
                            .background(ElevatedSlate)
                            .border(1.dp, BumbleGold.copy(alpha = 0.4f), RoundedCornerShape(50))
                            .padding(horizontal = 10.dp, vertical = 5.dp),
                    ) {
                        Text(
                            text = "${uiState.swipesRemaining} likes left",
                            style = MaterialTheme.typography.labelSmall,
                            color = BumbleGold,
                        )
                    }
                    Spacer(modifier = Modifier.width(6.dp))
                }
                IconButton(onClick = onRefresh, modifier = Modifier.size(36.dp)) {
                    Icon(
                        imageVector = Icons.Rounded.Refresh,
                        contentDescription = "Refresh feed",
                        tint = TextSecondary,
                    )
                }
            }
        }

        if (!uiState.bannerMessage.isNullOrBlank()) {
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(bottom = 6.dp)
                    .clip(RoundedCornerShape(12.dp))
                    .background(ElevatedSlate)
                    .border(1.dp, BumbleGold.copy(alpha = 0.4f), RoundedCornerShape(12.dp))
                    .padding(horizontal = 12.dp, vertical = 8.dp),
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text(
                        text = uiState.bannerMessage,
                        color = BumbleGold,
                        style = MaterialTheme.typography.bodyMedium,
                        modifier = Modifier.weight(1f),
                    )
                    TextButton(onClick = onClearBanner) {
                        Text("OK", color = TextPrimary)
                    }
                }
            }
        }

        // Card Deck Area
        Box(
            modifier = Modifier
                .weight(1f)
                .fillMaxWidth(),
            contentAlignment = Alignment.Center,
        ) {
            when {
                uiState.isLoading && uiState.candidates.isEmpty() -> {
                    Column(horizontalAlignment = Alignment.CenterHorizontally) {
                        CircularProgressIndicator(color = BumbleGold)
                        Spacer(modifier = Modifier.height(12.dp))
                        Text("Finding matches nearby...", color = TextMuted)
                    }
                }
                !uiState.error.isNullOrBlank() && uiState.candidates.isEmpty() -> {
                    Column(
                        horizontalAlignment = Alignment.CenterHorizontally,
                        modifier = Modifier.padding(24.dp),
                    ) {
                        Text(
                            text = uiState.error,
                            color = ErrorRed,
                            textAlign = TextAlign.Center,
                        )
                        Spacer(modifier = Modifier.height(14.dp))
                        Button(
                            onClick = onRefresh,
                            colors = ButtonDefaults.buttonColors(
                                containerColor = BumbleGold,
                                contentColor = TextOnGold,
                            ),
                        ) {
                            Text("Retry", fontWeight = FontWeight.Bold)
                        }
                    }
                }
                uiState.candidates.isEmpty() -> {
                    Column(
                        horizontalAlignment = Alignment.CenterHorizontally,
                        modifier = Modifier.padding(24.dp),
                    ) {
                        Icon(
                            imageVector = Icons.Rounded.AutoAwesome,
                            contentDescription = null,
                            tint = BumbleGold,
                            modifier = Modifier.size(48.dp),
                        )
                        Spacer(modifier = Modifier.height(12.dp))
                        Text(
                            text = "You've seen everyone for now!",
                            style = MaterialTheme.typography.titleLarge,
                            color = TextPrimary,
                            textAlign = TextAlign.Center,
                        )
                        Spacer(modifier = Modifier.height(6.dp))
                        Text(
                            text = "Check back soon or refresh for newly active profiles.",
                            style = MaterialTheme.typography.bodyMedium,
                            color = TextMuted,
                            textAlign = TextAlign.Center,
                        )
                        Spacer(modifier = Modifier.height(18.dp))
                        Button(
                            onClick = onRefresh,
                            shape = RoundedCornerShape(50),
                            colors = ButtonDefaults.buttonColors(
                                containerColor = BumbleGold,
                                contentColor = TextOnGold,
                            ),
                        ) {
                            Text("Refresh Feed", fontWeight = FontWeight.Bold)
                        }
                    }
                }
                else -> {
                    SwipeableCardDeck(
                        candidates = uiState.candidates,
                        programmaticSwipe = pendingSwipe,
                        onProgrammaticSwipeConsumed = { pendingSwipe = null },
                        resolvePhotoUrl = resolvePhotoUrl,
                        onSwiped = { candidate, direction ->
                            onSwiped(candidate, direction, null)
                        },
                        onOpenDetails = { detailCandidate = it },
                    )
                }
            }
        }

        // Bottom Swipe Controls Bar
        val hasTopCard = uiState.candidates.isNotEmpty()
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(vertical = 12.dp),
            horizontalArrangement = Arrangement.SpaceEvenly,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            // Rewind
            IconButton(
                onClick = onRewind,
                modifier = Modifier
                    .size(48.dp)
                    .clip(CircleShape)
                    .background(OnyxSurface)
                    .border(1.dp, BorderCard, CircleShape),
            ) {
                Icon(
                    imageVector = Icons.AutoMirrored.Rounded.Undo,
                    contentDescription = "Rewind",
                    tint = AmberGold,
                    modifier = Modifier.size(24.dp),
                )
            }

            // Pass (Nope)
            IconButton(
                onClick = { if (hasTopCard && pendingSwipe == null) pendingSwipe = SwipeDirection.LEFT },
                enabled = hasTopCard,
                modifier = Modifier
                    .size(62.dp)
                    .clip(CircleShape)
                    .background(OnyxSurface)
                    .border(1.5.dp, NopeRed.copy(alpha = 0.6f), CircleShape),
            ) {
                Icon(
                    imageVector = Icons.Rounded.Close,
                    contentDescription = "Pass",
                    tint = NopeRed,
                    modifier = Modifier.size(32.dp),
                )
            }

            // Comment + Like (Icebreaker)
            IconButton(
                onClick = {
                    uiState.candidates.firstOrNull()?.let {
                        replyText = ""
                        replyCandidate = it
                    }
                },
                enabled = hasTopCard,
                modifier = Modifier
                    .size(48.dp)
                    .clip(CircleShape)
                    .background(OnyxSurface)
                    .border(1.dp, BumbleGold.copy(alpha = 0.6f), CircleShape),
            ) {
                Icon(
                    imageVector = Icons.Rounded.ChatBubble,
                    contentDescription = "Compliment & Like",
                    tint = BumbleGold,
                    modifier = Modifier.size(22.dp),
                )
            }

            // Like
            IconButton(
                onClick = { if (hasTopCard && pendingSwipe == null) pendingSwipe = SwipeDirection.RIGHT },
                enabled = hasTopCard,
                modifier = Modifier
                    .size(62.dp)
                    .clip(CircleShape)
                    .background(Brush.linearGradient(listOf(AmberGold, BumbleGold))),
            ) {
                Icon(
                    imageVector = Icons.Rounded.Favorite,
                    contentDescription = "Like",
                    tint = TextOnGold,
                    modifier = Modifier.size(30.dp),
                )
            }
        }
    }

    // Profile Detail Bottom Sheet
    detailCandidate?.let { candidate ->
        val sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true)
        ModalBottomSheet(
            onDismissRequest = { detailCandidate = null },
            sheetState = sheetState,
            containerColor = OnyxSurface,
            contentColor = TextPrimary,
        ) {
            ProfileDetailContent(
                candidate = candidate,
                resolvePhotoUrl = resolvePhotoUrl,
                onLike = {
                    detailCandidate = null
                    onSwiped(candidate, SwipeDirection.RIGHT, null)
                },
                onPass = {
                    detailCandidate = null
                    onSwiped(candidate, SwipeDirection.LEFT, null)
                },
            )
        }
    }

    // Icebreaker Comment-Like Dialog
    replyCandidate?.let { candidate ->
        AlertDialog(
            onDismissRequest = { replyCandidate = null },
            containerColor = ElevatedSlate,
            title = {
                Text("Send a note to ${candidate.name}", color = TextPrimary)
            },
            text = {
                OutlinedTextField(
                    value = replyText,
                    onValueChange = { if (it.length <= 500) replyText = it },
                    placeholder = { Text("Say something genuine...", color = TextMuted) },
                    maxLines = 4,
                    colors = OutlinedTextFieldDefaults.colors(
                        focusedContainerColor = InputSurface,
                        unfocusedContainerColor = InputSurface,
                        focusedBorderColor = BumbleGold,
                        unfocusedBorderColor = BorderCard,
                        focusedTextColor = TextPrimary,
                        unfocusedTextColor = TextPrimary,
                    ),
                )
            },
            confirmButton = {
                Button(
                    onClick = {
                        val note = replyText.trim().ifBlank { null }
                        replyCandidate = null
                        onSwiped(candidate, SwipeDirection.RIGHT, note)
                    },
                    colors = ButtonDefaults.buttonColors(
                        containerColor = BumbleGold,
                        contentColor = TextOnGold,
                    ),
                ) {
                    Text("Send Like", fontWeight = FontWeight.Bold)
                }
            },
            dismissButton = {
                TextButton(onClick = { replyCandidate = null }) {
                    Text("Cancel", color = TextSecondary)
                }
            },
        )
    }

    // Match Popup Dialog
    uiState.matchPopup?.let { match ->
        MatchCelebrationDialog(
            match = match,
            resolvePhotoUrl = resolvePhotoUrl,
            onMessageNow = {
                onDismissMatch()
                onOpenMatchChat(match.conversationId)
            },
            onKeepSwiping = onDismissMatch,
        )
    }

    // Swipe Limit Dialog
    uiState.limitReachedMessage?.let { msg ->
        AlertDialog(
            onDismissRequest = onDismissLimitModal,
            containerColor = ElevatedSlate,
            title = { Text("Swipe Limit Reached", color = BumbleGold) },
            text = { Text(msg, color = TextSecondary) },
            confirmButton = {
                Button(
                    onClick = onDismissLimitModal,
                    colors = ButtonDefaults.buttonColors(
                        containerColor = BumbleGold,
                        contentColor = TextOnGold,
                    ),
                ) {
                    Text("Got it", fontWeight = FontWeight.Bold)
                }
            },
        )
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun ProfileDetailContent(
    candidate: CandidateCardDto,
    resolvePhotoUrl: (String?) -> String?,
    onLike: () -> Unit,
    onPass: () -> Unit,
) {
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .verticalScroll(rememberScrollState())
            .padding(horizontal = 20.dp, vertical = 12.dp),
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text(
                text = "${candidate.name}, ${candidate.age}",
                style = MaterialTheme.typography.headlineMedium,
                color = TextPrimary,
            )
            if (candidate.isVerified) {
                Spacer(modifier = Modifier.width(8.dp))
                Icon(
                    imageVector = Icons.Rounded.Verified,
                    contentDescription = "Verified",
                    tint = BumbleGold,
                )
            }
        }
        Spacer(modifier = Modifier.height(6.dp))
        Row(verticalAlignment = Alignment.CenterVertically) {
            Icon(Icons.Rounded.LocationOn, null, tint = BumbleGold, modifier = Modifier.size(16.dp))
            Spacer(modifier = Modifier.width(4.dp))
            Text(candidate.city, color = TextSecondary)
        }

        if (!candidate.profession.isNullOrBlank()) {
            Spacer(modifier = Modifier.height(6.dp))
            Row(verticalAlignment = Alignment.CenterVertically) {
                Icon(Icons.Rounded.WorkOutline, null, tint = TextMuted, modifier = Modifier.size(16.dp))
                Spacer(modifier = Modifier.width(6.dp))
                Text(candidate.profession, color = TextSecondary)
            }
        }

        if (!candidate.education.isNullOrBlank()) {
            Spacer(modifier = Modifier.height(6.dp))
            Row(verticalAlignment = Alignment.CenterVertically) {
                Icon(Icons.Rounded.School, null, tint = TextMuted, modifier = Modifier.size(16.dp))
                Spacer(modifier = Modifier.width(6.dp))
                Text(candidate.education, color = TextSecondary)
            }
        }

        if (!candidate.bio.isNullOrBlank()) {
            Spacer(modifier = Modifier.height(14.dp))
            Text("About", style = MaterialTheme.typography.labelLarge, color = BumbleGold)
            Spacer(modifier = Modifier.height(4.dp))
            Text(candidate.bio, color = TextPrimary, style = MaterialTheme.typography.bodyLarge)
        }

        if (!candidate.promptQuestion.isNullOrBlank() && !candidate.promptAnswer.isNullOrBlank()) {
            Spacer(modifier = Modifier.height(14.dp))
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(16.dp))
                    .background(ElevatedSlate)
                    .border(1.dp, BorderCard, RoundedCornerShape(16.dp))
                    .padding(14.dp),
            ) {
                Column {
                    Text(candidate.promptQuestion, color = BumbleGold, style = MaterialTheme.typography.labelLarge)
                    Spacer(modifier = Modifier.height(4.dp))
                    Text(candidate.promptAnswer, color = TextPrimary, style = MaterialTheme.typography.bodyLarge)
                }
            }
        }

        if (candidate.interests.isNotEmpty()) {
            Spacer(modifier = Modifier.height(14.dp))
            Text("Interests", style = MaterialTheme.typography.labelLarge, color = BumbleGold)
            Spacer(modifier = Modifier.height(8.dp))
            FlowRow(
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                candidate.interests.forEach { item ->
                    Box(
                        modifier = Modifier
                            .clip(RoundedCornerShape(50))
                            .background(ElevatedSlate)
                            .border(1.dp, BorderCard, RoundedCornerShape(50))
                            .padding(horizontal = 12.dp, vertical = 6.dp),
                    ) {
                        Text(
                            text = "${item.icon ?: ""} ${item.name}".trim(),
                            color = TextPrimary,
                            style = MaterialTheme.typography.bodyMedium,
                        )
                    }
                }
            }
        }

        if (candidate.photos.size > 1) {
            Spacer(modifier = Modifier.height(16.dp))
            candidate.photos.drop(1).forEach { ph ->
                resolvePhotoUrl(ph.url)?.let { url ->
                    AsyncImage(
                        model = url,
                        contentDescription = null,
                        contentScale = ContentScale.Crop,
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(260.dp)
                            .padding(vertical = 6.dp)
                            .clip(RoundedCornerShape(18.dp)),
                    )
                }
            }
        }

        Spacer(modifier = Modifier.height(18.dp))
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            OutlinedButton(
                onClick = onPass,
                modifier = Modifier.weight(1f).height(50.dp),
                shape = RoundedCornerShape(50),
            ) {
                Text("Pass", color = NopeRed, fontWeight = FontWeight.Bold)
            }
            Button(
                onClick = onLike,
                modifier = Modifier.weight(1f).height(50.dp),
                shape = RoundedCornerShape(50),
                colors = ButtonDefaults.buttonColors(
                    containerColor = BumbleGold,
                    contentColor = TextOnGold,
                ),
            ) {
                Text("Like", fontWeight = FontWeight.ExtraBold)
            }
        }
        Spacer(modifier = Modifier.height(24.dp))
    }
}

@Composable
private fun MatchCelebrationDialog(
    match: MatchPopupDto,
    resolvePhotoUrl: (String?) -> String?,
    onMessageNow: () -> Unit,
    onKeepSwiping: () -> Unit,
) {
    AlertDialog(
        onDismissRequest = onKeepSwiping,
        containerColor = ElevatedSlate,
        title = {
            Column(
                modifier = Modifier.fillMaxWidth(),
                horizontalAlignment = Alignment.CenterHorizontally,
            ) {
                Text(
                    text = "IT'S A MATCH!",
                    color = BumbleGold,
                    fontSize = 24.sp,
                    fontWeight = FontWeight.Black,
                )
                Spacer(modifier = Modifier.height(12.dp))
                val url = resolvePhotoUrl(match.matchedUser?.photoUrl)
                if (url != null) {
                    AsyncImage(
                        model = url,
                        contentDescription = match.matchedUser?.name,
                        contentScale = ContentScale.Crop,
                        modifier = Modifier
                            .size(104.dp)
                            .clip(CircleShape)
                            .border(3.dp, BumbleGold, CircleShape),
                    )
                }
            }
        },
        text = {
            Text(
                text = "You and ${match.matchedUser?.name ?: "your match"} liked each other!",
                color = TextPrimary,
                textAlign = TextAlign.Center,
                modifier = Modifier.fillMaxWidth(),
            )
        },
        confirmButton = {
            Button(
                onClick = onMessageNow,
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(50),
                colors = ButtonDefaults.buttonColors(
                    containerColor = BumbleGold,
                    contentColor = TextOnGold,
                ),
            ) {
                Text("Send a Message", fontWeight = FontWeight.ExtraBold)
            }
        },
        dismissButton = {
            TextButton(
                onClick = onKeepSwiping,
                modifier = Modifier.fillMaxWidth(),
            ) {
                Text("Keep Swiping", color = TextSecondary)
            }
        },
    )
}
