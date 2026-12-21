/* 「제주 신록 (神錄)」 시연 앱 6차 · 에피소드 구동기 — ai/scenario.js (v6 비주얼 노벨 무대)
 * 자료는 scenario-data.js(window.SINROK_SCENARIO v6)에 있고, 이 파일은 화면 그리기와 진행만 맡습니다.
 * 추리 루프: arrive → note → (beats: site·game) → board → probe → deduce → tell → offer → truth → seal(2컷) → cross
 * 무대: #vnTop · #vnBg · #vnPortrait · #vnPanel(반투명 한지 판) · #vnWhisper · #vnChoices · #vnDialog · #vnPage · #vnNotebook
 * 미니게임 5종(pick · balance · sequence · wave · rotate)은 5차 엔진을 그대로 옮겨 씀.
 * index.html이 SinrokScenario.install(api)로 앱 안쪽 함수(저장 · 소리 · 그림)를 넘겨줍니다.
 */
(function (global) {
  'use strict';
  var SC = global.SINROK_SCENARIO;

  function install(api) {
    if (!SC) return null;
    var esc = api.esc, H = SC.helpers;
    var E = null;          // 지금 열린 에피소드 상태 {ep, steps, i, ...}
    var MG = null;         // 진행 중인 미니게임
    var TY = null;         // 타자기 상태
    var WT = null;         // 곁말 타이머
    var stageEl = null;
    var PANEL_STEPS = ['note', 'board', 'probe', 'deduce', 'tell', 'offer', 'cross'];
    var TAGC = { '살피기': 'k1', '여쭙기': 'k2', '보여 드리기': 'k3', '예 올리기': 'k4', '귀 기울이기': 'k5' };
    /* 6차 보강: 작은 놀이 그림은 휴대폰 이모지 대신 먹선 SVG (한지·수묵 화풍에 맞춤) */
    var INK = {
      drum: '<ellipse cx="12" cy="8" rx="8" ry="3"/><path d="M4 8v8c0 1.7 3.6 3 8 3s8-1.3 8-3V8"/><path d="M8 11.5l8 4M16 11.5l-8 4"/>',
      gong: '<circle cx="12" cy="13" r="7"/><circle cx="12" cy="13" r="2.4"/><path d="M12 6V3M7 3h10"/>',
      bell: '<path d="M6 16c1-1 1-3 1-6a5 5 0 0 1 10 0c0 3 0 5 1 6z"/><path d="M4 16h16M10.5 19a1.5 1.5 0 0 0 3 0"/>',
      bird: '<path d="M3 14c3 0 5-4 9-4 2 0 3 1 4 2l5-1-3 3c0 3-3 5-7 5-4 0-6-2-8-5z"/><path d="M9 14l3 2"/><circle cx="15.2" cy="12.2" r=".7"/>',
      feather: '<path d="M19 3C10 5 5 11 5 21"/><path d="M19 3c1 8-4 13-12 14"/><path d="M9 12l5-1M7 16l5-1"/>',
      millet: '<path d="M12 21V9"/><path d="M12 9c-3-1-4-4-3-6 2 0 4 2 3 6zM12 13c3-1 5-3 5-6-3 0-5 2-5 6zM12 16c-3 0-5-2-5-5 3 0 5 2 5 5z"/>',
      bean: '<path d="M8 4c4-1 9 2 9 7 0 6-6 10-10 8-3-1-3-5 0-7 2-1 2-4 1-8z"/><path d="M11 10c1 1 1 3 0 4"/>',
      barley: '<path d="M12 21V6"/><path d="M12 7l-3-3M12 7l3-3M12 11l-3.5-3M12 11l3.5-3M12 15l-3.5-3M12 15l3.5-3"/><path d="M12 4V2"/>',
      rice: '<path d="M4 13h16a8 6 0 0 1-16 0z"/><path d="M8 10.5c0-2 1-3 2-3M12 10c0-2.5 1-4 2-4M15.5 10.5c0-1.5.5-2.5 1.5-2.5"/>',
      buckwheat: '<path d="M12 4l6 9-6 7-6-7z"/><path d="M12 4v16M6 13h12"/>',
      sesame: '<path d="M8 6c2-1 3 1 2 3s-3 1-2-3zM15 8c2-1 3 1 2 3s-3 1-2-3zM10 14c2-1 3 1 2 3s-3 1-2-3z"/>',
      seed: '<path d="M12 3c4 4 5 9 0 15-5-6-4-11 0-15z"/><path d="M12 8v8"/>',
      sprout: '<path d="M12 21v-9"/><path d="M12 12c0-4-3-6-7-6 0 4 3 6 7 6zM12 14c0-4 3-6 7-6 0 4-3 6-7 6z"/>',
      shell: '<path d="M12 4c5 0 8 5 8 10H4c0-5 3-10 8-10z"/><path d="M12 4v10M8 5.5l2 8.5M16 5.5l-2 8.5"/><path d="M9 14l3 4 3-4"/>',
      fish: '<path d="M3 12c4-5 10-5 14 0-4 5-10 5-14 0z"/><path d="M17 12l4-3v6z"/><circle cx="7.5" cy="11" r=".7"/>',
      crab: '<ellipse cx="12" cy="14" rx="6" ry="4"/><path d="M6 13l-3-4M18 13l3-4M7 17l-3 2M17 17l3 2"/><path d="M4 9a2 2 0 0 1 0-3M20 9a2 2 0 0 0 0-3"/>',
      stone: '<path d="M4 17c0-5 3-9 8-9s8 3 8 7c0 2-1 3-3 3H6c-1 0-2 0-2-1z"/><path d="M9 12c1 0 2 1 2 2M14 11c1 1 1 2 0 3"/>',
      soil: '<path d="M3 18c2-4 5-6 9-6s7 2 9 6z"/><circle cx="9" cy="15.5" r=".6"/><circle cx="14" cy="15" r=".6"/><circle cx="12" cy="17" r=".6"/>',
      oreum: '<path d="M2 19c3-6 6-9 10-9s7 3 10 9z"/><path d="M8 13c2-1 6-1 8 0"/>',
      flower: '<circle cx="12" cy="10" r="2.2"/><path d="M12 7.8c-1-3 2-5 2-2.5M14.2 10c3-1 4 2 1.6 2.4M12 12.2c1 3-2 4.5-2 2M9.8 10c-3 1-4-2-1.6-2.4M10 8c-2-2 0-4 1.5-2"/><path d="M12 13v8M12 18c2-2 4-2 5-1"/>',
      leaf: '<path d="M5 19C5 9 11 5 20 4c0 9-5 15-15 15z"/><path d="M5 19c4-4 8-8 12-11"/>',
      wave: '<path d="M2 10c2.5-2 5-2 7.5 0s5 2 7.5 0 3-1 5 0M2 15c2.5-2 5-2 7.5 0s5 2 7.5 0 3-1 5 0"/>',
      wind: '<path d="M3 9h11a3 3 0 1 0-3-3M3 13h15a3 3 0 1 1-3 3M3 17h7"/>',
      cloud: '<path d="M6 18a4 4 0 0 1 0-8 6 6 0 0 1 11-1 4.5 4.5 0 0 1 1 9z"/>',
      rain: '<path d="M6 14a4 4 0 0 1 0-8 6 6 0 0 1 11-1 4.5 4.5 0 0 1 1 9z"/><path d="M8 17l-1 3M12 17l-1 3M16 17l-1 3"/>',
      sun: '<circle cx="12" cy="12" r="4.5"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>',
      water: '<path d="M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z"/><path d="M9 14a3 3 0 0 0 3 3"/>',
      frost: '<path d="M12 2v20M3.5 7l17 10M20.5 7l-17 10"/><path d="M10 4l2 2 2-2M10 20l2-2 2 2"/>',
      bug: '<ellipse cx="12" cy="14" rx="4" ry="5.5"/><circle cx="12" cy="7" r="2.2"/><path d="M8 12H4M8 15.5H4M16 12h4M16 15.5h4M11 5l-2-2M13 5l2-2M12 9v10"/>',
      rope: '<path d="M3 8c3 3 6-3 9 0s6-3 9 0M3 14c3 3 6-3 9 0s6-3 9 0"/>',
      star: '<path d="M12 3l2.4 5.6 6 .5-4.6 4 1.4 5.9L12 16l-5.2 3 1.4-5.9-4.6-4 6-.5z"/>',
      jar: '<path d="M9 4h6M9.5 4v3C6 8 5 11 5 14c0 4 3 7 7 7s7-3 7-7c0-3-1-6-4.5-7V4"/><path d="M6 13h12"/>',
      cup: '<path d="M6 7h12l-1.5 13h-9z"/><path d="M6 7l1-3h10l1 3M12 4V2"/>',
      bottle: '<path d="M10 2h4v4l2 3v12H8V9l2-3z"/><path d="M8 13h8"/>',
      bag: '<path d="M5 8h14l-1 13H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
      egg: '<path d="M12 3c4 0 7 6 7 11a7 7 0 0 1-14 0c0-5 3-11 7-11z"/>',
      meat: '<path d="M14 4c4 0 6 3 6 6 0 5-6 9-11 9-3 0-5-2-5-4 0-4 4-11 10-11z"/><path d="M9 14c2 0 4-2 5-4"/>',
      pig: '<ellipse cx="12" cy="13" rx="7" ry="5.5"/><ellipse cx="12" cy="14" rx="2.4" ry="1.7"/><path d="M7 8.5L6 5l3 2.5M17 8.5L18 5l-3 2.5"/><circle cx="9.5" cy="11.5" r=".6"/><circle cx="14.5" cy="11.5" r=".6"/>',
      cake: '<path d="M4 10h16v8H4z"/><path d="M4 14h16M8 10V7M12 10V6M16 10V7"/>',
      tangerine: '<circle cx="12" cy="13" r="7"/><path d="M12 6c0-2 1-3 3-3M12 6c-2-2-4-2-5-1"/><path d="M10 11l1 1M14 13l1 1"/>',
      loop: '<path d="M3 15c4 0 4-8 9-8 4 0 4 6 0 6s-4-6 0-6c5 0 5 8 9 8"/>',
      paper: '<path d="M5 4h11l3 3v13H5z"/><path d="M8 9h8M8 12h8M8 15h5"/>',
      down: '<path d="M12 4v15M6 13l6 6 6-6"/>', left: '<path d="M20 12H5M11 6l-6 6 6 6"/>', right: '<path d="M4 12h15M13 6l6 6-6 6"/>'
    };
    var EMO = { '🌾': 'barley', '🐚': 'shell', '🍚': 'rice', '🌿': 'leaf', '🪨': 'stone', '🧱': 'stone', '🦪': 'shell', '🛍️': 'bag', '🐟': 'fish', '🍂': 'leaf', '🫘': 'bean', '🧴': 'bottle', '🦀': 'crab', '🥮': 'cake', '🥩': 'meat', '🥤': 'cup', '🥚': 'egg', '🟫': 'soil', '🟤': 'soil', '🟡': 'millet', '💧': 'water', '🐦': 'bird', '🐝': 'bug', '🐖': 'pig', '🍶': 'jar', '🍖': 'meat', '🍊': 'tangerine', '🌼': 'flower', '🌱': 'sprout', '🌬️': 'wind', '🌧️': 'rain', '〰️': 'wave', '⬇️': 'down', '⬅️': 'left', '➡️': 'right', '☁️': 'cloud', '❄️': 'frost', '🐛': 'bug', '☀️': 'sun', '🌺': 'flower', '➰': 'loop', '📰': 'paper', '🥛': 'cup', '🏺': 'jar' };
    function ink(k) { return INK[k] ? '<svg class="ink" viewBox="0 0 24 24" aria-hidden="true">' + INK[k] + '</svg>' : ''; }
    function emx(em) { if (!em) return ''; return EMO[em] ? ink(EMO[em]) : esc(em); }
    function addMiss() { if (E) E.miss = (E.miss || 0) + 1; }
    function lvl() { return Object.keys(SC.episodes).filter(function (id) { return epSt(id).solved; }).length; }
    /* scenario-patch.js(스토리·난이도 보강)를 에피소드에 덮어씀 */
    (function applyPatch() {
      var P = global.SINROK_PATCH; if (!P || SC.__patched) return; SC.__patched = true;
      Object.keys(SC.episodes).forEach(function (id) {
        var ep = SC.episodes[id]; ep.games = ep.games || {};
        if (P.games) {
          var byEp = P.games[id] && !P.games[id].type ? P.games[id] : null;
          Object.keys(ep.games).forEach(function (g) {
            var ng = (byEp && byEp[g]) || (P.games[g] && P.games[g].type ? P.games[g] : null);
            if (ng) { if (!ng.source && ep.games[g].source) ng.source = ep.games[g].source; ep.games[g] = ng; (ep.beats || []).forEach(function (bt) { if (bt.game === g && ng.before) bt.before = ng.before; }); }
          });
        }
        if (P.bridge) Object.keys(ep.games).forEach(function (g) { if (P.bridge[g]) ep.games[g].bridge = P.bridge[g]; });
        if (P.offerPrompt && P.offerPrompt[id] && ep.offer) ep.offer.prompt = P.offerPrompt[id];
        if (P.pairQ && P.pairQ[id]) {
          var pq = P.pairQ[id];
          if (pq.need && pq.need.length === 2 && ep.clues[pq.need[0]] && ep.clues[pq.need[1]]) ep.pairQ = pq;
        }
      });
    })();

    /* ---------- 작은 도우미 ---------- */
    function S() { return api.S(); }
    function gs() { return S().g === 'jacheongbi' ? 'jacheongbi' : 'samseung'; }
    function gl(o) { if (o == null) return ''; if (typeof o === 'string') return o; return gs() === 'jacheongbi' ? (o.j || o.s || '') : (o.s || o.j || ''); }
    function jx(w, a, b) { var c = String(w).charCodeAt(String(w).length - 1) - 0xAC00; return c >= 0 && c < 11172 && c % 28 ? a : b; }
    function $(id) { return document.getElementById(id); }
    function sfx(k) { if (api.sfx) api.sfx(k); }
    function still() { return api.still(); }
    function guardName() { return api.nameOf(gs()); }
    function epSt(id) {
      var s = S(); s.ep = s.ep || {};
      return s.ep[id] = s.ep[id] || { stage: 'none', clues: {}, solved: false };
    }
    function stepsOf(ep) {
      return ['arrive', 'note'].concat(ep.beats.map(function (b) { return b.id; }), ['board', 'probe', 'deduce', 'tell', 'offer', 'truth', 'seal', 'cross']);
    }
    function beat(ep, id) { return ep.beats.find(function (b) { return b.id === id; }); }
    function spaceOf(ep) { return SC.spaces[ep.spaceId] || {}; }
    function stageNo(ep, st) { var s = stepsOf(ep), i = s.indexOf(st); if (i < s.indexOf('board')) return 1; if (i < s.indexOf('truth')) return 2; return 3; }
    function label(tag) { return (SC.ui.label || {})[tag] || ''; }
    // 7차 최종: 가호는 수호신 + 지금 고른 길동무 한 명의 것만 (모신 신을 모두 켜 두지 않음 — 길동무를 바꿔 권능을 고름)
    function hasSkill(god) { var s = S(); return s.buddy === god || s.g === god; }
    function skillUsed(k) { E.skill = E.skill || {}; return E.skill[k]; }
    function useSkill(k) { E.skill = E.skill || {}; E.skill[k] = 1; }
    function cur() { return E && E.steps[E.i]; }

    /* ---------- 무대 뼈대 ---------- */
    function buildStage() {
      var el = $('enc');
      el.className = 'ov vn';
      el.innerHTML =
        '<div id="vnBg"><img id="vnBgImg" alt=""></div><div id="vnShade"></div>' +
        '<header id="vnTop"><div class="chap"><i></i><b id="vnChap"></b><span class="guardSeal" id="vnGuardSeal" title="수호 인장">수호</span></div>' +
        '<div class="pill" id="vnPill"></div>' +
        '<div class="tools"><button type="button" class="hint" id="vnHint">힌트</button><button type="button" id="vnBook">신록</button><button type="button" id="vnMap">지도</button></div></header>' +
        '<div id="vnStg"></div>' +
        '<div id="vnPortrait" aria-hidden="true"><div class="srm-host srm-host--fill" id="vnPHost"></div></div>' +
        '<div id="vnPage" hidden></div>' +
        '<div id="vnPanel" hidden></div>' +
        '<div id="vnWhisper" role="status" aria-live="polite"></div>' +
        '<div id="vnChoices"></div>' +
        '<footer id="vnDialog" tabindex="0" aria-live="polite"><div class="dt"><span id="vnName"></span><small id="vnSup"></small></div><p class="dl" id="vnLine"></p><span class="next" id="vnNext" aria-hidden="true"></span><span class="miniSeal" aria-hidden="true">神錄</span></footer>' +
        '<div id="vnHintBox" hidden></div>' +
        '<div id="vnTitle" hidden></div>';
      stageEl = el;
      $('vnHint').onclick = function (e) { e.stopPropagation(); openHint(); };
      $('vnBook').onclick = function (e) { e.stopPropagation(); openNotebook(); };
      $('vnMap').onclick = function (e) { e.stopPropagation(); close(); };
      $('vnDialog').onclick = function (e) { e.stopPropagation(); advance(); };
      $('vnDialog').onkeydown = function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); advance(); } };
      // 배경 빈 곳을 누르면 곁말 (대화창 · 선택지 · 판 · 버튼은 아님)
      el.onclick = function (e) {
        var t = e.target;
        if (t.id === 'vnBg' || t.id === 'vnBgImg' || t.id === 'vnShade' || t.closest('#vnBg') || t === el || t.id === 'vnPortrait') whisper();
      };
    }
    function setSpaceLook(ep) {
      var sp = spaceOf(ep), img = $('vnBgImg');
      stageEl.setAttribute('data-space', ep.spaceId);
      stageEl.style.setProperty('--accent', sp.accent || '#a6392f');
      stageEl.style.setProperty('--accent-soft', sp.accentSoft || '#f0d2ce');
      var focus = window.SinrokAmbient ? SinrokAmbient.focus(ep.spaceId) : '50% 50%';
      img.src = sp.bgImg || ''; img.alt = (sp.name || '') + ' 수묵 배경 (AI 생성 그림)';
      img.style.objectPosition = focus;
      if (window.SinrokAmbient) { try { SinrokAmbient.show($('vnBg'), ep.spaceId, { still: still() }); } catch (e) {} }
      var g = api.godObj(ep.godId);
      // 7차 최종: 장 이름만 (신 이름이 '…'로 잘리지 않게) · 신 이름은 길게 누르면 보이는 제목으로
      $('vnChap').textContent = ep.chapterTitle; $('vnChap').title = ep.chapterTitle + ' · ' + g.name;
      $('vnGuardSeal').hidden = !S().firstSeal;
      $('vnPill').textContent = api.sealPill();
    }
    function setPortrait(god, mode) {
      var host = $('vnPHost'), por = $('vnPortrait');
      if (!god) { por.classList.add('off'); return; }
      por.classList.remove('off');
      por.classList.toggle('sibil', god === 'sibil');
      var id = api.srmId(god);
      if (host.getAttribute('data-god') !== id) {
        host.setAttribute('data-god', id);
        por.classList.remove('fadein'); void por.offsetWidth; por.classList.add('fadein');
        if (window.SinrokMotion) E.ctl = SinrokMotion.mount(host, { god: id, particles: !still(), still: still(), alt: api.nameOf(god) });
        else host.innerHTML = '<img src="' + esc(api.frame(god)) + '" alt="" style="width:100%;height:100%;object-fit:contain;object-position:50% 100%">';
      }
      if (mode === 'happy' && E.ctl) E.ctl.happy(4200);
    }
    function showPanel(html) { var p = $('vnPanel'); p.hidden = !html; p.innerHTML = html || ''; p.scrollTop = 0; stageEl.classList.toggle('deep', !!html); }
    function choices(list) {
      var box = $('vnChoices');
      if (!list || !list.length) { box.innerHTML = ''; box.classList.remove('on'); return; }
      box.innerHTML = list.map(function (c, k) {
        var tag = c.tag ? '<span class="tag ' + (TAGC[c.tag] || 'k1') + '">' + esc(c.tag) + '</span>' : '';
        return '<button type="button" class="vc' + (c.locked ? ' lock' : '') + (c.cls ? ' ' + c.cls : '') + '" data-c="' + k + '"' + (c.locked ? ' disabled aria-disabled="true"' : '') + '>' + tag + '<span class="vt">' + esc(c.t) + (c.why ? '<small>' + esc(c.why) + '</small>' : '') + '</span></button>';
      }).join('');
      box.classList.add('on');
      box.querySelectorAll('[data-c]').forEach(function (b) {
        b.onclick = function (e) { e.stopPropagation(); var c = list[+b.dataset.c]; if (c.locked) return; sfx('tap'); c.f(b); };
      });
    }

    /* ---------- 대화창: 줄 대기열 · 타자기 ---------- */
    function lineOf(L) {
      if (L.who === 'guardian') return { god: gs(), name: guardName(), sup: '수호', t: gl(L) };
      if (L.who === 'narr') return { god: null, name: L.name || '', sup: '', t: L.t };
      if (L.who === 'me') return { god: null, name: L.name || api.nick() + '의 기록', sup: '', t: L.t };
      return { god: L.who, name: L.name || api.nameOf(L.who), sup: '', t: L.t || L.text || gl(L) };
    }
    function say(lines, done, opt) {
      opt = opt || {};
      E.q = lines.map(lineOf).filter(function (x) { return x.t; }); E.qi = 0; E.qDone = done; E.qOpt = opt;
      choices(null);
      if (!E.q.length) { if (done) done(); return; }
      showLine();
    }
    function showLine() {
      var L = E.q[E.qi];
      $('vnName').textContent = L.name; $('vnSup').textContent = L.sup ? '수호 · ' + L.name : '';
      $('vnSup').hidden = !L.sup;
      if (L.god && !E.qOpt.keepPortrait) setPortrait(L.god);
      if (L.god && E.qOpt.fixed) setPortrait(E.qOpt.fixed);
      type(L.t);
    }
    function type(text) {
      stopType();
      var el = $('vnLine'), nx = $('vnNext');
      nx.classList.remove('on');
      if (still()) { el.textContent = text; nx.classList.add('on'); return; }
      if (E.ctl) E.ctl.speak();
      var i = 0;
      TY = { text: text, t: setInterval(function () {
        if (!document.body.contains(el)) return stopType();
        el.textContent = text.slice(0, ++i);
        if (i >= text.length) { finishType(); }
      }, 55) };
    }
    function stopType() { if (TY) { clearInterval(TY.t); TY = null; } if (E && E.ctl) E.ctl.stopTalking(); }
    function finishType() { var t = TY && TY.text; stopType(); if (t != null) $('vnLine').textContent = t; $('vnNext').classList.toggle('on', !!(E && E.q && (E.qi < E.q.length - 1 || E.qDone))); if (E.qi >= E.q.length - 1 && E.qDone && E.qOpt.auto) { var d = E.qDone; E.qDone = null; d(); } }
    function advance() {
      if (!E || !E.q) return;
      if (TY) { finishType(); return; }
      if (E.qi < E.q.length - 1) { E.qi++; sfx('brush'); showLine(); return; }
      if (E.qDone) { var d = E.qDone; E.qDone = null; d(); return; }
      nudgeTargets();
    }
    // 6차 조작 정리: 대사가 끝났는데 대사창을 누르면, 지금 눌러야 할 버튼을 반짝여 알려 준다
    function nudgeTargets() {
      var tg = document.querySelectorAll('#vnChoices.on .vc, #vnPanel .ph-b:not(.struck), #scMg button:not([disabled])');
      if (!tg.length) return;
      sfx('tick');
      tg.forEach(function (b) { b.classList.remove('nudge'); void b.offsetWidth; b.classList.add('nudge'); });
      setTimeout(function () { tg.forEach(function (b) { b.classList.remove('nudge'); }); }, 900);
    }
    function narr(name, t, done) { say([{ who: 'narr', name: name, t: t }], done); }
    function gline(o, done) { say([{ who: 'guardian', s: o.s, j: o.j }], done); }

    /* ---------- 진행 ---------- */
    function open(id, opt) {
      var ep = SC.episodes[id]; if (!ep) return;
      opt = opt || {};
      if ($('enc')) $('enc').classList.toggle('still', !!still()); // 6차: 고요 모드면 배경 흐름·숨쉬기 멈춤
      var steps = stepsOf(ep), es = epSt(id);
      var i = Math.max(0, steps.indexOf(es.stage));
      if (es.stage === 'done' || (es.solved && i >= steps.indexOf('seal'))) i = 0;
      if (opt.step) i = Math.max(0, steps.indexOf(opt.step));
      E = { ep: ep, steps: steps, i: i, tries: {}, wrong: {}, skill: {} };
      buildStage(); setSpaceLook(ep);
      $('enc').classList.add('show');
      if (!es.seenIntro) { es.seenIntro = 1; api.save(); titleCard(ep, render); } else render();
    }
    function next() { E.i++; if (E.i >= E.steps.length) { close(); return; } render(); }
    function go(st) { var k = E.steps.indexOf(st); if (k >= 0) { E.i = k; render(); } }
    function close() {
      stopGame(); stopType(); clearTimeout(WT);
      if (window.SinrokAmbient && $('vnBg')) { try { var c = SinrokAmbient.get && SinrokAmbient.get($('vnBg')); if (c) c.destroy(); } catch (e) {} }
      var nb0 = $('vnNotebook'); if (nb0) nb0.hidden = true; if (window.closeExplore && $('vnExplore') && !$('vnExplore').hidden) { window.onExploreClose = null; try { closeExplore(); } catch (e) {} }
      var el = $('enc'); el.classList.remove('show'); el.className = 'ov'; el.innerHTML = '';
      var ep = E && E.ep; E = null; api.closed(ep);
    }

    /* 장 시작 서책 펼침 카드 (공간 첫 진입 때 한 번) */
    function titleCard(ep, done) {
      var t = $('vnTitle');
      t.innerHTML = '<div class="tc-page"><div class="tc-in"><img class="tc-ill" src="' + esc(ep.illus || 'img/illus/illus_book_cover.png') + '" alt=""><small>' + esc(ep.bookNo) + '</small><h2>' + esc(ep.chapterTitle) + '</h2><p>' + esc(ep.subtitle || '') + '</p><span class="tc-seal">神錄</span><em>화면을 눌러 계속하기</em></div></div>';
      t.hidden = false; t.classList.remove('go'); void t.offsetWidth; t.classList.add('go');
      sfx('gong');
      var fin = false, end = function () { if (fin) return; fin = true; sfx('page'); t.classList.add('out'); setTimeout(function () { t.hidden = true; t.classList.remove('out', 'go'); done(); }, still() ? 0 : 380); };
      t.onclick = function (e) { e.stopPropagation(); end(); };
      setTimeout(end, still() ? 1200 : 2400);
    }

    function stgHTML(st) {
      var k = stageNo(E.ep, st), lab = ['현장 살피기', '진실 추리', '신록 인장'];
      var sub = ['board', 'probe', 'deduce', 'tell', 'offer'], subL = ['단서 판', '모순 짚기', '추리', '풀이 고르기', '예 올리기'];
      return '<div class="stg3">' + lab.map(function (l, j) { return (j ? '<i>→</i>' : '') + '<span class="' + (j + 1 === k ? 'on' : j + 1 < k ? 'done' : '') + '">' + (j + 1) + '. ' + l + '</span>'; }).join('') + '</div>' +
        (k === 2 ? '<div class="stgSub">' + subL.map(function (l, j) { return '<span class="' + (sub[j] === st ? 'on' : '') + '">' + l + '</span>'; }).join(' · ') + '</div>' : '');
    }

    function render() {
      stopGame(); stopType();
      var ep = E.ep, st = cur(), es = epSt(ep.id);
      var steps = stepsOf(ep);
      if (['none', 'arrive'].indexOf(es.stage) >= 0 || steps.indexOf(st) > steps.indexOf(es.stage)) es.stage = st;
      api.save();
      $('vnStg').innerHTML = stgHTML(st);
      $('vnPill').textContent = api.sealPill();
      $('vnPage').hidden = true;
      showPanel(null); choices(null);
      E.hintLv = 0;
      var b = beat(ep, st);
      if (st === 'arrive') return rArrive();
      if (st === 'note') return rNote();
      if (b && (b.kind === 'scene' || b.kind === 'witness')) return rScene(b);
      if (b && b.kind === 'game') return rGame(b);
      if (st === 'board') return rBoard();
      if (st === 'probe') return rProbe();
      if (st === 'deduce') return rDeduce();
      if (st === 'tell') return rTell();
      if (st === 'offer') return rOffer();
      if (st === 'truth') return rTruth();
      if (st === 'seal') return rSeal();
      if (st === 'cross') return rCross();
    }

    function rArrive() {
      var ep = E.ep, sp = spaceOf(ep);
      setPortrait(gs());
      var lines = [{ who: 'guardian', s: ep.guardianIntro.s, j: ep.guardianIntro.j }];
      if (sp.dang) lines.push({ who: 'guardian', s: '문 밖에서 조용히. 신목 · 제물 · 돌담은 눈으로만 보자꾸나.', j: '문 밖에서 조용히! 신목이랑 제물, 돌담은 눈으로만 보자.' });
      say(lines, function () {
        var list = [{ tag: '살피기', t: '의뢰 쪽지 펼치기', f: next }];
        if (api.visitReady(ep.spaceId)) list.push({ tag: '예 올리기', t: '현장 참배 (지금 이 자리에서)', f: function () { api.visit(ep.spaceId); } });
        if (sp.dang) list.push({ tag: '귀 기울이기', t: '지금 당에 사람이 있거나 문이 닫혀 있어요', f: function () {
          say([{ who: 'guardian', s: '그럼 멀리서 고개 숙여 인사만 하자꾸나. 이야기는 여기서도 풀 수 있단다. 사람이 없을 때 다시 와도 좋고.', j: '그럼 멀리서 고개 숙여 인사만 하자. 이야기는 여기서도 풀 수 있어! 사람이 없을 때 다시 와도 되고.' }], function () { choices([{ tag: '살피기', t: '멀리서 의뢰 쪽지 펼치기', f: next }, { t: '지도로 돌아가기', f: close }]); });
        } });
        choices(list);
      });
    }
    function rNote() {
      var ep = E.ep;
      showPanel((ep.illus ? '<figure class="noteIll"><img src="' + esc(ep.illus) + '" alt="" loading="lazy"><figcaption>AI 생성 그림</figcaption></figure>' : '') +
        '<p class="pk">' + esc(ep.bookNo) + ' · ' + esc(ep.chapter) + '</p><h3 class="ph">' + esc(ep.chapterTitle) + ' 의뢰</h3>' +
        '<p class="ptitle">「' + esc(ep.title) + '」</p>' +
        '<div class="sc-letter"><small>' + esc(ep.note.from) + '의 쪽지</small>' + ep.note.lines.map(function (l) { return '<p>' + esc(l) + '</p>'; }).join('') + '</div>' +
        '<p class="pfine">' + esc(ep.when || '') + ' · ' + esc(ep.minutes || '') + '</p>');
      setPortrait(gs());
      var n = ep.beats.length;
      say([{ who: 'guardian', s: '현장에서 단서 ' + n + '개를 모으면 진실이 보일 게다. 신을 탓하기 전에, 흔적부터 살피자꾸나.', j: '현장에서 단서 ' + n + '개를 모으면 진실이 보일 거야! 신을 탓하기 전에, 흔적부터 살피자.' }], function () {
        choices([{ tag: '살피기', t: '현장 살피기', f: next }]);
      });
    }

    /* 단서 얻기 (모든 경로가 이 한 곳을 지남): 카드 팝 + chime + 한지 액자 */
    function award(clueId, quiet) {
      var ep = E.ep, es = epSt(ep.id), c = ep.clues[clueId];
      if (!c) return false;
      if (es.clues[clueId]) return false;
      es.clues[clueId] = 1; api.save();
      if (!quiet) sfx('clue');
      if (c.img) showClueFrame(c);
      return true;
    }
    function showClueFrame(c) {
      var box = $('clueFrame'), img = $('clueFrameImg');
      if (!box || !img) return;
      img.src = c.img; img.alt = c.name || '';
      box.hidden = false; box.setAttribute('aria-hidden', 'false');
      requestAnimationFrame(function () { box.classList.add('show'); });
      clearTimeout(showClueFrame.t);
      showClueFrame.t = setTimeout(function () { box.classList.remove('show'); setTimeout(function () { box.hidden = true; box.setAttribute('aria-hidden', 'true'); }, 350); }, 2800);
    }
    function madeBadge(t) { return '<span class="sc-made" title="이 게임을 위해 지은 부분">지은 이야기' + (t ? ' · ' + esc(t) : '') + '</span>'; }
    function clueCard(c, fresh, openSrc) {
      var key = c.key && hasSkill('baekjutto') ? ' redthread' : '';
      return '<div class="sc-clue' + (fresh ? ' new pop' : '') + key + '" data-clue="' + c.id + '">' +
        (c.img ? '<img class="notebook-clue-cut" src="' + esc(c.img) + '" alt="' + esc(c.name) + '" loading="lazy" data-zoom="' + esc(c.img) + '">' : '') +
        '<div class="sc-ch"><b>' + esc(c.name) + '</b>' + (c.key ? '<span class="sc-key">핵심</span>' : '') + '<span class="sc-tag t-' + c.tag + '">' + esc(label(c.tag)) + '</span></div>' +
        '<p>' + esc(c.text) + '</p>' + (c.detail ? '<p class="sc-det">' + esc(c.detail) + '</p>' : '') +
        (c.made ? madeBadge(c.made) : '') +
        '<details class="sc-src"' + (openSrc || hasSkill('sibil') ? ' open' : '') + '><summary>출처</summary>' + esc(c.source || '') + '</details></div>';
    }
    function bindZoom(root) {
      (root || document).querySelectorAll('[data-zoom]').forEach(function (im) { im.onclick = function (e) { e.stopPropagation(); api.zoom(im.dataset.zoom, im.alt); }; });
    }

    function camZoom(on) {
      var bg = $('vnBg'); if (!bg) return;
      if (still()) return;
      bg.classList.toggle('look', !!on);
      if (on) setTimeout(function () { if (bg) bg.classList.remove('look'); }, 2600);
    }
    function siteSound() {
      var s = E.ep.spaceId, m = { hado: 'wave', kimnyeong_badang: 'wave', chilmori: 'wind', waeheul: 'wind', hamdeok: 'wave', gyorae: 'wind', songdang: 'wind', kimnyeong_gul: 'wave', flowerfield: 'rain' };
      sfx(m[s] || 'wind');
    }
    function rScene(b) {
      var ep = E.ep;
      setPortrait(gs());
      var show = function () {
        camZoom(true); siteSound();
        var got = award(b.clue);
        var c = ep.clues[b.clue];
        showPanel('<p class="pk">현장 · ' + esc(b.title) + '</p><div class="sc-scene">' + esc(b.text) + '</div>' +
          (b.angle ? angleBox(b.angle) : '') +
          (c ? '<p class="sc-got">' + (got ? '단서를 얻었어요' : (E.explored && S().exploreClues && S().exploreClues[b.clue] ? '방금 그 자리에서 찾은 단서를 적어 두었어요' : '이미 모은 단서예요')) + '</p>' + clueCard(c, got) : ''));
        bindZoom($('vnPanel'));
        narr(b.kind === 'witness' ? '귀 기울이기 · ' + b.title : '살피기 · ' + b.title, b.text, function () {
          if (b.angle && !E['ang_' + b.id]) {
            E['ang_' + b.id] = 1; var aw = angleWho();
            say([aw === gs() ? { who: 'guardian', s: b.angle.s, j: b.angle.j } : { who: aw, t: aw === 'jacheongbi' ? b.angle.j : b.angle.s }], afterScene); return;
          }
          afterScene();
        });
        function afterScene() {
          var list = [{ tag: '살피기', t: '다음', f: next }];
          if (window.SINROK_EXPLORE && SINROK_EXPLORE[SINROK_EXPLORE[ep.id] ? ep.id : ep.spaceId] && b.id === 'site2') list.push({ tag: '살피기', t: '현장을 한 번 더 둘러보기', f: function () { exploreThen(render); } });
          choices(list);
        }
      };
      // [14-5] site1에서는 2단 방탈출 탐색부터 (닫으면 원래 단서 흐름 그대로)
      if (b.id === 'site1' && !E.explored && window.SINROK_EXPLORE && (SINROK_EXPLORE[ep.id] || SINROK_EXPLORE[ep.spaceId])) {
        E.explored = 1; showPanel(null);
        gline({ s: '우리 아기, 현장을 천천히 둘러보자꾸나. 수상한 데가 보이면 눌러 보렴.', j: '현장 둘러보자! 수상한 데 보이면 바로 눌러 봐.' }, function () { exploreThen(show); });
        return;
      }
      show();
    }
    // 7차: 길동무 시선 분기 — 같은 현장도 누구와 보느냐에 따라 짚는 결이 다름
    // 7차 최종: 시선은 '지금 고른 길동무' 기준 (길동무가 삼승할망·자청비일 때). 그 밖의 길동무·혼자일 때는 수호신의 눈
    function angleWho() { var b = S().buddy; return (b === 'samseung' || b === 'jacheongbi') ? b : gs(); }
    function angleBox(a) {
      var j = angleWho() === 'jacheongbi';
      return '<div class="sc-angle ' + (j ? 'j' : 's') + '"><b>' + (j ? '🌾 자청비의 눈 · 곡식 · 일 · 약속' : '🌸 삼승할망의 눈 · 생명 · 꽃 · 아이') + '</b><p>' + esc(j ? a.j : a.s) + '</p></div>';
    }
    function exploreThen(after) {
      window.onExploreClose = function () { window.onExploreClose = null; after(); };
      if (!window.openExplore || !openExplore(window.SINROK_EXPLORE && SINROK_EXPLORE[E.ep.id] ? E.ep.id : E.ep.spaceId)) { window.onExploreClose = null; after(); }
    }

    function rGame(b) {
      var ep = E.ep, gd = ep.games[b.game], es = epSt(ep.id);
      setPortrait(null);
      if (!gd) { award(b.clue); next(); return; }
      if (es.clues[b.clue] && E.gameDone === b.id) {
        var c = ep.clues[b.clue];
        showPanel('<p class="sc-got pop">해냈어요! 단서를 얻었어요</p>' + (c ? clueCard(c, true) : '') +
          '<div class="sc-explain"><b>' + api.icon('book') + ' 해설</b><p>' + esc(gd.prompt || gd.goal || '') + ' — 이 놀이는 이런 이야기에서 왔어요.</p><p class="sc-src2">' + esc(gd.source || '') + '</p></div>');
        bindZoom($('vnPanel'));
        setPortrait(gs());
        var brg = gd.bridge && typeof gd.bridge === 'object' ? gd.bridge : { s: '잘했구나, 우리 아기. 단서가 하나 더 늘었단다.', j: '해냈다! 단서가 하나 더 늘었어.' };
        say([{ who: 'guardian', s: brg.s, j: brg.j }], function () { choices([{ tag: '살피기', t: '다음', f: next }]); });
        return;
      }
      showPanel('<p class="pk">작은 놀이 · ' + esc(b.title) + '</p><p class="pfine">' + esc(b.before || '') + '</p><div class="sc-mg" id="scMg"></div>');
      $('vnName').textContent = '작은 놀이'; $('vnSup').hidden = true; $('vnLine').textContent = b.title; $('vnNext').classList.remove('on');
      E.q = null;
      readyGame(b, gd);
    }

    function rBoard() {
      var ep = E.ep, es = epSt(ep.id);
      showPanel('<p class="pk">단서 판</p><div class="sc-board">' + ep.beats.map(function (x) { var c = ep.clues[x.clue]; return c && es.clues[x.clue] ? clueCard(c) : '<div class="sc-clue lk">? ? ? · 아직 못 찾은 단서</div>'; }).join('') + '</div>');
      bindZoom($('vnPanel'));
      setPortrait(null);
      say([{ who: 'guardian', s: '모은 단서를 나란히 놓고 보렴. 서로 어긋나는 곳이 보일 게다.', j: '모은 단서를 나란히 놓고 봐 봐. 서로 어긋나는 곳이 보일 거야!' }], function () {
        choices([{ tag: '살피기', t: '모순 짚기로 가기', f: next }, { tag: '살피기', t: '단서 수첩 펼치기', f: openNotebook }]);
      });
    }

    /* ---------- 모순 짚기 (probe) ---------- */
    function rProbe() {
      var ep = E.ep, P = ep.probe;
      if (!P || !P.steps || !P.steps.length) { next(); return; }
      E.ps = E.ps || 0; E.pw = 0; E.pick = null;
      var stp = P.steps[E.ps];
      var spk = stp.speaker || P.speaker || '';
      var draw = function () {
        showPanel('<p class="pk">' + (stp.verse ? '본풀이 구절 짚기 ' : '모순 짚기 ') + (E.ps + 1) + ' / ' + P.steps.length + '</p><h3 class="ph">' + (stp.verse ? '[귀 기울이기] 심방의 구절 속, 원전과 어긋난 낱말 하나는?' : '[살피기] 어느 구절이 앞뒤가 다를까?') + '</h3>' +
          '<div class="probe' + (stp.verse ? ' verse' : '') + '"><b class="spk">' + esc(spk) + '</b><div class="phr">' + stp.say.map(function (p, k) {
            var cls = (E.pick === k ? ' struck' : '') + ((E.hintLv >= 2 || E.seg === k || E.pw >= 2) && p.lie && E.pick !== k ? ' dotted' : '');
            return '<button type="button" class="ph-b' + cls + '" data-p="' + k + '">' + esc(p.t) + '</button>';
          }).join(' ') + '</div></div>' +
          '<details class="sc-src"' + (E.ps === 0 && E.pick == null ? ' open' : '') + '><summary>모은 단서 보며 비교하기</summary>' + ep.beats.map(function (x) { var c = ep.clues[x.clue]; return c && epSt(ep.id).clues[x.clue] ? '<p><b>' + esc(c.name) + '</b> ' + esc(c.detail || c.text) + '</p>' : ''; }).join('') + '</details>' +
          (hasSkill(S().g === 'jacheongbi' || S().buddy === 'jacheongbi' ? 'jacheongbi' : '_') && !skillUsed('seg') && E.pick == null ? '<button type="button" class="skillB" id="skSeg">✦ 자청비의 가호 · 세경의 눈 (한 번)</button>' : ''));
        $('vnPanel').querySelectorAll('[data-p]').forEach(function (bt) { bt.onclick = function (e) { e.stopPropagation(); tapPhrase(+bt.dataset.p, bt); }; });
        var sk = $('skSeg'); if (sk) sk.onclick = function (e) { e.stopPropagation(); useSkill('seg'); E.seg = stp.say.findIndex(function (p) { return p.lie; }); sfx('chime'); draw(); };
      };
      E.probeDraw = draw;
      draw();
      setPortrait(null);
      say([{ who: 'narr', name: spk, t: stp.say.map(function (p) { return p.t; }).join(' ') }], function () {
        choices([]);
      });
      function tapPhrase(k, bt) {
        var p = stp.say[k];
        if (E.pick != null) return;
        if (!p.lie) {
          sfx('no'); E.pw++; addMiss(); bt.classList.remove('shake'); void bt.offsetWidth; bt.classList.add('shake');
          var w = stp.wrongPhrase ? { s: stp.wrongPhrase, j: stp.wrongPhrase } : { s: '그 구절은 거짓이 아닌 것 같구나. 다른 구절을 살펴보렴.', j: '그 구절은 아닌 것 같아. 다른 구절을 살펴보자!' };
          gline(typeof stp.wrongPhrase === 'object' ? stp.wrongPhrase : w, function () {}); draw(); return;
        }
        E.pick = k; E.cw = 0; sfx('brush'); draw();
        if (stp.verse) return fixChoices(p);
        clueChoices(p);
      }
      function fixChoices(p) {
        p.orig = p.orig || p.t;
        gline({ s: '그 낱말이 어긋났구나. 본풀이에서는 뭐라고 하였더냐?', j: '그 낱말이 틀렸어! 본풀이에선 뭐라고 했지?' }, function () {
          choices(p.fix.map(function (f) {
            return { tag: '바로잡기', t: f.t, cls: (E.cw >= 2 || E.hintLv >= 2) && f.ok ? 'glow' : '', f: function (btn) {
              if (f.ok) {
                sfx('clue'); stp.say[E.pick].t = f.t; draw();
                say(stp.success || [{ who: 'guardian', s: '그래, 그게 본풀이란다.', j: '맞아, 그게 본풀이야!' }], function () {
                  stp.say[E.pick].t = p.orig || p.t; E.ps++; E.pick = null; E.seg = null;
                  if (E.ps >= P.steps.length) { E.ps = 0; next(); } else rProbe();
                });
              } else { sfx('no'); E.cw++; addMiss(); btn.classList.add('shake'); gline(stp.hint || { s: '본풀이를 다시 떠올려 보렴.', j: '본풀이를 다시 떠올려 봐!' }, function () { fixChoices(p); }); }
            } };
          }));
        });
      }
      function clueChoices(p) {
        var es = epSt(ep.id);
        var owned = Object.keys(ep.clues).filter(function (id) { return es.clues[id]; });
        gline({ s: '이 구절이 앞뒤가 다르구나. 어떤 단서를 보여 드릴까?', j: '이 구절, 앞뒤가 달라! 어떤 단서를 보여 드릴까?' }, function () {
          choices(owned.map(function (id) {
            var c = ep.clues[id], glow = (E.cw >= (lvl() >= 5 ? 3 : 2) || E.hintLv >= 2) && p.lie.indexOf(id) >= 0;
            return { tag: '보여 드리기', t: c.name, cls: glow ? 'glow' : '', f: function (btn) {
              if (p.lie.indexOf(id) >= 0) {
                sfx('ok');
                say(stp.success || [{ who: 'guardian', s: '그래, 바로 그거란다.', j: '그래, 바로 그거야!' }], function () {
                  E.ps++; E.pick = null; E.seg = null;
                  if (E.ps >= P.steps.length) { E.ps = 0; next(); } else rProbe();
                });
              } else {
                sfx('no'); E.cw++; addMiss(); btn.classList.remove('shake'); void btn.offsetWidth; btn.classList.add('shake');
                var w = stp.wrongClue ? (typeof stp.wrongClue === 'object' ? stp.wrongClue : { s: stp.wrongClue, j: stp.wrongClue }) : { s: '그 단서로는 아직 약하구나. 다른 단서를 보여 주렴.', j: '그 단서로는 아직 약해. 다른 단서를 보여 줘!' };
                gline(w, function () { clueChoices(p); });
              }
            } };
          }));
        });
      }
    }

    /* ---------- 추리 3문 ---------- */
    function rDeduce() {
      var ep = E.ep, es = epSt(ep.id);
      E.dq = E.dq || 0;
      var q = ep.deduction[E.dq];
      var wrongN = Object.keys(E.wrong).filter(function (k) { return k.indexOf(q.id + ':') === 0; }).length;
      var dim = E.dim && E.dim[q.id];
      showPanel('<p class="pk">추리 ' + (E.dq + 1) + ' / ' + ep.deduction.length + '</p><h3 class="ph">' + esc(q.q) + '</h3>' +
        (wrongN ? '<div class="note p">💡 ' + esc(gl(q.hint)) + '</div>' : '') +
        (hasSkill('yowang') && !skillUsed('yw') ? '<button type="button" class="skillB" id="skYw">✦ 요왕의 가호 · 물길 살피기 (한 번)</button>' : '') +
        // 7차 최종: 백조 십일도령 — 신록 출처 펼치기 (단서마다 원전 출처 + 이 문제의 실마리를 힌트 횟수에 세지 않고 보여 줌)
        (hasSkill('sibil') && !skillUsed('sb') ? '<button type="button" class="skillB" id="skSb">✦ 백조 십일도령의 가호 · 신록 출처 펼치기 (한 번)</button>' : '') +
        (E.sbOpen === q.id ? '<div class="note p">📜 십일도령: ' + esc(gl(q.hint)) + '</div>' : '') +
        // 7차 최종: 설문대할망 — 큰 산의 버팀 (헛짚음 한 번을 받쳐 줘 세지 않음)
        (hasSkill('seolmundae') && !skillUsed('sd') ? '<p class="sc-help sk">✦ 설문대할망의 가호 · 큰 산의 버팀 — 이번 의뢰에서 헛짚음 한 번은 받쳐 줘요</p>' : '') +
        '<details class="sc-src"' + (E.sbOpen === q.id ? ' open' : '') + '><summary>단서 다시 보기</summary>' + ep.beats.map(function (x) { var c = ep.clues[x.clue]; return c && es.clues[x.clue] ? '<p><b>' + esc(c.name) + '</b> ' + esc(c.detail || c.text) + (E.sbOpen === q.id && c.source ? '<br><small>출처 · ' + esc(c.source) + '</small>' : '') + '</p>' : ''; }).join('') + '</details>');
      var sk = $('skYw'); if (sk) sk.onclick = function (e) { e.stopPropagation(); useSkill('yw'); E.dim = E.dim || {}; E.dim[q.id] = q.options.findIndex(function (o, k) { return !o.ok && !E.wrong[q.id + ':' + k]; }); sfx('chime'); rDeduce(); };
      var sb = $('skSb'); if (sb) sb.onclick = function (e) { e.stopPropagation(); useSkill('sb'); E.sbOpen = q.id; sfx('chime'); rDeduce(); };
      setPortrait(null);
      say([{ who: 'guardian', s: '찬찬히 생각해 보렴. 틀려도 괜찮단다.', j: '천천히 생각해 봐. 틀려도 괜찮아!' }], function () {
        choices(q.options.map(function (o, k) {
          var w = E.wrong[q.id + ':' + k], hd = (E.hintLv >= 2 && !o.ok && k === q.options.findIndex(function (x) { return !x.ok; })) || dim === k;
          return { tag: '여쭙기', t: o.t, locked: !!w, cls: hd ? 'faint' : '', f: function (btn) {
            if (o.ok) { sfx('ok'); btn.classList.add('pop'); api.toast('맞았어!'); E.dq++; if (E.dq >= ep.deduction.length) { E.dq = 0; if (ep.pairQ && !E.pairDone) rPair(); else if (ep.combo && !E.comboDone) rCombo(); else next(); } else rDeduce(); }
            else {
              sfx('no'); E.wrong[q.id + ':' + k] = 1; btn.classList.add('shake');
              if (hasSkill('seolmundae') && !skillUsed('sd')) { useSkill('sd'); api.toast('✦ 설문대할망이 큰 손으로 받쳐 줬어요 · 이번 헛짚음은 세지 않아요', 3200); }
              else addMiss();
              setTimeout(rDeduce, 380);
            }
          } };
        }));
      }, { auto: true });
    }

    /* ---------- 6차 보강: 단서 잇기 — 두 단서를 합쳐야 풀리는 추리 ---------- */
    function rPair() {
      var ep = E.ep, es = epSt(ep.id), P2 = ep.pairQ; E.pp = E.pp || []; E.pw2 = E.pw2 || 0;
      var owned = Object.keys(ep.clues).filter(function (id) { return es.clues[id]; });
      var draw = function () {
        showPanel('<p class="pk">추리 · 단서 잇기</p><h3 class="ph">' + esc(P2.q) + '</h3><p class="pfine">단서 두 장을 골라 이어 보세요 (' + E.pp.length + ' / 2)</p>' +
          '<div class="pairs">' + owned.map(function (id) {
            var c = ep.clues[id], on = E.pp.indexOf(id) >= 0, glow = (E.pw2 >= 2 || E.hintLv >= 2) && P2.need.indexOf(id) >= 0;
            return '<button type="button" class="pc' + (on ? ' on' : '') + (glow ? ' glow' : '') + '" data-pc="' + esc(id) + '" aria-pressed="' + on + '"><b>' + esc(c.name) + '</b><small>' + esc(c.text || '') + '</small></button>';
          }).join('') + '</div>' +
          '<button type="button" class="btn o pairGo" id="pairGo"' + (E.pp.length === 2 ? '' : ' disabled') + '>두 단서 잇기</button>');
        $('vnPanel').querySelectorAll('[data-pc]').forEach(function (bt) {
          bt.onclick = function (e) { e.stopPropagation(); var id = bt.dataset.pc, k = E.pp.indexOf(id); if (k >= 0) E.pp.splice(k, 1); else { if (E.pp.length >= 2) E.pp.shift(); E.pp.push(id); } sfx('tap'); draw(); };
        });
        $('pairGo').onclick = function (e) {
          e.stopPropagation(); if (E.pp.length !== 2) return;
          var ok = P2.need.every(function (id) { return E.pp.indexOf(id) >= 0; });
          if (ok) {
            sfx('ok'); E.pairDone = true; api.toast('이어졌어!');
            var okL = P2.ok || { s: '그래, 두 단서를 이으니 보이는구나.', j: '맞아, 둘을 이으니까 보여!' };
            say([{ who: 'guardian', s: okL.s || okL, j: okL.j || okL.s || okL }], function () { E.pp = []; E.pw2 = 0; if (ep.combo && !E.comboDone) rCombo(); else next(); });
          } else {
            sfx('no'); E.pw2++; addMiss(); E.pp = []; draw();
            gline(P2.hint && typeof P2.hint === 'object' ? P2.hint : { s: P2.hint || '그 둘로는 아직 이어지지 않는구나. 다시 골라 보렴.', j: P2.hint || '그 둘은 안 이어져. 다시 골라 봐!' }, function () {});
          }
        };
      };
      draw(); setPortrait(null);
      say([{ who: 'guardian', s: '이번엔 단서 둘을 이어야 보인단다. 찬찬히 골라 보렴.', j: '이번엔 단서 두 개를 이어야 풀려! 골라 봐.' }], function () {}, { auto: true });
    }

    /* ---------- 7차: 복합 추리 — 이번 현장 단서 1장 + 앞서 신록에 적힌 사실(관계도·인장) 1장 ---------- */
    function rCombo() {
      var ep = E.ep, es = epSt(ep.id), C = ep.combo, s = S(); E.cp = E.cp || { a: null, b: null }; E.cw = E.cw || 0;
      var here = Object.keys(ep.clues).filter(function (id) { return es.clues[id]; });
      var mem = allRel().filter(function (r) { return (s.rel && s.rel[r.id]) || r.id.indexOf('base-') === 0; })
        .filter(function (r) { return (ep.unlockRel || []).every(function (u) { return u.id !== r.id; }); })
        .map(function (r) { return { id: 'R:' + r.id, name: api.nameOf(r.from) + ' ─ ' + api.nameOf(r.to), text: r.memo, kind: '관계도' }; })
        .concat(Object.keys(s.seals || {}).filter(function (k) { return k !== ep.id; }).map(function (k) { var x = s.seals[k]; return { id: 'S:' + k, name: api.nameOf(x.god) + '의 인장', text: '「' + x.line + '」', kind: '신록 인장' }; }));
      var help = E.cw >= 2 || E.hintLv >= 2;
      var card = function (o, side) {
        var on = E.cp[side] === o.id, glow = help && C.need.indexOf(o.id) >= 0;
        return '<button type="button" class="pc' + (on ? ' on' : '') + (glow ? ' glow' : '') + '" data-cs="' + side + '" data-cid="' + esc(o.id) + '" aria-pressed="' + on + '"><b>' + esc(o.name) + '</b><small>' + (o.kind ? '<i class="ck">' + esc(o.kind) + '</i> ' : '') + esc(o.text || '') + '</small></button>';
      };
      var draw = function () {
        showPanel('<p class="pk">추리 · 현장과 기록 잇기</p><h3 class="ph">' + esc(C.q) + '</h3><p class="pfine">이번에 모은 단서 하나와, 신록에 이미 적힌 사실 하나를 골라 이어 보세요</p>' +
          '<p class="cmbH">① 이번에 모은 단서</p><div class="pairs">' + here.map(function (id) { var c = ep.clues[id]; return card({ id: id, name: c.name, text: c.text }, 'a'); }).join('') + '</div>' +
          '<p class="cmbH">② 신록에 적힌 사실</p><div class="pairs mem">' + mem.map(function (o) { return card(o, 'b'); }).join('') + '</div>' +
          '<button type="button" class="btn o pairGo" id="cmbGo"' + (E.cp.a && E.cp.b ? '' : ' disabled') + '>현장과 기록 잇기</button>');
        $('vnPanel').querySelectorAll('[data-cs]').forEach(function (bt) {
          bt.onclick = function (e) { e.stopPropagation(); var sd = bt.dataset.cs, id = bt.dataset.cid; E.cp[sd] = E.cp[sd] === id ? null : id; sfx('tap'); draw(); };
        });
        $('cmbGo').onclick = function (e) {
          e.stopPropagation(); if (!E.cp.a || !E.cp.b) return;
          var ok = C.need.indexOf(E.cp.a) >= 0 && C.need.indexOf(E.cp.b) >= 0;
          if (ok) {
            sfx('clue'); E.comboDone = true; api.toast('현장과 기록이 이어졌어!');
            say([{ who: 'guardian', s: C.ok.s, j: C.ok.j || C.ok.s }], function () { E.cp = { a: null, b: null }; next(); });
          } else {
            sfx('no'); E.cw++; addMiss(); E.cp = { a: null, b: null }; draw();
            gline(C.hint, function () {});
          }
        };
      };
      draw(); setPortrait(null);
      say([{ who: 'guardian', s: '이번엔 지금 본 것과, 신록에 이미 적어 둔 것을 함께 떠올려야 풀린단다.', j: '이번엔 지금 본 거랑, 신록에 적어 둔 걸 같이 떠올려야 풀려!' }], function () {}, { auto: true });
    }

    /* ---------- 풀이 고르기 ---------- */
    function rTell() {
      var R = E.ep.resolution; E.tw = E.tw || {};
      showPanel('<p class="pk">풀이 고르기</p><h3 class="ph">' + esc(R.q) + '</h3><p class="pfine">' + esc(SC.ui.respectNote) + '</p>');
      setPortrait(null);
      say([{ who: 'guardian', s: '신록은 신을 가두는 책이 아니란다. 어떻게 풀면 좋을까?', j: '신록은 신을 가두는 책이 아니야. 어떻게 풀면 좋을까?' }], function () {
        var firstOk = R.options.findIndex(function (o) { return o.ok; });
        choices(R.options.map(function (o, k) {
          if (o.locked) return { tag: '여쭙기', t: o.t, locked: true, why: o.why };
          var w = E.tw[k];
          return { tag: '여쭙기', t: o.t, locked: !!w, why: w ? o.why : null, cls: E.hintLv >= 2 && k === firstOk ? 'glow' : '', f: function (btn) {
            if (o.ok) { sfx('ok'); if (!Object.keys(E.tw).length) E.respectFirst = 1; next(); } else { sfx('no'); E.tw[k] = 1; E.rash = (E.rash || 0) + 1; btn.classList.add('shake'); setTimeout(rTell, 380); }
          } };
        }));
      }, { auto: true });
    }

    /* ---------- 예 올리기 (offer) ---------- */
    function rOffer() {
      var ep = E.ep, O = ep.offer;
      if (!O || !O.steps) { next(); return; }
      if (O.taboo && !E.tabooDone) {
        showPanel('<p class="pk">예 올리기 · 금기 제물 피하기</p><h3 class="ph">' + esc(O.taboo.title || '상에 올릴 것만 올리자') + '</h3><div id="tbHost"></div>');
        setPortrait(O.taboo.who || ep.seal.god);
        say([{ who: O.taboo.who || ep.seal.god, t: O.taboo.say }], function () {
          choices(null);
          tabooRun($('tbHost'), O.taboo, E.hintLv >= 2, function () { E.tabooDone = 1; sfx('win'); api.toast('금기를 지켜 상을 차렸어!'); setTimeout(rOffer, 700); }, function () { addMiss(); E.rash = (E.rash || 0) + 1; });
        }, { auto: true });
        return;
      }
      E.of = E.of || { k: 0, wrong: 0, order: shuffle(O.steps.map(function (_, i) { return i; })) };
      var F = E.of;
      var draw = function () {
        showPanel('<p class="pk">예 올리기</p><h3 class="ph">' + esc(O.title) + '</h3><p class="pfine">' + esc(O.prompt || '차례대로 손을 놀려 보자.') + '</p>' +
          '<ol class="slots">' + O.steps.map(function (s, i) { return '<li class="' + (i < F.k ? 'on' : i === F.k ? 'now' : '') + '"><span>' + (i + 1) + '</span>' + (i < F.k ? esc(s.t) : i === F.k ? '<em>' + esc(s.hint || '') + '</em>' : '') + '</li>'; }).join('') + '</ol>' +
          '<div class="offFx k' + F.k + '" aria-hidden="true"><i></i><i></i><i></i><i></i></div>' +
          (hasSkill('chilseong') && !skillUsed('cs') && F.k === 0 ? '<button type="button" class="skillB" id="skCs">✦ 칠성신의 가호 · 곳간의 넉넉함 (첫 칸 미리)</button>' : '') +
          (F.wrong ? '<div class="note p">💡 ' + esc(O.steps[F.k] && O.steps[F.k].hint || O.wrong || '') + '</div>' : ''));
        var sk = $('skCs'); if (sk) sk.onclick = function (e) { e.stopPropagation(); useSkill('cs'); F.k = 1; sfx('chime'); draw(); offerChoices(); };
      };
      var offerChoices = function () {
        choices(F.order.filter(function (i) { return i >= F.k; }).map(function (i) {
          var glow = (F.wrong >= 3 || E.hintLv >= 2) && i === F.k;
          return { tag: '예 올리기', t: O.steps[i].t, cls: glow ? 'glow breathe' : '', f: function (btn) {
            if (i === F.k) {
              sfx('ok'); F.k++; F.wrong = 0;
              if (F.k >= O.steps.length) { draw(); choices(null); sfx('win'); say(O.success || [], function () { E.of = null; next(); }); return; }
              draw(); offerChoices();
            } else { sfx('no'); F.wrong++; addMiss(); btn.classList.add('shake'); draw(); setTimeout(offerChoices, 380); }
          } };
        }));
      };
      E.offerDraw = function () { draw(); offerChoices(); };
      draw();
      setPortrait(null);
      say([{ who: 'guardian', s: '이제 손으로 예를 올려 보자꾸나. 차례가 중요하단다.', j: '이제 손으로 예를 올려 보자! 차례가 중요해.' }], offerChoices, { auto: true });
    }
    // 7차: 금기 제물 피하기 — 하나씩 들려 오는 제물을 '올리기 / 물리기'
    function tabooRun(host, T, help, onWin, onMiss, onFail) {
      var items = shuffle(T.good.map(function (o) { return { o: o, g: 1 }; }).concat(T.bad.map(function (o) { return { o: o, g: 0 }; }))), k = 0, put = [], miss = 0;
      var who = T.who || E.ep.seal.god;
      var draw = function () {
        var x = items[k];
        host.innerHTML = '<div class="tb"><p class="tbHint"><b>' + esc(api.nameOf(who)) + '의 귀띔</b> “' + esc(T.rule) + '”</p>' +
          (x ? '<div class="tbTray pop"><span class="em">' + emx(x.o.em) + '</span><b>' + esc(x.o.t) + '</b></div>' +
          '<div class="tbBtns"><button type="button" class="btn o' + (help && x.g ? ' glow' : '') + '" data-tb="1">상에 올리기</button><button type="button" class="btn' + (help && !x.g ? ' glow' : '') + '" data-tb="0">물리기</button></div>' : '') +
          '<p class="tbPut">' + (put.length ? '올린 것 · ' + put.map(function (o) { return emx(o.em) + ' ' + esc(o.t); }).join(' · ') : '아직 올린 것이 없어요') + '</p><p class="sc-cnt">' + k + ' / ' + items.length + '</p></div>';
        host.querySelectorAll('[data-tb]').forEach(function (bt) {
          bt.onclick = function (e) {
            e.stopPropagation(); var up = bt.dataset.tb === '1';
            if (up === !!x.g) { sfx(up ? 'ok' : 'tap'); if (up) put.push(x.o); k++; if (k >= items.length) { draw(); onWin(); } else draw(); }
            else {
              sfx('no'); miss++; var tr = host.querySelector('.tbTray'); if (tr) { tr.classList.remove('shake'); void tr.offsetWidth; tr.classList.add('shake'); }
              api.toast(up ? (x.o.why || '그건 금기란다.') : '그건 올려도 되는 정성이야.', 1900);
              if (onMiss) onMiss(); if (onFail && miss >= 3) onFail();
            }
          };
        });
      };
      draw();
    }
    function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } if (a.length > 1 && a.every(function (v, k) { return v === k; })) a.push(a.shift()); return a; }

    /* ---------- 진실 ---------- */
    function rTruth() {
      var ep = E.ep;
      say(ep.truth, function () { choices([{ tag: '예 올리기', t: '신록에 적기', f: next }]); });
    }

    /* ---------- 7차: 추리 정확도 · 신을 대하는 태도 기록 → 결말 한마디 · 기록자 문구 분기 ---------- */
    var REC = {
      A: { phrase: '완벽한 예로 꿰뚫은 밤', end: '네 눈도 맑고 네 예도 곧았구나. 오늘 일은 내가 오래 기억하마.' },
      B: { phrase: '조금 서툴렀으나 진심이 닿은 밤', end: '서툴러도 괜찮다. 돌아 돌아 왔어도, 네 마음은 다 닿았단다.' },
      C: { phrase: '눈은 밝았으나 마음이 앞선 밤', end: '참 잘 보았다. 다만 신 앞에서는 한 걸음만 더 천천히 오너라.' },
      D: { phrase: '헤매고 서둘렀지만 끝내 예를 올린 밤', end: '오늘은 길이 멀었구나. 그래도 끝까지 예를 올려 주어 고맙다.' }
    };
    function recNow() {
      var miss = E.miss || 0, hints = E.hints || 0, rash = E.rash || 0;
      var sharp = miss === 0 && hints === 0, respect = rash === 0;
      var k = sharp && respect ? 'A' : respect ? 'B' : sharp ? 'C' : 'D';
      var ov = (E.ep.seal && E.ep.seal.endLines) || {};
      return { k: k, miss: miss, hints: hints, rash: rash, phrase: REC[k].phrase, end: ov[k] || REC[k].end };
    }
    function recStyle() {
      var s = S(), list = Object.keys(s.ep || {}).map(function (k) { return s.ep[k].rec; }).filter(Boolean);
      if (!list.length) return { line: '아직 기록이 쌓이지 않았어요. 첫 의뢰를 풀면 기록 스타일이 생겨요.', n: 0 };
      var n = list.length, resp = list.filter(function (r) { return !r.rash; }).length / n, sharp = list.filter(function (r) { return !r.miss && !r.hints; }).length / n;
      var line = resp >= .8 && sharp >= .5 ? '신중하고 예의 바른 기록자' : resp >= .8 ? '서툴러도 진심을 다하는 기록자' : sharp >= .5 ? '눈은 밝지만 마음이 앞서는 기록자' : '부딪히며 배워 가는 기록자';
      return { line: line, n: n, resp: Math.round(resp * 100), sharp: Math.round(sharp * 100) };
    }

    /* ---------- 기록(seal) 2컷 — [14-1] ---------- */
    function sealEp(ep) {
      var s = S(), es = epSt(ep.id), se = ep.seal, first = !es.solved;
      es.solved = true;
      s.col = s.col || {}; s.seals = s.seals || {}; s.rel = s.rel || {};
      var rc = E.rec || recNow(); es.rec = { k: rc.k, miss: rc.miss, hints: rc.hints, rash: rc.rash };
      s.seals[ep.id] = { god: se.god, line: se.line, chapter: se.chapter, no: se.no, date: api.today(), nick: api.nick(), rec: rc.phrase };
      var isOwn = se.god === s.g, joined = false;
      if (!isOwn && !s.col[se.god]) {
        s.col[se.god] = { date: api.today(), place: (ep.place && ep.place.name) || '' };
        // 7차 최종: 처음 모신 신이 길동무로 붙음 (그 뒤에는 신록 · 홈 칩에서 모신 신 가운데 한 명으로 바꿀 수 있음)
        if (!s.buddy) { s.buddy = se.god; joined = true; }
      }
      (ep.unlockRel || []).forEach(function (r) { s.rel[r.id] = 1; });
      if (se.jeong) { s.jeong = s.jeong || {}; s.jeong[se.jeong.godId] = { name: se.jeong.name, memo: se.jeong.memo }; }
      api.save();
      if (first) api.addJeong(se.god, 2, '에피소드');
      E.joined = joined;
    }
    function rSeal() {
      var ep = E.ep, se = ep.seal, g = api.godObj(se.god);
      // 1컷: 기록자가 묻고 → 신이 직접 허락의 말
      setPortrait(se.god);
      E.rec = recNow();
      say([{ who: 'me', name: api.nick(), t: se.ask || '이 일을 신록에 적어도 될까요?' }, { who: se.god, t: se.permission }, { who: se.god, t: E.rec.end }], function () {
        sealEp(ep);
        cut2();
      }, { fixed: se.god });
      function cut2() {
        setPortrait(se.god, 'happy');
        var d = new Date(), ymd = d.getFullYear() + '.' + String(d.getMonth() + 1).padStart(2, '0') + '.' + String(d.getDate()).padStart(2, '0');
        var pg = $('vnPage');
        pg.innerHTML = '<div class="book"><div class="pg left"><div class="kicker"><s></s>신록 · 새 이름</div><div class="title' + (se.line.length > 18 ? ' long' : '') + '">「' + esc(se.line) + '」</div>' +
          '<div class="wet"></div><div class="dot1"></div><div class="dot2"></div>' + BRUSH + '</div>' +
          '<div class="pg right"><div class="meta"><b>' + esc(ep.chapterTitle) + '</b> · <span>' + ymd + '</span></div>' +
          '<div class="sealrec">' + esc(E.rec ? E.rec.phrase : '') + '</div><div class="sealrow"><div class="sealcap">기록 · ' + esc(api.nick()) + '</div><div class="stamp" id="vnStamp" aria-label="神錄 양각 인주 낙관"><span class="stamp-ring"></span><span class="stamp-txt">神錄</span></div></div></div></div>' +
          '<i class="stack"></i><i class="stack2"></i>' + (se.storyNote ? '<p class="pgNote">' + esc(se.storyNote) + '</p>' : '');
        pg.hidden = false; pg.classList.remove('rise'); void pg.offsetWidth; pg.classList.add('rise');
        $('vnPill').textContent = api.sealPill();
        sfx('brush');
        say([{ who: 'me', name: api.nick() + '의 기록', t: g.name + jx(g.name, '의', '의') + ' 허락을 받아 신록에 새 이름을 올렸다.' }], function () {}, { keepPortrait: true, auto: true });
        // 타자기가 끝나 '신록에 적기 완료'가 뜨는 그 순간 낙관이 '꽝'
        E.qDone = function () { stampNow(); };
      }
      function stampNow() {
        var st = $('vnStamp'), pg = $('vnPage');
        if (st) {
          if (still()) st.classList.add('set');
          else { st.classList.add('slam'); pg.classList.add('jolt'); setTimeout(function () { pg.classList.remove('jolt'); }, 140); }
        }
        sfx('seal');
        if (E.ctl) { E.ctl.happy(4200); }
        $('vnPortrait').classList.remove('hop'); void $('vnPortrait').offsetWidth; $('vnPortrait').classList.add('hop');
        try { navigator.vibrate && navigator.vibrate(60); } catch (e) {}
        // 6차 보강: 헛짚은 횟수로 먹점 평가 — 기록 쪽지 화면은 그대로 두고, '완료'를 누른 뒤 알림으로 보여 줌
        var mN = E.miss || 0, br = mN === 0 ? 3 : mN <= 3 ? 2 : 1, es2 = epSt(E.ep.id);
        if (!es2.best || br > es2.best) es2.best = br; api.save();
        var list = [{ tag: '예 올리기', t: '신록에 적기 완료', cls: 'done', f: function () { next(); setTimeout(function () { api.toast('추리 평가 ' + '●●●'.slice(0, br) + '○○○'.slice(br) + (mN ? ' · 헛짚음 ' + mN + '번 · 다시 하면 더 높일 수 있어요' : ' · 한 번에 꿰뚫었어요!'), 3200); }, 500); } }];
        choices(list);
      }
    }
    var BRUSH = '<svg class="brush" viewBox="0 0 120 26" aria-hidden="true"><defs><linearGradient id="bam6" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#e6c992"/><stop offset=".45" stop-color="#c9a469"/><stop offset="1" stop-color="#9c7a47"/></linearGradient><linearGradient id="tip6" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#17110c"/><stop offset=".62" stop-color="#2b2118"/><stop offset="1" stop-color="#4a3a2a"/></linearGradient></defs><rect x="30" y="9" width="88" height="8.6" rx="4.3" fill="url(#bam6)"/><rect x="52" y="8" width="2.4" height="10.6" rx="1.2" fill="#8a6a3e" opacity=".7"/><rect x="22" y="7.6" width="10" height="11.4" rx="2.2" fill="#5a3f26"/><rect x="30" y="7.6" width="3" height="11.4" rx="1.2" fill="#d6b578" opacity=".85"/><path d="M22 7.6 C13 6.4 4 8.4 0 13 C4 17.8 13 19.8 22 18.6 Z" fill="url(#tip6)"/><path d="M3 13 C9 11.6 15 11.6 22 12.4" stroke="#6b5a46" stroke-width="1" fill="none" opacity=".55"/></svg>';

    /* ---------- 크로스오버 ---------- */
    function rCross() {
      var ep = E.ep, x = ep.crossover || {}, es = epSt(ep.id);
      var nx = x.next || {};
      var nextEp = nx.spaceId ? H.episodeFor(nx.spaceId, S()) : null;
      if (nextEp && epSt(nextEp.id).solved) nextEp = null;
      var nextOpen = nextEp && api.spaceOpen(nextEp.spaceId);
      sfx('cross');
      showPanel('<div class="sc-cut"><small>그 무렵, 다른 곳에서는… · ' + esc((x.cut && x.cut.place) || '') + '</small>' + ((x.cut && x.cut.lines) || []).map(function (l) { return '<p>' + esc(l) + '</p>'; }).join('') + '</div>' +
        ((ep.unlockRel || []).length ? '<div class="sc-rel"><b>관계도에 새 연결이 생겼어요</b>' + ep.unlockRel.map(function (r) { return '<p>' + esc(api.nameOf(r.from)) + ' ─ ' + esc(api.nameOf(r.to)) + '<small>' + esc(r.memo) + '</small></p>'; }).join('') + '</div>' : '') +
        (hasSkill('sibil') && ep.seal && ep.seal.storyNote ? '<div class="sc-tip">✦ 백조 십일도령의 가호 · 이야기 갈피: ' + esc(ep.seal.storyNote) + '</div>' : '') +
        (E.joined ? '<div class="sc-tip">🎗 ' + esc(api.nameOf(ep.seal.god)) + jx(api.nameOf(ep.seal.god), '이', '가') + ' 길동무가 되었어요 · 곁말 · 연락 · 대화가 열려요</div>' : '') +
        '<p class="sc-fine">' + esc(SC.ui.sourceLine) + '</p>');
      es.stage = 'done'; api.save();
      setPortrait(gs());
      var lines = [];
      if (E.joined && SC.joinBuddy && SC.joinBuddy[ep.seal.god]) lines.push({ who: ep.seal.god, t: SC.joinBuddy[ep.seal.god] });
      if (nx.hint) lines.push({ who: 'guardian', s: nx.hint, j: nx.hintJ || toJ(nx.hint) });
      say(lines, function () {
        // 6차: 1장(관계도 새 연결 확인) → '계속 ›' → 2장(다음 할 일 선택) — 선택지가 목록을 덮지 않게
        choices([{ t: '계속 ›', cls: 'done', f: function () { showPanel(''); crossNext(); } }]);
      });
      function crossNext() {
        var list = [];
        if (nextEp && nextOpen) { var sp = SC.spaces[nextEp.spaceId]; list.push({ tag: '살피기', t: '📍 ' + sp.name + jx(sp.name, '으로', '로') + ' 가기', f: function () { var id = nextEp.spaceId; close(); api.goSpace(id); } }); }
        list.push({ tag: '귀 기울이기', t: api.nameOf(ep.godId) + jx(api.nameOf(ep.godId), '과', '와') + ' 이야기', f: function () { var g = ep.godId; close(); api.openTalk(g); } });
        list.push({ t: '책 띠로 돌아가기', f: close });
        choices(list);
      }
    }
    /* 수호신 한 줄이 한 벌뿐일 때 자청 말투 어미로 바꿔 줌 (데이터에 j가 없을 때만) */
    function toJ(t) {
      return String(t).replace(/꾸나\./g, '자!').replace(/단다\./g, '야.').replace(/란다\./g, '야.').replace(/렴\./g, '.').replace(/구나\./g, '네.').replace(/보마\./g, '볼게.');
    }

    /* ---------- 단서 수첩 #vnNotebook ---------- */
    function openNotebook() {
      var nb = $('vnNotebook'); if (!nb) return;
      var s = S();
      var started = Object.keys(SC.episodes).filter(function (k) { var st = (s.ep || {})[k]; return st && st.stage !== 'none'; });
      if (E && started.indexOf(E.ep.id) < 0) started.unshift(E.ep.id);
      nb.innerHTML = '<div class="nbIn"><div class="nbH"><h2>단서 수첩</h2><button type="button" class="x" id="nbX" aria-label="닫기">✕</button></div>' +
        started.map(function (k) {
          var ep = SC.episodes[k], es = epSt(k);
          return '<section><h3>' + esc(ep.chapterTitle) + ' · 「' + esc(ep.title) + '」</h3>' + Object.keys(ep.clues).map(function (id) {
            var c = ep.clues[id]; return es.clues[id] ? clueCard(c) : '<div class="sc-clue lk">? ? ?' + (c.key ? ' <span class="sc-key">핵심</span>' : '') + '</div>';
          }).join('') + '</section>';
        }).join('') + '</div>';
      nb.hidden = false;
      bindZoom(nb);
      $('nbX').onclick = function (e) { e.stopPropagation(); nb.hidden = true; };
      nb.onclick = function (e) { e.stopPropagation(); };
    }
    function clueCount() { if (!E) return 0; return Object.keys(epSt(E.ep.id).clues).length; }

    /* ---------- 힌트 2단계 ---------- */
    function openHint() {
      if (!E) return;
      var ep = E.ep, st = cur(), b = beat(ep, st), t = '';
      E.hintLv = Math.min(2, (E.hintLv || 0) + 1); E.hints = (E.hints || 0) + 1; sfx('tap');
      var lv = E.hintLv;
      if (st === 'arrive' || st === 'note') t = gl({ s: '문 밖에서 조용히. 신목 · 제물 · 돌담은 만지지 않는단다. 쪽지를 먼저 읽어 보렴.', j: '문 밖에서 조용히! 신목이랑 제물, 돌담은 안 만져. 쪽지부터 읽어 보자.' });
      else if (b && b.kind === 'game') { var gd = ep.games[b.game]; t = gl(gd && gd.hint); if (lv >= 2 && MG && MG.helpOn) MG.helpOn(); }
      else if (b) t = gl({ s: '천천히 둘러보렴. 수상한 데를 눌러 보면 흔적이 있단다. 막히면 위의 귀띔을 누르렴.', j: '천천히 둘러봐! 수상한 데 눌러 보면 흔적이 있어. 막히면 위에 귀띔 눌러!' });
      else if (st === 'board') t = gl({ s: '단서를 나란히 놓고, 서로 어긋나는 곳을 찾아보렴.', j: '단서를 나란히 놓고, 서로 어긋나는 곳을 찾아보자!' });
      else if (st === 'probe') { var ps = ep.probe.steps[E.ps || 0]; t = gl(ps.hint); if (lv >= 2 && E.probeDraw) E.probeDraw(); }
      else if (st === 'deduce') { t = gl(ep.deduction[E.dq || 0].hint); if (lv >= 2) rDeduce(); }
      else if (st === 'tell') { t = gl({ s: '신록은 신을 가두는 책이 아니란다.', j: '신록은 신을 가두는 책이 아니야.' }); if (lv >= 2) rTell(); }
      else if (st === 'offer') { var o = ep.offer.steps[(E.of && E.of.k) || 0]; t = o ? o.hint : ''; if (lv >= 2 && E.offerDraw) E.offerDraw(); }
      else t = gl({ s: '말을 끝까지 들어 보렴. 대화창을 누르면 다음 말이란다.', j: '말을 끝까지 들어 봐. 대화창을 누르면 다음 말이야.' });
      var hb = $('vnHintBox');
      hb.innerHTML = '<b>힌트 ' + lv + '단계</b><p>' + esc(t || '') + '</p>' + (lv >= 2 ? '<small>정답 쪽이 반짝여요 · 벌점은 없어요</small>' : '<small>한 번 더 누르면 정답 쪽을 보여 줘요</small>');
      hb.hidden = false; clearTimeout(openHint.t); openHint.t = setTimeout(function () { hb.hidden = true; }, 5200);
      hb.onclick = function (e) { e.stopPropagation(); hb.hidden = true; };
    }

    /* ---------- 곁말 (화면 터치) ---------- */
    function whisper(force) {
      if (!E && !force) return;
      if (MG && !MG.ready) return; // 미니게임 중에는 뜨지 않음
      var now = Date.now();
      if (whisper.last && now - whisper.last < 350) return; whisper.last = now;
      var pick = api.whisperPick(); if (!pick) return;
      var w = $('vnWhisper'); if (!w) return;
      w.innerHTML = '<span class="wf" style="background-image:url(\'' + esc(api.frame(pick.god)) + '\')"></span><span class="wb"><b>' + esc(api.nameOf(pick.god)) + '</b>' + esc(pick.t) + '</span>';
      w.classList.remove('on'); void w.offsetWidth; w.classList.add('on');
      clearTimeout(WT); WT = setTimeout(function () { w.classList.remove('on'); }, 4500);
    }

    /* ---------- 미니게임 (5차 엔진) ---------- */
    function stopGame() { if (!MG) return; MG.timers.forEach(function (t) { clearInterval(t); clearTimeout(t); }); MG = null; }
    function gameTime(gd, help) {
      var base = gd.type === 'balance' ? 25 : (gd.type === 'rhythm' || gd.type === 'match' || gd.type === 'trace') ? Math.max(28, gd.time || 30) : Math.min(30, Math.max(20, gd.time || 20));
      var L = lvl(); base += L <= 1 ? 5 : L >= 5 ? -3 : 0;   // 6차 보강: 진행할수록 조금씩 빠듯하게
      return Math.max(15, base + (help ? 5 : 0));
    }
    function readyGame(b, gd, why) {
      stopGame();
      var box = $('scMg'); if (!box) return;
      var tries = E.tries[b.id] || 0, help = tries >= 2;
      box.innerHTML = '<div class="sc-ready">' + (why ? '<p class="sc-why">' + esc(why) + '</p>' : '') +
        '<b>' + esc(gd.prompt || gd.goal || '') + '</b>' +
        '<p class="sc-rt">' + api.icon('clock') + ' ' + gameTime(gd, help) + '초 · 마지막 5초는 빨갛게 알려 줘요</p>' +
        (tries ? '<div class="note p">' + api.icon('bulb') + ' ' + esc(gl(gd.hint)) + '</div>' : '') +
        (help ? '<div class="note"><b style="color:var(--teal)">' + esc(guardName()) + '</b> ' + esc(gl({ s: '이번엔 내가 반짝이는 쪽을 알려 주마.', j: '이번엔 내가 반짝이는 쪽을 알려 줄게!' })) + '</div>' : '') +
        '<button type="button" class="btn o sc-go" id="scGo">' + (tries ? '다시 해 보기' : '준비됐나요? 시작하기') + '</button></div>';
      MG = { timers: [], done: false, ready: true };
      MG.win = function () { startGame(b, gd); if (MG && MG.win) MG.win(); };
      $('scGo').onclick = function (e) { e.stopPropagation(); sfx('start'); startGame(b, gd); };
    }
    function startGame(b, gd) {
      stopGame();
      var box = $('scMg'); if (!box) return;
      var tries = E.tries[b.id] || 0, help = tries >= 2;
      MG = { timers: [], done: false, help: help };
      var es = epSt(E.ep.id);
      var slow = hasSkill('yeongdeung') ? 0.85 : 1;
      function win() {
        if (!MG || MG.done) return; MG.done = true; stopGame(); sfx('win');
        try { navigator.vibrate && navigator.vibrate([30, 40, 30]); } catch (e) {}
        award(b.clue); E.gameDone = b.id; api.save(); api.toast(help ? '수호신과 함께 해냈어!' : '해냈어!');
        setTimeout(render, 450);
      }
      function again(why) {
        if (!MG || MG.done) return; MG.done = true; stopGame(); sfx('no'); addMiss();
        E.tries[b.id] = tries + 1;
        readyGame(b, gd, why || '조금 아까웠어.');
      }
      MG.win = win;
      // 7차 최종: 설문대할망의 가호 · 큰 산의 버팀 — 작은 놀이 시간 4초 보태기
      var sdT = hasSkill('seolmundae') ? 4 : 0;
      var time = gameTime(gd, help) + sdT, left = time;
      var head = function () {
        var revive = hasSkill('samseung') && (S().g === 'samseung' || S().buddy === 'samseung') && !skillUsed('rv');
        return '<div class="sc-mgh"><b>' + esc(gd.prompt || gd.goal || '') + '</b><span id="scT" class="sc-time">' + api.icon('clock') + ' <em>' + time + '</em>초</span></div>' +
          (help ? '<p class="sc-help">✨ ' + esc(guardName() + jx(guardName(), '이', '가')) + ' 반짝이는 쪽을 알려 줘요</p>' : '') +
          (revive ? '<button type="button" class="skillB sm" id="skRv">✦ 삼승할망의 가호 · 생불꽃 되살리기 (+5초)</button>' : '') +
          (slow < 1 ? '<p class="sc-help sk">✦ 영등할망의 가호 · 바람이 시간을 늦춰 줘요</p>' : '') +
          (hasSkill('geunegit') ? '<p class="sc-help sk">✦ 궤네깃또의 가호 · 사냥꾼의 눈이 맞는 쪽을 잠깐 비춰 줘요</p>' : '') +
          (sdT ? '<p class="sc-help sk">✦ 설문대할망의 가호 · 큰 산의 버팀 — 시간이 ' + sdT + '초 넉넉해요</p>' : '');
      };
      function bindRevive() { var r = $('skRv'); if (r) r.onclick = function (e) { e.stopPropagation(); useSkill('rv'); left += 5; sfx('chime'); r.remove(); var tEl = $('scT'); if (tEl) { tEl.classList.remove('warn'); tEl.querySelector('em').textContent = left; } }; }
      function countdown(onEnd) {
        var tEl = $('scT');
        var t = setInterval(function () {
          if (!MG) return clearInterval(t); left--;
          if (tEl) { tEl.querySelector('em').textContent = Math.max(0, left); tEl.classList.toggle('warn', left <= 5); if (left <= 5 && left > 0) sfx('tick'); }
          if (left <= 0) { clearInterval(t); onEnd(); }
        }, (slow < 1 && gd.type !== 'balance') ? Math.round(1000 / slow) : 1000);   // 6차: 영등할망의 가호 · 바람 늦추기 (모든 시간 놀이)
        MG.timers.push(t);
      }
      function hunterHint(sel) { if (!hasSkill('geunegit')) return; var el = box.querySelector(sel); if (!el) return; el.classList.add('glow'); MG.timers.push(setTimeout(function () { if (el && !help) el.classList.remove('glow'); }, 1500)); }

      if (gd.type === 'pick') {
        var items = gd.good.map(function (o) { return { o: o, good: true }; }).concat(gd.bad.map(function (o) { return { o: o, good: false }; }));
        items.sort(function () { return Math.random() - .5; });
        var need = gd.good.length, got = 0, miss = 0;
        box.innerHTML = head() + '<div class="sc-pick">' + items.map(function (x, k) { return '<button type="button" class="sc-item' + (help && x.good ? ' glow' : '') + '" data-k="' + k + '"' + (help && !x.good ? ' disabled' : '') + ' data-good="' + (x.good ? 1 : 0) + '"><span>' + emx(x.o.em) + '</span>' + esc(x.o.t) + '</button>'; }).join('') + '</div><p class="sc-cnt" id="scCnt">0 / ' + need + '</p>';
        MG.helpOn = function () { box.querySelectorAll('[data-good="1"]').forEach(function (b2) { b2.classList.add('glow'); }); };
        box.querySelectorAll('[data-k]').forEach(function (bt) {
          bt.onclick = function (e) {
            e.stopPropagation();
            if (!MG || MG.done) return;
            var x = items[+bt.dataset.k]; bt.disabled = true;
            if (x.good) { bt.classList.add('ok', 'pop'); sfx('ok'); got++; $('scCnt').textContent = got + ' / ' + need; if (got >= need) win(); }
            else { bt.classList.add('no', 'shake'); sfx('no'); miss++; api.toast(x.o.why || '그건 아니야', 1600); if (miss >= 3) again('고르지 않을 것을 세 번 골랐어.'); }
          };
        });
        hunterHint('[data-good="1"]');
        bindRevive(); countdown(function () { again('시간이 다 됐어.'); });
      }

      if (gd.type === 'balance') {
        var hold = gd.time || 8, band = help ? .5 : .32, pos = 0, vel = 0, inside = 0, last = performance.now(), push = 0;
        box.innerHTML = head() + '<div class="sc-bal"><div class="sc-band" style="left:' + (50 - band * 50) + '%;width:' + band * 100 + '%"></div><div class="sc-jar" id="scJar">' + emx(gd.em || '🏺') + '</div></div>' +
          '<div class="sc-in"><div class="sc-inbar"><i id="scIn"></i></div><span id="scInT">0 / ' + hold + '초</span></div>' +
          '<div class="sc-ctl"><button type="button" data-p="-1">' + api.icon('left') + ' 왼쪽으로</button><button type="button" data-p="1">오른쪽으로 ' + api.icon('right') + '</button></div>';
        MG.helpOn = function () { band = .5; var bd = box.querySelector('.sc-band'); if (bd) { bd.style.left = '25%'; bd.style.width = '50%'; } };
        box.querySelectorAll('[data-p]').forEach(function (bt) {
          var d = +bt.dataset.p;
          bt.onpointerdown = function (e) { e.preventDefault(); e.stopPropagation(); push = d; };
          bt.onpointerup = bt.onpointerleave = function () { push = 0; };
          bt.onclick = function (e) { e.stopPropagation(); vel += d * .3; pos = Math.max(-1, Math.min(1, pos + d * .06)); };
        });
        var wasIn = false;
        var tick = function () {
          if (!MG || MG.done) return;
          var now = performance.now(), dt = Math.min(.25, (now - last) / 1000); last = now;
          vel += (Math.random() - .5) * (help ? .4 : 1.3) * slow * dt * 5 + push * 2.2 * dt;
          vel *= Math.pow(.25, dt); pos = Math.max(-1, Math.min(1, pos + vel * dt));
          if (Math.abs(pos) >= 1) vel *= -.4;
          var j = $('scJar'); if (!j) return;
          j.style.left = (50 + pos * 46) + '%'; j.style.transform = 'translateX(-50%) rotate(' + (vel * 18).toFixed(1) + 'deg)';
          var isIn = Math.abs(pos) <= band;
          if (isIn) { inside += dt; j.classList.add('in'); } else j.classList.remove('in');
          if (isIn && !wasIn) sfx('ok'); wasIn = isIn;
          $('scIn').style.width = Math.min(100, inside / hold * 100) + '%';
          $('scInT').textContent = Math.min(hold, inside).toFixed(1) + ' / ' + hold + '초';
          if (inside >= hold) { win(); return; }
        };
        MG.timers.push(setInterval(tick, 50));
        bindRevive(); countdown(function () { again('자꾸 출렁였어.'); });
      }

      if (gd.type === 'sequence') {
        var rm = (gd.remove || []).slice(), ord = gd.order, k2 = 0, removed = 0;
        var uniq = []; ord.forEach(function (o) { if (!uniq.some(function (u) { return u.t === o.t; })) uniq.push(o); });
        var btns = shuffle(uniq.slice());
        box.innerHTML = head() + '<div class="sc-flower" id="scFl"><span class="fl">' + emx(gd.em || '🌺') + '</span>' + rm.map(function (r, i) { return '<button type="button" class="sc-pest" data-r="' + i + '" style="left:' + (18 + i * 28) + '%;top:' + (20 + (i % 2) * 34) + '%" aria-label="' + esc(r.t) + ' 걷어 내기">' + emx(r.em) + '</button>'; }).join('') + '</div>' +
          '<p class="sc-cnt" id="scSq">' + (rm.length ? '먼저 ' + rm.map(function (r) { return r.t; }).join(' · ') + jx(rm[rm.length - 1].t, '을', '를') + ' 걷어 내요' : '차례대로 눌러요') + '</p>' +
          '<div class="sc-ctl sc-ord" id="scOrd">' + btns.map(function (o) { return '<button type="button" data-s="' + esc(o.t) + '"' + (rm.length ? ' disabled' : '') + '>' + emx(o.em || '') + ' ' + esc(o.t) + '</button>'; }).join('') + '</div><p class="sc-seq" id="scSeqP"></p><p class="sc-slots" id="scSlots" aria-label="' + ord.length + '번 차례대로">' + ord.map(function () { return '<i></i>'; }).join('') + '</p>';
        var fl = $('scFl');
        var nextHint = function () { if (!MG || !MG.help) return; box.querySelectorAll('[data-s]').forEach(function (bt) { bt.classList.toggle('glow', bt.dataset.s === ord[k2].t); }); };
        MG.helpOn = function () { MG.help = true; nextHint(); };
        box.querySelectorAll('[data-r]').forEach(function (bt) {
          bt.onclick = function (e) {
            e.stopPropagation(); sfx('ok'); bt.remove(); removed++;
            if (removed >= rm.length) { $('scSq').textContent = '이제 물과 햇살을 차례대로 · 칸 ' + ord.length + '개를 채워요'; box.querySelectorAll('[data-s]').forEach(function (s) { s.disabled = false; }); nextHint(); }
          };
        });
        box.querySelectorAll('[data-s]').forEach(function (bt) {
          bt.onclick = function (e) {
            e.stopPropagation();
            if (!MG || MG.done) return;
            if (bt.dataset.s === ord[k2].t) {
              sfx('ok'); bt.classList.remove('pop'); void bt.offsetWidth; bt.classList.add('pop');
              k2++; fl.style.setProperty('--grow', k2 / ord.length);
              $('scSeqP').innerHTML = ord.slice(0, k2).map(function (o) { return o.em ? emx(o.em) : esc(o.t); }).join(' ');
              box.querySelectorAll('#scSlots i').forEach(function (s, q) { s.classList.toggle('on', q < k2); });
              if (k2 >= ord.length) win(); else nextHint();
            } else { sfx('no'); fl.classList.remove('shake'); void fl.offsetWidth; fl.classList.add('shake'); k2 = 0; fl.style.setProperty('--grow', 0); $('scSeqP').textContent = ''; box.querySelectorAll('#scSlots i').forEach(function (s) { s.classList.remove('on'); }); api.toast(gl(gd.hint) || '차례가 달라요', 1800); nextHint(); }
          };
        });
        if (rm.length === 0) nextHint();
        bindRevive(); countdown(function () { again('아직 차례가 엇갈렸어.'); });
      }

      if (gd.type === 'rhythm') {
        var pads = gd.pads || [{ t: '북', ic: 'drum' }, { t: '징', ic: 'gong' }], rounds = gd.rounds || [[0, 1, 0], [0, 0, 1, 0], [1, 0, 0, 1, 0]], ri = 0, pi = 0, playing = true, rmiss = 0;
        box.innerHTML = head() + '<p class="sc-cnt" id="scRh">먼저 잘 보고 들어요</p><div class="sc-rdots">' + rounds.map(function (_, i) { return '<i data-rd="' + i + '"></i>'; }).join('') + '</div>' +
          '<div class="sc-pads">' + pads.map(function (p, i) { return '<button type="button" class="sc-pad" data-pad="' + i + '" disabled>' + ink(p.ic) + '<span>' + esc(p.t) + '</span></button>'; }).join('') + '</div>';
        var padEls = box.querySelectorAll('[data-pad]');
        var flash = function (i) { var el2 = padEls[i]; if (!el2) return; el2.classList.remove('hit'); void el2.offsetWidth; el2.classList.add('hit'); sfx(i % 2 ? 'seal' : 'drum'); };
        var showR = function () {
          if (!MG || MG.done) return;
          playing = true; pi = 0; padEls.forEach(function (b2) { b2.disabled = true; b2.classList.remove('glow'); });
          var seq = rounds[ri], k = 0, gap = MG.help ? 820 : 640;
          $('scRh').textContent = (ri + 1) + '번째 장단 · 잘 보고 들어요';
          var tm = setInterval(function () {
            if (!MG || MG.done) { clearInterval(tm); return; }
            if (k >= seq.length) { clearInterval(tm); playing = false; padEls.forEach(function (b2) { b2.disabled = false; }); $('scRh').textContent = '이제 똑같이 쳐 봐요 · ' + seq.length + '번'; if (MG.help) padEls[seq[0]].classList.add('glow'); return; }
            flash(seq[k]); k++;
          }, gap);
          MG.timers.push(tm);
        };
        padEls.forEach(function (bt) {
          bt.onclick = function (e) {
            e.stopPropagation(); if (!MG || MG.done || playing) return;
            var i = +bt.dataset.pad, seq = rounds[ri]; flash(i); padEls.forEach(function (b2) { b2.classList.remove('glow'); });
            if (i === seq[pi]) {
              pi++; if (MG.help && pi < seq.length) padEls[seq[pi]].classList.add('glow');
              if (pi >= seq.length) {
                var d = box.querySelector('[data-rd="' + ri + '"]'); if (d) d.classList.add('on');
                ri++; sfx('ok');
                if (ri >= rounds.length) { win(); return; }
                playing = true; $('scRh').textContent = '좋아요! 다음 장단이 와요'; MG.timers.push(setTimeout(showR, 800));
              }
            } else {
              sfx('no'); bt.classList.remove('shake'); void bt.offsetWidth; bt.classList.add('shake'); rmiss++;
              api.toast(gl(gd.hint) || '장단이 엇갈렸어. 다시 들어 보자', 1600);
              if (rmiss >= 3) { again('장단이 세 번 엇갈렸어.'); return; }
              playing = true; MG.timers.push(setTimeout(showR, 1000));
            }
          };
        });
        MG.helpOn = function () { MG.help = true; };
        MG.timers.push(setTimeout(showR, 600));
        bindRevive(); countdown(function () { again('장단이 끝나 버렸어.'); });
      }

      if (gd.type === 'match') {
        var mp = gd.pairs || [], cards = shuffle(mp.concat(mp).map(function (p) { return { p: p, k: mp.indexOf(p) }; })), open1 = null, mlock = true, got2 = 0, mm = 0;
        box.innerHTML = head() + '<p class="sc-cnt" id="scMt">자리를 잘 봐 두세요</p><div class="sc-cards">' + cards.map(function (c, i) {
          return '<button type="button" class="sc-card up" data-c="' + i + '" aria-label="카드 ' + (i + 1) + '"><span class="bk">神</span><span class="fc">' + ink(c.p.ic) + '<em>' + esc(c.p.t) + '</em></span></button>';
        }).join('') + '</div>';
        var cEls = box.querySelectorAll('[data-c]');
        MG.timers.push(setTimeout(function () { cEls.forEach(function (b2) { b2.classList.remove('up'); }); mlock = false; $('scMt').textContent = '두 장씩 뒤집어 같은 짝을 찾아요 · 0 / ' + mp.length; }, MG.help ? 4000 : 2200));
        cEls.forEach(function (bt) {
          bt.onclick = function (e) {
            e.stopPropagation(); if (!MG || MG.done || mlock || bt.classList.contains('up')) return;
            bt.classList.add('up'); sfx('tap');
            var i = +bt.dataset.c; if (open1 === null) { open1 = i; return; }
            var a = cards[open1], b3 = cards[i], ea = cEls[open1]; open1 = null;
            if (a.k === b3.k) { ea.classList.add('ok'); bt.classList.add('ok'); sfx('ok'); got2++; $('scMt').textContent = '같은 짝을 찾았어요 · ' + got2 + ' / ' + mp.length; if (got2 >= mp.length) win(); }
            else { mlock = true; mm++; sfx('no'); MG.timers.push(setTimeout(function () { ea.classList.remove('up'); bt.classList.remove('up'); mlock = false; }, 750)); if (mm === 4) api.toast(gl(gd.hint) || '자리를 잘 기억해 봐', 1800); }
          };
        });
        MG.helpOn = function () { MG.help = true; };
        bindRevive(); countdown(function () { again('짝을 다 찾기 전에 시간이 다 됐어.'); });
      }

      if (gd.type === 'trace') {
        box.innerHTML = head() + '<p class="sc-cnt" id="scTr">붓끝 자리에 손가락을 대고 먹선을 따라 끝까지 그어요</p>' +
          '<div class="sc-trace"><svg viewBox="0 0 100 100" id="scTrS"><path class="g" d="' + esc(gd.path) + '"/><path class="d" id="scTrD" d="' + esc(gd.path) + '"/><circle class="en" id="scTrB" r="4"/><circle class="st" id="scTrA" r="4.6"/><circle class="tip off" id="scTrT" r="3"/></svg></div>' +
          '<div class="sc-in"><div class="sc-inbar"><i id="scTrP"></i></div></div>';
        var sv = $('scTrS'), gp = sv.querySelector('.g'), dp = $('scTrD'), TL = gp.getTotalLength(), TN = 60, pts = [];
        for (var q2 = 0; q2 <= TN; q2++) { var pt = gp.getPointAtLength(TL * q2 / TN); pts.push([pt.x, pt.y]); }
        var setA = function () { var a2 = $('scTrA'); a2.setAttribute('cx', pts[prog][0]); a2.setAttribute('cy', pts[prog][1]); };
        $('scTrB').setAttribute('cx', pts[TN][0]); $('scTrB').setAttribute('cy', pts[TN][1]);
        dp.style.strokeDasharray = TL; dp.style.strokeDashoffset = TL;
        var prog = 0, down = false, offN = 0, tol = function () { return MG && MG.help ? 11 : 8; };
        setA(); sv.style.touchAction = 'none';
        var loc = function (ev) { var rr = sv.getBoundingClientRect(); return [(ev.clientX - rr.left) / rr.width * 100, (ev.clientY - rr.top) / rr.height * 100]; };
        var d2 = function (a, b4) { var dx = a[0] - b4[0], dy = a[1] - b4[1]; return dx * dx + dy * dy; };
        sv.addEventListener('click', function (e) { e.stopPropagation(); });
        sv.addEventListener('pointerdown', function (ev) {
          if (!MG || MG.done) return; ev.stopPropagation();
          var p = loc(ev);
          if (d2(p, pts[prog]) <= Math.pow(tol() * 1.7, 2)) { down = true; $('scTrT').classList.remove('off'); try { sv.setPointerCapture(ev.pointerId); } catch (e2) {} $('scTr').textContent = '좋아요, 떼지 말고 끝까지'; }
          else { $('scTr').textContent = '반짝이는 붓끝 자리에서 시작해요'; var a3 = $('scTrA'); a3.classList.remove('pulse'); void a3.offsetWidth; a3.classList.add('pulse'); }
        });
        sv.addEventListener('pointermove', function (ev) {
          if (!down || !MG || MG.done) return; ev.preventDefault();
          var p = loc(ev), tip = $('scTrT'); tip.setAttribute('cx', p[0]); tip.setAttribute('cy', p[1]);
          var best = -1; for (var k = prog; k <= Math.min(TN, prog + 6); k++) { if (d2(p, pts[k]) <= tol() * tol()) best = k; }
          if (best > prog) {
            prog = best; dp.style.strokeDashoffset = TL * (1 - prog / TN); $('scTrP').style.width = (prog / TN * 100) + '%'; setA();
            if (prog % 10 === 0) sfx('brush');
            if (prog >= TN) win();
          } else {
            var near = false; for (var k3 = Math.max(0, prog - 3); k3 <= Math.min(TN, prog + 6); k3++) { if (d2(p, pts[k3]) <= Math.pow(tol() * 1.9, 2)) near = true; }
            if (!near) { down = false; tip.classList.add('off'); sfx('no'); offN++; $('scTr').textContent = '선을 벗어났어요 · 멈춘 자리에서 다시 이어 그어요'; if (offN === 3) api.toast(gl(gd.hint) || '천천히, 선 위에서 그어 봐', 1800); }
          }
        });
        var up = function () { down = false; };
        sv.addEventListener('pointerup', up); sv.addEventListener('pointercancel', up);
        MG.helpOn = function () { MG.help = true; };
        bindRevive(); countdown(function () { again('먹선을 다 잇기 전에 시간이 다 됐어.'); });
      }

      if (gd.type === 'taboo') {
        box.innerHTML = head() + '<div id="scTb"></div>';
        tabooRun($('scTb'), gd, help, win, function () { addMiss(); }, function () { again('금기 제물을 세 번 올리려 했어.'); });
        MG.helpOn = function () {};
        bindRevive(); countdown(function () { again('시간이 다 됐어.'); });
      }

      if (gd.type === 'scrub') {
        box.innerHTML = head() + '<p class="sc-cnt" id="scSc">' + esc(gd.how || '손가락으로 문질러 이끼를 걷어 내요') + '</p>' +
          '<div class="sc-scrub"><div class="sc-rev">' + gd.reveal + '</div><canvas id="scCv"></canvas></div>' +
          '<div class="sc-in"><div class="sc-inbar"><i id="scScP"></i></div></div>';
        var cv = $('scCv'), wrap = cv.parentNode, W = wrap.clientWidth, Hh = Math.round(W * .62), dpr = window.devicePixelRatio || 1;
        cv.width = W * dpr; cv.height = Hh * dpr; cv.style.width = W + 'px'; cv.style.height = Hh + 'px'; wrap.style.height = Hh + 'px';
        var cx = cv.getContext('2d'); cx.scale(dpr, dpr);
        var base = gd.cover || '#55683d'; cx.fillStyle = base; cx.fillRect(0, 0, W, Hh);
        for (var q3 = 0; q3 < 140; q3++) { cx.fillStyle = gd.flecks ? gd.flecks[q3 % gd.flecks.length] : ['#6f8650', '#3f5230', '#82955c', '#4a5f36'][q3 % 4]; cx.globalAlpha = .55; cx.beginPath(); cx.arc(Math.random() * W, Math.random() * Hh, 3 + Math.random() * 14, 0, 7); cx.fill(); }
        cx.globalAlpha = 1; cx.globalCompositeOperation = 'destination-out'; cx.lineCap = cx.lineJoin = 'round';
        var lastP = null, scDone = false, pen = function () { return MG && MG.help ? 46 : 32; };
        var at = function (ev) { var rr = cv.getBoundingClientRect(); return [ev.clientX - rr.left, ev.clientY - rr.top]; };
        var rub = function (p) { cx.lineWidth = pen(); cx.beginPath(); cx.moveTo((lastP || p)[0], (lastP || p)[1]); cx.lineTo(p[0] + .1, p[1] + .1); cx.stroke(); lastP = p; };
        var meas = function () {
          if (scDone || !MG || MG.done) return;
          var d = cx.getImageData(0, 0, cv.width, cv.height).data, tot = 0, clr = 0, st = 4 * 9;
          for (var i3 = 3; i3 < d.length; i3 += st) { tot++; if (d[i3] < 40) clr++; }
          var pc = clr / tot, need = MG.help ? .55 : .68; $('scScP').style.width = Math.min(100, pc / need * 100) + '%';
          if (pc >= need) { scDone = true; cv.classList.add('gone'); wrap.classList.add('shown'); sfx('clue'); $('scSc').textContent = gd.done || '숨은 것이 드러났어요!'; MG.timers.push(setTimeout(win, 1300)); }
        };
        cv.style.touchAction = 'none';
        cv.addEventListener('click', function (e) { e.stopPropagation(); });
        cv.addEventListener('pointerdown', function (ev) { if (!MG || MG.done) return; ev.stopPropagation(); lastP = null; rub(at(ev)); try { cv.setPointerCapture(ev.pointerId); } catch (e3) {} cv.dataset.dn = 1; });
        cv.addEventListener('pointermove', function (ev) { if (cv.dataset.dn !== '1' || !MG || MG.done) return; ev.preventDefault(); rub(at(ev)); });
        var upS = function () { cv.dataset.dn = 0; lastP = null; meas(); if (Math.random() < .5) sfx('brush'); };
        cv.addEventListener('pointerup', upS); cv.addEventListener('pointercancel', upS);
        MG.timers.push(setInterval(meas, 400));
        MG.helpOn = function () { MG.help = true; };
        bindRevive(); countdown(function () { again('이끼를 다 걷기 전에 시간이 다 됐어.'); });
      }

      if (gd.type === 'wave') {
        var paths = ['M0 20 L10 6 L14 34 L18 20 M30 20 L40 6 L44 34 L48 20 M60 20 L70 6 L74 34 L78 20', 'M0 20 C15 2 30 38 45 20 S75 2 90 20', 'M0 20 Q8 12 16 22 T32 18 T48 24 T64 16 T80 22', 'M0 20 Q22 4 45 20 T90 20'];
        box.innerHTML = head() + '<p class="sc-cnt">' + api.icon('sound') + ' 버튼으로 먼저 들어 보고 골라요</p><div class="sc-waves">' + gd.options.map(function (o, i) {
          return '<div class="sc-wrow"><button type="button" class="sc-hear" data-h="' + i + '" aria-label="' + esc(o.t) + ' 들어 보기">' + api.icon('sound') + '</button>' +
            '<button type="button" class="sc-wave' + (help && o.ok ? ' glow' : '') + '" data-w="' + i + '"><svg viewBox="0 0 90 40"><path d="' + paths[i % 4] + '"/></svg><span>' + (o.em ? emx(o.em) + ' ' : '') + esc(o.t) + '</span></button></div>';
        }).join('') + '</div>';
        MG.helpOn = function () { gd.options.forEach(function (o, i) { if (o.ok) { var w2 = box.querySelector('[data-w="' + i + '"]'); if (w2) w2.classList.add('glow'); } }); };
        var wm = 0;
        box.querySelectorAll('[data-h]').forEach(function (bt) { bt.onclick = function (e) { e.stopPropagation(); sfx(gd.options[+bt.dataset.h].snd || 'tick'); bt.classList.remove('pop'); void bt.offsetWidth; bt.classList.add('pop'); }; });
        box.querySelectorAll('[data-w]').forEach(function (bt) {
          bt.onclick = function (e) {
            e.stopPropagation();
            var o = gd.options[+bt.dataset.w];
            if (o.ok) { bt.classList.add('pop'); if (o.why) api.toast(o.why, 1800); win(); } else { sfx('no'); bt.disabled = true; bt.classList.add('no', 'shake'); wm++; api.toast(gl(gd.hint), 2200); if (wm >= 2) again('소리가 섞여 헷갈렸어.'); }
          };
        });
        hunterHint('.sc-wave');
        bindRevive(); countdown(function () { again('소리가 멀어졌어.'); });
      }

      if (gd.type === 'rotate') {
        var n = gd.pieces || 3, rot = [];
        var blk = gd.block !== false;
        for (var i = 0; i < n; i++) { var goal = blk && i === 0 ? 1 : 0; rot.push((goal + 1 + Math.floor(Math.random() * 3)) % 4); }
        box.innerHTML = head() + '<div class="sc-pipes"><span class="end sea">' + esc(gd.from || '바닷물') + '</span>' + rot.map(function (r, i) { return '<button type="button" class="sc-pipe' + (help ? ' glow' : '') + '" data-p="' + i + '" aria-label="물길 조각 ' + (i + 1) + ' 돌리기"><i style="transform:rotate(' + r * 90 + 'deg)">' + (blk && i === 0 ? api.icon('block') : api.icon('arrow')) + '</i><b class="wv" aria-hidden="true">' + (gd.leaf ? '🍃' : '') + '</b></button>'; }).join('') + '<span class="end fl">' + esc(gd.to || '꽃밭') + '</span></div>' +
          '<p class="sc-cnt">' + esc(gd.how || (blk ? '조각을 누를 때마다 돌아가요 · 첫 조각은 세로로 막고, 나머지 화살표는 오른쪽으로' : '조각을 누를 때마다 돌아가요 · 화살표가 모두 오른쪽을 보면 물이 흘러요')) + '</p>';
        var pipesEl = box.querySelector('.sc-pipes'); if (gd.leaf) pipesEl.classList.add('leaf');
        var good1 = function (r2, j) { return blk && j === 0 ? r2 % 2 === 1 : r2 === 0; };
        var wet = function () { var on = true; box.querySelectorAll('.sc-pipe').forEach(function (p, j) { on = on && good1(rot[j], j); p.classList.toggle('wet', on && !(blk && j === 0)); }); };
        MG.helpOn = function () { box.querySelectorAll('.sc-pipe').forEach(function (p) { p.classList.add('glow'); }); };
        box.querySelectorAll('[data-p]').forEach(function (bt) {
          bt.onclick = function (e) {
            e.stopPropagation();
            var i = +bt.dataset.p; rot[i] = (rot[i] + 1) % 4; sfx('tap');
            bt.querySelector('i').style.transform = 'rotate(' + rot[i] * 90 + 'deg)';
            var ok = rot.every(function (r, j) { return good1(r, j); });
            var good = good1(rot[i], i);
            bt.classList.toggle('ok', good); if (good) { bt.classList.remove('pop'); void bt.offsetWidth; bt.classList.add('pop'); }
            wet();
            if (ok && !MG.flowing) { MG.flowing = true; pipesEl.classList.add('flowing'); sfx('wave'); MG.timers.push(setTimeout(win, 1400)); }
          };
        });
        bindRevive(); countdown(function () { again('물길이 아직 엇갈려 있어.'); });
      }
      // 6차: 궤네깃또의 가호 · 사냥꾼의 눈 — 고르기·물결 말고 나머지 놀이에도
      if (gd.type === 'sequence') hunterHint((gd.remove || []).length ? '.sc-pest' : '#scOrd [data-s="' + String(gd.order[0].t).replace(/"/g, '') + '"]');
      else if (gd.type === 'rotate') hunterHint('.sc-pipe:not(.ok)');
      else if (gd.type === 'balance') hunterHint('.sc-band');
      else if (gd.type === 'trace') hunterHint('#scTrA');
      else if (gd.type === 'taboo') hunterHint('.tbBtns [data-tb]');
      else if (gd.type === 'match') hunterHint('.sc-card');
      else if (gd.type === 'rhythm') hunterHint('[data-pad]');
    }

    /* ---------- 튜토리얼 · 책 ---------- */
    function tutorialPick(votes, last) { return H.pickGuardian({ votes: votes, last: last }); }
    var NODES = {
      baekjutto: [50, 18], geunegit: [20, 40], sibil: [80, 40], samseung: [30, 66], gusamsueng: [62, 64],
      yowang: [86, 78], jacheongbi: [12, 86], chilseong: [46, 90], yeongdeung: [86, 14], seolmundae: [14, 12]
    };
    var BASE_REL = [{ id: 'base-baek-sibil', from: 'baekjutto', to: 'sibil', memo: '열한째 아들 (기본 신화)' }];
    function allRel() {
      var out = BASE_REL.slice(), seen = {};
      Object.keys(SC.episodes).forEach(function (k) { (SC.episodes[k].unlockRel || []).forEach(function (r) { if (!seen[r.id]) { seen[r.id] = 1; out.push(r); } }); });
      return out;
    }
    function relHTML() {
      var s = S(), rel = s.rel || {}, je = s.jeong || {};
      var pair = function (r) { return [r.from, r.to].sort().join('|'); }, open = {};
      allRel().forEach(function (r) { if (rel[r.id]) open[pair(r)] = 1; });
      var shown = allRel().filter(function (r) { return r.id.indexOf('base-') === 0 ? !open[pair(r)] : rel[r.id]; });
      var known = {}; shown.forEach(function (r) { known[r.from] = known[r.to] = 1; });
      Object.keys(s.col || {}).forEach(function (k) { known[k] = 1; }); known[s.g || 'samseung'] = 1; if (s.buddy) known[s.buddy] = 1;
      var svg = '<svg class="sc-map" viewBox="0 0 100 104" role="img" aria-label="신들의 관계도">' +
        shown.map(function (r) { var a = NODES[r.from], b = NODES[r.to]; if (!a || !b) return ''; return '<line x1="' + a[0] + '" y1="' + a[1] + '" x2="' + b[0] + '" y2="' + b[1] + '"/>'; }).join('') +
        Object.keys(NODES).map(function (k) {
          var p = NODES[k], on = known[k];
          return '<g class="nd' + (on ? '' : ' off') + (je[k] ? ' jg' : '') + '"><circle cx="' + p[0] + '" cy="' + p[1] + '" r="6.4"/><text x="' + p[0] + '" y="' + (p[1] + 11.5) + '">' + esc(on ? api.nameOf(k) : '?') + (je[k] ? ' ◇' : '') + '</text></g>';
        }).join('') + '</svg>';
      var list = shown.map(function (r) { return '<li><b>' + esc(api.nameOf(r.from)) + ' ─ ' + esc(api.nameOf(r.to)) + '</b><span>' + esc(r.memo) + '</span></li>'; }).join('');
      var fam = familyHTML();
      var hid = allRel().length + 1 - shown.length;
      return '<div class="pad"><img class="bondIll" src="img/illus/illus_scene_bond.png" alt="아홉 신과 이어지는 붉은 실 (AI 생성 그림)" loading="lazy">' + svg + '<ul class="sc-rels">' + list + '</ul>' +
        (hid > 0 ? '<p class="sub" style="font-size:13px">아직 숨은 연결 ' + hid + '개 · 의뢰를 풀면 열려요. ◇는 인정을 건 사이예요.</p>' : '') + fam + '</div>';
    }
    /* [14-2] 족보: ai/materials.js 의 gods[*].family (이름 · 관계) — 모신 신만 펼쳐 보임 */
    function familyHTML() {
      var M = global.SINROK_MATERIALS; if (!M || !M.gods) return '';
      var s = S(), ids = Object.keys(M.gods).filter(function (k) { return (s.col && s.col[k]) || s.g === k || s.buddy === k || (k === 'gwenegeotto' && s.col && s.col.geunegit); });
      var rows = ids.map(function (k) {
        var g = M.gods[k], fam = g.family || [];
        if (!fam.length) return '';
        return '<li><b>' + esc(g.name || api.nameOf(k)) + '의 족보</b><span>' + fam.map(function (f) { return esc((f.name || '') + (f.rel ? ' (' + f.rel + ')' : '')); }).join(' · ') + '</span></li>';
      }).join('');
      return rows ? '<h3 style="margin:14px 0 6px;font-size:16px">족보</h3><ul class="sc-rels">' + rows + '</ul>' : '';
    }
    function questHTML() {
      var s = S();
      var STG = ['아직 시작 전', '1. 현장 살피기', '2. 진실 추리', '3. 신록 인장'];
      return '<div class="pad">' + Object.keys(SC.episodes).map(function (k) {
        var ep = SC.episodes[k], es = (s.ep || {})[k] || { stage: 'none' }, seal = (s.seals || {})[k];
        var open = api.spaceOpen(ep.spaceId), sn = es.stage === 'none' ? 0 : es.stage === 'done' ? 3 : stageNo(ep, es.stage);
        return '<div class="sc-quest' + (open ? '' : ' lk') + (ep.illus ? ' has-ill' : '') + '">' + (ep.illus ? '<img class="sc-qill" src="' + esc(ep.illus) + '" alt="" loading="lazy">' : '') + '<small>' + esc(ep.bookNo) + ' · ' + esc(ep.chapterTitle) + '</small><b>' + (open ? '' : '🔒 ') + esc(ep.title) + '</b>' +
          '<span>' + (seal ? '✔ 풀었어요 · 「' + esc(seal.line) + '」' : open ? STG[sn] : esc((SC.spaces[ep.spaceId] || {}).lockText || '')) + '</span>' +
          (seal && seal.rec ? '<span class="sc-rec">✒️ ' + esc(seal.rec) + '</span>' : '') +
          (seal ? '<span class="sc-made">' + esc(ep.seal.storyNote || '') + '</span>' : '') +
          (open && !seal ? '<button type="button" class="btn t" data-sp="' + ep.spaceId + '">' + (es.stage === 'none' ? '의뢰 열기' : '이어서 풀기') + '</button>' : '') + '</div>';
      }).join('') + '<p class="sc-fine">' + esc(SC.ui.sourceLine) + '</p></div>';
    }
    function talkFor(id) { return SC.talk[id] || null; }
    function crossFor(id) { return H.crossLines(id, S()); }

    /* [14-5] 방탈출 탐색(ai/explore.js)이 부르는 이음새 — 단서는 award() 한 곳으로만 들어와 중복이 없음 */
    global.acquireClue = function (id) { if (E) award(id); };
    global.openNotebook = openNotebook;
    global.clueCount = clueCount;

    return {
      data: SC, epSt: epSt, stepsOf: stepsOf, open: open, close: close, stopGame: stopGame, go: function (st) { if (!E) return; var steps = E.steps; if (steps.indexOf(st) > steps.indexOf('board')) { var es = epSt(E.ep.id); E.ep.beats.forEach(function (b) { if (b.clue) es.clues[b.clue] = 1; }); api.save(); } go(st); },
      cur: function () { return E; },
      win: function () { if (MG && MG.win) { MG.win(); return true; } return false; },
      episodeFor: function (spaceId) { return H.episodeFor(spaceId, S()); },
      tutorialPick: tutorialPick, relHTML: relHTML, questHTML: questHTML, recStyle: recStyle, talkFor: talkFor, crossFor: crossFor, stageNo: stageNo,
      whisper: function () { whisper(true); }, openNotebook: openNotebook, gl: gl
    };
  }

  global.SinrokScenario = { install: install };
})(typeof window !== 'undefined' ? window : globalThis);
