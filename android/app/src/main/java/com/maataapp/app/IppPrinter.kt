package com.maataapp.app

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Color
import android.graphics.Matrix
import android.graphics.Paint
import android.graphics.pdf.PdfDocument
import android.graphics.pdf.PdfRenderer
import android.net.nsd.NsdManager
import android.net.nsd.NsdServiceInfo
import android.os.Handler
import android.os.Looper
import android.os.ParcelFileDescriptor
import android.os.PowerManager
import org.json.JSONArray
import org.json.JSONObject
import java.io.BufferedInputStream
import java.io.BufferedOutputStream
import java.io.ByteArrayOutputStream
import java.io.File
import java.io.FileInputStream
import java.io.FileOutputStream
import java.io.IOException
import java.io.InputStream
import java.io.OutputStream
import java.net.HttpURLConnection
import java.net.InetSocketAddress
import java.net.Socket
import java.net.URL
import java.nio.ByteBuffer

/**
 * ⚡ v513 Maata Print — direct Wi-Fi printing with no pop-up (IPP, the language of every modern Wi-Fi printer: HP, Epson, Canon, Brother…).
 *  - find printers on the shop Wi-Fi (Bonjour / mDNS "_ipp._tcp"), or type the printer's IP
 *  - ask the printer what it takes (PDF and/or "IPP Everywhere" PWG raster pages)
 *  - print a file: PDF as it is, or pages drawn as PWG raster; photos become an A4 page
 *  - auto print: a push from the server after payment → claim the order → download → print → report back (works with Maata closed)
 * Plain HTTP over a socket on the local network (port 631), so no Android "cleartext" setting is needed.
 */
object IppPrinter {
    private const val PREF = "maata_print"
    @Volatile private var reqId = 1

    fun cfg(ctx: Context): JSONObject? = try {
        val s = ctx.getSharedPreferences(PREF, Context.MODE_PRIVATE).getString("cfg", null)
        if (s.isNullOrEmpty()) null else JSONObject(s)
    } catch (e: Exception) { null }

    fun saveCfg(ctx: Context, json: String) { ctx.getSharedPreferences(PREF, Context.MODE_PRIVATE).edit().putString("cfg", json).apply() }

    // ---------------- IPP message building ----------------
    private class Ipp {
        val b = ByteArrayOutputStream()
        fun u8(v: Int) { b.write(v and 255) }
        fun u16(v: Int) { u8(v shr 8); u8(v) }
        fun u32(v: Int) { u16(v ushr 16); u16(v and 0xffff) }
        fun attr(tag: Int, name: String, value: ByteArray) { u8(tag); val n = name.toByteArray(Charsets.UTF_8); u16(n.size); b.write(n, 0, n.size); u16(value.size); b.write(value, 0, value.size) }
        fun str(tag: Int, name: String, v: String) { attr(tag, name, v.toByteArray(Charsets.UTF_8)) }
        fun int(name: String, v: Int) { attr(0x21, name, byteArrayOf((v ushr 24).toByte(), (v ushr 16).toByte(), (v ushr 8).toByte(), v.toByte())) }
        fun range(name: String, a: Int, z: Int) { attr(0x33, name, byteArrayOf((a ushr 24).toByte(), (a ushr 16).toByte(), (a ushr 8).toByte(), a.toByte(), (z ushr 24).toByte(), (z ushr 16).toByte(), (z ushr 8).toByte(), z.toByte())) }
    }

    private fun hostUri(host: String) = if (host.contains(':')) "[$host]" else host
    private fun cleanPath(p: String) = p.trim().trimStart('/')

    private fun head(op: Int, host: String, port: Int, path: String): Ipp {
        val p = Ipp(); p.u16(0x0200); p.u16(op); reqId += 1; p.u32(reqId); p.u8(0x01)
        p.str(0x47, "attributes-charset", "utf-8")
        p.str(0x48, "attributes-natural-language", "en")
        p.str(0x45, "printer-uri", "ipp://" + hostUri(host) + ":" + port + "/" + cleanPath(path))
        p.str(0x42, "requesting-user-name", "Maata")
        return p
    }

