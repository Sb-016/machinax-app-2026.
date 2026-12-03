package com.example.data.security

import java.security.MessageDigest
import java.security.SecureRandom
import java.text.NumberFormat
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.UUID
import javax.crypto.SecretKeyFactory
import javax.crypto.spec.PBEKeySpec

object SecurityUtils {
    private const val PBKDF2_ITERATIONS = 12_000
    private const val KEY_LENGTH_BITS = 256
    private val secureRandom = SecureRandom()

    fun generateSaltBase64(): String {
        val bytes = ByteArray(16)
        secureRandom.nextBytes(bytes)
        return bytes.joinToString("") { "%02x".format(it) }
    }

    fun hashPassword(password: String, saltHex: String): String {
        val spec = PBEKeySpec(
            password.toCharArray(),
            saltHex.toByteArray(Charsets.UTF_8),
            PBKDF2_ITERATIONS,
            KEY_LENGTH_BITS
        )
        val factory = SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256")
        val encoded = factory.generateSecret(spec).encoded
        return encoded.joinToString("") { "%02x".format(it) }
    }

    fun verifyPassword(password: String, saltHex: String, expectedHash: String): Boolean {
        val actual = hashPassword(password, saltHex)
        return MessageDigest.isEqual(
            actual.toByteArray(Charsets.UTF_8),
            expectedHash.toByteArray(Charsets.UTF_8)
        )
    }

    fun sha256(input: String): String {
        val digest = MessageDigest.getInstance("SHA-256").digest(input.toByteArray(Charsets.UTF_8))
        return digest.joinToString("") { "%02x".format(it) }
    }

    fun normalizeKenyanPhone(raw: String): String? {
        val cleaned = raw.trim().replace(" ", "").replace("-", "")
        return when {
            cleaned.matches(Regex("^\\+254[17]\\d{8}$")) -> cleaned
            cleaned.matches(Regex("^254[17]\\d{8}$")) -> "+$cleaned"
            cleaned.matches(Regex("^0[17]\\d{8}$")) -> "+254${cleaned.substring(1)}"
            else -> null
        }
    }

    fun toDarajaMsisdn(normalizedPhone: String): String {
        return normalizedPhone.removePrefix("+")
    }

    fun isValidEmail(email: String): Boolean {
        val trimmed = email.trim()
        return trimmed.isNotEmpty() &&
            Regex("^[A-Za-z0-9+_.-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$").matches(trimmed)
    }

    fun generateMemberId(): String {
        val suffix = (1000..9999).random()
        return "MX-KE-26-$suffix"
    }

    fun generateReferralCode(fullName: String): String {
        val prefix = fullName.uppercase(Locale.US)
            .replace(Regex("[^A-Z]"), "")
            .take(4)
            .ifEmpty { "USER" }
        val num = (100..999).random()
        return "MX-$prefix$num"
    }

    fun generateId(prefix: String): String {
        return "${prefix}_${UUID.randomUUID().toString().replace("-", "").take(12).uppercase(Locale.US)}"
    }

    fun formatKes(amount: Double, decimals: Int = 2): String {
        val nf = NumberFormat.getNumberInstance(Locale.US).apply {
            minimumFractionDigits = decimals
            maximumFractionDigits = decimals
        }
        return "KSh ${nf.format(amount)}"
    }

    fun formatKesCompact(amount: Double): String {
        val decimals = if (amount % 1.0 == 0.0) 0 else 2
        return formatKes(amount, decimals)
    }

    fun formatDateTime(timestamp: Long): String {
        val sdf = SimpleDateFormat("dd MMM yyyy • HH:mm", Locale.US)
        return sdf.format(Date(timestamp))
    }

    fun formatDateOnly(timestamp: Long): String {
        val sdf = SimpleDateFormat("dd MMM yyyy", Locale.US)
        return sdf.format(Date(timestamp))
    }

    fun maskPhone(phone: String): String {
        return if (phone.length >= 10) {
            "${phone.take(6)}***${phone.takeLast(3)}"
        } else {
            phone
        }
    }
}
