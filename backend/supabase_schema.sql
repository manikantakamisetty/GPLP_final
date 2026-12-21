-- PlacementPro Supabase Schema (with pgvector per-user embeddings)
-- Run this in your Supabase SQL Editor

create extension if not exists vector;

create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  full_name text not null,
  password_hash text not null,
  role text check (role in ('beginner', 'veteran')),
  domains text[] default '{}',
  credits integer default 0,
  project_credits integer default 0,
  collaboration_credits integer default 0,
  quiz_credits integer default 0,
  domain_credits jsonb default '{}'::jsonb,
  user_state jsonb default '{}'::jsonb,
  created_at timestamptz default now()
);

alter table public.profiles add column if not exists user_state jsonb default '{}'::jsonb;

create table if not exists public.rag_documents (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  content text not null,
  domain text default 'general',
  created_at timestamptz default now()
);

-- Per-user unique embeddings for Profile details, Chat history, and Knowledge
create table if not exists public.user_embeddings (
  id uuid primary key default gen_random_uuid(),
  user_email text not null,
  doc_type text not null check (doc_type in ('profile', 'chat', 'knowledge')),
  title text not null,
  content text not null,
  domain text default 'general',
  embedding vector(1536),
  created_at timestamptz default now()
);

create index if not exists idx_user_embeddings_email on public.user_embeddings (user_email);

-- Cosine similarity search scoped to a specific user (plus global knowledge)
create or replace function public.match_user_embeddings(
  query_embedding vector(1536),
  match_user_email text,
  match_count int default 5
)
returns table (
  id uuid,
  user_email text,
  doc_type text,
  title text,
  content text,
  domain text,
  similarity float
)
language sql stable
as $$
  select
    ue.id,
    ue.user_email,
    ue.doc_type,
    ue.title,
    ue.content,
    ue.domain,
    1 - (ue.embedding <=> query_embedding) as similarity
  from public.user_embeddings ue
  where ue.user_email = match_user_email or ue.user_email = 'global'
  order by ue.embedding <=> query_embedding
  limit match_count;
$$;

-- Grant access for backend anon key (remove or tighten if switching to service_role + RLS)
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.profiles to anon, authenticated;
grant select, insert, update, delete on public.rag_documents to anon, authenticated;
grant select, insert, update, delete on public.user_embeddings to anon, authenticated;
grant execute on function public.match_user_embeddings(vector, text, int) to anon, authenticated;

-- If RLS was enabled in Supabase Dashboard while using the anon key, disable RLS (or switch SUPABASE_KEY to service_role):
alter table public.profiles disable row level security;
alter table public.rag_documents disable row level security;
alter table public.user_embeddings disable row level security;
