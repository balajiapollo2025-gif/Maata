package com.maataapp.app

import android.app.Activity
import android.content.Context
import android.webkit.WebView
import com.google.android.play.core.appupdate.AppUpdateManagerFactory
import com.google.android.play.core.appupdate.AppUpdateOptions
import com.google.android.play.core.install.InstallStateUpdatedListener
import com.google.android.play.core.install.model.AppUpdateType
import com.google.android.play.core.install.model.InstallStatus
import com.google.android.play.core.install.model.UpdateAvailability

/**
 * v523 Google Play "In-App Updates" — the same "Update available" box that WhatsApp / Claude show.
 * FLEXIBLE: Play downloads in the background while the person keeps using Maata, then the page shows "Restart".
 * Google's own box opens at most once a day per new version by itself; the page's Update button opens it any time.
 * The page hears everything through window.maataPlayUpd(kind, value): available · progress · ready · none · error.
 */
object StoreUpdate {
    private var listener: InstallStateUpdatedListener? = null
    private var lastCheck = 0L

    fun check(a: Activity, web: WebView?, force: Boolean) {
        if (!force && System.currentTimeMillis() - lastCheck < 3 * 3600_000L) return
        lastCheck = System.currentTimeMillis()
        val m = try { AppUpdateManagerFactory.create(a) } catch (_: Exception) { return }
        m.appUpdateInfo.addOnSuccessListener { info ->
            if (info.installStatus() == InstallStatus.DOWNLOADED) { js(web, "ready", ""); return@addOnSuccessListener }
            when (info.updateAvailability()) {
                UpdateAvailability.DEVELOPER_TRIGGERED_UPDATE_IN_PROGRESS -> {
                    if (info.isUpdateTypeAllowed(AppUpdateType.IMMEDIATE)) try { @Suppress("DEPRECATION") m.startUpdateFlowForResult(info, a, AppUpdateOptions.newBuilder(AppUpdateType.IMMEDIATE).build(), REQ) } catch (_: Exception) { }
                }
                UpdateAvailability.UPDATE_AVAILABLE -> {
                    val v = info.availableVersionCode()
                    js(web, "available", v.toString())
                    if (!info.isUpdateTypeAllowed(AppUpdateType.FLEXIBLE)) return@addOnSuccessListener
                    val p = a.getSharedPreferences("maata_upd", Context.MODE_PRIVATE)
                    if (!force && System.currentTimeMillis() - p.getLong("asked_$v", 0L) < 24 * 3600_000L) return@addOnSuccessListener
                    p.edit().putLong("asked_$v", System.currentTimeMillis()).apply()
                    if (listener == null) {
                        val l = InstallStateUpdatedListener { st ->
                            when (st.installStatus()) {
                                InstallStatus.DOWNLOADING -> { val t = st.totalBytesToDownload(); if (t > 0) js(web, "progress", (st.bytesDownloaded() * 100 / t).toString()) }
                                InstallStatus.DOWNLOADED -> js(web, "ready", "")
                                InstallStatus.FAILED -> js(web, "error", st.installErrorCode().toString())
                                InstallStatus.CANCELED -> js(web, "available", v.toString())
                                else -> { }
                            }
                        }
                        listener = l; m.registerListener(l)
                    }
                    try { @Suppress("DEPRECATION") m.startUpdateFlowForResult(info, a, AppUpdateOptions.newBuilder(AppUpdateType.FLEXIBLE).build(), REQ) } catch (_: Exception) { }
                }
                else -> js(web, "none", "")
            }
        }
    }

    /** "Restart": Play installs the downloaded update and opens Maata again. */
    fun complete(a: Activity) { try { AppUpdateManagerFactory.create(a).completeUpdate() } catch (_: Exception) { } }

    private fun js(w: WebView?, k: String, v: String) { w?.post { try { w.evaluateJavascript("window.maataPlayUpd&&window.maataPlayUpd('$k','$v')", null) } catch (_: Exception) { } } }
    private const val REQ = 4711
}
