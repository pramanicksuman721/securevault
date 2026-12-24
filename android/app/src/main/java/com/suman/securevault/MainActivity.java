package com.suman.securevault;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.content.res.Configuration;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;

import org.json.JSONObject;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

/**
 * SecureVault Android shell.
 *
 * The whole web app (HTML, CSS, JS, fonts) is bundled in assets/www and served
 * to the WebView from a local https origin. The app has no INTERNET permission,
 * so nothing can leave the phone.
 */
public class MainActivity extends Activity {

    static final String APP_HOST = "appassets.androidplatform.net";
    static final String START_URL = "https://" + APP_HOST + "/assets/www/index.html";

    private static final String ASSET_ROOT = "www/";
    private static final String PATH_PREFIX = "/assets/www/";
    private static final int BACKGROUND_COLOR = Color.parseColor("#070b1a");

    private static final int FILE_CHOOSER_REQUEST = 1001;
    private static final int SAVE_BACKUP_REQUEST = 1002;

    private WebView webView;
    private ValueCallback<Uri[]> filePathCallback;
    private String pendingBackupContent;
    private String pendingBackupName;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        // Keep vault content out of screenshots and the recent-apps preview.
        getWindow().setFlags(
                WindowManager.LayoutParams.FLAG_SECURE,
                WindowManager.LayoutParams.FLAG_SECURE);
        getWindow().setStatusBarColor(BACKGROUND_COLOR);
        getWindow().setNavigationBarColor(BACKGROUND_COLOR);

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(BACKGROUND_COLOR);
        root.setLayoutParams(new ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT));

        webView = new WebView(this);
        webView.setBackgroundColor(BACKGROUND_COLOR);
        webView.setOverScrollMode(View.OVER_SCROLL_NEVER);
        webView.setVerticalScrollBarEnabled(false);
        webView.setHorizontalScrollBarEnabled(false);
        root.addView(webView, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT));
        setContentView(root);

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        // No file:// access. Content access stays on only so the system file
        // picker can hand an imported backup (content:// Uri) to the page; the
        // page's CSP and shouldOverrideUrlLoading block every other use.
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(true);
        settings.setAllowFileAccessFromFileURLs(false);
        settings.setAllowUniversalAccessFromFileURLs(false);
        settings.setSupportZoom(false);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);
        settings.setTextZoom(100);
        settings.setMediaPlaybackRequiresUserGesture(true);
        settings.setCacheMode(WebSettings.LOAD_NO_CACHE);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);

        webView.addJavascriptInterface(new Bridge(), "SecureVaultAndroid");

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback,
                                             FileChooserParams params) {
                if (filePathCallback != null) {
                    filePathCallback.onReceiveValue(null);
                    filePathCallback = null;
                }
                filePathCallback = callback;
                Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                intent.addCategory(Intent.CATEGORY_OPENABLE);
                // Any file type: a backup may be .json or .svault with no
                // registered MIME type. The page validates the content.
                intent.setType("*/*");
                try {
                    startActivityForResult(intent, FILE_CHOOSER_REQUEST);
                    return true;
                } catch (ActivityNotFoundException e) {
                    filePathCallback = null;
                    return false;
                }
            }
        });

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri url = request.getUrl();
                if (url == null || !APP_HOST.equals(url.getHost())) {
                    return null;
                }
                String path = url.getPath();
                if (path == null || !path.startsWith(PATH_PREFIX)) {
                    return notFound();
                }
                return serveAsset(path.substring(PATH_PREFIX.length()));
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri url = request.getUrl();
                if (url == null) {
                    return true;
                }
                if (APP_HOST.equals(url.getHost())) {
                    return false;
                }
                // Saved website links open in the phone browser, never inside
                // the app. The browser is a separate app with its own network.
                String scheme = url.getScheme();
                if ("http".equals(scheme) || "https".equals(scheme)) {
                    try {
                        startActivity(new Intent(Intent.ACTION_VIEW, url));
                    } catch (ActivityNotFoundException ignored) {
                        // Nothing can open the link; stay in the app.
                    }
                }
                return true;
            }
        });

        webView.loadUrl(START_URL);
    }

    /* ------------------------------------------------------------------ */
    /* Local asset server                                                  */
    /* ------------------------------------------------------------------ */

    private WebResourceResponse serveAsset(String relativePath) {
        String path = relativePath == null ? "" : relativePath;
        if (path.isEmpty() || path.endsWith("/")) {
            path = path + "index.html";
        }
        if (path.contains("..")) {
            return notFound();
        }

        try {
            InputStream stream = getAssets().open(ASSET_ROOT + path);
            String mime = mimeTypeFor(path);
            Map<String, String> headers = new HashMap<>();
            headers.put("Cache-Control", "no-cache");
            headers.put("X-Content-Type-Options", "nosniff");
            boolean isText = mime.startsWith("text/")
                    || mime.equals("application/json")
                    || mime.equals("image/svg+xml");
            return new WebResourceResponse(mime, isText ? "utf-8" : null, 200, "OK", headers, stream);
        } catch (IOException e) {
            return notFound();
        }
    }

    private static WebResourceResponse notFound() {
        byte[] body = "Not found".getBytes(StandardCharsets.UTF_8);
        Map<String, String> headers = new HashMap<>();
        headers.put("Cache-Control", "no-cache");
        return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", headers,
                new ByteArrayInputStream(body));
    }

    private static String mimeTypeFor(String path) {
        String lower = path.toLowerCase(Locale.US);
        if (lower.endsWith(".html") || lower.endsWith(".htm")) return "text/html";
        if (lower.endsWith(".css")) return "text/css";
        if (lower.endsWith(".js") || lower.endsWith(".mjs")) return "text/javascript";
        if (lower.endsWith(".json") || lower.endsWith(".webmanifest")) return "application/json";
        if (lower.endsWith(".svg")) return "image/svg+xml";
        if (lower.endsWith(".png")) return "image/png";
        if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
        if (lower.endsWith(".ico")) return "image/x-icon";
        if (lower.endsWith(".woff2")) return "font/woff2";
        if (lower.endsWith(".woff")) return "font/woff";
        if (lower.endsWith(".ttf")) return "font/ttf";
        return "application/octet-stream";
    }

    /* ------------------------------------------------------------------ */
    /* JavaScript bridge: backup export and clipboard                      */
    /* ------------------------------------------------------------------ */

    private final class Bridge {

        /** Called from js/app.js as SecureVaultAndroid.saveBackup(name, json). */
        @JavascriptInterface
        public void saveBackup(final String filename, final String content) {
            runOnUiThread(() -> {
                if (content == null) {
                    notifyBackupResult(false, "Could not create the backup file.");
                    return;
                }
                pendingBackupContent = content;
                pendingBackupName = (filename == null || filename.isEmpty())
                        ? "securevault-backup.json" : filename;

                Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT);
                intent.addCategory(Intent.CATEGORY_OPENABLE);
                intent.setType("application/json");
                intent.putExtra(Intent.EXTRA_TITLE, pendingBackupName);
                try {
                    startActivityForResult(intent, SAVE_BACKUP_REQUEST);
                } catch (ActivityNotFoundException e) {
                    pendingBackupContent = null;
                    notifyBackupResult(false, "No file manager is available to save the backup.");
                }
            });
        }

        /** Called from js/app.js as SecureVaultAndroid.copyText(text). */
        @JavascriptInterface
        public void copyText(final String text) {
            if (text == null) return;
            runOnUiThread(() -> {
                ClipboardManager clipboard =
                        (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
                if (clipboard != null) {
                    clipboard.setPrimaryClip(ClipData.newPlainText("SecureVault", text));
                }
            });
        }

        /** Clears the clipboard only when it still holds the copied value. */
        @JavascriptInterface
        public void clearClipboardIf(final String expected) {
            if (expected == null) return;
            runOnUiThread(() -> {
                ClipboardManager clipboard =
                        (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
                if (clipboard == null || !clipboard.hasPrimaryClip()) return;
                ClipData clip = clipboard.getPrimaryClip();
                if (clip == null || clip.getItemCount() == 0) return;
                CharSequence current = clip.getItemAt(0).coerceToText(MainActivity.this);
                if (current != null && expected.equals(current.toString())) {
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                        clipboard.clearPrimaryClip();
                    } else {
                        clipboard.setPrimaryClip(ClipData.newPlainText("", ""));
                    }
                }
            });
        }
    }

    private void notifyBackupResult(boolean ok, String message) {
        if (webView == null) return;
        String js = "window.SecureVaultNative && window.SecureVaultNative.backupResult("
                + ok + ", " + JSONObject.quote(message) + ");";
        webView.evaluateJavascript(js, null);
    }

    /* ------------------------------------------------------------------ */
    /* Activity results and lifecycle                                      */
    /* ------------------------------------------------------------------ */

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);

        if (requestCode == FILE_CHOOSER_REQUEST) {
            if (filePathCallback == null) return;
            Uri[] result = null;
            if (resultCode == RESULT_OK && data != null && data.getData() != null) {
                result = new Uri[]{data.getData()};
            }
            filePathCallback.onReceiveValue(result);
            filePathCallback = null;
            return;
        }

        if (requestCode == SAVE_BACKUP_REQUEST) {
            Uri target = (resultCode == RESULT_OK && data != null) ? data.getData() : null;
            String content = pendingBackupContent;
            pendingBackupContent = null;
            pendingBackupName = null;
            if (target == null || content == null) {
                notifyBackupResult(false, "Backup not saved.");
                return;
            }
            try (OutputStream out = getContentResolver().openOutputStream(target, "wt")) {
                if (out == null) throw new IOException("No output stream");
                out.write(content.getBytes(StandardCharsets.UTF_8));
                out.flush();
                notifyBackupResult(true, "Encrypted backup saved.");
            } catch (IOException e) {
                Toast.makeText(this, "Could not save the backup file.", Toast.LENGTH_LONG).show();
                notifyBackupResult(false, "Could not save the backup file.");
            }
        }
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (webView != null) {
            webView.onResume();
            // Timers do not run while the app is in the background. Ask the
            // page to lock the vault now if the auto-lock time has passed.
            webView.evaluateJavascript(
                    "window.SecureVaultNative && window.SecureVaultNative.checkIdle();", null);
        }
    }

    @Override
    protected void onPause() {
        if (webView != null) {
            webView.onPause();
        }
        super.onPause();
    }

    @Override
    protected void onDestroy() {
        if (webView != null) {
            webView.removeJavascriptInterface("SecureVaultAndroid");
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }

    @Override
    public void onConfigurationChanged(Configuration newConfig) {
        super.onConfigurationChanged(newConfig);
        if (webView != null) {
            webView.requestLayout();
        }
    }

    @Override
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) {
            webView.goBack();
            return;
        }
        super.onBackPressed();
    }
}
