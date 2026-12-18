/* 제주신록 AI 연결부
 * 앱 화면(index.html)은 이 파일의 SinrokAI.talk() · SinrokAI.ask()만 부릅니다.
 * 답이 오지 않거나 형식이 틀리면 null을 돌려주고, 화면은 원래 쓰던 고정 문구를 보여 줍니다.
 */
(function () {
  const CFG = window.SINROK_AI || { mode: 'off' };
  const MAT = window.SINROK_MATERIALS || { gods: {}, guardians: {} };
  const BANNED = /포획|봉인|소환|신을 잡|신을 부리|신들을 잡|신들을 부리/;
  const TALK_KINDS = ['신화', '성격', '일상', '안전', '미룸'];
  const ASK_KINDS = ['길 안내', '예절', '안전', '이야기', '모름'];
  let systemText = null;

  /* 이 기능을 AI가 맡을 수 있나: 설정이 켜져 있고, 그 신의 재료가 있어야 합니다 */
  function on(feature, who) {
    if (!CFG.mode || CFG.mode === 'off') return false;
    if (!CFG.features || !CFG.features[feature]) return false;
    if (CFG.mode === 'server' && !CFG.endpoint) return false;
    if (feature === 'talk') return !!MAT.gods[who];
    if (feature === 'ask') return !!MAT.guardians[who];
    return false;
  }

  /* 고정 지시: prompts/system-prompt.md를 한 번 읽어 둡니다 */
  async function loadSystem() {
    if (systemText !== null) return systemText;
    try {
      const r = await fetch(CFG.promptFile || 'prompts/system-prompt.md', { cache: 'no-cache' });
      systemText = r.ok ? await r.text() : '';
    } catch (e) { systemText = ''; }
    return systemText;
  }

  /* 재료 거르기: 지금 친밀도보다 높은 장면은 아예 보내지 않습니다 */
  function pickMaterials(src, level) {
    const m = JSON.parse(JSON.stringify(src));
    m.scenes = (m.scenes || []).filter(s => s.lv <= level).map(s => {
      const o = { id: s.id, kid: s.kid };
      if (s.t && !s.made) o.t = s.t;
      if (s.src) o.src = s.src;
      if (s.made) o.made = true;
      if (s.variant) o.variant = true;
      return o;
    });
    if (m.titles) m.titles = Object.fromEntries(Object.entries(m.titles).filter(([lv]) => +lv <= level));
    if (m.voice && m.voice.byLevel) m.voice.now = level >= 2 ? m.voice.byLevel[2] : m.voice.byLevel[1];
    m.locked = (src.scenes || []).filter(s => s.lv > level).length;
    return m;
  }

  /* 요청 만들기 — 중계 서버로 가는 모양 (docs/AI 연결 구조.md 3장) */
  async function buildRequest(feature, who, input, context) {
    const src = feature === 'talk' ? MAT.gods[who] : MAT.guardians[who];
    const materials = {};
    materials[feature === 'talk' ? 'god' : 'guardian'] = pickMaterials(src, context.level || 1);
    return { feature, model: CFG.model || null, system: await loadSystem(), input, context, materials };
  }

  /* 보내고 받기 */
  async function send(req, onSlow) {
    const slow = setTimeout(() => onSlow && onSlow(), CFG.slowMs || 3000);
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const stop = setTimeout(() => ctrl && ctrl.abort(), CFG.timeoutMs || 8000);
    try {
      if (CFG.mode === 'mock') return await mock(req);
      const r = await fetch(CFG.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: ctrl ? ctrl.signal : undefined
      });
      if (!r.ok) return null;
      const data = await r.json();
      // 서버가 { output: "JSON 글자" }로 줘도, JSON 객체를 바로 줘도 받습니다
      return typeof data.output === 'string' ? JSON.parse(data.output) : (data.output || data);
    } catch (e) {
      return null;
    } finally {
      clearTimeout(slow); clearTimeout(stop);
    }
  }

  /* 받은 답 점검: 하나라도 어긋나면 버립니다 (화면은 고정 문구로) */
  function check(feature, a, context) {
    if (!a || typeof a.reply !== 'string') return null;
    const reply = a.reply.trim();
    if (!reply || reply.length > (CFG.maxReplyChars || 260)) return null;
    if (BANNED.test(reply)) return null;
    const kinds = feature === 'talk' ? TALK_KINDS : ASK_KINDS;
    const kind = kinds.includes(a.kind) ? a.kind : null;
    if (!kind) return null;
    const spotIds = (context.spots || []).map(s => s.id);
    const action = a.action && a.action.type === 'route' && spotIds.includes(a.action.id) ? a.action : null;
    if (feature === 'talk') {
      const keys = (context.goal && context.goal.keys) || [];
      return {
        reply, kind, action,
        source: typeof a.source === 'string' ? a.source : null,
        goal_done: Array.isArray(a.goal_done) ? a.goal_done.filter(k => keys.includes(k)) : [],
        next_topics: Array.isArray(a.next_topics) ? a.next_topics.slice(0, 3).map(String) : []
      };
    }
    return {
      reply, kind, action,
      places: Array.isArray(a.places) ? a.places.filter(p => spotIds.includes(p.id)).slice(0, 2) : [],
      caution: typeof a.caution === 'string' ? a.caution : null,
      data_note: typeof a.data_note === 'string' ? a.data_note : null,
      next_topics: Array.isArray(a.next_topics) ? a.next_topics.slice(0, 3).map(String) : []
    };
  }

  /* 점검용 가짜 답 (mode: 'mock') — 인터넷 없이 흐름만 확인합니다 */
  async function mock(req) {
    await new Promise(r => setTimeout(r, 600));
    const m = req.materials.god || req.materials.guardian;
    const sc = m.scenes[m.scenes.length - 1];
    if (req.feature === 'talk') {
      return {
        reply: `(점검용 답) ${sc ? sc.kid : m.voice.greeting}`,
        kind: sc && !sc.made ? '신화' : '성격',
        source: sc && sc.src ? sc.src : null,
        scene_ids: sc ? [sc.id] : [],
        goal_done: req.input.topic && req.context.goal ? req.context.goal.keys.filter(k => k === req.input.topic) : [],
        action: null,
        next_topics: ['가족 이야기 들려주세요']
      };
    }
    const sp = (req.context.spots || []).find(s => s.open);
    return {
      reply: `(점검용 답) ${sp ? `${sp.name}까지 ${sp.distance}, ${sp.how}이란다.` : m.voice.greeting}`,
      kind: '길 안내',
      places: sp ? [{ id: sp.id, name: sp.name, distance: sp.distance, how: sp.how }] : [],
      action: sp ? { type: 'route', id: sp.id } : null,
      caution: null,
      data_note: '점검용 가짜 답',
      next_topics: ['버스로 갈 수 있어?']
    };
  }

  /* 화면이 부르는 두 함수 */
  async function talk(godId, input, context, onSlow) {
    if (!on('talk', godId)) return null;
    const req = await buildRequest('talk', godId, input, context);
    return check('talk', await send(req, onSlow), context);
  }
  async function ask(guardianId, input, context, onSlow) {
    if (!on('ask', guardianId)) return null;
    const req = await buildRequest('ask', guardianId, input, context);
    return check('ask', await send(req, onSlow), context);
  }

  window.SinrokAI = { on, talk, ask, buildRequest, mode: () => CFG.mode || 'off' };
})();
