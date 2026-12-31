import { adamSessions, metroZone, metroUnit, metroBoss, metroNews } from './metro.js';
import { adamId, adamHP, adamCast, adamPhase, adamForms, recoverAdamContribution } from './adam-data.js';
import { metroReward } from './metro-combat.js';
import { atPort } from './plaza-data.js';
import { starName, starTracks, starPose } from './starport-actors.js';
import { leaveAdamSoul } from './legion.js';
import { dimensionSlow } from './blade-dimension.js';
import { sagePinned } from './divine-combat.js';

// 只把公用戰況投影到舊存檔的欄位。伺服器永遠不接收個人存檔裡的亞當生命或復活時間。
function applyAdamWorld(s,z,r,emit){
  const b=s.elevator.metropolis,p=s.hero;
  const next=!b.online || b.cycle!==r.cycle,down=r.until && (!b.until || next);
  let m=metroBoss(z);
  // 交接時尚未呼喊完的合法殘魂仍保留到原期限，已締約的亡靈完全不動。
  if(!b.online && b.until>r.now && p.legion?.souls.some(v=>v.d.id===adamId))b.legacySoul=b.until;
  if(p.legion && (next && b.online || b.legacySoul<=r.now || next && !b.legacySoul)){
    p.legion.souls=p.legion.souls.filter(v=>v.d.id!==adamId);
    delete b.legacySoul;
  }
  if(next){
    b.news=[];
    if(b.online && r.hp)metroNews(b,'世界警報 · 亞當已重生');
  }
  // 舊雲端殘魂必須以同一輪的旅人編號配對，不能拿本機角色序號查榜。
  if(!next && !r.hp && !b.legacySoul && r.me){
    recoverAdamContribution(p,r.board?.find(([id])=>id===r.me)?.[1]??b.score['p'+r.me]);
  }
  if(z && !next && b.hp && r.hp && adamPhase(b.hp)<adamPhase(r.hp)){
    const msg='亞當異變 · '+adamForms[adamPhase(r.hp)];
    metroNews(b,msg);emit('note',msg);
  }
  Object.assign(b,{online:true,hp:r.hp,last:r.last,until:r.until,cycle:r.cycle,bots:[0,0,0],
    score:Object.fromEntries((r.board??[]).map(([id,dmg])=>['p'+id,dmg]))});
  if(r.first)b.first=starName(r.first,r.names?.[r.first]);else delete b.first;
  if(r.killer)b.lastHit=starName(r.killer,r.names?.[r.killer]);else delete b.lastHit;
  if(z){
    if(next || !r.hp){
      z.enemies=z.enemies.filter(o=>!o.adam && !o.horde);
      z.broken=0;m=null;
    }
    z.active=!!r.active;
    if(r.hp){
      if(!m){m=metroUnit(b,r.x);z.enemies.push(m);}
      m.hp=r.hp;m.max=adamHP;m.stage=adamPhase(r.hp);
    }
  }
  if(down){
    const msg=b.lastHit+' 擊殺亞當';
    metroNews(b,msg);emit('bank',msg);
  }
  if(!r.prize)return false;
  const [cycle,hero,rank,won,damage]=r.prize;
  // 雲端收據和獎勵同份寫入。回覆遺失時可再存一次，不能再領一次。
  if(cycle<=(s.elevator.adamReceipt??0) || hero!==p.id || s.dead)return true;
  // 跨輪補領以得獎時封存的傷害為準。舊版四欄回覆只能配對同一輪的個人榜單。
  const xp=damage??(cycle===r.cycle?b.score['p'+r.me]:undefined);
  if(!Number.isSafeInteger(xp) || xp<=0)return false;
  const reward=metroReward(s,rank,won,xp);
  s.elevator.adamReceipt=cycle;
  let msg='第 '+cycle+' 輪全服第 '+rank+' 名 · '+reward;
  if(won){
    p.kills++;
    if(p.legion && z && cycle===r.cycle && !r.hp && !p.legion.rows.some(o=>!o.bound && o.d.id===adamId)){
      p.legion.souls=p.legion.souls.filter(v=>v.d.id!==adamId);
      delete b.legacySoul;
      leaveAdamSoul(p,metroUnit(b,r.x),s.floor,xp);
      msg+=' · 按 1 呼喊亞當';
    }
  }
  metroNews(b,msg);emit('bank',msg);
  return true;
}

