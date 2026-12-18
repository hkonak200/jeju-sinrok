# 「제주 신록 (神錄)」 캐릭터 v2 — 9신 수묵담채 일러스트 & 모션 패키지

- 제작: 2026-12-18 새벽 (부트캠프 Day 5)
- 바탕 화풍: 확정된 **백주또** `final_baekjutto_v2.png` · **삼승할망** `final_samseung_v7.png`
  (모던 동양풍 웹툰/게임 선화 + 한지 수묵담채)
- 그림: **모두 AI 생성 이미지**를 바탕으로 한지 배경을 지워 **RGBA 투명 PNG**로 만든 것 (864×1152, 3:4)
- 기존 폴더(`제주신록 시연 앱 3차/`, `design.html`, `docs/` 등)는 **건드리지 않았습니다.** 이 폴더만 새로 더했습니다.

---

## 1. 폴더에 든 것

| 파일 | 무엇 |
|---|---|
| `frames/*.png` | 9신 기본 그림 + 백주또·삼승할망 표정 프레임 3종씩 = **총 15장** (864×1152, RGBA 투명) |
| `sinrok-motion.css` | 호흡·미세 부유·아우라·그림자·표정 프레임 전환·파티클·붉은 실 오버레이 키프레임 |
| `sinrok-motion.js` | 마운트·깜빡임·말하기·기쁨·파티클 생성 (클래식 스크립트 → `window.SinrokMotion`) |
| `sinrok-motion.mjs` | ES 모듈로 쓸 때의 얇은 껍데기 |
| `preview.html` | 브라우저에서 바로 열어 9신·표정 전환·투명 배경을 확인하는 미리보기 |
| `CLAUDE_APPLY_PROMPT.md` | 시연 앱 3차 · design.html 에 붙이는 **클로드코드용 프롬프트** (검증 완료) |
| `PROMPTS.md` | 그림 생성에 쓴 `images` / `images --edit` 프롬프트 기록 |
| `screenshots/` | `all-9-gods.png` · `baekjutto-samseung-motion.png` · `transparency-check.png` · `preview-top.png` |
| `tools/cutout.py` | 한지 배경 제거(투명 PNG) 파이프라인 — 같은 화풍의 새 그림에 재사용 (`python3 tools/cutout.py in.png out.png`) |

```
frames/
  baekjutto.png  baekjutto_blink.png  baekjutto_talk.png  baekjutto_happy.png
  samseung.png   samseung_blink.png   samseung_talk.png   samseung_happy.png
  jacheongbi.png seolmundae.png yeongdeung.png yowang.png
  gwenegeotto.png sibil.png chilseong.png
```

---

## 2. 9신 — 원전·관계성에 맞춘 외형 차별화

이름을 가려도 누가 누군지 알 수 있게 **나이 · 체형 · 얼굴형 · 눈매 · 눈썹 · 입 · 복식 · 색감 · 소품**을 모두 다르게 잡았습니다.

