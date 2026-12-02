plugins {
    id("com.android.application")
}

android {
    namespace = "com.rionoh.starband"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.rionoh.starband"
        minSdk = 24
        // 34: 안드로이드 15의 화면 끝까지 그리기 강제(35부터)를 피해 상태 표시줄 아래로 게임 화면이 들어가지 않게 함
        targetSdk = 34
        versionCode = 1
        versionName = "1.0"
    }

    signingConfigs {
        create("release") {
            // 설치본 위에 덮어 설치(업데이트)되려면 서명이 매번 같아야 해서 저장소에 둠(개인 배포용)
            storeFile = file("../starband.jks")
            storePassword = "starband"
            keyAlias = "starband"
            keyPassword = "starband"
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            signingConfig = signingConfigs.getByName("release")
        }
    }

    lint {
        checkReleaseBuilds = false
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}
