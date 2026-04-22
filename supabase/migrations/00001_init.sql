-- 间隔 / Jiàngé — initial schema
-- No auth in MVP: users identified by anon_id (UUID generated client-side, stored in localStorage).
-- All DB access happens server-side via service role key, so RLS is intentionally disabled here.

create extension if not exists "pgcrypto";

-- Parent persona
create table if not exists parent_persona (
  id uuid primary key default gen_random_uuid(),
  anon_id text not null,
  name text not null,
  relation text not null,
  age int not null,
  region text not null,
  profession_category text not null,
  onboarding_answers jsonb not null,
  generated_summary text not null,
  system_prompt_cache text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists parent_persona_anon_id_idx on parent_persona(anon_id);

-- Session
create table if not exists session (
  id uuid primary key default gen_random_uuid(),
  anon_id text not null,
  parent_persona_id uuid not null references parent_persona(id) on delete cascade,
  topic text not null,
  user_fear text not null,
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  status text not null default 'in_progress' check (status in ('in_progress', 'ended', 'abandoned')),
  turn_count int not null default 0
);

create index if not exists session_anon_id_idx on session(anon_id);
create index if not exists session_persona_id_idx on session(parent_persona_id);

-- Message
create table if not exists message (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references session(id) on delete cascade,
  role text not null check (role in ('user', 'parent', 'system')),
  content text not null,
  created_at timestamptz not null default now(),
  metadata jsonb not null default '{}'::jsonb
);

create index if not exists message_session_id_idx on message(session_id, created_at);

-- Feedback report
create table if not exists feedback_report (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null unique references session(id) on delete cascade,
  overall_assessment text not null,
  what_worked jsonb not null default '[]'::jsonb,
  what_to_try jsonb not null default '[]'::jsonb,
  relationship_insight text not null,
  next_suggestions jsonb not null default '[]'::jsonb,
  observation text,
  full_markdown text not null,
  created_at timestamptz not null default now()
);

-- Trigger: keep parent_persona.updated_at fresh
create or replace function set_updated_at() returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists parent_persona_set_updated_at on parent_persona;
create trigger parent_persona_set_updated_at
  before update on parent_persona
  for each row execute procedure set_updated_at();