// 同一時間最多一包在途。斷線重送原序號與傷害，換場後不採用上一個房間的回覆。
export function connectAdam(s,cloud,emit){
  let zone=null,visit='',seq=0,pending=0,packet=null,joined=false,saving=false;
  let frame=null,stamp=0,struck=-1,tracks=new Map(),due=0,busy=false,failures=0;
  let watch=null,received=false,me=0;
  const ready=z=>z===zone && joined && !failures && performance.now()-stamp<3200;
  const now=()=>frame?frame.now+performance.now()-stamp:Date.now();
  function hit(m){
    const hp=s.elevator.metropolis.hp;
    if(ready(metroZone(s.floor))) pending=Math.min(hp,pending+Math.max(0,hp-m.hp));
    m.hp=hp;
  }
  function advance(z,m,dt,strike){
    if(!ready(z))return;
    if(m.impact && (m.impact.left-=dt)<=0)delete m.impact;
    const dx=frame.x-m.x;
    m.vx=Math.abs(dx)>1?Math.sign(dx)*Math.min(205,Math.abs(dx)*12):0;
    m.x=Math.abs(dx)>180?frame.x:m.x+m.vx*dt;
    const a=frame.move;
    if(!a || a[0]<=struck){delete m.cast;return;}
    const cast=adamCast(a[1],a[2],a[3],a[4],z.left,z.right);
    const clock=frame.combat+Math.min(450,performance.now()-stamp)*frame.rate/100;
    cast.left=Math.max(0,(a[5]-clock)/1000);
    m.dir=Math.sign(cast.aim-cast.origin)||1;
    m.cast=cast;
    if(!cast.left){struck=a[0];strike();}
  }
  function reset(z){
    if(visit){
      received=false;
      void cloud.request('adam_leave',{visit}).catch(()=>{});
    }
    zone=z;visit=z?crypto.randomUUID():'';
    joined=false;seq=0;pending=0;packet=null;saving=!!z;
    struck=-1;due=0;failures=0;tracks.clear();
  }
  async function collect(z,b,token){
    busy=true;
    const enter=z && !joined;
    try{
      if(enter && saving){
        if(await cloud.save()===false)throw Error();
        if(token!==visit || z!==metroZone(s.floor))return;
        saving=false;
      }
      if(z && !packet){
        const pose=starPose(s.hero);
        pose[0]=Math.min(1510,Math.max(372,pose[0]));
        pose[1]=Math.min(264,Math.max(60,pose[1]));
        packet={visit:token,pose};
        if(!enter){
          const damage=Math.floor(pending);
          pending-=damage;
          const control=sagePinned(s.hero,metroBoss(z))?'pin':dimensionSlow(s.hero)?'slow':'';
          Object.assign(packet,{seq:seq+1,cycle:b.cycle,damage,control});
        }
      }
      const r=await cloud.request(enter?'adam_join':z?'adam_sync':'adam_watch',packet??{});
      if(visit!==token || b!==s.elevator.metropolis || s.dead ||
          (z?z!==metroZone(s.floor):metroZone(s.floor)?.sector===10)){
        if(enter && r.result==='ok')void cloud.request('adam_leave',{visit:token}).catch(()=>{});
        return;
      }
      if(r.result==='slow'){due=performance.now()+140;return;}
      if(r.result==='expired' || r.result==='locked'){
        reset(z);failures=1;due=performance.now()+1100;return;
      }
      if(r.result!=='ok' || !Number.isSafeInteger(r.hp) || r.hp<0 || r.hp>adamHP)throw Error();
      failures=0;received=true;frame=r;stamp=performance.now();packet=null;
      if(!b.online || r.cycle!==b.cycle || !r.hp){pending=0;struck=-1;}
      if(r.me)me=r.me;
      if(z){
        joined=true;seq=r.seq;
        tracks=starTracks(tracks,r.people??[],me,stamp,true,r.names);
        if(enter && r.move && r.combat>=r.move[5])struck=r.move[0];
      }
      const reward=applyAdamWorld(s,z,r,emit);
      // 等待重生只需校時。核心外只在看戰報、接近入口或仍有貢獻待結算時查詢。
      const delay=r.until?Math.max(120,Math.min(z?2300:45000,r.until-r.now+30)):
        z?tracks.size>6?390:r.active || pending || tracks.size || Math.abs(s.hero.vx)>1?215:620:8000;
      due=stamp+delay;
      if(reward){
        if(await cloud.save()===false)throw Error();
        due=Math.min(due,performance.now()+750);
      }
    }catch{
      if(visit!==token)return;
      tracks.clear();due=performance.now()+Math.min(7000,800*2**failures++);
    }finally{busy=false;}
  }
  function tick(){
    const b=s.elevator.metropolis,street=metroZone(s.floor);
    const z=b && !s.dead && street?.sector===10?street:null;
    if(zone!==z)reset(z);
    if(!b || s.dead || !s.elevator.guildChat || !z && globalThis.document?.hidden)return;
    const look=!!street || atPort(s.hero);
    if(look!==watch){watch=look;due=0;}
    if(busy || !z && received && !look && !b.score['p'+me] && !b.until)return;
    if(performance.now()>=due)void collect(z,b,visit);
  }
  const link={ready,hit,advance,tick,now,refresh(){due=0;},
    name(id){return starName(id,frame?.names?.[id]);},
    get me(){return me;},get tracks(){return zone?tracks:null;},
    get status(){return failures?'連線中斷 · 重試中':!received || zone && !ready(zone)?'同步全服戰況中':'';}};
  adamSessions.set(s,link);
  return link;
}
