-- Herpetoria private cloud workspace. Run once in the Supabase SQL Editor.
-- This schema stores one private workspace per authenticated user.
create table if not exists public.herpetoria_workspaces (
  user_id uuid primary key references auth.users(id) on delete cascade,
  observations jsonb not null default '[]'::jsonb,
  projects jsonb not null default '[]'::jsonb,
  settings jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.herpetoria_workspaces enable row level security;
revoke all on public.herpetoria_workspaces from public, anon;
grant select, insert, update, delete on public.herpetoria_workspaces to authenticated;

drop policy if exists "Users can read their own Herpetoria workspace" on public.herpetoria_workspaces;
create policy "Users can read their own Herpetoria workspace" on public.herpetoria_workspaces for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "Users can create their own Herpetoria workspace" on public.herpetoria_workspaces;
create policy "Users can create their own Herpetoria workspace" on public.herpetoria_workspaces for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "Users can update their own Herpetoria workspace" on public.herpetoria_workspaces;
create policy "Users can update their own Herpetoria workspace" on public.herpetoria_workspaces for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop policy if exists "Users can delete their own Herpetoria workspace" on public.herpetoria_workspaces;
create policy "Users can delete their own Herpetoria workspace" on public.herpetoria_workspaces for delete to authenticated using ((select auth.uid()) = user_id);

-- Private photo storage. Objects live under <auth-user-id>/<record-id>/<index>-<filename>.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('herpetoria-private', 'herpetoria-private', false, 10485760, array['image/jpeg','image/png','image/webp','image/gif','image/heic','image/heif']::text[])
on conflict (id) do update set public = false, file_size_limit = 10485760, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Users can read their own Herpetoria photos" on storage.objects;
create policy "Users can read their own Herpetoria photos" on storage.objects for select to authenticated using (bucket_id = 'herpetoria-private' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "Users can upload their own Herpetoria photos" on storage.objects;
create policy "Users can upload their own Herpetoria photos" on storage.objects for insert to authenticated with check (bucket_id = 'herpetoria-private' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "Users can update their own Herpetoria photos" on storage.objects;
create policy "Users can update their own Herpetoria photos" on storage.objects for update to authenticated using (bucket_id = 'herpetoria-private' and (storage.foldername(name))[1] = (select auth.uid())::text) with check (bucket_id = 'herpetoria-private' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "Users can delete their own Herpetoria photos" on storage.objects;
create policy "Users can delete their own Herpetoria photos" on storage.objects for delete to authenticated using (bucket_id = 'herpetoria-private' and (storage.foldername(name))[1] = (select auth.uid())::text);
