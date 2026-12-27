import { seed } from './paint.js';
import { godWeapon, divineArts } from '../src/divine-data.js';
import { godScene } from '../src/divine-combat.js';

// 木棍的短敲、金屬顫鳴、火輪破風、拖刀和重斧使用不同的音高與衰減。
// 同一幀多人中招只發出一次敲擊聲。音效節流獨立於技能和傷害。
const shrineTimbre={
  wukong:[196,736,1240,.14],yang:[330,1568,4570,.28],nezha:[294,988,2960,.12],
  guan:[110,1175,1990,.32],xing:[73,390,670,.25]
};
export function shrineSoundCue(actor,kind) {
  if(!actor.divine) return;
  if(kind==='swing') return 'shrine/'+godWeapon(actor).id+'/swing';
  if(kind==='hit' || kind==='critical') return 'shrine/'+godWeapon(actor).id+'/hit';
  const key=actor.career.fx,art=divineArts[key];
  if(kind==='place' && art) {
    const m=godScene(actor);
    if(m?.actions.some(v=>v.at===m.t && v.key===key)) return 'shrine/'+art.god+(art.slot===4?'/ultimate':'/skill');
  }
}
const shrineAudioBank=new WeakMap();
export function playShrineSound(ctx,output,type) {
  if(typeof type!=='string' || !type.startsWith('shrine/')) return false;
  const [,id,kind]=type.split('/');
  if(!Object.hasOwn(shrineTimbre,id)) return false;
  let bank=shrineAudioBank.get(ctx);
  if(!bank) {
    const noise=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.36),ctx.sampleRate);
    const samples=noise.getChannelData(0),next=seed(423);
    for(let i=0;i<samples.length;i++) samples[i]=next()*2-1;
    bank={noise,hit:-1,swing:-1,skill:-1,ultimate:-1};
    shrineAudioBank.set(ctx,bank);
  }
  const at=ctx.currentTime;
  if(at-bank[kind]<(kind==='hit'?.065:.035)) return true;
  bank[kind]=at;
  const [bass,ring,air,tail]=shrineTimbre[id],hit=kind==='hit',heavy=kind==='ultimate';
  function envelope(node,duration,level) {
    const g=ctx.createGain();
    g.gain.setValueAtTime(.0001,at);
    g.gain.linearRampToValueAtTime(level,at+.004);
    g.gain.exponentialRampToValueAtTime(.0001,at+duration);
    node.connect(g);g.connect(output);
  }
  function tone(a,b,d,power) {
    const osc=ctx.createOscillator();
    osc.type='triangle';osc.frequency.setValueAtTime(a,at);osc.frequency.exponentialRampToValueAtTime(b,at+d*.78);
    envelope(osc,d,power);osc.start(at);osc.stop(at+d);
  }
  const wind=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),length=hit?.064:heavy?.35:tail*.74;
  wind.buffer=bank.noise;filter.type='bandpass';
  filter.frequency.setValueAtTime(air*(hit?1.45:.7),at);
  filter.frequency.exponentialRampToValueAtTime(heavy?air*1.8:air*.19,at+length);
  wind.connect(filter);envelope(filter,length,heavy?.27:.16);wind.start(at);wind.stop(at+length);
  tone(bass*(hit?1.55:2.25),bass*(hit?.26:.65),hit?.125:tail,hit?.104:.085);
  if(hit || heavy || kind==='skill') tone(ring*1.06,ring,heavy?.48:tail,heavy?.058:.026);
  if(heavy) {tone(bass*.5,41,.46,.15);tone(ring*.5,ring,.3,.037);}
  return true;
}
