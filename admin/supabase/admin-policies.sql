-- Run this once in the Supabase SQL editor.
-- It gives admin accounts access to all applications and ID photos.
-- Students keep their existing access.

create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

-- Profiles: admins can read every profile.
drop policy if exists "Admins read all profiles" on public.profiles;
create policy "Admins read all profiles" on public.profiles
  for select to authenticated
  using (public.is_admin());

-- Applications: admins can read every application.
drop policy if exists "Admins read all id applications" on public.id_applications;
create policy "Admins read all id applications" on public.id_applications
  for select to authenticated
  using (public.is_admin());

-- Applications: admins can update every application (approve or reject).
drop policy if exists "Admins update all id applications" on public.id_applications;
create policy "Admins update all id applications" on public.id_applications
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Storage: admins can read ID photos (needed to create signed photo links).
drop policy if exists "Admins read student id photos" on storage.objects;
create policy "Admins read student id photos" on storage.objects
  for select to authenticated
  using (bucket_id = 'student-id-photos' and public.is_admin());
