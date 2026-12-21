/* ==========================================================================
   제주신록 (神錄) · v2 수묵담채 캐릭터 모션 모듈  —  sinrok-motion.js
   · 투명 PNG 프레임(frames/<god>.png, _blink, _talk, _happy)을 겹쳐 두고
     눈 깜빡임 · 말할 때 입 벙긋 · 기쁨 표정을 "프레임 전환"으로 보여 줍니다.
   · 9신 전원(백주또·삼승할망·자청비·설문대할망·영등할망·요왕·궤네깃또·백조 십일도령·칠성신)
     이 4표정 프레임을 가집니다 (v2.1, 2026-12-19).
   · 숨쉬기 · 미세 부유 · 아우라 · 바닥 그림자 · 신별 파티클(붉은 실, 꽃잎,
     금빛 기운, 씨앗, 물방울, 깃털 …)은 sinrok-motion.css 가 그립니다.
   · 클래식 스크립트: <script src="sinrok-motion.js"></script> → window.SinrokMotion
     ES 모듈:          import SinrokMotion from './sinrok-motion.mjs'
   · 저모션(prefers-reduced-motion) 사용자에게는 자동으로 정지 상태로 붙습니다.

   ── 가장 빠른 사용 ──────────────────────────────────────────────────────
   <link rel="stylesheet" href="sinrok-motion.css">
   <script src="sinrok-motion.js"></script>
   <div class="srm-host" data-sinrok-motion="baekjutto"></div>
   <script>SinrokMotion.autoMount();</script>

   ── 직접 제어 ───────────────────────────────────────────────────────────
   const c = SinrokMotion.mount(host, {god:'baekjutto'});
   c.blink();                     // 한 번 깜빡
   c.speak('자손 신들 보내 주어 고맙구나.'); // 글자 수에 맞춰 입 벙긋 (Promise)
   c.speak();                     // 끝없이 벙긋 (TTS 읽는 동안) → c.stopTalking()
   c.happy(3200);                 // 3.2초 기쁨 표정 (반달 눈웃음 + 폴짝)
   c.setEmotion('happy');         // 유지. c.setEmotion('neutral') 로 되돌림
   c.setParticles(false);         // 파티클 끔/켬
   c.setStill(true);              // 모든 움직임 끔 (스크린샷·인쇄)
   c.destroy();                   // 정리
   ========================================================================== */
