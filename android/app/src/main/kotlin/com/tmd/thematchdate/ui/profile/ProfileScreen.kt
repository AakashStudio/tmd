package com.tmd.thematchdate.ui.profile

import android.content.Intent
import android.net.Uri
import androidx.compose.foundation.background
import androidx.compose.foundation.border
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
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.Logout
import androidx.compose.material.icons.rounded.Star
import androidx.compose.material.icons.rounded.Verified
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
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
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.tmd.thematchdate.TmdApplication
import com.tmd.thematchdate.data.model.AuthenticatedUserDto
import com.tmd.thematchdate.data.model.PlanItemDto
import com.tmd.thematchdate.data.network.ApiResult
import com.tmd.thematchdate.ui.chat.AvatarImage
import com.tmd.thematchdate.ui.theme.BorderCard
import com.tmd.thematchdate.ui.theme.BumbleGold
import com.tmd.thematchdate.ui.theme.ElevatedSlate
import com.tmd.thematchdate.ui.theme.ErrorRed
import com.tmd.thematchdate.ui.theme.ObsidianCanvas
import com.tmd.thematchdate.ui.theme.OnyxSurface
import com.tmd.thematchdate.ui.theme.TextMuted
import com.tmd.thematchdate.ui.theme.TextOnGold
import com.tmd.thematchdate.ui.theme.TextPrimary
import com.tmd.thematchdate.ui.theme.TextSecondary

