$ErrorActionPreference = "Stop"

$jdkRoot = "$env:LOCALAPPDATA\Programs\jdk-17"
$javaExe = Get-ChildItem -Path $jdkRoot -Filter "java.exe" -Recurse -ErrorAction SilentlyContinue | Select-Object -First 1
if (-not $javaExe) {
    throw "JDK 17 not found under $jdkRoot"
}

$env:JAVA_HOME = Split-Path -Parent (Split-Path -Parent $javaExe.FullName)
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
$env:Path = "$env:JAVA_HOME\bin;$env:Path"

Set-Location $PSScriptRoot
.\gradlew.bat assembleDebug --no-daemon
Write-Host "APK ready at: $PSScriptRoot\app\build\outputs\apk\debug\app-debug.apk"
