package com.tmd.thematchdate.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable

private val TmdDarkColorScheme = darkColorScheme(
    primary = BumbleGold,
    onPrimary = TextOnGold,
    primaryContainer = AmberGold,
    onPrimaryContainer = TextOnGold,
    secondary = MetallicGold,
    onSecondary = TextOnGold,
    secondaryContainer = ElevatedSlate,
    onSecondaryContainer = TextPrimary,
    tertiary = SoftGold,
    onTertiary = TextOnGold,
    background = ObsidianCanvas,
    onBackground = TextPrimary,
    surface = OnyxSurface,
    onSurface = TextPrimary,
    surfaceVariant = ElevatedSlate,
    onSurfaceVariant = TextSecondary,
    outline = BorderCard,
    outlineVariant = BorderSubtle,
    error = ErrorRed,
    onError = TextPrimary,
)

@Composable
fun TMDTheme(
    content: @Composable () -> Unit,
) {
    MaterialTheme(
        colorScheme = TmdDarkColorScheme,
        typography = Typography,
        content = content,
    )
}
