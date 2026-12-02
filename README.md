# 별무리 원정대 — 안드로이드 앱 껍데기

게임(https://rionoh1234.github.io/-/play/)을 전체 화면 WebView로 여는 앱. 게임 내용은 웹에서 불러오므로 게임을 고쳐도 앱은 다시 만들 필요가 없다.

- 이 브랜치(`apk`)에 올리면 GitHub Actions가 APK를 만들어 릴리스 `apk`에 `starband.apk`로 올린다.
- 받기: https://github.com/rionoh1234/-/releases/download/apk/starband.apk
- 앱 자체(아이콘·이름·주소)를 바꿀 때만 `versionCode`를 올리고 다시 올린다. 서명 키(`starband.jks`)를 바꾸면 덮어 설치가 안 된다.
