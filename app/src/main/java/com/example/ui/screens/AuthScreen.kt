package com.example.ui.screens

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.foundation.Image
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
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AdminPanelSettings
import androidx.compose.material.icons.filled.Bolt
import androidx.compose.material.icons.filled.Email
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.Phone
import androidx.compose.material.icons.filled.Share
import androidx.compose.material.icons.filled.Visibility
import androidx.compose.material.icons.filled.VisibilityOff
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Surface
import androidx.compose.material3.Tab
import androidx.compose.material3.TabRow
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.unit.dp
import com.example.R
import com.example.ui.components.DemoModeBanner
import com.example.ui.components.ForestOutlineButton
import com.example.ui.components.MachinaxCard
import com.example.ui.components.NeonPrimaryButton
import com.example.ui.theme.CrispWhite
import com.example.ui.theme.DeepForestBlack
import com.example.ui.theme.ForestBorder
import com.example.ui.theme.ForestSurface
import com.example.ui.theme.ForestSurfaceElevated
import com.example.ui.theme.NeonGreen
import com.example.ui.theme.ObsidianBlack
import com.example.ui.theme.SoftSage

private enum class AuthMode { LOGIN, REGISTER, RECOVER }

@Composable
fun AuthScreen(
    isBusy: Boolean,
    onLogin: (emailOrPhone: String, password: String) -> Unit,
    onRegister: (fullName: String, phone: String, email: String, password: String, referral: String?) -> Unit,
    onRecoverPassword: (email: String, phone: String, newPassword: String) -> Unit,
    onDemoSignIn: () -> Unit,
    onOpenAdminPortal: () -> Unit
) {
    var mode by rememberSaveable { mutableStateOf(AuthMode.LOGIN) }
    var loginIdentifier by rememberSaveable { mutableStateOf("") }
    var loginPassword by rememberSaveable { mutableStateOf("") }

    var regName by rememberSaveable { mutableStateOf("") }
    var regPhone by rememberSaveable { mutableStateOf("") }
    var regEmail by rememberSaveable { mutableStateOf("") }
    var regPassword by rememberSaveable { mutableStateOf("") }
    var regReferral by rememberSaveable { mutableStateOf("") }

    var recEmail by rememberSaveable { mutableStateOf("") }
    var recPhone by rememberSaveable { mutableStateOf("") }
    var recNewPassword by rememberSaveable { mutableStateOf("") }

    var showPassword by rememberSaveable { mutableStateOf(false) }

    val fieldColors = OutlinedTextFieldDefaults.colors(
        focusedBorderColor = NeonGreen,
        unfocusedBorderColor = ForestBorder,
        focusedLabelColor = NeonGreen,
        unfocusedLabelColor = SoftSage,
        cursorColor = NeonGreen,
        focusedTextColor = CrispWhite,
        unfocusedTextColor = CrispWhite,
        focusedContainerColor = DeepForestBlack,
        unfocusedContainerColor = DeepForestBlack
    )

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(ObsidianBlack)
    ) {
        // Subtle Hero Header Artwork
        Image(
            painter = painterResource(id = R.drawable.img_hero_machinax_1796225308823),
            contentDescription = null,
            contentScale = ContentScale.Crop,
            modifier = Modifier
                .fillMaxWidth()
                .height(250.dp)
                .alpha(0.32f)
        )
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .height(260.dp)
                .background(
                    Brush.verticalGradient(
                        colors = listOf(ObsidianBlack.copy(alpha = 0.25f), ObsidianBlack)
                    )
                )
        )

        Column(
            modifier = Modifier
                .fillMaxSize()
                .statusBarsPadding()
                .navigationBarsPadding()
                .imePadding()
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 20.dp, vertical = 16.dp),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            Column(modifier = Modifier.widthIn(max = 560.dp)) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Box(
                            modifier = Modifier
                                .size(40.dp)
                                .clip(RoundedCornerShape(12.dp))
                                .background(ForestSurfaceElevated)
                                .border(1.dp, NeonGreen.copy(alpha = 0.6f), RoundedCornerShape(12.dp)),
                            contentAlignment = Alignment.Center
                        ) {
                            Icon(
                                imageVector = Icons.Default.Bolt,
                                contentDescription = "Machinax logo",
                                tint = NeonGreen
                            )
                        }
                        Spacer(Modifier.width(12.dp))
                        Column {
                            Text(
                                text = "MACHINAX",
                                style = MaterialTheme.typography.headlineMedium,
                                color = CrispWhite,
                                fontWeight = FontWeight.Bold
                            )
                            Text(
                                text = "Kenya Machine Revenue Platform",
                                style = MaterialTheme.typography.bodySmall,
                                color = NeonGreen
                            )
                        }
                    }

                    Surface(
                        onClick = onOpenAdminPortal,
                        shape = RoundedCornerShape(12.dp),
                        color = ForestSurface,
                        modifier = Modifier.testTag("admin_portal_entry")
                    ) {
                        Row(
                            modifier = Modifier.padding(horizontal = 12.dp, vertical = 10.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Icon(
                                imageVector = Icons.Default.AdminPanelSettings,
                                contentDescription = "Admin portal",
                                tint = NeonGreen,
                                modifier = Modifier.size(18.dp)
                            )
                            Spacer(Modifier.width(6.dp))
                            Text(
                                text = "Admin",
                                style = MaterialTheme.typography.labelLarge,
                                color = CrispWhite
                            )
                        }
                    }
                }

                Spacer(Modifier.height(16.dp))
                DemoModeBanner(isDemoMode = true)
                Spacer(Modifier.height(16.dp))

                MachinaxCard(highlighted = true) {
                    val selectedTab = when (mode) {
                        AuthMode.LOGIN -> 0
                        AuthMode.REGISTER -> 1
                        AuthMode.RECOVER -> 2
                    }
                    TabRow(
                        selectedTabIndex = selectedTab,
                        containerColor = DeepForestBlack,
                        contentColor = NeonGreen,
                        modifier = Modifier.clip(RoundedCornerShape(12.dp))
                    ) {
                        Tab(
                            selected = mode == AuthMode.LOGIN,
                            onClick = { mode = AuthMode.LOGIN },
                            text = { Text("Sign In") },
                            modifier = Modifier.testTag("auth_tab_login")
                        )
                        Tab(
                            selected = mode == AuthMode.REGISTER,
                            onClick = { mode = AuthMode.REGISTER },
                            text = { Text("Register") },
                            modifier = Modifier.testTag("auth_tab_register")
                        )
                        Tab(
                            selected = mode == AuthMode.RECOVER,
                            onClick = { mode = AuthMode.RECOVER },
                            text = { Text("Recover") },
                            modifier = Modifier.testTag("auth_tab_recover")
                        )
                    }

                    Spacer(Modifier.height(18.dp))

                    AnimatedVisibility(visible = mode == AuthMode.LOGIN) {
                        Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                            Text(
                                text = "Member Sign In",
                                style = MaterialTheme.typography.headlineSmall,
                                color = CrispWhite
                            )
                            OutlinedTextField(
                                value = loginIdentifier,
                                onValueChange = { loginIdentifier = it },
                                label = { Text("Email or Kenyan Phone (+254 / 07XX)") },
                                leadingIcon = { Icon(Icons.Default.Email, contentDescription = null, tint = NeonGreen) },
                                singleLine = true,
                                colors = fieldColors,
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .testTag("login_identifier_input")
                            )
                            OutlinedTextField(
                                value = loginPassword,
                                onValueChange = { loginPassword = it },
                                label = { Text("Password") },
                                leadingIcon = { Icon(Icons.Default.Lock, contentDescription = null, tint = NeonGreen) },
                                trailingIcon = {
                                    IconButton(onClick = { showPassword = !showPassword }) {
                                        Icon(
                                            if (showPassword) Icons.Default.VisibilityOff else Icons.Default.Visibility,
                                            contentDescription = "Toggle password",
                                            tint = SoftSage
                                        )
                                    }
                                },
                                visualTransformation = if (showPassword) VisualTransformation.None else PasswordVisualTransformation(),
                                singleLine = true,
                                colors = fieldColors,
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .testTag("login_password_input")
                            )
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.End
                            ) {
                                TextButton(onClick = { mode = AuthMode.RECOVER }) {
                                    Text("Forgot password?", color = NeonGreen)
                                }
                            }
                            NeonPrimaryButton(
                                text = if (isBusy) "Authenticating..." else "Sign In to Machinax",
                                onClick = { onLogin(loginIdentifier, loginPassword) },
                                enabled = !isBusy,
                                modifier = Modifier.fillMaxWidth(),
                                testTag = "login_submit_button"
                            )
                            ForestOutlineButton(
                                text = "Demo Mode: Instant Sign In (Wanjiku Kamau)",
                                onClick = onDemoSignIn,
                                enabled = !isBusy,
                                modifier = Modifier.fillMaxWidth(),
                                testTag = "demo_login_button"
                            )
                        }
                    }

                    AnimatedVisibility(visible = mode == AuthMode.REGISTER) {
                        Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                            Text(
                                text = "Create Member Account",
                                style = MaterialTheme.typography.headlineSmall,
                                color = CrispWhite
                            )
                            Text(
                                text = "Generates a unique Member ID (MX-KE-...) and personal referral code.",
                                style = MaterialTheme.typography.bodySmall,
                                color = SoftSage
                            )
                            OutlinedTextField(
                                value = regName,
                                onValueChange = { regName = it },
                                label = { Text("Full Legal Name") },
                                leadingIcon = { Icon(Icons.Default.Person, contentDescription = null, tint = NeonGreen) },
                                singleLine = true,
                                colors = fieldColors,
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .testTag("register_name_input")
                            )
                            OutlinedTextField(
                                value = regPhone,
                                onValueChange = { regPhone = it },
                                label = { Text("Kenyan Phone (07XX... or +2547XX...)") },
                                leadingIcon = { Icon(Icons.Default.Phone, contentDescription = null, tint = NeonGreen) },
                                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Phone),
                                singleLine = true,
                                colors = fieldColors,
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .testTag("register_phone_input")
                            )
                            OutlinedTextField(
                                value = regEmail,
                                onValueChange = { regEmail = it },
                                label = { Text("Email Address") },
                                leadingIcon = { Icon(Icons.Default.Email, contentDescription = null, tint = NeonGreen) },
                                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email),
                                singleLine = true,
                                colors = fieldColors,
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .testTag("register_email_input")
                            )
                            OutlinedTextField(
                                value = regPassword,
                                onValueChange = { regPassword = it },
                                label = { Text("Password (min 8 characters)") },
                                leadingIcon = { Icon(Icons.Default.Lock, contentDescription = null, tint = NeonGreen) },
                                visualTransformation = if (showPassword) VisualTransformation.None else PasswordVisualTransformation(),
                                trailingIcon = {
                                    IconButton(onClick = { showPassword = !showPassword }) {
                                        Icon(
                                            if (showPassword) Icons.Default.VisibilityOff else Icons.Default.Visibility,
                                            contentDescription = "Toggle password",
                                            tint = SoftSage
                                        )
                                    }
                                },
                                singleLine = true,
                                colors = fieldColors,
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .testTag("register_password_input")
                            )
                            OutlinedTextField(
                                value = regReferral,
                                onValueChange = { regReferral = it },
                                label = { Text("Referral Code (Optional, e.g. MX-WANJ882)") },
                                leadingIcon = { Icon(Icons.Default.Share, contentDescription = null, tint = NeonGreen) },
                                singleLine = true,
                                colors = fieldColors,
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .testTag("register_referral_input")
                            )
                            NeonPrimaryButton(
                                text = if (isBusy) "Creating Account..." else "Create Member Account",
                                onClick = {
                                    onRegister(
                                        regName,
                                        regPhone,
                                        regEmail,
                                        regPassword,
                                        regReferral.takeIf { it.isNotBlank() }
                                    )
                                },
                                enabled = !isBusy,
                                modifier = Modifier.fillMaxWidth(),
                                testTag = "register_submit_button"
                            )
                        }
                    }

                    AnimatedVisibility(visible = mode == AuthMode.RECOVER) {
                        Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                            Text(
                                text = "Password Recovery",
                                style = MaterialTheme.typography.headlineSmall,
                                color = CrispWhite
                            )
                            Text(
                                text = "Verify your registered email and Kenyan phone number to set a new password.",
                                style = MaterialTheme.typography.bodySmall,
                                color = SoftSage
                            )
                            OutlinedTextField(
                                value = recEmail,
                                onValueChange = { recEmail = it },
                                label = { Text("Registered Email") },
                                leadingIcon = { Icon(Icons.Default.Email, contentDescription = null, tint = NeonGreen) },
                                singleLine = true,
                                colors = fieldColors,
                                modifier = Modifier.fillMaxWidth()
                            )
                            OutlinedTextField(
                                value = recPhone,
                                onValueChange = { recPhone = it },
                                label = { Text("Registered Kenyan Phone") },
                                leadingIcon = { Icon(Icons.Default.Phone, contentDescription = null, tint = NeonGreen) },
                                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Phone),
                                singleLine = true,
                                colors = fieldColors,
                                modifier = Modifier.fillMaxWidth()
                            )
                            OutlinedTextField(
                                value = recNewPassword,
                                onValueChange = { recNewPassword = it },
                                label = { Text("New Password (min 8 chars)") },
                                leadingIcon = { Icon(Icons.Default.Lock, contentDescription = null, tint = NeonGreen) },
                                visualTransformation = PasswordVisualTransformation(),
                                singleLine = true,
                                colors = fieldColors,
                                modifier = Modifier.fillMaxWidth()
                            )
                            NeonPrimaryButton(
                                text = "Reset Password",
                                onClick = { onRecoverPassword(recEmail, recPhone, recNewPassword) },
                                enabled = !isBusy,
                                modifier = Modifier.fillMaxWidth(),
                                testTag = "recover_submit_button"
                            )
                        }
                    }

                    if (isBusy) {
                        Spacer(Modifier.height(10.dp))
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.Center
                        ) {
                            CircularProgressIndicator(color = NeonGreen, modifier = Modifier.size(24.dp))
                        }
                    }
                }

                Spacer(Modifier.height(16.dp))
                Text(
                    text = "Revenue-sharing illustrations are non-guaranteed projections backed by verified machine operations and formal contracts.",
                    style = MaterialTheme.typography.bodySmall,
                    color = SoftSage
                )
            }
        }
    }
}
