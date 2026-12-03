package com.example.ui.components

import androidx.annotation.DrawableRes
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.unit.dp
import com.example.R
import com.example.data.model.MachineVisualType
import com.example.ui.theme.DeepForestBlack
import com.example.ui.theme.EmeraldAccent
import com.example.ui.theme.ForestBorder
import com.example.ui.theme.ForestSurface
import com.example.ui.theme.MintGlow
import com.example.ui.theme.NeonGreen
import com.example.ui.theme.ObsidianBlack
import kotlin.math.cos
import kotlin.math.sin

@DrawableRes
fun tierDrawableForKey(key: String): Int {
    return when (key.lowercase()) {
        "starter" -> R.drawable.img_machine_tier_starter_1796225307763
        "industrial" -> R.drawable.img_machine_tier_industrial_1796225307709
        else -> R.drawable.img_machine_tier_enterprise_1796225308687
    }
}

/**
 * Renders a layered machine visual combining the tier hardware backdrop with a unique
 * machine-specific vector blueprint illustration on Canvas so every one of the 12 machines
 * has its own distinct appearance.
 */
@Composable
fun MachineIllustration(
    visualTypeName: String,
    tierImageKey: String,
    codeBadge: String,
    modifier: Modifier = Modifier
) {
    val visualType = MachineVisualType.entries.firstOrNull { it.name == visualTypeName }
        ?: MachineVisualType.SOLAR_MICRO_CHARGER

    val infiniteTransition = rememberInfiniteTransition(label = "machine_pulse")
    val pulse by infiniteTransition.animateFloat(
        initialValue = 0.55f,
        targetValue = 1.0f,
        animationSpec = infiniteRepeatable(
            animation = tween(1800, easing = FastOutSlowInEasing),
            repeatMode = RepeatMode.Reverse
        ),
        label = "pulse"
    )

    Box(
        modifier = modifier
            .clip(RoundedCornerShape(16.dp))
            .background(
                Brush.linearGradient(
                    colors = listOf(ObsidianBlack, DeepForestBlack, ForestSurface)
                )
            )
            .border(1.dp, ForestBorder, RoundedCornerShape(16.dp))
    ) {
        Image(
            painter = painterResource(id = tierDrawableForKey(tierImageKey)),
            contentDescription = null,
            contentScale = ContentScale.Crop,
            modifier = Modifier
                .fillMaxSize()
                .alpha(0.28f)
        )

        Canvas(modifier = Modifier.fillMaxSize()) {
            drawGridBackdrop()
            drawMachineBlueprint(visualType, pulse)
        }

        Box(
            modifier = Modifier
                .align(Alignment.TopStart)
                .padding(8.dp)
                .clip(RoundedCornerShape(8.dp))
                .background(ObsidianBlack.copy(alpha = 0.8f))
                .border(0.75.dp, NeonGreen.copy(alpha = 0.5f), RoundedCornerShape(8.dp))
                .padding(horizontal = 8.dp, vertical = 3.dp)
        ) {
            Text(
                text = codeBadge,
                style = MaterialTheme.typography.labelSmall,
                color = NeonGreen
            )
        }
    }
}

private fun DrawScope.drawGridBackdrop() {
    val step = size.minDimension / 6f
    val gridColor = ForestBorder.copy(alpha = 0.35f)
    var x = step
    while (x < size.width) {
        drawLine(gridColor, Offset(x, 0f), Offset(x, size.height), strokeWidth = 1f)
        x += step
    }
    var y = step
    while (y < size.height) {
        drawLine(gridColor, Offset(0f, y), Offset(size.width, y), strokeWidth = 1f)
        y += step
    }
}

