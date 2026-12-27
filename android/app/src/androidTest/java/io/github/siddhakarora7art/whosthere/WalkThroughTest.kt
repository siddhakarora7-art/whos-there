package io.github.siddhakarora7art.whosthere

import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.net.Uri
import android.provider.MediaStore
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import androidx.test.core.app.ActivityScenario
import androidx.test.core.app.ApplicationProvider
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import org.json.JSONArray
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit

/** Uses the app the way a person would, and keeps a picture of each screen. */
@RunWith(AndroidJUnit4::class)
class WalkThroughTest {
    private val phone = InstrumentationRegistry.getInstrumentation()
    private val context: Context = ApplicationProvider.getApplicationContext()
    private fun open(action: String = Intent.ACTION_MAIN, fill: Intent.() -> Unit = {}): ActivityScenario<MainActivity> =
        ActivityScenario.launch(Intent(context, MainActivity::class.java).setAction(action).apply(fill))

    @Test fun checksAMessage() = open().use {
        it.see("Someone’s knocking"); keep("1-start")
        assertTrue("the title is under the clock", it.js("document.querySelector('.name').getBoundingClientRect().top * devicePixelRatio").toFloat() >= clock(it))
        it.press("Parcel text")
        it.see("It’s a wolf in a courier’s cap"); keep("2-wolf")
    }

    @Test fun showsEveryScreen() = open().use {
        for ((screen, words) in listOf("call" to "You can hang up", "locks" to "Fit eight locks", "practice" to "Would you open the door", "help" to "Take a breath")) {
            it.js("location.hash = '#$screen'"); it.see(words); keep("3-$screen")
        }
        assertEquals("false", it.js("document.documentElement.scrollWidth > innerWidth"))
    }

    @Test fun takesSharedWords() = open(Intent.ACTION_SEND) {
        type = "text/plain"; putExtra(Intent.EXTRA_TEXT, "Hi Mum, this is my new number, I lost my phone. Can you send £400 today?")
    }.use { it.see("It’s a wolf in Grandma’s bonnet") }

    @Test fun takesSelectedWords() = open(Intent.ACTION_PROCESS_TEXT) {
        type = "text/plain"; putExtra(Intent.EXTRA_PROCESS_TEXT, "Are you still ok to pick up Maya from football at 5?")
    }.use { it.see("No wolf in sight") }

    @Test fun readsASharedScreenshot() = open(Intent.ACTION_SEND) {
        type = "image/jpeg"; putExtra(Intent.EXTRA_STREAM, screenshot()); addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
    }.use {
        it.see("It’s a wolf in a courier’s cap"); keep("4-screenshot")
        assertTrue(it.js("document.querySelector('.letter').textContent").contains("https://swiftpost-redelivery.example"))
    }

    @Test fun opensAtTheCallScreen() = open { putExtra("screen", "call") }.use { it.see("You can hang up") }

    @Test fun remembersAPersonToRing() {
        open { putExtra("screen", "help") }.use {
            it.see("Take a breath")
            it.js("document.querySelector('#fname').value='Asha';document.querySelector('#ftel').value='5550100';document.querySelector('#friendform button').click()")
            it.until("document.body.textContent.includes('Asha')")
        }
        open { putExtra("screen", "help") }.use { it.see("Take a breath"); it.until("document.querySelector('a[href=\"tel:5550100\"]') !== null") }
    }

    @Test fun cannotGoOnline() {
        assertEquals(PackageManager.PERMISSION_DENIED, context.checkSelfPermission("android.permission.INTERNET"))
        open().use {
            it.see("Someone’s knocking")
            it.js("window.went = ''; fetch('https://example.com/').then(() => went = 'online', () => went = 'stayed')")
            it.until("window.went === 'stayed'")
        }
    }

    // ---------- helpers ----------

    private fun ActivityScenario<MainActivity>.js(code: String): String {
        val done = CountDownLatch(1); var answer = ""
        onActivity { it.web.evaluateJavascript(code) { value -> answer = JSONArray("[$value]").optString(0); done.countDown() } }
        assertTrue("no answer to $code", done.await(10, TimeUnit.SECONDS)); return answer
    }

    private fun ActivityScenario<MainActivity>.until(test: String) {
        repeat(80) { if (js(test) == "true") return; Thread.sleep(250) }
        throw AssertionError("never happened: $test — the page says: " + js("document.body.innerText").take(400))
    }

    private fun ActivityScenario<MainActivity>.see(words: String) =
        until("!!document.querySelector('#panel h1')?.textContent.replaceAll('\u00a0', ' ').includes('$words')")

    private fun ActivityScenario<MainActivity>.press(label: String) =
        js("[...document.querySelectorAll('button')].find(b => b.textContent === '$label').click()")

    private fun clock(app: ActivityScenario<MainActivity>): Int {
        var height = 0
        app.onActivity { height = ViewCompat.getRootWindowInsets(it.web)!!.getInsets(WindowInsetsCompat.Type.statusBars()).top }
        assertTrue(height > 0); return height
    }

    private fun keep(name: String) {
        Thread.sleep(1500) // let the door finish opening
        val folder = context.getExternalFilesDir("screens")!!
        folder.resolve("$name.png").outputStream().use { phone.uiAutomation.takeScreenshot().compress(Bitmap.CompressFormat.PNG, 100, it) }
    }

    private fun screenshot(): Uri {
        val store = context.contentResolver
        val uri = store.insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, ContentValues().apply {
            put(MediaStore.Images.Media.DISPLAY_NAME, "parcel-${System.nanoTime()}.jpg"); put(MediaStore.Images.Media.MIME_TYPE, "image/jpeg")
        })!!
        store.openOutputStream(uri)!!.use { out -> phone.context.assets.open("parcel.jpg").use { it.copyTo(out) } }
        return uri
    }
}
