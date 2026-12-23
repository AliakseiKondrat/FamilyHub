-- Shared settings are saved field by field, so two phones changing different settings at once both keep their edit.
-- Same rules as src/lib/patch.ts (JSON Merge Patch): objects merge, null removes, anything else replaces.
create or replace function public.jsonb_merge_patch(target jsonb, patch jsonb) returns jsonb
language plpgsql immutable set search_path = public as $$
declare k text; v jsonb; r jsonb;
begin
  if patch is null or jsonb_typeof(patch) <> 'object' then return patch; end if;
  r := case when jsonb_typeof(target) = 'object' then target else '{}'::jsonb end;
  for k, v in select * from jsonb_each(patch) loop
    if jsonb_typeof(v) = 'null' then r := r - k;
    else r := r || jsonb_build_object(k, public.jsonb_merge_patch(r -> k, v));
    end if;
  end loop;
  return r;
end $$;

-- Runs with the caller's rights: row-level security keeps every couple to its own row. The conflict branch locks the
-- row and reads its latest version, so simultaneous patches are applied one after another.
create or replace function public.patch_settings(patch jsonb) returns void
language plpgsql security invoker set search_path = public as $$
begin
  if jsonb_typeof(patch) is distinct from 'object' then raise exception 'patch must be an object'; end if;
  insert into records as r (id, collection, data, created_by)
  values ('meta:settings', 'meta', jsonb_merge_patch('{}'::jsonb, patch), my_role())
  on conflict (household, id) do update set data = jsonb_merge_patch(r.data, patch), deleted = false;
end $$;
revoke execute on function public.jsonb_merge_patch(jsonb, jsonb) from public, anon;
grant execute on function public.jsonb_merge_patch(jsonb, jsonb) to authenticated;
revoke execute on function public.patch_settings(jsonb) from public, anon;
grant execute on function public.patch_settings(jsonb) to authenticated;

-- Only our own couple is left protected (the close couples were removed on 2026-12-23).
create or replace function public.delete_my_data() returns text
language plpgsql security definer set search_path = public as $$
declare hh text := public.my_household(); r text := public.my_role(); left_n int;
begin
  if hh is null then return 'none'; end if;
  if hh = 'h1' then raise exception 'protected household'; end if;
  delete from records where household = hh and private_to = r;
  delete from push_subscriptions where household = hh and role = r;
  delete from api_tokens where household = hh and role = r;
  delete from members where lower(email) = lower(auth.jwt() ->> 'email');
  select count(*) into left_n from members where household = hh;
  if left_n = 0 then
    delete from records where household = hh;
    delete from grants where household = hh;
    delete from invites where household = hh;
    update households set referred_by = null where referred_by = hh;
    delete from households where id = hh;
    return 'couple';
  end if;
  return 'me';
end $$;
revoke execute on function public.delete_my_data() from public, anon;
grant execute on function public.delete_my_data() to authenticated;
