/* 제주신록 가입 · 로그인 · 내 기록 — Supabase 연결부 (라이브러리 없이 fetch만 씀)
 *
 *  화면(index.html)  →  SinrokDB.signup/login/getState/putState/addRecord/listRecords/getRecord/delRecord/delAll
 *                    →  Supabase Auth(/auth/v1) · Data API(/rest/v1)
 *
 *  - 아이디는 '<아이디>@users.jeju-sinrok.app' 주소로 바꿔 Supabase Auth에 넘깁니다(메일은 보내지 않음).
 *    비밀번호는 Supabase Auth가 bcrypt 해시로 저장하고, 이 파일과 화면은 원문을 어디에도 남기지 않습니다.
 *  - 로그인한 사람만 로그인 표(토큰)를 브라우저 localStorage('sinrok-sb-session')에 둡니다. 새로고침해도 이어서 하려고요.
 *    '로그인 없이 쓰기'는 아무것도 쓰지 않습니다.
 *  - 남의 기록을 막는 일은 Supabase의 RLS 규칙이 합니다(supabase/schema.sql). 이 파일의 확인은 편의일 뿐입니다.
 */
(function () {
  'use strict';
  var C = window.SINROK_SUPABASE || {};
  var URL = (C.url || '').replace(/\/+$/, ''), KEY = C.key || '';
  var DOMAIN = 'users.jeju-sinrok.app', LS = 'sinrok-sb-session';

  /* 공개용 키만 받기: secret 키나 service_role JWT가 들어오면 연결하지 않음 */
  function isSecret(k) {
    if (/^sb_secret_/.test(k)) return true;
    var p = k.split('.');
    if (p.length === 3) { try { return /service_role/.test(atob(p[1].replace(/-/g, '+').replace(/_/g, '/'))); } catch (e) {} }
    return false;
  }
  var ready = !!(URL && KEY) && !isSecret(KEY);
  if (KEY && isSecret(KEY)) console.error('제주신록: 관리자용(secret/service_role) 키는 화면에 쓸 수 없어요. 공개용 키로 바꿔 주세요.');

  function E(status, msg) { var e = new Error(msg); e.status = status; return e; }
  function say(status, j) {
    var c = j && (j.error_code || j.code), m = (j && (j.msg || j.message || j.error_description || j.error)) || '';
    if (c === 'user_already_exists' || c === 'email_exists' || /already registered/i.test(m)) return '이미 있는 아이디예요';
    if (c === 'weak_password') return '비밀번호는 8자 이상으로 적어 주세요';
    if (c === 'invalid_credentials' || /invalid login/i.test(m)) return '아이디나 비밀번호가 맞지 않아요';
    if (status === 429 || /rate limit/i.test(m)) return '여러 번 시도해서 잠시 막혔어요. 조금 뒤에 다시 해 주세요';
    if (/saving new user/i.test(m)) return '아이디는 영문 소문자와 숫자 4~20자로 적어 주세요';
    if (status === 401 || status === 403) return '로그인이 필요해요';
    return m || '저장소에서 문제가 생겼어요';
  }

  function load() { try { return JSON.parse(localStorage.getItem(LS) || 'null'); } catch (e) { return null; } }
  function keep(r, loginId) {
    var s = { access_token: r.access_token, refresh_token: r.refresh_token,
      expires_at: r.expires_at || Math.floor(Date.now() / 1000) + (r.expires_in || 3600),
      user_id: r.user && r.user.id, login_id: loginId || (r.user && r.user.user_metadata && r.user.user_metadata.login_id) || '' };
    try { localStorage.setItem(LS, JSON.stringify(s)); } catch (e) {}
    return s;
  }
  function drop() { try { localStorage.removeItem(LS); } catch (e) {} }

  async function call(path, o) {
    o = o || {};
    if (!ready) throw E(0, '로그인 저장소가 연결되어 있지 않아요');
    var h = { apikey: KEY, 'Content-Type': 'application/json' };
    if (o.token) h.Authorization = 'Bearer ' + o.token;
    if (o.prefer) h.Prefer = o.prefer;
    var r;
    try { r = await fetch(URL + path, { method: o.method || 'GET', headers: h, body: o.body ? JSON.stringify(o.body) : undefined }); }
    catch (e) { throw E(0, 'Supabase에 닿지 않아요. 인터넷 연결을 확인해 주세요'); }
    var t = await r.text(), j = null; try { j = t ? JSON.parse(t) : null; } catch (e) {}
    if (!r.ok) throw E(r.status, say(r.status, j));
    return j;
  }

  /* 쓸 수 있는 로그인 표 (만료 1분 전이면 새로 받음) */
  var refreshing = null;
  async function session() {
    var s = load(); if (!s || !s.refresh_token) return null;
    if (s.expires_at - 60 > Date.now() / 1000) return s;
    if (!refreshing) refreshing = call('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: { refresh_token: s.refresh_token } })
      .then(function (r) { return keep(r, s.login_id); }, function () { drop(); return null; })
      .finally(function () { refreshing = null; });
    return refreshing;
  }
  async function authed(path, o) {
    var s = await session(); if (!s) throw E(401, '로그인이 필요해요');
    o = o || {}; o.token = s.access_token;
    try { return await call(path, o); }
    catch (e) { if (e.status === 401) drop(); throw e; }
  }
  var mail = function (id) { return id + '@' + DOMAIN; };

  window.SinrokDB = {
    ready: ready,
    /* 지금 로그인한 사람: { loginId } 또는 null */
    me: async function () {
      var s = await session(); if (!s) return null;
      try { var p = await authed('/rest/v1/profiles?select=login_id'); return p && p[0] ? { loginId: p[0].login_id } : null; }
      catch (e) { if (e.status === 401) return null; throw e; }
    },
    signup: async function (id, pw) {
      var r = await call('/auth/v1/signup', { method: 'POST', body: { email: mail(id), password: pw, data: { login_id: id } } });
      if (!r || !r.access_token) throw E(0, '가입은 됐지만 바로 로그인되지 않았어요. Supabase의 이메일 확인 설정을 꺼 주세요');
      keep(r, id); return { loginId: id };
    },
    login: async function (id, pw) {
      var r = await call('/auth/v1/token?grant_type=password', { method: 'POST', body: { email: mail(id), password: pw } });
      keep(r, id); return { loginId: id };
    },
    logout: async function () {
      var s = load(); drop();
      if (s) { try { await call('/auth/v1/logout', { method: 'POST', token: s.access_token }); } catch (e) {} }
    },
    getState: async function () {
      var r = await authed('/rest/v1/game_state?select=state'); return r && r[0] ? r[0].state : null;
    },
    putState: async function (state) {
      var s = await session(); if (!s) throw E(401, '로그인이 필요해요');
      await authed('/rest/v1/game_state?on_conflict=user_id', { method: 'POST', prefer: 'resolution=merge-duplicates,return=minimal',
        body: { user_id: s.user_id, state: state, updated_at: new Date().toISOString() } });
    },
    addRecord: async function (kind, title, detail) {
      await authed('/rest/v1/records', { method: 'POST', prefer: 'return=minimal', body: { kind: kind, title: title, detail: detail || {} } });
    },
    listRecords: async function () {
      var r = await authed('/rest/v1/records?select=id,kind,title,created_at&order=created_at.desc&limit=500');
      return (r || []).map(function (x) { return { rid: x.id, kind: x.kind, title: x.title, at: x.created_at }; });
    },
    getRecord: async function (rid) {
      var r = await authed('/rest/v1/records?select=id,kind,title,detail,created_at&id=eq.' + encodeURIComponent(rid));
      if (!r || !r[0]) throw E(404, '그 기록이 없어요');
      var x = r[0]; return { rid: x.id, kind: x.kind, title: x.title, at: x.created_at, detail: x.detail };
    },
    delRecord: async function (rid) {
      var r = await authed('/rest/v1/records?id=eq.' + encodeURIComponent(rid), { method: 'DELETE', prefer: 'return=representation' });
      if (!r || !r.length) throw E(404, '그 기록이 없어요');
    },
    /* 전체 지우기: 내 기록과 진행 상태 모두 */
    delAll: async function () {
      var s = await session(); if (!s) throw E(401, '로그인이 필요해요');
      await authed('/rest/v1/records?user_id=eq.' + s.user_id, { method: 'DELETE', prefer: 'return=minimal' });
      await authed('/rest/v1/game_state?user_id=eq.' + s.user_id, { method: 'DELETE', prefer: 'return=minimal' });
    }
  };
})();
