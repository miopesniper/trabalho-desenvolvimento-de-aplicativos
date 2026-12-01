# gera o apk de release
# o build é feito numa cópia em C:\dev\b porque o caminho do projeto é muito longo
# e o windows não deixa passar de 260 caracteres
# uso: powershell -ExecutionPolicy Bypass -File scripts\build-apk.ps1

param(
  [string]$BuildDir = 'C:\dev\b',
  [string]$CmakeVersion = '3.31.6',
  [string]$Architectures = 'arm64-v8a,x86_64'
)

$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
$src = Join-Path $root 'app'
$sdk = if ($env:ANDROID_HOME) { $env:ANDROID_HOME } else { "$env:LOCALAPPDATA\Android\Sdk" }

if (-not $env:JAVA_HOME) { $env:JAVA_HOME = 'C:\Program Files\Java\jdk-17' }
$env:ANDROID_HOME = $sdk
$env:Path = "C:\Program Files\nodejs;" + $env:Path

if (-not (Test-Path "$sdk\cmake\$CmakeVersion")) {
  throw "Instale o CMake $CmakeVersion pelo SDK Manager do Android Studio"
}

Write-Host 'Copiando o projeto...'
robocopy $src $BuildDir /MIR /XD "$src\android" "$src\.expo" "$BuildDir\android" /NFL /NDL /NJH /NJS /NP /MT:4 | Out-Null
if ($LASTEXITCODE -ge 8) { throw "Erro no robocopy ($LASTEXITCODE)" }

Write-Host 'expo prebuild...'
Push-Location $BuildDir
npx expo prebuild -p android --no-install
if ($LASTEXITCODE -ne 0) { Pop-Location; throw 'Erro no prebuild' }

# cmake novo (o ninja antigo do 3.22 não aceita caminho longo)
$esc = { param($p) $p -replace '\\', '\\' -replace ':', '\:' }
Set-Content 'android\local.properties' -Encoding ascii -Value @(
  "sdk.dir=$(& $esc $sdk)"
  "cmake.dir=$(& $esc "$sdk\cmake\$CmakeVersion")"
)

Write-Host 'Compilando...'
$env:NODE_ENV = 'production'
Push-Location android
.\gradlew.bat assembleRelease --max-workers=2 '-Dorg.gradle.jvmargs=-Xmx2g' "-PreactNativeArchitectures=$Architectures" --console=plain
$ok = $LASTEXITCODE -eq 0
Pop-Location; Pop-Location
if (-not $ok) { throw 'Erro no build do gradle' }

$apk = Join-Path $root 'EventFlow.apk'
Copy-Item "$BuildDir\android\app\build\outputs\apk\release\app-release.apk" $apk -Force
Write-Host "APK gerado: $apk"
