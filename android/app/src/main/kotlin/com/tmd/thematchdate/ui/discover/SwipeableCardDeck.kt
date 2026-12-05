package com.tmd.thematchdate.ui.discover

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.gestures.detectDragGestures
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Info
import androidx.compose.material.icons.rounded.LocationOn
import androidx.compose.material.icons.rounded.Verified
import androidx.compose.material.icons.rounded.WorkOutline
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.rotate
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.input.pointer.util.VelocityTracker
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import coil3.compose.AsyncImage
import com.tmd.thematchdate.data.model.CandidateCardDto
import com.tmd.thematchdate.ui.theme.BorderCard
import com.tmd.thematchdate.ui.theme.BumbleGold
import com.tmd.thematchdate.ui.theme.ElevatedSlate
import com.tmd.thematchdate.ui.theme.LikeGreen
import com.tmd.thematchdate.ui.theme.NopeRed
import com.tmd.thematchdate.ui.theme.ObsidianCanvas
import com.tmd.thematchdate.ui.theme.OnyxSurface
import com.tmd.thematchdate.ui.theme.TextPrimary
import com.tmd.thematchdate.ui.theme.TextSecondary
import kotlinx.coroutines.CoroutineStart
import kotlinx.coroutines.launch
import kotlin.math.abs

enum class SwipeDirection { LEFT, RIGHT }