(function (global, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else global.SinrokMotion = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var VERSION = '2.1.0';
  var script = (typeof document !== 'undefined' && document.currentScript) || null;
  var AUTO_BASE = script && script.src ? script.src.replace(/[^\/]*$/, '') + 'frames/' : 'frames/';
  var basePath = null;                       // null → AUTO_BASE

  /* 신 9명 메타 — 표정 프레임 보유 여부와 파티클 프리셋 */
  var GODS = {
    baekjutto:   { name: '백주또',        frames: true,  role: '제주 마을 당신들의 어머니' },
    samseung:    { name: '삼승할망',      frames: true,  role: '아기와 아이를 돌보는 생명의 신' },
    jacheongbi:  { name: '자청비',        frames: true,  role: '오곡 씨앗을 가져온 농사의 여신' },
    seolmundae:  { name: '설문대할망',    frames: true,  role: '치마폭 흙으로 섬을 만든 대지 여신' },
    yeongdeung:  { name: '영등할망',      frames: true,  role: '봄바람을 타고 오는 바다·바람의 여신' },
    yowang:      { name: '요왕',          frames: true,  role: '동해 바닷속 궁궐의 임금' },
    gwenegeotto:{ name: '궤네깃또',      frames: true,  role: '무쇠 상자를 타고 온 김녕의 청년 장수' },
    sibil:       { name: '백조 십일도령', frames: true,  role: '와흘 마을을 지키는 고요한 젊은 신' },
    chilseong:   { name: '칠성신',        frames: true,  role: '곡식 곳간과 집안을 지키는 뱀신' },
    gusamsueng:  { name: '저승할망',      frames: true,  role: '아기 점지 자리를 내어 주고 저승으로 물러난 할망' }
  };
  var FRAME_IDS = ['base', 'blink', 'talk', 'happy'];

  /* 파티클 프리셋 — 좌표·크기는 3:4 캔버스 기준 %.
     type: ember | petal | seed | grain | dust | leaf | bubble | ring | mote | spark | feather | light */
  var PARTICLES = {
    baekjutto: [
      { type: 'ember', n: 9,  x: [26, 74], y: [46, 66], rise: [90, 200], dx: [-16, 16], d: [4.6, 8.2], s: [.7, 1.35], o: [.6, .95] },
      { type: 'light', n: 6,  x: [20, 80], y: [34, 78], d: [2.8, 5.2],  s: [.7, 1.3],  o: [.5, .95] },
      { type: 'ember', n: 4,  x: [56, 84], y: [28, 56], rise: [60, 140], dx: [-10, 12], d: [5.2, 8.8], s: [.5, 1.0], o: [.45, .85] }
    ],
    samseung: [
      { type: 'petal', n: 10, x: [48, 92], y: [18, 52], dx: [-150, -40], dy: [60, 170], rot: [260, 520], d: [6.5, 11], s: [.7, 1.35], o: [.75, 1] },
      { type: 'light', n: 8,  x: [22, 82], y: [24, 76], d: [2.8, 5.4],  s: [.7, 1.4],  o: [.55, .95] },
      { type: 'petal', n: 4,  x: [18, 52], y: [42, 72], dx: [60, 150],  dy: [50, 140], rot: [220, 480], d: [7.5, 12], s: [.6, 1.1], o: [.65, .95] }
    ],
    jacheongbi: [
      { type: 'seed',  n: 9,  x: [46, 86], y: [36, 78], rise: [70, 170], dx: [-30, 34], d: [5, 9], s: [.8, 1.3], o: [.7, 1] },
      { type: 'light', n: 5,  x: [24, 80], y: [30, 76], d: [3, 5.5],  s: [.7, 1.2],  o: [.5, .9] }
    ],
    seolmundae: [
      { type: 'dust', n: 9,  x: [12, 88], y: [62, 92], dx: [-60, 60], dy: [-50, 30], d: [6, 10], s: [.8, 1.6], o: [.45, .8] },
      { type: 'leaf', n: 4,  x: [10, 88], y: [50, 84], dx: [-80, 80], dy: [-70, -10], rot: [240, 480], d: [7, 11], s: [.8, 1.2], o: [.7, .95] }
    ],
    yeongdeung: [
      { type: 'bubble', n: 7, x: [16, 88], y: [40, 88], rise: [80, 180], dx: [-20, 20], d: [5, 9], s: [.6, 1.2], o: [.6, .95] },
      { type: 'mote',   n: 7, x: [10, 90], y: [24, 78], d: [3, 6], s: [.7, 1.4], o: [.5, .9] },
      { type: 'seed',   n: 5, x: [30, 88], y: [34, 76], rise: [50, 130], dx: [20, 80], d: [6, 10], s: [.7, 1.1], o: [.7, .95] }
    ],
    yowang: [
      { type: 'bubble', n: 8, x: [14, 88], y: [58, 94], rise: [90, 200], dx: [-14, 14], d: [5.4, 9.4], s: [.6, 1.3], o: [.55, .9] },
      { type: 'ring',   n: 4, x: [18, 84], y: [84, 93], d: [5, 8], s: [.7, 1.2], o: [.5, .8] },
      { type: 'mote',   n: 5, x: [30, 76], y: [30, 70], d: [3, 5.5], s: [.7, 1.2], o: [.5, .85] }
    ],
    gwenegeotto: [
      { type: 'spark', n: 9, x: [54, 86], y: [56, 82], rise: [80, 190], dx: [-18, 22], d: [3.6, 7], s: [.7, 1.3], o: [.65, 1] },
      { type: 'dust',  n: 5, x: [10, 70], y: [72, 94], dx: [-40, 40], dy: [-40, 10], d: [6, 10], s: [.8, 1.4], o: [.4, .7] }
    ],
    sibil: [
      { type: 'feather', n: 8, x: [42, 86], y: [18, 56], dx: [-110, -20], dy: [70, 170], rot: [160, 380], d: [7, 12], s: [.7, 1.25], o: [.7, .95] },
      { type: 'mote',    n: 6, x: [20, 82], y: [24, 78], d: [3, 5.5], s: [.7, 1.3], o: [.45, .85] }
    ],
    chilseong: [
      { type: 'grain', n: 10, x: [14, 86], y: [36, 86], d: [2.8, 5.6], s: [.8, 1.6], o: [.6, 1] },
      { type: 'light', n: 5,  x: [22, 80], y: [30, 72], d: [3.4, 6], s: [.7, 1.2], o: [.45, .85] }
    ],
    gusamsueng: [
      { type: 'mote', n: 8, x: [18, 84], y: [20, 80], d: [3.2, 6], s: [.7, 1.3], o: [.4, .8] }
    ]
  };

  /* 백주또 붉은 실 오버레이 — 864×1152 캔버스 좌표 */
  var THREAD_SVG =
    '<svg class="srm-thread" viewBox="0 0 864 1152" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">' +
      '<path d="M470 556 C 540 520 596 468 634 418 S 692 372 706 358"/>' +
      '<path class="thin" d="M470 566 C 440 604 398 642 342 652 S 282 642 258 626"/>' +
      '<path class="thin" d="M476 546 C 526 498 586 498 626 430"/>' +
      '<path class="gold" d="M470 556 C 540 520 596 468 634 418 S 692 372 706 358"/>' +
      '<path class="gold" d="M470 566 C 440 604 398 642 342 652 S 282 642 258 626"/>' +
    '</svg>';

  function prefersReduced() {
    try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }
    catch (e) { return false; }
  }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function resolveBase(opt) { return opt || basePath || AUTO_BASE; }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;'); }

  /* 파티클 DOM 생성 */
  function buildParticles(fx, god, opts) {
    var preset = PARTICLES[god] || [];
    var density = opts && opts.density != null ? opts.density : 1;
    var html = '';
    if (god === 'baekjutto' && (opts && opts.thread !== false)) html += THREAD_SVG;
    for (var p = 0; p < preset.length; p++) {
      var rule = preset[p];
      var n = Math.max(0, Math.round(rule.n * density));
      for (var i = 0; i < n; i++) {
        var x = rnd(rule.x[0], rule.x[1]), y = rnd(rule.y[0], rule.y[1]);
        var d = rnd(rule.d[0], rule.d[1]);
        var dl = -rnd(0, d);                              // 음수 지연 → 처음부터 흐르는 듯
        var dx = rule.dx ? rnd(rule.dx[0], rule.dx[1]) : 0;
        var dy = rule.dy ? rnd(rule.dy[0], rule.dy[1]) : 0;
        var style = '--x:' + x.toFixed(1) + '%;--y:' + y.toFixed(1) + '%;--d:' + d.toFixed(2) + 's;--dl:' + dl.toFixed(2) + 's;--dx:' + dx.toFixed(1) + 'px;--dy:' + dy.toFixed(1) + 'px;';
        if (rule.rise) style += '--rise:' + rnd(rule.rise[0], rule.rise[1]).toFixed(0) + 'px;';
        if (rule.s) style += '--s:' + rnd(rule.s[0], rule.s[1]).toFixed(2) + ';';
        if (rule.o) style += '--o:' + rnd(rule.o[0], rule.o[1]).toFixed(2) + ';';
        if (rule.rot) style += '--rot:' + rnd(rule.rot[0], rule.rot[1]).toFixed(0) + 'deg;';
        html += '<span class="srm-p srm-p--' + rule.type + '" style="' + style + '"></span>';
      }
    }
    fx.innerHTML = html;
  }

  /* ── 컨트롤러 만들기 ────────────────────────────────────────────────── */
  function mount(host, opts) {
    if (typeof host === 'string') host = document.querySelector(host);
    if (!host || !host.ownerDocument) return null;
    opts = opts || {};
    if (host.__srm) { host.__srm.destroy(); }

    var doc = host.ownerDocument;
    var god = opts.god || host.getAttribute('data-god') || host.getAttribute('data-sinrok-motion') || 'baekjutto';
    var meta = GODS[god] || { name: god, frames: false, role: '' };
    var hasFrames = !!meta.frames && opts.expressions !== false && host.getAttribute('data-expressions') !== '0';
    var useParticles = opts.particles !== undefined ? !!opts.particles : host.getAttribute('data-particles') !== '0';
    var autoBlink = opts.autoblink !== false && host.getAttribute('data-autoblink') !== '0';
    var density = opts.density != null ? opts.density : (host.getAttribute('data-density') ? parseFloat(host.getAttribute('data-density')) : undefined);
    var still = !!opts.still || host.getAttribute('data-still') === 'true' || prefersReduced();
    var root = resolveBase(opts.basePath);
    var alt = opts.alt || host.getAttribute('data-alt') || (meta.name + ' 일러스트');

    var frames = { base: root + god + '.png' };
    if (hasFrames) { frames.blink = root + god + '_blink.png'; frames.talk = root + god + '_talk.png'; frames.happy = root + god + '_happy.png'; }

    var el = doc.createElement('div');
    el.className = 'srm' + (hasFrames ? '' : ' srm--noexpr') + (still ? ' is-still' : '');
    el.setAttribute('data-god', god);
    el.setAttribute('role', 'img');
    el.setAttribute('aria-label', alt);

    var framesHtml = '';
    for (var fi = 0; fi < FRAME_IDS.length; fi++) {
      var key = FRAME_IDS[fi];
      if (!frames[key]) continue;
      framesHtml += '<img class="srm-frame" data-frame="' + key + '" src="' + esc(frames[key]) + '" alt="" draggable="false" decoding="async"' + (key === 'base' ? '' : ' aria-hidden="true"') + '>';
    }
    el.innerHTML =
      '<div class="srm-stage">' +
        '<span class="srm-aura" aria-hidden="true"></span>' +
        '<div class="srm-rig">' + framesHtml + '</div>' +
      '</div>' +
      '<span class="srm-shadow" aria-hidden="true"></span>' +
      '<div class="srm-fx' + (useParticles ? '' : ' is-off') + '" aria-hidden="true"></div>';

    host.innerHTML = '';
    host.appendChild(el);

    var fx = el.querySelector('.srm-fx');
    var rig = el.querySelector('.srm-rig');
    if (useParticles) buildParticles(fx, god, { density: density, thread: opts.thread });

    /* 프레임 미리 받기 (전환 깜빡임 방지) */
    if (typeof Image !== 'undefined') {
      for (var fk in frames) { if (Object.prototype.hasOwnProperty.call(frames, fk)) { var im = new Image(); im.src = frames[fk]; } }
    }

    /* ── 상태·타이머 ── */
    var destroyed = false;
    var timers = [], intervals = [];
    function later(fn, ms) { var id = setTimeout(function () { if (!destroyed) fn(); }, ms); timers.push(id); return id; }
    function clearTimers() { timers.forEach(clearTimeout); timers = []; intervals.forEach(clearInterval); intervals = []; }

    /* 눈 깜빡임 */
    var blinkOff = null, blinkLoop = null;
    function blink() {
      if (destroyed || still || !hasFrames) return;
      if (blinkOff) clearTimeout(blinkOff);
      el.classList.add('is-blink');
      blinkOff = later(function () { el.classList.remove('is-blink'); }, 115);
      if (Math.random() < 0.22) {
        later(function () { if (destroyed || still) return; el.classList.add('is-blink'); blinkOff = later(function () { el.classList.remove('is-blink'); }, 105); }, 270);
      }
      emit('srm:blink');
    }
    function scheduleBlink() {
      if (destroyed || still || !autoBlink || !hasFrames) return;
      blinkLoop = later(function () { blink(); scheduleBlink(); }, rnd(2600, 5600));
    }

    /* 말하기 — 입 벙긋 리듬 */
    var talking = false, tickId = null, endId = null, talkResolve = null;
    function mouthStep(open) {
      if (!talking || destroyed) return;
      el.classList.toggle('is-mouth-open', open);
      tickId = setTimeout(function () { mouthStep(!open); }, open ? rnd(105, 175) : rnd(70, 125));
    }
    function speak(input, options) {
      if (destroyed) return Promise.resolve();
      options = options || {};
      stopTalking();
      var ms = 0;
      if (typeof input === 'number') ms = input;
      else if (typeof input === 'string') ms = options.ms || Math.max(900, Math.min(7500, input.replace(/\s/g, '').length * 92));
      talking = true;
      el.classList.remove('is-blink', 'is-mouth-open');
      el.classList.add('is-talking');
      el.classList.toggle('is-mouth-open', true);
      tickId = setTimeout(function () { mouthStep(false); }, rnd(110, 170));
      emit('srm:talkstart', { ms: ms });
      return new Promise(function (resolve) {
        talkResolve = resolve;
        if (ms > 0) endId = later(function () { stopTalking(); }, ms);
      });
    }
    function stopTalking() {
      var was = talking;
      talking = false;
      if (tickId) { clearTimeout(tickId); tickId = null; }
      if (endId) { clearTimeout(endId); endId = null; }
      el.classList.remove('is-talking', 'is-mouth-open');
      if (was) emit('srm:talkend');
      if (talkResolve) { var r = talkResolve; talkResolve = null; r(); }
    }

    /* 기쁨 표정 */
    var happyTimer = null;
    function happy(ms) {
      if (destroyed) return;
      if (ms === undefined) ms = 3200;
      el.classList.remove('is-blink');
      el.classList.add('is-happy');
      if (happyTimer) clearTimeout(happyTimer);
      if (ms > 0) happyTimer = later(function () { el.classList.remove('is-happy'); }, ms);
      emit('srm:happy');
    }
    function setEmotion(emo, ms) {
      if (emo === 'happy') happy(ms);
      else { if (happyTimer) { clearTimeout(happyTimer); happyTimer = null; } el.classList.remove('is-happy'); }
    }

    function setParticles(on) { fx.classList.toggle('is-off', !on); }
    function setStill(on) {
      still = !!on;
      el.classList.toggle('is-still', still);
      if (still) { stopTalking(); el.classList.remove('is-blink', 'is-happy', 'is-mouth-open'); clearTimers(); }
      else scheduleBlink();
    }
    function pause() { el.classList.add('is-paused'); }
    function resume() { el.classList.remove('is-paused'); }
    function emit(name, detail) {
      try { el.dispatchEvent(new CustomEvent(name, { bubbles: true, detail: detail || {} })); } catch (e) {}
    }
    function destroy() {
      destroyed = true;
      clearTimers();
      if (tickId) clearTimeout(tickId);
      if (happyTimer) clearTimeout(happyTimer);
      if (blinkOff) clearTimeout(blinkOff);
      if (talkResolve) { var r = talkResolve; talkResolve = null; r(); }
      if (el.parentNode) el.parentNode.removeChild(el);
      try { delete host.__srm; } catch (e) { host.__srm = null; }
    }

    var ctl = {
      host: host, el: el, god: god, meta: meta, frames: frames, hasExpressions: hasFrames,
      blink: blink, speak: speak, talk: speak, stopTalking: stopTalking,
      happy: happy, setEmotion: setEmotion, setParticles: setParticles,
      setStill: setStill, pause: pause, resume: resume, destroy: destroy,
      get talking() { return talking; },
      get still() { return still; }
    };
    host.__srm = ctl;

    if (!still) scheduleBlink();
    return ctl;
  }

  /* 자동 마운트: [data-sinrok-motion="god"] 를 전부 붙임 */
  function autoMount(root) {
    root = root || (typeof document !== 'undefined' ? document : null);
    if (!root) return [];
    var nodes = root.querySelectorAll ? root.querySelectorAll('[data-sinrok-motion]') : [];
    var out = [];
    for (var i = 0; i < nodes.length; i++) {
      var host = nodes[i];
      if (host.__srm) { out.push(host.__srm); continue; }
      var god = host.getAttribute('data-sinrok-motion') || host.getAttribute('data-god');
      if (!god || god === 'false' || god === 'true') continue;
      var opts = {
        god: god,
        particles: host.getAttribute('data-particles') !== '0',
        autoblink: host.getAttribute('data-autoblink') !== '0',
        alt: host.getAttribute('data-alt') || undefined
      };
      if (host.getAttribute('data-density')) opts.density = parseFloat(host.getAttribute('data-density'));
      var c = mount(host, opts);
      if (c) out.push(c);
    }
    return out;
  }

  function get(target) {
    var host = typeof target === 'string' ? document.querySelector(target) : target;
    if (!host) return null;
    return host.__srm || (host.querySelector ? (function () { var h = host.querySelector('[data-sinrok-motion]'); return h && h.__srm; })() : null);
  }

  /* 템플릿에 끼워 넣을 호스트 HTML 한 줄 */
  function html(god, attrs) {
    return '<div class="srm-host" data-sinrok-motion="' + esc(god) + '"' + (attrs ? ' ' + attrs : '') + '></div>';
  }

  return {
    VERSION: VERSION,
    GODS: GODS,
    PARTICLES: PARTICLES,
    FRAME_IDS: FRAME_IDS,
    EXPRESSION_GODS: ['baekjutto', 'samseung', 'jacheongbi', 'seolmundae', 'yeongdeung', 'yowang', 'gwenegeotto', 'sibil', 'chilseong', 'gusamsueng'],
    setBasePath: function (p) { basePath = p ? (String(p).replace(/\/?$/, '/')) : null; return basePath || AUTO_BASE; },
    getBasePath: function () { return basePath || AUTO_BASE; },
    mount: mount,
    autoMount: autoMount,
    get: get,
    html: html,
    prefersReducedMotion: prefersReduced
  };
});
