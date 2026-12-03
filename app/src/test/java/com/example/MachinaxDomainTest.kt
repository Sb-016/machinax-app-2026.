package com.example

import com.example.data.local.SeedData
import com.example.data.model.EarningsBreakdown
import com.example.data.model.MachineCategory
import com.example.data.security.SecurityUtils
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class MachinaxDomainTest {
    @Test
    fun earningsBreakdown_matchesStarterExample() {
        val breakdown = EarningsBreakdown.calculate(
            purchasePriceKes = 200.0,
            estimatedTotalPayoutKes = 300.0,
            earningDays = 12
        )
        assertEquals(200.0, breakdown.capitalKes, 0.001)
        assertEquals(100.0, breakdown.projectedSurplusKes, 0.001)
        assertEquals(25.0, breakdown.illustrativeDailyDistributionKes, 0.001)
    }

    @Test
    fun kenyanPhoneNormalization_validatesFormats() {
        assertEquals("+254712345678", SecurityUtils.normalizeKenyanPhone("0712345678"))
        assertEquals("+254712345678", SecurityUtils.normalizeKenyanPhone("254712345678"))
        assertEquals("+254112345678", SecurityUtils.normalizeKenyanPhone("+254112345678"))
        assertNull(SecurityUtils.normalizeKenyanPhone("+15551234567"))
    }

    @Test
    fun pbkdf2PasswordHash_verifiesCorrectAndRejectsWrongPassword() {
        val salt = SecurityUtils.generateSaltBase64()
        val hash = SecurityUtils.hashPassword("Machinax#2026", salt)
        assertTrue(SecurityUtils.verifyPassword("Machinax#2026", salt, hash))
        assertFalse(SecurityUtils.verifyPassword("WrongPassword", salt, hash))
    }

    @Test
    fun seedCatalog_coversAllSixCategoriesAndTwelveMachines() {
        val machines = SeedData.initialMachines()
        assertTrue(machines.size >= 12)
        val categories = machines.map { it.category }.toSet()
        MachineCategory.entries.forEach { cat ->
            assertTrue("Missing category ${cat.name}", categories.contains(cat.name))
        }
        assertNotNull(machines.firstOrNull { it.purchasePriceKes == 200.0 })
        assertNotNull(machines.firstOrNull { it.purchasePriceKes == 100_000.0 })
    }
}