@Composable
fun SwipeableCardDeck(
    candidates: List<CandidateCardDto>,
    programmaticSwipe: SwipeDirection?,
    onProgrammaticSwipeConsumed: () -> Unit,
    resolvePhotoUrl: (String?) -> String?,
    onSwiped: (CandidateCardDto, SwipeDirection) -> Unit,
    onOpenDetails: (CandidateCardDto) -> Unit,
    modifier: Modifier = Modifier,
) {
    if (candidates.isEmpty()) return

    val topCandidate = candidates.first()
    val nextCandidate = candidates.getOrNull(1)

    key(topCandidate.userId) {
        val scope = rememberCoroutineScope()
        val haptics = LocalHapticFeedback.current
        var cardSize by remember { mutableStateOf(IntSize(1080, 1600)) }
        val offsetX = remember { Animatable(0f) }
        val offsetY = remember { Animatable(0f) }
        var isAnimatingOut by remember { mutableStateOf(false) }
        var crossedThresholdHaptic by remember { mutableStateOf(false) }

        val thresholdPx = (cardSize.width * 0.34f).coerceAtLeast(220f)
        val dragProgress = (abs(offsetX.value) / thresholdPx).coerceIn(0f, 1f)

        suspend fun commitSwipe(direction: SwipeDirection) {
            if (isAnimatingOut) return
            isAnimatingOut = true
            haptics.performHapticFeedback(HapticFeedbackType.LongPress)
            val targetX = if (direction == SwipeDirection.RIGHT) {
                cardSize.width * 1.45f
            } else {
                -cardSize.width * 1.45f
            }
            offsetX.animateTo(
                targetValue = targetX,
                animationSpec = tween(durationMillis = 210),
            )
            onSwiped(topCandidate, direction)
        }

        LaunchedEffect(programmaticSwipe) {
            if (programmaticSwipe != null) {
                onProgrammaticSwipeConsumed()
                commitSwipe(programmaticSwipe)
            }
        }

        Box(
            modifier = modifier
                .fillMaxSize()
                .onSizeChanged { cardSize = it },
        ) {
            // Next card underneath (60fps scale & alpha interpolation driven directly by top drag)
            if (nextCandidate != null) {
                val bgScale = 0.94f + (0.06f * dragProgress)
                val bgAlpha = 0.65f + (0.35f * dragProgress)
                CandidateCardView(
                    candidate = nextCandidate,
                    resolvePhotoUrl = resolvePhotoUrl,
                    likeStampAlpha = 0f,
                    nopeStampAlpha = 0f,
                    onOpenDetails = {},
                    interactivePhotoTap = false,
                    modifier = Modifier
                        .fillMaxSize()
                        .graphicsLayer {
                            scaleX = bgScale
                            scaleY = bgScale
                            alpha = bgAlpha
                        },
                )
            }

            // Top interactive 60fps card
            val rotationDeg = (offsetX.value / cardSize.width.coerceAtLeast(1)) * 14f
            val likeAlpha = ((offsetX.value / thresholdPx).coerceIn(0f, 1f))
            val nopeAlpha = ((-offsetX.value / thresholdPx).coerceIn(0f, 1f))

            CandidateCardView(
                candidate = topCandidate,
                resolvePhotoUrl = resolvePhotoUrl,
                likeStampAlpha = likeAlpha,
                nopeStampAlpha = nopeAlpha,
                onOpenDetails = { onOpenDetails(topCandidate) },
                interactivePhotoTap = true,
                modifier = Modifier
                    .fillMaxSize()
                    .graphicsLayer {
                        translationX = offsetX.value
                        translationY = offsetY.value
                        rotationZ = rotationDeg
                    }
                    .pointerInput(topCandidate.userId) {
                        val velocityTracker = VelocityTracker()
                        detectDragGestures(
                            onDragStart = {
                                velocityTracker.resetTracking()
                                crossedThresholdHaptic = false
                            },
                            onDrag = { change, dragAmount ->
                                if (isAnimatingOut) return@detectDragGestures
                                change.consume()
                                velocityTracker.addPosition(change.uptimeMillis, change.position)
                                scope.launch(start = CoroutineStart.UNDISPATCHED) {
                                    offsetX.snapTo(offsetX.value + dragAmount.x)
                                    offsetY.snapTo(offsetY.value + dragAmount.y * 0.45f)
                                }
                                val crossed = abs(offsetX.value) >= thresholdPx
                                if (crossed && !crossedThresholdHaptic) {
                                    crossedThresholdHaptic = true
                                    haptics.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                                } else if (!crossed) {
                                    crossedThresholdHaptic = false
                                }
                            },
                            onDragCancel = {
                                if (isAnimatingOut) return@detectDragGestures
                                scope.launch {
                                    launch {
                                        offsetX.animateTo(
                                            0f,
                                            spring(
                                                dampingRatio = Spring.DampingRatioMediumBouncy,
                                                stiffness = Spring.StiffnessMediumLow,
                                            ),
                                        )
                                    }
                                    launch {
                                        offsetY.animateTo(
                                            0f,
                                            spring(
                                                dampingRatio = Spring.DampingRatioMediumBouncy,
                                                stiffness = Spring.StiffnessMediumLow,
                                            ),
                                        )
                                    }
                                }
                            },
                            onDragEnd = {
                                if (isAnimatingOut) return@detectDragGestures
                                val velocityX = velocityTracker.calculateVelocity().x
                                val shouldSwipeRight = offsetX.value > thresholdPx || velocityX > 1250f
                                val shouldSwipeLeft = offsetX.value < -thresholdPx || velocityX < -1250f

                                scope.launch {
                                    when {
                                        shouldSwipeRight -> commitSwipe(SwipeDirection.RIGHT)
                                        shouldSwipeLeft -> commitSwipe(SwipeDirection.LEFT)
                                        else -> {
                                            launch {
                                                offsetX.animateTo(
                                                    0f,
                                                    spring(
                                                        dampingRatio = Spring.DampingRatioMediumBouncy,
                                                        stiffness = Spring.StiffnessMediumLow,
                                                    ),
                                                )
                                            }
                                            launch {
                                                offsetY.animateTo(
                                                    0f,
                                                    spring(
                                                        dampingRatio = Spring.DampingRatioMediumBouncy,
                                                        stiffness = Spring.StiffnessMediumLow,
                                                    ),
                                                )
                                            }
                                        }
                                    }
                                }
                            },
                        )
                    },
            )
        }
    }
}

