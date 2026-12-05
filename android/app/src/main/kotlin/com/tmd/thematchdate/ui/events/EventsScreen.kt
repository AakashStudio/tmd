package com.tmd.thematchdate.ui.events

import android.content.Intent
import android.net.Uri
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
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.CalendarMonth
import androidx.compose.material.icons.rounded.LocationOn
import androidx.compose.material.icons.rounded.Refresh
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
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import coil3.compose.AsyncImage
import com.tmd.thematchdate.TmdApplication
import com.tmd.thematchdate.data.model.EventDto
import com.tmd.thematchdate.data.network.ApiResult
import com.tmd.thematchdate.ui.chat.AvatarImage
import com.tmd.thematchdate.ui.theme.BorderCard
import com.tmd.thematchdate.ui.theme.BumbleGold
import com.tmd.thematchdate.ui.theme.ElevatedSlate
import com.tmd.thematchdate.ui.theme.ObsidianCanvas
import com.tmd.thematchdate.ui.theme.OnyxSurface
import com.tmd.thematchdate.ui.theme.SuccessGreen
import com.tmd.thematchdate.ui.theme.TextMuted
import com.tmd.thematchdate.ui.theme.TextOnGold
import com.tmd.thematchdate.ui.theme.TextPrimary
import com.tmd.thematchdate.ui.theme.TextSecondary
import kotlinx.coroutines.async
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

data class EventsUiState(
    val events: List<EventDto> = emptyList(),
    val myEvents: List<EventDto> = emptyList(),
    val isLoading: Boolean = false,
    val error: String? = null,
)

private enum class EventsSubTab(val label: String) {
    UPCOMING("Upcoming"),
    MY_EVENTS("My Events"),
}

class EventsViewModel : ViewModel() {
    private val api = TmdApplication.instance.apiClient
    private val _uiState = MutableStateFlow(EventsUiState())
    val uiState: StateFlow<EventsUiState> = _uiState.asStateFlow()

    fun resolveMediaUrl(url: String?): String? = api.resolveMediaUrl(url)

    fun loadEvents() {
        viewModelScope.launch {
            _uiState.update { it.copy(isLoading = it.events.isEmpty() && it.myEvents.isEmpty(), error = null) }
            coroutineScope {
                val upcomingDeferred = async { api.getEvents() }
                val myDeferred = async { api.getEvents(scope = "my") }

                val upcomingRes = upcomingDeferred.await()
                val myRes = myDeferred.await()

                _uiState.update { cur ->
                    cur.copy(
                        events = (upcomingRes as? ApiResult.Success)?.data?.events ?: cur.events,
                        myEvents = (myRes as? ApiResult.Success)?.data?.events ?: cur.myEvents,
                        isLoading = false,
                        error = (upcomingRes as? ApiResult.Error)?.message,
                    )
                }
            }
        }
    }
}

