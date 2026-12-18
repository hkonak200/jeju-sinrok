# 생성 프롬프트 기록 — 캐릭터 v2 (2026-12-18)

도구: 피클 `images` 명령 (`images '<영문 프롬프트>' [--edit <기본 그림>] --out <저장 경로>`)
모든 새 그림은 편집(`--edit`)이 아니라 **새로 생성(`images`)** 해서 백주또·삼승할망 얼굴을 복제하지 않았습니다.
표정 프레임(blink·talk·happy)만 기본 그림에 `--edit` 을 걸었습니다.

---

## 0. 기준 화풍 (확정본 2장)

### 백주또 `work/characters/final_baekjutto_v2.png`
```
Keep the exact same Korean ink-wash watercolor painting style, hanji background, dignified 40s-50s mother face, neat low bun with wooden hairpin, and deep indigo and sage green hanbok of the original image, and have her hold a round ball of red thread in her right hand with the red thread unwinding gracefully across to wrap gently around her raised left hand and fingers, with a subtle warm golden shimmer along the thread, WITHOUT any tiny flying baby spirits or wooden tray, plain hanji background, no text
```
(→ `sample_baekjutto_C_mature.png` 에 --edit)

### 삼승할망 `work/characters/final_samseung_v7.png`
```
Full-body modern Korean webtoon and Eastern fantasy game character illustration in fine ink brush outlines and soft hanji watercolor wash (수묵담채화): Jeju goddess Samseunghalmang depicted as a graceful, warm, radiant middle-aged Korean noblewoman in her mid-40s (우아한 40대 중년 여신). Refined mature facial bone structure, elegant slightly softer jawline, warm gentle arched eyebrows, kind smiling mature eyes with serene warmth, natural poised smile, NO childish round cheeks, NO rosy anime blush, NO elderly deep wrinkles. Elegant silver-streaked dark ash-brown hair styled in a sophisticated low chignon with a delicate jade and plum-blossom hairpin. Wearing a floor-length cream-ivory jeogori and soft blossom-pink layered hanbok skirt with gold floral embroidery and translucent silk shawl, standing calmly and gracefully, holding a glowing blossoming peach-flower branch in one hand with a few floating petals, plain warm cream hanji paper background (#F5EFE6), no text, no frame
```

---

## 1. 표정 프레임 — 기본 그림에 `--edit`

공통 접두: `Edit this exact image. Keep everything identical (face shape, hair, clothes, colors, line style, pose, background).`

### blink (백주또 · 삼승할망 공통)
```
Edit this exact image. Keep everything identical (face shape, hair, clothes, colors, line style, pose, background). Change only the eyes: both eyes gently closed, drawn as soft downward-curved ink lines, as in a natural blink.
```
→ `--edit work/characters/final_baekjutto_v2.png --out work/characters-v2/raw/baekjutto_blink.png`
→ `--edit work/characters/final_samseung_v7.png --out work/characters-v2/raw/samseung_blink.png`

### talk (공통)
```
Edit this exact image. Keep everything identical (face shape, hair, clothes, colors, line style, pose, background). Change only the mouth: slightly open as if speaking a word, small and calm, showing no teeth.
```

### happy — 백주또
```
Edit this exact image. Keep everything identical (face shape, hair, clothes, colors, line style, pose, background). Change only the expression: eyes softly smiling (crescent shape), mouth in a warm closed smile, eyebrows relaxed. The glowing golden child-spirits around the red thread glow a little brighter.
```

### happy — 삼승할망
```
Edit this exact image. Keep everything identical (face shape, hair, clothes, colors, line style, pose, background). Change only the expression: eyes softly smiling (crescent shape), mouth in a warm closed smile, eyebrows relaxed. The pink blossoms on the branch glow a little brighter.
```

결과: `baekjutto_blink/talk/happy.png`, `samseung_blink/talk/happy.png` (백주또 happy 에서는 붉은 실 끝에 금빛 자손 아이들이 나타나 더 밝게 빛남 / 삼승할망 happy 에서는 꽃가지 꽃잎이 환해짐).
기본 그림과의 픽셀 이동: phase-correlation **0.00~0.04px** (재정렬 불필요).

---

## 2. 나머지 7신 — `images` 새로 생성 (공통 접두)

