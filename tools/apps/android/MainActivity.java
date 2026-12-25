package io.github.treyblade.keepitlit;
import android.app.Activity; import android.content.Intent; import android.graphics.Color; import android.net.Uri; import android.os.*; import android.view.*; import android.webkit.*; import java.io.*; import java.util.*;
/** Plays the copy of the game packed inside the app. Nothing is downloaded. */
public class MainActivity extends Activity {
  static final String HOST = "keepitlit.game"; WebView w;
  @Override public void onCreate(Bundle b) {
    super.onCreate(b); getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    if (Build.VERSION.SDK_INT >= 28) { WindowManager.LayoutParams p = getWindow().getAttributes(); p.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES; getWindow().setAttributes(p); }
    w = new WebView(this); w.setBackgroundColor(Color.BLACK); w.setOverScrollMode(View.OVER_SCROLL_NEVER); setContentView(w); WebSettings s = w.getSettings(); s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setMediaPlaybackRequiresUserGesture(false); s.setAllowFileAccess(false); s.setAllowContentAccess(false); s.setTextZoom(100); s.setUserAgentString(s.getUserAgentString() + " KeepItLitApp");
    w.setWebViewClient(new WebViewClient() {
      @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest q) {
        Uri u = q.getUrl(); if (!HOST.equals(u.getHost())) return null; String p = u.getPath(); if (p == null || p.equals("/")) p = "/index.html";
        try { return new WebResourceResponse(mime(p), null, 200, "OK", new HashMap<String, String>(), getAssets().open("www" + p)); } catch (IOException e) { return new WebResourceResponse("text/plain", null, 404, "Not Found", new HashMap<String, String>(), new ByteArrayInputStream(new byte[0])); } }
      @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest q) { if (HOST.equals(q.getUrl().getHost())) return false; try { startActivity(new Intent(Intent.ACTION_VIEW, q.getUrl())); } catch (Exception e) { } return true; }
    });
    w.loadUrl("https://" + HOST + "/index.html");
  }
  static String mime(String p) { String e = p.substring(p.lastIndexOf('.') + 1); switch (e) { case "html": return "text/html"; case "js": return "text/javascript"; case "json": case "gltf": case "webmanifest": return "application/json"; case "png": return "image/png"; case "jpg": return "image/jpeg"; case "ttf": return "font/ttf"; default: return "application/octet-stream"; } }
  void full() { getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION); }
  @Override public void onWindowFocusChanged(boolean f) { super.onWindowFocusChanged(f); if (f) full(); }
  @Override protected void onPause() { super.onPause(); w.onPause(); w.pauseTimers(); }
  @Override protected void onResume() { super.onResume(); w.resumeTimers(); w.onResume(); full(); }
  @Override public void onBackPressed() { if (w.canGoBack()) w.goBack(); else super.onBackPressed(); }
}
