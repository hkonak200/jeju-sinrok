# 제주신록 안드로이드 앱 서명 키 만들기 (한 번만) — 자바(JDK 17)의 keytool이 필요합니다.
#   자바가 없으면:  winget install Microsoft.OpenJDK.17   (설치 후 PowerShell을 새로 여세요)
#
# 하는 일
#  1) android/keys/sinrok-release.jks 를 만듭니다 (.gitignore로 GitHub에 올라가지 않음)
#  2) 비밀번호는 이 창에서 내가 직접 입력합니다 (화면 · 파일 어디에도 남기지 않음)
#  3) GitHub 저장소 Secrets 4개를 gh 명령으로 넣을지 묻습니다 (비밀번호는 다시 직접 입력)
#
# 실행:  powershell -ExecutionPolicy Bypass -File tools\make-android-key.ps1
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
$dir = Join-Path $root 'android\keys'
$jks = Join-Path $dir 'sinrok-release.jks'
$alias = 'sinrok'

if (-not (Get-Command keytool -ErrorAction SilentlyContinue)) {
  Write-Host "keytool이 없어요. 먼저  winget install Microsoft.OpenJDK.17  로 자바를 설치하고 PowerShell을 새로 열어 주세요." -ForegroundColor Yellow
  exit 1
}
if (Test-Path $jks) {
  Write-Host "이미 키가 있어요: $jks  (같은 키로 계속 서명해야 앱 업데이트가 됩니다. 지우지 마세요.)" -ForegroundColor Yellow
} else {
  New-Item -ItemType Directory -Force $dir | Out-Null
  Write-Host "서명 키를 만듭니다. keytool이 비밀번호(6자 이상)와 이름 등을 물으면 직접 입력하세요." -ForegroundColor Cyan
  & keytool -genkeypair -v -keystore $jks -alias $alias -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Jeju Sinrok, O=Jeju Sinrok, C=KR"
  if ($LASTEXITCODE -ne 0) { exit 1 }
}
Write-Host "`n키 파일: $jks  (별칭: $alias)" -ForegroundColor Green
Write-Host "이 파일과 비밀번호를 잃으면 같은 앱으로 업데이트할 수 없어요. USB 등 안전한 곳에 따로 보관하세요.`n"

$ans = Read-Host "GitHub 저장소 Secrets에 지금 넣을까요? (y/n)"
if ($ans -ne 'y') { Write-Host "나중에 저장소 Settings → Secrets and variables → Actions 에서 넣어도 됩니다."; exit 0 }
if (-not (Get-Command gh -ErrorAction SilentlyContinue)) { Write-Host "gh(GitHub CLI)가 없어요. 웹에서 직접 넣어 주세요."; exit 1 }

Push-Location $root
try {
  [Convert]::ToBase64String([IO.File]::ReadAllBytes($jks)) | gh secret set ANDROID_KEYSTORE_BASE64
  $alias | gh secret set ANDROID_KEY_ALIAS
  Write-Host "키 저장소 비밀번호를 입력하세요 (화면에 보이지 않음)"
  gh secret set ANDROID_KEYSTORE_PASSWORD
  Write-Host "키 비밀번호를 입력하세요 (따로 정하지 않았다면 위와 같음)"
  gh secret set ANDROID_KEY_PASSWORD
  Write-Host "완료! 이제 Actions에서 '안드로이드 APK 만들기'를 실행하면 서명된 release APK도 함께 나와요." -ForegroundColor Green
} finally { Pop-Location }
