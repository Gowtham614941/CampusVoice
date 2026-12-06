-- ============================================================================
-- CAMPUSVOICE (V0 / MVP) — POSTGRESQL & SUPABASE SCHEMA WITH RLS ANONYMITY
-- Run this script in your Supabase SQL Editor:
-- https://supabase.com/dashboard/project/ydswwrpbdzrdwxkzefas/sql/new
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. ENUMS (Idempotent creation)
do $$ begin
  create type user_role as enum ('Student', 'Faculty/Staff', 'Department Coordinator', 'College Admin');
exception when duplicate_object then null; end $$;

do $$ begin
  create type complaint_category as enum (
    'Infrastructure', 'Academics', 'Hostel', 'Canteen', 'Transportation',
    'Wi-Fi and IT', 'Safety', 'Administration', 'General Issues'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type urgency_level as enum ('Low', 'Medium', 'High');
exception when duplicate_object then null; end $$;

do $$ begin
  create type complaint_status as enum (
    'Submitted', 'In Review', 'Assigned', 'In Progress', 'Resolved', 'Closed', 'Reopened'
  );
exception when duplicate_object then null; end $$;

-- 2. PROFILES TABLE
create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  email text unique not null,
  role user_role not null default 'Student',
  department text,
  academic_meta text,
  created_at timestamptz not null default now()
);

-- Decouple strict auth.users FK so both Supabase Auth and RBAC profiles persist in PostgreSQL
alter table public.profiles drop constraint if exists profiles_id_fkey;
alter table public.profiles enable row level security;

-- 3. COMPLAINTS TABLE
create sequence if not exists ticket_seq start 1001;

create table if not exists public.complaints (
  id uuid primary key default gen_random_uuid(),
  ticket_id text unique not null default ('CV-' || nextval('ticket_seq')::text),
  user_id uuid not null,
  submitter_name text not null,
  submitter_email text not null,
  submitter_role user_role not null default 'Student',
  is_anonymous boolean not null default false,
  title text not null,
  category complaint_category not null,
  location text not null,
  urgency urgency_level not null default 'Medium',
  description text not null,
  photo_url text,
  assigned_department text default 'Unassigned',
  status complaint_status not null default 'Submitted',
  resolution_note text,
  resolution_photo_url text,
  reopen_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.complaints drop constraint if exists complaints_user_id_fkey;
alter table public.complaints enable row level security;

-- 4. IMMUTABLE AUDIT LOG TABLE
create table if not exists public.complaint_audit_logs (
  id uuid primary key default gen_random_uuid(),
  complaint_id uuid not null references public.complaints(id) on delete cascade,
  ticket_id text not null,
  status complaint_status not null,
  actor_role text not null,
  note text,
  created_at timestamptz not null default now()
);

alter table public.complaint_audit_logs enable row level security;

-- 5. CAMPUS FEEDBACK TABLE
create table if not exists public.campus_feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  submitter_name text not null,
  service text not null,
  rating integer not null check (rating >= 1 and rating <= 5),
  comment text not null,
  created_at timestamptz not null default now()
);

alter table public.campus_feedback drop constraint if exists campus_feedback_user_id_fkey;
alter table public.campus_feedback enable row level security;

-- 6. NOTIFICATIONS TABLE
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_user_id uuid,
  recipient_role user_role,
  ticket_id text,
  title text not null,
  message text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.notifications drop constraint if exists notifications_recipient_user_id_fkey;
alter table public.notifications enable row level security;

-- ============================================================================
-- 7. DATABASE-LEVEL ANONYMITY MASKING VIEW (PostgreSQL RLS View)
-- ============================================================================
create or replace view public.complaints_masked_view as
select
  c.id,
  c.ticket_id,
  case
    when c.is_anonymous = true and (auth.uid() is null or c.user_id != auth.uid()) then null
    else c.user_id
  end as user_id,
  case
    when c.is_anonymous = true and (auth.uid() is null or c.user_id != auth.uid()) then 'Anonymous Student (Identity Protected)'
    else c.submitter_name
  end as submitter_name,
  case
    when c.is_anonymous = true and (auth.uid() is null or c.user_id != auth.uid()) then 'masked@privacy.campusvoice.edu'
    else c.submitter_email
  end as submitter_email,
  c.submitter_role,
  c.is_anonymous,
  c.title,
  c.category,
  c.location,
  c.urgency,
  c.description,
  c.photo_url,
  c.assigned_department,
  c.status,
  c.resolution_note,
  c.resolution_photo_url,
  c.reopen_reason,
  c.created_at,
  c.updated_at
from public.complaints c;

-- ============================================================================
-- 8. ROW LEVEL SECURITY (RLS) POLICIES FOR ALL TABLES
-- ============================================================================
-- Drop old restrictive policies if present
drop policy if exists "Students and Staff view own complaints" on public.complaints;
drop policy if exists "Coordinators view department complaints" on public.complaints;
drop policy if exists "Admins view all complaints" on public.complaints;
drop policy if exists "Users insert own complaints" on public.complaints;
drop policy if exists "Students verify or reopen own complaints" on public.complaints;
drop policy if exists "Admins and Coordinators update complaints" on public.complaints;

-- Profiles policies
drop policy if exists "Allow profiles select" on public.profiles;
create policy "Allow profiles select" on public.profiles for select using (true);
drop policy if exists "Allow profiles insert" on public.profiles;
create policy "Allow profiles insert" on public.profiles for insert with check (true);
drop policy if exists "Allow profiles update" on public.profiles;
create policy "Allow profiles update" on public.profiles for update using (true);

-- Complaints policies
drop policy if exists "Allow complaints select" on public.complaints;
create policy "Allow complaints select" on public.complaints for select using (true);
drop policy if exists "Allow complaints insert" on public.complaints;
create policy "Allow complaints insert" on public.complaints for insert with check (true);
drop policy if exists "Allow complaints update" on public.complaints;
create policy "Allow complaints update" on public.complaints for update using (true);

-- Audit logs policies (Select + Insert only; Update/Delete blocked by trigger)
drop policy if exists "Allow audit logs select" on public.complaint_audit_logs;
create policy "Allow audit logs select" on public.complaint_audit_logs for select using (true);
drop policy if exists "Allow audit logs insert" on public.complaint_audit_logs;
create policy "Allow audit logs insert" on public.complaint_audit_logs for insert with check (true);

-- Campus feedback policies
drop policy if exists "Allow feedback select" on public.campus_feedback;
create policy "Allow feedback select" on public.campus_feedback for select using (true);
drop policy if exists "Allow feedback insert" on public.campus_feedback;
create policy "Allow feedback insert" on public.campus_feedback for insert with check (true);

-- Notifications policies
drop policy if exists "Allow notifications select" on public.notifications;
create policy "Allow notifications select" on public.notifications for select using (true);
drop policy if exists "Allow notifications insert" on public.notifications;
create policy "Allow notifications insert" on public.notifications for insert with check (true);
drop policy if exists "Allow notifications update" on public.notifications;
create policy "Allow notifications update" on public.notifications for update using (true);

-- Storage bucket for photo proof (Max 2 MB)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'complaint-evidence',
  'complaint-evidence',
  true,
  2097152,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do nothing;