    // ---------------- tiny HTTP/1.1 client over a socket ----------------
    private fun readLine(i: InputStream): String? {
        val sb = StringBuilder()
        while (true) {
            val c = i.read()
            if (c < 0) return if (sb.isEmpty()) null else sb.toString()
            if (c == '\n'.code) return sb.toString().trimEnd('\r')
            sb.append(c.toChar())
        }
    }

    private fun readN(i: InputStream, n: Int): ByteArray {
        val a = ByteArray(n); var k = 0
        while (k < n) { val r = i.read(a, k, n - k); if (r < 0) break; k += r }
        return if (k == n) a else a.copyOf(k)
    }

    private fun chunked(i: InputStream): ByteArray {
        val o = ByteArrayOutputStream()
        while (true) {
            val l = readLine(i) ?: break
            val n = l.substringBefore(';').trim().toIntOrNull(16) ?: break
            if (n == 0) break
            val a = readN(i, n); o.write(a, 0, a.size); readLine(i)
        }
        return o.toByteArray()
    }

    private fun post(host: String, port: Int, path: String, ipp: ByteArray, body: File?, timeoutMs: Int): ByteArray {
        val s = Socket()
        try {
            s.connect(InetSocketAddress(host, port), 8000); s.soTimeout = timeoutMs
            val len = ipp.size.toLong() + (body?.length() ?: 0L)
            val out = BufferedOutputStream(s.getOutputStream(), 65536)
            val hh = hostUri(host) + ":" + port
            out.write(("POST /" + cleanPath(path) + " HTTP/1.1\r\nHost: " + hh + "\r\nContent-Type: application/ipp\r\nContent-Length: " + len + "\r\nConnection: close\r\nUser-Agent: Maata\r\n\r\n").toByteArray(Charsets.US_ASCII))
            out.write(ipp)
            if (body != null) FileInputStream(body).use { it.copyTo(out, 65536) }
            out.flush()
            val inp = BufferedInputStream(s.getInputStream())
            var status = 0; var hdrs: Map<String, String> = emptyMap()
            while (true) {
                val line = readLine(inp) ?: throw IOException("the printer did not answer")
                status = line.split(' ').getOrNull(1)?.toIntOrNull() ?: throw IOException("the printer gave a strange answer")
                val h = HashMap<String, String>()
                while (true) { val l = readLine(inp) ?: break; if (l.isEmpty()) break; val k = l.indexOf(':'); if (k > 0) h[l.substring(0, k).trim().lowercase()] = l.substring(k + 1).trim() }
                hdrs = h
                if (status != 100) break
            }
            if (status != 200) throw IOException("printer HTTP $status")
            val te = hdrs["transfer-encoding"] ?: ""; val cl = hdrs["content-length"]?.toIntOrNull()
            return when { te.contains("chunked", true) -> chunked(inp); cl != null -> readN(inp, cl); else -> inp.readBytes() }
        } finally { try { s.close() } catch (e: Exception) {} }
    }

    // ---------------- IPP answer reading ----------------
    private class Resp(val status: Int, val attrs: Map<String, List<ByteArray>>)
    private fun u16(a: ByteArray, p: Int) = ((a[p].toInt() and 255) shl 8) or (a[p + 1].toInt() and 255)
    private fun i32(a: ByteArray, p: Int) = ((a[p].toInt() and 255) shl 24) or ((a[p + 1].toInt() and 255) shl 16) or ((a[p + 2].toInt() and 255) shl 8) or (a[p + 3].toInt() and 255)

