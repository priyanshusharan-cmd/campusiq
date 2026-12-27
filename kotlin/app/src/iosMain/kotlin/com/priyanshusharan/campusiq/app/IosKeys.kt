@file:OptIn(ExperimentalForeignApi::class)

package com.priyanshusharan.campusiq.app

import kotlinx.cinterop.ExperimentalForeignApi
import kotlinx.cinterop.alloc
import kotlinx.cinterop.memScoped
import kotlinx.cinterop.ptr
import kotlinx.cinterop.value
import platform.CoreFoundation.CFDictionaryAddValue
import platform.CoreFoundation.CFDictionaryCreateMutable
import platform.CoreFoundation.CFDictionaryRef
import platform.CoreFoundation.CFRelease
import platform.CoreFoundation.CFTypeRef
import platform.CoreFoundation.CFTypeRefVar
import platform.CoreFoundation.kCFBooleanTrue
import platform.CoreFoundation.kCFTypeDictionaryKeyCallBacks
import platform.CoreFoundation.kCFTypeDictionaryValueCallBacks
import platform.Foundation.CFBridgingRelease
import platform.Foundation.CFBridgingRetain
import platform.Foundation.NSData
import platform.Foundation.NSString
import platform.Foundation.NSUTF8StringEncoding
import platform.Foundation.create
import platform.Foundation.dataUsingEncoding
import platform.Security.SecItemAdd
import platform.Security.SecItemCopyMatching
import platform.Security.SecItemDelete
import platform.Security.errSecItemNotFound
import platform.Security.errSecSuccess
import platform.Security.kSecAttrAccessible
import platform.Security.kSecAttrAccessibleWhenUnlockedThisDeviceOnly
import platform.Security.kSecAttrAccount
import platform.Security.kSecAttrGeneric
import platform.Security.kSecAttrService
import platform.Security.kSecClass
import platform.Security.kSecClassGenericPassword
import platform.Security.kSecMatchLimit
import platform.Security.kSecMatchLimitOne
import platform.Security.kSecReturnData
import platform.Security.kSecValueData

/** Where the TypeScript app kept its keys. The same place means that nobody has to enter a key again. */
private const val SERVICE = "app:no-auth"

@Suppress("CAST_NEVER_SUCCEEDS")
private fun String.toData(): NSData = checkNotNull((this as NSString).dataUsingEncoding(NSUTF8StringEncoding))

/** AI keys in the Keychain. They are never copied to another phone. */
internal class IosKeys {
    /** Runs a call with what identifies one key, and what the call needs besides. */
    private fun <T> withQuery(name: String, extra: List<Pair<CFTypeRef?, CFTypeRef?>>, call: (CFDictionaryRef?) -> T): T {
        val query = CFDictionaryCreateMutable(null, 0, kCFTypeDictionaryKeyCallBacks.ptr, kCFTypeDictionaryValueCallBacks.ptr)
        val own = listOf(CFBridgingRetain(SERVICE), CFBridgingRetain(name.toData()))
        val fields = listOf<Pair<CFTypeRef?, CFTypeRef?>>(kSecClass to kSecClassGenericPassword, kSecAttrService to own[0], kSecAttrGeneric to own[1], kSecAttrAccount to own[1])
        (fields + extra).forEach { (key, value) -> CFDictionaryAddValue(query, key, value) }
        return call(query).also {
            own.forEach(::CFRelease)
            CFRelease(query)
        }
    }

    fun read(name: String): String? = memScoped {
        val found = alloc<CFTypeRefVar>()
        val status = withQuery(name, listOf(kSecMatchLimit to kSecMatchLimitOne, kSecReturnData to kCFBooleanTrue)) { SecItemCopyMatching(it, found.ptr) }
        if (status == errSecItemNotFound) return null
        check(status == errSecSuccess) { "Can't read the key: $status" }
        (CFBridgingRelease(found.value) as? NSData)?.let { NSString.create(it, NSUTF8StringEncoding) }?.toString()
    }

    fun remove(name: String) {
        val status = withQuery(name, emptyList()) { SecItemDelete(it) }
        check(status == errSecSuccess || status == errSecItemNotFound) { "Can't remove the key: $status" }
    }

    fun write(name: String, key: String) {
        remove(name)
        val value = CFBridgingRetain(key.toData())
        val status = withQuery(name, listOf(kSecValueData to value, kSecAttrAccessible to kSecAttrAccessibleWhenUnlockedThisDeviceOnly)) { SecItemAdd(it, null) }
        CFRelease(value)
        check(status == errSecSuccess) { "Can't save the key: $status" }
    }
}
