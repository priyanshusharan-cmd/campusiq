package com.priyanshusharan.campusiq

import com.priyanshusharan.campusiq.data.IosFiles
import com.priyanshusharan.campusiq.data.IosOldStorage
import com.priyanshusharan.campusiq.data.md5
import kotlin.random.Random
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFails
import kotlin.test.assertNull
import platform.Foundation.NSTemporaryDirectory

class IosStorageTest {
    private val folder = "${NSTemporaryDirectory()}campusiq-${Random.nextLong()}"
    private val files = IosFiles(folder)

    @Test
    fun filesKeepTheirText() {
        assertNull(files.read("a"))
        files.write("a", "गणित 🧪")
        files.write("a", "second")
        assertEquals("second", files.read("a"))
    }

    @Test
    fun theOldAppsShortAndLongTextsAreRead() {
        assertEquals("900150983cd24fb0d6963f7d28e17f72", md5("abc"))
        val long = "ज्ञान ".repeat(5000)
        files.write("manifest.json", """{"short":"{\"state\":1}","long":null,"gone":null}""")
        files.write(md5("long"), long)
        val old = IosOldStorage(folder)
        assertEquals(listOf("""{"state":1}""", long, null, null), listOf("short", "long", "gone", "never").map(old::read))
    }

    @Test
    fun aPhoneWithoutTheOldAppHasNothingAndADamagedListIsAnError() {
        assertNull(IosOldStorage("$folder/none").read("short"))
        files.write("manifest.json", "{")
        assertFails { IosOldStorage(folder).read("short") }
    }
}
