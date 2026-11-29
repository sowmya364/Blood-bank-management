package com.college.bloodbank.mobile;

import android.app.Activity;
import android.content.Intent;
import android.os.Bundle;
import android.widget.Button;
import android.widget.TextView;

import java.net.HttpURLConnection;
import java.net.URL;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * Native shell for the Blood Bank app. It checks that the Spring Boot server
 * is reachable and launches the tested web UI inside a WebView.
 */
public class MainActivity extends Activity {

    private String baseUrl;
    private TextView statusText;
    private final ExecutorService executor = Executors.newSingleThreadExecutor();

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_main);

        baseUrl = getString(R.string.backend_base_url).replaceAll("/+$", "");
        statusText = findViewById(R.id.statusText);
        statusText.setText(getString(R.string.status_checking, baseUrl));

        TextView backendHint = findViewById(R.id.backendHint);
        backendHint.setText(getString(R.string.backend_hint, baseUrl));

        bind(R.id.btnAdmin, getString(R.string.admin_portal), "/login.html");
        bind(R.id.btnDonor, getString(R.string.donor_portal), "/login.html");
        bind(R.id.btnHospital, getString(R.string.hospital_portal), "/login.html");
        bind(R.id.btnRegisterDonor, getString(R.string.register_donor), "/register.html");
        bind(R.id.btnRegisterHospital, getString(R.string.register_hospital), "/register.html");

        checkServer();
    }

    private void bind(int buttonId, String title, String path) {
        Button button = findViewById(buttonId);
        button.setOnClickListener(v -> openWeb(title, baseUrl + path));
    }

    private void openWeb(String title, String url) {
        Intent intent = new Intent(this, WebViewActivity.class);
        intent.putExtra("title", title);
        intent.putExtra("url", url);
        startActivity(intent);
    }

    private void checkServer() {
        executor.execute(() -> {
            boolean online = false;
            HttpURLConnection connection = null;
            try {
                URL url = new URL(baseUrl + "/api/public/blood-groups");
                connection = (HttpURLConnection) url.openConnection();
                connection.setConnectTimeout(2500);
                connection.setReadTimeout(2500);
                connection.setRequestMethod("GET");
                int code = connection.getResponseCode();
                online = code >= 200 && code < 300;
            } catch (Exception ignored) {
                online = false;
            } finally {
                if (connection != null) {
                    connection.disconnect();
                }
            }
            final boolean reachable = online;
            runOnUiThread(() -> statusText.setText(getString(
                    reachable ? R.string.status_online : R.string.status_offline)));
        });
    }

    @Override
    protected void onDestroy() {
        executor.shutdownNow();
        super.onDestroy();
    }
}