| 신 | 원전·관계성 (근거) | 나이·체격 | 얼굴·표정 | 복식·색 | 소품 |
|---|---|---|---|---|---|
| **백주또** | 송당 본향당 — 스스로 제주로 건너온 큰 어머니. 아들 열여덟·딸 스물여덟의 자손이 마을 당신 | 40대 후반 · 단정하고 단단 | 달걀형·뾰족한 턱, 곧고 짙은 눈썹, 또렷한 아몬드 눈, 다문 미소 | 쪽빛 저고리·풀색 고리·감귤 띠, 쪽머리와 나무 비녀 | 붉은 실 타래 · 금빛 자손 아이들(기쁨 프레임에서 밝아짐) |
| **삼승할망** | 삼승할망본풀이 — 서천꽃밭, 생불꽃으로 아기 점지. 저승할망과 겨룬 뒤 인정을 걸어 함께 대접 | 40대 중년 · 우아한 기품 | 우아한 달걀형, 은은한 미소, 온화한 눈매 | 상아빛 저고리 · 벚꽃빛 치마 · 옥잠 | 서천꽃밭 꽃가지 · 흩날리는 꽃잎 |
| **자청비** | 세경본풀이 — 남장하고 서천꽃밭에 가 환생꽃을 얻고 오곡 씨앗을 가져온 농경신 | 10대 후반~20대 초반 · 날렵한 체구 | 갸름한 얼굴, 크고 반짝이는 눈, 올라간 눈썹, 한쪽 입꼬리 | 높이 묶은 머리 · 붉은 댕기, 활동적인 개량 한복(초록·겨자) | 오곡 씨앗 주머니 · 벼 이삭 · 금빛 씨앗 |
| **설문대할망** | 설문대할망 설화 — 치마폭 흙으로 제주·한라산, 새어 나온 흙이 360여 오름. (백발 노파 고정관념을 깸) | 30~40대 · 장대한 기세, 넓은 어깨, 단단한 체격 | 넓적한 얼굴, 굵은 눈썹, 호탕한 큰 입 웃음 | 붉은 흙빛·현무암빛 치마폭에 흙과 오름, 크림 저고리·감귤 띠 | 치마폭의 흙 · 오름 · 맨발 |
| **영등할망** | 영등본풀이·칠머리당 영등굿 — 음력 2/1~2/15 바닷가를 돌며 미역·전복·소라 씨를 뿌림. 딸과 오면 바람, 며느리와 오면 비 | 청춘의 신비 — 날렵하고 길쭉 | 갸름한 얼굴, 가늘게 먼 곳을 보는 눈, 처진 눈썹, 옅은 미소 | 바람에 날리는 청록·은백색 비단, 해초 헴 문양 | 해초 · 소라 · 전복 껍데기(씨앗) · 바람 |
| **요왕** | 바다의 임금(요왕맞이) — **궤네깃또의 장인**, **구삼승(저승할망)의 친정 아버지** | 50대 · 위엄 있는 중후한 체격 | 각진 얼굴, 짙은 눈썹, 굳게 다문 입, 긴 수염 | 청록·남색 용포, 금빛 물결 문양, 은빛 파도 관 | 산호 지팡이 · 여의주 · 파도와 물방울 |
| **궤네깃또** | 궤눼깃당본풀이 — **백주또의 여섯째 아들**. 세 살에 무쇠 상자로 동해에 흘러가 사위가 되고 돌아와 김녕에 좌정, 돗제를 허락 | 20대 · 넓은 어깨의 청년 장수 | 어머니를 닮은 곧고 짙은 눈썹·또렷한 눈에 호탕한 웃음 | 남색 무복·철빛 어갑·팔갑, 감귤빛 띠, 상투 | 무쇠 상자 · 장수의 창 · 쇠불티 |
| **백조 십일도령** | 와흘본향당 — **백주또의 열한째 아들**. 하늘옥황에서 공부하고 내려와 와흘에 좌정. 아내의 고기 금기 사건으로 동당이좌형 | 20대 청년 선비 · 마른 체구 | 어머니를 닮은 단정한 이목구비지만 내리깐 눈·수줍은 작은 입 | 흰 두루마기 · 하늘빛 고리 · 상투 | 곁의 하얀 새(학) · 깃털 |
| **칠성신** | 칠성본풀이 — 돌함을 타고 함덕에 닿은 뱀 모녀. 어머니는 고팡의 **안칠성**, 막내딸은 울담 밑 **밧칠성**. 구삼싱 냄에서 부탁을 거절 | 30대 · 나긋하고 가는 체구 | 가늘고 고요한 눈(무섭지 않게), 옅은 미소 | 짙은 자색·청록 복식, 금빛 별·곡식 문양 | 곡식 주저리 · 곁의 작은 흰 뱀 · 금빛 곡식 불빛 |

**관계 메모 (그림에 반영):** 궤네깃또·백조 십일도령은 백주또의 아들이라 **눈매·눈썹이 어머니와 닮게**, 요왕은 사위 궤네깃또의 장인·삼승과 경쟁한 저승할망의 아버지라 **물결 관·용포의 위엄**으로. 설문대할망은 "백발 노파" 대신 **30~40대 대지의 기세**로 그려 9신 중 가장 큰 덩치로 차별화했습니다.

---

## 3. 표정 프레임 — `images --edit`으로 같은 얼굴 그대로

