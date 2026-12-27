package io.github.siddhakarora7art.whosthere

import android.annotation.SuppressLint
import android.content.ActivityNotFoundException
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.ImageDecoder
import android.net.Uri
import android.os.Bundle
import android.util.Base64
import android.webkit.JavascriptInterface
import android.webkit.MimeTypeMap
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.ComponentActivity
import androidx.activity.OnBackPressedCallback
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts.PickVisualMedia
import androidx.annotation.WorkerThread
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.text.TextRecognition
import com.google.mlkit.vision.text.latin.TextRecognizerOptions
import org.json.JSONObject
import java.io.ByteArrayOutputStream
import java.io.IOException
import java.util.concurrent.Callable
import java.util.concurrent.Executors
import java.util.concurrent.Future

/** Shows the page, and does the few things for it that only the phone can do. */
class MainActivity : ComponentActivity() {
    lateinit var web: WebView
        private set

    /** Something sent here from another app, until the page collects it. Opened in the background, as pictures can be large. */
    @Volatile private var shared: Future<JSONObject?>? = null
    private val background = Executors.newSingleThreadExecutor()
    private var chosen: ValueCallback<Array<Uri>>? = null
    /** Space taken by the clock and the bottom bar, in the page's own units. */
    @Volatile private var room = "[0,0]"

    private val pick = registerForActivityResult(PickVisualMedia()) { uri ->
        chosen?.onReceiveValue(uri?.let { arrayOf(it) })
        chosen = null
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        enableEdgeToEdge()
        super.onCreate(savedInstanceState)
        if (savedInstanceState == null) collect(intent)

        web = WebView(this).apply {
            setBackgroundColor(getColor(R.color.wall))
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            settings.allowFileAccess = false
            settings.allowContentAccess = false
            settings.blockNetworkLoads = true
            addJavascriptInterface(Bridge(), "android")
            webViewClient = Page()
            webChromeClient = Chooser()
        }
        setContentView(web)
        leaveRoom()

        val back = object : OnBackPressedCallback(false) {
            override fun handleOnBackPressed() = web.goBack()
        }
        onBackPressedDispatcher.addCallback(this, back)
        historyChanged = { back.isEnabled = web.canGoBack() }

        web.loadUrl("$HOME#${intent.getStringExtra("screen") ?: "check"}")
    }

