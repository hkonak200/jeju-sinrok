/* ==========================================================================
   제주 신록 (神錄) · 9개 공간 수묵 배경 환경 모션(Ambient Motion) — sinrok-ambient.js
   · 배경 그림(1344×756) 위에 겹치는 가볍고 시적인 환경 모션 한 벌.
     꽃잎 · 메밀꽃잎 · 억새씨 · 달빛 물결 · 등잔불 · 모닥불 불티 · 바람결 · 윤슬 · 한지 안개.
   · CSS 레이어(글로우·햇살 빛줄기·안개 띠·바람선) + 단일 <canvas>(2D 파티클).
     외부 파일·이미지 없음 — 한 JS 파일이 스스로 <style> 한 벌을 주입합니다.
   · 배경이 16:9라 모바일 390×800에서 cover 로 가운데가 잘려도,
     모듈이 배경과 똑같은 cover 좌표계로 겹쳐서 효과가 그림 속 위치에 정확히 붙습니다.
     공간별 권장 초점(focus): SinrokAmbient.focus('hado') → '36% 50%' (배경 background-position 에 그대로).
   · prefers-reduced-motion: reduce 이거나 stillMode(옵션 still / SinrokAmbient.setStill(true))면
     CSS 애니메이션을 멈추고 canvas 도 정지 프레임 한 장만 그립니다.
   · 탭이 가려지거나(visibilitychange) 무대가 화면 밖(IntersectionObserver)이면 스스로 쉽니다.

   ── 가장 빠른 사용 ──────────────────────────────────────────────────────
   <script src="sinrok-ambient.js"></script>
   <script>
     // 공간에 들어갈 때 (#vnBg = 배경을 까는 요소, position:absolute inset:0)
     SinrokAmbient.show(document.getElementById('vnBg'), spaceId, {still: stillMode()});
     // 배경에도 같은 초점을 주면 그림 속 주인공(불턱·해·달)이 모바일 화면에 들어옵니다
     vnBg.style.backgroundPosition = SinrokAmbient.focus(spaceId); // 또는 <img style="object-position:…">
   </script>

   ── 직접 제어 ───────────────────────────────────────────────────────────
   const c = SinrokAmbient.show(el, 'flowerfield'); // 부착 + 공간 설정 (없으면 만듦)
   c.setSpace('waeheul');          // 공간 전환 (레이어·파티클 재구성)
   c.setStill(true);               // 이 컨트롤러만 정지
   c.pause(); c.resume();          // 잠깐 멈춤/다시
   c.setCover('56% 50%');          // 배경 cover 초점 변경 ('x% y%')
   c.stats();                      // {space, still, running, frames, particles, layers …}
   c.destroy();                    // 정리
   SinrokAmbient.setStill(true);   // 전체 정지 (앱 stillMode 와 함께 쓸 때)

   ── 공간 id 9 ────────────────────────────────────────────────────────────
   flowerfield(서천꽃밭) · kimnyeong_badang(김녕 바당밭) · songdang(송당 본향당)
   waeheul(와흘 본향당) · kimnyeong_gul(김녕 궤네기동굴) · hado(하도 바닷가·불턱)
   chilmori(칠머리당) · hamdeok(함덕 해변) · gyorae(교래 한라산·오름)
   ========================================================================== */
