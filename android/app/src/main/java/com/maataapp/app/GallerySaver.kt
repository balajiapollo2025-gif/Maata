package com.maataapp.app

import android.annotation.SuppressLint
import android.content.ContentValues
import android.content.Context
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.os.Build
import android.os.Environment
import android.provider.MediaStore
import java.io.InputStream

/**
 * v507 📥 Like WhatsApp: photos and videos people send are saved into the phone Gallery by themselves —
 * also when Maata is closed (the push carries a signed link to the file). Photos go to Pictures/Maata,
 * videos to Movies/Maata, so every Gallery app shows a "Maata" album. Videos only on Wi-Fi.
 */
object GallerySaver {
    private const val PREFS = "maata_gallery"
    private fun prefs(ctx: Context) = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
    fun setOn(ctx: Context, on: Boolean) { prefs(ctx).edit().putBoolean("on", on).apply() }
    fun isOn(ctx: Context): Boolean = prefs(ctx).getBoolean("on", true)
    fun has(ctx: Context, id: String): Boolean = prefs(ctx).getStringSet("ids", emptySet())?.contains(id) == true
    @Synchronized fun mark(ctx: Context, id: String) {
        val old = prefs(ctx).getStringSet("ids", emptySet()) ?: emptySet()
        val list = ArrayList(old); list.add(id)
        val keep = if (list.size > 1500) HashSet(list.subList(list.size - 1500, list.size)) else HashSet(list)
        prefs(ctx).edit().putStringSet("ids", keep).apply()
    }
    private fun unmetered(ctx: Context): Boolean = try {
        val cm = ctx.getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager
        val caps = cm.getNetworkCapabilities(cm.activeNetwork)
        caps != null && caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_NOT_METERED)
    } catch (e: Exception) { false }

    /** Save a stream into Pictures/Maata (photos) or Movies/Maata (videos). Returns true when saved. */
    @SuppressLint("NewApi", "InlinedApi")
    fun save(ctx: Context, name: String, mime: String, input: InputStream): Boolean {
        if (Build.VERSION.SDK_INT < 29) return false
        val video = mime.startsWith("video/")
        val cv = ContentValues().apply {
            put(MediaStore.MediaColumns.DISPLAY_NAME, name)
            put(MediaStore.MediaColumns.MIME_TYPE, mime)
            put(MediaStore.MediaColumns.RELATIVE_PATH, (if (video) Environment.DIRECTORY_MOVIES else Environment.DIRECTORY_PICTURES) + "/Maata")
            put(MediaStore.MediaColumns.IS_PENDING, 1)
        }
        val coll = if (video) MediaStore.Video.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY) else MediaStore.Images.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY)
        val uri = ctx.contentResolver.insert(coll, cv) ?: return false
        return try {
            ctx.contentResolver.openOutputStream(uri)?.use { o -> input.copyTo(o) } ?: throw IllegalStateException("open")
            val done = ContentValues().apply { put(MediaStore.MediaColumns.IS_PENDING, 0) }
            ctx.contentResolver.update(uri, done, null, null)
            true
        } catch (e: Exception) {
            try { ctx.contentResolver.delete(uri, null, null) } catch (_: Exception) { }
            false
        }
    }

    /** From a message push: download the photo / video and save it (runs on the push thread). */
    fun fromPush(ctx: Context, d: Map<String, String>) {
        try {
            val url = d["gm"] ?: return
            val id = d["gmId"] ?: return
            if (url.isEmpty() || id.isEmpty() || !isOn(ctx) || has(ctx, id)) return
            val mime = d["gmMime"] ?: "image/jpeg"
            if (mime.startsWith("video/") && !unmetered(ctx)) return // like WhatsApp: videos on Wi-Fi only
            val c = java.net.URL(url).openConnection() as java.net.HttpURLConnection
            c.connectTimeout = 10000; c.readTimeout = 20000
            try {
                if (c.responseCode != 200) return
                val len = c.contentLengthLong
                if (len > 16L * 1024 * 1024) return
                val name = d["gmName"] ?: ("Maata-" + (if (mime.startsWith("video/")) "VID-" else "IMG-") + id.takeLast(8) + (if (mime.startsWith("video/")) ".mp4" else ".jpg"))
                val ok = c.inputStream.use { save(ctx, name, mime, it) }
                if (ok) mark(ctx, id)
            } finally { c.disconnect() }
        } catch (e: Exception) { /* best effort — the app saves it when it opens */ }
    }
}