`frames/<god>_blink.png` · `_talk.png` · `_happy.png` 는 새로 뽑지 않고 **기본 그림을 넣고 편집**했습니다(프롬프트는 `PROMPTS.md`).

| 프레임 | 바뀌는 것 | 쓰는 곳 |
|---|---|---|
| `blink` | 두 눈을 부드럽게 감은 곡선 | 자연스러운 눈 깜빡임 (2.6~5.6초마다, 22% 확률로 두 번) |
| `talk` | 입만 살짝 벌림(이 안 보임) | 말하는 동안 `base ↔ talk` 번갈아 입 벙긋 |
| `happy` | 반달 눈웃음 + 다문 미소 + 꽃/자손 아이들이 더 밝아짐 | 인장 장면 · 기쁨 (폴짝 + 아우라 밝아짐) |

- 네 프레임은 864×1152 캔버스가 **픽셀 정합**(phase-correlation 평균 이동 0.00~0.04px)이라, 겹쳐 바꿔 끼워도 얼굴·옷이 흔들리지 않습니다.
- 나머지 7신은 기본 프레임 1장만 있습니다. 모듈에 넣으면 **숨쉬기 · 부유 · 파티클 · 말할 때 고개 끄덕 · 기쁨 폴짝**은 그대로 동작합니다(`srm--noexpr`).
- 표정 프레임을 7신에도 나중에 추가하고 싶으면 `frames/<god>_blink.png` 등을 같은 이름으로 넣고 `sinrok-motion.js` 의 `GODS[god].frames = true` 로 바꾸면 됩니다.

---

## 4. 배경 제거(투명 PNG) — 한지 얼룩·프린지 없이