@Composable
private fun CandidateCardView(
    candidate: CandidateCardDto,
    resolvePhotoUrl: (String?) -> String?,
    likeStampAlpha: Float,
    nopeStampAlpha: Float,
    onOpenDetails: () -> Unit,
    interactivePhotoTap: Boolean,
    modifier: Modifier = Modifier,
) {
    val photos = candidate.photos
    var photoIndex by remember(candidate.userId) { mutableIntStateOf(0) }
    val currentUrl = resolvePhotoUrl(photos.getOrNull(photoIndex)?.url)

    Box(
        modifier = modifier
            .clip(RoundedCornerShape(26.dp))
            .background(OnyxSurface)
            .border(1.dp, BorderCard, RoundedCornerShape(26.dp)),
    ) {
        // Photo Layer
        if (currentUrl != null) {
            AsyncImage(
                model = currentUrl,
                contentDescription = candidate.name,
                contentScale = ContentScale.Crop,
                modifier = Modifier.fillMaxSize(),
            )
        } else {
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .background(ElevatedSlate),
                contentAlignment = Alignment.Center,
            ) {
                Text(
                    text = candidate.name.take(1).uppercase(),
                    fontSize = 64.sp,
                    fontWeight = FontWeight.Black,
                    color = BumbleGold,
                )
            }
        }

        // Left / Right photo tap zones
        if (interactivePhotoTap && photos.size > 1) {
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .pointerInput(candidate.userId, photos.size) {
                        detectTapGestures { offset ->
                            if (offset.x < size.width * 0.35f) {
                                if (photoIndex > 0) photoIndex--
                            } else {
                                if (photoIndex < photos.lastIndex) photoIndex++ else photoIndex = 0
                            }
                        }
                    },
            )
        }

        // Top segmented photo indicator
        if (photos.size > 1) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 14.dp, vertical = 12.dp)
                    .align(Alignment.TopCenter),
                horizontalArrangement = Arrangement.spacedBy(5.dp),
            ) {
                photos.forEachIndexed { idx, _ ->
                    Box(
                        modifier = Modifier
                            .weight(1f)
                            .height(3.5.dp)
                            .clip(RoundedCornerShape(50))
                            .background(
                                if (idx == photoIndex) BumbleGold else Color.White.copy(alpha = 0.35f),
                            ),
                    )
                }
            }
        }

        // LIKE stamp
        if (likeStampAlpha > 0.02f) {
            Box(
                modifier = Modifier
                    .align(Alignment.TopStart)
                    .padding(top = 42.dp, start = 24.dp)
                    .rotate(-14f)
                    .graphicsLayer { alpha = likeStampAlpha }
                    .border(4.dp, LikeGreen, RoundedCornerShape(10.dp))
                    .background(ObsidianCanvas.copy(alpha = 0.45f), RoundedCornerShape(10.dp))
                    .padding(horizontal = 14.dp, vertical = 6.dp),
            ) {
                Text(
                    text = "LIKE",
                    color = LikeGreen,
                    fontSize = 28.sp,
                    fontWeight = FontWeight.Black,
                    letterSpacing = 2.sp,
                )
            }
        }

        // NOPE stamp
        if (nopeStampAlpha > 0.02f) {
            Box(
                modifier = Modifier
                    .align(Alignment.TopEnd)
                    .padding(top = 42.dp, end = 24.dp)
                    .rotate(14f)
                    .graphicsLayer { alpha = nopeStampAlpha }
                    .border(4.dp, NopeRed, RoundedCornerShape(10.dp))
                    .background(ObsidianCanvas.copy(alpha = 0.45f), RoundedCornerShape(10.dp))
                    .padding(horizontal = 14.dp, vertical = 6.dp),
            ) {
                Text(
                    text = "NOPE",
                    color = NopeRed,
                    fontSize = 28.sp,
                    fontWeight = FontWeight.Black,
                    letterSpacing = 2.sp,
                )
            }
        }

        // Bottom Gradient & Profile Info Overlay
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .align(Alignment.BottomCenter)
                .background(
                    Brush.verticalGradient(
                        colors = listOf(
                            Color.Transparent,
                            ObsidianCanvas.copy(alpha = 0.72f),
                            ObsidianCanvas.copy(alpha = 0.96f),
                        ),
                    ),
                )
                .padding(horizontal = 18.dp, vertical = 18.dp),
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.Bottom,
                horizontalArrangement = Arrangement.SpaceBetween,
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Text(
                            text = "${candidate.name}, ${candidate.age}",
                            fontSize = 26.sp,
                            fontWeight = FontWeight.ExtraBold,
                            color = TextPrimary,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis,
                        )
                        if (candidate.isVerified) {
                            Spacer(modifier = Modifier.width(6.dp))
                            Icon(
                                imageVector = Icons.Rounded.Verified,
                                contentDescription = "Verified",
                                tint = BumbleGold,
                                modifier = Modifier.size(20.dp),
                            )
                        }
                    }

                    Spacer(modifier = Modifier.height(4.dp))

                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Icon(
                            imageVector = Icons.Rounded.LocationOn,
                            contentDescription = null,
                            tint = BumbleGold,
                            modifier = Modifier.size(15.dp),
                        )
                        Spacer(modifier = Modifier.width(4.dp))
                        Text(
                            text = candidate.city,
                            color = TextSecondary,
                            style = MaterialTheme.typography.bodyMedium,
                        )
                        if (!candidate.profession.isNullOrBlank()) {
                            Spacer(modifier = Modifier.width(12.dp))
                            Icon(
                                imageVector = Icons.Rounded.WorkOutline,
                                contentDescription = null,
                                tint = TextSecondary,
                                modifier = Modifier.size(15.dp),
                            )
                            Spacer(modifier = Modifier.width(4.dp))
                            Text(
                                text = candidate.profession,
                                color = TextSecondary,
                                style = MaterialTheme.typography.bodyMedium,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis,
                            )
                        }
                    }

                    if (!candidate.bio.isNullOrBlank()) {
                        Spacer(modifier = Modifier.height(6.dp))
                        Text(
                            text = candidate.bio,
                            color = TextSecondary,
                            style = MaterialTheme.typography.bodyMedium,
                            maxLines = 2,
                            overflow = TextOverflow.Ellipsis,
                        )
                    }

                    if (candidate.interests.isNotEmpty()) {
                        Spacer(modifier = Modifier.height(8.dp))
                        Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                            candidate.interests.take(3).forEach { interest ->
                                Box(
                                    modifier = Modifier
                                        .clip(RoundedCornerShape(50))
                                        .background(ElevatedSlate.copy(alpha = 0.85f))
                                        .border(1.dp, BorderCard, RoundedCornerShape(50))
                                        .padding(horizontal = 10.dp, vertical = 4.dp),
                                ) {
                                    Text(
                                        text = "${interest.icon ?: ""} ${interest.name}".trim(),
                                        color = TextPrimary,
                                        style = MaterialTheme.typography.labelSmall,
                                    )
                                }
                            }
                        }
                    }
                }

                Spacer(modifier = Modifier.width(10.dp))

                IconButton(
                    onClick = onOpenDetails,
                    modifier = Modifier
                        .size(42.dp)
                        .clip(CircleShape)
                        .background(ElevatedSlate.copy(alpha = 0.9f))
                        .border(1.dp, BumbleGold.copy(alpha = 0.5f), CircleShape),
                ) {
                    Icon(
                        imageVector = Icons.Rounded.Info,
                        contentDescription = "Profile Details",
                        tint = BumbleGold,
                    )
                }
            }
        }
    }
}
