# 「제주 신록 (神錄)」 v2 캐릭터(백주또 · 삼승할망) — 클로드코드 적용 프롬프트

- 대상: `제주신록 시연 앱 3차/index.html`, `design.html`
- 재료: `night-updates/characters-v2/` (저장소 루트 기준)
  - `frames/baekjutto.png` · `_blink` · `_talk` · `_happy` / `frames/samseung.png` · `_blink` · `_talk` · `_happy`
  - `sinrok-motion.css` · `sinrok-motion.js` · `sinrok-motion.mjs`
  - `preview.html` (붙이기 전에 브라우저로 열어 결과를 먼저 볼 수 있음)
- 이 패키지는 **기존 파일을 건드리지 않았습니다.** `night-updates/characters-v2/` 폴더만 새로 더한 것이라, 아래 안내대로 두 파일만 고치면 됩니다.
- 아래 **"프롬프트 본문"** 코드블록 하나를 통째로 클로드코드에 붙여넣으면 됩니다.

---

## 프롬프트 본문 (복사해서 클로드코드에 붙여넣기)

````text
제주신록 저장소에 night-updates/characters-v2 폴더로 v2 수묵담채 캐릭터 패키지가 새로 들어왔어.
먼저 night-updates/characters-v2/README.md 를 읽고, 아래 순서대로 「제주신록 시연 앱 3차/index.html」과 「design.html」에 붙여 줘.
기존 코드·이미지(img/*.webp)·문구·출처 표시는 지우지 말고, 되돌리기 쉽게 최소한만 고쳐 줘.

═══════════════════════════════════════════
A. 제주신록 시연 앱 3차/index.html
═══════════════════════════════════════════

[1] <head> 안, <link rel="apple-touch-icon" href="img/icon-192.png"> 바로 아래에 한 줄 추가:
<link rel="stylesheet" href="../night-updates/characters-v2/sinrok-motion.css">

[2] <script src="config.js"></script> 바로 위에 한 줄 추가:
<script src="../night-updates/characters-v2/sinrok-motion.js"></script>

[3] 아래 한 줄을 찾아:
const LIVE={t:[],mt:null,on:false};
아래로 바꿔(뒤 두 줄 추가):
const LIVE={t:[],mt:null,on:false,ctl:null};
/* v2 수묵담채 캐릭터(백주또 · 삼승할망) — night-updates/characters-v2 모션 모듈 */
const SRM_EXPR=['baekjutto','samseung'];

[4] livePic 함수 전체(두 줄짜리)를 아래로 교체:
function livePic(g,cls){
 if(window.SinrokMotion&&SRM_EXPR.includes(g.id)){
  return `<div class="mpic srm-mpic ${cls||''}"><div class="srm-host" data-sinrok-motion="${g.id}" data-alt="${esc(g.name)}"></div>${g.img&&cls?`<span class="ai" style="position:absolute;left:6px;bottom:4px;font-size:10.5px;color:var(--gray);background:rgba(255,255,255,.75);border-radius:6px;padding:0 4px">AI 생성 그림</span>`:''}</div>`}
 const r=RIG[g.id];
 return `<div class="mpic ${cls||''}"><div class="rig">${pic(g)}${r?`<i class="lid" style="left:${r.l[0]}%;top:${r.l[1]}%"></i><i class="lid" style="left:${r.r[0]}%;top:${r.r[1]}%"></i><i class="mouth" style="left:${r.m[0]}%;top:${r.m[1]}%"></i>`:''}</div><div class="fx"></div>${g.img&&cls?`<span class="ai" style="position:absolute;left:6px;bottom:4px;font-size:10.5px;color:var(--gray);background:rgba(255,255,255,.75);border-radius:6px;padding:0 4px">AI 생성 그림</span>`:''}</div>`}
(→ 백주또·삼승할망만 v2 모션으로 가고, 나머지 신은 기존 그림·동작 그대로)

[5] liveStop 함수를 아래로 교체 (끝에 ctl 정지 추가):
function liveStop(){LIVE.t.forEach(x=>{clearTimeout(x);clearInterval(x)});LIVE.t=[];clearInterval(LIVE.mt);LIVE.on=false;if(LIVE.ctl){LIVE.ctl.stopTalking();LIVE.ctl=null}}

[6] liveStart 함수의 첫 두 줄
 liveStop();const rig=root.querySelector('.mpic .rig');if(!rig)return;LIVE.on=true;
을 아래 네 줄로 교체:
 liveStop();LIVE.on=true;
 const srmHost=root.querySelector('.srm-host[data-sinrok-motion]');
 if(srmHost&&window.SinrokMotion){LIVE.ctl=SinrokMotion.get(srmHost)||SinrokMotion.mount(srmHost,{god:srmHost.getAttribute('data-sinrok-motion')});return}
 const rig=root.querySelector('.mpic .rig');if(!rig)return;
(그 아래 기존 몸통은 그대로 둠)

[7] liveTalk 함수의 첫 부분
function liveTalk(root,on){const m=root.querySelector('.mpic .mouth');
을 아래처럼 바꿔:
function liveTalk(root,on){if(LIVE.ctl){if(on)LIVE.ctl.speak();else LIVE.ctl.stopTalking();return}
 const m=root.querySelector('.mpic .mouth');
(뒤는 그대로. speak()는 인자 없이 부르면 stopTalking()까지 계속 입을 벙긋입니다)

[8] sealScene 안의 end 함수에서
 const end=()=>{liveTalk(root,false);say.textContent=line;seal.classList.add('go');try{navigator.vibrate&&navigator.vibrate(60)}catch(e){}LIVE.t.push(setTimeout(()=>msg.classList.add('on'),450))};
을 아래처럼 happy(4200) 한 마디만 추가:
 const end=()=>{liveTalk(root,false);say.textContent=line;seal.classList.add('go');if(LIVE.ctl)LIVE.ctl.happy(4200);try{navigator.vibrate&&navigator.vibrate(60)}catch(e){}LIVE.t.push(setTimeout(()=>msg.classList.add('on'),450))};
(인장이 찍히는 순간 4.2초 동안 기쁨 눈웃음 + 금빛 아이들이 밝아짐)

[9] TALK(친밀도 대화) 아바타도 움직이게 — 세 곳을 고침:
 9-a. `function goalOk(T,id,key){...}` 바로 아래에 한 줄 추가:
const tkAv=(g,cls)=>window.SinrokMotion&&SRM_EXPR.includes(g.id)?`<span class="tk-av ${cls||''}"><span class="srm-host" data-sinrok-motion="${g.id}" data-particles="0" data-autoblink="0" data-alt="${esc(g.name)}"></span></span>`:pic(g);
 9-b. drawTalk 안에서
   · `<div class="tkHead">${pic(g)}<div class="who">` → `<div class="tkHead">${tkAv(g,'tk-av--lg')}<div class="who">`
   · `<div class="bub">${pic(g)}<p>` (두 군데: m.w==='g' 와 m.w==='w') → `<div class="bub">${tkAv(g,'tk-av--sm')}<p>`
 9-c. drawTalk 끝부분
   `const lg=$('#tlog');if(lg)lg.scrollTop=lg.scrollHeight;`
   바로 아래에 한 줄 추가:
   if(window.SinrokMotion)SinrokMotion.autoMount($('#talk'));

[10] talkTo 끝부분
 if(TK){drawTalk();setTimeout(checkUp,500)}
을 아래로 교체 (신이 답할 때 아바타가 입을 벙긋):
 if(TK){drawTalk();const srmAv=SinrokMotion.get($('#talk .tkHead [data-sinrok-motion]'));if(srmAv)srmAv.speak(a?a.reply:r.t);setTimeout(checkUp,500)}

═══════════════════════════════════════════
B. design.html (루트) — 만남 화면 시안 속 캐릭터
═══════════════════════════════════════════

[1] </head> 바로 위에 한 줄 추가:
<link rel="stylesheet" href="night-updates/characters-v2/sinrok-motion.css">

[2] 만남 화면의 meet-pic 블록을 찾아:
<div class="meet-pic"><div class="rig" id="rig"><img id="rigImg" src="제주신록 시연 앱 2차/img/baekjutto.webp" alt="백주또"><i class="lid l"></i><i class="lid r"></i><i class="mouth" id="mouth"></i></div><div class="fx" id="fx"></div><span class="ai">AI 생성 그림</span></div>
아래로 교체:
<div class="meet-pic"><div class="srm-host" data-sinrok-motion="baekjutto" data-alt="백주또"></div><span class="ai">AI 생성 그림</span></div>

[3] 파일 맨 끝의 <script> … </script> 블록 전체(리그 눈깜빡임·입·fx 를 직접 그리던 IIFE)를 아래로 교체:
<script src="night-updates/characters-v2/sinrok-motion.js"></script>
<script>
(()=>{
  const c = SinrokMotion.autoMount(document).find(x=>x.god==='baekjutto');
  const sayT=document.getElementById('sayT'), seal=document.getElementById('seal'), toast=document.getElementById('toast'), btn=document.getElementById('readBtn');
  const LINE='"자손 신들 보내 주어 고맙구나. 이제 너희 여행길도 함께 살펴 주마."';
  let run=0;
  function done(id){setTimeout(()=>{if(id!==run)return;seal.classList.add('go');if(c)c.happy(3600);setTimeout(()=>toast.classList.add('on'),450);setTimeout(()=>{if(id===run)scene(false)},9000)},600)}
  function scene(voice){
    const id=++run; seal.classList.remove('go'); toast.classList.remove('on'); sayT.textContent='';
    if(c)c.speak();
    let i=0;
    if(voice&&'speechSynthesis' in window){
      speechSynthesis.cancel(); const u=new SpeechSynthesisUtterance(LINE.replace(/"/g,'')); u.lang='ko-KR'; u.rate=.9;
      u.onend=()=>{if(id===run){if(c)c.stopTalking();sayT.textContent=LINE;done(id)}}; speechSynthesis.speak(u);
      const tt=setInterval(()=>{if(id!==run)return clearInterval(tt);sayT.textContent=LINE.slice(0,++i);if(i>=LINE.length)clearInterval(tt)},115); return;
    }
    const t=setInterval(()=>{if(id!==run)return clearInterval(t);sayT.textContent=LINE.slice(0,++i);
      if(i>=LINE.length){clearInterval(t);if(c)c.stopTalking();done(id)}},85);
  }
  btn.onclick=()=>scene(true);
  if(c&&c.still){sayT.textContent=LINE;seal.classList.add('go');toast.classList.add('on')}else{setTimeout(()=>scene(false),800)}
})();
</script>

═══════════════════════════════════════════
C. 확인해 줘 (검증)
═══════════════════════════════════════════
1. 로컬 서버로 「제주신록 시연 앱 3차/index.html」을 열어 콘솔 오류가 0인지 확인
   (config.js 없음 404 는 원래 있던 것이라 상관없음).
2. 지도에서 백주또(송당 본향당) 만남을 열면:
   - 옛 그림 대신 투명 배경 수묵담채 백주또가 뜨고, 숨 쉬듯 움직이며 붉은 실·금빛 불티가 떠오름
   - 2.6~5.6초마다 눈을 깜빡임 (깜빡임 프레임 전환)
   - '이야기' 단계에서 인장 씬이 돌면 입이 벙긋하다가, 인장이 '꽝' 찍히는 순간 기쁨 눈웃음으로 4.2초 바뀜
3. 신록 책 → 백주또와 이야기(TALK)를 열면 헤더 아바타와 말풍선 아바타가 움직이고,
   질문(추천 질문 포함)을 누르면 백주또가 답할 때 아바타가 입을 벙긋임.
4. 다른 신(영등할망 등)과 삼승할망은 예전 방식 그대로 동작하는지 확인.
5. design.html 을 열면 만남 화면 아치 안에 백주또가 떠 있고, 0.8초 뒤 말하며 인장 → 기쁨 표정까지 재생됨.
6. prefers-reduced-motion 을 켠 브라우저에서는 모든 움직임이 멈춘 정지 그림 1장으로 보여야 함.

※ 고치다 문제가 생기면 git checkout -- "제주신록 시연 앱 3차/index.html" design.html 로 되돌리면 됩니다.
````

---

## 참고 — 이 프롬프트를 시연 앱 3차 사본에 그대로 적용해 검증한 결과 (2026-12-18)

`제주신록 시연 앱 3차` 폴더를 사본으로 떠서 위 A 단계를 그대로 적용하고 Chromium(Playwright)으로 확인함.

| 확인 | 결과 |
|---|---|
| head 연결(수정 1·2) | `SinrokMotion.VERSION 2.0.0`, 기본 경로 `../night-updates/characters-v2/frames/` 자동 인식 |
| 만남 화면(백주또) | `.srm` 마운트, `base/blink/talk/happy` 4프레임 로드(864px), 파티클 19개 + 붉은 실 SVG 1개 |
| 인장 씬 | 타이핑 4.4초 뒤 `is-happy` 켜짐 + 인장 `go` + 대사 완료 확인 |
| 삼승할망(같은 경로) | 4프레임 로드, 꽃잎 파티클 정상 |
| TALK(백주또) | 헤더 아바타 1 + 말풍선 아바타 1 마운트, 질문 클릭 후 `is-talking` 켜짐 |
| 기존 신(영등할망) | 옛 `.rig img` 경로 그대로 — 회귀 없음 |
| 콘솔 오류 | 0건 (원래 있던 `config.js` 404 1건만 남음) |
| design.html | `.meet-pic .srm` 마운트, 4프레임·파티클·붉은 실 로드, '읽어 주기' 클릭 시 `is-talking` |

## 되돌리기

- 코드: `git checkout -- "제주신록 시연 앱 3차/index.html" design.html`
- 파일: `night-updates/characters-v2/` 폴더 삭제 (기존 파일은 건드리지 않았으므로 그걸로 끝)
