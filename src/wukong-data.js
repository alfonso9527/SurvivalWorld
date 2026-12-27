// 齊天大聖試玩值。凡人借用前四招，不獲得降神被動或百分比保底。
export const sageRanks=[
  {name:'凡人',limit:8,inherit:0,spawn:0,rods:1,cap:0,atk:0,haste:0,reach:0},
  {name:'美猴王',limit:8,inherit:.5,spawn:.3,rods:1,cap:500,atk:.001,haste:.0005,reach:.001,guard:.3,counter:10,rain:12,weight:5},
  {name:'齊天大聖',limit:36,inherit:.8,spawn:.6,rods:2,cap:3000,atk:.003,haste:.001,reach:.002,guard:.6,counter:30,rain:36,weight:10},
  {name:'鬥戰勝佛',limit:72,inherit:1,spawn:1,rods:3,cap:Infinity,atk:.005,haste:.002,reach:.005,guard:1,counter:100,rain:108,weight:20}
];
export const seaStaff=[
  {core:100,wave:30,range:140,hold:2,shred:.2},
  {core:500,wave:100,range:280,hold:3,shred:.5},
  {core:1000,wave:300,range:Infinity,hold:5,shred:1}
];
export const staffRank=form=>seaStaff[Math.max(0,form-1)];
export const staffFall=.4;
export const sageFinisher=1.05;
export const sageFocus=a=>a.form && a.god==='wukong'?Math.min(a.wu?.fight??0,sageRanks[a.form].cap):0;
export const sageForce=a=>1+sageFocus(a)*sageRanks[a.form].atk;
export const staffPower=(form,n)=>staffRank(form).core*(form===3?1+n:1);
export const finalPower=n=>100*n*3;
export const sageHint='孫悟空按 I 定海一棒鎮壓首領，U 定身後連擊，L 滿編改為群猴亂舞。成神自帶 72 隻分身，分身不另套生命保底。O 大鬧天宮收尾。';
export function sageBook(a) {
  const form=a.form||1,r=sageRanks[form],i=staffRank(form);
  return '<p><b>'+r.name+' · 五大被動</b>（試玩值）　'+(a.form?'鬥戰 '+sageFocus(a)+' 層':'演神預覽，凡人只借神兵與前四招')+'</p>'+
    '<p>身外身　命中 '+Math.round(r.spawn*100)+'% 生出分身，上限 '+r.limit+' 隻，繼承 '+r.inherit*100+'% 攻擊力。分身不另算生命保底。</p>'+
    '<p>三頭六臂　'+(form===1?'普攻第三擊多打一棍。':'本體與分身各持 '+r.rods+' 棍，可分打多個敵人。')+'</p>'+
    '<p>不滅金身　受擊 '+Math.round(r.guard*100)+'% 反擊，傷害 ×'+r.counter+'，目標為'+['','攻擊者','近敵','全場敵人'][form]+'。</p>'+
    '<p>萬棍齊發　每 100 次有效命中落下 '+r.rain+' 棍，每棍 ×'+r.weight+'，棍雨不觸發下一輪。</p>'+
    '<p>鬥戰勝佛　每層攻擊 +'+r.atk*100+'%、攻速 +'+r.haste*100+'%、範圍 +'+r.reach*100+'%。'+(form===3?'無上限':r.cap+' 層封頂')+'，切境保留，送神清空。</p>'+
    '<p>定海一棒　中心 ×'+i.core+'，震波 ×'+i.wave+'，鎮壓 '+i.hold+' 秒，破防 '+i.shred*100+'%。成神每隻分身再加一份中心傷害。</p>';
}
