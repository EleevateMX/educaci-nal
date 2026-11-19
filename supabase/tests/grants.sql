-- Privilegios por defecto que Supabase concede a los roles de la API.
grant select, insert, update, delete on all tables in schema public to authenticated;
grant select on all tables in schema public to anon;
revoke update on public.profiles from authenticated;
grant update (display_name) on public.profiles to authenticated;
