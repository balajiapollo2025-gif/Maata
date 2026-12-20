package com.maataapp.app

import android.app.Activity
import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.ImageDecoder
import android.graphics.Paint
import android.graphics.Rect
import android.graphics.pdf.PdfDocument
import android.graphics.pdf.PdfRenderer
import android.os.Build
import android.os.Bundle
import android.os.CancellationSignal
import android.os.Handler
import android.os.Looper
import android.os.ParcelFileDescriptor
import android.print.PageRange
import android.print.PrintAttributes
import android.print.PrintDocumentAdapter
import android.print.PrintDocumentInfo
import android.print.PrintJob
import android.print.PrintManager
import java.io.ByteArrayOutputStream
import java.io.File
import java.io.FileInputStream
import java.io.FileOutputStream

/**
 * 🖨️ v509 Maata Print from the phone.
 *  - systemPrint: Android's own print screen (Wi-Fi printers, Wi-Fi Direct, and any printer whose company plugin is installed:
 *    HP / Epson / Canon / Brother / Mopria). The shop picks the printer, B/W or colour, 2-sided and copies there.
 *  - thermalBytes: PDF pages / photos drawn for a 58 / 80 mm Bluetooth or USB receipt printer (ESC/POS picture bytes).
 */
object DocPrinter {

    /** A PDF that already exists, handed to Android's print screen as it is. */
    private class FileAdapter(private val f: File, private val name: String, private val pages: Int) : PrintDocumentAdapter() {
        override fun onLayout(oldAttributes: PrintAttributes?, newAttributes: PrintAttributes?, cancellationSignal: CancellationSignal?, callback: PrintDocumentAdapter.LayoutResultCallback?, extras: Bundle?) {
            if (callback == null) return
            if (cancellationSignal?.isCanceled == true) { callback.onLayoutCancelled(); return }
            val info = PrintDocumentInfo.Builder(name)
                .setContentType(PrintDocumentInfo.CONTENT_TYPE_DOCUMENT)
                .setPageCount(if (pages > 0) pages else PrintDocumentInfo.PAGE_COUNT_UNKNOWN)
                .build()
            callback.onLayoutFinished(info, oldAttributes == null)
        }
        override fun onWrite(pages: Array<out PageRange>?, destination: ParcelFileDescriptor?, cancellationSignal: CancellationSignal?, callback: PrintDocumentAdapter.WriteResultCallback?) {
            if (callback == null) return
            if (destination == null) { callback.onWriteFailed("no file"); return }
            try {
                FileInputStream(f).use { i -> FileOutputStream(destination.fileDescriptor).use { o -> i.copyTo(o) } }
                if (cancellationSignal?.isCanceled == true) callback.onWriteCancelled()
                else callback.onWriteFinished(arrayOf(PageRange.ALL_PAGES)) // Android itself keeps only the pages the shop chose
            } catch (e: Exception) { callback.onWriteFailed(e.message) }
        }
    }

    fun pageCount(pdf: File): Int = try {
        ParcelFileDescriptor.open(pdf, ParcelFileDescriptor.MODE_READ_ONLY).use { fd -> PdfRenderer(fd).use { it.pageCount } }
    } catch (e: Exception) { 0 }

    /** A photo (JPG / PNG / WEBP) as a one-page A4 PDF (landscape page for a wide photo), so it prints big and centred. */
    fun photoToPdf(src: File, out: File): Boolean {
        val bmp = loadBitmap(src, 2600) ?: return false
        val land = bmp.width > bmp.height
        val pw = if (land) 842 else 595; val ph = if (land) 595 else 842; val m = 18f
        val doc = PdfDocument()
        return try {
            val page = doc.startPage(PdfDocument.PageInfo.Builder(pw, ph, 1).create())
            val s = minOf((pw - 2 * m) / bmp.width, (ph - 2 * m) / bmp.height)
            val w = bmp.width * s; val h = bmp.height * s
            val l = ((pw - w) / 2).toInt(); val t = ((ph - h) / 2).toInt()
            page.canvas.drawBitmap(bmp, null, Rect(l, t, l + w.toInt(), t + h.toInt()), Paint(Paint.FILTER_BITMAP_FLAG))
            doc.finishPage(page)
            FileOutputStream(out).use { doc.writeTo(it) }
            true
        } catch (e: Exception) { false } finally { doc.close(); bmp.recycle() }
    }

