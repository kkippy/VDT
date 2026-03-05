create extension if not exists "pgcrypto";

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table if not exists public.avatars (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  name varchar(100) not null,
  base_model varchar(50) not null,
  parameters jsonb not null default '{}'::jsonb,
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_avatars_user_id on public.avatars(user_id);
create index if not exists idx_avatars_default on public.avatars(is_default) where is_default = true;

drop trigger if exists avatars_set_updated_at on public.avatars;
create trigger avatars_set_updated_at
before update on public.avatars
for each row
execute function public.set_updated_at();

create table if not exists public.try_on_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  avatar_id uuid not null references public.avatars(id) on delete cascade,
  item_type varchar(50) not null,
  item_image_url text not null,
  result_data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_try_on_history_user_id on public.try_on_history(user_id);
create index if not exists idx_try_on_history_avatar_id on public.try_on_history(avatar_id);
create index if not exists idx_try_on_history_created_at on public.try_on_history(created_at desc);

alter table public.avatars enable row level security;
alter table public.try_on_history enable row level security;

drop policy if exists avatars_select_own on public.avatars;
drop policy if exists avatars_insert_own on public.avatars;
drop policy if exists avatars_update_own on public.avatars;
drop policy if exists avatars_delete_own on public.avatars;

create policy avatars_select_own on public.avatars
for select
to authenticated
using (user_id = auth.uid());

create policy avatars_insert_own on public.avatars
for insert
to authenticated
with check (user_id = auth.uid());

create policy avatars_update_own on public.avatars
for update
to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());

create policy avatars_delete_own on public.avatars
for delete
to authenticated
using (user_id = auth.uid());

drop policy if exists try_on_select_own on public.try_on_history;
drop policy if exists try_on_insert_own on public.try_on_history;
drop policy if exists try_on_delete_own on public.try_on_history;

create policy try_on_select_own on public.try_on_history
for select
to authenticated
using (user_id = auth.uid());

create policy try_on_insert_own on public.try_on_history
for insert
to authenticated
with check (
  user_id = auth.uid()
  and exists (
    select 1
    from public.avatars a
    where a.id = avatar_id and a.user_id = auth.uid()
  )
);

create policy try_on_delete_own on public.try_on_history
for delete
to authenticated
using (user_id = auth.uid());

grant usage on schema public to anon;
grant usage on schema public to authenticated;

grant select on public.avatars to anon;
grant select, insert, update, delete on public.avatars to authenticated;

grant select on public.try_on_history to anon;
grant select, insert, update, delete on public.try_on_history to authenticated;

insert into storage.buckets (id, name, public)
values ('tryon-items', 'tryon-items', true)
on conflict (id) do update set public = true;

drop policy if exists tryon_items_select on storage.objects;
drop policy if exists tryon_items_insert on storage.objects;
drop policy if exists tryon_items_update on storage.objects;
drop policy if exists tryon_items_delete on storage.objects;

create policy tryon_items_select on storage.objects
for select
to authenticated
using (bucket_id = 'tryon-items');

create policy tryon_items_insert on storage.objects
for insert
to authenticated
with check (bucket_id = 'tryon-items');

create policy tryon_items_update on storage.objects
for update
to authenticated
using (bucket_id = 'tryon-items' and owner = auth.uid())
with check (bucket_id = 'tryon-items' and owner = auth.uid());

create policy tryon_items_delete on storage.objects
for delete
to authenticated
using (bucket_id = 'tryon-items' and owner = auth.uid());