    private fun parse(a: ByteArray): Resp {
        if (a.size < 8) throw IOException("the printer gave a short answer")
        val st = u16(a, 2)
        val m = HashMap<String, MutableList<ByteArray>>(); var p = 8; var last = ""
        while (p < a.size) {
            val tag = a[p].toInt() and 255; p++
            if (tag == 0x03) break
            if (tag < 0x10) continue // group start
            if (p + 2 > a.size) break
            val nl = u16(a, p); p += 2; if (p + nl > a.size) break
            val name = String(a, p, nl, Charsets.UTF_8); p += nl
            if (p + 2 > a.size) break
            val vl = u16(a, p); p += 2; if (p + vl > a.size) break
            val v = a.copyOfRange(p, p + vl); p += vl
            if (name.isNotEmpty()) last = name
            if (tag == 0x34 || tag == 0x37 || tag == 0x4A) continue // collections: not needed
            m.getOrPut(last) { mutableListOf() }.add(v)
        }
        return Resp(st, m)
    }

    private fun strs(r: Resp, k: String): List<String> = (r.attrs[k] ?: emptyList()).map { String(it, Charsets.UTF_8) }

    /** Asks the printer what it can do. Tries the usual paths when the given one does not answer. */
    fun probe(host: String, port: Int, path: String): JSONObject {
        var lastErr: Exception = IOException("no printer")
        val paths = LinkedHashSet(listOf(cleanPath(path), "ipp/print", "ipp/printer", "ipp", "printers/printer", ""))
        for (pp in paths) {
            try {
                val p = head(0x000B, host, port, pp)
                val want = listOf("document-format-supported", "pwg-raster-document-resolution-supported", "pwg-raster-document-type-supported", "sides-supported", "color-supported", "printer-make-and-model", "printer-name", "printer-state")
                want.forEachIndexed { i, k -> p.str(0x44, if (i == 0) "requested-attributes" else "", k) }
                p.u8(0x03)
                val r = parse(post(host, port, pp, p.b.toByteArray(), null, 15000))
                if (r.status >= 0x0100) { lastErr = IOException("printer said 0x" + Integer.toHexString(r.status)); continue }
                val fmts = strs(r, "document-format-supported").map { it.lowercase() }
                val res = (r.attrs["pwg-raster-document-resolution-supported"] ?: emptyList()).filter { it.size >= 9 }.map { i32(it, 0) }
                val types = strs(r, "pwg-raster-document-type-supported")
                val sides = strs(r, "sides-supported")
                val colorV = r.attrs["color-supported"]?.firstOrNull()
                val color = if (colorV == null || colorV.isEmpty()) true else colorV[0].toInt() != 0
                val name = strs(r, "printer-make-and-model").firstOrNull() ?: strs(r, "printer-name").firstOrNull() ?: host
                return JSONObject().put("host", host).put("port", port).put("path", pp).put("name", name)
                    .put("pdf", fmts.contains("application/pdf")).put("pwg", fmts.contains("image/pwg-raster")).put("jpeg", fmts.contains("image/jpeg"))
                    .put("res", if (res.contains(300)) 300 else (res.filter { it >= 150 }.minOrNull() ?: 300))
                    .put("rgb", types.any { it.startsWith("srgb_8") }).put("gray", types.isEmpty() || types.any { it.startsWith("sgray_8") })
                    .put("duplex", sides.any { it.startsWith("two-sided") }).put("color", color).put("formats", JSONArray(fmts))
            } catch (e: Exception) { lastErr = e }
        }
        throw lastErr
    }

    /** One Print-Job. Returns null when the printer took it, else a short reason. */
    private fun printJob(c: JSONObject, file: File, format: String, job: String, copies: Int, color: Boolean, duplex: Boolean, ranges: List<IntArray>?): String? {
        val host = c.getString("host"); val port = c.optInt("port", 631); val path = c.optString("path", "ipp/print")
        var last = ""
        for (simple in listOf(false, true)) { // a printer that refuses a setting gets a second, plain try
            val p = head(0x0002, host, port, path)
            p.str(0x42, "job-name", job.take(60)); p.str(0x49, "document-format", format)
            p.u8(0x02)
            if (copies > 1) p.int("copies", copies)
            if (!simple) {
                if (c.optBoolean("duplex")) p.str(0x44, "sides", if (duplex) "two-sided-long-edge" else "one-sided")
                if (c.optBoolean("color", true)) p.str(0x44, "print-color-mode", if (color) "color" else "monochrome")
                p.str(0x44, "media", "iso_a4_210x297mm")
            }
            ranges?.forEachIndexed { i, r -> p.range(if (i == 0) "page-ranges" else "", r[0], r[1]) }
            p.u8(0x03)
            val r = parse(post(host, port, path, p.b.toByteArray(), file, 240000))
            if (r.status < 0x0100) return null
            last = "printer refused (0x" + Integer.toHexString(r.status) + ")"
            if (r.status < 0x0400 || r.status >= 0x0500) break // not a "bad setting" error: no second try
        }
        return last
    }

