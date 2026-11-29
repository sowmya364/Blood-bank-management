# LifeLine Blood Bank Android app

This module packages the tested Spring Boot web app as an installable Android APK.

## Architecture
- `MainActivity` is a native shell: branding, server availability check and role/register navigation.
- `WebViewActivity` renders the real web UI with JavaScript, DOM storage and cookies enabled, so the existing login, CSRF, session and dashboard flows work unchanged.
- The backend URL is defined once in `app/src/main/res/values/strings.xml` as `backend_base_url`.

## Backend URL
The current value is `http://localhost:8080`. This is correct for an Android emulator: `localhost` in the emulator maps to the host PC running Spring Boot. On a physical phone, `localhost` means the phone itself, so change this value to your PC's LAN address, for example `http://192.168.1.10:8080`, rebuild, and make sure Windows Firewall allows port 8080.

The Spring Boot app and MySQL must be running before using the APK.

## Build
From this folder:

```powershell
$env:JAVA_HOME = 'C:\tools\jdk-17.0.21.1+2'
$env:PATH = "$env:JAVA_HOME\bin;C:\tools\gradle-8.7\bin;$env:PATH"
$env:ANDROID_SDK_ROOT = 'C:\tools\android-sdk'
$env:ANDROID_HOME = $env:ANDROID_SDK_ROOT
gradle.bat assembleDebug
```

The installable APK is written to `app\build\outputs\apk\debug\app-debug.apk`.

## Install
With an emulator running or a phone connected with USB debugging:

```powershell
C:\tools\android-sdk\platform-tools\adb.exe install -r app\build\outputs\apk\debug\app-debug.apk
```
