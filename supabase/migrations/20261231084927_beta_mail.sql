-- 管理員寄送一個批次，每位收件者有獨立已讀與領取進度。刪除帳號時清除個人收件紀錄。
create table sw_internal.mail_stock(
  id text primary key, kind text not null, item text not null, maximum int not null, extra jsonb
);
create table sw_internal.mail_batches(
  id uuid primary key, sender uuid references sw_internal.players(uid) on delete set null,
  title text not null, body text not null, gifts jsonb not null, sent_at timestamptz not null default now(),
  recipients int not null, signature bytea not null
);
create index mail_sender on sw_internal.mail_batches(sender,sent_at desc);
create table sw_internal.mail_inbox(
  number bigint generated always as identity primary key,
  uid uuid not null references sw_internal.players(uid) on delete cascade,
  batch uuid not null references sw_internal.mail_batches(id) on delete cascade,
  pending jsonb not null, read_at timestamptz, taken_at timestamptz, last_op uuid,
  unique(batch,uid)
);
create index mail_recipient on sw_internal.mail_inbox(uid,number desc);
alter table sw_internal.mail_stock enable row level security;
alter table sw_internal.mail_batches enable row level security;
alter table sw_internal.mail_inbox enable row level security;
revoke all on sw_internal.mail_stock,sw_internal.mail_batches,sw_internal.mail_inbox from public,anon,authenticated,service_role;
insert into sw_internal.mail_stock select value->>0,'coins',value->>1,(value->>2)::int,value->3 from jsonb_array_elements('[["coins","coins",999999,null]]');
insert into sw_internal.mail_stock select value->>0,'tickets',value->>1,(value->>2)::int,value->3 from jsonb_array_elements('[["tickets","tickets",999999,null]]');
insert into sw_internal.mail_stock select value->>0,'pocket',value->>1,(value->>2)::int,value->3 from jsonb_array_elements('[["kits","kits",999999,null],["antidotes","antidotes",999999,null],["reviveCards","reviveCards",999999,null],["raidCards","raidCards",999999,null],["cards","cards",999999,null],["crystals","crystals",999999,null],["dust","dust",999999,null],["passes","passes",999999,null]]');
insert into sw_internal.mail_stock select value->>0,'mountCards',value->>1,(value->>2)::int,value->3 from jsonb_array_elements('[["mountCards","mountCards",999999,null]]');
insert into sw_internal.mail_stock select value->>0,'resource',value->>1,(value->>2)::int,value->3 from jsonb_array_elements('[["food","food",999999,null],["water","water",999999,null],["wood","wood",999999,null],["herb","herb",999999,null],["gear","gear",999999,null],["gem","gem",999999,null],["roast","roast",999999,null],["stew","stew",999999,null],["soup","soup",999999,null],["omelet","omelet",999999,null],["poultry","poultry",999999,null],["grill","grill",999999,null],["chowder","chowder",999999,null],["bread","bread",999999,null],["steak","steak",999999,null],["cheese","cheese",999999,null],["noodles","noodles",999999,null],["sandwich","sandwich",999999,null],["burger","burger",999999,null],["cola","cola",999999,null],["riceball","riceball",999999,null],["hotdog","hotdog",999999,null],["juice","juice",999999,null],["sports","sports",999999,null],["noodlesCase","noodles",999999,3],["sandwichCase","sandwich",999999,3],["burgerCase","burger",999999,3],["colaCase","cola",999999,3],["riceballCase","riceball",999999,3],["hotdogCase","hotdog",999999,3],["juiceCase","juice",999999,3],["sportsCase","sports",999999,3]]');
insert into sw_internal.mail_stock select value->>0,'fresh',value->>1,(value->>2)::int,value->3 from jsonb_array_elements('[["carrot","carrot",999999,null],["egg","egg",999999,null],["chicken","chicken",999999,null],["fish","fish",999999,null],["milk","milk",999999,null],["meat","meat",999999,null]]');
insert into sw_internal.mail_stock select value->>0,'dry',value->>1,(value->>2)::int,value->3 from jsonb_array_elements('[["flour","flour",999999,null],["raw","raw",999999,null]]');
insert into sw_internal.mail_stock select value->>0,'furniture',value->>1,(value->>2)::int,value->3 from jsonb_array_elements('[["propsofa","sofa",999999,null],["propchair","chair",999999,null],["propbookcase","bookcase",999999,null],["propwardrobe","wardrobe",999999,null],["propdesk","desk",999999,null],["propplant","plant",999999,null],["propaquarium","aquarium",999999,null],["propguitar","guitar",999999,null],["propcart","cart",999999,null],["proptoolbox","toolbox",999999,null],["propsuitcase","suitcase",999999,null],["propsafe","safe",999999,null],["proprack","rack",999999,null],["proptrunk","trunk",999999,null],["propbed","bed",999999,null],["propshelf","shelf",999999,null],["propbox","box",999999,null],["proptv","tv",999999,null],["propradio","radio",999999,null],["propfan","fan",999999,null],["propcomputer","computer",999999,null],["propmicrowave","microwave",999999,null],["propcooker","cooker",999999,null],["propcooler","cooler",999999,null],["propvending","vending",999999,null],["propwasher","washer",999999,null],["propmedicine","medicine",999999,null],["propclimate","climate",999999,null],["propbattery","battery",999999,null],["propshower","shower",999999,null],["propstove","stove",999999,null],["propbarrel","barrel",999999,null],["propbench","bench",999999,null],["propgenerator","generator",999999,null],["propbeacon","beacon",999999,null],["propfridge","fridge",999999,null]]');
insert into sw_internal.mail_stock select value->>0,'gear',value->>1,(value->>2)::int,value->3 from jsonb_array_elements('[["blade","blade",1,null],["hammer","hammer",1,null],["coat","coat",1,null],["vest","vest",1,null],["boots","boots",1,null],["greaves","greaves",1,null],["grip","grip",1,null],["magnet","magnet",1,null],["focus","focus",1,null],["lens","lens",1,null],["sunring","sunring",1,null],["ruby","ruby",1,null]]');
insert into sw_internal.mail_stock select value->>0,'research',value->>1,(value->>2)::int,value->3 from jsonb_array_elements('[["research","research",999999,null]]');
insert into sw_internal.mail_stock select value->>0,'sample',value->>1,(value->>2)::int,value->3 from jsonb_array_elements('[["sample-outbreak","outbreak",999999,null],["sample-fallout","fallout",999999,null],["sample-frost","frost",999999,null],["sample-flood","flood",999999,null],["sample-dunes","dunes",999999,null]]');
insert into sw_internal.mail_stock select value->>0,'raid',value->>1,(value->>2)::int,value->3 from jsonb_array_elements('[["r0clockweapon","r0clockweapon",1,null],["r0clockbody","r0clockbody",1,null],["r0clockfeet","r0clockfeet",1,null],["r0clockhands","r0clockhands",1,null],["r0clockcharm","r0clockcharm",1,null],["r0clockring","r0clockring",1,null],["r0fangweapon","r0fangweapon",1,null],["r0fangbody","r0fangbody",1,null],["r0fangfeet","r0fangfeet",1,null],["r0fanghands","r0fanghands",1,null],["r0fangcharm","r0fangcharm",1,null],["r0fangring","r0fangring",1,null],["r0galeweapon","r0galeweapon",1,null],["r0galebody","r0galebody",1,null],["r0galefeet","r0galefeet",1,null],["r0galehands","r0galehands",1,null],["r0galecharm","r0galecharm",1,null],["r0galering","r0galering",1,null],["r0heartweapon","r0heartweapon",1,null],["r0heartbody","r0heartbody",1,null],["r0heartfeet","r0heartfeet",1,null],["r0hearthands","r0hearthands",1,null],["r0heartcharm","r0heartcharm",1,null],["r0heartring","r0heartring",1,null],["r1clockweapon","r1clockweapon",1,null],["r1clockbody","r1clockbody",1,null],["r1clockfeet","r1clockfeet",1,null],["r1clockhands","r1clockhands",1,null],["r1clockcharm","r1clockcharm",1,null],["r1clockring","r1clockring",1,null],["r1fangweapon","r1fangweapon",1,null],["r1fangbody","r1fangbody",1,null],["r1fangfeet","r1fangfeet",1,null],["r1fanghands","r1fanghands",1,null],["r1fangcharm","r1fangcharm",1,null],["r1fangring","r1fangring",1,null],["r1galeweapon","r1galeweapon",1,null],["r1galebody","r1galebody",1,null],["r1galefeet","r1galefeet",1,null],["r1galehands","r1galehands",1,null],["r1galecharm","r1galecharm",1,null],["r1galering","r1galering",1,null],["r1heartweapon","r1heartweapon",1,null],["r1heartbody","r1heartbody",1,null],["r1heartfeet","r1heartfeet",1,null],["r1hearthands","r1hearthands",1,null],["r1heartcharm","r1heartcharm",1,null],["r1heartring","r1heartring",1,null],["r2clockweapon","r2clockweapon",1,null],["r2clockbody","r2clockbody",1,null],["r2clockfeet","r2clockfeet",1,null],["r2clockhands","r2clockhands",1,null],["r2clockcharm","r2clockcharm",1,null],["r2clockring","r2clockring",1,null],["r2fangweapon","r2fangweapon",1,null],["r2fangbody","r2fangbody",1,null],["r2fangfeet","r2fangfeet",1,null],["r2fanghands","r2fanghands",1,null],["r2fangcharm","r2fangcharm",1,null],["r2fangring","r2fangring",1,null],["r2galeweapon","r2galeweapon",1,null],["r2galebody","r2galebody",1,null],["r2galefeet","r2galefeet",1,null],["r2galehands","r2galehands",1,null],["r2galecharm","r2galecharm",1,null],["r2galering","r2galering",1,null],["r2heartweapon","r2heartweapon",1,null],["r2heartbody","r2heartbody",1,null],["r2heartfeet","r2heartfeet",1,null],["r2hearthands","r2hearthands",1,null],["r2heartcharm","r2heartcharm",1,null],["r2heartring","r2heartring",1,null],["r3clockweapon","r3clockweapon",1,null],["r3clockbody","r3clockbody",1,null],["r3clockfeet","r3clockfeet",1,null],["r3clockhands","r3clockhands",1,null],["r3clockcharm","r3clockcharm",1,null],["r3clockring","r3clockring",1,null],["r3fangweapon","r3fangweapon",1,null],["r3fangbody","r3fangbody",1,null],["r3fangfeet","r3fangfeet",1,null],["r3fanghands","r3fanghands",1,null],["r3fangcharm","r3fangcharm",1,null],["r3fangring","r3fangring",1,null],["r3galeweapon","r3galeweapon",1,null],["r3galebody","r3galebody",1,null],["r3galefeet","r3galefeet",1,null],["r3galehands","r3galehands",1,null],["r3galecharm","r3galecharm",1,null],["r3galering","r3galering",1,null],["r3heartweapon","r3heartweapon",1,null],["r3heartbody","r3heartbody",1,null],["r3heartfeet","r3heartfeet",1,null],["r3hearthands","r3hearthands",1,null],["r3heartcharm","r3heartcharm",1,null],["r3heartring","r3heartring",1,null],["r4clockweapon","r4clockweapon",1,null],["r4clockbody","r4clockbody",1,null],["r4clockfeet","r4clockfeet",1,null],["r4clockhands","r4clockhands",1,null],["r4clockcharm","r4clockcharm",1,null],["r4clockring","r4clockring",1,null],["r4fangweapon","r4fangweapon",1,null],["r4fangbody","r4fangbody",1,null],["r4fangfeet","r4fangfeet",1,null],["r4fanghands","r4fanghands",1,null],["r4fangcharm","r4fangcharm",1,null],["r4fangring","r4fangring",1,null],["r4galeweapon","r4galeweapon",1,null],["r4galebody","r4galebody",1,null],["r4galefeet","r4galefeet",1,null],["r4galehands","r4galehands",1,null],["r4galecharm","r4galecharm",1,null],["r4galering","r4galering",1,null],["r4heartweapon","r4heartweapon",1,null],["r4heartbody","r4heartbody",1,null],["r4heartfeet","r4heartfeet",1,null],["r4hearthands","r4hearthands",1,null],["r4heartcharm","r4heartcharm",1,null],["r4heartring","r4heartring",1,null],["r5clockweapon","r5clockweapon",1,null],["r5clockbody","r5clockbody",1,null],["r5clockfeet","r5clockfeet",1,null],["r5clockhands","r5clockhands",1,null],["r5clockcharm","r5clockcharm",1,null],["r5clockring","r5clockring",1,null],["r5fangweapon","r5fangweapon",1,null],["r5fangbody","r5fangbody",1,null],["r5fangfeet","r5fangfeet",1,null],["r5fanghands","r5fanghands",1,null],["r5fangcharm","r5fangcharm",1,null],["r5fangring","r5fangring",1,null],["r5galeweapon","r5galeweapon",1,null],["r5galebody","r5galebody",1,null],["r5galefeet","r5galefeet",1,null],["r5galehands","r5galehands",1,null],["r5galecharm","r5galecharm",1,null],["r5galering","r5galering",1,null],["r5heartweapon","r5heartweapon",1,null],["r5heartbody","r5heartbody",1,null],["r5heartfeet","r5heartfeet",1,null],["r5hearthands","r5hearthands",1,null],["r5heartcharm","r5heartcharm",1,null],["r5heartring","r5heartring",1,null],["r6clockweapon","r6clockweapon",1,null],["r6clockbody","r6clockbody",1,null],["r6clockfeet","r6clockfeet",1,null],["r6clockhands","r6clockhands",1,null],["r6clockcharm","r6clockcharm",1,null],["r6clockring","r6clockring",1,null],["r6fangweapon","r6fangweapon",1,null],["r6fangbody","r6fangbody",1,null],["r6fangfeet","r6fangfeet",1,null],["r6fanghands","r6fanghands",1,null],["r6fangcharm","r6fangcharm",1,null],["r6fangring","r6fangring",1,null],["r6galeweapon","r6galeweapon",1,null],["r6galebody","r6galebody",1,null],["r6galefeet","r6galefeet",1,null],["r6galehands","r6galehands",1,null],["r6galecharm","r6galecharm",1,null],["r6galering","r6galering",1,null],["r6heartweapon","r6heartweapon",1,null],["r6heartbody","r6heartbody",1,null],["r6heartfeet","r6heartfeet",1,null],["r6hearthands","r6hearthands",1,null],["r6heartcharm","r6heartcharm",1,null],["r6heartring","r6heartring",1,null],["r7clockweapon","r7clockweapon",1,null],["r7clockbody","r7clockbody",1,null],["r7clockfeet","r7clockfeet",1,null],["r7clockhands","r7clockhands",1,null],["r7clockcharm","r7clockcharm",1,null],["r7clockring","r7clockring",1,null],["r7fangweapon","r7fangweapon",1,null],["r7fangbody","r7fangbody",1,null],["r7fangfeet","r7fangfeet",1,null],["r7fanghands","r7fanghands",1,null],["r7fangcharm","r7fangcharm",1,null],["r7fangring","r7fangring",1,null],["r7galeweapon","r7galeweapon",1,null],["r7galebody","r7galebody",1,null],["r7galefeet","r7galefeet",1,null],["r7galehands","r7galehands",1,null],["r7galecharm","r7galecharm",1,null],["r7galering","r7galering",1,null],["r7heartweapon","r7heartweapon",1,null],["r7heartbody","r7heartbody",1,null],["r7heartfeet","r7heartfeet",1,null],["r7hearthands","r7hearthands",1,null],["r7heartcharm","r7heartcharm",1,null],["r7heartring","r7heartring",1,null],["r8clockweapon","r8clockweapon",1,null],["r8clockbody","r8clockbody",1,null],["r8clockfeet","r8clockfeet",1,null],["r8clockhands","r8clockhands",1,null],["r8clockcharm","r8clockcharm",1,null],["r8clockring","r8clockring",1,null],["r8fangweapon","r8fangweapon",1,null],["r8fangbody","r8fangbody",1,null],["r8fangfeet","r8fangfeet",1,null],["r8fanghands","r8fanghands",1,null],["r8fangcharm","r8fangcharm",1,null],["r8fangring","r8fangring",1,null],["r8galeweapon","r8galeweapon",1,null],["r8galebody","r8galebody",1,null],["r8galefeet","r8galefeet",1,null],["r8galehands","r8galehands",1,null],["r8galecharm","r8galecharm",1,null],["r8galering","r8galering",1,null],["r8heartweapon","r8heartweapon",1,null],["r8heartbody","r8heartbody",1,null],["r8heartfeet","r8heartfeet",1,null],["r8hearthands","r8hearthands",1,null],["r8heartcharm","r8heartcharm",1,null],["r8heartring","r8heartring",1,null],["r9clockweapon","r9clockweapon",1,null],["r9clockbody","r9clockbody",1,null],["r9clockfeet","r9clockfeet",1,null],["r9clockhands","r9clockhands",1,null],["r9clockcharm","r9clockcharm",1,null],["r9clockring","r9clockring",1,null],["r9fangweapon","r9fangweapon",1,null],["r9fangbody","r9fangbody",1,null],["r9fangfeet","r9fangfeet",1,null],["r9fanghands","r9fanghands",1,null],["r9fangcharm","r9fangcharm",1,null],["r9fangring","r9fangring",1,null],["r9galeweapon","r9galeweapon",1,null],["r9galebody","r9galebody",1,null],["r9galefeet","r9galefeet",1,null],["r9galehands","r9galehands",1,null],["r9galecharm","r9galecharm",1,null],["r9galering","r9galering",1,null],["r9heartweapon","r9heartweapon",1,null],["r9heartbody","r9heartbody",1,null],["r9heartfeet","r9heartfeet",1,null],["r9hearthands","r9hearthands",1,null],["r9heartcharm","r9heartcharm",1,null],["r9heartring","r9heartring",1,null]]');
insert into sw_internal.mail_stock select value->>0,'pet',value->>1,(value->>2)::int,value->3 from jsonb_array_elements('[["p00","p00",1,null],["p01","p01",1,null],["p02","p02",1,null],["p03","p03",1,null],["p04","p04",1,null],["p05","p05",1,null],["p10","p10",1,null],["p11","p11",1,null],["p12","p12",1,null],["p13","p13",1,null],["p14","p14",1,null],["p15","p15",1,null],["p20","p20",1,null],["p21","p21",1,null],["p22","p22",1,null],["p23","p23",1,null],["p24","p24",1,null],["p25","p25",1,null]]');
insert into sw_internal.mail_stock select value->>0,'mount',value->>1,(value->>2)::int,value->3 from jsonb_array_elements('[["w0","w0",1,null],["w1","w1",1,null],["w2","w2",1,null],["w3","w3",1,null],["w4","w4",1,null],["w5","w5",1,null],["t0","t0",1,null],["t1","t1",1,null],["t2","t2",1,null],["t3","t3",1,null],["t4","t4",1,null]]');
insert into sw_internal.mail_stock select value->>0,'outfit',value->>1,(value->>2)::int,value->3 from jsonb_array_elements('[["suit-fox","fox",1,null],["suit-moon","moon",1,null],["suit-pilot","pilot",1,null],["suit-sprout","sprout",1,null],["suit-rabbit","rabbit",1,null],["suit-tide","tide",1,null]]');
insert into sw_internal.mail_stock select value->>0,'wall',value->>1,(value->>2)::int,value->3 from jsonb_array_elements('[["wall-palace","palace",1,null],["wall-greece","greece",1,null],["wall-london","london",1,null],["wall-loft","loft",1,null],["wall-sakura","sakura",1,null],["wall-paris","paris",1,null],["wall-alps","alps",1,null],["wall-nile","nile",1,null],["wall-bazaar","bazaar",1,null],["wall-reef","reef",1,null],["wall-neon","neon",1,null],["wall-brass","brass",1,null],["wall-bamboo","bamboo",1,null],["wall-canyon","canyon",1,null],["wall-venice","venice",1,null],["wall-aurora","aurora",1,null],["wall-castle","castle",1,null],["wall-orbit","orbit",1,null],["wall-island","island",1,null],["wall-mill","mill",1,null]]');
insert into sw_internal.mail_stock select value->>0,'decor',value->>1,(value->>2)::int,value->3 from jsonb_array_elements('[["decor-palace","palace",1,null],["decor-greece","greece",1,null],["decor-london","london",1,null],["decor-loft","loft",1,null],["decor-sakura","sakura",1,null],["decor-paris","paris",1,null],["decor-alps","alps",1,null],["decor-nile","nile",1,null],["decor-bazaar","bazaar",1,null],["decor-reef","reef",1,null],["decor-neon","neon",1,null],["decor-brass","brass",1,null],["decor-bamboo","bamboo",1,null],["decor-canyon","canyon",1,null],["decor-venice","venice",1,null],["decor-aurora","aurora",1,null],["decor-castle","castle",1,null],["decor-orbit","orbit",1,null],["decor-island","island",1,null],["decor-mill","mill",1,null]]');
insert into sw_internal.mail_stock select value->>0,'plan',value->>1,(value->>2)::int,value->3 from jsonb_array_elements('[["standard-palace","palace",1,["stove","bench","chair"]],["deluxe-palace","palace",1,["stove","bench","chair","bookcase","sofa","plant"]],["standard-greece","greece",1,["stove","bench","fridge"]],["deluxe-greece","greece",1,["stove","bench","fridge","aquarium","sofa","plant"]],["standard-london","london",1,["stove","bench","radio"]],["deluxe-london","london",1,["stove","bench","radio","bookcase","sofa","chair"]],["standard-loft","loft",1,["stove","bench","fridge"]],["deluxe-loft","loft",1,["stove","bench","fridge","tv","sofa","radio"]],["standard-sakura","sakura",1,["stove","bench","plant"]],["deluxe-sakura","sakura",1,["stove","bench","plant","bookcase","sofa","radio"]],["standard-paris","paris",1,["stove","bench","chair"]],["deluxe-paris","paris",1,["stove","bench","chair","guitar","sofa","plant"]],["standard-alps","alps",1,["stove","bench","radio"]],["deluxe-alps","alps",1,["stove","bench","radio","fridge","sofa","bookcase"]],["standard-nile","nile",1,["stove","bench","plant"]],["deluxe-nile","nile",1,["stove","bench","plant","aquarium","sofa","chair"]],["standard-bazaar","bazaar",1,["stove","bench","chair"]],["deluxe-bazaar","bazaar",1,["stove","bench","chair","fridge","sofa","plant"]],["standard-reef","reef",1,["stove","bench","fridge"]],["deluxe-reef","reef",1,["stove","bench","fridge","aquarium","sofa","radio"]],["standard-neon","neon",1,["stove","bench","radio"]],["deluxe-neon","neon",1,["stove","bench","radio","computer","sofa","fridge"]],["standard-brass","brass",1,["stove","bench","chair"]],["deluxe-brass","brass",1,["stove","bench","chair","toolbox","sofa","radio"]],["standard-bamboo","bamboo",1,["stove","bench","plant"]],["deluxe-bamboo","bamboo",1,["stove","bench","plant","chair","sofa","bookcase"]],["standard-canyon","canyon",1,["stove","bench","radio"]],["deluxe-canyon","canyon",1,["stove","bench","radio","guitar","sofa","fridge"]],["standard-venice","venice",1,["stove","bench","chair"]],["deluxe-venice","venice",1,["stove","bench","chair","aquarium","sofa","guitar"]],["standard-aurora","aurora",1,["stove","bench","fridge"]],["deluxe-aurora","aurora",1,["stove","bench","fridge","bookcase","sofa","plant"]],["standard-castle","castle",1,["stove","bench","radio"]],["deluxe-castle","castle",1,["stove","bench","radio","bookcase","sofa","guitar"]],["standard-orbit","orbit",1,["stove","bench","fridge"]],["deluxe-orbit","orbit",1,["stove","bench","fridge","computer","sofa","radio"]],["standard-island","island",1,["stove","bench","plant"]],["deluxe-island","island",1,["stove","bench","plant","fridge","sofa","guitar"]],["standard-mill","mill",1,["stove","bench","chair"]],["deluxe-mill","mill",1,["stove","bench","chair","plant","sofa","radio"]]]');
insert into sw_internal.mail_stock select value->>0,'incense',value->>1,(value->>2)::int,value->3 from jsonb_array_elements('[["incense","incense",999999,null]]');
insert into sw_internal.mail_stock select value->>0,'mask',value->>1,(value->>2)::int,value->3 from jsonb_array_elements('[["mask-wukong","wukong",1,null],["mask-yang","yang",1,null],["mask-nezha","nezha",1,null],["mask-guan","guan",1,null],["mask-xing","xing",1,null]]');
-- 初始資料
-- {"pets":[],"slots":["","",""],"mounts":{},"active":"","riding":false,"cards":0,"warp":0,"off":["fresh"],"locks":[],"mode":[0,0,0],"filters":[[],[],[]],"actions":[0,0,0,0,0,0,0,0,0,0],"manual":true,"freight":[],"delivery":0}
-- {"wall":"","left":"","right":"","walls":[],"decor":[],"plans":[]}
insert into sw_internal.mail_stock
select 'seal'||a||b||c||d||e||f,'seal','seal',12,
  jsonb_build_object('family',a,'grade',b,'main',c,'sub',d,'level',e,'awake',f=1)