@Composable
fun EventsScreen(
    uiState: EventsUiState,
    resolveMediaUrl: (String?) -> String?,
    onRefresh: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val context = LocalContext.current
    var activeTab by remember { mutableStateOf(EventsSubTab.UPCOMING) }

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
            Column {
                Text(
                    text = "Events & Mixers",
                    style = MaterialTheme.typography.headlineMedium,
                    color = TextPrimary,
                )
                Text(
                    text = "Meet singles IRL in your city",
                    style = MaterialTheme.typography.labelSmall,
                    color = BumbleGold,
                )
            }
            IconButton(onClick = onRefresh) {
                Icon(Icons.Rounded.Refresh, contentDescription = "Refresh", tint = BumbleGold)
            }
        }

        Spacer(modifier = Modifier.height(8.dp))

        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            EventsSubTab.entries.forEach { tab ->
                val selected = activeTab == tab
                val label = if (tab == EventsSubTab.MY_EVENTS && uiState.myEvents.isNotEmpty()) {
                    "${tab.label} (${uiState.myEvents.size})"
                } else {
                    tab.label
                }
                Box(
                    modifier = Modifier
                        .clip(RoundedCornerShape(50))
                        .background(if (selected) BumbleGold else OnyxSurface)
                        .border(1.dp, if (selected) BumbleGold else BorderCard, RoundedCornerShape(50))
                        .clickable { activeTab = tab }
                        .padding(horizontal = 14.dp, vertical = 7.dp),
                ) {
                    Text(
                        text = label,
                        color = if (selected) TextOnGold else TextSecondary,
                        style = MaterialTheme.typography.labelLarge,
                        fontWeight = FontWeight.Bold,
                    )
                }
            }
        }

        Spacer(modifier = Modifier.height(12.dp))

        val displayList = if (activeTab == EventsSubTab.MY_EVENTS) uiState.myEvents else uiState.events

        when {
            uiState.isLoading && displayList.isEmpty() -> {
                Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                    CircularProgressIndicator(color = BumbleGold)
                }
            }
            displayList.isEmpty() -> {
                Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                    Column(horizontalAlignment = Alignment.CenterHorizontally) {
                        Icon(
                            imageVector = Icons.Rounded.CalendarMonth,
                            contentDescription = null,
                            tint = BumbleGold,
                            modifier = Modifier.size(48.dp),
                        )
                        Spacer(modifier = Modifier.height(10.dp))
                        Text(
                            text = if (activeTab == EventsSubTab.MY_EVENTS) {
                                "No hosted or joined events yet"
                            } else {
                                "No upcoming mixers yet"
                            },
                            style = MaterialTheme.typography.titleLarge,
                            color = TextPrimary,
                        )
                        Spacer(modifier = Modifier.height(4.dp))
                        Text(
                            text = if (activeTab == EventsSubTab.MY_EVENTS) {
                                "Hosted, participating & past events will appear here."
                            } else {
                                "Check back soon for new curated events."
                            },
                            color = TextMuted,
                        )
                    }
                }
            }
            else -> {
                val hostedEvents = displayList.filter { it.isOrganizer }
                val participatingEvents = displayList.filter { !it.isOrganizer }

                LazyColumn(
                    verticalArrangement = Arrangement.spacedBy(14.dp),
                    modifier = Modifier.fillMaxSize(),
                ) {
                    if (activeTab == EventsSubTab.MY_EVENTS) {
                        if (hostedEvents.isNotEmpty()) {
                            item(key = "hdr_hosted") {
                                Text(
                                    text = "Hosted By You (${hostedEvents.size})",
                                    style = MaterialTheme.typography.labelLarge,
                                    color = BumbleGold,
                                )
                            }
                            items(hostedEvents, key = { "host_${it.id}" }) { event ->
                                EventCardItem(
                                    event = event,
                                    coverUrl = resolveMediaUrl(event.coverPhotoUrl),
                                    resolveMediaUrl = resolveMediaUrl,
                                    onOpenMaps = { mapsUrl ->
                                        runCatching { context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(mapsUrl))) }
                                    },
                                    onOpenWebEvent = {
                                        val uri = Uri.parse("${TmdApplication.instance.apiClient.baseUrl}/map")
                                        runCatching { context.startActivity(Intent(Intent.ACTION_VIEW, uri)) }
                                    },
                                )
                            }
                        }
                        if (participatingEvents.isNotEmpty()) {
                            item(key = "hdr_part") {
                                Text(
                                    text = "Participating & Past Events (${participatingEvents.size})",
                                    style = MaterialTheme.typography.labelLarge,
                                    color = TextSecondary,
                                )
                            }
                            items(participatingEvents, key = { "part_${it.id}" }) { event ->
                                EventCardItem(
                                    event = event,
                                    coverUrl = resolveMediaUrl(event.coverPhotoUrl),
                                    resolveMediaUrl = resolveMediaUrl,
                                    onOpenMaps = { mapsUrl ->
                                        runCatching { context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(mapsUrl))) }
                                    },
                                    onOpenWebEvent = {
                                        val uri = Uri.parse("${TmdApplication.instance.apiClient.baseUrl}/map")
                                        runCatching { context.startActivity(Intent(Intent.ACTION_VIEW, uri)) }
                                    },
                                )
                            }
                        }
                    } else {
                        items(displayList, key = { it.id }) { event ->
                            EventCardItem(
                                event = event,
                                coverUrl = resolveMediaUrl(event.coverPhotoUrl),
                                resolveMediaUrl = resolveMediaUrl,
                                onOpenMaps = { mapsUrl ->
                                    runCatching { context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(mapsUrl))) }
                                },
                                onOpenWebEvent = {
                                    val uri = Uri.parse("${TmdApplication.instance.apiClient.baseUrl}/map")
                                    runCatching { context.startActivity(Intent(Intent.ACTION_VIEW, uri)) }
                                },
                            )
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun EventCardItem(
    event: EventDto,
    coverUrl: String?,
    resolveMediaUrl: (String?) -> String?,
    onOpenMaps: (String) -> Unit,
    onOpenWebEvent: () -> Unit,
) {
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(20.dp))
            .background(OnyxSurface)
            .border(1.dp, BorderCard, RoundedCornerShape(20.dp)),
    ) {
        if (!coverUrl.isNullOrBlank()) {
            AsyncImage(
                model = coverUrl,
                contentDescription = event.title,
                contentScale = ContentScale.Crop,
                modifier = Modifier
                    .fillMaxWidth()
                    .height(160.dp),
            )
        }
        Column(modifier = Modifier.padding(14.dp)) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Box(
                    modifier = Modifier
                        .clip(RoundedCornerShape(50))
                        .background(ElevatedSlate)
                        .padding(horizontal = 10.dp, vertical = 4.dp),
                ) {
                    Text(
                        text = event.category.ifBlank { "MIXER" },
                        color = BumbleGold,
                        style = MaterialTheme.typography.labelSmall,
                    )
                }
                when {
                    event.isOrganizer -> Text(
                        text = "Hosted By You",
                        color = BumbleGold,
                        style = MaterialTheme.typography.labelLarge,
                        fontWeight = FontWeight.Bold,
                    )
                    event.myAttendanceStatus == "APPROVED" -> Text(
                        text = "Going",
                        color = SuccessGreen,
                        style = MaterialTheme.typography.labelLarge,
                    )
                    !event.myAttendanceStatus.isNullOrBlank() -> Text(
                        text = event.myAttendanceStatus,
                        color = TextSecondary,
                        style = MaterialTheme.typography.labelSmall,
                    )
                }
            }

            Spacer(modifier = Modifier.height(8.dp))
            Text(
                text = event.title,
                style = MaterialTheme.typography.titleLarge,
                color = TextPrimary,
                maxLines = 2,
                overflow = TextOverflow.Ellipsis,
            )

            if (event.organizer != null || event.sampleAttendees.isNotEmpty()) {
                Spacer(modifier = Modifier.height(8.dp))
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    if (event.organizer != null) {
                        AvatarImage(
                            url = resolveMediaUrl(event.organizer.photoUrl),
                            name = event.organizer.name,
                            sizeDp = 24,
                        )
                        Text(
                            text = "Host: ${event.organizer.name}",
                            color = TextSecondary,
                            style = MaterialTheme.typography.labelSmall,
                        )
                    }
                    if (event.attendeeCount > 0) {
                        Text(
                            text = "• ${event.attendeeCount} going",
                            color = TextMuted,
                            style = MaterialTheme.typography.labelSmall,
                        )
                    }
                }
            }

            if (!event.venue.isNullOrBlank() || !event.address.isNullOrBlank()) {
                Spacer(modifier = Modifier.height(6.dp))
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Icon(Icons.Rounded.LocationOn, null, tint = BumbleGold, modifier = Modifier.size(16.dp))
                    Spacer(modifier = Modifier.width(4.dp))
                    Text(
                        text = listOfNotNull(event.venue, event.address).distinct().joinToString(" • "),
                        color = TextSecondary,
                        style = MaterialTheme.typography.bodyMedium,
                        maxLines = 2,
                        overflow = TextOverflow.Ellipsis,
                    )
                }
            }

            if (!event.description.isNullOrBlank()) {
                Spacer(modifier = Modifier.height(6.dp))
                Text(
                    text = event.description,
                    color = TextMuted,
                    style = MaterialTheme.typography.bodyMedium,
                    maxLines = 2,
                    overflow = TextOverflow.Ellipsis,
                )
            }

            Spacer(modifier = Modifier.height(12.dp))
            Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                if (!event.googleMapsUrl.isNullOrBlank()) {
                    OutlinedButton(
                        onClick = { onOpenMaps(event.googleMapsUrl) },
                        shape = RoundedCornerShape(50),
                        modifier = Modifier.weight(1f),
                    ) {
                        Text("Open Map", color = TextPrimary)
                    }
                }
                Button(
                    onClick = onOpenWebEvent,
                    shape = RoundedCornerShape(50),
                    colors = ButtonDefaults.buttonColors(
                        containerColor = BumbleGold,
                        contentColor = TextOnGold,
                    ),
                    modifier = Modifier.weight(1f),
                ) {
                    val priceLabel = if (event.isOrganizer) {
                        "Manage Guests"
                    } else if (event.isPaid && event.malePassPrice != null) {
                        "Book ₹${event.malePassPrice}"
                    } else {
                        "View Event"
                    }
                    Text(priceLabel, fontWeight = FontWeight.Bold)
                }
            }
        }
    }
}