    private fun ranges(range: String): List<IntArray>? {
        val t = range.replace(" ", ""); if (t.isEmpty()) return null
        val out = ArrayList<IntArray>()
        for (part in t.split(',')) {
            val ab = part.split('-'); val a = ab.getOrNull(0)?.toIntOrNull() ?: return null
            val z = if (ab.size > 1) (ab[1].toIntOrNull() ?: return null) else a
            out.add(intArrayOf(minOf(a, z), maxOf(a, z)))
        }
        return if (out.isEmpty()) null else out
    }

    // ---------------- PWG raster ("IPP Everywhere" pages) ----------------
    private fun pwgHeader(w: Int, h: Int, dpi: Int, bpp: Int, duplex: Boolean, total: Int): ByteArray {
        val b = ByteBuffer.allocate(1796) // big-endian
        val mc = "PwgRaster".toByteArray(Charsets.US_ASCII); b.put(mc, 0, mc.size)
        b.putInt(272, if (duplex) 1 else 0); b.putInt(276, dpi); b.putInt(280, dpi)
        b.putInt(352, 595); b.putInt(356, 842)
        b.putInt(372, w); b.putInt(376, h); b.putInt(384, 8); b.putInt(388, 8 * bpp); b.putInt(392, w * bpp)
        b.putInt(396, 0); b.putInt(400, if (bpp == 3) 19 else 18); b.putInt(420, bpp)
        b.putInt(452, total); b.putInt(456, 1); b.putInt(460, 1); b.putInt(480, 0xFFFFFF)
        val nm = "iso_a4_210x297mm".toByteArray(Charsets.US_ASCII); b.position(1732); b.put(nm, 0, nm.size)
        return b.array()
    }

    private fun writeLine(o: OutputStream, l: ByteArray, rep: Int, bpp: Int) {
        o.write(rep)
        val n = l.size / bpp
        fun same(a: Int, z: Int): Boolean { for (k in 0 until bpp) if (l[a * bpp + k] != l[z * bpp + k]) return false; return true }
        var i = 0
        while (i < n) {
            if (i + 1 < n && same(i, i + 1)) {
                var j = i + 1
                while (j + 1 < n && j - i < 127 && same(j, j + 1)) j++
                o.write(j - i); o.write(l, i * bpp, bpp); i = j + 1
            } else {
                var j = i
                while (j < n && j - i < 128 && !(j + 1 < n && same(j, j + 1))) j++
                val cnt = j - i
                o.write(if (cnt == 1) 0 else 257 - cnt); o.write(l, i * bpp, cnt * bpp); i = j
            }
        }
    }

