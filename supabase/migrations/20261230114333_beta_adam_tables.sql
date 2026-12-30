-- 全服唯一的亞當。重生與脫戰使用伺服器毫秒，戰鬥時鐘僅用於移動與招式。
create table sw_internal.adam_world(
  singleton boolean primary key default true check(singleton),
  cycle bigint not null default 1, hp bigint not null default 300000000 check(hp between 0 and 300000000),
  last_ms bigint not null default 0, revive bigint not null default 0, first_num bigint, killer bigint,
  x double precision not null default 1030, stamp bigint not null default 0,
  combat bigint not null default 0, due bigint not null default 2300, turn int not null default 0,
  stage int not null default 0, move jsonb, active boolean not null default false,
  check((hp=0)=(revive>0))
);
insert into sw_internal.adam_world default values;
create unlogged table sw_internal.adam_players(
  uid uuid primary key references sw_internal.players(uid) on delete cascade,
  num bigint not null, hero bigint not null, page uuid not null, visit uuid not null,
  seq bigint not null, seen bigint not null, job int not null, rank int not null, style jsonb not null,
  pose jsonb not null, attacking boolean not null default false, speed int not null default 100
);
create index adam_recent on sw_internal.adam_players(seen);
create table sw_internal.adam_scores(
  num bigint primary key, uid uuid not null references sw_internal.players(uid) on delete cascade,
  hero bigint not null, damage bigint not null check(damage>0)
);
create index adam_scoring_uid on sw_internal.adam_scores(uid);
create table sw_internal.adam_prizes(
  uid uuid references sw_internal.players(uid) on delete cascade,
  cycle bigint, hero bigint not null, place int not null, won boolean not null, primary key(uid,cycle)
);
alter table sw_internal.adam_world enable row level security;
alter table sw_internal.adam_players enable row level security;
alter table sw_internal.adam_scores enable row level security;
alter table sw_internal.adam_prizes enable row level security;
revoke all on sw_internal.adam_world,sw_internal.adam_players,sw_internal.adam_scores,sw_internal.adam_prizes
  from public,anon,authenticated,service_role;