private fun DrawScope.drawMachineBlueprint(type: MachineVisualType, pulse: Float) {
    val cx = size.width * 0.5f
    val cy = size.height * 0.54f
    val r = size.minDimension * 0.32f
    val glow = NeonGreen.copy(alpha = pulse)
    val frameStroke = Stroke(width = 3.2f, cap = StrokeCap.Round)
    val thinStroke = Stroke(width = 1.8f, cap = StrokeCap.Round)

    // Subtle radial neon aura
    drawCircle(
        brush = Brush.radialGradient(
            colors = listOf(NeonGreen.copy(alpha = 0.16f * pulse), Color.Transparent),
            center = Offset(cx, cy),
            radius = r * 1.6f
        ),
        center = Offset(cx, cy),
        radius = r * 1.6f
    )

    when (type) {
        MachineVisualType.SOLAR_MICRO_CHARGER -> {
            // Angled solar panel + battery ring
            val panel = Path().apply {
                moveTo(cx - r * 0.9f, cy - r * 0.4f)
                lineTo(cx + r * 0.4f, cy - r * 0.85f)
                lineTo(cx + r * 0.9f, cy + r * 0.25f)
                lineTo(cx - r * 0.4f, cy + r * 0.7f)
                close()
            }
            drawPath(panel, color = ForestSurface.copy(alpha = 0.9f))
            drawPath(panel, color = glow, style = frameStroke)
            drawLine(MintGlow, Offset(cx - r * 0.25f, cy - r * 0.62f), Offset(cx + r * 0.25f, cy + r * 0.48f), 2f)
            drawLine(MintGlow, Offset(cx - r * 0.65f, cy - r * 0.08f), Offset(cx + r * 0.65f, cy - r * 0.3f), 2f)
            drawCircle(glow, radius = r * 0.2f, center = Offset(cx + r * 0.6f, cy + r * 0.55f), style = frameStroke)
        }

        MachineVisualType.POS_TELEMETRY_UNIT -> {
            // Sleek POS terminal + contactless wave
            drawRoundRect(
                color = ForestSurface,
                topLeft = Offset(cx - r * 0.65f, cy - r * 0.75f),
                size = Size(r * 1.3f, r * 1.55f),
                cornerRadius = CornerRadius(14f, 14f)
            )
            drawRoundRect(
                color = glow,
                topLeft = Offset(cx - r * 0.65f, cy - r * 0.75f),
                size = Size(r * 1.3f, r * 1.55f),
                cornerRadius = CornerRadius(14f, 14f),
                style = frameStroke
            )
            drawRoundRect(
                color = NeonGreen.copy(alpha = 0.25f),
                topLeft = Offset(cx - r * 0.45f, cy - r * 0.55f),
                size = Size(r * 0.9f, r * 0.55f),
                cornerRadius = CornerRadius(6f, 6f)
            )
            for (row in 0..1) {
                for (col in 0..2) {
                    drawCircle(
                        color = MintGlow,
                        radius = 4f,
                        center = Offset(cx - r * 0.3f + col * r * 0.3f, cy + r * 0.22f + row * r * 0.26f)
                    )
                }
            }
        }

        MachineVisualType.EDGE_WIFI_POD -> {
            // Central router core + radiating concentric waves
            drawRoundRect(
                color = glow,
                topLeft = Offset(cx - r * 0.55f, cy + r * 0.25f),
                size = Size(r * 1.1f, r * 0.45f),
                cornerRadius = CornerRadius(10f, 10f),
                style = frameStroke
            )
            drawLine(glow, Offset(cx, cy + r * 0.25f), Offset(cx, cy - r * 0.35f), strokeWidth = 3f)
            for (i in 1..3) {
                val arcR = r * 0.3f * i
                drawArc(
                    color = NeonGreen.copy(alpha = (1.1f - i * 0.25f) * pulse),
                    startAngle = -140f,
                    sweepAngle = 100f,
                    useCenter = false,
                    topLeft = Offset(cx - arcR, cy - r * 0.35f - arcR * 0.6f),
                    size = Size(arcR * 2f, arcR * 2f),
                    style = frameStroke
                )
            }
        }

        MachineVisualType.SMART_WATER_METER -> {
            // Water droplet inside precision meter gauge
            drawCircle(glow, radius = r * 0.85f, center = Offset(cx, cy), style = frameStroke)
            drawCircle(EmeraldAccent.copy(alpha = 0.5f), radius = r * 0.65f, center = Offset(cx, cy), style = thinStroke)
            val drop = Path().apply {
                moveTo(cx, cy - r * 0.45f)
                cubicTo(cx + r * 0.4f, cy + r * 0.05f, cx + r * 0.35f, cy + r * 0.45f, cx, cy + r * 0.45f)
                cubicTo(cx - r * 0.35f, cy + r * 0.45f, cx - r * 0.4f, cy + r * 0.05f, cx, cy - r * 0.45f)
                close()
            }
            drawPath(drop, color = NeonGreen.copy(alpha = 0.25f))
            drawPath(drop, color = glow, style = frameStroke)
        }

        MachineVisualType.AGRI_MILK_CHILLER -> {
            // Cylindrical stainless cooling tank + thermal snowflake lines
            drawRoundRect(
                color = ForestSurface,
                topLeft = Offset(cx - r * 0.6f, cy - r * 0.7f),
                size = Size(r * 1.2f, r * 1.4f),
                cornerRadius = CornerRadius(24f, 24f)
            )
            drawRoundRect(
                color = glow,
                topLeft = Offset(cx - r * 0.6f, cy - r * 0.7f),
                size = Size(r * 1.2f, r * 1.4f),
                cornerRadius = CornerRadius(24f, 24f),
                style = frameStroke
            )
            for (angle in 0 until 180 step 60) {
                val rad = Math.toRadians(angle.toDouble())
                val dx = (cos(rad) * r * 0.35f).toFloat()
                val dy = (sin(rad) * r * 0.35f).toFloat()
                drawLine(MintGlow, Offset(cx - dx, cy - dy), Offset(cx + dx, cy + dy), strokeWidth = 2.4f)
            }
            drawLine(glow, Offset(cx - r * 0.8f, cy + r * 0.35f), Offset(cx + r * 0.8f, cy + r * 0.35f), strokeWidth = 2f)
        }

        MachineVisualType.EV_BATTERY_SWAP -> {
            // Dual battery dock slots + lightning bolt
            drawRoundRect(
                color = glow,
                topLeft = Offset(cx - r * 0.85f, cy - r * 0.7f),
                size = Size(r * 0.75f, r * 1.4f),
                cornerRadius = CornerRadius(10f, 10f),
                style = frameStroke
            )
            drawRoundRect(
                color = EmeraldAccent,
                topLeft = Offset(cx + r * 0.1f, cy - r * 0.7f),
                size = Size(r * 0.75f, r * 1.4f),
                cornerRadius = CornerRadius(10f, 10f),
                style = frameStroke
            )
            val bolt = Path().apply {
                moveTo(cx - r * 0.38f, cy - r * 0.3f)
                lineTo(cx - r * 0.56f, cy + r * 0.04f)
                lineTo(cx - r * 0.42f, cy + r * 0.04f)
                lineTo(cx - r * 0.52f, cy + r * 0.35f)
                lineTo(cx - r * 0.30f, cy - r * 0.02f)
                lineTo(cx - r * 0.45f, cy - r * 0.02f)
                close()
            }
            drawPath(bolt, color = glow)
            drawRect(NeonGreen.copy(alpha = 0.5f * pulse), Offset(cx + r * 0.24f, cy - r * 0.4f), Size(r * 0.47f, r * 0.85f))
        }

        MachineVisualType.GRAIN_MILLING_HUB -> {
            // Hopper funnel + interlocking rotary gears
            val hopper = Path().apply {
                moveTo(cx - r * 0.7f, cy - r * 0.75f)
                lineTo(cx + r * 0.7f, cy - r * 0.75f)
                lineTo(cx + r * 0.25f, cy - r * 0.15f)
                lineTo(cx - r * 0.25f, cy - r * 0.15f)
                close()
            }
            drawPath(hopper, color = glow, style = frameStroke)
            drawCircle(glow, radius = r * 0.38f, center = Offset(cx - r * 0.22f, cy + r * 0.35f), style = frameStroke)
            drawCircle(MintGlow, radius = r * 0.26f, center = Offset(cx + r * 0.35f, cy + r * 0.42f), style = frameStroke)
        }

        MachineVisualType.SOLAR_COLD_STORAGE -> {
            // Walk-in insulated container + roof solar array
            drawRect(glow, Offset(cx - r * 0.9f, cy - r * 0.25f), Size(r * 1.8f, r * 1.0f), style = frameStroke)
            val roof = Path().apply {
                moveTo(cx - r * 0.95f, cy - r * 0.35f)
                lineTo(cx - r * 0.5f, cy - r * 0.8f)
                lineTo(cx + r * 0.95f, cy - r * 0.8f)
                lineTo(cx + r * 0.65f, cy - r * 0.35f)
                close()
            }
            drawPath(roof, color = MintGlow, style = frameStroke)
            drawLine(glow, Offset(cx, cy - r * 0.25f), Offset(cx, cy + r * 0.75f), strokeWidth = 2.4f)
            drawCircle(NeonGreen, radius = 5f, center = Offset(cx + r * 0.55f, cy + r * 0.1f))
        }

        MachineVisualType.TELECOM_MICRO_RELAY -> {
            // Lattice tower + directional 5G dish beams
            val tower = Path().apply {
                moveTo(cx, cy - r * 0.85f)
                lineTo(cx - r * 0.45f, cy + r * 0.8f)
                lineTo(cx + r * 0.45f, cy + r * 0.8f)
                close()
            }
            drawPath(tower, color = glow, style = frameStroke)
            drawLine(MintGlow, Offset(cx - r * 0.22f, cy), Offset(cx + r * 0.22f, cy), strokeWidth = 2f)
            drawLine(MintGlow, Offset(cx - r * 0.33f, cy + r * 0.4f), Offset(cx + r * 0.33f, cy + r * 0.4f), strokeWidth = 2f)
            drawCircle(glow, radius = r * 0.16f, center = Offset(cx, cy - r * 0.85f))
            for (side in listOf(-1f, 1f)) {
                drawArc(
                    color = MintGlow.copy(alpha = pulse),
                    startAngle = if (side < 0) 135f else -45f,
                    sweepAngle = 90f,
                    useCenter = false,
                    topLeft = Offset(cx - r * 0.6f, cy - r * 1.45f),
                    size = Size(r * 1.2f, r * 1.2f),
                    style = thinStroke
                )
            }
        }

        MachineVisualType.CNC_FABRICATION_UNIT -> {
            // Gantry frame + precision spindle + laser crosshair
            drawRect(glow, Offset(cx - r * 0.9f, cy - r * 0.75f), Size(r * 1.8f, r * 1.5f), style = frameStroke)
            drawLine(MintGlow, Offset(cx - r * 0.9f, cy - r * 0.3f), Offset(cx + r * 0.9f, cy - r * 0.3f), strokeWidth = 3f)
            drawLine(glow, Offset(cx, cy - r * 0.3f), Offset(cx, cy + r * 0.32f), strokeWidth = 3f)
            drawCircle(glow, radius = 6f, center = Offset(cx, cy + r * 0.38f))
            drawRect(EmeraldAccent.copy(alpha = 0.4f), Offset(cx - r * 0.55f, cy + r * 0.45f), Size(r * 1.1f, r * 0.2f))
        }

        MachineVisualType.BIOGAS_MICRO_GRID -> {
            // Anaerobic dome + turbine generator + pipe conduits
            drawArc(
                color = glow,
                startAngle = 180f,
                sweepAngle = 180f,
                useCenter = true,
                topLeft = Offset(cx - r * 0.85f, cy - r * 0.65f),
                size = Size(r * 1.2f, r * 1.2f),
                style = frameStroke
            )
            drawRect(glow, Offset(cx - r * 0.85f, cy - r * 0.05f), Size(r * 1.2f, r * 0.65f), style = frameStroke)
            drawCircle(MintGlow, radius = r * 0.32f, center = Offset(cx + r * 0.62f, cy + r * 0.25f), style = frameStroke)
            drawLine(glow, Offset(cx + r * 0.35f, cy + r * 0.25f), Offset(cx + r * 0.45f, cy + r * 0.25f), strokeWidth = 3f)
        }

        MachineVisualType.INDUSTRIAL_DATA_VAULT -> {
            // Triple server blade rack + encrypted vault shield
            for (i in -1..1) {
                val xLeft = cx + i * r * 0.62f - r * 0.24f
                drawRoundRect(
                    color = glow,
                    topLeft = Offset(xLeft, cy - r * 0.78f),
                    size = Size(r * 0.48f, r * 1.56f),
                    cornerRadius = CornerRadius(6f, 6f),
                    style = frameStroke
                )
                for (led in 0..3) {
                    drawLine(
                        color = if (led % 2 == 0) glow else MintGlow,
                        start = Offset(xLeft + 8f, cy - r * 0.52f + led * r * 0.32f),
                        end = Offset(xLeft + r * 0.48f - 8f, cy - r * 0.52f + led * r * 0.32f),
                        strokeWidth = 2.4f
                    )
                }
            }
        }
    }
}