    private fun pwgFile(pdf: File, out: File, pages: List<Int>, dpi: Int, rgb: Boolean, duplex: Boolean) {
        val bpp = if (rgb) 3 else 1
        val w = Math.round(210.0 / 25.4 * dpi).toInt(); val h = Math.round(297.0 / 25.4 * dpi).toInt()
        ParcelFileDescriptor.open(pdf, ParcelFileDescriptor.MODE_READ_ONLY).use { fd ->
            PdfRenderer(fd).use { r ->
                val list = pages.filter { it in 1..r.pageCount }
                BufferedOutputStream(FileOutputStream(out), 1 shl 16).use { o ->
                    o.write("RaS2".toByteArray(Charsets.US_ASCII))
                    val band = 512
                    val bmp = Bitmap.createBitmap(w, band, Bitmap.Config.ARGB_8888)
                    val px = IntArray(w * band)
                    try {
                        for (n in list) {
                            o.write(pwgHeader(w, h, dpi, bpp, duplex, list.size))
                            r.openPage(n - 1).use { pg ->
                                val s = minOf(w.toFloat() / pg.width, h.toFloat() / pg.height)
                                val offX = (w - pg.width * s) / 2f; val offY = (h - pg.height * s) / 2f
                                var prev: ByteArray? = null; var rep = 0; var y = 0
                                while (y < h) {
                                    val bh = minOf(band, h - y)
                                    bmp.eraseColor(Color.WHITE)
                                    val m = Matrix(); m.setScale(s, s); m.postTranslate(offX, offY - y)
                                    pg.render(bmp, null, m, PdfRenderer.Page.RENDER_MODE_FOR_PRINT)
                                    bmp.getPixels(px, 0, w, 0, 0, w, band)
                                    for (yy in 0 until bh) {
                                        val line = ByteArray(w * bpp); val base = yy * w
                                        if (bpp == 1) for (x in 0 until w) { val c = px[base + x]; line[x] = ((Color.red(c) * 299 + Color.green(c) * 587 + Color.blue(c) * 114) / 1000).toByte() }
                                        else for (x in 0 until w) { val c = px[base + x]; line[x * 3] = Color.red(c).toByte(); line[x * 3 + 1] = Color.green(c).toByte(); line[x * 3 + 2] = Color.blue(c).toByte() }
                                        val pv = prev
                                        if (pv != null && rep < 255 && line.contentEquals(pv)) rep++
                                        else { if (pv != null) writeLine(o, pv, rep, bpp); prev = line; rep = 0 }
                                    }
                                    y += bh
                                }
                                val pv = prev; if (pv != null) writeLine(o, pv, rep, bpp)
                            }
                        }
                    } finally { bmp.recycle() }
                }
            }
        }
    }

    /** Prints one file with the saved printer. null = sent to the printer. */
    fun printOne(c: JSONObject, src: File, mime: String, name: String, copies: Int, color: Boolean, duplex: Boolean, range: String): String? {
        val pdf: File
        if (mime.startsWith("image/")) {
            if (c.optBoolean("jpeg") && mime == "image/jpeg" && !c.optBoolean("pdf")) return printJob(c, src, "image/jpeg", name, copies, color, duplex, null)
            pdf = File(src.parentFile, src.nameWithoutExtension + "-a4.pdf")
            if (!DocPrinter.photoToPdf(src, pdf)) return "could not open the photo"
        } else pdf = src
        try {
            if (c.optBoolean("pdf")) {
                val err = printJob(c, pdf, "application/pdf", name, copies, color, duplex, ranges(range))
                if (err == null || !c.optBoolean("pwg")) return err
            }
            if (c.optBoolean("pwg")) {
                val n = DocPrinter.pageCount(pdf); if (n <= 0) return "could not open the PDF (password?)"
                val pw = File(src.parentFile, src.nameWithoutExtension + ".pwg")
                try {
                    val rgb = (color && c.optBoolean("rgb")) || !c.optBoolean("gray", true)
                    pwgFile(pdf, pw, DocPrinter.pages(range, n), c.optInt("res", 300), rgb, duplex && c.optBoolean("duplex"))
                    return printJob(c, pw, "image/pwg-raster", name, copies, color, duplex, null)
                } finally { pw.delete() }
            }
            return "this printer takes neither PDF nor IPP Everywhere pages"
        } finally { if (pdf != src) pdf.delete() }
    }

    private fun download(url: String, out: File) {
        val c = URL(url).openConnection() as HttpURLConnection
        c.connectTimeout = 15000; c.readTimeout = 90000
        try {
            if (c.responseCode != 200) throw IOException("file not available (" + c.responseCode + ")")
            c.inputStream.use { i -> FileOutputStream(out).use { i.copyTo(it) } }
        } finally { c.disconnect() }
    }

