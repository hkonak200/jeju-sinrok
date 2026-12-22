/* 발표 슬라이드 3장용 자동 시연 — 주소에 ?autoplay 가 있을 때만 움직여요.
   실제 앱을 그대로 눌러 가며 52초쯤 보여 주고, 단계가 바뀔 때마다 부모 창(슬라이드)에 알려요.
   로그인 없이 '바로 펼쳐 보기'만 쓰고, 기록은 남기지 않아요. */
(function () {
  if (!/[?&]autoplay\b/.test(location.search)) return;
  var W = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  var $ = function (s) { return document.querySelector(s); };
  var vis = function (e) { return e && e.offsetParent !== null; };
  function tell(step) { (window.__apT = window.__apT || []).push([step, Math.round(performance.now() / 100) / 10]); try { parent.postMessage({ sinrokDemo: step }, '*'); } catch (e) {} }

  /* 누를 곳 표시: 붉은 고리가 퍼졌다 사라져요 */
  var st = document.createElement('style');
  st.textContent = '.apTap{position:fixed;z-index:99999;width:54px;height:54px;margin:-27px 0 0 -27px;border-radius:50%;border:4px solid #C8402E;background:rgba(200,64,46,.18);pointer-events:none;animation:apTap .9s ease-out forwards}@keyframes apTap{0%{transform:scale(.4);opacity:0}25%{transform:scale(1);opacity:1}100%{transform:scale(1.5);opacity:0}}#pres,#presBtn{display:none!important}';
  document.head.appendChild(st);
  function ring(el) {
    var r = el.getBoundingClientRect(), d = document.createElement('div');
    d.className = 'apTap'; d.style.left = (r.left + r.width / 2) + 'px'; d.style.top = (r.top + r.height / 2) + 'px';
    document.body.appendChild(d); setTimeout(function () { d.remove(); }, 1000);
  }
  async function tap(el, pre) { if (!el) return false; ring(el); await W(pre == null ? 450 : pre); el.click(); return true; }
  function btnText(t, root) {
    return [].slice.call((root || document).querySelectorAll('button')).filter(function (b) { return vis(b) && b.innerText.indexOf(t) >= 0; }).pop();
  }
  /* 원하는 버튼이 나올 때까지 대사를 넘기다가, 나오면 눌러요 */
  async function advanceTo(get, maxMs) {
    var t0 = Date.now();
    while (Date.now() - t0 < (maxMs || 12000)) {
      var b = get(); if (vis(b)) { await tap(b, 500); return true; }
      var tc = $('#vnTitle'); if (vis(tc) && tc.innerHTML) { tc.click(); await W(900); continue; }
      var d = $('#vnDialog'); if (vis(d)) d.click();
      await W(1100);
    }
    return false;
  }
  async function typeIn(inp, text) {
    for (var i = 1; i <= text.length; i++) { inp.value = text.slice(0, i); await W(110); }
  }

  /* 이 브라우저에 로그인된 아이디가 있어도, 시연은 아무도 로그인하지 않은 첫 화면으로 보여요 (로그아웃은 하지 않아요) */
  try { if (window.SinrokDB) window.SinrokDB.me = function () { return Promise.resolve(null); }; } catch (e) {}
  async function plainGate() {
    for (var k = 0; k < 40 && !vis($('#gGuest')); k++) await W(100);

  }

  async function run() {
    await plainGate();
    await W(1000);
    await W(1500);
    /* 1. 첫 화면: 바로 펼쳐 보기 → 수호신 삼승할망 */
    tell(1);
    await tap($('#gGuest'), 700);
    await W(500); var rs = $('#pRouteS'); if (rs) rs.click();
    await W(900); ring($('#gChip')); await W(2600);
    ring($('#banner')); await W(1400);

    /* 2. 현장 · 추리: 의뢰 열기 → 현장 살피기 → 단서 발견 */
    tell(2);
    await tap($('#banner'), 300);
    await W(1200);
    await advanceTo(function () { return btnText('의뢰 쪽지'); });
    await advanceTo(function () { return btnText('현장 살피기'); });
    await W(1600);
    await advanceTo(function () { return $('.site'); }, 4000); await W(1500);
    var hot = [].slice.call(document.querySelectorAll('button.hot')).filter(vis);
    /* 꽃사발(E2C1) 자리: 클로즈업 액자(#clueFrame, 2.8초)가 뜨는 단서 */
    var flower = hot.filter(function (b) { return b.dataset.spot === 'flower'; })[0];
    await tap(flower || hot[0], 600); await W(3400);

    /* 3. 인장: 진실이 밝혀지고 신록에 인장 */
    tell(3);
    try { if (window.closeExplore) closeExplore(); } catch (e) {}
    if (window.__SCN && __SCN.go) __SCN.go('truth');
    await W(1400);
    /* 대사는 두 번 눌러야 한 줄이 넘어가요(글자 다 보이기 → 다음 줄). 밝혀지는 줄(4번째)에서는 조금 머물러요 */
    for (var k = 0; k < 30; k++) {
      var E = __SCN.cur && __SCN.cur(); if (!E) break;
      if (E.steps[E.i] === 'seal' && E.q && E.q.length === 1) { await W(800); var dn = $('#vnDialog'); if (vis(dn)) dn.click(); await W(2600); break; }
      var c = [].slice.call(document.querySelectorAll('#enc button.vc')).filter(function (b) { return vis(b) && !b.classList.contains('done'); })[0];
      if (c) { await tap(c, 500); await W(900); continue; }
      var dd = $('#vnDialog'); if (vis(dd)) dd.click();
      await W(E.steps[E.i] === 'truth' && E.qi === 3 ? 1500 : 480);
    }

    /* 4. 신과 대화: 화두에 닿으면 원전 이야기와 정 */
    tell(4);
    try { __SCN.close(); } catch (e) {}
    await W(900);
    await tap($('#gChip'), 500); await W(1400);
    var inp = $('#tkText'); if (inp) { ring(inp); inp.focus(); await typeIn(inp, '꽃밭 이야기가 궁금해요'); await W(400);
      var f = $('#tkIn'); var sb = f && f.querySelector('button'); if (sb) await tap(sb, 400); else f.requestSubmit(); }
    await W(7000);
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); try { parent.focus(); } catch (e) {}
    tell(5);
  }
  if (document.readyState === 'complete') run(); else addEventListener('load', run);
})();
