package com.rionoh.starband;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.view.View;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

// 별무리 원정대 — 웹 불러오기형 껍데기. 게임 내용은 HOME 주소에서 받아 오므로 게임을 고쳐도 앱을 다시 설치할 필요가 없다.
public class MainActivity extends Activity {
    private static final String HOME = "https://rionoh1234.github.io/-/play/";
    private static final String HOST = "rionoh1234.github.io";
    private static final String OFFLINE = "file:///android_asset/offline.html";
    private WebView web;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        web.setBackgroundColor(0xFF0A0D18);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        setContentView(web);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);       // 기기 저장(localStorage)
        s.setDatabaseEnabled(true);
        s.setUseWideViewPort(true);         // 페이지의 viewport 설정을 브라우저와 같게 따름
        s.setLoadWithOverviewMode(true);
        s.setTextZoom(100);                 // 시스템 글자 크기 설정이 게임 화면 배치를 흔들지 않게
        s.setSupportZoom(false);
        s.setMediaPlaybackRequiresUserGesture(false);

        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
                Uri u = req.getUrl();
                if (!req.isForMainFrame() || "file".equals(u.getScheme()) || HOST.equals(u.getHost())) return false;
                try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception e) { /* 열 앱이 없으면 무시 */ }
                return true;   // 게임 밖 주소는 기본 브라우저로
            }

            @Override
            public void onReceivedError(WebView view, WebResourceRequest req, WebResourceError err) {
                if (req.isForMainFrame() && !OFFLINE.equals(req.getUrl().toString())) view.loadUrl(OFFLINE);
            }
        });

        web.loadUrl(HOME);
    }

    // 뒤로 키: 열린 창(팝업)이 있으면 닫고, 없으면 앱을 끄지 않고 뒤로 보냄
    @Override
    public void onBackPressed() {
        web.evaluateJavascript(
            "(function(){try{var m=document.getElementById('modal');if(m&&!m.hidden&&typeof closeModal==='function'){closeModal();return 1}}catch(e){}return 0})()",
            v -> { if (!"1".equals(v)) moveTaskToBack(true); });
    }

    @Override
    protected void onPause() { super.onPause(); web.onPause(); }

    @Override
    protected void onResume() { super.onResume(); web.onResume(); }

    @Override
    protected void onDestroy() { web.destroy(); super.onDestroy(); }
}
