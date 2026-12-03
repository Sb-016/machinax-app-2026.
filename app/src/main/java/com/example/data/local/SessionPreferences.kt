package com.example.data.local

import android.content.Context
import androidx.datastore.core.DataStore
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map

private val Context.sessionDataStore: DataStore<Preferences> by preferencesDataStore(
    name = "machinax_session_prefs"
)

class SessionPreferences(private val context: Context) {
    private val keyActiveUserId = stringPreferencesKey("active_user_id")
    private val keyActiveAdminId = stringPreferencesKey("active_admin_id")

    val activeUserIdFlow: Flow<String?> = context.sessionDataStore.data.map { prefs ->
        prefs[keyActiveUserId]?.takeIf { it.isNotBlank() }
    }

    val activeAdminIdFlow: Flow<String?> = context.sessionDataStore.data.map { prefs ->
        prefs[keyActiveAdminId]?.takeIf { it.isNotBlank() }
    }

    suspend fun setActiveUserId(userId: String?) {
        context.sessionDataStore.edit { prefs ->
            if (userId.isNullOrBlank()) {
                prefs.remove(keyActiveUserId)
            } else {
                prefs[keyActiveUserId] = userId
            }
        }
    }

    suspend fun setActiveAdminId(adminId: String?) {
        context.sessionDataStore.edit { prefs ->
            if (adminId.isNullOrBlank()) {
                prefs.remove(keyActiveAdminId)
            } else {
                prefs[keyActiveAdminId] = adminId
            }
        }
    }

    suspend fun clearAllSessions() {
        context.sessionDataStore.edit { prefs ->
            prefs.remove(keyActiveUserId)
            prefs.remove(keyActiveAdminId)
        }
    }
}
