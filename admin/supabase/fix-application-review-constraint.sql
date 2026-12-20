-- Run this in the Supabase SQL editor.
-- 1. Removes the check constraint that blocks approving an ID application.
-- 2. Enables realtime updates for the timetable table (so the student app refreshes live).

-- Drop the existing check constraint (if present).
alter table public.id_applications
  drop constraint if exists application_review_fields;

-- Recreate a permissive version that matches the app review flow.
alter table public.id_applications
  add constraint application_review_fields check (
    status in ('pending', 'approved', 'rejected')
  );

-- Enable realtime for timetable and id_applications.
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'timetable'
  ) then
    alter publication supabase_realtime add table public.timetable;
  end if;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'id_applications'
  ) then
    alter publication supabase_realtime add table public.id_applications;
  end if;
end $$;