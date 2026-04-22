-- Rate limit events. One row per LLM-triggering request we want to throttle.
-- Kept intentionally simple: insert on every request, count over time windows
-- in the same query. Old rows are pruned by a cron or on-demand by the app.
create table if not exists rate_event (
  id bigserial primary key,
  anon_id text not null,
  kind text not null, -- 'turn' | 'explain' | 'reflect' | 'persona_generate'
  created_at timestamptz not null default now()
);

create index if not exists rate_event_anon_kind_time_idx
  on rate_event (anon_id, kind, created_at desc);

-- Opportunistic pruning: keep only the last 3 days. Fine for a free-tier
-- Postgres; feel free to tighten later or replace with a pg_cron job.
create index if not exists rate_event_created_at_idx
  on rate_event (created_at);