```
Full-body modern Korean webtoon and Eastern fantasy game character illustration in fine ink brush outlines and soft hanji watercolor wash (수묵담채화), matching refined modern Korean fantasy character art: ...
Plain warm cream hanji paper background (#F5EFE6), no text, no frame, no scenery.
```

### 자청비 → `jacheongbi.png`
```
Full-body modern Korean webtoon and Eastern fantasy game character illustration in fine ink brush outlines and soft hanji watercolor wash (수묵담채화), matching refined modern Korean fantasy character art: Jeju goddess Jacheongbi, the clever, spirited goddess of agriculture in her late teens to early twenties — bright, plucky and quick-witted. Slim energetic build, a slender oval face with a lively sparkle, large clear bright eyes glancing sideways with a mischievous confident half-smile and one raised eyebrow. Her black hair is tied up high in a bun with a simple silver hairpin and a short coral ribbon, a few loose strands framing her face. She wears an active, practical modernized Korean hanbok: a short cream jeogori jacket with a grass-green collar and coral-red ribbon, sleeves tied snug at the wrists with fabric bands, a calf-length deep green and mustard-yellow skirt gathered up and tucked at the hip for easy movement, cloth-wrapped leggings and straw shoes. At her waist hangs a small pouch bursting with five-grain seeds (rice, barley, millet, beans) and she holds a golden rice ear sheaf in one hand, a few seeds glowing softly as they drift around her. Plain warm cream hanji paper background (#F5EFE6), no text, no frame, no scenery.
```

### 설문대할망 → `seolmundae.png`
```
Full-body modern Korean webtoon and Eastern fantasy game character illustration in fine ink brush outlines and soft hanji watercolor wash (수묵담채화), matching refined modern Korean fantasy character art: Jeju goddess Seolmundae Halmang reimagined NOT as a white-haired crone, but as a bold, towering, grandiose earth goddess in her late 30s to 40s with a strong, sturdy, imposing build and broad shoulders, a majestic mountain-like presence. Warm tanned skin, a broad strong face with thick confident eyebrows, large bright eyes and a big hearty open-mouthed laugh, playful twinkle. Her dark brown hair is wind-tousled and tied up loosely with a thick wooden pin and a tangerine cloth band. She wears a rugged, voluminous deep red-earth and basalt-black hanbok skirt like a mountain ridge; its wide skirt folds are filled with dark volcanic soil, small green oreum hills and tiny black basalt stones, hemmed with moss-green and tangerine bands. Rough cream jeogori with sleeves pushed up, a tangerine waist sash. Barefoot, standing tall and grounded in a confident wide stance, one hand holding up the corner of her skirt full of dark soil and tiny green oreum hills, the other hand on her hip. Bold, warm, humorous and generous aura. Plain warm cream hanji paper background (#F5EFE6), no text, no frame, no scenery.
```

### 영등할망 → `yeongdeung.png`
```
Full-body modern Korean webtoon and Eastern fantasy game character illustration in fine ink brush outlines and soft hanji watercolor wash (수묵담채화), matching refined modern Korean fantasy character art: Jeju goddess Yeongdeung Halmang, the mysterious wind-and-sea goddess who arrives on the February sea breeze — agile, slender, ethereal and a little capricious. Graceful slender build, a narrow elegant oval face with long slim eyes that gaze far away, thin drooping eyebrows, a faint enigmatic smile. Long silver-white hair with teal-tinted strands streaming in the wind, half gathered with a coral and turquoise shell ornament. She wears flowing teal-turquoise and silver-white silk layers — a long sheer robe and wide-sleeved jeogori with sea-green ribbons, hem embroidered with wave lines — all billowing in the sea wind. Around her float wind-blown seaweed, spiral shells, abalone and small glowing sea seeds (seaweed, conch, abalone seeds), and a swirling ribbon of wind with a few tiny bubbles. One hand raised gracefully as if scattering seeds, the other lifting a wind ribbon. Plain warm cream hanji paper background (#F5EFE6), no text, no frame, no scenery.
```

