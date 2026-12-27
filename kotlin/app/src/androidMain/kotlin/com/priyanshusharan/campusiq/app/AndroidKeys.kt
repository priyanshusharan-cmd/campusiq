package com.priyanshusharan.campusiq.app

import android.content.Context
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import android.util.Base64
import java.security.KeyStore
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec
import org.json.JSONObject

private const val KEYSTORE = "AndroidKeyStore"
private const val CIPHER = "AES/GCM/NoPadding"
private const val SERVICE = "key_v1"
private const val ALIAS = "$CIPHER:$SERVICE:keystoreUnauthenticated"

/**
 * Encrypted texts, in the same place and form as in the TypeScript app (expo-secure-store).
 * Its keys are read as they are, so nothing has to be brought over.
 */
internal class AndroidKeys(context: Context) {
    private val saved = context.getSharedPreferences("SecureStore", Context.MODE_PRIVATE)
    private val keystore by lazy { KeyStore.getInstance(KEYSTORE).apply { load(null) } }

    private fun name(key: String) = "$SERVICE-$key"

    private fun existingSecret(): SecretKey? = (keystore.getEntry(ALIAS, null) as? KeyStore.SecretKeyEntry)?.secretKey

    private fun newSecret(): SecretKey = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, KEYSTORE).run {
        init(
            KeyGenParameterSpec.Builder(ALIAS, KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT)
                .setKeySize(256).setBlockModes(KeyProperties.BLOCK_MODE_GCM).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE).build(),
        )
        generateKey()
    }

    fun read(key: String): String? {
        val item = JSONObject(saved.getString(name(key), null) ?: return null)
        val secret = existingSecret() ?: return null
        val cipher = Cipher.getInstance(CIPHER)
        cipher.init(Cipher.DECRYPT_MODE, secret, GCMParameterSpec(item.getInt("tlen"), Base64.decode(item.getString("iv"), Base64.DEFAULT)))
        return cipher.doFinal(Base64.decode(item.getString("ct"), Base64.DEFAULT)).decodeToString()
    }

    fun write(key: String, text: String) {
        val cipher = Cipher.getInstance(CIPHER)
        cipher.init(Cipher.ENCRYPT_MODE, existingSecret() ?: newSecret())
        val secret = Base64.encodeToString(cipher.doFinal(text.encodeToByteArray()), Base64.NO_WRAP)
        val item = JSONObject()
            .put("ct", secret)
            .put("iv", Base64.encodeToString(cipher.iv, Base64.NO_WRAP))
            .put("tlen", cipher.parameters.getParameterSpec(GCMParameterSpec::class.java).tLen)
            .put("scheme", "aes")
            .put("usesKeystoreSuffix", true)
            .put("keystoreAlias", SERVICE)
            .put("requireAuthentication", false)
        check(saved.edit().putString(name(key), item.toString()).commit()) { "The key can't be saved." }
    }

    fun remove(key: String) {
        saved.edit().remove(name(key)).commit()
    }
}
