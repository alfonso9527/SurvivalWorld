// 暫存短按只屬於此角色、此場景，不隨存檔或轉場延續。
const handlingMemory=new WeakMap();
export function handleKeys(p,area,i,dt,ordinary,allowCut) {
  let h=handlingMemory.get(p);
  if(!h || h.area!==area) {
    h={area,attack:0,short:false};
    handlingMemory.set(p,h);
  }
  h.attack=Math.max(0,h.attack-dt);
  if(!ordinary || p.carry || (i.heldArts&31) || i.door || i.moveItem || i.next) h.attack=0;
  else if(i.attackStart && p.swing>dt && p.swing<=.12) h.attack=.13;
  if(h.attack && p.swing<=dt) {
    h.attack=0;
    if(!i.attack) i={...i,attack:true};
  }
  if(!allowCut || p.grounded || p.vy>=0) h.short=false;
  if(h.short && i.jumpHeld===false && !i.jump) {
    if(p.vy<0) p.vy*=.53;
    h.short=false;
  }
  return {i,h};
}
// 行走和空中換向分開處理。轉身先煞住，避免平地滑過窄台；不改移速上限。
export function steerHero(p,desired,axis,dt) {
  const reversing=axis && p.vx*axis<0;
  const rate=p.grounded?(reversing?4020:axis?2380:3500):reversing?2680:1770;
  const max=rate*dt;
  p.vx+=Math.max(-max,Math.min(max,desired-p.vx));
}