(function (global, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else global.SinrokAmbient = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var VERSION = '1.0.0';
  var IMG_W = 1344, IMG_H = 756;          // 9장 공통 원본 크기 (16:9)
  var STYLE_ID = 'sra-style';
  var REDUCE_Q = '(prefers-reduced-motion: reduce)';

  /* ======================================================================
     1. 공간별 모션 설계
     좌표는 모두 배경 그림 기준 % (x: 0~100 왼쪽→오른쪽, y: 0~100 위→아래).
     fx   : CSS 레이어 — glow(빛 번짐) · column(물길 반사) · rays(빛줄기)
            mist(안개) · band(한지 안개 띠) · wisp(연기) · wind(바람선)
     parts: canvas 파티클 — reg([[x0,y0,x1,y1,비중], …]).
            mode 'rise' 는 emitter(reg)에서 솟아 life 주기로 사라짐.
     ====================================================================== */
  var SPACES = {
    /* ── 서천꽃밭 : 연분홍 꽃잎 + 따뜻한 금빛 생불꽃/반딧불이 ── */
    flowerfield: {
      name: '서천꽃밭', bg: 'bg_seocheon_ink.png', pos: '56% 50%', theme: '#e39aa5', seed: 101, staticT: 5.4,
      fx: [
        { k: 'glow', x: 73, y: 78, w: 30, h: 40, c: 'rgba(255,204,116,.40)', o: .85, anim: 'sra-breathe', d: 9 },
        { k: 'glow', x: 61, y: 84, w: 14, h: 22, c: 'rgba(255,186,120,.30)', o: .8, anim: 'sra-breathe', d: 11, delay: -3 },
        { k: 'glow', x: 21, y: 47, w: 14, h: 26, c: 'rgba(255,214,150,.22)', o: .8, anim: 'sra-breathe', d: 12, delay: -5 }
      ],
      parts: [
        { type: 'petal', n: 18, blend: 'source-over', colors: ['#f5c3cd', '#eda3b1', '#f9dbe1', '#e993a4'], size: [5.5, 10],
          reg: [[0.02, 0.06, 1.0, 0.95, 1]], vx: [-.034, -.012], vy: [.006, .018],
          sway: [10, 26], sw: [.5, 1.1], rot: [-.9, .9], alpha: [.42, .80], tw: [.5, 1.3] },
        { type: 'glowdot', n: 18, blend: 'source-over', colors: ['#ffe2a0', '#ffd27a', '#fff0c4', '#ffc76a'], size: [2.6, 5],
          reg: [[0.56, 0.58, 0.97, 0.92, 0.58], [0.12, 0.36, 0.34, 0.64, 0.24], [0.28, 0.52, 0.62, 0.82, 0.18]],
          vx: [-.014, .012], vy: [-.016, .01], sway: [4, 12], sw: [.6, 1.5], alpha: [.35, .85], tw: [.8, 2.2] }
      ]
    },

    /* ── 김녕 바당밭 : 흩날리는 하얀 메밀꽃잎 + 아침 햇살 빛줄기 ── */
    kimnyeong_badang: {
      name: '김녕 바당밭', bg: 'bg_kimnyeong_badang.png', pos: '62% 50%', theme: '#efe9d8', seed: 202, staticT: 4.6,
      fx: [
        { k: 'glow', x: 71.5, y: 17.5, w: 12, h: 21, c: 'rgba(255,230,168,.48)', o: .62, anim: 'sra-breathe', d: 7.5 },
        { k: 'rays', x: 71.5, y: 16.5, c: 'rgba(255,230,170,.42)', beams: [
          { a: 8,  w: 44, l: 52, o: .55, d: 8,  delay: -1 },
          { a: 15, w: 64, l: 64, o: .72, d: 10, delay: -3, s: 2.2 },
          { a: 22, w: 80, l: 52, o: .80, d: 9,  delay: -5 },
          { a: 30, w: 56, l: 40, o: .55, d: 11, delay: -2, s: 2.0 },
          { a: 2,  w: 38, l: 36, o: .45, d: 12, delay: -6 }
        ] }
      ],
      parts: [
        { type: 'blossom', n: 34, blend: 'source-over', colors: ['#ffffff', '#fffaf0', '#f7f4e6', '#ffffff'], size: [5.5, 9.5],
          reg: [[0.30, 0.08, 1.0, 0.62, 0.55], [0.0, 0.50, 1.0, 0.96, 0.45]], vx: [-.05, -.018], vy: [.006, .016],
          sway: [8, 20], sw: [.6, 1.3], rot: [-.7, .7], alpha: [.60, .95], tw: [.5, 1.4] }
      ]
    },

    /* ── 송당 본향당 : 바람에 날리는 금빛 억새씨 + 햇살 먼지 ── */
    songdang: {
      name: '송당 본향당', bg: 'bg_songdang.png', pos: '50% 50%', theme: '#b23a32', seed: 303, staticT: 5.0,
      fx: [
        { k: 'rays', x: 72, y: 6, c: 'rgba(255,226,168,.40)', beams: [
          { a: 16, w: 60, l: 58, o: .60, d: 10, delay: -2 },
          { a: 24, w: 84, l: 70, o: .72, d: 12, delay: -5, s: 2.5 },
          { a: 31, w: 52, l: 50, o: .52, d: 9,  delay: -1, s: 2.0 }
        ] },
        { k: 'glow', x: 60, y: 36, w: 16, h: 34, c: 'rgba(255,226,170,.16)', o: .85, anim: 'sra-breathe', d: 10 }
      ],
      parts: [
        { type: 'seed', n: 18, blend: 'source-over', colors: ['#c8912e', '#b07a22', '#d9a94a', '#a86f1e'], size: [5.5, 10],
          reg: [[0.04, 0.50, 0.96, 0.95, 1]], vx: [.02, .052], vy: [-.045, -.018],
          sway: [12, 28], sw: [.5, 1.2], rot: [-1.2, 1.2], alpha: [.60, .95], tw: [.4, 1.1] },
        { type: 'dust', n: 20, blend: 'source-over', colors: ['#f0c060', '#e0a944', '#f7d88a'], size: [2.6, 4.6],
          reg: [[0.28, 0.10, 0.92, 0.68, 1]], vx: [-.006, .009], vy: [-.005, .009],
          sway: [5, 12], sw: [.4, 1.0], alpha: [.45, .80], tw: [.5, 1.4] }
      ]
    },

    /* ── 와흘 본향당 : 해 질 녘 제단 둘레의 촛불 금빛 + 팽나무 잎새와 저녁 먼지 ── */
    waeheul: {
      name: '와흘 본향당', bg: 'bg_waeheul.png', pos: '36% 50%', theme: '#2e4a78', seed: 404, staticT: 5.2,
      fx: [
        { k: 'glow', x: 31, y: 63, w: 22, h: 26, c: 'rgba(255,190,96,.26)', o: .82, anim: 'sra-breathe', d: 9 },
        { k: 'glow', x: 55, y: 68, w: 12, h: 18, c: 'rgba(255,196,110,.22)', o: .78, anim: 'sra-breathe', d: 11, delay: -3 },
        { k: 'glow', x: 78, y: 40, w: 30, h: 24, c: 'rgba(255,214,150,.18)', o: .72, anim: 'sra-breathe', d: 13, delay: -5 },
        { k: 'band', x: 52, y: 50, w: 76, h: 8, c: 'rgba(236,229,214,.55)', o: .30, anim: 'sra-drift', d: 58, dx: 4, delay: -10 }
      ],
      parts: [
        { type: 'seed', n: 9, blend: 'source-over', colors: ['#c9a45a', '#b98b3c', '#8e9a5a', '#a7b072'], size: [4.5, 8.5],
          reg: [[0.06, 0.12, 0.92, 0.70, 1]], vx: [.012, .036], vy: [.010, .030],
          sway: [10, 24], sw: [.5, 1.2], rot: [-1.2, 1.2], alpha: [.50, .88], tw: [.4, 1.1] },
        { type: 'dust', n: 20, blend: 'source-over', colors: ['#f0c060', '#e0a944', '#f7d88a'], size: [2.2, 4.2],
          reg: [[0.08, 0.28, 0.72, 0.78, 1]], vx: [-.006, .009], vy: [-.008, .004],
          sway: [5, 12], sw: [.4, 1.0], alpha: [.35, .72], tw: [.5, 1.5] }
      ]
    },

    /* ── 김녕 궤네기동굴 : 입구 쪽 주황빛 등잔불 + 천천히 흐르는 옅은 안개 ── */
    kimnyeong_gul: {
      name: '김녕 궤네기동굴', bg: 'bg_kimnyeong_gul.png', pos: '42% 50%', theme: '#3a4a5c', seed: 505, staticT: 4.8,
      fx: [
        { k: 'glow', x: 36.2, y: 61.4, w: 14, h: 24, c: 'rgba(255,140,52,.38)', o: .72, anim: 'sra-flicker', d: 3.8 },
        { k: 'glow', x: 36.2, y: 61.2, w: 3.2, h: 5.8, c: 'rgba(255,196,110,.90)', o: .88, anim: 'sra-flicker', d: 2.9, delay: -.7 },
        { k: 'glow', x: 34.6, y: 62.9, w: 2.2, h: 3.8, c: 'rgba(255,190,110,.80)', o: .90, anim: 'sra-flicker', d: 4.3, delay: -1.6 },
        { k: 'mist', x: 45, y: 56, w: 50, h: 16, c: 'rgba(232,238,232,.50)', o: .50, anim: 'sra-drift', d: 30, dx: 5 },
        { k: 'mist', x: 55, y: 50.5, w: 44, h: 12, c: 'rgba(226,234,228,.45)', o: .42, anim: 'sra-drift', d: 42, dx: -6, delay: -8 },
        { k: 'mist', x: 37, y: 66, w: 36, h: 10, c: 'rgba(226,232,226,.40)', o: .34, anim: 'sra-drift', d: 36, dx: 4, delay: -4 }
      ],
      parts: [
        { type: 'mote', n: 10, blend: 'lighter', colors: ['#ffd39a', '#ffb870', '#fff0d0'], size: [1.8, 3.6],
          reg: [[0.28, 0.42, 0.52, 0.68, 1]], vx: [-.008, .012], vy: [-.014, .004],
          sway: [4, 10], sw: [.5, 1.2], alpha: [.25, .60], tw: [.6, 1.8] },
        { type: 'mote', n: 8, blend: 'source-over', colors: ['#eef4ee', '#e2ece6'], size: [1.6, 3],
          reg: [[0.30, 0.40, 0.68, 0.62, 1]], vx: [.008, .020], vy: [-.004, .004],
          sway: [5, 12], sw: [.4, 1.0], alpha: [.12, .30], tw: [.4, 1.1] }
      ]
    },

    /* ── 하도 바닷가·불턱 : 옅은 모닥불 불티/연기 + 옥빛 잔물결 ── */
    hado: {
      name: '하도 바닷가·불턱', bg: 'bg_hado.png', pos: '36% 50%', theme: '#2f8f8d', seed: 606, staticT: 4.5,
      fx: [
        { k: 'glow', x: 29.2, y: 65.4, w: 14, h: 24, c: 'rgba(255,132,50,.50)', o: .85, anim: 'sra-flicker', d: 3.2 },
        { k: 'glow', x: 29.2, y: 65.0, w: 3.6, h: 6, c: 'rgba(255,186,96,.90)', o: .95, anim: 'sra-flicker', d: 2.6, delay: -.5 },
        { k: 'wisp', x: 29.8, y: 56, w: 12, h: 22, c: 'rgba(240,240,236,.34)', o: .50, anim: 'sra-wisp', d: 9 },
        { k: 'wisp', x: 30.6, y: 51, w: 16, h: 22, c: 'rgba(240,240,236,.28)', o: .42, anim: 'sra-wisp', d: 12, delay: -4 },
        { k: 'glow', x: 62, y: 56, w: 30, h: 26, c: 'rgba(140,224,208,.16)', o: .80, anim: 'sra-breathe', d: 8 }
      ],
      parts: [
        { type: 'ember', n: 16, blend: 'lighter', colors: ['#ffb266', '#ff8f45', '#ffd08a', '#ff7a33'], size: [2.0, 3.8],
          reg: [[0.278, 0.632, 0.306, 0.662, 1]], rise: [.08, .20], dur: [2.2, 4.2], vx: [.002, .020],
          sway: [4, 12], sw: [.8, 1.8], alpha: [.50, .92] },
        { type: 'ripple', n: 14, blend: 'lighter', colors: ['#5fc2b0', '#7bd6c4', '#3fa896', '#a9ece0'], size: [12, 30],
          reg: [[0.40, 0.35, 0.58, 0.52, 0.62], [0.42, 0.43, 0.98, 0.70, 0.38]], vx: [-.006, .006], vy: [0, 0],
          sway: [1, 3], sw: [.5, 1.2], alpha: [.40, .82], tw: [.9, 2.4] },
        { type: 'ripple', n: 6, blend: 'lighter', colors: ['#5fc2b0', '#7bd6c4', '#3fa896'], size: [9, 20],
          reg: [[0.20, 0.34, 0.46, 0.46, 1]], vx: [-.005, .005], vy: [0, 0],
          sway: [1, 2], sw: [.5, 1.1], alpha: [.34, .70], tw: [.8, 2.2] }
      ]
    },

    /* ── 칠머리당 : 바닷바람을 타는 바람결 + 흩날리는 물보라 ── */
    chilmori: {
      name: '칠머리당', bg: 'bg_chilmori.png', pos: '48% 50%', theme: '#3a8d8f', seed: 707, staticT: 4.0,
      fx: [
        { k: 'wind', lines: [
          { y: 17, w: 30, h: 18, o: .68, d: 10, delay: -2, b: 2 },
          { y: 25, w: 38, h: 22, o: .78, d: 13, delay: -6, b: 2.2 },
          { y: 33, w: 26, h: 14, o: .58, d: 9,  delay: -4 },
          { y: 41, w: 34, h: 20, o: .68, d: 15, delay: -9, b: 2 },
          { y: 49, w: 28, h: 16, o: .60, d: 11, delay: -7 },
          { y: 57, w: 24, h: 14, o: .55, d: 12, delay: -1, b: 2 },
          { y: 63, w: 20, h: 12, o: .48, d: 14, delay: -5 }
        ] }
      ],
      parts: [
        { type: 'spray', n: 18, blend: 'source-over', colors: ['#ffffff', '#eef6f4', '#dcebe8'], size: [1.8, 3.8],
          reg: [[0.30, 0.68, 0.62, 0.86, 1]], rise: [.03, .11], dur: [1.4, 2.6], vx: [-.030, -.006],
          sway: [3, 8], sw: [1.2, 2.6], alpha: [.50, .92] },
        { type: 'spray', n: 12, blend: 'source-over', colors: ['#ffffff', '#eef6f4', '#dcebe8'], size: [1.6, 3.4],
          reg: [[0.68, 0.60, 0.95, 0.74, 1]], rise: [.02, .07], dur: [1.3, 2.4], vx: [-.030, -.008],
          sway: [3, 7], sw: [1.2, 2.4], alpha: [.42, .82] },
        { type: 'dust', n: 12, blend: 'source-over', colors: ['#ffffff', '#f0f7f4', '#e3efec'], size: [1.6, 3],
          reg: [[0.15, 0.28, 0.98, 0.78, 1]], vx: [-.060, -.032], vy: [.004, .018],
          sway: [6, 16], sw: [.8, 1.6], alpha: [.20, .50], tw: [.6, 1.5] }
      ]
    },

    /* ── 함덕 해변 : 자색·분홍빛 노을이 물든 바다의 잔잔한 윤슬 ── */
    hamdeok: {
      name: '함덕 해변', bg: 'bg_hamdeok.png', pos: '62% 50%', theme: '#d3ae6a', seed: 808, staticT: 4.4,
      fx: [
        { k: 'glow', x: 66, y: 43, w: 22, h: 34, c: 'rgba(255,190,160,.34)', o: .88, anim: 'sra-breathe', d: 9 },
        { k: 'column', x: 66, y: 59, w: 22, h: 24, c: 'rgba(255,186,170,.34)', o: .95, anim: 'sra-shimmer', d: 6 }
      ],
      parts: [
        { type: 'glint', n: 26, blend: 'source-over', colors: ['#ff8f6e', '#ff6f96', '#b07fe6', '#ffb85a', '#e87fab'], size: [12, 32],
          reg: [[0.57, 0.51, 0.81, 0.71, 1]], vx: [-.006, .006], vy: [0, 0],
          sway: [1, 3], sw: [.5, 1.2], alpha: [.62, 1.0], tw: [1.2, 2.8] },
        { type: 'glint', n: 18, blend: 'source-over', colors: ['#ff8f6e', '#ff6f96', '#b07fe6', '#ffb85a', '#e87fab'], size: [9, 24],
          reg: [[0.20, 0.51, 0.98, 0.72, 1]], vx: [-.005, .006], vy: [0, 0],
          sway: [1, 3], sw: [.5, 1.2], alpha: [.50, .88], tw: [1.0, 2.6] }
      ]
    },

    /* ── 교래 한라산·오름 : 능선 사이로 흐르는 반투명 한지 안개 띠 ── */
    gyorae: {
      name: '교래 한라산·오름', bg: 'bg_gyorae.png', pos: '50% 50%', theme: '#7c5a3c', seed: 909, staticT: 6.0,
      fx: [
        { k: 'band', x: 51, y: 23, w: 64, h: 8,  c: 'rgba(246,242,232,.60)', o: .42, anim: 'sra-drift', d: 64, dx: 4,  delay: -10 },
        { k: 'band', x: 50, y: 34, w: 92, h: 11, c: 'rgba(244,240,230,.70)', o: .55, anim: 'sra-drift', d: 44, dx: 5 },
        { k: 'band', x: 46, y: 47, w: 100, h: 12, c: 'rgba(243,239,229,.68)', o: .48, anim: 'sra-drift', d: 58, dx: -5, delay: -14 },
        { k: 'band', x: 55, y: 58, w: 84, h: 10, c: 'rgba(243,239,229,.60)', o: .40, anim: 'sra-drift', d: 50, dx: 6,  delay: -6 }
      ],
      parts: [
        { type: 'mote', n: 10, blend: 'source-over', colors: ['#fbf7ec', '#f0ebdd', '#ffffff'], size: [1.6, 3.4],
          reg: [[0.12, 0.26, 0.88, 0.62, 1]], vx: [.012, .030], vy: [-.004, .004],
          sway: [5, 14], sw: [.4, 1.0], alpha: [.14, .36], tw: [.4, 1.0] }
      ]
    }
  };

  /* ======================================================================
     2. 스타일 주입 (한 번만)
     ====================================================================== */
  var CSS = [
    '.sra{position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:1}',
    '.sra *{box-sizing:border-box}',
    '.sra-scene{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none}',
    '.sra-canvas{position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none}',
    '.sra-l{position:absolute;pointer-events:none;will-change:opacity,transform}',
    '.sra-glow,.sra-mist,.sra-band,.sra-wisp,.sra-column{left:0;top:0;transform:translate(-50%,-50%);opacity:var(--o,1)}',
    '.sra-glow{border-radius:50%;background:radial-gradient(closest-side, var(--c) 0%, transparent 100%)}',
    '.sra-column{border-radius:50%;background:radial-gradient(ellipse at 50% 45%, var(--c) 0%, transparent 72%);filter:blur(6px)}',
    '.sra-mist{border-radius:50%;background:radial-gradient(ellipse at 50% 50%, var(--c) 0%, transparent 68%);filter:blur(10px)}',
    '.sra-band{border-radius:50%;background:radial-gradient(ellipse at 50% 50%, var(--c) 0%, transparent 66%);filter:blur(14px);-webkit-mask-image:linear-gradient(to right, transparent 0%, #000 18%, #000 82%, transparent 100%);mask-image:linear-gradient(to right, transparent 0%, #000 18%, #000 82%, transparent 100%)}',
    '.sra-wisp{border-radius:50%;background:radial-gradient(ellipse at 50% 62%, var(--c) 0%, transparent 70%);filter:blur(9px)}',
    '.sra-rays{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none}',
    '.sra-beam{position:absolute;width:var(--w,60px);height:var(--l,60%);margin-left:calc(var(--w,60px) / -2);transform-origin:50% 0;background:linear-gradient(to bottom, var(--c) 0%, transparent 88%);clip-path:polygon(46% 0, 54% 0, 100% 100%, 0 100%);filter:blur(7px);opacity:var(--o,.6);animation:sra-ray var(--d,9s) ease-in-out infinite alternate}',
    '.sra-windwrap{position:absolute;inset:0;pointer-events:none}',
    '.sra-windline{position:absolute;left:108%;border-top:1.6px solid rgba(255,255,255,.88);border-bottom:none;border-left:none;border-right:none;border-radius:50%;opacity:var(--o,.5);filter:drop-shadow(0 1px 1px rgba(30,60,70,.20));animation:sra-wind var(--d,11s) linear infinite}',
    '@keyframes sra-breathe{0%{opacity:calc(var(--o,1) * .55);transform:translate(-50%,-50%) scale(.96)}100%{opacity:var(--o,1);transform:translate(-50%,-50%) scale(1.06)}}',
    '@keyframes sra-shimmer{0%{opacity:calc(var(--o,1) * .50);transform:translate(-50%,-50%) scaleX(.88)}100%{opacity:var(--o,1);transform:translate(-50%,-50%) scaleX(1.10)}}',
    '@keyframes sra-flicker{0%,100%{opacity:var(--o,1);transform:translate(-50%,-50%) scale(1)}12%{opacity:calc(var(--o,1) * .76);transform:translate(-50%,-50%) scale(1.03)}22%{opacity:calc(var(--o,1) * .96);transform:translate(-50%,-50%) scale(.99)}37%{opacity:calc(var(--o,1) * .68);transform:translate(-50%,-50%) scale(1.04)}50%{opacity:var(--o,1);transform:translate(-50%,-50%) scale(1)}63%{opacity:calc(var(--o,1) * .82);transform:translate(-50%,-50%) scale(1.02)}76%{opacity:calc(var(--o,1) * .97);transform:translate(-50%,-50%) scale(.99)}88%{opacity:calc(var(--o,1) * .72);transform:translate(-50%,-50%) scale(1.03)}}',
    '@keyframes sra-drift{0%{transform:translate(-50%,-50%) translateX(calc(var(--dx,6%) * -1))}100%{transform:translate(-50%,-50%) translateX(var(--dx,6%))}}',
    '@keyframes sra-wisp{0%{opacity:calc(var(--o,1) * .32);transform:translate(-50%,-50%) translateY(4px) skewX(-4deg) scaleX(.9)}100%{opacity:var(--o,1);transform:translate(-50%,-50%) translateY(-6px) skewX(4deg) scaleX(1.06)}}',
    '@keyframes sra-ray{0%{transform:rotate(calc(var(--a,0deg) - var(--s,2deg)))}100%{transform:rotate(calc(var(--a,0deg) + var(--s,2deg)))}}',
    '@keyframes sra-wind{0%{transform:translateX(0) translateY(0) rotate(-2deg);opacity:0}8%{opacity:var(--o,.5)}55%{transform:translateX(-160%) translateY(-10px) rotate(-4deg);opacity:calc(var(--o,.5) * .85)}100%{transform:translateX(-330%) translateY(-2px) rotate(-1deg);opacity:0}}',
    '.sra-still .sra-l,.sra-still .sra-beam,.sra-still .sra-windline{animation:none!important}',
    '.sra-still .sra-windline{opacity:0!important}'
  ].join('\n');

  function injectStyle() {
    if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
    var st = document.createElement('style');
    st.id = STYLE_ID;
    st.textContent = CSS;
    (document.head || document.documentElement).appendChild(st);
  }

  /* ======================================================================
     3. 작은 유틸 — 시드 난수 · 색 변환 · 스프라이트 캐시
     ====================================================================== */
  function hashStr(s) {
    var h = 2166136261, i;
    for (i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function makeRng(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function mod(n, m) { return ((n % m) + m) % m; }
  function lerp(a, b, k) { return a + (b - a) * k; }
  function hexToRgb(hex) {
    var h = String(hex || '#ffffff').replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    return [parseInt(h.slice(0, 2), 16) || 255, parseInt(h.slice(2, 4), 16) || 255, parseInt(h.slice(4, 6), 16) || 255];
  }
  function rgba(hex, a) { var c = hexToRgb(hex); return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; }

  /* 스프라이트: 작은 offscreen canvas 를 종류·색마다 한 번만 그려 캐시 */
  var SPRITES = {};
  var SPRITE_PX = { petal: 32, blossom: 32, glowdot: 64, dust: 32, mote: 32, seed: 32, ember: 32, spray: 32, glint: 96, ripple: 96 };

  function buildSprite(type, color) {
    var c = document.createElement('canvas'), g, u = SPRITE_PX[type] || 32, res = 2, h, half, grd, x;
    if (type === 'glint' || type === 'ripple') {
      c.width = 96 * res; c.height = 16 * res; g = c.getContext('2d'); g.scale(res, res);
      grd = g.createLinearGradient(0, 0, 96, 0);
      grd.addColorStop(0, rgba(color, 0)); grd.addColorStop(.32, rgba(color, .82));
      grd.addColorStop(.5, rgba(color, 1)); grd.addColorStop(.68, rgba(color, .82)); grd.addColorStop(1, rgba(color, 0));
      g.fillStyle = grd; g.fillRect(0, 0, 96, 16);
      // 세로로 부드럽게 깎아 타원 광택으로
      g.globalCompositeOperation = 'destination-in';
      grd = g.createLinearGradient(0, 0, 0, 16);
      grd.addColorStop(0, 'rgba(0,0,0,0)'); grd.addColorStop(.5, 'rgba(0,0,0,1)'); grd.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = grd; g.fillRect(0, 0, 96, 16);
      return c;
    }
    c.width = c.height = u * res; g = c.getContext('2d'); g.scale(res, res);
    half = u / 2;
    if (type === 'petal') {
      grd = g.createRadialGradient(half, half * 1.15, 1, half, half, half);
      grd.addColorStop(0, rgba('#ffffff', .5)); grd.addColorStop(.45, color); grd.addColorStop(1, color);
      g.fillStyle = grd;
      g.beginPath();
      g.moveTo(half, half * 0.16);
      g.bezierCurveTo(half * 1.78, half * 0.46, half * 1.58, half * 1.56, half, half * 1.84);
      g.bezierCurveTo(half * 0.42, half * 1.56, half * 0.22, half * 0.46, half, half * 0.16);
      g.closePath(); g.fill();
    } else if (type === 'blossom') {
      // 메밀꽃: 아주 작은 흰 꽃잎 다섯 장
      // 밝은 한지·꽃밭 위에서도 읽히도록 아주 옅은 먹 그림자를 깔고 그린다
      g.save();
      g.shadowColor = 'rgba(58,48,34,.60)'; g.shadowBlur = 2.2; g.shadowOffsetY = .8;
      g.fillStyle = rgba(color, .97);
      for (x = 0; x < 5; x++) {
        var ang = (Math.PI * 2 * x) / 5 - Math.PI / 2;
        g.save(); g.translate(half, half); g.rotate(ang);
        g.beginPath(); g.ellipse(0, -half * .42, half * .30, half * .44, 0, 0, Math.PI * 2); g.fill();
        g.restore();
      }
      g.restore();
      g.fillStyle = 'rgba(214,180,110,.95)';
      g.beginPath(); g.arc(half, half, half * .16, 0, Math.PI * 2); g.fill();
    } else if (type === 'seed') {
      // 억새씨: 금빛 보드라운 씨 + 잔털
      grd = g.createRadialGradient(half, half, 0, half, half, half);
      grd.addColorStop(0, rgba(color, .95)); grd.addColorStop(.35, rgba(color, .55)); grd.addColorStop(1, rgba(color, 0));
      g.fillStyle = grd; g.fillRect(0, 0, u, u);
      g.strokeStyle = rgba(color, .65); g.lineWidth = 1; g.lineCap = 'round';
      for (x = 0; x < 5; x++) {
        var a2 = -Math.PI / 2 + (x - 2) * .36;
        g.beginPath(); g.moveTo(half, half);
        g.lineTo(half + Math.cos(a2) * half * .74, half + Math.sin(a2) * half * .74); g.stroke();
      }
    } else if (type === 'glowdot' || type === 'ember' || type === 'dust' || type === 'mote' || type === 'spray') {
      grd = g.createRadialGradient(half, half, 0, half, half, half);
      var core = type === 'ember' ? .18 : (type === 'glowdot' ? .16 : .12);
      grd.addColorStop(0, rgba('#ffffff', type === 'spray' || type === 'mote' ? .95 : .85));
      grd.addColorStop(core + .08, rgba(color, .9));
      grd.addColorStop(.42, rgba(color, .34));
      grd.addColorStop(1, rgba(color, 0));
      g.fillStyle = grd; g.fillRect(0, 0, u, u);
    }
    return c;
  }
  function getSprite(type, color) {
    var key = type + '|' + color;
    if (!SPRITES[key]) SPRITES[key] = buildSprite(type, color);
    return SPRITES[key];
  }

  /* ======================================================================
     4. 배경 cover 좌표계 — 그림(1344×756)과 똑같이 잘리는 좌표로 맞춤
        host 크기 W×H, focus 'x% y%' (CSS background-position 과 같은 뜻)
        → frame rect(fx, fy, fw, fh)를 host 픽셀 좌표로 계산
     ====================================================================== */
  function parseFocus(pos) {
    var m = /^\s*([\d.]+)%\s+([\d.]+)%\s*$/.exec(pos || '');
    return m ? [Math.max(0, Math.min(1, parseFloat(m[1]) / 100)), Math.max(0, Math.min(1, parseFloat(m[2]) / 100))] : [.5, .5];
  }
  function coverRect(W, H, px, py) {
    var s = Math.max(W / IMG_W, H / IMG_H), fw = IMG_W * s, fh = IMG_H * s;
    return { x: -(fw - W) * px, y: -(fh - H) * py, w: fw, h: fh };
  }

  /* ======================================================================
     5. 컨트롤러
     ====================================================================== */
  var live = [];          // 살아 있는 컨트롤러
  var globalStill = false;
  var reducedQP = null, reducedOn = false, reducedBound = false;

  function prefersReduced() {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return !!window.matchMedia(REDUCE_Q).matches;
  }
  function reducedNow() {
    if (typeof window !== 'undefined' && window.matchMedia) return prefersReduced();
    return reducedOn;
  }
  function bindReduced() {
    if (reducedBound || typeof window === 'undefined' || !window.matchMedia) return;
    reducedBound = true;
    try {
      reducedQP = window.matchMedia(REDUCE_Q);
      var onChange = function () { reducedOn = !!reducedQP.matches; refreshAll(); };
      reducedOn = !!reducedQP.matches;
      if (reducedQP.addEventListener) reducedQP.addEventListener('change', onChange);
      else if (reducedQP.addListener) reducedQP.addListener(onChange);
    } catch (e) {}
  }
  function refreshAll() {
    var i;
    for (i = 0; i < live.length; i++) live[i]._sync();
  }

  function createController(host, spaceId, opts) {
    injectStyle(); bindReduced();
    opts = opts || {};
    if (typeof window !== 'undefined' && window.getComputedStyle) {
      try { if (window.getComputedStyle(host).position === 'static') host.style.position = 'relative'; } catch (e) {}
    }

    var root = document.createElement('div');
    root.className = 'sra';
    root.setAttribute('aria-hidden', 'true');
    var scene = document.createElement('div');
    scene.className = 'sra-scene';
    var canvas = document.createElement('canvas');
    canvas.className = 'sra-canvas';
    root.appendChild(scene);
    root.appendChild(canvas);
    host.appendChild(root);

    var ctx = canvas.getContext ? canvas.getContext('2d') : null;
    var space = null, spec = null, parts = [], layers = 0;
    var W = 1, H = 1, fw = 1, fh = 1, fx = 0, fy = 0, dpr = 1;
    var posX = .5, posY = .5, customPos = null;
    var t = 0, last = 0, frames = 0, raf = 0;
    var still = !!(opts.still || opts.stillMode);
    var manualPause = false, visible = true, destroyed = false;
    var io = null, ro = null;

    function isStill() { return still || globalStill || reducedNow(); }
    function isRunning() { return !destroyed && !manualPause && visible && !isStill() && !document.hidden; }

    /* ── 레이아웃: host 크기 + cover 프레임 ── */
    function layout() {
      W = Math.max(1, host.clientWidth || host.offsetWidth || 1);
      H = Math.max(1, host.clientHeight || host.offsetHeight || 1);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      var cw = Math.round(W * dpr), ch = Math.round(H * dpr);
      if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var r = coverRect(W, H, posX, posY);
      fx = r.x; fy = r.y; fw = r.w; fh = r.h;
      scene.style.left = fx + 'px'; scene.style.top = fy + 'px';
      scene.style.width = fw + 'px'; scene.style.height = fh + 'px';
    }

    /* ── CSS 레이어 만들기 ── */
    function buildLayers() {
      scene.innerHTML = ''; layers = 0;
      var list = spec.fx || [], i, j, f, el;
      for (i = 0; i < list.length; i++) {
        f = list[i];
        if (f.k === 'rays') {
          el = document.createElement('div');
          el.className = 'sra-rays';
          var beams = f.beams || [];
          for (j = 0; j < beams.length; j++) {
            var b = beams[j], beam = document.createElement('span');
            beam.className = 'sra-beam';
            beam.style.left = f.x + '%'; beam.style.top = f.y + '%';
            beam.style.setProperty('--a', b.a + 'deg');
            beam.style.setProperty('--s', (b.s != null ? b.s : 2.5) + 'deg');
            beam.style.setProperty('--w', b.w + 'px');
            beam.style.setProperty('--l', b.l + '%');
            beam.style.setProperty('--c', b.c || f.c);
            beam.style.setProperty('--o', b.o != null ? b.o : .6);
            beam.style.setProperty('--d', (b.d || 9) + 's');
            if (b.delay) beam.style.animationDelay = b.delay + 's';
            el.appendChild(beam); layers++;
          }
          scene.appendChild(el);
          continue;
        }
        if (f.k === 'wind') {
          el = document.createElement('div');
          el.className = 'sra-windwrap';
          var ls = f.lines || [];
          for (j = 0; j < ls.length; j++) {
            var wl = ls[j], line = document.createElement('span');
            line.className = 'sra-windline';
            line.style.top = wl.y + '%';
            line.style.width = wl.w + '%';
            line.style.height = (wl.h || 16) + 'px';
            line.style.borderTopWidth = (wl.b || 1.6) + 'px';
            line.style.setProperty('--o', wl.o != null ? wl.o : .5);
            line.style.setProperty('--d', (wl.d || 11) + 's');
            if (wl.delay) line.style.animationDelay = wl.delay + 's';
            el.appendChild(line); layers++;
          }
          scene.appendChild(el);
          continue;
        }
        el = document.createElement('span');
        el.className = 'sra-l sra-' + f.k;
        el.style.left = f.x + '%'; el.style.top = f.y + '%';
        el.style.width = f.w + '%'; el.style.height = f.h + '%';
        el.style.setProperty('--c', f.c);
        el.style.setProperty('--o', f.o != null ? f.o : 1);
        el.style.setProperty('--dx', (f.dx != null ? f.dx : 6) + '%');
        el.style.setProperty('--d', (f.d || 9) + 's');
        el.style.animationName = f.anim || 'sra-breathe';
        el.style.animationDuration = (f.d || 9) + 's';
        el.style.animationTimingFunction = 'ease-in-out';
        el.style.animationIterationCount = 'infinite';
        el.style.animationDirection = 'alternate';
        if (f.delay) el.style.animationDelay = f.delay + 's';
        scene.appendChild(el); layers++;
      }
    }

    /* ── 파티클 준비 (공간 시드 고정 → 매번 같은 그림) ── */
    function pickRegion(regs, r) {
      var total = 0, i;
      for (i = 0; i < regs.length; i++) total += regs[i][4] != null ? regs[i][4] : 1;
      var k = r() * total;
      for (i = 0; i < regs.length; i++) {
        k -= (regs[i][4] != null ? regs[i][4] : 1);
        if (k <= 0) return regs[i];
      }
      return regs[regs.length - 1];
    }
    function buildParts() {
      parts = [];
      var groups = spec.parts || [], gi, pi;
      for (gi = 0; gi < groups.length; gi++) {
        var grp = groups[gi];
        var r = makeRng((spec.seed || 1) * 7919 + gi * 104729 + 17);
        for (pi = 0; pi < grp.n; pi++) {
          var reg = pickRegion(grp.reg, r);
          var x0 = lerp(reg[0], reg[2], r()), y0 = lerp(reg[1], reg[3], r());
          var color = grp.colors[Math.floor(r() * grp.colors.length) % grp.colors.length];
          var p = {
            type: grp.type, color: color, blend: grp.blend || 'source-over',
            x0: x0, y0: y0, rx0: reg[0], ry0: reg[1], rw: Math.max(.001, reg[2] - reg[0]), rh: Math.max(.001, reg[3] - reg[1]),
            vx: grp.vx ? lerp(grp.vx[0], grp.vx[1], r()) : 0, vy: grp.vy ? lerp(grp.vy[0], grp.vy[1], r()) : 0,
            sway: lerp(grp.sway[0], grp.sway[1], r()), sw: lerp(grp.sw[0], grp.sw[1], r()),
            rot: 0, rotSpd: grp.rot ? lerp(grp.rot[0], grp.rot[1], r()) : 0,
            alpha: lerp(grp.alpha[0], grp.alpha[1], r()), tw: grp.tw ? lerp(grp.tw[0], grp.tw[1], r()) : 0,
            ph: r() * 6.2832, ph2: r() * 6.2832,
            size: lerp(grp.size[0], grp.size[1], r()),
            mode: grp.rise ? 'rise' : 'drift',
            rise: grp.rise ? lerp(grp.rise[0], grp.rise[1], r()) : 0,
            dur: grp.dur ? lerp(grp.dur[0], grp.dur[1], r()) : 3,
            sp: getSprite(grp.type, color)
          };
          if (p.mode === 'rise') p.ph = r();       // life 위상
          parts.push(p);
        }
      }
    }

    /* ── 그리기 ── */
    function draw(now) {
      if (!ctx) return;
      ctx.clearRect(0, 0, W, H);
      var i, p, px, py, a, sc, rot, w, h, k, al, life, s, dx, dy, blend = '';
      for (i = 0; i < parts.length; i++) {
        p = parts[i];
        if (p.blend !== blend) { ctx.globalCompositeOperation = p.blend; blend = p.blend; }
        if (p.mode === 'rise') {
          life = mod(now / p.dur + p.ph, 1);
          s = Math.sin(Math.PI * life);
          px = fx + (p.x0 + p.vx * life * p.dur) * fw + Math.sin(now * p.sw + p.ph2) * p.sway;
          py = fy + (p.y0 - p.rise * life) * fh;
          a = p.alpha * Math.pow(s > 0 ? s : 0, .85);
          sc = .55 + .55 * s;
        } else {
          px = fx + (p.rx0 + mod((p.x0 - p.rx0) + p.vx * now, p.rw)) * fw + Math.sin(now * p.sw + p.ph2) * p.sway;
          py = fy + (p.ry0 + mod((p.y0 - p.ry0) + p.vy * now, p.rh)) * fh + Math.cos(now * p.sw * .63 + p.ph2) * p.sway * .38;
          if (p.tw) {
            k = .5 + .5 * Math.sin(now * p.tw + p.ph);
            if (p.type === 'glint' || p.type === 'ripple') {
              a = p.alpha * (.20 + .80 * Math.pow(k, 1.7));
              sc = .76 + .52 * k;
            } else if (p.type === 'glowdot' || p.type === 'ember') {
              a = p.alpha * (.38 + .62 * Math.pow(k, 1.5));
              sc = .86 + .30 * k;
            } else {
              a = p.alpha * (.55 + .45 * k);
              sc = 1;
            }
          } else { a = p.alpha; sc = 1; }
          rot = p.rotSpd ? p.ph + p.rotSpd * now : 0;
        }
        if (a <= .004) continue;

        switch (p.type) {
          case 'petal': w = p.size; h = p.size * 1.35; break;
          case 'blossom': w = p.size * sc; h = p.size * sc; break;
          case 'glowdot': w = h = p.size * 4.2 * sc; break;
          case 'dust': w = h = p.size * 3.0 * sc; break;
          case 'mote': w = h = p.size * 2.8 * sc; break;
          case 'seed': w = h = p.size * 2.5 * sc; break;
          case 'ember': w = h = p.size * 2.8 * sc; break;
          case 'spray': w = h = p.size * 2.4 * sc; break;
          case 'glint': case 'ripple':
            w = p.size * sc; h = Math.max(2.8, p.size * .24); break;
          default: w = h = p.size;
        }
        ctx.globalAlpha = Math.max(0, Math.min(1, a));
        if (p.rotSpd) {
          ctx.save(); ctx.translate(px, py); ctx.rotate(rot);
          ctx.drawImage(p.sp, -w / 2, -h / 2, w, h); ctx.restore();
        } else {
          ctx.drawImage(p.sp, px - w / 2, py - h / 2, w, h);
        }
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      frames++;
    }

    function drawStatic() { draw(spec.staticT != null ? spec.staticT : 4.2); }

    /* ── 재생 제어 ── */
    function tick(now) {
      raf = 0;
      if (!isRunning()) return;
      if (!last) last = now;
      if (now - last < 30) { raf = requestAnimationFrame(tick); return; }   // ≈30fps 상한 (가볍게)
      var dt = Math.min(.1, (now - last) / 1000);
      last = now; t += dt;
      draw(t);
      raf = requestAnimationFrame(tick);
    }
    function stopLoop() {
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
      last = 0;
    }
    function sync() {
      if (destroyed) return;
      var st = isStill();
      root.classList.toggle('sra-still', st);
      root.setAttribute('data-sra-still', st ? '1' : '0');
      if (st) {
        stopLoop();
        if (spec) drawStatic();
      } else if (isRunning()) {
        root.setAttribute('data-sra-running', '1');
        if (!raf) { last = 0; raf = requestAnimationFrame(tick); }
        return;
      }
      root.setAttribute('data-sra-running', '0');
    }

    /* ── 공간 설정 ── */
    function setSpace(id, o) {
      if (!SPACES[id]) { id = id || space; if (!SPACES[id]) return ctrl; }
      space = id; spec = SPACES[id];
      root.setAttribute('data-sra-space', id);
      root.style.setProperty('--sra-accent', spec.theme || '#a6392f');
      if (customPos == null) { var f = parseFocus(spec.pos); posX = f[0]; posY = f[1]; }
      buildLayers();
      buildParts();
      layout();
      if (o && 'still' in o) still = !!o.still;
      if (o && 'stillMode' in o) still = !!o.stillMode;
      t = 0; frames = 0;
      sync();
      if (isStill()) drawStatic(); else draw(0);
      return ctrl;
    }

    function setStill(v) { still = !!v; sync(); return ctrl; }
    function setCover(pos) {
      if (pos == null) { customPos = null; if (spec) { var f = parseFocus(spec.pos); posX = f[0]; posY = f[1]; } }
      else { var p = parseFocus(pos); customPos = pos; posX = p[0]; posY = p[1]; }
      layout(); if (spec) { if (isStill()) drawStatic(); else draw(t); }
      return ctrl;
    }
    function pause() { manualPause = true; sync(); return ctrl; }
    function resume() { manualPause = false; sync(); return ctrl; }
    function redraw(at) { if (spec) draw(at != null ? at : (isStill() ? (spec.staticT || 4.2) : t)); return ctrl; }
    function stats() {
      return {
        version: VERSION, space: space, name: spec ? spec.name : null,
        still: isStill(), reduced: reducedNow(), running: !!raf, visible: visible, manualPause: manualPause,
        frames: frames, particles: parts.length, layers: layers,
        cover: { x: Math.round(fx), y: Math.round(fy), w: Math.round(fw), h: Math.round(fh), posX: posX, posY: posY, W: W, H: H }
      };
    }
    function destroy() {
      if (destroyed) return;
      destroyed = true; stopLoop();
      if (io) { try { io.disconnect(); } catch (e) {} }
      if (ro) { try { ro.disconnect(); } catch (e) {} }
      if (root.parentNode) root.parentNode.removeChild(root);
      if (host.__sra === ctrl) { try { delete host.__sra; } catch (e) { host.__sra = null; } }
      var idx = live.indexOf(ctrl); if (idx >= 0) live.splice(idx, 1);
    }

    /* ── 크기·가시성 반응 ── */
    var onResize = function () { layout(); if (spec) { if (isStill()) drawStatic(); else draw(t); } };
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(onResize); try { ro.observe(host); } catch (e) {}
    }
    window.addEventListener && window.addEventListener('resize', onResize);
    var onVis = function () { sync(); };
    document.addEventListener && document.addEventListener('visibilitychange', onVis);
    if (typeof IntersectionObserver !== 'undefined') {
      io = new IntersectionObserver(function (es) {
        visible = es[0] ? es[0].isIntersecting : true; sync();
      }, { threshold: 0.01 });
      try { io.observe(host); } catch (e) {}
    }

    var ctrl = {
      el: root, host: host, canvas: canvas, scene: scene,
      setSpace: setSpace, setStill: setStill, setCover: setCover,
      pause: pause, resume: resume, redraw: redraw, stats: stats, destroy: destroy,
      get space() { return space; },
      _sync: sync
    };
    host.__sra = ctrl;
    live.push(ctrl);

    var initial = spaceId || (opts && opts.space) || host.getAttribute('data-sinrok-ambient') || 'flowerfield';
    setSpace(initial, opts);
    return ctrl;
  }

  /* ======================================================================
     6. 공개 API
     ====================================================================== */
  function resolve(el) { return typeof el === 'string' ? document.querySelector(el) : el; }
  function show(el, spaceId, opts) {
    el = resolve(el);
    if (!el || !document || !document.createElement) return null;
    opts = opts || {};
    var c = el.__sra;
    if (!c) c = createController(el, spaceId, opts);
    else {
      if ('coverPos' in opts) c.setCover(opts.coverPos);
      if ('still' in opts) c.setStill(!!opts.still);
      if ('stillMode' in opts) c.setStill(!!opts.stillMode);
      if (spaceId) c.setSpace(spaceId, opts);
      else c._sync();
    }
    return c;
  }
  function setStill(v) { globalStill = !!v; refreshAll(); }
  function autoMount(root) {
    if (typeof document === 'undefined') return [];
    var els = (root || document).querySelectorAll('[data-sinrok-ambient]'), out = [], i;
    for (i = 0; i < els.length; i++) out.push(show(els[i], els[i].getAttribute('data-sinrok-ambient')));
    return out;
  }
  function focus(spaceId) { var s = SPACES[spaceId]; return s ? s.pos : '50% 50%'; }

  return {
    VERSION: VERSION,
    SPACES: SPACES,
    focus: focus,
    show: show,
    attach: function (el, opts) { el = resolve(el); if (!el) return null; return show(el, (opts && opts.space) || null, opts); },
    mount: function (el, opts) {
      el = resolve(el); if (!el) return null; opts = opts || {};
      return show(el, opts.space || el.getAttribute('data-sinrok-ambient') || 'flowerfield', opts);
    },
    get: function (el) { el = resolve(el); return el && el.__sra ? el.__sra : null; },
    setSpace: function (el, spaceId, opts) { el = resolve(el); if (!el || !el.__sra) return null; return el.__sra.setSpace(spaceId, opts); },
    setStill: setStill,
    isReduced: function () { return reducedNow(); },
    autoMount: autoMount,
    list: function () { return live.slice(); }
  };
});
