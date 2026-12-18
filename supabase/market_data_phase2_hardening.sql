-- ============================================================================
-- TIAKI_LEARN — Phase 2 Stock Market Data Pipeline Hardening Migration
-- Additive migration ONLY. Safely extends Phase 1 tables without modifying or
-- damaging Mode 1, Mode 2, Mutual Funds, Learning Centre, or AI Tutor tables.
-- ============================================================================

-- 1. Extend market_provider_configs with licensing, display & retention checks
--    (NEVER store API keys, tokens, or secrets in this table)
alter table if exists public.market_provider_configs
  add column if not exists provider_name text,
  add column if not exists multi_user_display_permitted boolean not null default false,
  add column if not exists retention_caching_permitted boolean not null default false,
  add column if not exists readiness_status text not null default 'disabled_awaiting_permission'
    check (readiness_status in ('active_sample_only', 'disabled_awaiting_permission', 'ready_pending_adapter', 'misconfigured')),
  add column if not exists last_readiness_checked_at timestamptz;

-- Enforce fail-closed check on multi-user display and retention flags for external providers
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'chk_external_provider_full_permissions'
  ) then
    alter table public.market_provider_configs
      add constraint chk_external_provider_full_permissions
      check (
        adapter_kind = 'sample_development'
        or (
          is_enabled = false
          or (
            written_permission_verified = true
            and multi_user_display_permitted = true
            and retention_caching_permitted = true
            and min_lag_days >= 30
          )
        )
      );
  end if;
end $$;

-- 2. Extend market_data_ingestion_logs with job tracking, retries & quality metrics
alter table if exists public.market_data_ingestion_logs
  add column if not exists job_id text,
  add column if not exists attempt_count integer not null default 1 check (attempt_count >= 1),
  add column if not exists quality_warnings_count integer not null default 0 check (quality_warnings_count >= 0),
  add column if not exists error_code text,
  add column if not exists quality_report_json jsonb not null default '{}'::jsonb;

create index if not exists idx_market_ohlcv_source_date
  on public.market_ohlcv_records (data_source_kind, original_exchange_date desc);

create index if not exists idx_market_ingestion_logs_status_created
  on public.market_data_ingestion_logs (status, created_at desc);

-- 3. Authorised Admin Directory (Server / Service-Role checked)
create table if not exists public.app_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  granted_at timestamptz not null default now()
);

-- 4. Server-only Admin Bootstrap Claim Hash (used ONLY when env admin secrets are unset)
create table if not exists public.market_admin_auth_state (
  config_key text primary key default 'primary',
  passcode_hash text not null,
  claimed_by text,
  claimed_at timestamptz not null default now()
);

-- Ensure RLS is enabled on all market data and admin tables
alter table if exists public.market_instruments enable row level security;
alter table if exists public.market_ohlcv_records enable row level security;
alter table if exists public.market_provider_configs enable row level security;
alter table if exists public.market_data_ingestion_logs enable row level security;
alter table if exists public.market_data_source_status enable row level security;
alter table public.app_admins enable row level security;
alter table public.market_admin_auth_state enable row level security;

-- 5. Defense-in-depth privilege hardening
-- Ordinary anon/authenticated users:
--   - Read-only on instruments, delayed OHLCV, and public source status
--   - ZERO write privileges on any market data table
--   - ZERO read or write privileges on provider configs, ingestion logs, or admin tables
revoke insert, update, delete on public.market_instruments from anon, authenticated;
revoke insert, update, delete on public.market_ohlcv_records from anon, authenticated;
revoke insert, update, delete on public.market_data_source_status from anon, authenticated;

revoke all on public.market_provider_configs from anon, authenticated;
revoke all on public.market_data_ingestion_logs from anon, authenticated;
revoke all on public.app_admins from anon, authenticated;
revoke all on public.market_admin_auth_state from anon, authenticated;

grant select on public.market_instruments to anon, authenticated;
grant select on public.market_ohlcv_records to anon, authenticated;
grant select on public.market_data_source_status to anon, authenticated;
