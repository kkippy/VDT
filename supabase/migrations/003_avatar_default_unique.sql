create unique index if not exists uniq_avatars_one_default_per_user
on public.avatars(user_id)
where is_default = true;
