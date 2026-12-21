# 제주신록 안드로이드 앱 (APK)

배포된 웹 주소를 그대로 앱 화면으로 보여 주는 앱이에요. 서버와 DB(Supabase)는 웹과 똑같이 쓰고, 웹을 다시 배포하면 앱에도 바로 반영돼요(앱을 새로 깔 필요 없음).

- 앱 이름: **제주신록** · 아이콘: 붉은 神錄 인장 (웹 `img/icon-512.png`)
- 처음 여는 주소: 7차 (`gradle.properties`의 `startUrl`)
- 위치 권한(가까운 신당 거리) · 진동 · 효과음 · 로그인 유지 지원, 바깥 링크는 휴대폰 브라우저로 열림

## 휴대폰으로 바로 받기
<img src="qr-download.png" alt="제주신록 앱 받기 QR코드" width="260">

- 받는 주소 (늘 최신 버전): https://github.com/hkonak200/jeju-sinrok/releases/latest/download/jeju-sinrok.apk
- 릴리스 페이지: https://github.com/hkonak200/jeju-sinrok/releases
- 새 버전을 올릴 때 파일 이름을 `jeju-sinrok.apk` 로 유지하면 QR코드는 그대로 써도 돼요.

## APK 받기 (GitHub이 자동으로 만듦)
1. GitHub 저장소 → **Actions** 탭 → **안드로이드 APK 만들기**
2. 맨 위 실행 결과(초록 체크)를 열고 아래 **Artifacts → jeju-sinrok-apk** 를 내려받아 압축을 풀면 APK가 있어요.
3. 휴대폰으로 옮겨 열기 → "출처를 알 수 없는 앱 설치"를 허용하면 설치돼요.
- `android/` 폴더를 고쳐 푸시하면 자동으로, 아니면 **Run workflow** 버튼으로 언제든 다시 만들 수 있어요.

## 서명 키 (정식 배포 · 업데이트용)
- 키가 없으면 **debug APK**만 나와요. 시연 · 설치 시험에는 충분하지만, 빌드할 때마다 서명이 달라져 새 버전을 깔려면 앞 버전을 지워야 해요.
- 정식으로 쓰려면 한 번만 `tools/make-android-key.ps1` 을 실행하세요 (자바 필요). 키 파일은 `android/keys/`, 비밀번호는 GitHub **Secrets**에만 들어가고 저장소에는 올라가지 않아요 (`.gitignore`).
