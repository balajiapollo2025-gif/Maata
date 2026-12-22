package com.maataapp.app

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.app.AlertDialog
import android.app.DownloadManager
import android.app.NotificationManager
import android.content.ActivityNotFoundException
import android.content.Intent
import android.content.pm.PackageManager
import android.content.pm.PackageInstaller
import android.app.PendingIntent
import android.media.AudioAttributes
import android.media.AudioDeviceInfo
import android.media.Ringtone
import android.media.RingtoneManager
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import android.media.AudioManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Environment
import android.provider.Settings
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import android.speech.RecognitionListener
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer
import java.util.Locale
import android.webkit.*
import android.widget.Toast
import com.google.firebase.messaging.FirebaseMessaging

/** Maata app: the Maata web app in a full-screen WebView, with native calls, notifications and permissions. */
class MainActivity : Activity() {
    companion object {
        const val EXTRA_URL = "maata_url"
        @Volatile var foreground = false
        // 📞 v308: Maata really in front of the person (resumed + has focus), and the call the Maata page is showing right now
        @Volatile var resumed = false
        @Volatile var focused = false
        @Volatile var shownCallId: String? = null
        fun onScreen() = resumed && focused
        const val EXTRA_STOP_RING = "maata_stop_ring"
        const val EXTRA_HANGUP = "maata_hangup"
        private const val REQ_FILE = 11
        private const val REQ_PERMS = 12
        private const val REQ_SCREEN = 13
        private const val REQ_SMS = 14
        private const val REQ_CAM = 15
        private const val REQ_CAMSHOT = 16
        const val ACTION_INSTALL_STATUS = "com.maataapp.app.INSTALL_STATUS"
        private val OUR_HOSTS = setOf("maataapp.com", "www.maataapp.com", "maata-siut.onrender.com")
    }
    private lateinit var web: WebView
    private lateinit var rootBox: android.widget.FrameLayout // v386: holds the WebView between the phone's top bar and the keyboard / bottom bar
    private fun bioReply(id: String, ok: Boolean, msg: String) = runOnUiThread {
        web.evaluateJavascript("window.maataBioResult && maataBioResult(" + org.json.JSONObject.quote(id) + "," + ok + "," + org.json.JSONObject.quote(msg) + ")", null)
    }
    private var fileCallback: ValueCallback<Array<Uri>>? = null
    private var pendingWebPermission: PermissionRequest? = null
    private var pendingGeo: Pair<String, GeolocationPermissions.Callback>? = null
    private var pageReady = false
    // 📲 automatic updates: download the new Maata in the background, install it with one tap
    // (Android 12+ installs it by itself, without asking, once Maata installed the previous update itself)
    @Volatile private var updFile: java.io.File? = null
    @Volatile private var updDownloading = false
    private fun jsUpd(kind: String, a: String) = runOnUiThread {
        if (::web.isInitialized) web.evaluateJavascript("window.maataUpd && maataUpd(" + org.json.JSONObject.quote(kind) + "," + org.json.JSONObject.quote(a) + ")", null)
    }
    private fun versionCodeOf(i: android.content.pm.PackageInfo): Long = if (Build.VERSION.SDK_INT >= 28) i.longVersionCode else @Suppress("DEPRECATION") i.versionCode.toLong()
    private fun downloadUpdate(url: String) {
        if (updDownloading) return; updDownloading = true
        Thread {
            try {
                val f = java.io.File(cacheDir, "maata-auto-update.apk"); if (f.exists()) f.delete()
                val c = java.net.URL(url).openConnection() as java.net.HttpURLConnection
                c.instanceFollowRedirects = true; c.connectTimeout = 20000; c.readTimeout = 30000
                if (c.responseCode !in 200..299) throw IllegalStateException("http " + c.responseCode)
                val total = c.contentLengthLong; var got = 0L; var last = -1
                c.inputStream.use { inp -> f.outputStream().use { out ->
                    val buf = ByteArray(64 * 1024)
                    while (true) { val n = inp.read(buf); if (n < 0) break; out.write(buf, 0, n); got += n
                        if (total > 0) { val pct = (got * 100 / total).toInt(); if (pct / 5 != last) { last = pct / 5; jsUpd("progress", pct.toString()) } } }
                } }
                val info = packageManager.getPackageArchiveInfo(f.path, 0) ?: throw IllegalStateException("bad file")
                if (info.packageName != packageName || versionCodeOf(info) <= versionCodeOf(packageManager.getPackageInfo(packageName, 0))) { f.delete(); throw IllegalStateException("not newer") }
                updFile = f; jsUpd("ready", info.versionName ?: "")
            } catch (e: Exception) { jsUpd("error", e.message ?: "download failed") } finally { updDownloading = false }
        }.start()
    }
    /** true when Android lets Maata update itself without asking (Android 12+ and Maata installed itself last time) */
    /** Google Play: open Maata's page in the Play Store app (or the Play website) */
    private fun openPlayListing() {
        try { startActivity(Intent(Intent.ACTION_VIEW, Uri.parse("market://details?id=$packageName")).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) }
        catch (_: Exception) { try { startActivity(Intent(Intent.ACTION_VIEW, Uri.parse("https://play.google.com/store/apps/details?id=$packageName"))) } catch (_: Exception) { } }
    }
    private fun canSilentUpdate(): Boolean = try { Build.VERSION.SDK_INT >= 31 && packageManager.getInstallSourceInfo(packageName).installingPackageName == packageName } catch (_: Exception) { false }
    private fun installDownloaded(): String {
        val f = updFile ?: return "NONE"
        if (Build.VERSION.SDK_INT >= 26 && !packageManager.canRequestPackageInstalls()) {
            runOnUiThread { try { startActivity(Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:$packageName"))) } catch (_: Exception) { } }
            return "PERMISSION"
        }
        val pi = packageManager.packageInstaller
        val params = PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL)
        params.setAppPackageName(packageName)
        if (Build.VERSION.SDK_INT >= 31) params.setRequireUserAction(PackageInstaller.SessionParams.USER_ACTION_NOT_REQUIRED)
        val id = pi.createSession(params)
        pi.openSession(id).use { s ->
            f.inputStream().use { inp -> s.openWrite("maata.apk", 0, f.length()).use { out -> inp.copyTo(out); s.fsync(out) } }
            val back = Intent(ACTION_INSTALL_STATUS).setPackage(packageName)
            val p = PendingIntent.getBroadcast(this, 77, back, PendingIntent.FLAG_UPDATE_CURRENT or (if (Build.VERSION.SDK_INT >= 31) PendingIntent.FLAG_MUTABLE else 0))
            s.commit(p.intentSender)
        }
        return "OK"
    }
    private val installStatus = object : android.content.BroadcastReceiver() {
        override fun onReceive(c: android.content.Context, i: Intent) {
            when (i.getIntExtra(PackageInstaller.EXTRA_STATUS, -99)) {
                PackageInstaller.STATUS_PENDING_USER_ACTION -> {
                    val ask: Intent? = if (Build.VERSION.SDK_INT >= 33) i.getParcelableExtra(Intent.EXTRA_INTENT, Intent::class.java) else @Suppress("DEPRECATION") i.getParcelableExtra(Intent.EXTRA_INTENT)
                    ask?.let { try { startActivity(it.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) } catch (_: Exception) { } }
                    jsUpd("confirm", "")
                }
                PackageInstaller.STATUS_SUCCESS -> jsUpd("done", "")
                else -> jsUpd("error", i.getStringExtra(PackageInstaller.EXTRA_STATUS_MESSAGE) ?: "install failed")
            }
        }
    }
    // 🔊 navigation voice: the phone's own text-to-speech (WebView has no speech of its own)
    private var tts: TextToSpeech? = null
    @Volatile private var ttsState = 0 // 0 starting, 1 ready, -1 failed
    private var ttsPending: Triple<String, String, String>? = null
    // speech progress → the page (so Chilaka's beak moves with each spoken word)
    private fun ttsEvent(id: String, kind: String, a: Int, b: Int) = runOnUiThread {
        if (::web.isInitialized) web.evaluateJavascript("window.maataTts && maataTts(" + org.json.JSONObject.quote(id) + "," + org.json.JSONObject.quote(kind) + "," + a + "," + b + ")", null)
    }
    private fun startTts() {
        if (tts != null) return
        tts = TextToSpeech(applicationContext) { st ->
            ttsState = if (st == TextToSpeech.SUCCESS) 1 else -1
            if (ttsState == 1) {
                tts?.setAudioAttributes(AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ASSISTANCE_NAVIGATION_GUIDANCE).setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build())
                tts?.setOnUtteranceProgressListener(object : UtteranceProgressListener() {
                    override fun onStart(id: String) { ttsEvent(id, "start", 0, 0) }
                    override fun onDone(id: String) { ttsEvent(id, "done", 0, 0) }
                    @Deprecated("Deprecated in Java") override fun onError(id: String) { ttsEvent(id, "done", 0, 0) }
                    override fun onError(id: String, code: Int) { ttsEvent(id, "done", 0, 0) }
                    override fun onStop(id: String, interrupted: Boolean) { ttsEvent(id, "done", 0, 0) }
                    override fun onRangeStart(id: String, start: Int, end: Int, frame: Int) { ttsEvent(id, "word", start, end) }
                })
                ttsPending?.let { speakNow(it.first, it.second, it.third) }
            }
            ttsPending = null
        }
    }
    // 🎤 speech to text for the voice password and voice search (WebView has no speech recognition of its own)
    private var recognizer: SpeechRecognizer? = null
    private var pendingListen: Pair<String, String>? = null
    private fun listenReply(id: String, ok: Boolean, data: String) = runOnUiThread {
        web.evaluateJavascript("window.maataListenResult && maataListenResult(" + org.json.JSONObject.quote(id) + "," + ok + "," + org.json.JSONObject.quote(data) + ")", null)
    }
    private fun startListening(id: String, lang: String) {
        if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) { pendingListen = id to lang; requestPermissions(arrayOf(Manifest.permission.RECORD_AUDIO), REQ_PERMS); return }
        if (!SpeechRecognizer.isRecognitionAvailable(this)) { listenReply(id, false, "unsupported"); return }
        try { recognizer?.destroy() } catch (_: Exception) { }
        val r = SpeechRecognizer.createSpeechRecognizer(this); recognizer = r
        val done = { try { r.destroy() } catch (_: Exception) { }; if (recognizer === r) recognizer = null }
        r.setRecognitionListener(object : RecognitionListener {
            override fun onReadyForSpeech(p: Bundle?) { runOnUiThread { web.evaluateJavascript("window.maataListenReady && maataListenReady(" + org.json.JSONObject.quote(id) + ")", null) } }
            override fun onResults(b: Bundle?) { val list = b?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION) ?: arrayListOf<String>(); listenReply(id, list.isNotEmpty(), if (list.isEmpty()) "nohear" else org.json.JSONArray(list).toString()); done() }
            override fun onError(e: Int) {
                listenReply(id, false, when (e) { SpeechRecognizer.ERROR_NO_MATCH, SpeechRecognizer.ERROR_SPEECH_TIMEOUT -> "nohear"; SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS -> "perm"; SpeechRecognizer.ERROR_NETWORK, SpeechRecognizer.ERROR_NETWORK_TIMEOUT -> "network"; SpeechRecognizer.ERROR_RECOGNIZER_BUSY -> "busy"; else -> "error$e" }); done()
            }
            override fun onBeginningOfSpeech() {}
            override fun onRmsChanged(v: Float) {}
            override fun onBufferReceived(b: ByteArray?) {}
            override fun onEndOfSpeech() {}
            override fun onPartialResults(b: Bundle?) {}
            override fun onEvent(t: Int, b: Bundle?) {}
        })
        r.startListening(Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH)
            .putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
            .putExtra(RecognizerIntent.EXTRA_LANGUAGE, lang).putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, lang)
            .putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 5).putExtra(RecognizerIntent.EXTRA_CALLING_PACKAGE, packageName))
    }
    private fun langOk(lang: String): Boolean {
        val r = tts?.isLanguageAvailable(Locale.forLanguageTag(lang)) ?: return false
        return r >= TextToSpeech.LANG_AVAILABLE
    }
    private fun speakNow(text: String, lang: String, id: String = "maata" + System.nanoTime()): String {
        val t = tts ?: return "error"
        if (!langOk(lang)) return "nolang"
        t.language = Locale.forLanguageTag(lang)
        t.setSpeechRate(0.95f)
        return if (t.speak(text, TextToSpeech.QUEUE_ADD, null, id) == TextToSpeech.SUCCESS) "ok" else "error"
    }

    /** v386: colour behind the phone's top and bottom bars, and dark or light icons on them (from the page's theme). */
    @Suppress("DEPRECATION")
    private fun setBars(color: Int, dark: Boolean) {
        try {
            rootBox.setBackgroundColor(color)
            if (Build.VERSION.SDK_INT < 35) { window.statusBarColor = color; window.navigationBarColor = color } // older Android still paints the bars itself
            val c = androidx.core.view.WindowCompat.getInsetsController(window, window.decorView)
            c.isAppearanceLightStatusBars = !dark
            c.isAppearanceLightNavigationBars = !dark
        } catch (_: Exception) { }
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val upf = android.content.IntentFilter(ACTION_INSTALL_STATUS)
        if (Build.VERSION.SDK_INT >= 33) registerReceiver(installStatus, upf, android.content.Context.RECEIVER_NOT_EXPORTED) else registerReceiver(installStatus, upf)
        Notifier.createChannels(this)
        startTts()
        FirebaseMessaging.getInstance().token.addOnSuccessListener { Notifier.saveToken(this, it) }

        // v418: 📋 the keyboard's clipboard / GIF / sticker images can be pasted into Maata (Gboard said "Maata does not support image pasting here")
        web = object : WebView(this) {
            override fun onCreateInputConnection(outAttrs: android.view.inputmethod.EditorInfo): android.view.inputmethod.InputConnection? {
                val ic = super.onCreateInputConnection(outAttrs) ?: return null
                androidx.core.view.inputmethod.EditorInfoCompat.setContentMimeTypes(outAttrs, arrayOf("image/*", "image/png", "image/gif", "image/jpeg", "image/webp", "video/*"))
                return androidx.core.view.inputmethod.InputConnectionCompat.createWrapper(ic, outAttrs) { info, flags, _ -> takeKeyboardContent(info, flags) }
            }
        }
        // v386 — like WhatsApp: Maata sits between the phone's top bar (time, signal, battery) and the keyboard / bottom bar.
        // Newer Android draws apps under those bars and no longer shrinks the app for the keyboard by itself, so the chat
        // header slid away when typing and the white top-bar icons were lost on a white page. Here the space is made for them.
        rootBox = android.widget.FrameLayout(this)
        rootBox.setBackgroundColor(0xFFFFFFFF.toInt())
        rootBox.addView(web, android.widget.FrameLayout.LayoutParams(android.widget.FrameLayout.LayoutParams.MATCH_PARENT, android.widget.FrameLayout.LayoutParams.MATCH_PARENT))
        setContentView(rootBox)
        androidx.core.view.WindowCompat.setDecorFitsSystemWindows(window, false)
        androidx.core.view.ViewCompat.setOnApplyWindowInsetsListener(rootBox) { v, insets ->
            val bars = insets.getInsets(androidx.core.view.WindowInsetsCompat.Type.systemBars() or androidx.core.view.WindowInsetsCompat.Type.displayCutout())
            val ime = insets.getInsets(androidx.core.view.WindowInsetsCompat.Type.ime())
            v.setPadding(bars.left, bars.top, bars.right, maxOf(bars.bottom, ime.bottom))
            androidx.core.view.WindowInsetsCompat.CONSUMED
        }
        setBars(0xFFFFFFFF.toInt(), false)
        with(web.settings) {
            javaScriptEnabled = true
            domStorageEnabled = true
            databaseEnabled = true
            mediaPlaybackRequiresUserGesture = false
            allowFileAccess = false
            setGeolocationEnabled(true)
            userAgentString = "$userAgentString MaataAndroid/${BuildConfig.VERSION_NAME}"
            // Follow the phone's font size like WhatsApp does, but within limits, so a very large
            // system font does not blow up the whole app (Maata's own Settings → Text size still works)
            textZoom = (this@MainActivity.resources.configuration.fontScale.coerceIn(0.9f, 1.15f) * 100).toInt()
        }
        CookieManager.getInstance().setAcceptCookie(true)
        web.addJavascriptInterface(Bridge(), "MaataAndroid")
        web.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView, req: WebResourceRequest): Boolean {
                val u = req.url
                if ((u.scheme == "https" || u.scheme == "http") && u.host in OUR_HOSTS) return false
                openOutside(u); return true // WhatsApp invites, phone numbers, maps, websites
            }
            override fun onPageFinished(view: WebView, url: String) {
                pageReady = true
                if (url.startsWith("http")) view.settings.cacheMode = WebSettings.LOAD_DEFAULT
            }
            override fun onReceivedError(view: WebView, req: WebResourceRequest, err: WebResourceError) {
                if (!req.isForMainFrame) return
                // No internet: open the copy of Maata saved on the phone (like WhatsApp), only if there is none show "No internet"
                if (!triedSaved) { triedSaved = true; view.settings.cacheMode = WebSettings.LOAD_CACHE_ELSE_NETWORK; view.loadUrl(req.url.toString()); return }
                view.loadDataWithBaseURL(null, OFFLINE_PAGE, "text/html", "utf-8", null)
                view.postDelayed({ triedSaved = false }, 3000)
            }
        }
        web.webChromeClient = object : WebChromeClient() {
            override fun onPermissionRequest(request: PermissionRequest) = runOnUiThread { handleWebPermission(request) }
            override fun onGeolocationPermissionsShowPrompt(origin: String, callback: GeolocationPermissions.Callback) {
                if (has(Manifest.permission.ACCESS_FINE_LOCATION)) callback.invoke(origin, true, false)
                else { pendingGeo = origin to callback; requestPermissions(arrayOf(Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION), REQ_PERMS) }
            }
            override fun onShowFileChooser(view: WebView, cb: ValueCallback<Array<Uri>>, params: FileChooserParams): Boolean {
                fileCallback?.onReceiveValue(null); fileCallback = cb
                // 📷 v368: "take a photo" (capture) opens the phone's camera app — Android's default chooser only opened the gallery on many phones
                if (params.isCaptureEnabled && params.acceptTypes.any { it.startsWith("image") }) { camPending = params; if (has(Manifest.permission.CAMERA)) openCameraApp() else requestPermissions(arrayOf(Manifest.permission.CAMERA), REQ_CAM); return true }
                return try { startActivityForResult(params.createIntent().apply { if (params.mode == FileChooserParams.MODE_OPEN_MULTIPLE) putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true) }, REQ_FILE); true }
                catch (e: ActivityNotFoundException) { fileCallback = null; false }
            }
        }
        web.setDownloadListener { url, _, disposition, mime, _ ->
            try {
                val name = URLUtil.guessFileName(url, disposition, mime)
                val r = DownloadManager.Request(Uri.parse(url)).setMimeType(mime).setTitle(name)
                    .setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED)
                    .setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, name)
                getSystemService(DownloadManager::class.java).enqueue(r)
                Toast.makeText(this, "Downloading $name", Toast.LENGTH_SHORT).show()
            } catch (e: Exception) { openOutside(Uri.parse(url)) }
        }

        if ((intent.getStringExtra(EXTRA_URL) ?: "").contains("#answer=")) overLockScreen(true) // 📞 answered from the lock screen: show the call without unlocking the phone
        takeShare(intent) // 📤 v409 opened from another app's Share menu
        web.loadUrl(BuildConfig.APP_URL + (intent.getStringExtra(EXTRA_URL) ?: intent.data?.let { it.encodedPath + (it.encodedFragment?.let { f -> "#$f" } ?: "") } ?: "/"))
        if (intent.getBooleanExtra(EXTRA_STOP_RING, false)) Notifier.stopRinging(this)
        // Back: go back inside Maata; on the first screen keep Maata running in the background (Android 13+ way)
        if (Build.VERSION.SDK_INT >= 33) onBackInvokedDispatcher.registerOnBackInvokedCallback(android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT) {
            if (web.canGoBack()) web.goBack() else moveTaskToBack(true)
        }
        askFirstPermissions()
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        if (takeShare(intent)) return // the page is told when the files are copied
        if (intent.getBooleanExtra(EXTRA_STOP_RING, false)) Notifier.stopRinging(this)
        if (intent.getBooleanExtra(EXTRA_HANGUP, false)) { // "Hang up" from the ongoing-call notification
            web.evaluateJavascript("window.maataHangup && maataHangup()", null); CallService.stop(this); return
        }
        val path = intent.getStringExtra(EXTRA_URL) ?: intent.data?.let { it.encodedPath + (it.encodedFragment?.let { f -> "#$f" } ?: "") } ?: return
        if (path.contains("#answer=")) overLockScreen(true)
        val full = BuildConfig.APP_URL + path
        // the page is already open: tell it what to show (chat, or answer a call) without reloading
        if (pageReady) web.evaluateJavascript("window.handleAppLink ? handleAppLink(${org.json.JSONObject.quote(full)}) : location.assign(${org.json.JSONObject.quote(full)})", null)
        else web.loadUrl(full)
    }

    // ================= 📤 v409 Share INTO Maata (photos, videos, PDFs, any file, text) =================
    @Volatile private var sharePaste = false
    /** v418: an image pasted from the keyboard (clipboard, GIF, sticker) → the open chat's "Send" preview */
    private fun takeKeyboardContent(info: androidx.core.view.inputmethod.InputContentInfoCompat, flags: Int): Boolean {
        try {
            if (Build.VERSION.SDK_INT >= 25 && (flags and androidx.core.view.inputmethod.InputConnectionCompat.INPUT_CONTENT_GRANT_READ_URI_PERMISSION) != 0) info.requestPermission()
        } catch (_: Exception) { return false }
        val u = info.contentUri; val type = if (info.description.mimeTypeCount > 0) info.description.getMimeType(0) else "image/png"
        val i = Intent(Intent.ACTION_SEND).setType(type).putExtra(Intent.EXTRA_STREAM, u)
        sharePaste = true
        val ok = takeShare(i) { try { info.releasePermission() } catch (_: Exception) { } }
        if (!ok) sharePaste = false
        return ok
    }
    private val shareFiles = mutableListOf<java.io.File>()
    private val shareMimes = mutableListOf<String>()
    private var shareText = ""
    @Volatile private var shareBusy = false
    /** Copies what another app shared into Maata's own cache (max 10 files, 100 MB each) so the page can read it.
     *  The copy runs in the background (big videos must not freeze the app); the page is told when it is ready. */
    @Suppress("DEPRECATION")
    private fun takeShare(i: Intent?, after: (() -> Unit)? = null): Boolean {
        if (i == null || (i.action != Intent.ACTION_SEND && i.action != Intent.ACTION_SEND_MULTIPLE)) return false
        if (after == null) sharePaste = false // a real Share from another app (not a keyboard paste)
        val uris = mutableListOf<Uri>()
        try {
            if (i.action == Intent.ACTION_SEND) (i.getParcelableExtra<android.os.Parcelable>(Intent.EXTRA_STREAM) as? Uri)?.let { uris.add(it) }
            else i.getParcelableArrayListExtra<android.os.Parcelable>(Intent.EXTRA_STREAM)?.forEach { p -> (p as? Uri)?.let { uris.add(it) } }
        } catch (_: Exception) { }
        val text = (i.getCharSequenceExtra(Intent.EXTRA_TEXT) ?: "").toString().take(60000)
        if (uris.isEmpty() && text.isEmpty()) return false
        val type = i.type
        shareBusy = true; shareFiles.clear(); shareMimes.clear(); shareText = text
        Thread {
            val files = mutableListOf<java.io.File>(); val mimes = mutableListOf<String>()
            try {
                val dir = java.io.File(cacheDir, "sharein"); dir.deleteRecursively(); dir.mkdirs()
                for ((n, u) in uris.take(10).withIndex()) {
                    try {
                        var name = "file$n"; var size = -1L
                        contentResolver.query(u, null, null, null, null)?.use { c ->
                            if (c.moveToFirst()) {
                                val ni = c.getColumnIndex(android.provider.OpenableColumns.DISPLAY_NAME); if (ni >= 0) c.getString(ni)?.let { name = it }
                                val si = c.getColumnIndex(android.provider.OpenableColumns.SIZE); if (si >= 0 && !c.isNull(si)) size = c.getLong(si)
                            }
                        }
                        if (size > 100L * 1024 * 1024) continue
                        val mime = contentResolver.getType(u) ?: type ?: "application/octet-stream"
                        val f = java.io.File(dir, "$n-" + name.replace(Regex("[\\\\/:*?\"<>|]"), "_").take(120))
                        val ok = contentResolver.openInputStream(u)?.use { inp -> f.outputStream().use { out -> inp.copyTo(out) }; true } ?: false
                        if (!ok || f.length() > 100L * 1024 * 1024) { f.delete(); continue }
                        files.add(f); mimes.add(mime)
                    } catch (_: Exception) { }
                }
            } catch (_: Exception) { }
            try { after?.invoke() } catch (_: Exception) { }
            runOnUiThread {
                shareFiles.clear(); shareFiles.addAll(files); shareMimes.clear(); shareMimes.addAll(mimes); shareBusy = false
                if (uris.isNotEmpty() && files.isEmpty() && shareText.isEmpty()) Toast.makeText(this, "Could not open this file (max 100 MB).", Toast.LENGTH_LONG).show()
                else if (pageReady) web.evaluateJavascript("window.maataSharedIn && maataSharedIn()", null)
            }
        }.start()
        return true
    }

    /** v264: like WhatsApp — an answered call shows over the phone's lock screen (no phone PIN needed). Turned off when the call ends. */
    private var overLock = false
    @Suppress("DEPRECATION")
    fun overLockScreen(on: Boolean) = runOnUiThread {
        if (on == overLock) return@runOnUiThread
        overLock = on
        try {
            if (Build.VERSION.SDK_INT >= 27) { setShowWhenLocked(on); setTurnScreenOn(on) }
            else {
                val f = android.view.WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED or android.view.WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON
                if (on) window.addFlags(f) else window.clearFlags(f)
            }
        } catch (_: Exception) { }
    }

    private fun askFirstPermissions() {
        if (Build.VERSION.SDK_INT >= 33 && !has(Manifest.permission.POST_NOTIFICATIONS))
            requestPermissions(arrayOf(Manifest.permission.POST_NOTIFICATIONS), REQ_PERMS)
        // Android 14+: calls can only show full screen if this is allowed
        if (Build.VERSION.SDK_INT >= 34) {
            val nm = getSystemService(NotificationManager::class.java)
            val asked = getSharedPreferences("maata", MODE_PRIVATE).getBoolean("askedFsi", false)
            if (!nm.canUseFullScreenIntent() && !asked) {
                getSharedPreferences("maata", MODE_PRIVATE).edit().putBoolean("askedFsi", true).apply()
                AlertDialog.Builder(this).setTitle("Show calls on full screen")
                    .setMessage("Allow Maata to show incoming calls on your full screen, like a normal phone call, even when your phone is locked.")
                    .setPositiveButton("Allow") { _, _ -> try { startActivity(Intent(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT, Uri.parse("package:$packageName"))) } catch (_: Exception) {} }
                    .setNegativeButton("Later", null).show()
            }
        }
    }

    private fun has(p: String) = checkSelfPermission(p) == PackageManager.PERMISSION_GRANTED

    private fun handleWebPermission(request: PermissionRequest) {
        val need = mutableListOf<String>()
        if (request.resources.contains(PermissionRequest.RESOURCE_VIDEO_CAPTURE) && !has(Manifest.permission.CAMERA)) need += Manifest.permission.CAMERA
        if (request.resources.contains(PermissionRequest.RESOURCE_AUDIO_CAPTURE) && !has(Manifest.permission.RECORD_AUDIO)) need += Manifest.permission.RECORD_AUDIO
        if (need.isEmpty()) request.grant(request.resources)
        else { pendingWebPermission = request; requestPermissions(need.toTypedArray(), REQ_PERMS) }
    }

    override fun onRequestPermissionsResult(code: Int, perms: Array<out String>, results: IntArray) {
        super.onRequestPermissionsResult(code, perms, results)
        if (code == REQ_CAM) { // 📷 v368: camera allowed → open it; refused → Android's normal chooser (gallery)
            if (has(Manifest.permission.CAMERA)) openCameraApp()
            else { val p = camPending; camPending = null; try { if (p != null) startActivityForResult(p.createIntent(), REQ_FILE) } catch (_: Exception) { fileCallback?.onReceiveValue(null); fileCallback = null } }
            return
        }
        pendingWebPermission?.let { r ->
            val ok = r.resources.filter {
                (it == PermissionRequest.RESOURCE_VIDEO_CAPTURE && has(Manifest.permission.CAMERA)) || (it == PermissionRequest.RESOURCE_AUDIO_CAPTURE && has(Manifest.permission.RECORD_AUDIO))
            }
            if (ok.isNotEmpty()) r.grant(ok.toTypedArray()) else r.deny()
            pendingWebPermission = null
        }
        pendingListen?.let { (id, lang) -> pendingListen = null; if (has(Manifest.permission.RECORD_AUDIO)) startListening(id, lang) else listenReply(id, false, "perm") }
        pendingGeo?.let { (origin, cb) -> cb.invoke(origin, has(Manifest.permission.ACCESS_FINE_LOCATION) || has(Manifest.permission.ACCESS_COARSE_LOCATION), false); pendingGeo = null }
        if (pendingTrack) { pendingTrack = false; web.evaluateJavascript("window.maataTrackPerm && maataTrackPerm(" + org.json.JSONObject.quote(TeamTrackService.status(this)) + ")", null) }
        if (pendingBt) { pendingBt = false; val st = BtPrinter.status(this); web.evaluateJavascript("window.maataBtPerm && maataBtPerm(" + org.json.JSONObject.quote(st) + ")", null) }
    }
    private var pendingBt = false
    private var pendingTrack = false
    private var btOut = java.io.ByteArrayOutputStream()

    // 📩 v346 OTP auto-fill: Google's SMS User Consent API. No SMS permission — when the Maata OTP SMS arrives, Android asks
    // "Allow Maata to read this message?"; one tap on Allow puts the code into the box on the page.
    private var otpReceiver: android.content.BroadcastReceiver? = null
    private fun otpStop() { otpReceiver?.let { try { unregisterReceiver(it) } catch (_: Exception) { } }; otpReceiver = null }
    @Suppress("DEPRECATION")
    private fun otpStart() {
        otpStop()
        val r = object : android.content.BroadcastReceiver() {
            override fun onReceive(c: android.content.Context?, i: Intent?) {
                if (i?.action != com.google.android.gms.auth.api.phone.SmsRetriever.SMS_RETRIEVED_ACTION) return
                val ex = i.extras ?: return
                val st = ex.get(com.google.android.gms.auth.api.phone.SmsRetriever.EXTRA_STATUS) as? com.google.android.gms.common.api.Status
                if (st?.statusCode == com.google.android.gms.common.api.CommonStatusCodes.SUCCESS) {
                    val ci = ex.getParcelable<Intent>(com.google.android.gms.auth.api.phone.SmsRetriever.EXTRA_CONSENT_INTENT)
                    // safety: only open Google's own consent screen, never an intent that grants file access
                    val who = ci?.resolveActivity(packageManager)
                    if (ci != null && who?.packageName == "com.google.android.gms" &&
                        (ci.flags and (Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_GRANT_WRITE_URI_PERMISSION)) == 0) {
                        try { startActivityForResult(ci, REQ_SMS) } catch (_: Exception) { }
                    }
                }
                otpStop()
            }
        }
        val f = android.content.IntentFilter(com.google.android.gms.auth.api.phone.SmsRetriever.SMS_RETRIEVED_ACTION)
        if (Build.VERSION.SDK_INT >= 33) registerReceiver(r, f, com.google.android.gms.auth.api.phone.SmsRetriever.SEND_PERMISSION, null, android.content.Context.RECEIVER_EXPORTED)
        else registerReceiver(r, f, com.google.android.gms.auth.api.phone.SmsRetriever.SEND_PERMISSION, null)
        otpReceiver = r
        com.google.android.gms.auth.api.phone.SmsRetriever.getClient(this).startSmsUserConsent(null)
    }

    // 📷 v368 phone camera for <input capture>: the photo goes to cache/share/ (FileProvider) and back to the page
    private var camPending: WebChromeClient.FileChooserParams? = null
    private var camUri: Uri? = null
    private fun openCameraApp() {
        val params = camPending
        try {
            val dir = java.io.File(cacheDir, "share").apply { mkdirs() }
            val f = java.io.File(dir, "cam_" + System.currentTimeMillis() + ".jpg")
            val uri = androidx.core.content.FileProvider.getUriForFile(this, "$packageName.files", f); camUri = uri
            val i = Intent(android.provider.MediaStore.ACTION_IMAGE_CAPTURE).putExtra(android.provider.MediaStore.EXTRA_OUTPUT, uri)
                .addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION or Intent.FLAG_GRANT_READ_URI_PERMISSION)
            startActivityForResult(i, REQ_CAMSHOT)
        } catch (e: Exception) { // no camera app: fall back to Android's normal chooser
            camUri = null
            try { if (params != null) startActivityForResult(params.createIntent(), REQ_FILE) else { fileCallback?.onReceiveValue(null); fileCallback = null } } catch (_: Exception) { fileCallback?.onReceiveValue(null); fileCallback = null }
        }
        camPending = null
    }

    @Deprecated("Deprecated in Java")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        if (requestCode == REQ_CAMSHOT) {
            val u = camUri; camUri = null
            fileCallback?.onReceiveValue(if (resultCode == RESULT_OK && u != null) arrayOf(u) else null); fileCallback = null
            return
        }
        if (requestCode == REQ_SMS) {
            val msg = if (resultCode == RESULT_OK) data?.getStringExtra(com.google.android.gms.auth.api.phone.SmsRetriever.EXTRA_SMS_MESSAGE) else null
            val code = msg?.let { Regex("(?<!\\d)\\d{4,8}(?!\\d)").find(it)?.value } ?: ""
            if (::web.isInitialized) web.evaluateJavascript("window.maataOtp && maataOtp(" + org.json.JSONObject.quote(code) + ")", null)
            return
        }
        if (requestCode == REQ_SCREEN) { // 🖥️ v326 screen sharing: Android said yes / no
            if (resultCode != RESULT_OK || data == null) { screenState("denied"); return }
            CallService.projection(this, true) // the call notification must carry the "screen" type before capture starts (Android 14+)
            android.os.Handler(mainLooper).postDelayed({
                val ok = ScreenShare.begin(this, resultCode, data,
                    { url -> if (::web.isInitialized) web.evaluateJavascript("window.maataScreenFrame&&maataScreenFrame(" + org.json.JSONObject.quote(url) + ")") { ScreenShare.frameDone() } else ScreenShare.frameDone() },
                    { screenState("stopped"); CallService.projection(this, false) })
                if (ok) screenState("on") else { CallService.projection(this, false); screenState("failed") }
            }, 450)
            return
        }
        if (requestCode == REQ_FILE) {
            val uris: Array<Uri>? = if (resultCode != RESULT_OK || data == null) null
                else data.clipData?.let { c -> Array(c.itemCount) { c.getItemAt(it).uri } } ?: data.data?.let { arrayOf(it) }
            fileCallback?.onReceiveValue(uris); fileCallback = null
        }
    }

    private fun screenState(st: String) { if (::web.isInitialized) web.evaluateJavascript("window.maataScreenState&&maataScreenState(" + org.json.JSONObject.quote(st) + ")", null) }

    private fun openOutside(u: Uri) {
        try { startActivity(Intent(Intent.ACTION_VIEW, u).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) }
        catch (e: Exception) { Toast.makeText(this, "No app can open this link", Toast.LENGTH_SHORT).show() }
    }

    // ---------- incoming call while Maata is open: ring with the phone's own ringtone ----------
    @Volatile private var ringer: Ringtone? = null
    private fun vibrator(): Vibrator? = try {
        if (Build.VERSION.SDK_INT >= 31) getSystemService(VibratorManager::class.java)?.defaultVibrator
        else getSystemService(Vibrator::class.java)
    } catch (_: Exception) { null }
    fun startPhoneRing(vibrate: Boolean): Boolean = try {
        stopPhoneRing()
        val uri = RingtoneManager.getActualDefaultRingtoneUri(this, RingtoneManager.TYPE_RINGTONE)
            ?: RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE)
        ringer = RingtoneManager.getRingtone(this, uri)?.apply {
            // "ringtone" sound: follows the phone's silent / vibrate mode and ringtone volume, exactly like a normal call
            audioAttributes = AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_NOTIFICATION_RINGTONE)
                .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build()
            if (Build.VERSION.SDK_INT >= 28) isLooping = true
            play()
        }
        val am = getSystemService(AudioManager::class.java)
        if (vibrate && am.ringerMode != AudioManager.RINGER_MODE_SILENT)
            vibrator()?.vibrate(VibrationEffect.createWaveform(longArrayOf(0, 900, 700), 0)) // repeat until answered
        ringer != null
    } catch (e: Exception) { false }
    fun stopPhoneRing() {
        try { ringer?.stop() } catch (_: Exception) { }
        ringer = null
        try { vibrator()?.cancel() } catch (_: Exception) { }
    }

    // ---------- call sound: loudspeaker or earpiece ----------
    @Volatile private var wantSpeaker: Boolean? = null   // what the person chose for this call (null = no call)
    private var routeGuard: Any? = null
    private var reapplies = 0
    private fun applyRoute(on: Boolean): Boolean = try {
        val am = getSystemService(AudioManager::class.java)
        if (am.mode != AudioManager.MODE_IN_COMMUNICATION) am.mode = AudioManager.MODE_IN_COMMUNICATION
        var ok = false
        if (Build.VERSION.SDK_INT >= 31) {
            val devs = am.availableCommunicationDevices
            val pick = if (on) devs.firstOrNull { it.type == AudioDeviceInfo.TYPE_BUILTIN_SPEAKER }
            else listOf(AudioDeviceInfo.TYPE_BLUETOOTH_SCO, AudioDeviceInfo.TYPE_BLE_HEADSET, AudioDeviceInfo.TYPE_WIRED_HEADSET,
                AudioDeviceInfo.TYPE_WIRED_HEADPHONES, AudioDeviceInfo.TYPE_USB_HEADSET, AudioDeviceInfo.TYPE_BUILTIN_EARPIECE)
                .firstNotNullOfOrNull { t -> devs.firstOrNull { it.type == t } }
            if (pick != null) ok = am.setCommunicationDevice(pick)
            am.isSpeakerphoneOn = on // also the older switch — some phones (Vivo, Oppo, Realme…) only listen to this one
            ok = true
        } else {
            am.isSpeakerphoneOn = on // older Android
            ok = true
        }
        val stream = AudioManager.STREAM_VOICE_CALL
        val max = am.getStreamMaxVolume(stream)
        try { if (am.getStreamVolume(stream) < max * 0.6) am.setStreamVolume(stream, (max * 0.8).toInt().coerceAtLeast(1), 0) } catch (_: Exception) { }
        runOnUiThread { volumeControlStream = stream }
        ok
    } catch (e: Exception) { false }

    /** The web engine inside the app switches to the loudspeaker by itself when call audio starts.
     *  While a call is on, watch for that and put back what the person chose. */
    private fun guardRoute() {
        if (Build.VERSION.SDK_INT < 31 || routeGuard != null) return
        val am = getSystemService(AudioManager::class.java)
        val l = AudioManager.OnCommunicationDeviceChangedListener { dev ->
            val want = wantSpeaker ?: return@OnCommunicationDeviceChangedListener
            val isSpeaker = dev?.type == AudioDeviceInfo.TYPE_BUILTIN_SPEAKER
            if (isSpeaker != want && reapplies < 30) { reapplies++; web.postDelayed({ wantSpeaker?.let { applyRoute(it) } }, 250) }
        }
        try { am.addOnCommunicationDeviceChangedListener(mainExecutor, l); routeGuard = l } catch (_: Exception) { }
    }
    private fun stopRouteGuard() {
        wantSpeaker = null; reapplies = 0
        if (Build.VERSION.SDK_INT >= 31) (routeGuard as? AudioManager.OnCommunicationDeviceChangedListener)?.let {
            try { getSystemService(AudioManager::class.java).removeOnCommunicationDeviceChangedListener(it) } catch (_: Exception) { }
        }
        routeGuard = null
    }

    // leaving Maata with an update downloaded: install it quietly (Android 12+), like Play Store apps
    override fun onStart() { super.onStart(); foreground = true }
    override fun onResume() { super.onResume(); resumed = true; if (::web.isInitialized) StoreUpdate.check(this, web, false) } // v523 Play: new version? (at most every 3 h)
    override fun onPause() { resumed = false; super.onPause() }
    override fun onWindowFocusChanged(hasFocus: Boolean) { super.onWindowFocusChanged(hasFocus); focused = hasFocus }
    override fun onStop() {
        super.onStop(); foreground = false
        if (updFile != null && !CallService.running && canSilentUpdate()) try { installDownloaded() } catch (_: Exception) { }
    }

    override fun onDestroy() { try { unregisterReceiver(installStatus) } catch (_: Exception) { }; otpStop(); try { tts?.shutdown() } catch (_: Exception) { }; tts = null; try { recognizer?.destroy() } catch (_: Exception) { }; stopPhoneRing(); stopRouteGuard(); CallService.stop(this); super.onDestroy() }

    @Deprecated("Deprecated in Java")
    override fun onBackPressed() {
        if (web.canGoBack()) web.goBack() else moveTaskToBack(true) // keep Maata running in the background
    }

    /** Functions the Maata web app can call: window.MaataAndroid.getFcmToken() and so on. */
    inner class Bridge {
        /** 📤 v409 what another app shared into Maata: {"text":"…","files":[{"name","mime","size"}]} (empty files = nothing). */
        @JavascriptInterface fun sharedInInfo(): String {
            val a = org.json.JSONArray()
            for ((k, f) in shareFiles.withIndex()) a.put(org.json.JSONObject().put("name", f.name.substringAfter('-')).put("mime", shareMimes.getOrElse(k) { "application/octet-stream" }).put("size", f.length()))
            return org.json.JSONObject().put("busy", shareBusy).put("paste", sharePaste).put("text", shareText).put("files", a).toString()
        }
        /** a piece of shared file k as base64 (the page asks piece by piece) */
        @JavascriptInterface fun sharedInChunk(k: Int, offset: Long, len: Int): String = try {
            java.io.RandomAccessFile(shareFiles[k], "r").use { r -> r.seek(offset); val b = ByteArray(minOf(len, 1_048_576).coerceAtMost((r.length() - offset).toInt().coerceAtLeast(0))); r.readFully(b); android.util.Base64.encodeToString(b, android.util.Base64.NO_WRAP) }
        } catch (_: Exception) { "" }
        @JavascriptInterface fun sharedInClear() { shareFiles.forEach { it.delete() }; shareFiles.clear(); shareMimes.clear(); shareText = ""; sharePaste = false }
        /** v386: the page's header colour → the phone's top / bottom bars (dark = light icons). */
        @JavascriptInterface
        fun setBarColors(color: String, dark: Boolean) { runOnUiThread { try { setBars(android.graphics.Color.parseColor(color.trim()), dark) } catch (_: Exception) { } } }

        @JavascriptInterface fun otpListen() { runOnUiThread { try { otpStart() } catch (_: Exception) { } } }
        @JavascriptInterface fun otpStopListen() { runOnUiThread { otpStop() } }
        @JavascriptInterface fun getFcmToken(): String = Notifier.token(this@MainActivity)
        @JavascriptInterface fun deviceModel(): String = "${Build.MANUFACTURER} ${Build.MODEL}"
        @JavascriptInterface fun appVersion(): String = BuildConfig.VERSION_NAME
        /** The web app tells us a call started/ended, so the mic keeps working when the phone locks. */
        @JavascriptInterface fun callStarted(kind: String, name: String) { CallService.start(this@MainActivity, if (kind == "video") "video" else "voice", name.take(40)) }
        @JavascriptInterface fun onScreen(): Boolean = MainActivity.onScreen()
        // the Maata page is showing this incoming call on screen: the phone's own ring is not needed
        @JavascriptInterface fun callShown(callId: String) { shownCallId = callId; if (Notifier.ringingCallId(this@MainActivity) == callId) Notifier.stopRinging(this@MainActivity) }
        @JavascriptInterface fun canShareScreen(): Boolean = true
        @JavascriptInterface fun startScreenShare() { runOnUiThread {
            try { startActivityForResult(getSystemService(android.media.projection.MediaProjectionManager::class.java).createScreenCaptureIntent(), REQ_SCREEN) }
            catch (_: Exception) { screenState("failed") } } }
        @JavascriptInterface fun stopScreenShare() { runOnUiThread { ScreenShare.stop(this@MainActivity) } }
        @JavascriptInterface fun callEnded() { if (ScreenShare.active) runOnUiThread { ScreenShare.stop(this@MainActivity) }; runOnUiThread { stopRouteGuard(); volumeControlStream = AudioManager.USE_DEFAULT_STREAM_TYPE }; CallService.stop(this@MainActivity); overLockScreen(false) }
        /** The person leaves the call screen (to chats) while the phone is still locked: ask for the phone's own unlock first. */
        @JavascriptInterface fun overLock(on: Boolean) { overLockScreen(on) }
        @JavascriptInterface fun phoneLocked(): Boolean = try { getSystemService(android.app.KeyguardManager::class.java).isKeyguardLocked } catch (_: Exception) { false }
        @JavascriptInterface fun unlockPhone() { runOnUiThread { try { val km = getSystemService(android.app.KeyguardManager::class.java); if (Build.VERSION.SDK_INT >= 26 && km.isKeyguardLocked) km.requestDismissKeyguard(this@MainActivity, null) } catch (_: Exception) { } } }
        /** Loudspeaker on/off during a call. Off = phone earpiece (or a connected headset / Bluetooth), like a normal call. */
        /** Phone contacts for "New group" and the Contacts tab: JSON [{name, phones:[...]}], or "PERMISSION" while asking. */
        /** What the phone is really doing with call sound (shown when the speaker button is held). */
        @JavascriptInterface fun audioInfo(): String = try {
            val am = getSystemService(AudioManager::class.java)
            val modes = mapOf(0 to "NORMAL", 1 to "RINGTONE", 2 to "IN_CALL", 3 to "IN_COMMUNICATION")
            val types = mapOf(1 to "EARPIECE", 2 to "SPEAKER", 3 to "WIRED_HEADSET", 4 to "WIRED_HEADPHONES", 7 to "BLUETOOTH_SCO", 8 to "BLUETOOTH_A2DP", 22 to "USB_HEADSET", 26 to "BLE_HEADSET")
            val dev = if (Build.VERSION.SDK_INT >= 31) am.communicationDevice?.type?.let { types[it] ?: it.toString() } ?: "none" else "n/a"
            val outs = am.getDevices(AudioManager.GET_DEVICES_OUTPUTS).map { types[it.type] ?: it.type.toString() }.distinct().joinToString(",")
            org.json.JSONObject().put("android", Build.VERSION.SDK_INT).put("phone", Build.MANUFACTURER + " " + Build.MODEL)
                .put("mode", modes[am.mode] ?: am.mode.toString()).put("speakerphone", am.isSpeakerphoneOn).put("commDevice", dev)
                .put("want", wantSpeaker?.toString() ?: "none").put("callService", CallService.running).put("outputs", outs)
                .put("voiceVol", am.getStreamVolume(AudioManager.STREAM_VOICE_CALL).toString() + "/" + am.getStreamMaxVolume(AudioManager.STREAM_VOICE_CALL))
                .put("app", BuildConfig.VERSION_NAME).toString()
        } catch (e: Exception) { "{\"error\":\"" + (e.message ?: "?") + "\"}" }
        @JavascriptInterface fun getContacts(): String {
            if (checkSelfPermission(Manifest.permission.READ_CONTACTS) != PackageManager.PERMISSION_GRANTED) {
                runOnUiThread { requestPermissions(arrayOf(Manifest.permission.READ_CONTACTS), 77) }
                return "PERMISSION"
            }
            val byName = LinkedHashMap<String, MutableSet<String>>()
            try {
                contentResolver.query(android.provider.ContactsContract.CommonDataKinds.Phone.CONTENT_URI,
                    arrayOf(android.provider.ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME, android.provider.ContactsContract.CommonDataKinds.Phone.NUMBER),
                    null, null, android.provider.ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME + " ASC")?.use { c ->
                    while (c.moveToNext() && byName.size < 5000) {
                        val name = c.getString(0) ?: ""; val num = c.getString(1) ?: continue
                        byName.getOrPut(name.ifBlank { num }) { LinkedHashSet() }.add(num)
                    }
                }
            } catch (e: Exception) { return "[]" }
            val arr = org.json.JSONArray()
            for ((name, nums) in byName) arr.put(org.json.JSONObject().put("name", name).put("phones", org.json.JSONArray(nums.toList())))
            return arr.toString()
        }
        /** Save a file made by the web app (chat backup) and open Android's Share menu → Google Drive.
         *  Sent in pieces so big backups do not run out of memory. */
        private var shareOut: java.io.File? = null
        @JavascriptInterface fun shareFileStart(name: String): Boolean = try {
            val dir = java.io.File(cacheDir, "share").apply { mkdirs() }
            dir.listFiles()?.forEach { if (System.currentTimeMillis() - it.lastModified() > 3_600_000) it.delete() }
            shareOut = java.io.File(dir, name.replace(Regex("[^A-Za-z0-9._-]"), "_")).apply { writeBytes(ByteArray(0)) }
            true
        } catch (e: Exception) { false }
        @JavascriptInterface fun shareFileChunk(b64: String): Boolean = try {
            shareOut?.appendBytes(android.util.Base64.decode(b64, android.util.Base64.DEFAULT)); shareOut != null
        } catch (e: Exception) { false }
        @JavascriptInterface fun shareFileEnd(mime: String, title: String): Boolean = try {
            val f = shareOut ?: throw IllegalStateException("no file")
            val uri = androidx.core.content.FileProvider.getUriForFile(this@MainActivity, "$packageName.files", f)
            val send = Intent(Intent.ACTION_SEND).setType(mime).putExtra(Intent.EXTRA_STREAM, uri)
                .putExtra(Intent.EXTRA_TITLE, f.name).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
            runOnUiThread { startActivity(Intent.createChooser(send, title)) }
            true
        } catch (e: Exception) { false }
        // 📍 Team tracking (on duty)
        @JavascriptInterface fun trackStatus(): String = TeamTrackService.status(this@MainActivity)
        @JavascriptInterface fun trackRunning(): Boolean = TeamTrackService.running
        @JavascriptInterface fun trackStart(json: String): Boolean = try { TeamTrackService.start(this@MainActivity, org.json.JSONObject(json)) } catch (e: Exception) { false }
        @JavascriptInterface fun trackStop() { TeamTrackService.stop(this@MainActivity) }
        @JavascriptInterface fun trackAskPermission() { runOnUiThread {
            if (!has(Manifest.permission.ACCESS_FINE_LOCATION)) { pendingTrack = true; requestPermissions(arrayOf(Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION), REQ_PERMS) }
            else web.evaluateJavascript("window.maataTrackPerm && maataTrackPerm(" + org.json.JSONObject.quote(TeamTrackService.status(this@MainActivity)) + ")", null)
        } }
        /** 🔊 spoken order alert while Maata is open (same voice as when it is closed) */
        @JavascriptInterface fun speakAlert(text: String, lang: String, fallbackEn: String) { Thread { OrderVoice.speakBlocking(this@MainActivity, text, lang, fallbackEn, force = true) }.start() }
        @JavascriptInterface fun voiceAlertsOn(): Boolean = OrderVoice.enabled(this@MainActivity)
        /** order alerts while Maata is closed: {"notif":true,"battery":true,"autostart":false,"maker":"Xiaomi","ringer":true} */
        @JavascriptInterface fun orderAlertStatus(): String = try {
            val st = TeamTrackService.bgStatus(this@MainActivity)
            val rg = try { (getSystemService(android.content.Context.AUDIO_SERVICE) as AudioManager).ringerMode == AudioManager.RINGER_MODE_NORMAL } catch (_: Exception) { true }
            st.put("orders", Notifier.ordersAllowed(this@MainActivity)).put("ringer", rg).toString()
        } catch (e: Exception) { "{}" }
        @JavascriptInterface fun testOrderAlert(say: String, lang: String, sayEn: String) {
            OrderAlertService.start(this@MainActivity, mapOf("title" to "🛒 Test order", "body" to "This is how a new order rings", "tag" to "order-test", "url" to "/", "say" to say, "sayEn" to sayEn, "lang" to lang))
        }
        @JavascriptInterface fun setVoiceAlerts(on: Boolean) { OrderVoice.setEnabled(this@MainActivity, on) }
        @JavascriptInterface fun trackBgStatus(): String = TeamTrackService.bgStatus(this@MainActivity).toString()
        /** "Allow all the time" location (Android 10+: Android shows its own settings page for this). */
        @JavascriptInterface fun trackAskBgLocation() { runOnUiThread {
            try {
                if (Build.VERSION.SDK_INT >= 29 && !has(Manifest.permission.ACCESS_BACKGROUND_LOCATION)) {
                    if (!has(Manifest.permission.ACCESS_FINE_LOCATION)) requestPermissions(arrayOf(Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION), REQ_PERMS)
                    else requestPermissions(arrayOf(Manifest.permission.ACCESS_BACKGROUND_LOCATION), REQ_PERMS)
                }
            } catch (e: Exception) { openAppSettings() }
        } }
        /** Ask Android not to put Maata to sleep (battery optimisation off) so sharing keeps running when Maata is closed. */
        @JavascriptInterface fun trackAskBattery() { runOnUiThread {
            try { startActivity(Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, android.net.Uri.parse("package:" + packageName))) }
            catch (e: Exception) { try { startActivity(Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS)) } catch (_: Exception) { } }
        } }
        @JavascriptInterface fun trackOpenAutostart() { runOnUiThread { TeamTrackService.openAutostart(this@MainActivity) } }
        // 🔗 a link tapped in a chat (e.g. a shop bill): open it in the phone's browser
        @JavascriptInterface fun openBrowser(url: String) { runOnUiThread { val u = Uri.parse(url); if (u.scheme == "https" || u.scheme == "http") openOutside(u) } }
        @JavascriptInterface fun openLocationSettings() { runOnUiThread { try { startActivity(Intent(Settings.ACTION_LOCATION_SOURCE_SETTINGS)) } catch (e: Exception) { } } }
        // 🖨️ Bluetooth receipt printer
        @JavascriptInterface fun btStatus(): String = BtPrinter.status(this@MainActivity)
        @JavascriptInterface fun btPrinters(): String = BtPrinter.paired(this@MainActivity)
        @JavascriptInterface fun btAskPermission() { runOnUiThread {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S && BtPrinter.needsPermission(this@MainActivity)) { pendingBt = true; requestPermissions(arrayOf(Manifest.permission.BLUETOOTH_CONNECT), REQ_PERMS) }
            else web.evaluateJavascript("window.maataBtPerm && maataBtPerm(" + org.json.JSONObject.quote(BtPrinter.status(this@MainActivity)) + ")", null)
        } }
        @JavascriptInterface fun btOpenSettings() { runOnUiThread { try { startActivity(Intent(Settings.ACTION_BLUETOOTH_SETTINGS)) } catch (e: Exception) { } } }
        @JavascriptInterface fun btScanStatus(): String = if (BtPrinter.needsScanPermission(this@MainActivity)) "perm" else BtPrinter.status(this@MainActivity)
        @JavascriptInterface fun btAskScanPermission() { runOnUiThread {
            val need = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) arrayOf(Manifest.permission.BLUETOOTH_SCAN, Manifest.permission.BLUETOOTH_CONNECT) else arrayOf(Manifest.permission.ACCESS_FINE_LOCATION)
            if (BtPrinter.needsScanPermission(this@MainActivity)) { pendingBt = true; requestPermissions(need, REQ_PERMS) }
            else web.evaluateJavascript("window.maataBtPerm && maataBtPerm(" + org.json.JSONObject.quote(BtPrinter.status(this@MainActivity)) + ")", null)
        } }
        @JavascriptInterface fun btScan() { runOnUiThread { BtPrinter.scan(this@MainActivity,
            { j -> runOnUiThread { web.evaluateJavascript("window.maataBtFound && maataBtFound(" + j + ")", null) } },
            { st -> runOnUiThread { web.evaluateJavascript("window.maataBtScanEnd && maataBtScanEnd(" + org.json.JSONObject.quote(st) + ")", null) } }) } }
        /** Which Bluetooth permissions Maata has, and whether the app asks for them at all (for the printer check). */
        @JavascriptInterface fun btPermInfo(): String = try {
            val req = packageManager.getPackageInfo(packageName, PackageManager.GET_PERMISSIONS).requestedPermissions?.toList() ?: emptyList()
            val s31 = Build.VERSION.SDK_INT >= Build.VERSION_CODES.S
            org.json.JSONObject().put("sdk", Build.VERSION.SDK_INT)
                .put("connect", !s31 || has(Manifest.permission.BLUETOOTH_CONNECT)).put("scan", if (s31) has(Manifest.permission.BLUETOOTH_SCAN) else has(Manifest.permission.ACCESS_FINE_LOCATION))
                .put("declared", !s31 || (req.contains(Manifest.permission.BLUETOOTH_SCAN) && req.contains(Manifest.permission.BLUETOOTH_CONNECT))).toString()
        } catch (e: Exception) { "{}" }
        /** Opens Android's page for Maata (Permissions → Nearby devices). */
        /** 🔒 Block screenshots / screen recording while a private screen (e.g. someone's profile photo) is open, like WhatsApp. */
        @JavascriptInterface fun secureScreen(on: Boolean) { runOnUiThread { try { if (on) window.addFlags(android.view.WindowManager.LayoutParams.FLAG_SECURE) else window.clearFlags(android.view.WindowManager.LayoutParams.FLAG_SECURE) } catch (_: Exception) { } } }
        @JavascriptInterface fun openAppSettings() { runOnUiThread { try { startActivity(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + packageName)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) } catch (e: Exception) { } } }
        @JavascriptInterface fun btStopScan() { runOnUiThread { BtPrinter.stopScan(this@MainActivity) } }
        @JavascriptInterface fun btPair(address: String) { runOnUiThread { BtPrinter.pair(this@MainActivity, address) { st -> runOnUiThread { web.evaluateJavascript("window.maataBtPaired && maataBtPaired(" + org.json.JSONObject.quote(address) + "," + org.json.JSONObject.quote(st) + ")", null) } } } }
        // 🔌 USB and 🌐 Wi-Fi / LAN receipt printers
        @JavascriptInterface fun usbPrinters(): String = try { UsbNetPrinter.list(this@MainActivity) } catch (e: Exception) { "[]" }
        @JavascriptInterface fun usbAskPermission(key: String) { runOnUiThread { UsbNetPrinter.askPermission(this@MainActivity, key) { ok -> runOnUiThread { web.evaluateJavascript("window.maataUsbPerm && maataUsbPerm(" + org.json.JSONObject.quote(key) + "," + ok + ")", null) } } } }
        @JavascriptInterface fun usbPrintEnd(key: String, id: String) {
            val bytes = btOut.toByteArray(); btOut = java.io.ByteArrayOutputStream()
            UsbNetPrinter.printUsb(this@MainActivity, key, bytes) { ok, msg -> runOnUiThread { web.evaluateJavascript("window.maataBtDone && maataBtDone(" + org.json.JSONObject.quote(id) + "," + ok + "," + org.json.JSONObject.quote(msg) + ")", null) } }
        }
        @JavascriptInterface fun netPrintEnd(host: String, port: Int, id: String) {
            val bytes = btOut.toByteArray(); btOut = java.io.ByteArrayOutputStream()
            UsbNetPrinter.printNet(host, port, bytes) { ok, msg -> runOnUiThread { web.evaluateJavascript("window.maataBtDone && maataBtDone(" + org.json.JSONObject.quote(id) + "," + ok + "," + org.json.JSONObject.quote(msg) + ")", null) } }
        }
        /** Save the file made by shareFileStart/Chunk into Downloads/Maata (bill PDFs). "ok", "share" (old Android: use the share menu) or "error". */
        private var savedUri: Uri? = null
        private var savedMime = "application/pdf"
        @JavascriptInterface fun saveFileEnd(mime: String): String = try {
            val f = shareOut ?: throw IllegalStateException("no file")
            if (Build.VERSION.SDK_INT < 29) "share" else {
                val cv = android.content.ContentValues().apply {
                    put(android.provider.MediaStore.MediaColumns.DISPLAY_NAME, f.name)
                    put(android.provider.MediaStore.MediaColumns.MIME_TYPE, mime)
                    put(android.provider.MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/Maata")
                }
                val uri = contentResolver.insert(android.provider.MediaStore.Downloads.EXTERNAL_CONTENT_URI, cv) ?: throw IllegalStateException("insert")
                contentResolver.openOutputStream(uri)?.use { o -> f.inputStream().use { it.copyTo(o) } } ?: throw IllegalStateException("open")
                savedUri = uri; savedMime = mime; "ok"
            }
        } catch (e: Exception) { "error" }
        /** 📥 v507: photos / videos into Pictures/Maata or Movies/Maata (Gallery album "Maata"), like WhatsApp. */
        @JavascriptInterface fun saveMediaEnd(mime: String, id: String): String = try {
            val f = shareOut ?: throw IllegalStateException("no file")
            if (id.isNotEmpty() && GallerySaver.has(this@MainActivity, id)) "ok"
            else if (f.inputStream().use { GallerySaver.save(this@MainActivity, f.name, mime, it) }) { if (id.isNotEmpty()) GallerySaver.mark(this@MainActivity, id); "ok" } else "error"
        } catch (e: Exception) { "error" }
        @JavascriptInterface fun galHas(id: String): Boolean = GallerySaver.has(this@MainActivity, id)
        @JavascriptInterface fun setGalleryAuto(on: Boolean) { GallerySaver.setOn(this@MainActivity, on) }
        /** Open the file saved last (PDF viewer). */
        @JavascriptInterface fun openSavedFile(): Boolean = try {
            val u = savedUri ?: throw IllegalStateException("none")
            val v = Intent(Intent.ACTION_VIEW).setDataAndType(u, savedMime).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK)
            runOnUiThread { try { startActivity(v) } catch (_: Exception) { web.evaluateJavascript("toast('No PDF app found. Install any PDF viewer, or tap Share.')", null) } }
            true
        } catch (e: Exception) { false }
        @JavascriptInterface fun printPace(n: Int) { BtPrinter.pace = n.coerceIn(1, 2) }
        @JavascriptInterface fun btPrintStart(): Boolean { btOut = java.io.ByteArrayOutputStream(); return true }
        @JavascriptInterface fun btPrintChunk(b64: String): Boolean = try { btOut.write(android.util.Base64.decode(b64, android.util.Base64.DEFAULT)); btOut.size() < 8_000_000 } catch (e: Exception) { false }
        @JavascriptInterface fun btPrintEnd(address: String, id: String) {
            val bytes = btOut.toByteArray(); btOut = java.io.ByteArrayOutputStream()
            BtPrinter.print(this@MainActivity, address, bytes) { ok, msg -> runOnUiThread { web.evaluateJavascript("window.maataBtDone && maataBtDone(" + org.json.JSONObject.quote(id) + "," + ok + "," + org.json.JSONObject.quote(msg) + ")", null) } }
        }
        /** ⚡ v513 direct Wi-Fi printing (IPP, no pop-up) + auto print. Answers come to window.maataIpp(id, json). */
        private fun ippTell(id: String, o: org.json.JSONObject) { runOnUiThread { web.evaluateJavascript("window.maataIpp && maataIpp(" + org.json.JSONObject.quote(id) + "," + org.json.JSONObject.quote(o.toString()) + ")", null) } }
        @JavascriptInterface fun ippGet(): String = IppPrinter.cfg(this@MainActivity)?.toString() ?: ""
        @JavascriptInterface fun ippSave(json: String) { IppPrinter.saveCfg(this@MainActivity, json) }
        @JavascriptInterface fun ippFind(id: String) {
            IppPrinter.discover(this@MainActivity, 6) { list -> ippTell(id, org.json.JSONObject().put("ok", true).put("list", list)) }
        }
        @JavascriptInterface fun ippProbe(host: String, port: Int, path: String, id: String) {
            Thread { try { ippTell(id, org.json.JSONObject().put("ok", true).put("cfg", IppPrinter.probe(host.trim(), if (port > 0) port else 631, path))) } catch (e: Exception) { ippTell(id, org.json.JSONObject().put("ok", false).put("err", e.message ?: "no answer")) } }.start()
        }
        @JavascriptInterface fun ippTest(id: String) {
            Thread {
                val c = IppPrinter.cfg(this@MainActivity)
                val err = if (c == null) "no printer saved" else try { IppPrinter.testPage(this@MainActivity, c) } catch (e: Exception) { e.message ?: "error" }
                ippTell(id, org.json.JSONObject().put("ok", err == null).put("err", err ?: ""))
            }.start()
        }
        @JavascriptInterface fun ippPrint(jobJson: String, id: String) {
            Thread {
                val c = IppPrinter.cfg(this@MainActivity)
                val err = if (c == null) "nocfg" else try { IppPrinter.runJob(this@MainActivity, c, org.json.JSONObject(jobJson)) } catch (e: Exception) { e.message ?: "error" }
                ippTell(id, org.json.JSONObject().put("ok", err == null).put("err", err ?: ""))
            }.start()
        }
        /** 🖨️ v509 Maata Print from the phone: the file sent with shareFileStart/Chunk goes to Android's print screen
         *  (mode "system": Wi-Fi / Wi-Fi Direct / plugin printers) or to the shop's 58 / 80 mm receipt printer (mode "thermal").
         *  Answers window.maataDocDone(id, state): open, queued, done, failed, cancelled, read, noprint, error, or a receipt-printer code. */
        @JavascriptInterface fun docPrintEnd(json: String) {
            val f = shareOut
            val o = try { org.json.JSONObject(json) } catch (e: Exception) { org.json.JSONObject() }
            val id = o.optString("id")
            val tell = { st: String -> runOnUiThread { web.evaluateJavascript("window.maataDocDone && maataDocDone(" + org.json.JSONObject.quote(id) + "," + org.json.JSONObject.quote(st) + ")", null) } }
            if (f == null || !f.exists()) { tell("error"); return }
            val mime = o.optString("mime", "application/pdf")
            Thread {
                try {
                    if (o.optString("mode") == "thermal") {
                        val bytes = DocPrinter.thermalBytes(f, mime, o.optInt("width", 80), o.optString("range"), o.optInt("copies", 1), o.optInt("dark", 3), o.optBoolean("cut", true)) ?: run { tell("read"); return@Thread }
                        BtPrinter.pace = if (o.optBoolean("slow")) 2 else 1
                        val cb = { ok: Boolean, msg: String -> tell(if (ok) "done" else msg) }
                        when (o.optString("type")) {
                            "usb" -> UsbNetPrinter.printUsb(this@MainActivity, o.optString("usbKey"), bytes, cb)
                            "net" -> UsbNetPrinter.printNet(o.optString("host"), o.optInt("port", 9100), bytes, cb)
                            else -> BtPrinter.print(this@MainActivity, o.optString("address"), bytes, cb)
                        }
                    } else {
                        val pdf = if (mime == "application/pdf") f else java.io.File(f.parentFile, f.nameWithoutExtension + "-print.pdf")
                        if (pdf != f && !DocPrinter.photoToPdf(f, pdf)) { tell("read"); return@Thread }
                        runOnUiThread {
                            try {
                                val ok = DocPrinter.systemPrint(this@MainActivity, pdf, o.optString("name", "Maata Print").take(60), o.optBoolean("color"), o.optBoolean("duplex")) { st -> tell(st) }
                                tell(if (ok) "open" else "noprint")
                            } catch (e: Exception) { tell("noprint") }
                        }
                    }
                } catch (e: Exception) { tell("error") }
            }.start()
        }
        /** Same as shareFileEnd, plus a caption that apps like WhatsApp show with the photo. */
        @JavascriptInterface fun shareFileEndText(mime: String, title: String, text: String): Boolean = try {
            val f = shareOut ?: throw IllegalStateException("no file")
            val uri = androidx.core.content.FileProvider.getUriForFile(this@MainActivity, "$packageName.files", f)
            val send = Intent(Intent.ACTION_SEND).setType(mime).putExtra(Intent.EXTRA_STREAM, uri)
                .putExtra(Intent.EXTRA_TITLE, f.name).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
            if (text.isNotBlank()) send.putExtra(Intent.EXTRA_TEXT, text.take(4000))
            send.clipData = android.content.ClipData.newRawUri(f.name, uri)
            runOnUiThread { startActivity(Intent.createChooser(send, title)) }
            true
        } catch (e: Exception) { false }
        /** Share plain text (a message, a link) with Android's share menu. */
        @JavascriptInterface fun shareText(text: String, title: String): Boolean = try {
            val send = Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text.take(60000))
            runOnUiThread { startActivity(Intent.createChooser(send, title)) }
            true
        } catch (e: Exception) { false }
        /** In-app update: download the newest APK from maataapp.com and open Android's "Update" screen.
         *  Returns "OK", "PERMISSION" (the person must allow Maata to install apps first) or "ERROR". */
        /** "play" = Google Play version (Play updates the app), "web" = maataapp.com version */
        @JavascriptInterface fun store(): String = BuildConfig.STORE
        @JavascriptInterface fun openPlayStore() { runOnUiThread { openPlayListing() } }
        /** v523 Play version: open Google's "Update available" box now / install the downloaded update ("Restart"). */
        @JavascriptInterface fun playUpdate() { runOnUiThread { StoreUpdate.check(this@MainActivity, web, true) } }
        @JavascriptInterface fun playUpdateRestart() { runOnUiThread { StoreUpdate.complete(this@MainActivity) } }
        @JavascriptInterface fun autoUpdate(url: String): String = if (BuildConfig.STORE == "play") { runOnUiThread { openPlayListing() }; "PLAY" } else when { updFile?.exists() == true -> "READY"; updDownloading -> "BUSY"; else -> { downloadUpdate(url); "STARTED" } }
        @JavascriptInterface fun installNow(): String = if (BuildConfig.STORE == "play") "PLAY" else try { installDownloaded() } catch (e: Exception) { "ERROR" }
        @JavascriptInterface fun silentUpdate(): Boolean = BuildConfig.STORE != "play" && canSilentUpdate()
        @JavascriptInterface fun installUpdate(url: String): String = if (BuildConfig.STORE == "play") { runOnUiThread { openPlayListing() }; "PLAY" } else try {
            if (Build.VERSION.SDK_INT >= 26 && !packageManager.canRequestPackageInstalls()) {
                runOnUiThread { try { startActivity(Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:$packageName"))) } catch (_: Exception) { } }
                "PERMISSION"
            } else {
                val dir = getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS) ?: throw IllegalStateException("no storage")
                val apk = java.io.File(dir, "maata-update.apk"); if (apk.exists()) apk.delete()
                val dm = getSystemService(DownloadManager::class.java)
                val id = dm.enqueue(DownloadManager.Request(Uri.parse(url)).setTitle("Maata update").setDescription("Downloading the new Maata app")
                    .setMimeType("application/vnd.android.package-archive").setDestinationUri(Uri.fromFile(apk))
                    .setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE))
                val done = object : android.content.BroadcastReceiver() {
                    override fun onReceive(c: android.content.Context, i: Intent) {
                        if (i.getLongExtra(DownloadManager.EXTRA_DOWNLOAD_ID, -1L) != id) return
                        try { unregisterReceiver(this) } catch (_: Exception) { }
                        try {
                            val uri = androidx.core.content.FileProvider.getUriForFile(this@MainActivity, "$packageName.files", apk)
                            startActivity(Intent(Intent.ACTION_VIEW).setDataAndType(uri, "application/vnd.android.package-archive")
                                .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK))
                        } catch (_: Exception) { Toast.makeText(this@MainActivity, "Open Downloads and tap the Maata update", Toast.LENGTH_LONG).show() }
                    }
                }
                val filter = android.content.IntentFilter(DownloadManager.ACTION_DOWNLOAD_COMPLETE)
                runOnUiThread { if (Build.VERSION.SDK_INT >= 33) registerReceiver(done, filter, android.content.Context.RECEIVER_EXPORTED) else registerReceiver(done, filter) }
                "OK"
            }
        } catch (e: Exception) { "ERROR" }
        /** App lock with the phone's fingerprint / face. "OK", "NONE_ENROLLED", "NO_HARDWARE" or "OLD" (Android 8). */
        @JavascriptInterface fun biometricStatus(): String = try {
            when {
                Build.VERSION.SDK_INT < 29 -> if (Build.VERSION.SDK_INT >= 28 && packageManager.hasSystemFeature(PackageManager.FEATURE_FINGERPRINT)) "OK" else "OLD"
                else -> {
                    val bm = getSystemService(android.hardware.biometrics.BiometricManager::class.java)
                    val r = if (Build.VERSION.SDK_INT >= 30) bm.canAuthenticate(android.hardware.biometrics.BiometricManager.Authenticators.BIOMETRIC_WEAK) else @Suppress("DEPRECATION") bm.canAuthenticate()
                    when (r) {
                        android.hardware.biometrics.BiometricManager.BIOMETRIC_SUCCESS -> "OK"
                        android.hardware.biometrics.BiometricManager.BIOMETRIC_ERROR_NONE_ENROLLED -> "NONE_ENROLLED"
                        else -> "NO_HARDWARE"
                    }
                }
            }
        } catch (e: Exception) { "NO_HARDWARE" }
        /** Shows the fingerprint sheet; answers through window.maataBioResult(id, ok, message). */
        @JavascriptInterface fun biometricAuth(id: String, title: String) {
            if (Build.VERSION.SDK_INT < 28) { bioReply(id, false, "OLD"); return }
            runOnUiThread {
                try {
                    val b = android.hardware.biometrics.BiometricPrompt.Builder(this@MainActivity)
                        .setTitle(title.ifBlank { "Unlock Maata" }).setSubtitle("Use your fingerprint or face")
                        .setNegativeButton("Use PIN", mainExecutor) { _, _ -> bioReply(id, false, "PIN") }
                    if (Build.VERSION.SDK_INT >= 30) b.setAllowedAuthenticators(android.hardware.biometrics.BiometricManager.Authenticators.BIOMETRIC_WEAK)
                    if (Build.VERSION.SDK_INT >= 29) b.setConfirmationRequired(false)
                    b.build().authenticate(android.os.CancellationSignal(), mainExecutor, object : android.hardware.biometrics.BiometricPrompt.AuthenticationCallback() {
                        override fun onAuthenticationSucceeded(result: android.hardware.biometrics.BiometricPrompt.AuthenticationResult) { bioReply(id, true, "") }
                        override fun onAuthenticationError(code: Int, msg: CharSequence) { bioReply(id, false, msg.toString()) }
                    })
                } catch (e: Exception) { bioReply(id, false, e.message ?: "error") }
            }
        }
        @JavascriptInterface fun speak(text: String, lang: String): String = try {
            when (ttsState) { 1 -> speakNow(text.take(400), lang); 0 -> { ttsPending = Triple(text.take(400), lang, "maata" + System.nanoTime()); startTts(); "wait" }; else -> "error" }
        } catch (_: Exception) { "error" }
        /** same as speak, with our own id: the page then gets start / word / done events for it (lip-sync) */
        @JavascriptInterface fun speakId(text: String, lang: String, id: String): String = try {
            when (ttsState) { 1 -> speakNow(text.take(400), lang, id); 0 -> { ttsPending = Triple(text.take(400), lang, id); startTts(); "wait" }; else -> "error" }
        } catch (_: Exception) { "error" }
        @JavascriptInterface fun ttsCheck(lang: String): String = when (ttsState) { 1 -> if (langOk(lang)) "ok" else "nolang"; 0 -> "wait"; else -> "error" }
        @JavascriptInterface fun listen(id: String, lang: String) { runOnUiThread { try { startListening(id, lang) } catch (e: Exception) { listenReply(id, false, "error") } } }
        @JavascriptInterface fun stopListening() { runOnUiThread { try { recognizer?.stopListening() } catch (_: Exception) { } } }
        @JavascriptInterface fun stopSpeaking() { try { tts?.stop() } catch (_: Exception) { } }
        @JavascriptInterface fun installTtsVoice() { runOnUiThread {
            try { startActivity(Intent(TextToSpeech.Engine.ACTION_INSTALL_TTS_DATA).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) }
            catch (_: Exception) { try { startActivity(Intent("com.android.settings.TTS_SETTINGS").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) } catch (_: Exception) { Toast.makeText(this@MainActivity, "Open Settings → Text-to-speech to add the voice", Toast.LENGTH_LONG).show() } }
        } }
        @JavascriptInterface fun startPhoneRingtone(vibrate: Boolean): Boolean = startPhoneRing(vibrate)
        @JavascriptInterface fun stopPhoneRingtone() { stopPhoneRing() }
        @JavascriptInterface fun secureAlarm(on: Boolean): Boolean = if (on) SecureAlarm.start(this@MainActivity) else { SecureAlarm.stop(this@MainActivity); true }
        @JavascriptInterface fun setSpeaker(on: Boolean): Boolean { wantSpeaker = on; guardRoute(); return applyRoute(on) }
        /** ✏️ v249 "Save to phone contacts": opens the phone's own Contacts "new contact" screen, filled in (no permission needed) */
        @JavascriptInterface fun addPhoneContact(name: String, phone: String, company: String): Boolean = try {
            val i = Intent(android.provider.ContactsContract.Intents.Insert.ACTION).apply {
                type = android.provider.ContactsContract.RawContacts.CONTENT_TYPE
                putExtra(android.provider.ContactsContract.Intents.Insert.NAME, name)
                putExtra(android.provider.ContactsContract.Intents.Insert.PHONE, phone)
                putExtra(android.provider.ContactsContract.Intents.Insert.PHONE_TYPE, android.provider.ContactsContract.CommonDataKinds.Phone.TYPE_MOBILE)
                if (company.isNotBlank()) putExtra(android.provider.ContactsContract.Intents.Insert.COMPANY, company)
                putExtra("finishActivityOnSaveCompleted", true)
            }
            runOnUiThread { try { startActivity(i) } catch (_: Exception) { } }
            true
        } catch (e: Exception) { false }
        /** 📞 calls while Maata is closed: {"notif":true,"calls":true,"fsi":true,"battery":true,"autostart":false,"maker":"Xiaomi","ringer":true,"token":true} */
        @JavascriptInterface fun callAlertStatus(): String = try {
            val st = TeamTrackService.bgStatus(this@MainActivity)
            val rg = try { (getSystemService(android.content.Context.AUDIO_SERVICE) as AudioManager).ringerMode == AudioManager.RINGER_MODE_NORMAL } catch (_: Exception) { true }
            st.put("calls", Notifier.callsAllowed(this@MainActivity)).put("fsi", Notifier.fullScreenAllowed(this@MainActivity))
              .put("ringer", rg).put("token", Notifier.token(this@MainActivity).isNotEmpty()).toString()
        } catch (e: Exception) { "{}" }
        /** Android 14+: the "Full screen notifications" switch for Maata */
        @JavascriptInterface fun openFullScreenSettings() { runOnUiThread {
            try { if (Build.VERSION.SDK_INT >= 34) startActivity(Intent(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT, Uri.parse("package:$packageName"))) else openAppSettings() }
            catch (_: Exception) { try { openAppSettings() } catch (_: Exception) { } }
        } }
        @JavascriptInterface fun openNotificationSettings() {
            runOnUiThread { startActivity(Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, packageName)) }
        }
    }

    private var triedSaved = false
    private val OFFLINE_PAGE = """<html><body style="margin:0;height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;background:#0A3A47;color:#fff;font-family:sans-serif;text-align:center">
        <div style="font-size:64px">🦜</div><h2>No internet</h2><p style="opacity:.8">Check your connection and try again.</p>
        <button onclick="location.href='${BuildConfig.APP_URL}'" style="margin-top:12px;padding:14px 28px;border:0;border-radius:999px;background:#2E8B57;color:#fff;font-size:17px">Try again</button>
        <script>addEventListener('online',function(){location.href='${BuildConfig.APP_URL}'});setInterval(function(){if(navigator.onLine)location.href='${BuildConfig.APP_URL}'},8000)</script></body></html>"""
}
