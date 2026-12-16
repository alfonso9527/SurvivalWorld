import { BASE, GATE, LENGTH, GOODS } from './data.js';
import { bound, furniture, inside } from './physics.js';
import { edge, placement } from './game.js';
import { skyline, district } from '../assets/city.js';
import { hero, foe } from '../assets/actors.js';
import { gate, platform, wall, prop, prize } from '../assets/props.js';
import { rect, glow, fade, line, seed } from '../assets/paint.js';

export function makeView(canvas) {
  const c=canvas.getContext('2d',{alpha:false});
  let camera=0, sky, street, theme, floor, shake=0, particles=[];
  const r=seed(432);
  const rain=Array.from({length:290},()=>[r()*1200,r()*320,1+r()*4]);
  function resize() {
    const aspect=canvas.clientWidth/canvas.clientHeight;
    canvas.height=360;
    canvas.width=Math.round(360*aspect);
    c.imageSmoothingEnabled=false;
  }
  new ResizeObserver(resize).observe(canvas);
  resize();
  function effect(kind,x,y) {
    if(['hit','hurt','break'].includes(kind)) shake=kind==='hit'?2:4;
    if(x===undefined) return;
    const color=kind==='hurt'?'#ff6443':kind==='pickup'?'#55ffee':'#ffcd67';
    for(let i=0;i<15;i++) {
      particles.push({x,y,vx:(r()-.5)*153,vy:-r()*110-10,life:.15+r()*.32,color:i%3?color:'#fff7dd'});
    }
  }
  function draw(s,t,dt) {
    const f=s.floor, p=s.hero, w=canvas.width;
    if(theme!==f.theme) {
      theme=f.theme;
      street=district(theme);
      sky=skyline(theme);
    }
    const target=bound(p.x-w*.43,0,Math.max(0,LENGTH+6-w));
    if(f!==floor) {camera=target;floor=f;particles=[];}
    camera+=(target-camera)*(1-Math.exp(-11*dt));
    shake=Math.max(0,shake-24*dt);
    const cam=Math.round(camera+shake*Math.sin(115*t));
    c.fillStyle='#091b30';c.fillRect(0,0,w,360);
    c.drawImage(sky,Math.round(-cam*.38),0);
    c.drawImage(street,-cam,0);
    c.save();c.translate(-cam,0);
    gate(c,f,s.home,t);
    for(const o of f.ledges) platform(c,o);
    for(const b of f.blocks) if(b.hp) wall(c,b);
    function shadow(x,w) {
      c.fillStyle='#07101ebd';c.beginPath();c.ellipse(x,BASE+2,w,3,0,0,Math.PI*2);c.fill();
    }
    for(const o of furniture(s)) {
      shadow(o.x,GOODS[o.type].w*.65);
      prop(c,o.type,o.x,BASE);
    }
    for(const o of f.loot) prize(c,o.type,o.x,o.y-14+Math.sin(t*3+o.x)*2,t);
    for(const m of f.enemies) {
      shadow(m.x,m.big?33:21);
      foe(c,m,t);
    }
    shadow(p.x,19);
    if(p.carry) {
      const item=placement(s);
      if(item) {
        c.globalAlpha=.42;prop(c,item.type,item.x,BASE);c.globalAlpha=1;
        rect(c,item.x-GOODS[item.type].w/2,BASE,GOODS[item.type].w,2,'#77ffb4');
      }
      c.save();c.translate(Math.round(p.x),Math.round(p.y)-55);
      c.scale(.75,.75);prop(c,p.carry.type,0,0);c.restore();
    }
    hero(c,p,t,s.dead);
    for(const v of particles) {
      v.x+=v.vx*dt;v.y+=v.vy*dt;v.vy+=320*dt;v.life-=dt;
      rect(c,v.x,v.y,2,2,v.color);
    }
    particles=particles.filter(a=>a.life>0);
    for(const [x,y,d] of rain) {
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
    const border=edge(f);
    if(border<cam+w && f.elapsed>f.limit-45) {
      const x=Math.max(GATE+1,border);
      rect(c,x,0,w,286,'#aa245682'); rect(c,x,0,2,285,'#ff705e');
      glow(c,x,150,37,'#fc2e6a91',7);
    }
    c.restore();
    fade(c,0,0,w,85,'#050d1dca','#06102500');
    if(p.hurt>.48) {
      c.globalAlpha=(p.hurt-.48)*3;
      fade(c,0,0,w,75,'#ed3959aa','#ff334400');
      fade(c,0,290,w,70,'#ff334400','#ff334488');c.globalAlpha=1;
    }
    if(s.travel) {
      rect(c,0,0,w,360,'rgba(4,10,20,'+Math.sin(s.travel/1.25*Math.PI)+')');
    }
    return {x:(p.x-cam)/w*100,y:((p.y-(p.carry?112:62))/360)*100};
  }
  return { draw,effect };
}
