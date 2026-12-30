grant execute on function sw_internal.adam_request(text,jsonb) to authenticated;
create or replace function public.sw_beta(action text,args jsonb default '{}'::jsonb) returns jsonb
language sql security invoker set search_path='' as $$
  select sw_internal.adam_request(action,args)
$$;
