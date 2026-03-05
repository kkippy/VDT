alter table public.try_on_history
add column if not exists status text not null default 'pending' check (status in ('pending', 'running', 'done', 'failed'));

alter table public.try_on_history
add column if not exists result_image_url text;

alter table public.try_on_history
add column if not exists error_message text;

alter table public.try_on_history
add column if not exists started_at timestamptz;

alter table public.try_on_history
add column if not exists finished_at timestamptz;

alter table public.try_on_history
add column if not exists updated_at timestamptz not null default now();

drop trigger if exists try_on_history_set_updated_at on public.try_on_history;
create trigger try_on_history_set_updated_at
before update on public.try_on_history
for each row
execute function public.set_updated_at();

create index if not exists idx_try_on_history_status on public.try_on_history(status);
create index if not exists idx_try_on_history_updated_at on public.try_on_history(updated_at desc);

update public.try_on_history
set
  status = 'done',
  result_image_url = coalesce(result_image_url, item_image_url),
  started_at = coalesce(started_at, created_at),
  finished_at = coalesce(finished_at, created_at)
where (result_data->>'status') = 'uploaded' and status = 'pending';

drop policy if exists try_on_update_own on public.try_on_history;
create policy try_on_update_own on public.try_on_history
for update
to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());