    /** Opens Android's print screen. done(state): "queued", "done", "failed", "cancelled" (checked every 2 s for 20 min). */
    fun systemPrint(act: Activity, pdf: File, job: String, color: Boolean, duplex: Boolean, done: (String) -> Unit): Boolean {
        val pm = act.getSystemService(Context.PRINT_SERVICE) as? PrintManager ?: return false
        val b = PrintAttributes.Builder()
            .setColorMode(if (color) PrintAttributes.COLOR_MODE_COLOR else PrintAttributes.COLOR_MODE_MONOCHROME)
            .setMediaSize(PrintAttributes.MediaSize.ISO_A4)
        if (Build.VERSION.SDK_INT >= 23) b.setDuplexMode(if (duplex) PrintAttributes.DUPLEX_MODE_LONG_EDGE else PrintAttributes.DUPLEX_MODE_NONE)
        val pj: PrintJob = pm.print(job, FileAdapter(pdf, job, pageCount(pdf)), b.build())
        val h = Handler(Looper.getMainLooper()); val t0 = System.currentTimeMillis(); var told = ""
        val tick = object : Runnable {
            override fun run() {
                val st = try { when { pj.isCompleted -> "done"; pj.isFailed -> "failed"; pj.isCancelled -> "cancelled"; pj.isQueued || pj.isStarted || pj.isBlocked -> "queued"; else -> "" } } catch (e: Exception) { "" }
                if (st.isNotEmpty() && st != told) { told = st; done(st) }
                if (st != "done" && st != "failed" && st != "cancelled" && System.currentTimeMillis() - t0 < 20 * 60_000L) h.postDelayed(this, 2000)
            }
        }
        h.postDelayed(tick, 1500)
        return true
    }

    // ---------- 58 / 80 mm receipt printers ----------

    /** "1-3,5" → page numbers (1-based) inside 1..n. Empty = all pages. */
    fun pages(range: String, n: Int): List<Int> {
        if (range.isBlank()) return (1..n).toList()
        val out = LinkedHashSet<Int>()
        for (part in range.split(',')) {
            val p = part.trim(); if (p.isEmpty()) continue
            val ab = p.split('-').map { it.trim().toIntOrNull() }
            val a = ab.getOrNull(0) ?: continue; val z = if (ab.size > 1) (ab[1] ?: n) else a
            for (k in maxOf(1, a)..minOf(n, z)) out.add(k)
        }
        return if (out.isEmpty()) (1..n).toList() else out.toList()
    }

    private fun loadBitmap(src: File, maxSide: Int): Bitmap? = try {
        if (Build.VERSION.SDK_INT >= 28) { // turns the photo the right way up (camera rotation)
            ImageDecoder.decodeBitmap(ImageDecoder.createSource(src)) { dec, info, _ ->
                val big = maxOf(info.size.width, info.size.height)
                if (big > maxSide) { val s = maxSide.toDouble() / big; dec.setTargetSize(maxOf(1, (info.size.width * s).toInt()), maxOf(1, (info.size.height * s).toInt())) }
                dec.allocator = ImageDecoder.ALLOCATOR_SOFTWARE
            }
        } else {
            val o = BitmapFactory.Options().apply { inJustDecodeBounds = true }; BitmapFactory.decodeFile(src.path, o)
            var smp = 1; while (maxOf(o.outWidth, o.outHeight) / (smp * 2) >= maxSide) smp *= 2
            BitmapFactory.decodeFile(src.path, BitmapFactory.Options().apply { inSampleSize = smp })
        }
    } catch (e: Exception) { null }

