// 各列依演神、化神、成神排列。下列倍率與門檻均為試玩值，僅用於一般攻擊力。
export const godTraits={
  yang:{
    name:'天印',limit:24,keys:'K 開眼 → I 玄功 → L 連刺 → U 神犬 → O 天罰',
    ranks:[
      {eye:3,dog:1,spear:9,shadow:5,end:10},
      {eye:5,dog:2,spear:42,shadow:26,end:50},
      {eye:8,dog:3,spear:185,shadow:130,end:230}
    ],
    info:r=>[
      ['天眼留印','每擊留 1 印，天眼下留 2 印。K 另加 '+r.eye+' 印，各敵人最多 24 印。'],
      ['神犬追魂','哮天犬追咬與 U 每擊另加 '+r.dog+' 印。'],
      ['三尖破軍','對同一目標每 3 次槍擊或連刺，追加 ×'+r.spear+' 的破軍槍。'],
      ['八九分形','I 生效時，破軍槍再喚出 ×'+r.shadow+' 的金光分身。'],
      ['天罰神裁','O 末道神光消耗各自的天印，每印追加 ×'+r.end+'。']
    ]
  },
  nezha:{
    name:'蓮瓣',limit:9,keys:'L 綁敵 → K 彈射 → I 六臂 → U 突進 → O 火蓮',
    ranks:[
      {ring:10,silk:1.2,wheel:16,end:21},
      {ring:45,silk:1.35,wheel:80,end:115},
      {ring:220,silk:1.5,wheel:380,end:570}
    ],
    info:r=>[
      ['紅蓮業火','槍擊、神兵及前四招每擊開一瓣，每個敵人最多九瓣。'],
      ['乾坤迴響','每 6 次有效連擊觸發一次 ×'+r.ring+' 的乾坤圈迴擊。'],
      ['混天縛魂','L 命中後 4 秒，對該敵人的迴擊、輪火與蓮爆傷害 ×'+r.silk+'。'],
      ['雙輪焚天','U 穿過滿九瓣的敵人，末段追加 ×'+r.wheel+' 輪火，保留蓮瓣。'],
      ['九品火蓮','O 末段引爆各敵人身上的蓮瓣，每瓣追加 ×'+r.end+'。']
    ]
  },
  guan:{
    name:'龍魂',limit:3,keys:'K 奔襲 → L 回斬 → U 威壓 → I 附刃 → O 赴會',
    ranks:[
      {charge:.65,slash:14,returnHit:22,fear:1.15,blade:10,end:24},
      {charge:.5,slash:68,returnHit:110,fear:1.2,blade:50,end:160},
      {charge:.35,slash:320,returnHit:480,fear:1.25,blade:220,end:940}
    ],
    info:r=>[
      ['青龍蓄勢','J 蓄滿 '+r.charge+' 秒命中，得 1 龍魂並追加 ×'+r.slash+' 刀氣。最多 3 魂。'],
      ['赤兔回鋒','K 命中得 1 魂。赤兔奔襲期間接 L 命中得 2 魂，追加 ×'+r.returnHit+' 回斬。'],
      ['威震華夏','受 U 威壓的目標承受新被動斬擊 ×'+r.fear+'。'],
      ['龍吟偃月','I 期間蓄勢刀氣和回斬各追加 ×'+r.blade+' 青龍追擊。'],
      ['武聖春秋','O 收刀消耗全部龍魂，每魂追加 ×'+r.end+'。滿刀勢斬殺線仍為 20%。']
    ]
  },
  xing:{
    name:'戰意',keys:'U 戰吼 → L 衝撞 → I 旋斧 → K 裂地 → O 巨斧',
    ranks:[
      {guard:5,haste:.3,quake:12,roar:1,end:4},
      {guard:10,haste:.65,quake:52,roar:2,end:20},
      {guard:20,haste:1,quake:210,roar:3,end:110}
    ],
    info:r=>[
      ['干戚迎擊','神降擋下敵襲時增加 '+r.guard+' 戰意，間隔 0.45 秒。'],
      ['越戰越勇','每點戰意增加 1% 普攻速度，最多 +'+Math.round(r.haste*100)+'%。'],
      ['撼地戰鼓','斧盾與前四招每命中 6 次，在命中處追加一次 ×'+r.quake+' 震擊。'],
      ['不屈怒潮','U 命中後 5 秒內，L、I 每擊另得 '+r.roar+' 戰意。'],
      ['刑天舞干戚','O 落斧時每點戰意追加 ×'+r.end+'，不消耗戰意。']
    ]
  }
};
export const chainHint='楊戩疊天印、哪吒開蓮瓣、關羽攢龍魂、刑天累積戰意，再按 O 收尾。按 V 展開技能與權柄看連招。';
export function traitBook(id,form) {
  const t=godTraits[id];
  if(!t) return '';
  const rows=t.info(t.ranks[(form||1)-1]);
  return '<p><b>五大被動</b>（試玩值）'+(form?'':'演神預覽，凡人借招不啟動')+'</p><p>'+t.keys+'</p>'+
    rows.map(([name,desc])=>'<p><b>'+name+'</b>　'+desc+'</p>').join('');
}
