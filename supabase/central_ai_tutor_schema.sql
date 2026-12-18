-- TIAKI_LEARN — Central AI Tutor Supabase Schema
-- Additive & idempotent migration: preserves all Mode 1, Mode 2 Stock, Mutual Funds, and Learning Centre tables.
-- Stores one user-scoped Central AI Tutor conversation history with strict Row Level Security.

create extension if not exists pgcrypto;

create table if not exists public.ai_tutor_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (length(trim(title)) > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.ai_tutor_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.ai_tutor_conversations (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null check (length(trim(content)) > 0),
  origin_mode text not null default 'main' check (origin_mode in ('main', 'blind', 'practice')),
  origin_section text not null default 'tutor',
  scope text not null default 'all' check (scope in ('all', 'blind', 'stocks', 'mutual-funds', 'learning', 'verification')),
  disclaimer text null,
  created_at timestamptz not null default now()
);

create index if not exists idx_ai_tutor_conversations_user_updated
  on public.ai_tutor_conversations (user_id, updated_at desc);

create index if not exists idx_ai_tutor_messages_conv_created
  on public.ai_tutor_messages (conversation_id, created_at asc);

alter table public.ai_tutor_conversations enable row level security;
alter table public.ai_tutor_messages enable row level security;

-- Conversations RLS (strictly auth.uid() = user_id)
drop policy if exists "ai_tutor_conversations_select_own" on public.ai_tutor_conversations;
create policy "ai_tutor_conversations_select_own"
  on public.ai_tutor_conversations for select
  using (auth.uid() = user_id);

drop policy if exists "ai_tutor_conversations_insert_own" on public.ai_tutor_conversations;
create policy "ai_tutor_conversations_insert_own"
  on public.ai_tutor_conversations for insert
  with check (auth.uid() = user_id);

drop policy if exists "ai_tutor_conversations_update_own" on public.ai_tutor_conversations;
create policy "ai_tutor_conversations_update_own"
  on public.ai_tutor_conversations for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "ai_tutor_conversations_delete_own" on public.ai_tutor_conversations;
create policy "ai_tutor_conversations_delete_own"
  on public.ai_tutor_conversations for delete
  using (auth.uid() = user_id);

-- Messages RLS (strictly auth.uid() = user_id AND conversation ownership)
drop policy if exists "ai_tutor_messages_select_own" on public.ai_tutor_messages;
create policy "ai_tutor_messages_select_own"
  on public.ai_tutor_messages for select
  using (auth.uid() = user_id);

drop policy if exists "ai_tutor_messages_insert_own" on public.ai_tutor_messages;
create policy "ai_tutor_messages_insert_own"
  on public.ai_tutor_messages for insert
  with check (
    auth.uid() = user_id
    and exists (
      select 1
      from public.ai_tutor_conversations c
      where c.id = conversation_id
        and c.user_id = auth.uid()
    )
  );

drop policy if exists "ai_tutor_messages_delete_own" on public.ai_tutor_messages;
create policy "ai_tutor_messages_delete_own"
  on public.ai_tutor_messages for delete
  using (auth.uid() = user_id);