from generate_series(0,2) a,generate_series(0,2) b,generate_series(0,3) c,
     generate_series(0,3) d,generate_series(0,3) e,generate_series(0,1) f where c<>d;

-- 僅使用伺服器目錄和信件裡的數量。單項發放遇到限制時保留附件，其餘仍可領取。
create function sw_internal.mail_item(s jsonb,code text,n int) returns jsonb
language plpgsql security invoker set search_path='' as $$
declare
  o sw_internal.mail_stock%rowtype;
  hero jsonb:=s->'hero'; home jsonb:=s->'home'; lift jsonb:=s->'elevator';
  k text; path text[]; tab jsonb; a jsonb; total bigint; prop text;
  limit_n constant bigint:=9007199254740991;
begin
  select * into strict o from sw_internal.mail_stock where id=code;
  k:=o.item;
  if n<1 or n>o.maximum then return null;end if;
  if o.kind in ('coins','tickets','research','sample') then
    if o.kind='sample' then
      home:=jsonb_set(home,'{samples}',coalesce(home->'samples','{}'));path:=array['samples',k];
    elsif o.kind='tickets' then path:='{wardrobe,tickets}';
    elsif o.kind='coins' then path:='{elevatorCoins}';
    else path:='{research}';end if;
    total:=coalesce((home#>>path)::bigint,0)+n;
    if total>limit_n then return null;end if;
    home:=jsonb_set(home,path,to_jsonb(total));
  elsif o.kind='outfit' then
    if home#>'{wardrobe,owned}' ? k then return null;end if;
    home:=jsonb_set(home,'{wardrobe,owned}',(home#>'{wardrobe,owned}')||to_jsonb(k));
  elsif o.kind in ('wall','decor','plan') then
    tab:=coalesce(lift->'interior','{"wall":"","left":"","right":"","walls":[],"decor":[],"plans":[]}');
    if o.kind='plan' then
      if tab->'plans' ? code then return null;end if;
      tab:=jsonb_set(tab,'{plans}',(tab->'plans')||to_jsonb(code));
      for prop in select jsonb_array_elements_text(o.extra) loop
        total:=coalesce((hero#>>array['parcels',prop])::bigint,0)+1;
        if total>limit_n then return null;end if;
        hero:=jsonb_set(hero,'{parcels}',coalesce(hero->'parcels','{}')||jsonb_build_object(prop,total));
      end loop;
    elsif (o.kind='wall' and tab->'walls' ? k) or (o.kind='decor' and tab->'decor' ? k) then return null;end if;
    if o.kind<>'decor' and not(tab->'walls' ? k) then tab:=jsonb_set(tab,'{walls}',(tab->'walls')||to_jsonb(k));end if;
    if o.kind<>'wall' and not(tab->'decor' ? k) then tab:=jsonb_set(tab,'{decor}',(tab->'decor')||to_jsonb(k));end if;
    lift:=jsonb_set(lift,'{interior}',tab);
  elsif o.kind in ('mount','pet','mountCards') then
    tab:=coalesce(hero->'partners','{"pets":[],"slots":["","",""],"mounts":{},"active":"","riding":false,"cards":0,"warp":0,"off":["fresh"],"locks":[],"mode":[0,0,0],"filters":[[],[],[]],"actions":[0,0,0,0,0,0,0,0,0,0],"manual":true,"freight":[],"delivery":0}');
    if o.kind='mount' then
      if tab->'mounts' ? k then return null;end if;
      tab:=jsonb_set(tab,array['mounts',k],'{"hp":1}');
    elsif o.kind='pet' then
      if tab->'pets' ? k then return null;end if;
      tab:=jsonb_set(tab,'{pets}',(tab->'pets')||to_jsonb(k));
    else
      total:=(tab->>'cards')::bigint+n;
      if total>limit_n then return null;end if;
      tab:=jsonb_set(tab,'{cards}',to_jsonb(total));
    end if;
    hero:=jsonb_set(hero,'{partners}',tab);
  elsif o.kind in ('gear','raid','mask') then
    if o.kind='gear' then
      if hero#>array['owned',k]='true' then return null;end if;
      hero:=jsonb_set(hero,array['owned',k],'true');
    else
      if o.kind='mask' and not(hero ? 'divine') then return null;end if;
      prop:=case when o.kind='raid' then 'raidGear' else 'divine' end;
      tab:=coalesce(hero->prop,'{"owned":[],"wear":{}}');
      if tab->'owned' ? k then return null;end if;
      hero:=jsonb_set(hero,array[prop],jsonb_set(tab,'{owned}',(tab->'owned')||to_jsonb(k)));
    end if;
  elsif o.kind in ('fresh','dry') then
    a:=coalesce(hero#>array['cargo',k],case when o.kind='fresh' then '[0,0,0,0,0,0]'::jsonb else '[0]'::jsonb end);
    select sum(value::bigint)+n+coalesce((hero#>>array['finds',k])::bigint,0) into total from jsonb_array_elements_text(a);
    if total>limit_n then return null;end if;
    a:=jsonb_set(a,'{-1}',to_jsonb((a->>-1)::bigint+n));
    hero:=jsonb_set(hero,'{cargo}',coalesce(hero->'cargo','{}')||jsonb_build_object(k,a));
  elsif o.kind='seal' or k='dust' then
    tab:=coalesce(hero->'sigils','{"items":[],"on":0,"dust":0,"serial":0}');
    if k='dust' then
      if (tab->>'dust')::bigint+n>limit_n then return null;end if;
      tab:=jsonb_set(tab,'{dust}',to_jsonb((tab->>'dust')::bigint+n));
    else
      total:=(tab->>'serial')::bigint;
      if jsonb_array_length(tab->'items')+n>12 or total+n>limit_n then return null;end if;
      for i in 1..n loop
        tab:=jsonb_set(tab,'{items}',(tab->'items')||jsonb_build_array(o.extra||jsonb_build_object('id',total+i)));
      end loop;
      tab:=jsonb_set(tab,'{serial}',to_jsonb(total+n));
    end if;
    hero:=jsonb_set(hero,'{sigils}',tab);
  else
    if o.kind='resource' then
      n:=n*coalesce((o.extra#>>'{}')::int,1);
      hero:=jsonb_set(hero,array['keep',k],to_jsonb(coalesce((hero#>>array['keep',k])::bigint,0)+n));
      path:=array[k];
    elsif o.kind='furniture' then
      hero:=jsonb_set(hero,'{parcels}',coalesce(hero->'parcels','{}'));path:=array['parcels',k];
    elsif o.kind='incense' then
      if not(hero ? 'divine') then return null;end if;path:='{divine,incense}';
    elsif o.kind='pocket' then
      path:=case when k in ('passes','cards','crystals') then array['talent',k]
        when k='antidotes' then array['health',k] else array[k] end;
    else return null;end if;
    total:=coalesce((hero#>>path)::bigint,0)+n;
    if total>limit_n or (total=limit_n and o.kind='furniture' and hero#>>'{carry,type}'=k) then return null;end if;
    hero:=jsonb_set(hero,path,to_jsonb(total));
  end if;
  return jsonb_build_object('hero',hero,'home',home,'elevator',lift);
end $$;
revoke all on function sw_internal.mail_item(jsonb,text,int) from public,anon,authenticated,service_role;

-- 每次寄件重新確認管理員與啟用名單，使用固定 UID 快照。重送相同批次只回傳原收據。
create function sw_internal.mail_post(actor uuid,args jsonb) returns jsonb
language plpgsql security invoker set search_path='' as $$
declare
  op uuid:=(args->>'operation')::uuid;
  gifts jsonb:=args->'gifts'; targets jsonb:=args->'to';
  t text:=btrim(args->>'title'); b text:=btrim(args->>'body');
  candidate uuid; n int; sig bytea; prev sw_internal.mail_batches%rowtype;
begin
  if op is null or jsonb_typeof(targets) is distinct from 'array' or jsonb_typeof(gifts) is distinct from 'object'
    or jsonb_typeof(args->'title') is distinct from 'string' or jsonb_typeof(args->'body') is distinct from 'string'
    or char_length(t) not between 1 and 60 or char_length(b)>1000 or t!~'[^[:space:]]'
    or (b!~'[^[:space:]]' and gifts='{}') then return '{"result":"invalid"}';end if;
  n:=jsonb_array_length(targets);
  if n<1 or (select count(*) from jsonb_object_keys(gifts))>20 or exists(
    select from jsonb_each(gifts) g left join sw_internal.mail_stock m on m.id=g.key
    where m.id is null or jsonb_typeof(g.value)<>'number' or g.value::text!~'^[1-9][0-9]{0,5}$'
    or (g.value::text)::numeric>m.maximum) then return '{"result":"invalid"}';end if;
  sig:=sha256(convert_to(jsonb_build_array(targets,t,b,gifts)::text,'UTF8'));
  select * into prev from sw_internal.mail_batches where id=op;
  if found then
    if prev.sender=actor and prev.signature=sig then
      return jsonb_build_object('result','ok','count',prev.recipients,'again',true);
    end if;
    return '{"result":"conflict"}';
  end if;
  if (select count(*) from (select uid from sw_internal.players where enabled and targets ? uid::text
      order by uid for share) locked)<>n then return '{"result":"roster"}';end if;
  insert into sw_internal.mail_batches(id,sender,title,body,gifts,recipients,signature) values(op,actor,t,b,gifts,n,sig);
  insert into sw_internal.mail_inbox(uid,batch,pending) select value::uuid,op,gifts from jsonb_array_elements_text(targets);
  for candidate in select value::uuid from jsonb_array_elements_text(targets) loop
    begin
      perform realtime.send('{}','mail','sw-login:'||candidate::text,true);
    exception when others then null;
    end;
  end loop;
  return jsonb_build_object('result','ok','count',n);
end $$;
revoke all on function sw_internal.mail_post(uuid,jsonb) from public,anon,authenticated,service_role;

create function sw_internal.mail_request(action text,args jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  actor uuid:=auth.uid(); access_result jsonb; response jsonb; letters jsonb; waiting bigint; unread bigint;
  page_before bigint; wanted bigint; op uuid; rec sw_internal.mail_inbox%rowtype; p sw_internal.players%rowtype;
  doc jsonb; old_state jsonb; state_now jsonb; next_state jsonb; diff jsonb:='{}'; part text; fields jsonb;
  item record; left_items jsonb; data_text text;
begin
  if action is null or action not in ('mail_send','mail_history','mail_people','mail_status','mail_list','mail_read','mail_preview','mail_take') then
    return sw_internal.adam_request(action,args);
  end if;
  access_result:=sw_internal.monitored_request('status','{}');
  if access_result->>'result'<>'ok' then return access_result;end if;
  if not exists(select from sw_internal.presence where uid=actor and session_id::text=auth.jwt()->>'session_id'
    and page_id::text=args->>'pageId' and seen_at>'-infinity') then return '{"result":"denied"}';end if;
  if jsonb_typeof(args) is distinct from 'object' or octet_length((args-'data')::text)>131072 then return '{"result":"invalid"}';end if;
  if action in ('mail_send','mail_history','mail_people') then
    if access_result->'manager' is distinct from 'true'::jsonb then raise exception 'manager_only' using errcode='42501';end if;
    if action='mail_people' then
      return jsonb_build_object('result','ok','people',coalesce((select jsonb_agg(jsonb_build_object(
        'uid',u.uid,'account',u.account,'nickname',u.nickname,'manager',m.uid is not null) order by u.account)
        from sw_internal.players u left join sw_internal.managers m on m.uid=u.uid where u.enabled),'[]'));
    end if;
    if action='mail_send' then return sw_internal.mail_post(actor,args);end if;
    select jsonb_agg(jsonb_build_object('title',b.title,'sentAt',b.sent_at,'count',b.recipients,'gifts',b.gifts,
      'accounts',coalesce((select jsonb_agg(u.account order by u.account) from sw_internal.mail_inbox i
         join sw_internal.players u on u.uid=i.uid where i.batch=b.id),'[]'),
      'read',(select count(*) from sw_internal.mail_inbox i where i.batch=b.id and read_at is not null),
      'claimed',(select count(*) from sw_internal.mail_inbox i where i.batch=b.id and taken_at is not null)) order by b.sent_at desc)
      into letters from (select * from sw_internal.mail_batches where sender=actor order by sent_at desc limit 20) b;
    return jsonb_build_object('result','ok','letters',coalesce(letters,'[]'));
  end if;
  if action in ('mail_status','mail_list','mail_read') then
    if action='mail_read' then
      update sw_internal.mail_inbox set read_at=coalesce(read_at,now()) where uid=actor and number=(args->>'id')::bigint;
      if not found then return '{"result":"missing"}';end if;
    end if;
    select count(*) filter(where read_at is null),count(*) filter(where pending<>'{}') into unread,waiting
      from sw_internal.mail_inbox where uid=actor;
    response:=jsonb_build_object('result','ok','unread',unread,'waiting',waiting);
    if action<>'mail_list' then return response;end if;
    page_before:=coalesce((args->>'before')::bigint,9223372036854775807);
    select jsonb_agg(jsonb_build_object('id',i.number,'sentAt',b.sent_at,'title',b.title,'body',b.body,
      'gifts',b.gifts,'pending',i.pending,'read',i.read_at is not null) order by i.number desc)
      into letters from (select * from sw_internal.mail_inbox where uid=actor and number<page_before
        and (args->>'filter' is distinct from 'waiting' or pending<>'{}') order by number desc limit 21) i
      join sw_internal.mail_batches b on b.id=i.batch;
    return response||jsonb_build_object('letters',coalesce(letters,'[]'));
  end if;

  -- 登入閘門持有玩家列鎖。預檢只回傳變更欄位，確認時再算一次並比對整份候選存檔。
  wanted:=(args->>'id')::bigint;
  select * into rec from sw_internal.mail_inbox where uid=actor and number=wanted for update;
  if not found then return '{"result":"missing"}';end if;
  select * into strict p from sw_internal.players where uid=actor for update;
  if p.payload is null then return '{"result":"new"}';end if;
  if action='mail_take' then
    op:=(args->>'operation')::uuid;data_text:=args->>'data';
    if op is null or data_text is null or octet_length(data_text)>2097152 then return '{"result":"invalid"}';end if;
    if rec.last_op=op and p.operation=op and p.payload=data_text and p.revision=(args->>'revision')::bigint+1 then
      return jsonb_build_object('result','ok','revision',p.revision,'savedAt',p.saved_at,'pending',rec.pending);
    end if;
  end if;
  if rec.pending='{}' then return '{"result":"taken"}';end if;
  if (args->>'revision') is distinct from p.revision::text then return '{"result":"conflict"}';end if;
  doc:=p.payload::jsonb;old_state:=doc->'state';
  if doc->>'version' is distinct from '25' or old_state->'dead' is distinct from 'false'::jsonb
     or coalesce((old_state->>'travel')::numeric,0)>0 or old_state->>'reviveAt' is not null
     or jsonb_typeof(old_state->'duel')='object' then return '{"result":"busy"}';end if;
  state_now:=jsonb_build_object('hero',old_state->'hero','home',old_state->'home','elevator',old_state->'elevator');
  left_items:=rec.pending;
  for item in select * from jsonb_each_text(rec.pending) order by key loop
    next_state:=sw_internal.mail_item(state_now,item.key,item.value::int);
    if next_state is not null and next_state<>state_now then
      state_now:=next_state;left_items:=left_items-item.key;
    end if;
  end loop;
  if left_items=rec.pending then return '{"result":"full"}';end if;
  if action='mail_preview' then
    foreach part in array array['hero','home','elevator'] loop
      select jsonb_object_agg(key,value) into fields from jsonb_each(state_now->part)
        where value is distinct from old_state->part->key;
      if fields is not null then diff:=diff||jsonb_build_object(part,fields);end if;
    end loop;
    return jsonb_build_object('result','ok','patch',diff,'pending',left_items);
  end if;
  if data_text::jsonb is distinct from jsonb_set(doc,'{state}',old_state||state_now) then return '{"result":"invalid"}';end if;
  response:=sw_internal.adam_request('save',jsonb_build_object('uid',actor,'revision',p.revision,'operation',op,'data',data_text));
  if response->>'result'='ok' then
    update sw_internal.mail_inbox set pending=left_items,last_op=op,read_at=coalesce(read_at,now()),
      taken_at=case when left_items='{}' then now() end where uid=actor and number=wanted;
  end if;
  return response||jsonb_build_object('pending',left_items);
exception when invalid_text_representation or numeric_value_out_of_range or invalid_parameter_value then
  return '{"result":"invalid"}';
end $$;
revoke all on function sw_internal.mail_request(text,jsonb) from public,anon,authenticated,service_role;
grant execute on function sw_internal.mail_request(text,jsonb) to authenticated;
create or replace function public.sw_beta(action text,args jsonb default '{}'::jsonb) returns jsonb
language sql security invoker set search_path='' as $$
  select sw_internal.mail_request(action,args)
$$;