    /** job = { token, files: [{url, mime, name, copies, color, sides, range}] } → null when everything was sent to the printer. */
    fun runJob(ctx: Context, c: JSONObject, job: JSONObject): String? {
        val dir = File(ctx.cacheDir, "maata-print"); dir.mkdirs()
        val files = job.optJSONArray("files") ?: return "no files"
        for (k in 0 until files.length()) {
            val f = files.getJSONObject(k)
            val mime = f.optString("mime", "application/pdf")
            val ext = when (mime) { "application/pdf" -> ".pdf"; "image/png" -> ".png"; "image/webp" -> ".webp"; else -> ".jpg" }
            val tmp = File(dir, "job-" + System.currentTimeMillis() + "-" + k + ext)
            try {
                download(f.getString("url"), tmp)
                val err = printOne(c, tmp, mime, "Maata " + job.optString("token") + " " + f.optString("name"), f.optInt("copies", 1), f.optBoolean("color"), f.optInt("sides", 1) == 2, f.optString("range"))
                if (err != null) return f.optString("name") + ": " + err
            } catch (e: Exception) { return f.optString("name") + ": " + (e.message ?: "error") } finally { tmp.delete() }
        }
        return null
    }

    /** A one-page test print, to check the printer. */
    fun testPage(ctx: Context, c: JSONObject): String? {
        val f = File(ctx.cacheDir, "maata-test-print.pdf")
        val doc = PdfDocument()
        try {
            val page = doc.startPage(PdfDocument.PageInfo.Builder(595, 842, 1).create())
            val p = Paint(Paint.ANTI_ALIAS_FLAG); p.color = Color.BLACK
            p.textSize = 30f; p.isFakeBoldText = true; page.canvas.drawText("Maata Print - test page", 60f, 120f, p)
            p.textSize = 16f; p.isFakeBoldText = false
            page.canvas.drawText("Printer: " + c.optString("name"), 60f, 170f, p)
            page.canvas.drawText("Address: " + c.optString("host") + ":" + c.optInt("port", 631), 60f, 196f, p)
            page.canvas.drawText("Time: " + java.text.SimpleDateFormat("dd-MM-yyyy HH:mm", java.util.Locale.US).format(java.util.Date()), 60f, 222f, p)
            page.canvas.drawText("If you can read this, auto print works.", 60f, 270f, p)
            doc.finishPage(page)
            FileOutputStream(f).use { doc.writeTo(it) }
        } catch (e: Exception) { return "could not make the test page" } finally { doc.close() }
        return try { printOne(c, f, "application/pdf", "Maata test page", 1, false, false, "") } catch (e: Exception) { e.message ?: "error" } finally { f.delete() }
    }

