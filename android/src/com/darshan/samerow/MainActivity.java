package com.darshan.samerow;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.ResolveInfo;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.util.Log;
import android.view.View;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import androidx.credentials.Credential;
import androidx.credentials.CredentialManager;
import androidx.credentials.CredentialManagerCallback;
import androidx.credentials.GetCredentialRequest;
import androidx.credentials.GetCredentialResponse;
import androidx.credentials.exceptions.GetCredentialCancellationException;
import androidx.credentials.exceptions.GetCredentialException;
import androidx.credentials.exceptions.NoCredentialException;
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption;
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential;
import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import java.security.MessageDigest;
import java.util.Arrays;
import java.util.Collections;
import java.util.HashMap;
import java.util.Map;
import org.json.JSONObject;

/** Same Row: the web app, bundled inside, shown full screen. */
public class MainActivity extends Activity {
  private static final String HOST = "appassets.androidplatform.net"; // reserved by Google for apps' own files
  private static final String HOME = "https://" + HOST + "/index.html";
  private static final int PICK = 1;
  private static final long COVERS_MAX = 200L * 1024 * 1024;

  private WebView web;
  private String agent;
  private File covers;
  private ValueCallback<Uri[]> picking;
  private volatile String insets = "0,0";

  @Override protected void onCreate(Bundle state) {
    super.onCreate(state);
    covers = new File(getCacheDir(), "covers");
    covers.mkdirs();
    new Thread(this::prune).start();

    if (Build.VERSION.SDK_INT >= 29) getWindow().setNavigationBarContrastEnforced(false);
    web = new WebView(this);
    web.setBackgroundColor(getColor(R.color.bg));
    setContentView(web);
    bars(false, false);
    web.setOnApplyWindowInsetsListener((v, i) -> {
      float d = getResources().getDisplayMetrics().density;
      int nav = i.getStableInsetBottom(), all = i.getSystemWindowInsetBottom();
      boolean typing = all > nav; // the keyboard is up
      v.setPadding(0, 0, 0, 0);
      View root = findViewById(android.R.id.content);
      root.setPadding(0, 0, 0, typing ? all : 0);
      insets = Math.round(i.getSystemWindowInsetTop() / d) + "," + (typing ? 0 : Math.round(nav / d));
      web.evaluateJavascript("window.nativeInsets&&nativeInsets()", null);
      return i.consumeSystemWindowInsets();
    });

    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setAllowFileAccess(false);
    s.setTextZoom(Math.min(s.getTextZoom(), 120));
    agent = s.getUserAgentString();
    web.addJavascriptInterface(new Bridge(), "Android");
    web.setWebViewClient(new Client());
    web.setWebChromeClient(new WebChromeClient() {
      @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
        if (picking != null) picking.onReceiveValue(null);
        picking = cb;
        Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
        try { startActivityForResult(i, PICK); }
        catch (ActivityNotFoundException e) { picking = null; return false; }
        return true;
      }
    });
    web.loadUrl(HOME);
  }

  @Override protected void onActivityResult(int code, int result, Intent data) {
    if (code != PICK || picking == null) return;
    Uri u = result == RESULT_OK && data != null ? data.getData() : null;
    picking.onReceiveValue(u == null ? null : new Uri[] {u});
    picking = null;
  }

  /** Back closes what is open, then returns to Home, then leaves the app. */
  @Override public void onBackPressed() {
    web.evaluateJavascript(
        "(()=>{try{return phoneBack()}catch(e){return 0}})()",
        r -> { if (!"1".equals(r)) moveTaskToBack(true); });
  }

  @Override protected void onPause() { super.onPause(); web.onPause(); }
  @Override protected void onResume() { super.onResume(); web.onResume(); }
  @Override protected void onDestroy() { web.destroy(); super.onDestroy(); }

  @SuppressWarnings("deprecation")
  private void bars(boolean topDark, boolean bottomDark) {
    int f = View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION;
    if (!topDark) f |= View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
    if (!bottomDark) f |= View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
    getWindow().getDecorView().setSystemUiVisibility(f);
  }

  /** Google's own account sheet. The page gets a one-time proof of who signed in, never a password. */
  private void askGoogle(String clientId) {
    try {
      GetCredentialRequest ask = new GetCredentialRequest.Builder()
          .addCredentialOption(new GetSignInWithGoogleOption.Builder(clientId).build()).build();
      CredentialManager.create(this).getCredentialAsync(this, ask, null, this::runOnUiThread,
          new CredentialManagerCallback<GetCredentialResponse, GetCredentialException>() {
            @Override public void onResult(GetCredentialResponse r) {
              Credential c = r.getCredential();
              if (!GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL.equals(c.getType())) { tell(null, "GOOGLE_FAILED"); return; }
              try { tell(GoogleIdTokenCredential.createFrom(c.getData()).getIdToken(), null); }
              catch (RuntimeException e) { tell(null, "GOOGLE_FAILED"); }
            }
            @Override public void onError(GetCredentialException e) {
              String m = String.valueOf(e.getMessage());
              Log.w("SameRow", "Google sign-in: " + e.getType() + " " + m);
              // Google reports a wrong setup as a cancel with code 16
              tell(null, e instanceof GetCredentialCancellationException && !m.contains("[16]") ? "CANCELLED"
                  : e instanceof NoCredentialException ? "NO_GOOGLE" : "GOOGLE_FAILED");
            }
          });
    } catch (RuntimeException e) { Log.w("SameRow", "Google sign-in", e); tell(null, "GOOGLE_FAILED"); }
  }
  private void tell(String token, String error) {
    web.evaluateJavascript("googleDone(" + (token == null ? "null" : JSONObject.quote(token)) + "," + (error == null ? "null" : JSONObject.quote(error)) + ")", null);
  }

  private class Bridge {
    @JavascriptInterface public String insets() { return insets; }
    @JavascriptInterface public void bars(boolean top, boolean bottom) { runOnUiThread(() -> MainActivity.this.bars(top, bottom)); }
    @JavascriptInterface public void google(String clientId) { runOnUiThread(() -> askGoogle(clientId)); }
  }

  private class Client extends WebViewClient {
    @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
      if (HOST.equals(r.getUrl().getHost())) return false;
      if ("https".equals(r.getUrl().getScheme())) browse(r.getUrl());
      return true;
    }
    @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
      Uri u = r.getUrl();
      if (HOST.equals(u.getHost())) return asset(u.getPath());
      if ("https".equals(u.getScheme()) && "GET".equals(r.getMethod()) && isCover(u.getHost())) return cover(u.toString());
      return null;
    }
  }

  /** Opens links in the browser, even when an installed app would grab them. */
  private void browse(Uri u) {
    Intent i = new Intent(Intent.ACTION_VIEW, u).addCategory(Intent.CATEGORY_BROWSABLE);
    ResolveInfo b = getPackageManager().resolveActivity(new Intent(Intent.ACTION_VIEW, Uri.parse("https://example.com")).addCategory(Intent.CATEGORY_BROWSABLE), 0);
    if (b != null && !"android".equals(b.activityInfo.packageName)) i.setPackage(b.activityInfo.packageName);
    try { startActivity(i); }
    catch (ActivityNotFoundException e) { try { startActivity(i.setPackage(null)); } catch (ActivityNotFoundException none) { /* no browser */ } }
  }

  private WebResourceResponse asset(String path) {
    String p = path == null || path.equals("/") ? "index.html" : path.substring(1);
    String type = p.endsWith(".html") ? "text/html" : p.endsWith(".js") ? "text/javascript" : p.endsWith(".css") ? "text/css" : p.endsWith(".svg") ? "image/svg+xml" : p.endsWith(".png") ? "image/png" : p.endsWith(".woff2") ? "font/woff2" : "application/octet-stream";
    try { return new WebResourceResponse(type, "utf-8", getAssets().open(p)); }
    catch (IOException e) { return none(); }
  }

  private static WebResourceResponse none() {
    return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
  }

  private static boolean isCover(String h) {
    return h != null && (h.equals("images.metahub.space") || h.equals("live.metahub.space") || h.equals("static.tvmaze.com") || h.equals("upload.wikimedia.org") || h.endsWith(".mzstatic.com"));
  }

  /** Covers are kept on the phone, so the diary still looks right without internet. */
  private WebResourceResponse cover(String url) {
    try {
      StringBuilder n = new StringBuilder();
      for (byte b : MessageDigest.getInstance("SHA-256").digest(url.getBytes("UTF-8"))) n.append(String.format("%02x", b));
      Map<String, String> h = new HashMap<>();
      h.put("Access-Control-Allow-Origin", "*"); // lets the page trim the empty edges off title art
      h.put("Cache-Control", "max-age=31536000"); // reuse the picture already in memory instead of drawing it again
      return new WebResourceResponse("image/jpeg", null, 200, "OK", h, new Cover(url, agent, new File(covers, n.toString())));
    } catch (Exception e) { return none(); }
  }

  private void prune() {
    File[] all = covers.listFiles();
    if (all == null) return;
    Arrays.sort(all, (a, b) -> Long.compare(b.lastModified(), a.lastModified()));
    long sum = 0;
    for (File f : all) if ((sum += f.length()) > COVERS_MAX) f.delete();
  }
}