    /** One page/photo as width-W black & white rows, then ESC/POS "GS v 0" picture bands. */
    private fun raster(bmp: Bitmap, photo: Boolean, thr: Int, out: ByteArrayOutputStream) {
        val w = bmp.width; val h = bmp.height; val px = IntArray(w * h); bmp.getPixels(px, 0, w, 0, 0, w, h)
        val lum = IntArray(w * h)
        for (i in px.indices) { val c = px[i]; val a = Color.alpha(c); lum[i] = if (a < 100) 255 else (Color.red(c) * 299 + Color.green(c) * 587 + Color.blue(c) * 114) / 1000 }
        val black = BooleanArray(w * h)
        if (photo) { // Floyd–Steinberg: grey shades become dot patterns, so faces and pictures look right
            for (y in 0 until h) for (x in 0 until w) {
                val i = y * w + x; val old = lum[i].coerceIn(0, 255); val nb = old < 128; black[i] = nb
                val err = old - (if (nb) 0 else 255)
                if (x + 1 < w) lum[i + 1] += err * 7 / 16
                if (y + 1 < h) { if (x > 0) lum[i + w - 1] += err * 3 / 16; lum[i + w] += err * 5 / 16; if (x + 1 < w) lum[i + w + 1] += err / 16 }
            }
        } else for (i in lum.indices) black[i] = lum[i] < thr
        val bw = (w + 7) / 8; val band = 24
        var y0 = 0
        while (y0 < h) {
            val bh = minOf(band, h - y0)
            out.write(byteArrayOf(0x1d, 0x76, 0x30, 0, (bw and 255).toByte(), (bw shr 8).toByte(), (bh and 255).toByte(), (bh shr 8).toByte()))
            val row = ByteArray(bw * bh)
            for (yy in 0 until bh) for (bx in 0 until bw) {
                var v = 0
                for (k in 0 until 8) { val x = bx * 8 + k; if (x < w && black[(y0 + yy) * w + x]) v = v or (0x80 shr k) }
                row[yy * bw + bx] = v.toByte()
            }
            out.write(row); y0 += bh
        }
    }

    /**
     * File (PDF or photo) → bytes for a receipt printer. width 58 → 384 dots, 80 → 576 dots.
     * dark 1..5 like the bill printer setting. Each page is followed by a little paper feed; each copy ends with a cut.
     * Returns null if the file could not be read. Pages are limited to 40 (a receipt roll is not for long documents).
     */
    fun thermalBytes(src: File, mime: String, width: Int, range: String, copies: Int, dark: Int, cut: Boolean): ByteArray? {
        val W = if (width == 58) 384 else 576
        val thr = when (dark.coerceIn(1, 5)) { 1 -> 140; 2 -> 160; 3 -> 185; 4 -> 205; else -> 220 }
        val one = ByteArrayOutputStream(); one.write(byteArrayOf(0x1b, 0x40))
        try {
            if (mime == "application/pdf") {
                ParcelFileDescriptor.open(src, ParcelFileDescriptor.MODE_READ_ONLY).use { fd ->
                    PdfRenderer(fd).use { r ->
                        for (n in pages(range, r.pageCount).take(40)) {
                            r.openPage(n - 1).use { pg ->
                                val h = maxOf(1, minOf(6000, (W.toLong() * pg.height / maxOf(1, pg.width)).toInt()))
                                val bmp = Bitmap.createBitmap(W, h, Bitmap.Config.ARGB_8888); bmp.eraseColor(Color.WHITE)
                                pg.render(bmp, null, null, PdfRenderer.Page.RENDER_MODE_FOR_PRINT)
                                raster(bmp, false, thr, one); bmp.recycle()
                            }
                            one.write(byteArrayOf(0x1b, 0x64, 3))
                        }
                    }
                }
            } else {
                val src0 = loadBitmap(src, 2400) ?: return null
                val h = maxOf(1, minOf(6000, (W.toLong() * src0.height / maxOf(1, src0.width)).toInt()))
                val bmp = Bitmap.createBitmap(W, h, Bitmap.Config.ARGB_8888); bmp.eraseColor(Color.WHITE)
                Canvas(bmp).drawBitmap(src0, null, Rect(0, 0, W, h), Paint(Paint.FILTER_BITMAP_FLAG))
                src0.recycle(); raster(bmp, true, thr, one); bmp.recycle()
            }
        } catch (e: Exception) { return null }
        if (cut) one.write(byteArrayOf(0x1b, 0x64, 5, 0x1d, 0x56, 0x01)) else one.write(byteArrayOf(0x1b, 0x64, 5))
        val b = one.toByteArray(); val n = copies.coerceIn(1, 10)
        val all = ByteArrayOutputStream(b.size * n); repeat(n) { all.write(b) }
        return all.toByteArray()
    }
}