@Composable
fun ProfileScreen(
    user: AuthenticatedUserDto?,
    resolvePhotoUrl: (String?) -> String?,
    onLogout: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val context = LocalContext.current
    var plans by remember { mutableStateOf<List<PlanItemDto>>(emptyList()) }
    var activePlanCode by remember { mutableStateOf("FREE") }

    LaunchedEffect(Unit) {
        val res = TmdApplication.instance.apiClient.getPlans()
        if (res is ApiResult.Success) {
            plans = res.data.plans
            activePlanCode = res.data.activePlanCode
        }
    }

    val profile = user?.profile
    val primaryPhoto = profile?.photos?.firstOrNull { it.isPrimary }?.url ?: profile?.photos?.firstOrNull()?.url

    Column(
        modifier = modifier
            .fillMaxSize()
            .background(ObsidianCanvas)
            .verticalScroll(rememberScrollState())
            .padding(horizontal = 18.dp, vertical = 14.dp),
    ) {
        Text(
            text = "My Profile",
            style = MaterialTheme.typography.headlineMedium,
            color = TextPrimary,
        )
        Spacer(modifier = Modifier.height(16.dp))

        // Profile Summary Card
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(22.dp))
                .background(OnyxSurface)
                .border(1.dp, BorderCard, RoundedCornerShape(22.dp))
                .padding(16.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            AvatarImage(
                url = resolvePhotoUrl(primaryPhoto),
                name = profile?.name ?: "TMD User",
                sizeDp = 72,
                highlightBorder = true,
            )
            Spacer(modifier = Modifier.width(14.dp))
            Column(modifier = Modifier.weight(1f)) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text(
                        text = if (profile != null) "${profile.name}, ${profile.age}" else "TMD Member",
                        style = MaterialTheme.typography.titleLarge,
                        color = TextPrimary,
                    )
                    if (user?.isVerified == true) {
                        Spacer(modifier = Modifier.width(6.dp))
                        Icon(
                            imageVector = Icons.Rounded.Verified,
                            contentDescription = "Verified",
                            tint = BumbleGold,
                            modifier = Modifier.size(18.dp),
                        )
                    }
                }
                Spacer(modifier = Modifier.height(4.dp))
                Text(
                    text = profile?.city ?: user?.phone ?: user?.email ?: "",
                    color = TextSecondary,
                    style = MaterialTheme.typography.bodyMedium,
                )
                Spacer(modifier = Modifier.height(6.dp))
                Box(
                    modifier = Modifier
                        .clip(RoundedCornerShape(50))
                        .background(ElevatedSlate)
                        .border(1.dp, BumbleGold.copy(alpha = 0.45f), RoundedCornerShape(50))
                        .padding(horizontal = 10.dp, vertical = 3.dp),
                ) {
                    Text(
                        text = user?.activeSubscription?.plan?.name ?: activePlanCode,
                        color = BumbleGold,
                        style = MaterialTheme.typography.labelSmall,
                    )
                }
            }
        }

        val bioText = profile?.bio
        if (!bioText.isNullOrBlank()) {
            Spacer(modifier = Modifier.height(14.dp))
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(18.dp))
                    .background(OnyxSurface)
                    .border(1.dp, BorderCard, RoundedCornerShape(18.dp))
                    .padding(14.dp),
            ) {
                Column {
                    Text("Bio", color = BumbleGold, style = MaterialTheme.typography.labelLarge)
                    Spacer(modifier = Modifier.height(4.dp))
                    Text(bioText, color = TextSecondary, style = MaterialTheme.typography.bodyMedium)
                }
            }
        }

        Spacer(modifier = Modifier.height(20.dp))
        Row(verticalAlignment = Alignment.CenterVertically) {
            Icon(Icons.Rounded.Star, null, tint = BumbleGold, modifier = Modifier.size(20.dp))
            Spacer(modifier = Modifier.width(6.dp))
            Text("TMD VIP Plans", style = MaterialTheme.typography.titleLarge, color = TextPrimary)
        }
        Spacer(modifier = Modifier.height(10.dp))

        plans.forEach { plan ->
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(vertical = 6.dp)
                    .clip(RoundedCornerShape(18.dp))
                    .background(OnyxSurface)
                    .border(
                        1.dp,
                        if (plan.isActive) BumbleGold else BorderCard,
                        RoundedCornerShape(18.dp),
                    )
                    .padding(14.dp),
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text(plan.name, style = MaterialTheme.typography.titleMedium, color = BumbleGold)
                    Text(
                        text = if (plan.isActive) "Active" else "₹${plan.priceInRupees}",
                        style = MaterialTheme.typography.titleMedium,
                        color = TextPrimary,
                    )
                }
                Spacer(modifier = Modifier.height(6.dp))
                plan.features.take(4).forEach { feat ->
                    Text("• $feat", color = TextSecondary, style = MaterialTheme.typography.bodyMedium)
                }
                if (!plan.isActive) {
                    Spacer(modifier = Modifier.height(10.dp))
                    Button(
                        onClick = {
                            val uri = Uri.parse("${TmdApplication.instance.apiClient.baseUrl}/plan")
                            runCatching {
                                context.startActivity(Intent(Intent.ACTION_VIEW, uri))
                            }
                        },
                        shape = RoundedCornerShape(50),
                        colors = ButtonDefaults.buttonColors(
                            containerColor = BumbleGold,
                            contentColor = TextOnGold,
                        ),
                        modifier = Modifier.fillMaxWidth(),
                    ) {
                        Text("Upgrade via UPI", fontWeight = FontWeight.ExtraBold)
                    }
                }
            }
        }

        Spacer(modifier = Modifier.height(22.dp))
        OutlinedButton(
            onClick = onLogout,
            shape = RoundedCornerShape(50),
            modifier = Modifier
                .fillMaxWidth()
                .height(50.dp),
        ) {
            Icon(Icons.AutoMirrored.Rounded.Logout, contentDescription = null, tint = ErrorRed)
            Spacer(modifier = Modifier.width(8.dp))
            Text("Log Out", color = ErrorRed, fontWeight = FontWeight.Bold)
        }
        Spacer(modifier = Modifier.height(20.dp))
        Text(
            text = "TMD Native Android • ${TmdApplication.instance.apiClient.baseUrl}",
            color = TextMuted,
            style = MaterialTheme.typography.labelSmall,
            modifier = Modifier.align(Alignment.CenterHorizontally),
        )
    }
}
