-- Run this in the Supabase SQL editor.
-- 1. Adds the missing qr_value column used when approving an ID.
-- 2. Creates a timetable table that admins can edit and students can read.

alter table public.id_applications
  add column if not exists qr_value text;

create table if not exists public.timetable (
  id uuid primary key default gen_random_uuid(),
  day text not null,
  time text not null,
  end_time text not null,
  subject text not null,
  teacher text,
  room text,
  created_at timestamptz not null default now()
);

alter table public.timetable enable row level security;

-- Everyone signed in can read the timetable.
drop policy if exists "Students read timetable" on public.timetable;
create policy "Students read timetable" on public.timetable
  for select to authenticated
  using (true);

-- Admins can add lessons.
drop policy if exists "Admins insert timetable" on public.timetable;
create policy "Admins insert timetable" on public.timetable
  for insert to authenticated
  with check (public.is_admin());

-- Admins can update lessons.
drop policy if exists "Admins update timetable" on public.timetable;
create policy "Admins update timetable" on public.timetable
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Admins can delete lessons.
drop policy if exists "Admins delete timetable" on public.timetable;
create policy "Admins delete timetable" on public.timetable
  for delete to authenticated
  using (public.is_admin());
