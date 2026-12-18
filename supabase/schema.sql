-- 제주신록 Supabase 표 · 접근 규칙 (2026-12-18, 시연 앱 5차 로그인·내 기록)
-- Supabase 대시보드 → SQL Editor에 붙여 넣고 한 번 실행합니다. 여러 번 실행해도 되도록 if not exists / drop … if exists를 씁니다.
--
-- 가입자: Supabase Auth(auth.users)가 관리합니다. 비밀번호는 Auth가 bcrypt 해시로 저장하고 원문은 남지 않습니다.
--   앱은 아이디를 '<아이디>@users.jeju-sinrok.app' 주소로 바꿔 Auth에 넘깁니다(메일은 보내지 않음, 이메일 확인 꺼 둠).
-- 화면 코드는 공개용(publishable/anon) 키만 씁니다. 모든 표는 RLS를 켜고 '내 것만' 규칙을 둡니다.
-- 로그인하지 않은 요청(anon)에는 어떤 표도 열어 주지 않습니다.

-- ① profiles: 아이디 · 관리자 구분 (가입할 때 트리거가 한 줄 만듦, 사용자는 읽기만)
create table if not exists public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  login_id   text not null unique check (login_id ~ '^[a-z0-9]{4,20}$'),
  role       text not null default 'user' check (role in ('user', 'admin')),  -- 나중의 관리자 페이지용
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, login_id)
  values (new.id, lower(new.raw_user_meta_data ->> 'login_id'));
  return new;
end;
$$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ② game_state: 이어서 하기용 진행 상태 (한 사람당 1줄)
create table if not exists public.game_state (
  user_id    uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  state      jsonb not null check (pg_column_size(state) < 200000),
  updated_at timestamptz not null default now()
);

-- ③ records: '내 기록' 목록
create table if not exists public.records (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind       text not null check (kind in ('seal', 'quest', 'talk')),
  title      text not null check (char_length(title) between 1 and 60),
  detail     jsonb not null default '{}'::jsonb check (pg_column_size(detail) <= 4096),
  created_at timestamptz not null default now()
);
create index if not exists records_user_created on public.records (user_id, created_at desc);

-- 접근 규칙 (RLS): 로그인한 사람이 자기 줄만
alter table public.profiles   enable row level security;
alter table public.game_state enable row level security;
alter table public.records    enable row level security;

drop policy if exists "profiles: 내 줄 읽기" on public.profiles;
create policy "profiles: 내 줄 읽기" on public.profiles
  for select to authenticated using (id = (select auth.uid()));

drop policy if exists "game_state: 내 줄 읽기" on public.game_state;
drop policy if exists "game_state: 내 줄 만들기" on public.game_state;
drop policy if exists "game_state: 내 줄 고치기" on public.game_state;
drop policy if exists "game_state: 내 줄 지우기" on public.game_state;
create policy "game_state: 내 줄 읽기" on public.game_state
  for select to authenticated using (user_id = (select auth.uid()));
create policy "game_state: 내 줄 만들기" on public.game_state
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "game_state: 내 줄 고치기" on public.game_state
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "game_state: 내 줄 지우기" on public.game_state
  for delete to authenticated using (user_id = (select auth.uid()));

drop policy if exists "records: 내 것 읽기" on public.records;
drop policy if exists "records: 내 것 추가" on public.records;
drop policy if exists "records: 내 것 지우기" on public.records;
create policy "records: 내 것 읽기" on public.records
  for select to authenticated using (user_id = (select auth.uid()));
create policy "records: 내 것 추가" on public.records
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "records: 내 것 지우기" on public.records
  for delete to authenticated using (user_id = (select auth.uid()));
-- records는 고치기(update) 규칙이 없어서 아무도 고칠 수 없습니다.

-- Data API 권한: 로그인한 사람에게 필요한 동작만 (anon에는 주지 않음)
revoke all on public.profiles, public.game_state, public.records from anon, authenticated;
grant select                         on public.profiles   to authenticated;
grant select, insert, update, delete on public.game_state to authenticated;
grant select, insert, delete         on public.records    to authenticated;