    // ---------------- finding printers ----------------
    private class Finder(val nsd: NsdManager, val done: (JSONArray) -> Unit) {
        val out = JSONArray(); val seen = HashSet<String>(); val q = ArrayDeque<NsdServiceInfo>()
        var busy = false; var over = false
        val listener = object : NsdManager.DiscoveryListener {
            override fun onDiscoveryStarted(serviceType: String?) {}
            override fun onDiscoveryStopped(serviceType: String?) {}
            override fun onStartDiscoveryFailed(serviceType: String?, errorCode: Int) { finish() }
            override fun onStopDiscoveryFailed(serviceType: String?, errorCode: Int) {}
            override fun onServiceFound(info: NsdServiceInfo?) { if (info != null) { synchronized(this@Finder) { q.addLast(info) }; next() } }
            override fun onServiceLost(info: NsdServiceInfo?) {}
        }
        fun next() {
            val info = synchronized(this) { if (busy || over || q.isEmpty()) null else { busy = true; q.removeFirst() } } ?: return
            try {
                @Suppress("DEPRECATION")
                nsd.resolveService(info, object : NsdManager.ResolveListener {
                    override fun onResolveFailed(si: NsdServiceInfo?, errorCode: Int) { synchronized(this@Finder) { busy = false }; next() }
                    override fun onServiceResolved(si: NsdServiceInfo?) {
                        try {
                            @Suppress("DEPRECATION") val host = si?.host?.hostAddress ?: ""
                            if (si != null && host.isNotEmpty()) {
                                val rp = si.attributes["rp"]?.let { String(it, Charsets.UTF_8) } ?: "ipp/print"
                                synchronized(this@Finder) { if (seen.add(si.serviceName ?: host)) out.put(JSONObject().put("name", si.serviceName ?: host).put("host", host).put("port", si.port).put("path", rp)) }
                            }
                        } catch (e: Exception) {}
                        synchronized(this@Finder) { busy = false }; next()
                    }
                })
            } catch (e: Exception) { synchronized(this) { busy = false } }
        }
        fun finish() {
            synchronized(this) { if (over) return; over = true }
            try { nsd.stopServiceDiscovery(listener) } catch (e: Exception) {}
            done(out)
        }
    }

    fun discover(ctx: Context, secs: Int, done: (JSONArray) -> Unit) {
        val nsd = ctx.applicationContext.getSystemService(Context.NSD_SERVICE) as? NsdManager
        if (nsd == null) { done(JSONArray()); return }
        val f = Finder(nsd, done)
        try { nsd.discoverServices("_ipp._tcp", NsdManager.PROTOCOL_DNS_SD, f.listener) } catch (e: Exception) { f.finish(); return }
        Handler(Looper.getMainLooper()).postDelayed({ f.finish() }, secs * 1000L)
    }

    // ---------------- auto print (push from the server) ----------------
    private fun httpText(url: String, method: String, body: String?): String {
        val c = URL(url).openConnection() as HttpURLConnection
        c.connectTimeout = 15000; c.readTimeout = 30000; c.requestMethod = method
        try {
            if (body != null) { c.doOutput = true; c.setRequestProperty("Content-Type", "application/json"); c.outputStream.use { it.write(body.toByteArray(Charsets.UTF_8)) } }
            val code = c.responseCode
            val s = (if (code in 200..299) c.inputStream else c.errorStream)?.use { String(it.readBytes(), Charsets.UTF_8) } ?: ""
            if (code !in 200..299) throw IOException("server $code")
            return s
        } finally { c.disconnect() }
    }

    fun auto(ctx: Context, d: Map<String, String>) {
        val url = d["prAuto"] ?: return
        val app = ctx.applicationContext
        val c = cfg(app) ?: return
        if (!c.optBoolean("auto")) return // auto print is not on for this phone: the owner (or a computer) prints
        Thread {
            val pm = app.getSystemService(Context.POWER_SERVICE) as PowerManager
            val wl = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "maata:autoprint")
            try { wl.acquire(10 * 60_000L) } catch (e: Exception) {}
            val tk = d["token"] ?: ""
            try {
                val job = JSONObject(httpText(url, "GET", null))
                if (!job.optBoolean("ok")) return@Thread // a computer or another phone took it
                val err = try { runJob(app, c, job) } catch (e: Exception) { e.message ?: "error" }
                try { httpText(job.getString("done"), "POST", JSONObject().put("ok", err == null).put("err", err ?: "").toString()) } catch (e: Exception) {}
                if (err == null) Notifier.showMessage(app, "🖨️ $tk printed", "Sent to " + c.optString("name", "the printer"), "maata-print", "/?printdesk=1")
                else Notifier.showMessage(app, "🖨️ $tk: print failed", err, "maata-print", "/?printdesk=1")
            } catch (e: Exception) {
                Notifier.showMessage(app, "🖨️ $tk: auto print failed", e.message ?: "error", "maata-print", "/?printdesk=1")
            } finally { try { if (wl.isHeld) wl.release() } catch (e: Exception) {} }
        }.start()
    }
}
