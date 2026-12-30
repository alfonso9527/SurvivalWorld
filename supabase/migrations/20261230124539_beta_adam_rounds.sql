-- 依輪次隔離貢獻資料，已領獎勵保留收據。舊場次只能讀到該輪結算，不會進入新榜。
alter table sw_internal.adam_scores add column cycle bigint not null default 1;
alter table sw_internal.adam_prizes add column claimed boolean not null default false;
alter table sw_internal.adam_players add column revision bigint not null default 0;
create index adam_pending on sw_internal.adam_prizes(uid,cycle) where not claimed;
