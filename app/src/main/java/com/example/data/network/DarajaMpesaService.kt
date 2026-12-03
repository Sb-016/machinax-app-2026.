package com.example.data.network

import com.squareup.moshi.Json
import com.squareup.moshi.JsonClass
import okhttp3.OkHttpClient
import okhttp3.logging.HttpLoggingInterceptor
import retrofit2.Response
import retrofit2.Retrofit
import retrofit2.converter.moshi.MoshiConverterFactory
import retrofit2.http.Body
import retrofit2.http.GET
import retrofit2.http.Header
import retrofit2.http.POST
import retrofit2.http.Query

@JsonClass(generateAdapter = true)
data class DarajaTokenResponse(
    @Json(name = "access_token") val accessToken: String,
    @Json(name = "expires_in") val expiresIn: String
)

@JsonClass(generateAdapter = true)
data class StkPushRequest(
    @Json(name = "BusinessShortCode") val businessShortCode: String,
    @Json(name = "Password") val password: String,
    @Json(name = "Timestamp") val timestamp: String,
    @Json(name = "TransactionType") val transactionType: String = "CustomerPayBillOnline",
    @Json(name = "Amount") val amount: Int,
    @Json(name = "PartyA") val partyA: String,
    @Json(name = "PartyB") val partyB: String,
    @Json(name = "PhoneNumber") val phoneNumber: String,
    @Json(name = "CallBackURL") val callBackUrl: String,
    @Json(name = "AccountReference") val accountReference: String,
    @Json(name = "TransactionDesc") val transactionDesc: String
)

@JsonClass(generateAdapter = true)
data class StkPushResponse(
    @Json(name = "MerchantRequestID") val merchantRequestId: String,
    @Json(name = "CheckoutRequestID") val checkoutRequestId: String,
    @Json(name = "ResponseCode") val responseCode: String,
    @Json(name = "ResponseDescription") val responseDescription: String,
    @Json(name = "CustomerMessage") val customerMessage: String
)

@JsonClass(generateAdapter = true)
data class StkQueryRequest(
    @Json(name = "BusinessShortCode") val businessShortCode: String,
    @Json(name = "Password") val password: String,
    @Json(name = "Timestamp") val timestamp: String,
    @Json(name = "CheckoutRequestID") val checkoutRequestId: String
)

@JsonClass(generateAdapter = true)
data class StkQueryResponse(
    @Json(name = "ResponseCode") val responseCode: String,
    @Json(name = "ResponseDescription") val responseDescription: String,
    @Json(name = "MerchantRequestID") val merchantRequestId: String,
    @Json(name = "CheckoutRequestID") val checkoutRequestId: String,
    @Json(name = "ResultCode") val resultCode: String,
    @Json(name = "ResultDesc") val resultDesc: String
)

@JsonClass(generateAdapter = true)
data class B2cPaymentRequest(
    @Json(name = "OriginatorConversationID") val originatorConversationId: String,
    @Json(name = "InitiatorName") val initiatorName: String,
    @Json(name = "SecurityCredential") val securityCredential: String,
    @Json(name = "CommandID") val commandId: String = "BusinessPayment",
    @Json(name = "Amount") val amount: Int,
    @Json(name = "PartyA") val partyA: String,
    @Json(name = "PartyB") val partyB: String,
    @Json(name = "Remarks") val remarks: String,
    @Json(name = "QueueTimeOutURL") val queueTimeOutUrl: String,
    @Json(name = "ResultURL") val resultUrl: String,
    @Json(name = "Occasion") val occasion: String
)

@JsonClass(generateAdapter = true)
data class B2cPaymentResponse(
    @Json(name = "ConversationID") val conversationId: String,
    @Json(name = "OriginatorConversationID") val originatorConversationId: String,
    @Json(name = "ResponseCode") val responseCode: String,
    @Json(name = "ResponseDescription") val responseDescription: String
)

/**
 * Retrofit contract for Safaricom Daraja API v1/v3 (Sandbox & Production).
 * In production, OAuth tokens, Passkey signing, STK Push triggers, and B2C payouts
 * are executed on the verified backend server so secrets never ship in the APK.
 */
interface DarajaMpesaService {
    @GET("oauth/v1/generate")
    suspend fun generateAccessToken(
        @Header("Authorization") basicAuthHeader: String,
        @Query("grant_type") grantType: String = "client_credentials"
    ): Response<DarajaTokenResponse>

    @POST("mpesa/stkpush/v1/processrequest")
    suspend fun initiateStkPush(
        @Header("Authorization") bearerAuth: String,
        @Body request: StkPushRequest
    ): Response<StkPushResponse>

    @POST("mpesa/stkpushquery/v1/query")
    suspend fun queryStkStatus(
        @Header("Authorization") bearerAuth: String,
        @Body request: StkQueryRequest
    ): Response<StkQueryResponse>

    @POST("mpesa/b2c/v3/paymentrequest")
    suspend fun initiateB2cPayout(
        @Header("Authorization") bearerAuth: String,
        @Body request: B2cPaymentRequest
    ): Response<B2cPaymentResponse>
}

data class DarajaIntegrationReadiness(
    val environmentLabel: String = "DEMO SANDBOX (SIMULATED)",
    val stkEndpoint: String = "https://sandbox.safaricom.co.ke/mpesa/stkpush/v1/processrequest",
    val b2cEndpoint: String = "https://sandbox.safaricom.co.ke/mpesa/b2c/v3/paymentrequest",
    val callbackContract: String = "HTTPS Webhook -> Server Signature & Amount Verification -> Immutable Ledger Credit",
    val isLiveCredentialsConfigured: Boolean = false
)

object MpesaGatewayClient {
    private const val SANDBOX_BASE_URL = "https://sandbox.safaricom.co.ke/"

    val readiness = DarajaIntegrationReadiness()

    val darajaService: DarajaMpesaService by lazy {
        val logger = HttpLoggingInterceptor().apply {
            level = HttpLoggingInterceptor.Level.BASIC
        }
        val client = OkHttpClient.Builder()
            .addInterceptor(logger)
            .build()

        Retrofit.Builder()
            .baseUrl(SANDBOX_BASE_URL)
            .client(client)
            .addConverterFactory(MoshiConverterFactory.create())
            .build()
            .create(DarajaMpesaService::class.java)
    }
}
