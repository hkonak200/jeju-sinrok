/* 제주신록 Supabase 연결 (공개용)
   - 프로젝트 주소와 publishable(공개용) 키만 둡니다. 이 키는 브라우저에 보여도 되는 키예요.
   - 표마다 RLS로 '로그인한 사람이 자기 것만' 규칙이 걸려 있어요 (저장소 supabase/schema.sql).
   - service_role · secret(sb_secret_…) 키는 여기에도, 저장소 어디에도 넣지 않습니다.
     sinrok-db.js는 그런 키가 들어오면 연결을 거부합니다. */
window.SINROK_SUPABASE = {
  url: 'https://avdaobzysptsxppracxk.supabase.co',
  key: 'sb_publishable_qjAFX86AmJ5mJ9f4YqcLGg_kNiGcObX'
};