### 요왕 → `yowang.png`
```
Full-body modern Korean webtoon and Eastern fantasy game character illustration in fine ink brush outlines and soft hanji watercolor wash (수묵담채화), matching refined modern Korean fantasy character art: King Yowang, the Dragon King of the East Sea and lord of the underwater palace — a majestic, stern king in his 50s with a dignified heavy build, a firm square face, heavy dark eyebrows, sharp stern eyes, a long dark beard with a few silver strands, and a composed severe expression. He wears layered deep teal, navy and turquoise dragon-king robes with gold wave and cloud embroidery, a wide golden belt, and a crown shaped like silver-gold rolling waves. In one hand he holds a coral branch staff, and in the other a glowing golden wish-fulfilling orb (yeouiju) with a soft blue sea-light glow; waves and a few bubbles swirl around his feet. Plain warm cream hanji paper background (#F5EFE6), no text, no frame, no scenery.
```

### 궤네깃또 → `gwenegeotto.png`
```
Full-body modern Korean webtoon and Eastern fantasy game character illustration in fine ink brush outlines and soft hanji watercolor wash (수묵담채화), matching refined modern Korean fantasy character art: Jeju hero god Gwenegeotto, the sixth son of Baekjutto — a bold, cheerful, big-hearted young warrior in his early 20s with a sturdy muscular build, broad shoulders and a strong athletic frame. His face resembles his mother (straight thick eyebrows, clear steady almond eyes) but is handsome, bright and vigorous with a big open confident grin. Black hair tied in a topknot with a leather band. He wears indigo and iron-grey warrior clothes — a fitted indigo robe with iron-grey armor plates on the shoulders and forearms, a wide brown leather belt with a tangerine sash, tied leggings and sturdy boots. One hand rests on a small heavy iron-bound box with rivets and a rope, the other hand holds a spear; a few sparks and embers glow near the iron box. Plain warm cream hanji paper background (#F5EFE6), no text, no frame, no scenery.
```

### 백조 십일도령 → `sibil.png`
```
Full-body modern Korean webtoon and Eastern fantasy game character illustration in fine ink brush outlines and soft hanji watercolor wash (수묵담채화), matching refined modern Korean fantasy character art: Jeju god Baekjo Sibil Doryeong, the eleventh son of Baekjutto — a quiet, scholarly, shy young man in his early twenties with a slender, gentle build. His face has a neat, composed beauty with a resemblance to his mother (clear almond eyes, straight eyebrows) but is soft and reserved, eyes lowered bashfully, a small closed shy mouth. Black hair neatly tied in a topknot with a simple wooden pin. He wears a clean white durumagi coat and scholar robe with pale blue-grey collar and trim and a pale sky-blue sash; a small pure-white crane flutters beside his shoulder with soft white light, and a few white feathers drift. Plain warm cream hanji paper background (#F5EFE6), no text, no frame, no scenery.
```

### 칠성신 → `chilseong.png`
```
Full-body modern Korean webtoon and Eastern fantasy game character illustration in fine ink brush outlines and soft hanji watercolor wash (수묵담채화), matching refined modern Korean fantasy character art: Jeju goddess Chilseongshin, the gentle, mystical serpent goddess who guards the household grain storehouse — a serene, soft-spoken woman in her 30s with a graceful slender figure. A slender oval face with long narrow quiet eyes (kind, not scary), thin relaxed eyebrows, a very faint gentle smile. Long dark hair half-up with a deep purple ribbon and a small gold star ornament. She wears a deep purple and teal hanbok with gold star and grain motifs on the hem and a cream shawl. She gently cradles a woven straw bundle of five grains with golden grains, and a small pure-white snake coiled peacefully around her arm with a soft glow. A few floating golden grain lights. Plain warm cream hanji paper background (#F5EFE6), no text, no frame, no scenery.
```

---

## 3. 첫 시도에서 모두 통과 (재생성 0회)

- 7신 모두 같은 화풍(얇은 먹선 + 한지 수묵담채)으로 나왔고, 백주또·삼승할망과 얼굴·나이·체형·복식이 겹치지 않아 재생성을 하지 않았습니다.
- 배경 제거는 `cutout.py`(작업 폴더 `work/characters-v2/cutout.py`)로 일괄 처리 — 한지색·종이 얼룩·그림자 제거, 흰 옷·연분홍 시포시 보존, 베이지 프린지 제거.
