-- PlacementPro Supabase Schema
-- Run this in your Supabase SQL Editor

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
  created_at timestamptz default now()
);

create table if not exists public.rag_documents (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  content text not null,
  domain text default 'general',
  created_at timestamptz default now()
);
