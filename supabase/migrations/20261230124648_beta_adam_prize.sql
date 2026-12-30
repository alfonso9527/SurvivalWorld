-- 讀到同一個角色的雲端收據才核銷。死亡後不把獎勵轉給下一位角色。
create function sw_internal.adam_prize(owner_id uuid) returns jsonb
language plpgsql security invoker set search_path='' as $$
declare
  d jsonb;
  prize jsonb;
begin
  if not exists(select from sw_internal.adam_prizes where uid=owner_id and not claimed) then return null;end if;
  select p.payload::jsonb->'state' into d from sw_internal.players p where p.uid=owner_id;
  update sw_internal.adam_prizes set claimed=true where uid=owner_id and not claimed and
    (cycle::text=d#>>'{elevator,adamReceipt}' or hero::text<>d#>>'{hero,id}' or d->>'dead'='true');
  select jsonb_build_array(cycle,hero,place,won) into prize from sw_internal.adam_prizes
    where uid=owner_id and not claimed order by cycle limit 1;
  return prize;
end $$;
revoke all on function sw_internal.adam_prize(uuid) from public,anon,authenticated,service_role;
