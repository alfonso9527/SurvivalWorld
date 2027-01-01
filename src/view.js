import { strikeLevel } from './handling.js';
import { skillGesture, skillAccent } from '../assets/skill-motion.js';
import { warmLegend } from '../assets/legend-brush.js';
import { swingProgress } from '../assets/attack-motion.js';
import { readReaper } from './legion-battle.js';
import { courtDomain } from '../assets/court-domain.js';
import { regalRide } from '../assets/regal-ride.js';
import { contractRide } from '../assets/contract-ride.js';
import { courtSeat, courtRig } from './sovereign.js';
import { drawFrontier } from '../assets/horizon.js';
import { drawPartners } from '../assets/partner-art.js';
import { paintAdam } from '../assets/adam.js';
import { metroArch, metroScene, metroOath } from '../assets/metro.js';
import { metroZone, metroGate, metroBoss } from './metro.js';
import { drawPort } from '../assets/plaza.js';
import { atPort } from './plaza-data.js';
import { makeContact } from '../assets/contact.js';
import { drawRift, riftArch, riftMarkFoe, riftMantle } from '../assets/rift-art.js';
import { riftHere, riftThemes } from './rift.js';
import { zeroCabin } from '../assets/zero-art.js';
import { drawRadio, radioTransit } from '../assets/anomaly-art.js';
import { godBack, godDoll, godFront, godCaption } from '../assets/divine-art.js';
import { drawEcho } from '../assets/outpost-art.js';
import { sovereignPose } from '../assets/reaper-aura.js';
import { graveBack, graveFront, graveAura } from '../assets/reaper-art.js';
import { bloodBack, bloodAvatar, bloodTrails, bloodFrame } from '../assets/blood-art.js';
import { readBlood } from './blood-state.js';
import { shadowBack, shadowFront, shadowCaption } from '../assets/shadow-art.js';
import { readShadows, hiddenAssassin } from './assassin-state.js';
import { archeryBack, archeryFront } from '../assets/archery.js';
import { readBow } from './bow-state.js';
import { timeStop } from './blade-end.js';
import { endCamera, endCaption, endScene } from '../assets/blade-end.js';
import { bladeDimensionArt } from '../assets/blade-dimension.js';
import { dimensionHidden, dimensionOf, exchangeTarget } from './blade-dimension.js';
import { bladeAfterimages } from '../assets/sword-arts.js';
import { swordWarning } from '../assets/sword.js';
import { inWorldRoom } from './world-rooms.js';
import { expeditionRoom, expeditionWeather } from '../assets/expedition.js';
import { groundGear } from './ground-gear.js';
import { drawGroundGear } from '../assets/supplies.js';
import { gridPower } from './grid.js';
import { clockWarning } from '../assets/clocktower.js';
import { clockCenter } from './raid-data.js';
import { raidStage, drawRoomWarnings } from '../assets/raid-fx.js';
import { drawRaidActor } from '../assets/raid-animation.js';
import { realmBackdrop, drawRealm, realmLabel } from '../assets/realm.js';
import { guildBackdrop, drawGuild } from '../assets/guild.js';
import { havenCrowd } from '../assets/haven.js';
import { atHaven } from './haven-data.js';
import { searchSpots, searchKinds } from './living-data.js';
import { drawSearchSpot, searchIcon } from '../assets/living.js';
import { paintErrand } from '../assets/errand.js';
import { guideDrone } from '../assets/navigation.js';
import { guidePoint, companionPose } from './navigation.js';
import { farmPainter } from '../assets/farm-scene.js';
import { frontierPerson } from './horizon.js';
import { hatchX } from './cabin-visit.js';
import { quartersHatch, drawRebel, privateCabin, paintCabinLife } from '../assets/quarters.js';
import { canVisitPost } from './outpost.js';
import { makeFarmScene } from './farm-scene.js';
import { drawFarm } from '../assets/farm.js';
import { disasterScene, fieldFixtures, fieldMarkers, drawInfected } from '../assets/disaster.js';
import { makeCombatFeedback } from './combat-feedback.js';
import { drawDamage } from '../assets/damage.js';
import { drawPactCast } from '../assets/pact-cast.js';
import { makeSpiritMotion } from './spirit-motion.js';
import { makeEnemyMotion } from './enemy-motion.js';
import { gaitTextures } from '../assets/enemy-strides.js';
import { hunterType } from './enemy-types.js';
import { drawAbyss } from '../assets/abyss.js';
import { drawHunter } from '../assets/hunters.js';
import { drawContractField, drawSeal } from '../assets/contract-effects.js';
import { drawSpirits } from '../assets/spirits.js';
import { worldById } from './destinations.js';
import { collapsing } from './world.js';
import { dollLayout } from '../assets/doll.js';
import { upstairs, artEffect } from '../assets/powers.js';
import { bottom, fieldCargo, BAY } from './building.js';
import { landscape, extension, landmark } from '../assets/world.js';
import { passageClosed, hiddenEntrance } from './expedition.js';
import { area } from './regions.js';
import { pulseRange } from './workshop.js';
import { BASE, GATE, LENGTH, GOODS } from './data.js';
import { furniture } from './physics.js';
import { makeMotion } from './motion.js';
import { edge, placement } from './game.js';
import { skyline, district } from '../assets/city.js';
import { drawTravelers } from '../assets/starport.js';
import { hero } from '../assets/actors.js';
import { gate, platform, wall, prop, prize } from '../assets/props.js';
import { rect, glow, fade, line, seed, textAt } from '../assets/paint.js';

