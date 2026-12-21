/* 「제주 신록」 6차 · [살피기] 2단 방탈출 탐색 A→B — 08_단서탐색/CLAUDE_EXPLORE_APPLY.md 의 코드를 그대로 옮김 (ai/scenario.js 의 acquireClue · openNotebook · clueCount 와 이어짐) */
/* ============================================================
   [살피기] 2단 방탈출 탐색  (#vnExplore)
   1단계 A: 16:9 공간 배경 좌우 패닝 → 현장 지점(.site) 터치
   2단계 B: 9:16 클로즈업 탐색 그림 → 물건 핫스팟(.hot) 터치 → 단서
   ============================================================ */
(function () {
  'use strict';

  var STAR_SVG =
    '<svg viewBox="0 0 24 24" aria-hidden="true">' +
    '<path d="M10.8 2.4 C11.5 7.6 13.2 9.3 18.4 10 C13.2 10.7 11.5 12.4 10.8 17.6 C10.1 12.4 8.4 10.7 3.2 10 C8.4 9.3 10.1 7.6 10.8 2.4 Z" fill="#c08a2c"/>' +
    '<path d="M18.2 13.4 l1.1 2.7 2.7 1.1 -2.7 1.1 -1.1 2.7 -1.1 -2.7 -2.7 -1.1 2.7 -1.1 z" fill="#a6392f"/>' +
    '</svg>';

  var ex = null, el = {}, sayTimer = null, zoomTimer = null, curSpace = null;
  /* 6차 수정: 숨은 단서 찾기 — 2단계 B의 물건 자리는 처음엔 보이지 않는다.
     구석구석 눌러 찾고, 헛짚으면 먹물 물결만. 세 번 헛짚거나 14초 동안 못 찾으면(또는 '귀띔'을 누르면)
     수호신이 '그 근처'를 넓게 한 번 반짝여 준다 (정확한 점이 아니라 근처). */
  var miss = 0, idleT = null, HINT_IDLE = 8000;
  var FOUND_INNER = function () {
    return '<span class="halo"></span><span class="ring"></span><span class="core"><span class="stamp">✓</span></span><span class="tag">발견</span>';
  };

  function $(id) { return document.getElementById(id); }
  function exData(spaceId) { return (window.SINROK_EXPLORE || {})[spaceId] || null; }

  function exStill() {
    return (typeof stillMode === 'function' && stillMode()) ||
      (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }
  function exSfx(name) {
    // ← 앱의 효과음 함수 이름에 맞춰 주세요 (5차 sfx(name) / 6차 사운드 헬퍼)
    if (typeof sfx === 'function') { try { sfx(name); } catch (e) {} }
  }
  function exSave() {
    // ← 앱의 저장 함수 이름에 맞춰 주세요 (예: saveState(), save(), persist())
    if (typeof saveState === 'function') { try { saveState(); } catch (e) {} }
    else if (typeof save === 'function') { try { save(); } catch (e) {} }
  }
  function exFound(spaceId) {
    // ← 기존 저장 객체 S 의 이름에 맞춰 주세요. S.explore[spaceId][spotId] = true
    return (window.S && S.explore && S.explore[spaceId]) || {};
  }

  /* ── 데이터가 없어도 6차 앱이 죽지 않게 빈 기본값 ── */
  function exEnsureDom() {
    if (ex) return true;
    ex = $('vnExplore');
    if (!ex) return false;
    el = {
      layerA: $('exLayerA'), layerB: $('exLayerB'),
      panA: $('exPanA'), bgA: $('exBgA'), imgA: $('exImgA'),
      canvas: $('exCanvas'), imgB: $('exImgB'),
      title: $('exTitle'), guide: $('exGuide'), count: $('exCount'),
      stage: $('exStage'), back: $('exBack'), note: $('exNote'), noteN: $('exNoteN'),
      say: $('exSay'), obs: $('exObs'), god: $('exGod'), godName: $('exGodName'), godLine: $('exGodLine'),
      panL: $('exPanL'), panR: $('exPanR'), hintB: $('exHintB')
    };
    // 헛짚기: 그림의 빈 곳을 누르면 먹물 물결 + 세 번마다 귀띔
    if (el.canvas) el.canvas.addEventListener('click', function (ev) {
      if (ex.dataset.step !== 'B' || ev.target.closest('.hot')) return;
      var r = el.canvas.getBoundingClientRect(); if (!r.width) return;
      var x = (ev.clientX - r.left) / r.width * 100, y = (ev.clientY - r.top) / r.height * 100;
      var m = document.createElement('span'); m.className = 'exMiss'; m.style.left = x + '%'; m.style.top = y + '%';
      el.canvas.appendChild(m); setTimeout(function () { m.remove(); }, 750);
      exSfx('tick'); miss++;
      if (el.guide) el.guide.textContent = exVoice(miss === 1 ? 'bMiss' : 'bAgain');
      if (miss % 3 === 0) exHint();
    });
    if (el.hintB) el.hintB.addEventListener('click', function (e) { e.stopPropagation(); exHint(true); });
    // 1단계 A 헛짚기
    if (el.bgA) el.bgA.addEventListener('click', function (ev) {
      if (ex.dataset.step !== 'A' || ev.target.closest('.site')) return;
      var r = el.bgA.getBoundingClientRect(); if (!r.width) return;
      var m = document.createElement('span'); m.className = 'exMiss';
      m.style.left = (ev.clientX - r.left) / r.width * 100 + '%'; m.style.top = (ev.clientY - r.top) / r.height * 100 + '%';
      el.bgA.appendChild(m); setTimeout(function () { m.remove(); }, 750);
      exSfx('tick'); miss++;
      if (el.guide) el.guide.textContent = exVoice(miss === 1 ? 'aMiss' : 'a');
      if (miss % 3 === 0) exHint();
    });
    // 좌우 패닝 버튼
    function panBy(dir) {
      var w = el.panA.clientWidth || 390;
      var opt = { left: el.panA.scrollLeft + dir * w * 0.72, behavior: exStill() ? 'auto' : 'smooth' };
      try { el.panA.scrollTo(opt); } catch (e) { el.panA.scrollLeft = opt.left; }
    }
    if (el.panL) el.panL.addEventListener('click', function (e) { e.stopPropagation(); panBy(-1); });
    if (el.panR) el.panR.addEventListener('click', function (e) { e.stopPropagation(); panBy(1); });
    // 돌아가기: B→A, A→닫기
    if (el.back) el.back.addEventListener('click', function () {
      // 6차: B에서 다 찾았으면 바로 대화로 (A로 한 번 더 돌아가지 않게)
      var allFound = ex.querySelectorAll('.hot').length && !ex.querySelectorAll('.hot:not(.found)').length;
      if (ex.dataset.step === 'B' && !allFound) exBackToA(); else closeExplore();
    });
    // 단서 수첩: 앱의 기존 수첩 열기 함수를 그대로
    if (el.note) el.note.addEventListener('click', function () {
      // ← 6차 단서 수첩(#vnNotebook) 여는 함수 이름에 맞춰 주세요
      if (typeof openNotebook === 'function') openNotebook();
      else if (typeof toggleNotebook === 'function') toggleNotebook();
    });
    // 패닝 스크롤에 맞춰 좌우 화살표 숨김/표시
    if (el.panA) el.panA.addEventListener('scroll', function () {
      var max = el.panA.scrollWidth - el.panA.clientWidth;
      if (el.panL) el.panL.style.opacity = el.panA.scrollLeft > 8 ? '.25' : '.88';
      if (el.panR) el.panR.style.opacity = el.panA.scrollLeft >= max - 8 ? '.25' : '.88';
    }, { passive: true });
    return true;
  }

  /* ── 열기 / 닫기 ─────────────────────────────────────────────── */
  function openExplore(spaceId) {
    var data = exData(spaceId);
    if (!data || !exEnsureDom()) return false;
    curSpace = spaceId;

    // 1단계 A: 16:9 공간 배경 + 현장 지점 1개
    el.imgA.src = data.bg;
    el.imgA.alt = data.name + ' — 좌우로 밀어 둘러보는 공간 배경';
    el.bgA.querySelectorAll('.site').forEach(function (n) { n.remove(); });
    var site = document.createElement('button');
    site.type = 'button'; site.className = 'site hid';
    site.style.left = data.site.x + '%';
    site.style.top = data.site.y + '%';
    // 6차 수정: 1단계 A의 현장 지점도 처음엔 보이지 않는다. 찾아 누르면 이름표가 떠오르고 클로즈업으로
    site.setAttribute('aria-label', '살펴볼 곳');
    site.innerHTML = '';
    site.addEventListener('click', function (ev) {
      ev.stopPropagation();
      if (ex.dataset.step !== 'A' || site.classList.contains('open')) return;
      site.classList.remove('hid'); site.classList.add('open');
      site.innerHTML = '<span class="ring"></span><span class="label">' + data.site.label + '</span>';
      ex.querySelectorAll('.exGlint').forEach(function (n) { n.remove(); });
      clearTimeout(idleT); exSfx('chime');
      setTimeout(function () { exEnterSite(ev); }, exStill() ? 0 : 650);
    });
    el.bgA.appendChild(site);

    // 2단계 B: 9:16 클로즈업 그림 + 핫스팟
    el.imgB.src = data.img;
    el.imgB.alt = data.alt || data.name;
    el.canvas.querySelectorAll('.hot').forEach(function (n) { n.remove(); });
    var found = exFound(spaceId);
    data.spots.forEach(function (s) { el.canvas.appendChild(makeHot(spaceId, s, !!found[s.id])); });

    // 초기화: A부터
    ex.dataset.space = spaceId;
    ex.dataset.step = 'A';
    el.layerA.hidden = false; el.layerA.classList.remove('out');
    el.layerB.hidden = true; el.layerB.classList.remove('in');
    el.say.classList.remove('show'); el.say.removeAttribute('data-god');
    if (el.obs) el.obs.textContent = '';
    if (el.godLine) el.godLine.textContent = '';
    if (el.god) el.god.hidden = true;
    el.title.textContent = data.name + ' 살피기';
    ex.hidden = false; ex.setAttribute('aria-hidden', 'false');
    miss = 0; exIdle();
    exUpdateUi();
    // 6차: 처음엔 첫 현장 지점이 화면 가로 40~60% 안에 오도록 맞춰 시작 (첫 살피기에서 막히지 않게)
    requestAnimationFrame(function () {
      var max = Math.max(0, el.panA.scrollWidth - el.panA.clientWidth), w = el.panA.clientWidth;
      var sx = data.site.x / 100 * el.panA.scrollWidth, off = data.site.x < 50 ? 0.58 : 0.42;
      el.panA.scrollLeft = Math.max(0, Math.min(max, sx - w * off));
      exPanCue();
    });
    exSfx('wind');   // ← 공간별 현장음(wind·wave·rain)로 바꿔도 좋음
    return true;
  }

  // 6차: 들어온 뒤 3초 동안 좌우 화살표를 또렷하게 + 밀기 손짓 한 번
  function exPanCue() {
    var on = [el.panL, el.panR].filter(Boolean);
    on.forEach(function (b) { b.classList.add('cue'); b.style.opacity = '1'; });
    if (el.panA && !exStill() && !ex.querySelector('.exSwipe')) {
      var s = document.createElement('div'); s.className = 'exSwipe'; s.setAttribute('aria-hidden', 'true');
      s.innerHTML = '<i></i><span>좌우로 밀어 봐요</span>';
      ex.appendChild(s); setTimeout(function () { s.remove(); }, 2600);
    }
    setTimeout(function () {
      on.forEach(function (b) { b.classList.remove('cue'); });
      if (el.panA) el.panA.dispatchEvent(new Event('scroll'));
    }, 3000);
  }

  function closeExplore() {
    if (!ex) return;
    ex.hidden = true; ex.setAttribute('aria-hidden', 'true');
    clearTimeout(idleT);
    if (sayTimer) clearTimeout(sayTimer);
    if (zoomTimer) clearTimeout(zoomTimer);
    // ← 탐색을 닫고 beat 대화로 돌아가는 콜백이 필요하면 여기서 호출
    if (typeof window.onExploreClose === 'function') window.onExploreClose(curSpace);
  }

  /* ── 1단계 A → 2단계 B: 누른 지점으로 줌인 ─────────────────────── */
  function exEnterSite(ev) {
    if (!ex || ex.dataset.step !== 'A') return;
    var ox = 50, oy = 50;
    if (ev && ev.clientX != null && el.bgA) {
      var r = el.bgA.getBoundingClientRect();
      if (r.width && r.height) {
        ox = Math.max(8, Math.min(92, (ev.clientX - r.left) / r.width * 100));
        oy = Math.max(8, Math.min(92, (ev.clientY - r.top) / r.height * 100));
      }
    }
    ex.dataset.step = 'B';
    if (el.canvas) el.canvas.style.transformOrigin = ox + '% ' + oy + '%';
    el.layerB.hidden = false;
    el.layerB.classList.remove('in');
    void el.layerB.offsetWidth;                    // 리플로우 후 전환 시작
    el.layerB.classList.add('in');
    if (!exStill()) el.layerA.classList.add('out');
    miss = 0; exIdle();
    exUpdateUi();
    exSfx('brush');
    if (zoomTimer) clearTimeout(zoomTimer);
    zoomTimer = setTimeout(function () {
      el.layerA.hidden = true; el.layerA.classList.remove('out');
    }, exStill() ? 0 : 420);
  }

  function exBackToA() {
    if (!ex) return;
    ex.dataset.step = 'A';
    clearTimeout(idleT);
    el.layerB.hidden = true; el.layerB.classList.remove('in');
    el.layerA.hidden = false; el.layerA.classList.remove('out');
    exUpdateUi();
  }

  /* ── 2단계 B: 핫스팟 ──────────────────────────────────────────── */
  function makeHot(spaceId, s, isFound) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'hot' + (isFound ? ' found' : ' hid');
    b.style.left = s.x + '%';
    b.style.top = s.y + '%';
    b.dataset.spot = s.id;
    // 찾기 전에는 보이지 않는 터치 자리만 (키보드·화면 읽기 프로그램은 '살펴볼 곳'으로 닿는다)
    b.setAttribute('aria-label', isFound ? '발견한 곳 — ' + s.name : '살펴볼 곳');
    b.innerHTML = isFound ? FOUND_INNER() : '';
    b.addEventListener('click', function (ev) { exTapSpot(spaceId, s, b, ev); });
    return b;
  }

  function exTapSpot(spaceId, s, btn, ev) {
    ev.stopPropagation();
    if (btn.classList.contains('found')) { exSay(s); return; }   // 이미 찾은 곳은 설명 + 수호신 한마디만 다시

    btn.classList.remove('hid', 'hinted');
    btn.classList.add('found', 'reveal');
    btn.setAttribute('aria-label', '발견한 곳 — ' + s.name);
    btn.innerHTML = FOUND_INNER();
    setTimeout(function () { btn.classList.remove('reveal'); }, 700);
    ex.querySelectorAll('.exGlint').forEach(function (n) { n.remove(); });
    miss = 0; exIdle();

    // 저장: S.explore[spaceId][spotId] = true
    if (window.S) {
      S.explore = S.explore || {};
      S.explore[spaceId] = S.explore[spaceId] || {};
      S.explore[spaceId][s.id] = true;
    }

    if (s.clue) { exSfx('chime'); exAwardClue(s.clue); }
    else exSfx('tick');                                    // 관찰 스팟은 가벼운 소리만
    exSay(s);                                              // 관찰 설명(text) + 수호신 한마디(say)
    exUpdateUi();
    exSave();

    var data = exData(spaceId);
    if (data && exFoundCount(spaceId) === data.spots.length) exComplete();
  }

  function exAwardClue(clueId) {
    // ── 여기서 만 앱의 단서 획득 처리와 이어 주세요 ──
    // 6차 코드에서 beat의 scene/witness 단서를 줘서 단서 카드 팝 + chime + 한지 액자 팝업을 띄우는
    // 그 함수(또는 그 자리)를 부르면 됩니다. 아래 두 줄은 예시입니다.
    if (window.S) {
      S.exploreClues = S.exploreClues || {};
      if (S.exploreClues[clueId]) return;      // 탐색에서 이미 준 단서(같은 단서를 가리키는 핫스팟이 둘 이상일 때)
      S.exploreClues[clueId] = true;
    }
    if (typeof window.acquireClue === 'function') { window.acquireClue(clueId); return; }
    if (typeof window.gainClue === 'function') { window.gainClue(clueId); return; }
    // 폴백: 이미 가진 단서면 다시 띄우지 않고, 처음 얻는 단서면 액자·카드만 띄운다.
    var ep = (typeof currentEp === 'function' ? currentEp() : null) ||
             (window.S && S.ep && S.ep.cur ? S.ep.cur : null);
    var clue = ep && ep.clues && ep.clues[clueId];
    if (!clue) return;
    S.clues = S.clues || {};
    if (S.clues[clueId]) return;
    S.clues[clueId] = true;
    if (clue.img && typeof showClueFrame === 'function') showClueFrame(clue);
    else if (typeof showClueCard === 'function') showClueCard(clue);
  }

  function exFoundCount(spaceId) {
    var data = exData(spaceId), found = exFound(spaceId), n = 0;
    if (!data) return 0;
    data.spots.forEach(function (s) { if (found[s.id]) n++; });
    return n;
  }

  /* ── UI 갱신 ─────────────────────────────────────────────────── */
  function exUpdateUi() {
    if (!ex || !curSpace) return;
    var data = exData(curSpace);
    if (!data) return;
    var total = data.spots.length, n = exFoundCount(curSpace);
    var stepA = ex.dataset.step !== 'B';
    if (el.guide && !miss) el.guide.textContent = exVoice(stepA ? 'a' : (n >= total ? 'done' : 'b'));
    if (el.hintB) el.hintB.hidden = !stepA && n >= total;
    if (el.count) el.count.textContent = '발견 ' + n + '/' + total;
    if (el.stage) el.stage.innerHTML = '<i></i>' + (n >= total ? '모두 살폈다 · 돌아가기' : '1. 현장 살피기');
    if (el.noteN) el.noteN.textContent = String(typeof clueCount === 'function' ? clueCount() : n);
  }

  /* ── 현재 수호신: S.g==='jacheongbi'면 자청비(j), 아니면 삼승할망(s) ── */
  /* 6차: 탐색 안내 줄은 수호신이 직접 하는 말 — 삼승할망(다정한 할머니 반말 -렴·-단다), 자청비(발 빠른 처녀 반말 -야·-자) */
  var EX_VOICE = {
    samseung: {
      a: '우리 아기, 좌우로 밀며 수상한 데를 찾아보렴',
      aMiss: '거긴 아닌가 보구나. 천천히 더 둘러보렴',
      b: '구석구석 눌러 보렴. 흔적이 숨어 있단다',
      bMiss: '거긴 아무것도 없구나. 다른 데도 눌러 보렴',
      bAgain: '서두르지 말고 구석구석 눌러 보렴',
      hint: '이 할미가 짚어 주마. 반짝인 언저리를 보렴',
      done: '다 찾았구나, 우리 아기!'
    },
    jacheongbi: {
      a: '좌우로 밀어 봐! 수상한 데가 있을 거야',
      aMiss: '거긴 아니야. 더 둘러보자!',
      b: '구석구석 눌러 봐! 흔적이 숨어 있어',
      bMiss: '거긴 없어. 다른 데 눌러 봐!',
      bAgain: '봐 봐, 아직 남았어. 계속 눌러 보자!',
      hint: '봐 봐, 저기쯤 반짝였어! 그 근처야',
      done: '다 찾았어! 역시 눈썰미 있다니까'
    }
  };
  function exVoice(k) { var g = exGuardian(); var v = EX_VOICE[g.gs] || EX_VOICE.samseung; return g.name + ' · ' + (v[k] || ''); }

  function exGuardian() {
    var gs = (window.S && S.g === 'jacheongbi') ? 'jacheongbi' : 'samseung';
    var name = gs === 'jacheongbi' ? '자청비' : '삼승할망';
    var sc = (window.SCN && SCN.data) || window.SC || null;
    try { if (sc && sc.guardians && sc.guardians[gs] && sc.guardians[gs].name) name = sc.guardians[gs].name; } catch (e) {}
    return { gs: gs, name: name };
  }

  /* ── 발견 코멘트: 관찰 설명(text) 아래에 수호신 이름표 + 한마디(say[S.g==='jacheongbi'?'j':'s']) ── */
  function exSay(s) {
    if (!el.say || !s) return;
    var g = exGuardian();
    var line = s.say ? (s.say[g.gs === 'jacheongbi' ? 'j' : 's'] || '') : '';
    if (el.obs) el.obs.textContent = s.text || '';
    if (line && el.god && el.godName && el.godLine) {
      el.godName.textContent = g.name;
      el.godLine.textContent = line;
      el.god.hidden = false;
      el.say.setAttribute('data-god', g.gs);
    } else {
      if (el.god) el.god.hidden = true;
      if (el.godLine) el.godLine.textContent = '';
      el.say.removeAttribute('data-god');
    }
    el.say.classList.add('show');
    if (sayTimer) clearTimeout(sayTimer);
    // 두 줄(관찰 설명 + 수호신 한마디)을 다 읽을 수 있게 글자 수에 맞춰 머문다 (최소 2.8초 ~ 최대 7초)
    var len = String(s.text || '').length + line.length;
    sayTimer = setTimeout(function () { el.say.classList.remove('show'); },
      Math.max(2800, Math.min(7000, 1400 + len * 55)));
  }

  /* 귀띔: 아직 못 찾은 곳 하나의 '근처'를 넓고 흐린 빛으로 한 번 */
  function exIdle() {
    clearTimeout(idleT);
    idleT = setTimeout(function () { if (ex && !ex.hidden) exHint(); }, HINT_IDLE);
  }
  function exHint(asked) {
    if (!ex || ex.hidden) return;
    var data = exData(curSpace), found = exFound(curSpace), stepA = ex.dataset.step !== 'B';
    var left = !data ? [] : stepA ? [data.site] : data.spots.filter(function (s) { return !found[s.id]; });
    if (!left.length) return;
    var s = left[0];
    ex.querySelectorAll('.exGlint').forEach(function (n) { n.remove(); });
    var g = document.createElement('span'); g.className = 'exGlint' + (stepA ? ' a' : '');
    if (stepA && el.panA) {   // 지점이 화면 밖이면 그 근처까지 밀어 준다 (가운데에 딱 맞추지는 않게)
      var w = el.panA.clientWidth, sx = s.x / 100 * el.panA.scrollWidth, cur = el.panA.scrollLeft;
      if (sx < cur + w * .15 || sx > cur + w * .85) {
        var to = Math.max(0, Math.min(el.panA.scrollWidth - w, sx - w * (s.x < 50 ? .3 : .7)));
        try { el.panA.scrollTo({ left: to, behavior: exStill() ? 'auto' : 'smooth' }); } catch (e) { el.panA.scrollLeft = to; }
      }
    }
    // 정확한 자리가 아니라 근처: 가로세로 ±6% 안에서 비켜 놓는다
    var j = function () { return (Math.random() * 12 - 6); };
    g.style.left = Math.max(10, Math.min(90, s.x + j())) + '%';
    g.style.top = Math.max(10, Math.min(90, s.y + j())) + '%';
    (stepA ? el.bgA : el.canvas).appendChild(g);
    setTimeout(function () { g.remove(); }, exStill() ? 3200 : 2600);
    var who = exGuardian();
    if (el.guide) el.guide.textContent = exVoice('hint');
    exSfx('chime');
    exIdle();
  }

  function exComplete() {
    clearTimeout(idleT);
    // 모두 찾았을 때: 가운데 한 번 반짝임 대신 하단 단계 표시 변경(exUpdateUi에서 처리)
    exSfx('ok');
  }

  /* ── 바깥으로 내보내는 함수 ───────────────────────────────────── */
  window.openExplore = openExplore;
  window.closeExplore = closeExplore;

  // ESC: B면 A로, A면 닫기 (키보드 데스크톱 시연용)
  document.addEventListener('keydown', function (e) {
    if (!ex || ex.hidden) return;
    if (e.key === 'Escape') { if (ex.dataset.step === 'B') exBackToA(); else closeExplore(); }
  });
})();