    private var historyChanged: () -> Unit = {}

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        intent.getStringExtra("screen")?.let { return web.evaluateJavascript("location.hash = '#' + ${JSONObject.quote(it)}", null) }
        if (collect(intent)) web.evaluateJavascript("receive(JSON.parse(android.shared()))", null)
    }

    override fun onDestroy() {
        web.destroy()
        background.shutdown()
        super.onDestroy()
    }

    // ---------- shared from another app ----------

    private fun collect(intent: Intent): Boolean {
        val sent = intent.action == Intent.ACTION_SEND || intent.action == Intent.ACTION_PROCESS_TEXT
        if (sent) shared = background.submit(Callable { readShared(intent) })
        return sent
    }

    @WorkerThread private fun readShared(intent: Intent): JSONObject? = when (intent.action) {
        Intent.ACTION_PROCESS_TEXT -> intent.getCharSequenceExtra(Intent.EXTRA_PROCESS_TEXT)?.let { JSONObject().put("text", it.toString()) }
        Intent.ACTION_SEND -> {
            @Suppress("DEPRECATION") val picture = intent.getParcelableExtra<Uri>(Intent.EXTRA_STREAM)
            val text = listOf(Intent.EXTRA_TEXT, Intent.EXTRA_SUBJECT).firstNotNullOfOrNull { intent.getCharSequenceExtra(it) }
            picture?.let(::jpeg)?.let { JSONObject().put("picture", it) }
                ?: JSONObject().put("text", text?.toString() ?: "")
        }
        else -> null
    }

    /** The picture as a sensibly sized JPEG, in base64. */
    @WorkerThread private fun jpeg(uri: Uri): String? = try {
        val bitmap = ImageDecoder.decodeBitmap(ImageDecoder.createSource(contentResolver, uri)) { decoder, info, _ ->
            decoder.allocator = ImageDecoder.ALLOCATOR_SOFTWARE
            decoder.setTargetSampleSize(maxOf(1, maxOf(info.size.width, info.size.height) / 2800))
        }
        ByteArrayOutputStream().use {
            bitmap.compress(Bitmap.CompressFormat.JPEG, 85, it)
            Base64.encodeToString(it.toByteArray(), Base64.NO_WRAP)
        }
    } catch (_: IOException) {
        null
    } catch (_: SecurityException) {
        null
    }

    // ---------- what the page asks the phone to do ----------

    inner class Bridge {
        @JavascriptInterface fun shared(): String = (shared?.get()?.toString() ?: "null").also { shared = null }

        @JavascriptInterface fun room(): String = room

        @JavascriptInterface fun copy(text: String) =
            getSystemService(ClipboardManager::class.java).setPrimaryClip(ClipData.newPlainText(getString(R.string.name), text))

        /** Reads the words in a picture, on the phone. The picture isn't sent anywhere. */
        @JavascriptInterface fun read(id: Int, picture: String) {
            val bytes = Base64.decode(picture, Base64.DEFAULT)
            val bitmap = BitmapFactory.decodeByteArray(bytes, 0, bytes.size) ?: return answer(id, null)
            val reader = TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS)
            reader.process(InputImage.fromBitmap(bitmap, 0))
                .addOnSuccessListener { answer(id, it.text) }
                .addOnFailureListener { answer(id, null) }
                .addOnCompleteListener { reader.close() }
        }

        private fun answer(id: Int, words: String?) =
            runOnUiThread { web.evaluateJavascript("phoneRead($id, ${words?.let(JSONObject::quote)})", null) }
    }

    // ---------- the page, served from inside the app ----------

    private inner class Page : WebViewClient() {
        override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest): WebResourceResponse {
            val path = request.url.path.orEmpty().removePrefix("/")
            if (request.url.host != HOST || ".." in path) return missing()
            return try {
                val data = when (path) {
                    "phone.js" -> assets.open(path)
                    "index.html" -> assets.open("web/$path").bufferedReader().use { it.readText() }
                        .replaceFirst("<head>", "<head><script src=\"phone.js\"></script>").byteInputStream()
                    else -> assets.open("web/$path")
                }
                val type = when (val end = path.substringAfterLast('.')) {
                    "js" -> "text/javascript"
                    "woff2" -> "font/woff2"
                    else -> MimeTypeMap.getSingleton().getMimeTypeFromExtension(end) ?: "application/octet-stream"
                }
                WebResourceResponse(type, "utf-8", 200, "OK", mapOf("Content-Security-Policy" to RULES), data)
            } catch (_: IOException) {
                missing()
            }
        }

        private fun missing() = WebResourceResponse("text/plain", "utf-8", 404, "Not Found", emptyMap(), "".byteInputStream())

        override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
            val url = request.url
            if (url.host == HOST) return false
            val action = when (url.scheme) { "tel" -> Intent.ACTION_DIAL; "sms" -> Intent.ACTION_SENDTO; "https" -> Intent.ACTION_VIEW; else -> return true }
            try { startActivity(Intent(action, url)) } catch (_: ActivityNotFoundException) {}
            return true
        }

        override fun onPageFinished(view: WebView, url: String) = tellRoom()
        override fun doUpdateVisitedHistory(view: WebView, url: String, isReload: Boolean) = historyChanged()
    }

    private inner class Chooser : WebChromeClient() {
        override fun onShowFileChooser(view: WebView, callback: ValueCallback<Array<Uri>>, params: FileChooserParams): Boolean {
            chosen?.onReceiveValue(null)
            chosen = callback
            pick.launch(PickVisualMediaRequest(PickVisualMedia.ImageOnly))
            return true
        }
    }

    /** Tells the page how much space the clock, the camera hole and the bottom bar take up. */
    private fun leaveRoom() = ViewCompat.setOnApplyWindowInsetsListener(web) { view, insets ->
        val bars = insets.getInsets(WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout())
        val keyboard = insets.getInsets(WindowInsetsCompat.Type.ime()).bottom
        val dot = resources.displayMetrics.density
        val bottom = if (keyboard > 0) 0f else bars.bottom / dot
        view.setPadding(bars.left, 0, bars.right, keyboard)
        room = "[${bars.top / dot},$bottom]"
        tellRoom()
        WindowInsetsCompat.CONSUMED
    }

    private fun tellRoom() = web.evaluateJavascript("window.phoneRoom?.(...$room)", null)

    private companion object {
        const val HOST = "appassets.androidplatform.net" // set aside by Google for pages that live inside an app
        const val HOME = "https://$HOST/index.html"
        const val RULES = "default-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; connect-src 'none'; form-action 'none'"
    }
}
