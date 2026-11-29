$ErrorActionPreference = 'Stop'

$env:JAVA_HOME = 'C:\tools\jdk-17.0.21.1+2'
$env:PATH = "$env:JAVA_HOME\bin;C:\tools\gradle-8.7\bin;$env:PATH"
$env:ANDROID_HOME = 'C:\tools\android-sdk'
$env:ANDROID_SDK_ROOT = $env:ANDROID_HOME

$projectRoot = Split-Path -Parent $PSScriptRoot
Push-Location (Join-Path $projectRoot 'android')
try {
    & gradle.bat assembleDebug
    if ($LASTEXITCODE -ne 0) { throw "Android build failed: $LASTEXITCODE" }
} finally {
    Pop-Location
}

$source = Join-Path $projectRoot 'android\app\build\outputs\apk\debug\app-debug.apk'
$outputDir = Join-Path $projectRoot 'apk'
New-Item -ItemType Directory -Force -Path $outputDir | Out-Null
$destination = Join-Path $outputDir 'LifeLineBloodBank.apk'
Copy-Item -Force $source $destination
Write-Output "APK built: $destination"
