/* 「제주 신록 (神錄)」 시연 앱 5차 · 에피소드 구동기 — ai/scenario.js
 * 5차: 미니게임 '준비됐나요? 시작하기' · 20~30초 · 마지막 5초 빨강 · 성공 뒤 해설 · 효과음 · 선 아이콘 · 3단계 표시 · 수호신별 말투
 * 자료는 scenario-data.js(window.SINROK_SCENARIO)에 있고, 이 파일은 화면 그리기와 진행만 맡습니다.
 *   의뢰형 추리 RPG: arrive → note → 현장 단서(site·미니게임) → board → deduce → tell → truth → seal → cross
 *   미니게임 5종: pick(맑은 상) · balance(물동이) · sequence(꽃 살리기) · wave(밤 소리) · rotate(물길)
 * index.html이 SinrokScenario.install(api)로 앱 안쪽 함수(그림 · 인장 · 저장)를 넘겨줍니다.
 * 되돌리기: index.html에서 이 파일과 scenario-data.js 두 줄을 빼면 3차와 같은 만남 흐름으로 돌아갑니다.
 */
(function (global) {
  'use strict';
  var SC = global.SINROK_SCENARIO;

  function install(api) {
    if (!SC) return null;
    var esc = api.esc, H = SC.helpers;
    var MG = null; // 진행 중인 미니게임

    /* ---------- 상태 ---------- */
    function epSt(id) {
      var S = api.S();
      S.ep = S.ep || {};
      return S.ep[id] = S.ep[id] || { stage: 'none', clues: {}, solved: false };
    }
    function stepsOf(ep) {
      return ['arrive', 'note'].concat(ep.beats.map(function (b) { return b.id; }), ['board', 'deduce', 'tell', 'truth', 'seal', 'cross']);
    }
    function beat(ep, id) { return ep.beats.find(function (b) { return b.id === id; }); }
    function label(tag) { return SC.ui.label[tag] || ''; }
    function guardName() { return api.guard().name; }
    function guardNameGa() { var n = guardName(); return n + jx(n, '이', '가'); }
    var I = function (k) { return api.icon ? api.icon(k) : ''; };
    /* 3단계 진행: 1. 현장 살피기 → 2. 진실 추리 → 3. 신록 인장 */
    function stageNo(ep, st) { var s = stepsOf(ep), i = s.indexOf(st); if (i < s.indexOf('board')) return 1; if (i < s.indexOf('truth')) return 2; return 3; }

    /* ---------- 공통 조각 ---------- */
    function madeBadge(t) { return '<span class="sc-made" title="이 게임을 위해 지은 부분">지은 이야기' + (t ? ' · ' + esc(t) : '') + '</span>'; }
    function clueCard(c, open) {
      return '<div class="sc-clue' + (open ? ' new' : '') + '"><div class="sc-ch"><b>🔎 ' + esc(c.name) + '</b><span class="sc-tag t-' + c.tag + '">' + esc(label(c.tag)) + '</span></div>' +
        '<p>' + esc(c.text) + '</p><p class="sc-det">' + esc(c.detail) + '</p>' +
        (c.made ? madeBadge(c.made) : '') +
        '<details class="sc-src"><summary>출처</summary>' + esc(c.source) + '</details></div>';
    }
    function gLine(text, who) {
      var nm = who || guardName();
      return '<div class="note"><b style="color:var(--teal)">' + esc(nm) + '</b> ' + esc(text) + '</div>';
    }

    /* ---------- 화면 ---------- */
    function render(E, head) {
      stopGame();
      var ep = E.ep, st = E.steps[E.i], es = epSt(ep.id), god = api.godObj(ep.godId);
      if (['none', 'arrive'].indexOf(es.stage) >= 0 || stepsOf(ep).indexOf(st) > stepsOf(ep).indexOf(es.stage)) es.stage = st;
      api.save();
      var el = document.getElementById('enc'), h = '', nxText = '다음', after = null, gs = api.S().g;

      if (st === 'arrive') {
        h = head(ep.place.name) + '<div class="pad"><div class="hero">' + api.livePic(api.guardObj()) +
          '<p class="sc-k">신록 · ' + esc(ep.chapter) + ' 장 의뢰</p><h3>' + esc(ep.title) + '</h3><p class="sub">' + esc(ep.place.where) + ' · ' + esc(ep.minutes) + '</p></div>' +
          '<p class="sc-tagline">' + esc(ep.tagline) + '</p>' + gLine(ep.guardianIntro[gs] || ep.guardianIntro.samseung) +
          (god.dang ? '<div class="sc-tip">🙏 수호신의 한 줄: 출입문 밖에서 조용히. 신목 · 제물 · 돌담은 만지지 않아요.</div>' +
            '<button type="button" class="link" id="scFar">지금 당에 사람이 있거나 문이 닫혀 있어요</button>' : '') + '</div>';
        nxText = '의뢰 쪽지 펼치기';
        after = function () {
          var f = document.getElementById('scFar');
          if (f) f.onclick = function () { api.farStory(god); };
          api.liveStart(el); api.speakLine(ep.guardianIntro[gs] || '');
        };
      }
      if (st === 'note') {
        h = head('의뢰') + '<div class="pad"><div class="sc-letter"><small>' + esc(ep.note.from) + '의 쪽지</small>' + ep.note.lines.map(function (l) { return '<p>' + esc(l) + '</p>'; }).join('') + '</div>' +
          '<p class="sub">' + esc(ep.when) + '</p>' +
          gLine('현장에서 단서 ' + ep.beats.length + '개를 모으면 진실이 보일 거야. 신을 탓하기 전에, 흔적부터 살피자.') + '</div>';
        nxText = '현장 살피기';
      }
      var b = beat(ep, st);
      if (b && (b.kind === 'scene' || b.kind === 'witness')) {
        es.clues[b.clue] = 1; api.save();
        h = head('현장 · ' + b.title) + '<div class="pad"><div class="sc-scene">' + esc(b.text) + '</div><p class="sc-got">단서를 얻었어요</p>' + clueCard(ep.clues[b.clue], true) + '</div>';
      }
      if (b && b.kind === 'game') {
        var gd = ep.games[b.game];
        if (es.clues[b.clue] && E.gameDone === b.id) {
          h = head('해설 · ' + b.title) + '<div class="pad"><p class="sc-got pop">해냈어요! 단서를 얻었어요</p>' + clueCard(ep.clues[b.clue], true) +
            '<div class="sc-explain"><b>' + I('book') + ' 해설</b><p>' + esc(gd.prompt || gd.goal || '') + ' — 이 놀이는 이런 이야기에서 왔어요.</p><p class="sc-src2">' + esc(gd.source) + '</p></div></div>';
        } else {
          h = head('작은 놀이 · ' + b.title) + '<div class="pad"><p class="sub">' + esc(b.before) + '</p><div class="sc-mg" id="scMg"></div></div>';
          nxText = null;
          after = function () { readyGame(E, b, gd); };
        }
      }
      if (st === 'board') {
        h = head('단서 판') + '<div class="pad"><p class="sub">모은 단서를 나란히 놓고 보자. 무엇이 이상한지 겹쳐 보면 보여.</p>' +
          '<div class="sc-board">' + ep.beats.map(function (x) { var c = ep.clues[x.clue]; return es.clues[x.clue] ? clueCard(c) : '<div class="sc-clue lk">🔒 아직 못 찾은 단서</div>'; }).join('') + '</div></div>';
        nxText = '추리하기';
      }
      if (st === 'deduce') {
        E.q = E.q || 0; E.wrong = E.wrong || {};
        var q = ep.deduction[E.q];
        h = head('추리 ' + (E.q + 1) + ' / ' + ep.deduction.length) + '<div class="pad"><h3>' + esc(q.q) + '</h3>' +
          q.options.map(function (o, k) { var w = E.wrong[q.id + k]; return '<button type="button" class="opt sc-opt' + (w ? ' no' : '') + '" data-o="' + k + '"' + (w ? ' disabled' : '') + '><span>' + esc(o.t) + '</span></button>'; }).join('') +
          (Object.keys(E.wrong).some(function (k) { return k.indexOf(q.id) === 0; }) ? '<div class="note p">💡 ' + esc(q.hint) + '</div>' : '') +
          '<details class="sc-src"><summary>단서 다시 보기</summary>' + ep.beats.map(function (x) { return es.clues[x.clue] ? '<p><b>' + esc(ep.clues[x.clue].name) + '</b> ' + esc(ep.clues[x.clue].detail) + '</p>' : ''; }).join('') + '</details></div>';
        nxText = null;
        after = function () {
          el.querySelectorAll('[data-o]').forEach(function (bt) {
            bt.onclick = function () {
              var o = q.options[+bt.dataset.o];
              if (o.ok) { if (api.sfx) api.sfx('ok'); bt.classList.add('pop'); api.toast('맞았어!'); E.q++; if (E.q >= ep.deduction.length) { E.q = 0; api.next(); } else render(E, head); }
              else { if (api.sfx) api.sfx('no'); E.wrong[q.id + bt.dataset.o] = 1; api.toast('다시 생각해 보자', 1400); render(E, head); var nb = el.querySelector('[data-o="' + bt.dataset.o + '"]'); if (nb) nb.classList.add('shake'); }
            };
          });
        };
      }
      if (st === 'tell') {
        var R = ep.resolution; E.tw = E.tw || {};
        h = head('어떻게 풀까') + '<div class="pad"><h3>' + esc(R.q) + '</h3>' +
          R.options.map(function (o, k) {
            if (o.locked) return '<button type="button" class="opt sc-opt lock" disabled aria-disabled="true"><span>🔒 ' + esc(o.t) + '<small>' + esc(o.why) + '</small></span></button>';
            var w = E.tw[k];
            return '<button type="button" class="opt sc-opt' + (w ? ' no' : '') + '" data-o="' + k + '"' + (w ? ' disabled' : '') + '><span>' + esc(o.t) + (w ? '<small>' + esc(o.why) + '</small>' : '') + '</span></button>';
          }).join('') + '<p class="sc-fine">' + esc(SC.ui.respectNote) + '</p></div>';
        nxText = null;
        after = function () {
          el.querySelectorAll('[data-o]').forEach(function (bt) {
            bt.onclick = function () {
              var o = R.options[+bt.dataset.o];
              if (o.ok) { if (api.sfx) api.sfx('ok'); api.next(); } else { if (api.sfx) api.sfx('no'); E.tw[bt.dataset.o] = 1; render(E, head); var nb = el.querySelector('[data-o="' + bt.dataset.o + '"]'); if (nb) nb.classList.add('shake'); }
            };
          });
        };
      }
      if (st === 'truth') {
        E.t = E.t || 0;
        var L = ep.truth[E.t], isG = L.who === 'guardian', who = isG ? api.guardObj() : api.godObj(L.who);
        var lineT = isG && gs === 'jacheongbi' && L.textJ ? L.textJ : L.text;
        h = head('진실') + '<div class="pad" style="align-items:center;text-align:center"><div class="mwrap">' + api.livePic(who, 'sm') + '</div>' +
          '<b>' + esc(isG ? who.name : (L.name || who.name)) + '</b><p class="gsay sc-say" id="scSay" aria-live="polite"></p>' +
          '<p class="sc-fine">' + (E.t + 1) + ' / ' + ep.truth.length + '</p></div>';
        nxText = E.t < ep.truth.length - 1 ? '다음 말' : '신록에 적기';
        after = function () { api.liveStart(el); typeLine(el, lineT); };
      }
      if (st === 'seal') {
        var se = ep.seal, sg = api.godObj(se.god);
        sealEp(ep);
        h = head('신록 인장') + '<div class="pad" style="align-items:center;text-align:center">' +
          '<p class="sub">' + esc(se.ask) + '</p><div class="mwrap">' + api.livePic(sg, 'sm') +
          '<div class="bigseal" id="seal" aria-hidden="true"><span style="font-size:' + (sg.name.length <= 3 ? 17 : 14) + 'px">' + esc(sg.name) + '</span><b>神錄</b></div></div>' +
          '<p class="gsay" id="gsay" aria-live="polite"></p>' +
          '<div class="sealMsg" id="sealMsg"><h3 style="margin-top:2px">「' + esc(se.line) + '」</h3><p class="sub">' + esc(api.sealTxt ? api.sealTxt() : '') + ' · ' + esc(se.chapter) + ' · ' + api.today() + '</p>' +
          (se.jeong ? '<p class="sc-jeong">◇ 인정을 건 자리: ' + esc(se.jeong.name) + ' — ' + esc(se.jeong.memo) + '</p>' : '') +
          '<p><span class="sc-made">' + esc(se.storyNote) + '</span></p></div></div>';
        nxText = '그 무렵, 다른 곳에서는…';
        after = function () { api.liveStart(el); if (api.sfx) setTimeout(function () { api.sfx('seal'); }, api.still() ? 0 : se.permission.length * 85 + 650); api.sealScene(el, '"' + se.permission + '"'); };
      }
      if (st === 'cross') {
        var x = ep.crossover, nextEp = (x.alsoUnlock || []).map(function (id) { return SC.episodes[id]; }).filter(function (e2) { return e2 && !epSt(e2.id).solved; })[0];
        h = head('다른 곳에서는') + '<div class="pad"><div class="sc-cut"><small>' + esc(x.cut.place) + '</small>' + x.cut.lines.map(function (l) { return '<p>' + esc(l) + '</p>'; }).join('') + '</div>' +
          gLine(x.next.hint) + '<div class="sc-rel"><b>관계도에 새 연결이 생겼어요</b>' + ep.unlockRel.map(function (r) { return '<p>' + esc(api.nameOf(r.from)) + ' ─ ' + esc(api.nameOf(r.to)) + '<small>' + esc(r.memo) + '</small></p>'; }).join('') + '</div>' +
          (nextEp ? '<div class="sc-tip">📖 다음 의뢰: 「' + esc(nextEp.title) + '」 · ' + esc(nextEp.place.name) + (api.isMapGod(nextEp.godId) ? ' (지도에서 찾아가요)' : '') + '</div>' : '') +
          '<p class="sc-fine">' + esc(SC.ui.sourceLine) + '</p></div>';
        nxText = null;
        after = function () {
          var f = el.querySelector('.foot');
          f.innerHTML = (nextEp ? '<button type="button" class="btn o" id="scNextEp">' + (api.isMapGod(nextEp.godId) ? '📍 ' + esc(nextEp.place.name) + jx(nextEp.place.name, '으로', '로') + ' 가기' : '「' + esc(nextEp.title) + '」 의뢰 열기') + '</button>' : '') +
            '<button type="button" class="btn t" id="scTalk">💬 ' + esc(api.nameOf(ep.godId)) + jx(api.nameOf(ep.godId), '과', '와') + ' 이야기</button><button type="button" class="btn g" id="nx">책 띠로 돌아가기</button>';
          es.stage = 'done'; api.save();
          document.getElementById('nx').onclick = function () { api.close(); };
          document.getElementById('scTalk').onclick = function () { api.close(); api.openTalk(ep.godId); };
          var ne = document.getElementById('scNextEp');
          if (ne) ne.onclick = function () { api.close(); if (api.goEp) api.goEp(nextEp.id); else api.openEp(nextEp.id); };
        };
      }

      el.innerHTML = h + '<div class="foot">' + (nxText ? '<button type="button" class="btn o" id="nx">' + esc(nxText) + '</button>' : '') + '</div>';
      el.scrollTop = 0;
      document.getElementById('encX').onclick = api.close;
      var nx = document.getElementById('nx');
      if (nx) nx.onclick = function () {
        try { speechSynthesis.cancel(); } catch (e) {}
        if (st === 'truth' && E.t < ep.truth.length - 1) { E.t++; render(E, head); return; }
        api.next();
      };
      if (after) after();
    }
    function jx(w, a, b) { var c = w.charCodeAt(w.length - 1) - 0xAC00; return c >= 0 && c < 11172 && c % 28 ? a : b; }

    function typeLine(el, text) {
      var say = el.querySelector('#scSay'); if (!say) return;
      api.speakLine(text);
      if (api.still()) { say.textContent = text; return; }
      api.liveTalk(el, true); var i = 0;
      var t = setInterval(function () { if (!document.body.contains(say)) return clearInterval(t); say.textContent = text.slice(0, ++i); if (i >= text.length) { clearInterval(t); api.liveTalk(el, false); } }, 55);
      api.timer(t);
    }

    function sealEp(ep) {
      var S = api.S(), es = epSt(ep.id), se = ep.seal;
      es.solved = true;
      S.col = S.col || {};
      if (api.isMapGod(se.god) && !S.col[se.god]) S.col[se.god] = { date: api.today(), place: ep.place.name };
      S.seals = S.seals || {};
      S.seals[ep.id] = { god: se.god, line: se.line, chapter: se.chapter, no: se.no, date: api.today() };
      S.rel = S.rel || {};
      ep.unlockRel.forEach(function (r) { S.rel[r.id] = 1; });
      if (se.jeong) { S.jeong = S.jeong || {}; S.jeong[se.jeong.godId] = { name: se.jeong.name, memo: se.jeong.memo }; }
      api.save();
    }

    /* ---------- 미니게임 (5차: '준비됐나요? 시작하기' · 20~30초 · 마지막 5초 빨강 · 실패 화면 없음 · 세 번째엔 수호신이 도움) ---------- */
    function stopGame() {
      if (!MG) return;
      MG.timers.forEach(function (t) { clearInterval(t); clearTimeout(t); });
      MG = null;
    }
    function sfx(k) { if (api.sfx) api.sfx(k); }
    function gameTime(gd, help) { return gd.type === 'balance' ? 25 : Math.min(30, Math.max(20, gd.time || 20) + (help ? 5 : 0)); }
    /* 시작 전 화면: 저절로 시작하지 않음. 다시 할 때는 힌트를 함께 보여 줌 */
    function readyGame(E, b, gd, why) {
      stopGame();
      var box = document.getElementById('scMg'); if (!box) return;
      E.tries = E.tries || {}; var tries = E.tries[b.id] || 0, help = tries >= 2;
      box.innerHTML = '<div class="sc-ready">' + (why ? '<p class="sc-why">' + esc(why) + '</p>' : '') +
        '<b>' + esc(gd.prompt || gd.goal || '') + '</b>' +
        '<p class="sc-rt">' + I('clock') + ' ' + gameTime(gd, help) + '초 · 마지막 5초는 빨갛게 알려 줘요</p>' +
        (tries ? '<div class="note p">' + I('bulb') + ' ' + esc(gd.hint) + '</div>' : '') +
        (help ? '<div class="note"><b style="color:var(--teal)">' + esc(guardName()) + '</b> ' + esc(api.gv ? api.gv('이번엔 내가 반짝이는 쪽을 알려 주마.', '이번엔 내가 반짝이는 쪽을 알려 줄게!') : '') + '</div>' : '') +
        '<button type="button" class="btn o sc-go" id="scGo">' + (tries ? '다시 해 보기' : '준비됐나요? 시작하기') + '</button></div>';
      MG = { timers: [], done: false, ready: true };
      MG.win = function () { startGame(E, b, gd); if (MG && MG.win) MG.win(); };
      document.getElementById('scGo').onclick = function () { sfx('start'); startGame(E, b, gd); };
    }
    function startGame(E, b, gd) {
      stopGame();
      var box = document.getElementById('scMg'); if (!box) return;
      E.tries = E.tries || {}; var tries = E.tries[b.id] || 0, help = tries >= 2;
      MG = { timers: [], done: false, help: help };
      var es = epSt(E.ep.id);
      function win() {
        if (!MG || MG.done) return; MG.done = true; stopGame(); sfx('win');
        try { navigator.vibrate && navigator.vibrate([30, 40, 30]); } catch (e) {}
        es.clues[b.clue] = 1; E.gameDone = b.id; api.save(); api.toast(help ? '수호신과 함께 해냈어!' : '해냈어!');
        setTimeout(function () { render(E, api.head); }, 450);
      }
      function again(why) {
        if (!MG || MG.done) return; MG.done = true; stopGame(); sfx('no');
        E.tries[b.id] = tries + 1;
        readyGame(E, b, gd, why || '조금 아까웠어.');
      }
      MG.win = win;
      var time = gameTime(gd, help);
      var head = function () { return '<div class="sc-mgh"><b>' + esc(gd.prompt || gd.goal || '') + '</b><span id="scT" class="sc-time">' + I('clock') + ' <em>' + time + '</em>초</span></div>' + (help ? '<p class="sc-help">✨ ' + esc(guardNameGa()) + ' 반짝이는 쪽을 알려 줘요</p>' : ''); };
      function countdown(sec, onEnd) {
        var left = sec, tEl = document.getElementById('scT');
        var t = setInterval(function () {
          if (!MG) return clearInterval(t); left--;
          if (tEl) { tEl.querySelector('em').textContent = Math.max(0, left); if (left <= 5) { tEl.classList.add('warn'); if (left > 0) sfx('tick'); } }
          if (left <= 0) { clearInterval(t); onEnd(); }
        }, 1000);
        MG.timers.push(t);
      }

      if (gd.type === 'pick') {
        var items = gd.good.map(function (o) { return { o: o, good: true }; }).concat(gd.bad.map(function (o) { return { o: o, good: false }; }));
        items.sort(function () { return Math.random() - .5; });
        var need = gd.good.length, got = 0, miss = 0;
        box.innerHTML = head() + '<div class="sc-pick">' + items.map(function (x, k) { return '<button type="button" class="sc-item' + (help && x.good ? ' glow' : '') + '" data-k="' + k + '"' + (help && !x.good ? ' disabled' : '') + '><span>' + x.o.em + '</span>' + esc(x.o.t) + '</button>'; }).join('') + '</div><p class="sc-cnt" id="scCnt">0 / ' + need + '</p>';
        box.querySelectorAll('[data-k]').forEach(function (bt) {
          bt.onclick = function () {
            if (!MG || MG.done) return;
            var x = items[+bt.dataset.k]; bt.disabled = true;
            if (x.good) { bt.classList.add('ok', 'pop'); sfx('ok'); got++; document.getElementById('scCnt').textContent = got + ' / ' + need; if (got >= need) win(); }
            else { bt.classList.add('no', 'shake'); sfx('no'); miss++; api.toast(x.o.why || '그건 아니야', 1600); if (miss >= 3) again('이 집 상에 올리지 않는 것을 세 번 골랐어.'); }
          };
        });
        countdown(time, function () { again('시간이 다 됐어.'); });
      }

      if (gd.type === 'balance') {
        var hold = gd.time || 8, band = help ? .5 : .32, pos = 0, vel = 0, inside = 0, last = performance.now(), push = 0;
        box.innerHTML = head() + '<div class="sc-bal"><div class="sc-band" style="left:' + (50 - band * 50) + '%;width:' + band * 100 + '%"></div><div class="sc-jar" id="scJar">🏺</div></div>' +
          '<div class="sc-in"><div class="sc-inbar"><i id="scIn"></i></div><span id="scInT">0 / ' + hold + '초</span></div>' +
          '<div class="sc-ctl"><button type="button" data-p="-1">' + I('left') + ' 왼쪽으로</button><button type="button" data-p="1">오른쪽으로 ' + I('right') + '</button></div>';
        box.querySelectorAll('[data-p]').forEach(function (bt) {
          var d = +bt.dataset.p;
          bt.onpointerdown = function (e) { e.preventDefault(); push = d; };
          bt.onpointerup = bt.onpointerleave = function () { push = 0; };
          bt.onclick = function () { vel += d * .3; pos = Math.max(-1, Math.min(1, pos + d * .06)); };
        });
        var wasIn = false;
        var tick = function () {
          if (!MG || MG.done) return;
          var now = performance.now(), dt = Math.min(.25, (now - last) / 1000); last = now;
          // 시간 기준(화면이 느려져도 같은 속도) · 어린이도 버틸 수 있게 출렁임은 작게
          vel += (Math.random() - .5) * (help ? .4 : 1.3) * dt * 5 + push * 2.2 * dt;
          vel *= Math.pow(.25, dt); pos = Math.max(-1, Math.min(1, pos + vel * dt));
          if (Math.abs(pos) >= 1) vel *= -.4;
          var j = document.getElementById('scJar'); if (!j) return;
          j.style.left = (50 + pos * 46) + '%'; j.style.transform = 'translateX(-50%) rotate(' + (vel * 18).toFixed(1) + 'deg)';
          var isIn = Math.abs(pos) <= band;
          if (isIn) { inside += dt; j.classList.add('in'); } else j.classList.remove('in');
          if (isIn && !wasIn) sfx('ok'); wasIn = isIn;
          document.getElementById('scIn').style.width = Math.min(100, inside / hold * 100) + '%';
          document.getElementById('scInT').textContent = Math.min(hold, inside).toFixed(1) + ' / ' + hold + '초';
          if (inside >= hold) { win(); return; }
        };
        MG.timers.push(setInterval(tick, 50));
        countdown(time, function () { again('물이 자꾸 출렁였어.'); });
      }

      if (gd.type === 'sequence') {
        var rm = gd.remove.slice(), ord = gd.order, k2 = 0, removed = 0;
        box.innerHTML = head() + '<div class="sc-flower" id="scFl"><span class="fl">🌺</span>' + rm.map(function (r, i) { return '<button type="button" class="sc-pest" data-r="' + i + '" style="left:' + (18 + i * 28) + '%;top:' + (20 + (i % 2) * 34) + '%">' + r.em + '</button>'; }).join('') + '</div>' +
          '<p class="sc-cnt" id="scSq">먼저 ' + rm.map(function (r) { return r.t; }).join(' · ') + '를 걷어 내요</p>' +
          '<div class="sc-ctl" id="scOrd">' + ['물', '햇살'].map(function (t) { var o = ord.find(function (x) { return x.t === t; }); return '<button type="button" data-s="' + t + '" disabled>' + o.em + ' ' + t + '</button>'; }).join('') + '</div><p class="sc-seq" id="scSeqP"></p>';
        var fl = document.getElementById('scFl');
        function nextHint() { if (!help) return; box.querySelectorAll('[data-s]').forEach(function (bt) { bt.classList.toggle('glow', bt.dataset.s === ord[k2].t); }); }
        box.querySelectorAll('[data-r]').forEach(function (bt) {
          bt.onclick = function () {
            sfx('ok'); bt.remove(); removed++;
            if (removed >= rm.length) { document.getElementById('scSq').textContent = '이제 ' + ord.map(function (o) { return o.t; }).join(' → ') + ' 순서대로'; box.querySelectorAll('[data-s]').forEach(function (s) { s.disabled = false; }); nextHint(); }
          };
        });
        box.querySelectorAll('[data-s]').forEach(function (bt) {
          bt.onclick = function () {
            if (!MG || MG.done) return;
            if (bt.dataset.s === ord[k2].t) {
              sfx('ok'); bt.classList.remove('pop'); void bt.offsetWidth; bt.classList.add('pop');
              k2++; fl.style.setProperty('--grow', k2 / ord.length);
              document.getElementById('scSeqP').textContent = ord.slice(0, k2).map(function (o) { return o.em; }).join(' ');
              if (k2 >= ord.length) win(); else nextHint();
            } else { sfx('no'); fl.classList.remove('shake'); void fl.offsetWidth; fl.classList.add('shake'); k2 = 0; fl.style.setProperty('--grow', 0); document.getElementById('scSeqP').textContent = ''; api.toast('급하게 주면 꽃도 놀라요', 1600); nextHint(); }
          };
        });
        countdown(time, function () { again('꽃이 아직 고개를 못 들었어.'); });
      }

      if (gd.type === 'wave') {
        var paths = ['M0 20 L10 6 L14 34 L18 20 M30 20 L40 6 L44 34 L48 20 M60 20 L70 6 L74 34 L78 20', 'M0 20 C15 2 30 38 45 20 S75 2 90 20', 'M0 20 Q8 12 16 22 T32 18 T48 24 T64 16 T80 22'];
        box.innerHTML = head() + '<p class="sc-cnt">' + I('sound') + ' 버튼으로 먼저 들어 보고, 밤 소리를 골라요</p><div class="sc-waves">' + gd.options.map(function (o, i) {
          return '<div class="sc-wrow"><button type="button" class="sc-hear" data-h="' + i + '" aria-label="' + esc(o.t) + ' 들어 보기">' + I('sound') + '</button>' +
            '<button type="button" class="sc-wave' + (help && o.ok ? ' glow' : '') + '" data-w="' + i + '"><svg viewBox="0 0 90 40"><path d="' + paths[i % 3] + '"/></svg><span>' + esc(o.t) + '</span></button></div>';
        }).join('') + '</div>';
        var wm = 0;
        box.querySelectorAll('[data-h]').forEach(function (bt) { bt.onclick = function () { sfx(gd.options[+bt.dataset.h].snd || 'tick'); bt.classList.remove('pop'); void bt.offsetWidth; bt.classList.add('pop'); }; });
        box.querySelectorAll('[data-w]').forEach(function (bt) {
          bt.onclick = function () {
            var o = gd.options[+bt.dataset.w];
            if (o.ok) { bt.classList.add('pop'); if (o.why) api.toast(o.why, 1800); win(); } else { sfx('no'); bt.disabled = true; bt.classList.add('no', 'shake'); wm++; api.toast(gd.hint, 2200); if (wm >= 2) again('소리가 섞여 헷갈렸어.'); }
          };
        });
        countdown(time, function () { again('소리가 멀어졌어.'); });
      }

      if (gd.type === 'rotate') {
        var n = gd.pieces || 3, rot = [], goal = [];
        for (var i = 0; i < n; i++) { goal.push(i === 0 ? 1 : 0); rot.push((goal[i] + 1 + Math.floor(Math.random() * 3)) % 4); }
        box.innerHTML = head() + '<div class="sc-pipes"><span class="end sea">바닷물</span>' + rot.map(function (r, i) { return '<button type="button" class="sc-pipe' + (help ? ' glow' : '') + '" data-p="' + i + '" aria-label="물길 조각 ' + (i + 1) + ' 돌리기"><i style="transform:rotate(' + r * 90 + 'deg)">' + (i === 0 ? I('block') : I('arrow')) + '</i></button>'; }).join('') + '<span class="end fl">꽃밭</span></div>' +
          '<p class="sc-cnt">첫 조각은 세로로 세워 바닷물을 막고, 나머지 화살표는 꽃밭 쪽(오른쪽)을 향하게</p>';
        box.querySelectorAll('[data-p]').forEach(function (bt) {
          bt.onclick = function () {
            var i = +bt.dataset.p; rot[i] = (rot[i] + 1) % 4; sfx('tap');
            bt.querySelector('i').style.transform = 'rotate(' + rot[i] * 90 + 'deg)';
            var ok = rot.every(function (r, j) { return j === 0 ? r % 2 === 1 : r === 0; });
            var good = i === 0 ? rot[i] % 2 === 1 : rot[i] === 0;
            bt.classList.toggle('ok', good); if (good) { bt.classList.remove('pop'); void bt.offsetWidth; bt.classList.add('pop'); }
            if (ok) win();
          };
        });
        countdown(time, function () { again('물길이 아직 엇갈려 있어.'); });
      }
    }

    /* ---------- 튜토리얼 (반응 누적 → 수호신 합류) ---------- */
    function tutorialPick(votes, last) { return H.pickGuardian({ votes: votes, last: last }); }

    /* ---------- 책: 의뢰 · 관계도 ---------- */
    var NODES = {
      baekjutto: [50, 18], geunegit: [20, 40], sibil: [80, 40], samseung: [30, 66], gusamseung: [62, 64],
      yowang: [86, 78], jacheongbi: [12, 86], chilseong: [46, 90], yeongdeung: [86, 14], seolmundae: [14, 12]
    };
    var BASE_REL = [{ id: 'base-baek-sibil', from: 'baekjutto', to: 'sibil', memo: '열한째 아들 (기본 신화)' }];
    function allRel() {
      var out = BASE_REL.slice();
      Object.keys(SC.episodes).forEach(function (k) { SC.episodes[k].unlockRel.forEach(function (r) { out.push(r); }); });
      return out;
    }
    function relHTML() {
      var S = api.S(), rel = S.rel || {}, je = S.jeong || {};
      var pair = function (r) { return [r.from, r.to].sort().join('|'); }, open = {};
      allRel().forEach(function (r) { if (rel[r.id]) open[pair(r)] = 1; });
      // 기본 신화 연결은 에피소드가 같은 짝을 열면 그쪽(더 자세한 메모)으로 바뀜
      var shown = allRel().filter(function (r) { return r.id.indexOf('base-') === 0 ? !open[pair(r)] : rel[r.id]; });
      var known = {}; shown.forEach(function (r) { known[r.from] = known[r.to] = 1; });
      Object.keys(S.col || {}).forEach(function (k) { known[k] = 1; }); known[S.g || 'samseung'] = 1;
      var svg = '<svg class="sc-map" viewBox="0 0 100 100" role="img" aria-label="신들의 관계도">' +
        shown.map(function (r) { var a = NODES[r.from], b = NODES[r.to]; if (!a || !b) return ''; return '<line x1="' + a[0] + '" y1="' + a[1] + '" x2="' + b[0] + '" y2="' + b[1] + '" class="' + (r.from === 'samseung' && r.to === 'gusamseung' ? 'jeong' : '') + '"/>'; }).join('') +
        Object.keys(NODES).map(function (k) {
          var p = NODES[k], on = known[k];
          return '<g class="nd' + (on ? '' : ' off') + (je[k] ? ' jg' : '') + '"><circle cx="' + p[0] + '" cy="' + p[1] + '" r="6.4"/><text x="' + p[0] + '" y="' + (p[1] + 11.5) + '">' + esc(on ? api.nameOf(k) : '?') + (je[k] ? ' ◇' : '') + '</text></g>';
        }).join('') + '</svg>';
      var list = shown.map(function (r) { return '<li><b>' + esc(api.nameOf(r.from)) + ' ─ ' + esc(api.nameOf(r.to)) + '</b><span>' + esc(r.memo) + '</span></li>'; }).join('');
      var jl = Object.keys(je).map(function (k) { return '<li class="jg"><b>◇ 인정 · ' + esc(je[k].name) + '</b><span>' + esc(je[k].memo) + '</span></li>'; }).join('');
      var hid = allRel().length + 1 - shown.length;
      return '<div class="pad">' + svg + '<ul class="sc-rels">' + list + jl + '</ul>' +
        (hid > 0 ? '<p class="sub" style="font-size:13px">아직 숨은 연결 ' + hid + '개 · 의뢰를 풀면 열려요. ◇는 인정을 건 사이예요.</p>' : '') + '</div>';
    }
    function questHTML() {
      var S = api.S();
      var keys = Object.keys(SC.episodes).sort(function (a, b) { return (SC.episodes[b].trigger.first ? 1 : 0) - (SC.episodes[a].trigger.first ? 1 : 0); });
      var STG = ['아직 시작 전', '1. 현장 살피기', '2. 진실 추리', '3. 신록 인장'];
      return '<div class="pad">' + keys.map(function (k) {
        var ep = SC.episodes[k], es = (S.ep || {})[k] || { stage: 'none', clues: {} }, seal = (S.seals || {})[k];
        var open = true, sn = es.stage === 'none' ? 0 : stageNo(ep, es.stage);
        return '<div class="sc-quest' + (open ? '' : ' lk') + '"><small>' + esc(ep.chapter) + ' · ' + esc(ep.place.name) + '</small><b>' + (open ? '' : '🔒 ') + esc(ep.title) + '</b>' +
          '<span>' + (seal ? '✔ 풀었어요 · 「' + esc(seal.line) + '」' : STG[sn]) + '</span>' +
          (seal ? '<span class="sc-made">' + esc(ep.seal.storyNote) + '</span>' : '') +
          (open && !seal ? '<button type="button" class="btn t" data-ep="' + k + '">' + (api.isMapGod(ep.godId) ? '📍 지도에서 길 보기' : '의뢰 열기') + '</button>' : '') + '</div>';
      }).join('') + Object.keys(SC.previews).map(function (k) { var p = SC.previews[k]; return '<div class="sc-quest lk"><small>다음 이야기 · ' + esc(p.chapter) + '</small><b>🔒 ' + esc(p.title) + '</b><span>' + esc(p.oneLine) + '</span></div>'; }).join('') +
        '<p class="sc-fine">' + esc(SC.ui.sourceLine) + '</p></div>';
    }

    /* ---------- 대화 병합 ---------- */
    function talkFor(id) { return SC.talk[id] || null; }
    function crossFor(id) { return H.crossLines(id, api.S()); }

    return {
      data: SC, epSt: epSt, stepsOf: stepsOf, render: render, stopGame: stopGame,
      win: function () { if (MG && MG.win) { MG.win(); return true; } return false; },
      episodeFor: function (godId) { return H.episodeFor(godId, api.S()); },
      tutorialPick: tutorialPick, relHTML: relHTML, questHTML: questHTML, talkFor: talkFor, crossFor: crossFor, stageNo: stageNo
    };
  }

  global.SinrokScenario = { install: install };
})(typeof window !== 'undefined' ? window : globalThis);
