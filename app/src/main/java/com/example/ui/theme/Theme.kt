package com.example.ui.theme

import android.app.Activity
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Shapes
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.SideEffect
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.unit.dp
import androidx.core.view.WindowCompat

private val MachinaxDarkColorScheme = darkColorScheme(
    primary = NeonGreen,
    onPrimary = ObsidianBlack,
    primaryContainer = NeonGreenDim,
    onPrimaryContainer = MintGlow,
    secondary = EmeraldAccent,
    onSecondary = ObsidianBlack,
    secondaryContainer = ForestSurfaceElevated,
    onSecondaryContainer = SoftSage,
    tertiary = MintGlow,
    onTertiary = ObsidianBlack,
    tertiaryContainer = ForestSurfaceHighest,
    onTertiaryContainer = CrispWhite,
    background = ObsidianBlack,
    onBackground = CrispWhite,
    surface = DeepForestBlack,
    onSurface = CrispWhite,
    surfaceVariant = ForestSurface,
    onSurfaceVariant = SoftSage,
    surfaceContainerLowest = ObsidianBlack,
    surfaceContainerLow = DeepForestBlack,
    surfaceContainer = ForestSurface,
    surfaceContainerHigh = ForestSurfaceElevated,
    surfaceContainerHighest = ForestSurfaceHighest,
    outline = ForestBorder,
    outlineVariant = ColorTokens.SubtleBorder,
    error = ErrorCoral,
    onError = CrispWhite,
    errorContainer = ErrorCoralContainer,
    onErrorContainer = CrispWhite
)

private object ColorTokens {
    val SubtleBorder = androidx.compose.ui.graphics.Color(0xFF1A3528)
}

val MachinaxShapes = Shapes(
    extraSmall = RoundedCornerShape(8.dp),
    small = RoundedCornerShape(12.dp),
    medium = RoundedCornerShape(16.dp),
    large = RoundedCornerShape(22.dp),
    extraLarge = RoundedCornerShape(28.dp)
)

@Composable
fun MachinaxTheme(
    content: @Composable () -> Unit
) {
    val view = LocalView.current
    if (!view.isInEditMode) {
        SideEffect {
            val window = (view.context as? Activity)?.window
            if (window != null) {
                WindowCompat.getInsetsController(window, view).isAppearanceLightStatusBars = false
                WindowCompat.getInsetsController(window, view).isAppearanceLightNavigationBars = false
            }
        }
    }

    MaterialTheme(
        colorScheme = MachinaxDarkColorScheme,
        typography = MachinaxTypography,
        shapes = MachinaxShapes,
        content = content
    )
}
