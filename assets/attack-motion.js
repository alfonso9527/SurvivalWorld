// 用當次剩餘時間校正動作。高攻速不再從固定 0.34 秒動作的收招段開始。
// 僅保留渲染用資料，不載入角色存檔，不改變遊戲座標或命中時刻。
const strikeClocks=new WeakMap();
export function swingProgress(p){
  if(!p.swing){strikeClocks.delete(p);return 1;}
  let v=strikeClocks.get(p);
  if(!v || v.combo!==p.combo || v.left<p.swing){
    v={combo:p.combo,span:p.swing,left:p.swing};
    strikeClocks.set(p,v);
  }
  v.left=p.swing;
  return Math.min(1,1-p.swing/v.span+.055);
}
export function attackStance(p,q){
  if(q>=1 || !p.swing || p.carry || p.seated)return null;
  const drive=Math.sin(Math.PI*q**.72),wind=Math.max(0,1-5*q);
  if(p.swordplay)return {lean:.16*drive-.17*wind,reach:4*drive-2*wind,drop:2*drive};
  if(p.assassin)return {lean:.23*drive,reach:5*drive,drop:4*drive};
  if(p.bow)return {lean:-.085*drive,reach:-2*drive,drop:0};
  if(p.pack)return {lean:.09*drive-.11*wind,reach:0,drop:-2*drive};
  if(p.legion)return {lean:.12*drive-.08*wind,reach:2*drive,drop:drive};
  return null;
}
// 連續取樣兵器尖端，不依賴瀏覽器幀率。外緣留亮線，尾端自然縮窄。
export function edgeRibbon(c,at,color,width){
  const a=[],b=[];
  for(let j=0;j<=9;j++){
    const f=j/9,[x,y,u,v]=at(f),thick=width*f*(1.35-.45*f);
    a.push([x,y]);b.push([x-u*thick,y-v*thick]);
  }
  c.save();c.beginPath();
  for(const [x,y] of a)c.lineTo(x,y);
  for(const [x,y] of b.reverse())c.lineTo(x,y);
  c.closePath();c.fillStyle=color+'a8';c.fill();
  c.beginPath();
  for(const [x,y] of a)c.lineTo(x,y);
  c.strokeStyle=color;c.lineWidth=1.5;c.stroke();c.restore();
}
