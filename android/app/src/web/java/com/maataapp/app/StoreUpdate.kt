package com.maataapp.app

import android.app.Activity
import android.webkit.WebView

/** The maataapp.com version updates itself from the website (see MainActivity autoUpdate) — nothing to do here. */
object StoreUpdate {
    @Suppress("UNUSED_PARAMETER") fun check(a: Activity, web: WebView?, force: Boolean) { }
    @Suppress("UNUSED_PARAMETER") fun complete(a: Activity) { }
}
