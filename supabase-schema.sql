-- ─────────────────────────────────────────────────────────────
--  BGM-Yuklama — markaziy baza sxemasi (ixtiyoriy)
--
--  Supabase → SQL Editor → shu faylni bir marta ishga tushiring.
--  Keyin Settings → API dan Project URL va anon key ni olib,
--  public/config.js fayliga qo'ying.
-- ─────────────────────────────────────────────────────────────

-- Foydalanuvchilar. Parol xeshi bu yerda SAQLANMAYDI —
-- u faqat foydalanuvchi qurilmasida qoladi.
create table if not exists public.users (
  id          text primary key,
  username    text not null unique,
  full_name   text not null,
  role        text not null check (role in ('sportchi','murabbiy','admin')),
  athlete_id  text,
  created_at  timestamptz not null default now(),
  device      text
);

create table if not exists public.athletes (
  id              text primary key,
  full_name       text not null,
  age             int  not null,
  level           text not null,
  group_name      text,
  weekly_base_au  int,
  srpe_ref        int,
  created_at      timestamptz not null default now()
);

create table if not exists public.sessions (
  id               text primary key,
  athlete_id       text not null,
  date             date not null,
  duration         int  not null,
  rpe              int  not null,
  avg_hr           int,
  intensity_coef   int,
  recovery         int,
  physical_load    int,
  technical_load   int,
  sleep            int,
  fatigue          int,
  technical_errors int,
  pain_flag        boolean default false,
  type             text,
  created_at       timestamptz not null default now()
);

create index if not exists sessions_athlete_date_idx
  on public.sessions (athlete_id, date);

-- ── Ruxsatlar ────────────────────────────────────────────────
-- Namoyish uchun: anon kalit bilan yozish va o'qish mumkin.
-- Ishlab chiqarishda bu siyosatlarni Supabase Auth bilan cheklang.

alter table public.users    enable row level security;
alter table public.athletes enable row level security;
alter table public.sessions enable row level security;

drop policy if exists users_rw    on public.users;
drop policy if exists athletes_rw on public.athletes;
drop policy if exists sessions_rw on public.sessions;

create policy users_rw    on public.users    for all using (true) with check (true);
create policy athletes_rw on public.athletes for all using (true) with check (true);
create policy sessions_rw on public.sessions for all using (true) with check (true);
