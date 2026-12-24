# ProGuard rules for SecureVault.
# Release builds keep shrinking off, so these rules are only here for
# future use if minify is turned on.

# Keep the JavaScript bridge methods reachable from WebView.
-keepclassmembers class com.suman.securevault.MainActivity$Bridge {
    @android.webkit.JavascriptInterface <methods>;
}