AI 그림의 한지 바탕(#F5EFE6 계열, 그림마다 밝기·얼룩 다름)을 지우고 RGBA로 만든 파이프라인 요약:

1. 가장자리 10px 띠에서 **한지색 중앙값**을 잡고, 블러(σ2) 이미지에서 한지와의 거리(`dmax`)와 **종이 색 방향(du,dv)**·밝기비 `k` 를 계산.
2. 테두리 잡음(p99.5)에 맞춘 **적응 임계값**으로 종이 영역을 테두리부터 플러드필 — 종이의 밝고 어두운 얼룩·그림자까지 종이로 처리(그림자는 테두리와 이어진 경우만).
3. 윤곽 안쪽의 막힌 종이 구멍은 중앙값 검사로 진짜 종이만 투명 처리하고, **흰 옷·아이보리 저고리·연분홍 시포시**처럼 종이와 비슷한 천은 살림. 얇은 실금으로 새는 곳은 모폴로지 닫힘(13~25px)으로 봉함.
4. 가장자리 1px는 색 거리로 부분 알파를 주고 **배경색 빼기(un-premultiply)** 로 베이지 프린지를 제거.
5. 48px 미만의 종이 티끌 제거. (백주또·삼승할망 얼굴·저고리처럼 종이와 거의 같은 하이라이트는 보호 사각형으로 채움)

검증: 9신 × 4바탕(한지 / 흰색 / 짙은 먹 #1F2421 / 바다빛 그라데이션)을 `preview.html` Ⅲ장에서 실제 렌더 → `screenshots/transparency-check.png`. 짙은 바탕에서도 베이지 테두리나 종이 얼룩이 떠 보이지 않습니다. (백조 십일도령의 옅은 푸른 안개 빛, 자청비의 금빛 씨앗 후광, 영등할망의 날리는 비단·머리카락은 의도된 수채 워시로 남김)

---

## 5. 모션 모듈 — `sinrok-motion.js` + `sinrok-motion.css`

### 5-1. 가장 짧은 사용법

```html
<link rel="stylesheet" href="sinrok-motion.css">
<script src="sinrok-motion.js"></script>

<div class="srm-host" data-sinrok-motion="baekjutto"></div>
<script>SinrokMotion.autoMount();</script>
```

- `data-sinrok-motion="<god>"` 가 붙은 모든 요소를 마운트합니다.
- `data-particles="0"` 파티클 끔 · `data-autoblink="0"` 자동 깜빡임 끔 · `data-still="true"` 정지 · `data-alt="..."` 대체 텍스트.
- 기본 프레임 경로는 **`sinrok-motion.js` 옆의 `frames/`** 를 자동으로 찾습니다(`SinrokMotion.setBasePath()` 로 바꿀 수 있음).
- `prefers-reduced-motion: reduce` 사용자는 자동으로 정지(`.is-still`) 상태로 붙습니다.

### 5-2. 직접 제어

```js
const c = SinrokMotion.mount(host, { god: 'samseung' }); // 또는 SinrokMotion.get(host)
c.blink();                        // 한 번 깜빡 (가끔 두 번)
c.speak('어서 오렴. 꽃을 피워 두었단다.'); // 글자 수 × 92ms 동안 입 벙긋 (Promise 반환)
c.speak();                        // 인자 없이 = stopTalking()까지 계속 벙긋 (TTS 읽는 동안)
c.stopTalking();
c.happy(3200);                    // 3.2초 기쁨 눈웃음 + 폴짝 + 아우라 밝아짐 (happy(0)이면 유지)
c.setEmotion('happy' | 'neutral');
c.setParticles(true/false);
c.setStill(true/false);  c.pause(); c.resume();  c.destroy();
```

| 이벤트 (`c.el` 에서 발생) | 언제 |
|---|---|
| `srm:blink` / `srm:talkstart` / `srm:talkend` / `srm:happy` | 각 상태가 시작될 때 (`detail.ms` 포함) |

### 5-3. 상태 클래스 (CSS만으로도 동작)

| 클래스 | 모습 |
|---|---|
| `.is-blink` | 눈 감음 프레임 |
| `.is-talking` + `.is-mouth-open` | 말하기(입 벌림 프레임) · 고개 살짝 끄덕임 |
| `.is-happy` | 기쁨 프레임(반달 눈웃음) · 두 번 폴짝 · 아우라 최대 |
| `.is-still` / `.is-paused` | 정지 / 일시정지 |
| `@media (prefers-reduced-motion: reduce)` | 자동 정지 |

### 5-4. 레이어 구조

```
.srm
├─ .srm-stage            ← 미세 부유 (7.5s)
│   ├─ .srm-aura         ← 신별 빛무리 (호흡에 맞춰 밝아짐)
│   └─ .srm-rig          ← 숨쉬기 (4.6s, 발밑 94% 축)
│       ├─ img.srm-frame[data-frame="base"]
│       ├─ img.srm-frame[data-frame="blink"]
│       ├─ img.srm-frame[data-frame="talk"]
│       └─ img.srm-frame[data-frame="happy"]
├─ .srm-shadow           ← 바닥 그림자 (호흡에 맞춰 함께 오므라듦)
└─ .srm-fx               ← 파티클 + 백주또 붉은 실 SVG (.srm-thread)
```

### 5-5. 신별 파티클 프리셋 (`SinrokMotion.PARTICLES`)

| 신 | 파티클 |
|---|---|
| 백주또 | **붉은 실 곡선 오버레이**(금빛 점선 흐름) + **금빛 불티(ember)** + 금빛 점(light) |
| 삼승할망 | **흩날리는 꽃잎(petal)** + 금빛 꽃가루(light) |
| 자청비 | 금빛 씨앗(seed) + 빛점 |
| 설문대할망 | 흙먼지(dust) + 풀잎(leaf) |
| 영등할망 | 물방울(bubble) + 바람빛(mote) + 바다 씨앗(seed) |
| 요왕 | 물방울(bubble) + 물결 고리(ring) + 빛점 |
| 궤네깃또 | 쇠불티(spark) + 먼지(dust) |
| 백조 십일도령 | 흰 깃털(feather) + 빛점(mote) |
| 칠성신 | 금빛 곡식 불빛(grain) + 빛점(light) |

---

## 6. 시연 앱 3차 · design.html 에 붙이기

**`CLAUDE_APPLY_PROMPT.md`** 의 프롬프트 본문을 클로드코드에 통째로 붙여넣으면 됩니다.
(연결 위치·교체할 함수 10곳·검증 순서·되돌리기를 전부 적어 두었고, 시연 앱 3차 사본에 그대로 적용해 Chromium으로 검증했습니다.)

붙이는 요지:
- `index.html`: css/js 한 줄씩 연결 → `livePic` 이 백주또·삼승할망만 `<div class="srm-host" data-sinrok-motion="...">` 를 냄 → `liveStart`/`liveTalk`/`liveStop` 이 컨트롤러로 위임 → 인장 씬 `end()` 에서 `happy(4200)` → TALK 헤더·말풍선 아바타도 `tkAv()` 로 교체 + 답변 때 `speak()`.
- `design.html`: `.meet-pic` 안을 `srm-host` 로 교체, 마지막 스크립트를 컨트롤러 호출로 교체.

---

## 7. 검증한 것 (2026-12-18, Chromium/Playwright)

- `preview.html` (file://)
  - `[data-sinrok-motion]` **55개 전부 마운트**, `.srm-frame` **115장 전부 로드**(깨진 이미지 0), 콘솔 오류 **0건**
  - 상태 고정판(`livecell`)에서 `base/blink/talk/happy` 프레임의 `opacity` 가 각각 정확히 1/0 으로 전환됨 (백주또·삼승할망 × 4상태 = 8/8 통과)
  - API: `blink()`→`is-blink` ✓, `speak()` 중 `is-mouth-open` 7회 토글 후 종료 ✓, `happy(0)`→`is-happy` ✓, `setEmotion('neutral')` ✓, `setParticles(false)` ✓, `destroy()` ✓, 표정 없는 신(`jacheongbi`) 1프레임+14파티클+`srm--noexpr` ✓, `setStill(true)` ✓
- 표정 프레임 정합: phase-correlation 이동 **0.00~0.04px** (백주또·삼승할망 각 blink/talk/happy)
- 투명 PNG: 9신 × 4바탕 합성 검수 (`screenshots/transparency-check.png`)
- 시연 앱 3차 사본 패치: 만남/인장(happy)/TALK 아바타/기존 신 레거시 경로 모두 확인, 콘솔 오류 0 (원래 있던 `config.js` 404 제외)
- `design.html` 사본 패치: `.meet-pic` 마운트·4프레임·파티클·붉은 실·`읽어 주기` 시 `is-talking` 확인

스크린샷:
- `screenshots/all-9-gods.png` — 9신 전체 카드 (2076×2942)
- `screenshots/baekjutto-samseung-motion.png` — 백주또·삼승할망 표정 4프레임 스트립 + 상태 전환 라이브 판 (2076×2030)
- `screenshots/transparency-check.png` — 9신 × 4바탕 투명 배경 검증
- `screenshots/preview-top.png` — 미리보기 상단

---

## 8. 지킨 것 · 한계

- **신앙 존중:** 신을 잡거나 봉인하는 그림·표정 없음. 실제 본향당·신목·무구를 그대로 그리지 않았고, 무섭거나 우습지 않은 표정만 사용. (설문대할망의 흙·오름 치마, 칠성신의 흰 뱀은 신화의 성격을 살린 상징)
- **출처 표시:** 모든 캐릭터는 **AI 생성 그림**입니다. 앱의 'AI 생성 그림' 표시를 지우지 마세요. 신화 설명은 여전히 원서 대조 전 초안 기준입니다.
- **한계:**
  - 표정 프레임(blink/talk/happy)은 **백주또·삼승할망만** 4장. 나머지 7신은 기본 1장 + CSS 모션.
  - `bcard`(신록 책 카드)는 아직 옛 webp 를 씁니다 — 원하면 같은 방식으로 `frames/<god>.png` 로 바꿀 수 있음.
  - 3차 앱의 `GODS` 목록에는 삼승할망이 없어(수호신) v2 모션은 백주또 만남·인장·TALK 에서 곧바로 보이고, 삼승할망은 `pic()`/`livePic()` 을 쓰는 화면에 붙는 순간 적용됩니다(테스트는 같은 경로로 확인).
  - 864×1152 PNG 15장 ≈ 12MB. (지도·저신호 테스트에 부담이 되면 WebP·축소본 변환은 다음 단계)
