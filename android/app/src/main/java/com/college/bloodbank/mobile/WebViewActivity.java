package com.college.bloodbank.mobile;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.webkit.CookieManager;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.ProgressBar;
import android.widget.TextView;

/**
 * Displays the responsive Blood Bank web app. JS, DOM storage and cookies are
 * required because login, CSRF and dashboard data all use same-origin requests.
 */
public class WebViewActivity extends Activity {

    private WebView webView;
    private ProgressBar progressBar;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_webview);

        String title = getIntent().getStringExtra("title");
        String url = getIntent().getStringExtra("url");
        if (url == null || url.isEmpty()) {
            url = getString(R.string.backend_base_url);
        }
        if (title == null || title.isEmpty()) {
            title = getString(R.string.web_title);
        }

        TextView webTitle = findViewById(R.id.webTitle);
        webTitle.setText(title);

        progressBar = findViewById(R.id.progressBar);
        Button home = findViewById(R.id.btnHome);
        home.setOnClickListener(v -> finish());

        webView = findViewById(R.id.webView);
        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setLoadWithOverviewMode(true);
        settings.setUseWideViewPort(true);
        settings.setCacheMode(WebSettings.LOAD_NO_CACHE);

        CookieManager cookies = CookieManager.getInstance();
        cookies.setAcceptCookie(true);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
            cookies.setAcceptThirdPartyCookies(webView, true);
        }

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public void onPageStarted(WebView view, String pageUrl, android.graphics.Bitmap favicon) {
                progressBar.setVisibility(View.VISIBLE);
                super.onPageStarted(view, pageUrl, favicon);
            }

            @Override
            public void onPageFinished(WebView view, String pageUrl) {
                progressBar.setVisibility(View.GONE);
                super.onPageFinished(view, pageUrl);
            }

            @Override
            public void onReceivedError(WebView view, WebResourceRequest request,
                                        WebResourceError error) {
                if (request.isForMainFrame()) {
                    showServerError(view);
                }
            }

            @Override
            public void onReceivedError(WebView view, int errorCode, String description,
                                        String failingUrl) {
                showServerError(view);
            }
        });

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onProgressChanged(WebView view, int newProgress) {
                progressBar.setProgress(newProgress);
                progressBar.setVisibility(newProgress == 100 ? View.GONE : View.VISIBLE);
                super.onProgressChanged(view, newProgress);
            }
        });

        webView.loadUrl(url);
    }

    private void showServerError(WebView view) {
        progressBar.setVisibility(View.GONE);
        String message = getString(R.string.web_error_body, getString(R.string.backend_base_url));
        String html = "<!doctype html><html><head><meta name='viewport' "
                + "content='width=device-width,initial-scale=1'>"
                + "<style>body{font-family:sans-serif;background:#F5F5F5;color:#212121;"
                + "padding:24px;text-align:center}h1{color:#C62828;font-size:20px}"
                + "p{font-size:14px;line-height:1.5}</style></head><body>"
                + "<h1>" + getString(R.string.web_error_title) + "</h1>"
                + "<p>" + message + "</p></body></html>";
        view.loadDataWithBaseURL(getString(R.string.backend_base_url), html,
                "text/html", "UTF-8", null);
    }

    @Override
    public void onBackPressed() {
        if (webView.canGoBack()) {
            webView.goBack();
        } else {
            super.onBackPressed();
        }
    }

    @Override
    protected void onDestroy() {
        if (webView != null) {
            webView.destroy();
        }
        super.onDestroy();
    }
}