export function makeView(canvas,fixed=false) {
  const c=canvas.getContext('2d',{alpha:false});
  let prefs={self:100,others:100,impact:true},surfaceFX,holdUntil=0,nextImpact=0;
  const configure=options=>{prefs=options;};
  // 部分技能自行改寫 globalAlpha。先合成再調透明，敵方預警與角色本體另繪。
  function layer(opacity,paint){
    if(opacity>=100){paint(c);return;}
    if(!opacity)return;
    if(!surfaceFX)surfaceFX=document.createElement('canvas').getContext('2d');
    const target=surfaceFX.canvas;
    if(target.width!==canvas.width || target.height!==canvas.height){
      target.width=canvas.width;target.height=canvas.height;
    }
    surfaceFX.resetTransform();surfaceFX.clearRect(0,0,target.width,target.height);
    surfaceFX.save();surfaceFX.setTransform(c.getTransform());surfaceFX.imageSmoothingEnabled=c.imageSmoothingEnabled;
    paint(surfaceFX);surfaceFX.restore();
    c.save();c.resetTransform();c.globalAlpha=opacity/100;c.drawImage(target,0,0);c.restore();
  }
  let nextBounds=0,overlays=[];
  function hudBounds(){
    if(fixed || !feedback.numbers.length)return [];
    const now=performance.now();
    if(now>=nextBounds){
      nextBounds=now+100;
      const r=canvas.getBoundingClientRect();
      if(!r.width||!r.height)return [];
      const sx=canvas.width/r.width,sy=canvas.height/r.height;
      overlays=[...document.querySelectorAll('.status.panel,#radar,#vitals,#bar .combatKeys,#pocketBar,.fieldWindow,#hint')]
        .map(n=>n.getBoundingClientRect()).filter(b=>b.width&&b.height)
        .map(b=>[(b.left-r.left-3)*sx,(b.top-r.top-3)*sy,(b.right-r.left+3)*sx,(b.bottom-r.top+3)*sy]);
    }
    const m=c.getTransform().inverse();
    return overlays.map(([l,t,r,b])=>({left:l*m.a+m.e,top:t*m.d+m.f,right:r*m.a+m.e,bottom:b*m.d+m.f}));
  }
  let aimMap;
  canvas.addEventListener?.('pointerdown',e=>{
    if(!aimMap || e.button!==0) return;
    const {targets,bow,inverse}=aimMap,r=canvas.getBoundingClientRect();
    const pt=inverse.transformPoint({x:(e.clientX-r.left)*canvas.width/r.width,y:(e.clientY-r.top)*canvas.height/r.height});
    const distance=o=>Math.hypot(o.x-pt.x,o.y-(o.big?42:22)-pt.y);
    const chosen=targets.filter(o=>o.hp>0 && distance(o)<(o.big?60:34)).sort((a,b)=>distance(a)-distance(b))[0];
    const m=readBow(bow);
    if(m && chosen) m.lock=m.pinned=chosen;
  });
  const farmLayout=makeFarmScene(),paint=farmPainter();
  const motion=makeMotion(),enemies=makeEnemyMotion(),spirits=makeSpiritMotion();
  gaitTextures();
  const drawStage=raidStage();
  const contact=makeContact();
  let realm,tower,sky, street, streetWorld, streetLit, floor, shake=0, particles=[];
  const scenes=new Map();
  // 命中座標固定於世界，移動或轉身時不跟著施法者移動。
  let shot;
  const strikes=new WeakMap(),feedback=makeCombatFeedback();
  const r=seed(432);
  const rain=Array.from({length:290},()=>[r()*1200,r()*320,1+r()*4]);
  let partnerInset=0;
  const vitals=canvas.ownerDocument?.getElementById('vitals');
  function measurePartners(){
    partnerInset=0;
    if(!vitals || canvas.width>440)return;
    const scene=canvas.getBoundingClientRect(),bars=vitals.getBoundingClientRect();
    if(scene.height && bars.height)partnerInset=Math.max(0,Math.min(56,BASE+12-(bars.top-scene.top)*360/scene.height));
  }
  function resize() {
    const aspect=canvas.clientWidth/canvas.clientHeight;
    canvas.height=360;
    canvas.width=Math.round(360*aspect);
    c.imageSmoothingEnabled=false;
    measurePartners();
  }
  if(fixed)c.imageSmoothingEnabled=false;
  else {
    new ResizeObserver(resize).observe(canvas);
    if(vitals)new ResizeObserver(measurePartners).observe(vitals);
    resize();
  }
  function effect(kind,x,y,cue,number) {
    if(number) feedback.hit(x,y,number);
    const level=strikeLevel(kind,number);
    if(level && prefs.impact){
      const now=performance.now();
      if(now>=nextImpact){holdUntil=now+[0,28,44,58][level];nextImpact=now+120;}
    }
    if(kind==='hit' || kind==='critical' || kind==='hurt') contact.add(kind,x,y);
    if(kind==='place' && cue?.key) {feedback.cast(cue);return;}
    if(kind==='swing') {shot=cue && {...cue,startX:x,startY:y};return;}
    if(cue?.unit) strikes.set(cue.unit,{x,y,dir:cue.dir,special:cue.special,left:cue.left,right:cue.right});
    if(kind==='critical') kind='hit';
    if((prefs.impact || kind!=='hit') && ['hit','hurt','break'].includes(kind)) shake=Math.max(shake,kind==='hit'?1.25:3);
    if(x===undefined || cue) return;
    const color=kind==='hurt'?'#ff6443':kind==='pickup'?'#55ffee':'#ffcd67';
    if(particles.length>300) particles.splice(0,15);
    for(let i=0;i<15;i++) {
      particles.push({x,y,vx:(r()-.5)*153,vy:-r()*110-10,life:.15+r()*.32,color:i%3?color:'#fff7dd'});
    }
  }
  function sync(s) { motion.sync(s,canvas.width);enemies.sync(s);spirits.sync(s); }
  function advance(s) { motion.advance(s,canvas.width);enemies.advance(s);spirits.advance(s); }
  let droneX,droneY;
  function draw(s,t,dt,alpha=1,guide=null,host=null,travelers=null,teaching=false,visit=null,guests=null,allies=[]) {
    const f=s.floor, w=canvas.width;
    const lit=!!gridPower(s.elevator);
    const doors=[],curtains=[];
    if(streetWorld!==f.world || streetLit!==lit) {
      streetLit=lit;
      streetWorld=f.world;
      street=district(f.theme,worldById(f.world.id),f.world.region,lit);
      sky=skyline(f.theme);
    }
    const a=area(f);
    const rift=riftHere(f);
    if(a!==floor) {
      contact.clear();
      if(floor) {shot=null;feedback.clear();}
      floor=a;particles=[];scenes.clear();shake=0;
    }
    if(s.travel || s.dead) feedback.clear();
    shake=Math.max(0,shake-24*dt);
    const stop=!s.dead && !s.travel && timeStop(s.hero);
    let {cam:baseCam,lift:cameraLift,x,y,walk,stride,gait}=motion.sample(s,w,stop?1:alpha,stop?0:shake*Math.sin(115*t));
    // 直向小螢幕預留神明操作列與夥伴腳下的血條，場景與互動提示同步抬高。
    const entering=visit && !visit.entered;
    if(entering){stride=1;walk=Math.sin(visit.progress*Math.PI*4);}
    const pals=s.hero.partners;
    const godInset=s.hero.divine && w<360 && canvas.clientHeight?Math.max(0,Math.min(56,(s.duel?274:249)*360/canvas.clientHeight-100)):0;
    const inset=pals && (pals.active || pals.slots.some(Boolean))?Math.max(godInset,partnerInset):godInset;
    const lift=cameraLift-(s.duel?0:inset);
    const streetZone=metroZone(f),arenaBoss=metroBoss(streetZone);
    const core=streetZone?.sector===10;
    const wings=core && s.hero.legion?.rows.filter(r=>r.out && r.d.grade===3).length>=5;
    const gap=(arenaBoss?.x??x)-x;
    const echoField=dimensionOf(s.hero),formation=core && !stop && echoField?.left;
    // 視野須同時容納最外側的七影、可交換的位置及玩家，避免直向螢幕裁掉右翼。
    const span=core?Math.max(445,Math.abs(gap)+(wings?494:formation?396:260)):w;
    // 騎乘時以地面為軸拉遠鏡頭，人物與坐騎維持等比例，避免高空撞到樓層標題。
    const royal=courtSeat(s.hero),pact=s.hero.pack?.riding && !s.hero.carry;
    const clearance=royal===4?251:royal?223:pact?(s.hero.pack.saddle===10?174:128):0;
    const aerial=clearance && !s.dead && !s.travel?Math.min(1,royal===4?w/475:royal?w/327:1,(316-(w<370?92:74))/Math.max(1,316-y-lift+clearance)):1;
    const factor=Math.min(aerial,w/span),axisY=aerial<1?316:241;
    const cam=stop && core && stop.targets.length===1?endCamera(stop,(stop.targets[0].x+x-w)*.5,w,true):
      stop && !s.duel?endCamera(stop,baseCam,w):streetZone?.sector===10?
      Math.round((x+(arenaBoss?.x??x))/2-w/2):baseCam;
    // 角色、搬運物、技能、影子及頭頂提示共用同一個畫面位置。
    const p={...s.hero,x,y,attackPhase:swingProgress(s.hero)};
    if(prefs.impact && p.swing && performance.now()<holdUntil && p.attackPhase<.4)p.attackPhase=.30;
    if(p.bow || p.assassin || p.pack || p.legion)warmLegend();
    p.gesture=s.dead || s.travel || stop || s.duel?.result?null:skillGesture(p);
    const axisX=aerial<1 && !s.duel && !streetZone && a===f?Math.min(w/2,Math.max(0,cam)*factor/(1-factor)):w/2;
    const hudX=q=>(axisX+(q-cam-axisX)*factor)/w*100;
    const hudY=q=>(axisY+(q+lift-axisY)*factor)/360*100;
    c.fillStyle='#091b30';c.fillRect(0,0,w,360);
    const visible=o=>o.x>=cam-100-(w/factor-w)/2 && o.x<cam+w+100+(w/factor-w)/2;
    c.save();
    let zoom=1;
    if(s.duel) {
      // 新房間的雙側機關都必須留在視野中，拾取時切回雙方的距離。
      const chamber=s.duel.raid && s.duel.tier && !s.duel.result;
      const span=chamber?2*Math.max(197,Math.abs(s.hero.x-clockCenter)+30):Math.abs(s.hero.x-a.enemies[0].x)+116;
      zoom=Math.min(1,w/span);
      if(inset) c.translate(0,-inset);
      c.translate(w/2,BASE);c.scale(zoom,zoom);c.translate(-w/2,-BASE);
      if(chamber) c.translate(cam+w/2-clockCenter,0);
    }
    if(factor<1) {
      c.translate(axisX,axisY);c.scale(factor,factor);c.translate(-axisX,-axisY);
      if(aerial<1 && !s.duel){
        const top=axisY*(1-1/factor)-Math.abs(lift);
        fade(c,-axisX/factor,top,2*w/factor,-top+2,'#081427','#152a42');
        for(let j=0;j<46;j++)rect(c,(j*173)%w/factor-axisX*(1/factor-1),top+(j*37) % Math.max(1,-top),1.4,1.4,'#8ab6d589');
      }
    }
    c.translate(-cam,lift);
    if(s.duel?.raid) drawStage(c,s.duel,t,zoom);
    else if(s.duel) drawRealm(c,realm??=realmBackdrop(),t);
    else if(atPort(p)) {drawPort(c,f,p,t,cam,w);metroArch(c,metroGate,t);drawTravelers(c,p,t,cam,w,travelers,prefs.others/100);}
    else if(p.guild) drawGuild(c,tower??=guildBackdrop(),p,t);
    else if(a===f && cam<LENGTH) {
      const skyX=Math.round(cam*.62);
      c.drawImage(sky,skyX,0);
      if(atHaven(f) && skyX+sky.width<cam+w) c.drawImage(sky,skyX+sky.width,0);
      c.drawImage(street,0,0);
      const farm=s.home.farmSites?{layout:farmLayout(s.home),align:s.home.farmAlign,paint,time:t}:null;
      const rooms=s.home.lodging?.rooms;
      const hatch=rooms?.length && !s.duel && !p.guild && f.room===-1?(level,bay,y)=>{
        const index=rooms.findIndex(r=>r.key===level+':'+bay);
        if(index<0)return;
        const x=hatchX(bay),id=rooms[index].ids[0],care=s.home.lodging.people[id];
        const guest=visit?.room===index && visit.id===id && visit.key===rooms[index].key;
        if(care && guest && visit.entered){
          c.save();c.translate(x-BAY/2,y-141);c.scale(BAY/200,.865);
          paintCabinLife(c,s,{...frontierPerson(s.home,id),id,care},t);
          c.restore();
        }else if(care)curtains.push({x,y,guest});
        else quartersHatch(c,t,x,y);
        if(canVisitPost(s))doors.push({x:hudX(x),y:hudY(y-113),index,closed:!!care});
      }:null;
      extension(c,s.elevator,cam,w,farm,lit,hatch);
      gate(c,f,s.elevator,t,lit);
      drawFarm(c,s.home,t);
      upstairs(c,s.elevator,cam,w,lift,farm,lit,hatch);
    }
    if(streetZone) metroScene(c,s,t,cam-(w/factor-w)/2,w/factor);
    else if(rift) drawRift(c,f,rift,cam,w,t);
    else for(const z of a===f?f.zones:[a]) {
      if(z.left>cam+w/factor || z.right<cam-w*(1/factor-1)) continue;
      if(!scenes.has(z)) {
        if(scenes.size>=4) scenes.delete(scenes.keys().next().value);
        scenes.set(z,landscape(z,a!==f,inWorldRoom(f)?f.world.id:null));
      }
      c.drawImage(scenes.get(z),z.left,0);
    }
    if(aerial<1 && !s.duel)fade(c,cam-w,0,3*w,54,'#152a42','#152a4200');
    if(!streetZone && !s.duel && !p.guild && atHaven(f)) havenCrowd(c,cam,w,t,x);
    if(a===f) disasterScene(c,f,cam,w,t);
    if(royal && !p.guild && !s.dead && !s.travel && !s.duel)
      courtDomain(c,p,readReaper(p),t,cam-axisX*(1/factor-1),w/factor,BASE);
    if(a===f) drawFrontier(c,s,t,cam,w,lift);
    for(const o of a.sites) if(visible(o) && !passageClosed(f,o) && !hiddenEntrance(f,o)) {
      if(f.rift && o.type==='enter' && o.to===f.rift.room) {
        const theme=riftThemes[f.rift.family];
        riftArch(c,o.x,theme.tone,t,theme.name);
      } else landmark(c,f,s.home,o,t);
    }
    if(!(a.broken>0)) for(const o of a.ledges) if(visible(o)) platform(c,o);
    for(const b of a.blocks) if(b.hp && visible(b)) wall(c,b);
    if(!s.duel) drawRadio(c,s,t);
    if(a===f && !s.duel && s.elevator.zero) zeroCabin(c,s,t);
    function shadow(x,w) {
      c.fillStyle='#07101ebd';c.beginPath();c.ellipse(x,BASE+2,w,3,0,0,Math.PI*2);c.fill();
    }
    if(f.started) for(const o of searchSpots(f)) if(visible(o)) drawSearchSpot(c,o,BASE,a.searched?.includes(o.type),t);
    for(const o of furniture(s)) if(visible(o)) {
      const y=bottom(o);
      if(y===BASE) shadow(o.x,GOODS[o.type].w*.65);
      else rect(c,o.x-GOODS[o.type].w/2,y,GOODS[o.type].w,2,'#b6935d');
      prop(c,o.type,o.x,y,o.x<GATE && !!s.home.hearth,t);
      if(f.started && !f.tutorial && !f.arena && fieldCargo(o) && !o.searched && Object.hasOwn(searchKinds,o.type))
        searchIcon(c,o.x,y-GOODS[o.type].h-12,t);
    }
    for(const door of curtains)privateCabin(c,door.x,door.y,t,door.guest,BAY);
    if(!lit && a===f && !s.duel && !p.guild && cam<GATE) {
      rect(c,cam,-lift,GATE-cam+10,BASE+lift,'#020b1bc9');
    }
    if(guide && !guide.phase && a===f) {
      const tx=guidePoint(s,guide),target=guide.target;
      const top=target?bottom(target)-GOODS[target.type].h-30:BASE-(guide.step===4?100:112);
      if(tx!=null && teaching && guide.step>0){
        const dx=Math.max(cam+20,Math.min(cam+w-20,tx));
        const follow=1-Math.exp(-10*dt);
        droneX=(droneX??x)+(dx-(droneX??x))*follow;
        droneY=(droneY??BASE-96)+(top-(droneY??BASE-96))*follow;
        if(target){
          const d=GOODS[target.type],y=bottom(target)-d.h;
          c.save();c.strokeStyle='#ffdd78';c.lineWidth=2;
          c.shadowColor='#ffab30';c.shadowBlur=6+3*Math.sin(5*t);
          c.strokeRect(target.x-d.w/2-3,y-3,d.w+6,d.h+6);c.restore();
        }
        guideDrone(c,x,droneX,droneY,cam,w,t,guide.control==='left'||guide.control==='right');
      }else if(tx!=null)guideDrone(c,x,tx,top,cam,w,t,guide.control==='left'||guide.control==='right');
    }else {droneX=undefined;droneY=undefined;}
    const ground=[];
    for(const o of a.loot) if(!p.guild && visible(o)) {
      if(groundGear(o.type)) ground.push(o);
      else prize(c,o.type,o.x,o.y-14+Math.sin(t*3+o.x)*2,t);
    }
    expeditionRoom(c,f,t,x);
    const sites=a===f?fieldFixtures(c,f,cam,w,t,p.x):[];
    drawEcho(c,s,t);
    const blood=p.blood && !s.dead && !s.travel && !p.guild;
    const bloodMid=s.duel?.raid && s.duel.tier && !s.duel.result?clockCenter:cam+w/2;
    const frameBlood=blood && bloodFrame(p,bloodMid,w,zoom,lift);
    const aura=courtSeat(p)?null:sovereignPose(p,t,s.dead,s.travel,stride);
    const assassin=p.assassin && !s.dead && !s.travel && !p.guild;
    const list=assassin && readShadows(p.assassin)?.list;
    const archer=p.bow && !s.dead && !s.travel && !p.guild;
    aimMap=archer?{targets:a.enemies,bow:p.bow,inverse:c.getTransform().inverse()}:null;
    if(p.legion && !s.dead && !s.travel) graveBack(c,s,cam,w,t,hero,aura,prefs.self/100);
    if(p.divine || aura || blood || assassin || archer || p.pack || feedback.casts.length)layer(prefs.self,c=>{
      if(p.divine && !s.dead && !s.travel) godBack(c,s,p,a,t);
      if(aura) graveAura(c,p,aura);
      if(blood) bloodBack(c,p,t,hero,frameBlood);
      if(assassin) shadowBack(c,p,cam,w,t,visible);
      if(archer) archeryBack(c,p,t,hero,visible,cam-axisX*(1/factor-1),w/factor);
      if(!s.dead && !s.travel) drawContractField(c,p,t,a.enemies);
      for(const fx of feedback.casts) drawPactCast(c,fx,false);
    });
    if(s.duel?.raid) {
      const boss=a.enemies[0];
      drawRaidActor(c,boss,s.duel,t,a.loot[0]?.toss);
      if(boss.hp>0 && !s.duel.room?.mirrors) drawSeal(c,boss,p);
    } else if(s.duel) {
      const foe=a.enemies[0],stride=Math.min(1,Math.abs(foe.vx)/145);
      shadow(foe.x,19);
      drawContractField(c,foe,t,[p]);
      c.save();c.globalAlpha=.83;
      drawSpirits(c,foe,t,strikes,false);
      c.restore();
      hero(c,foe,t,false,Math.sin(t*14)*stride,stride,foe.swing?s.duel.shot:null);
      if(foe.legion) graveFront(c,foe,cam,w);
      artEffect(c,foe,t);
      drawSeal(c,foe,p);
    } else for(const m of a.enemies) if(visible(m) || m.wind || m.burst) {
      shadow(m.x,m.big?33:21);
      const type=hunterType(m);
      if(m.mutant) glow(c,m.x,m.y-23,42,"#b4f8369e");
      if(rift && m.elite===3 && m.hp>0) riftMantle(c,m,rift,t);
      if(m.adam) {paintAdam(c,m.x,m.y,m.dir,m.hp,t,m.cast,m.impact,false,!!m.vx);continue;}
      if(m.undead) drawInfected(c,m,t,enemies.frame(m));
      else if(type && !type.travel) drawHunter(c,m,type,t,enemies.frame(m));
      else drawAbyss(c,m,t,enemies.frame(m));
      drawSeal(c,m,p);
      if(rift && m.elite && m.hp>0) riftMarkFoe(c,m,rift,t);
      if(m.practice) {
        rect(c,m.x-23,m.y-63,46,13,'#392818');
        textAt(c,'練習怪',m.x,m.y-57,9,'#ffdf81');
      }
      if(m.trial) {
        const y=m.y-(m.big?77:59);
        glow(c,m.x,y,26,'#b88dff77');
        rect(c,m.x-22,y-7,44,14,'#251b42');
        textAt(c,'試煉守衛',m.x,y,9,'#ebcaff');
      }
      if(m.ice>0) {glow(c,m.x,m.y-16,32,'#76d8ffb0');rect(c,m.x-17,m.y-3,34,3,'#b9f6ff');}
    }
    for(const ally of allies){
      const q={...ally.p};
      if(!visible(q))continue;
      c.save();
      const stride=Math.min(1,Math.abs(q.vx)/110),gait=t*14;
      drawSpirits(c,q,t,strikes,false,null,null,prefs.others/100);
      const ride=q.pack?contractRide(c,q,t,stride,gait,strikes):q.legion?regalRide(c,q,t,stride,gait):null;
      const lift=drawPartners(c,{...s,hero:q},q,t,stride,gait,cam,w)||ride?.lift||0;
      q.y-=lift;q.seated=!!lift && !ride?.stand;
      if(q.carry)prop(c,q.carry.type,q.x,q.y-65);
      hero(c,q,t,!!ally.down,Math.sin(gait)*stride,stride,null);
      if(!ally.down && (q.swing || q.career.flash)){
        c.save();c.globalAlpha*=prefs.others/100;
        c.strokeStyle=q.career.flash?'#ffdb83':'#8fffea';c.lineWidth=2.5;
        c.beginPath();c.ellipse(q.x+q.dir*27,q.y-22,24,16,0,q.dir===1?-1.4:1.7,q.dir===1?1.4:4.5);c.stroke();c.restore();
      }
      c.fillStyle='#091b29';c.fillRect(q.x-22,q.y-69,44,4);
      c.fillStyle=ally.down?'#ff9476':'#68ebcb';c.fillRect(q.x-22,q.y-69,44*q.hp/q.max,4);
      c.font='bold 10px sans-serif';c.textAlign='center';c.strokeStyle='#06101b';c.lineWidth=3;
      const tag=ally.down?'E 救援':ally.name;
      c.strokeText(tag,q.x,q.y-72);c.fillText(tag,q.x,q.y-72);c.restore();
    }
    if(core) drawTravelers(c,p,t,cam-(w/factor-w)/2,w/factor,travelers,prefs.others/100);
    if(!s.dead && !s.travel) drawSpirits(c,p,t,strikes,false,spirits,s.duel?.raid && s.duel.tier && !s.duel.result?a.enemies[0].x:null,prefs.self/100);
    if(p.pulse) {
      const radius=pulseRange(p)*(1-p.pulse/.44);
      const origin=royal?courtRig(p,readReaper(p)).lift:0;
      c.save(); c.translate(p.x,p.y-origin-20);c.scale(1,.68);
      glow(c,0,0,radius,'#78f4ff55');
      c.globalAlpha=p.pulse*2.4;
      for(const d of [0,6]) {
        c.beginPath();c.arc(0,0,radius+d,0,Math.PI*2);
        c.strokeStyle=d?'#4eeaff':'#fbffff';c.lineWidth=d?3:1;c.stroke();
      }
      c.restore();
    }
    const vanished=!s.dead && !s.travel && dimensionHidden(p);
    if(!stop && p.swordplay && !s.dead && !s.travel) {
      layer(prefs.self,c=>{
        bladeDimensionArt(c,p,cam-(w/factor-w)/2,w/factor,t,hero,exchangeTarget(s,echoField));
        if(!vanished) bladeAfterimages(c,p,t,hero);
      });
    }
    if(!stop && !list && !vanished) shadow(p.x,19);
    const layout=dollLayout(p.look?.hat,p.carry?GOODS[p.carry.type].h:0);
    const bloodFx=blood && readBlood(p.blood);
    const crownSpace=frameBlood?.pose?frameBlood.pose.rise+
      (bloodFx.buff.bnGod?38:0)+(bloodFx.buff.bnRealm?54:bloodFx.buff.bnAncestor?19:0):0;
    const extra=p.legion && !p.carry?25:p.pack?.possession?Math.max(0,82-layout.cargo):0;
    const cargo=layout.cargo+extra,hint=royal?167:layout.hint+extra+crownSpace,scale=layout.scale;
    if(p.carry) {
      const item=placement(s);
      if(item) {
        const previewX=item.x===Math.round(s.hero.x)?p.x:item.x;
        c.globalAlpha=.42;prop(c,item.type,previewX,bottom(item));c.globalAlpha=1;
        rect(c,previewX-GOODS[item.type].w/2,bottom(item),GOODS[item.type].w,2,'#77ffb4');
      }
      c.save();c.translate(p.x,p.y-cargo);
      c.scale(scale,scale);prop(c,p.carry.type,0,0);c.restore();
    }
    const ridePose=s.dead || s.travel?null:p.pack?contractRide(c,p,t,stride,gait,strikes):p.legion?regalRide(c,p,t,stride,gait):null;
    const saddle=drawPartners(c,s,p,t,stride,gait,cam,w)||ridePose?.lift||0;
    p.rideLift=saddle;
    if(!list && !vanished)layer(prefs.self,c=>skillAccent(c,p,p.gesture,saddle+(frameBlood?.pose?.rise||0)));
    if(entering){
      const depth=visit.progress;
      c.save();c.translate(p.x,p.y-depth*16);c.scale(1-depth*.22,1-depth*.22);c.translate(-p.x,-p.y);
    }
    p.y-=saddle;p.seated=!!saddle && !ridePose?.stand;
    if(ridePose?.stand)p.grounded=true;
    if(!p.swing || s.travel || s.dead) shot=null;
    if(s.dead && p.health?.zombie) drawInfected(c,{...p,infectedLook:'ordinary',wind:0},t);
    else if(blood) {
      bloodAvatar(c,p,t,hero,walk,stride,frameBlood);
      const foe=s.duel && !s.duel.raid && readBlood(a.enemies[0].blood);
      if(foe) bloodTrails(c,foe,frameBlood);
    }
    else if(assassin) {
      if(!list || list.age>=5.17) {
        c.save();
        if(!list && hiddenAssassin(p)) c.globalAlpha=.44;
        hero(c,p,t,false,walk,stride,shot);
        c.restore();
      }
      layer(prefs.self,c=>shadowFront(c,p,t,visible));
      if(s.duel && !s.duel.raid) shadowFront(c,a.enemies[0],t,visible);
    }
    else if(p.divine && !s.dead && !s.travel) {
      godDoll(c,s,p,t,walk,()=>hero(c,p,t,false,walk,stride,shot),drawAbyss,drawRaidActor);
      if(!s.duel?.result) layer(prefs.self,c=>godFront(c,p,a,t));
    }
    else if(!stop && !vanished) hero(c,p,t,s.dead,ridePose?0:walk,ridePose?0:stride,shot);
    if(entering)c.restore();
    if(guests?.size && !s.duel && !p.guild && f.room===-1 && !s.travel)drawTravelers(c,p,t,cam,w,guests,prefs.others/100);
    const revolt=s.home?.lodging?.uprising;
    if(revolt && !s.duel && !p.guild && f.room===-1 && !s.travel)drawRebel(c,revolt,frontierPerson(s.home,revolt.id),t);
    if(p.legion && !s.dead && !s.travel) layer(prefs.self,c=>graveFront(c,p,cam,w));
    if(royal && !stop && !vanished)layer(prefs.self,c=>artEffect(c,p,t));
    p.y+=saddle;
    if(p.legion && !s.dead) metroOath(c,p,t);
    if(!royal && !stop && !vanished) layer(prefs.self,c=>artEffect(c,p,t));
    if(archer) {
      layer(prefs.self,c=>archeryFront(c,p,t,visible));
      if(s.duel && !s.duel.raid) archeryFront(c,a.enemies[0],t,visible);
    }
    if(s.duel && !s.duel.raid) {realmLabel(c,a.enemies[0],true);realmLabel(c,p,false);}
    for(const fx of feedback.casts) layer(prefs.self,c=>drawPactCast(c,fx,true));
    contact.draw(c,p,cam,w,lift,dt);
    for(const v of particles) {
      v.x+=v.vx*dt;v.y+=v.vy*dt;v.life-=dt;
      v.vy+=320*dt;
      rect(c,v.x,v.y,2,2,v.color);
    }
    particles=particles.filter(a=>a.life>0);
    if(a===f) fieldMarkers(c,f,cam,w,t,sites);
    if(a===f && !atHaven(f) && (!f.disaster || f.world.id==="flood")) for(const [x,y,d] of rain) {
      const a=(x-t*27-cam*.3+1e6)%1200;
      const b=(y+t*(75+25*d))%305;
      if(a+cam<225 || b>276 || a>w) continue;
      line(c,cam+a,b,cam+a-1,b+d,'#b1ecff33');
      if(b>265) rect(c,a+cam,b,4,1,'#a9eeff40');
    }
    for(let i=0;i<33;i++){
      const a=(i*131+t*3)%w,b=258-((i*37+t*6)%144);
      rect(c,cam+a,b,1,1,a+cam<GATE?'#ffeaa69a':'#89fff699');
    }
    if(!s.duel && !p.guild) expeditionWeather(c,f,cam,w,t);
    if(!s.duel && !f.exploration?.step && f.world.id==='twilight' && !f.protectedTrip && !f.tutorial && f.started) {
      const shade=c.createRadialGradient(x,y-24,60,x,y-24,185);
      shade.addColorStop(0,'#02092000');shade.addColorStop(1,'#020920b0');
      c.fillStyle=shade;
      const left=a===f?Math.max(cam,GATE+10):cam;
      if(cam+w>left) c.fillRect(left,-lift,cam+w-left,360);
    }
    const border=edge(f);
    if(border<cam+w && collapsing(f)) {
      const x=border;
      rect(c,x,0,w,286,'#aa245682'); rect(c,x,0,2,285,'#ff705e');
      glow(c,x,150,37,'#fc2e6a91',7);
    }
    if((p.legion || p.blood || p.assassin || p.swordplay || p.bow) && s.duel?.mark && !s.duel.raid) swordWarning(c,s.duel);
    if(s.duel?.raid && !s.duel.result) {
      if(s.duel.tier) drawRoomWarnings(c,s.duel,p,t);
      else clockWarning(c,s.duel);
    }
    // 裝備畫在角色與契約獸前方。相鄰的名稱分行顯示。
    const rows=[];
    for(const o of ground) {
      let row=0;
      while(rows[row]?.some(x=>Math.abs(x-o.x)<104)) row++;
      (rows[row]??=[]).push(o.x);
      drawGroundGear(c,o,t,cam,w,row);
    }
    const drone=!s.duel && !guide && companionPose(s,x,y,cam,w,lift);
    if(host && host.n!==guide?.n) paintErrand(c,host,cam,w,t,s,host);
    if(guide?.phase) paintErrand(c,guide,cam,w,t,s,host);
    if(drone) guideDrone(c,x,drone.x,drone.y,cam,w,t,false,drone.heading);
    if(stop) endScene(c,p,stop,cam-(w/factor-w)/2,w/factor,t,hero,prefs.self/100);
    if(feedback.numbers.length) {
      const stage=frameBlood?.pose?.moon || frameBlood?.pose?.realm?frameBlood:null;
      drawDamage(c,feedback.numbers,stage?stage.left:cam,stage?stage.width:w,lift,{...(stage||{heroX:x,heroTop:y-45}),avoid:hudBounds()});
    }
    feedback.advance(dt);
    c.restore();
    fade(c,0,0,w,85,'#050d1dca','#06102500');
    if(p.divine && !s.dead && !s.travel && !s.duel?.result) godCaption(c,p,w,zoom,inset);
    if(stop) endCaption(c,stop,w);
    if(list) shadowCaption(c,p,w);
    if(p.hurt>.48) {
      c.globalAlpha=(p.hurt-.48)*3;
      fade(c,0,0,w,75,'#ed3959aa','#ff334400');
      fade(c,0,290,w,70,'#ff334400','#ff334488');c.globalAlpha=1;
    }
    if(s.travel) {
      rect(c,0,0,w,360,'rgba(4,10,20,'+Math.sin(s.travel/1.25*Math.PI)+')');
      radioTransit(c,s,w,t);
    }
    return {aura:!!aura,doors,host:host && host.x>=cam && host.x<=cam+w?{x:hudX(host.x),y:hudY(BASE-70)}:null,
      post:guide?.interactive && guide.x>=cam && guide.x<=cam+w?{x:hudX(guide.x),y:hudY(BASE-70)}:null,
      x:hudX(p.x-(royal && w>460 && !guide?.interactive && !host?.close?97*p.dir:0)),y:hudY(p.y-(guide?.interactive || host?.close?130:hint+saddle))};
  }
  return { sync,advance,draw,effect,farmLayout,configure };
}
