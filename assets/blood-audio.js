import { seed } from './paint.js';

// 每一拍由戰鬥端通知，避免預排整段音軌在暫停或離場後繼續播放。
const bloodNotes={
  bnAncestor:[98,196,294],bnRealm:[147,110,73],bnRelease:[165,330,494],
  bnArms:[294,440,587],bnUndying:[196,147,98],bnMoon:[220,165,110]
};
export function bloodCue(kind,key,moon) {
  if(kind==='bloodSnap' || kind==='bloodBeat') return kind;
  if(kind==='place' && bloodNotes[key]) return key;
  if(moon && !['dead','arrive','leave'].includes(kind)) return null;
  return kind==='critical'?'hit':kind;
}
export function playBloodSound(ctx,output,key) {
  if(!bloodNotes[key] && !['bloodBeat','bloodSnap'].includes(key)) return false;
  const start=ctx.currentTime;
  function tone(delay,length,from,to,power,wave='sine') {
    const osc=ctx.createOscillator(),amp=ctx.createGain(),at=start+delay;
    osc.type=wave;osc.frequency.setValueAtTime(from,at);
    osc.frequency.exponentialRampToValueAtTime(to,at+length*.8);
    amp.gain.setValueAtTime(0,at);amp.gain.linearRampToValueAtTime(power,at+.003);
    amp.gain.exponentialRampToValueAtTime(.0001,at+length);
    osc.connect(amp);amp.connect(output);osc.start(at);osc.stop(at+length);
  }
  function noise(delay,length,pitch,volume) {
    const n=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),amp=ctx.createGain(),at=start+delay;
    n.buffer=ctx.createBuffer(1,Math.ceil(length*ctx.sampleRate),ctx.sampleRate);
    const data=n.buffer.getChannelData(0);
    const random=seed(pitch);
    for(let i=0;i<data.length;i++) data[i]=(random()*2-1)*(1-i/data.length);
    filter.type='bandpass';filter.frequency.value=pitch;filter.Q.value=.72;
    amp.gain.setValueAtTime(volume,at);amp.gain.exponentialRampToValueAtTime(.0001,at+length);
    n.connect(filter);filter.connect(amp);amp.connect(output);n.start(at);
  }
  if(key==='bloodBeat') {
    tone(0,.109,124,44,.22);tone(.005,.075,240,105,.085,'triangle');
    tone(.072,.073,104,54,.14);tone(.073,.056,196,100,.05,'triangle');
  } else if(key==='bloodSnap') {
    noise(0,.052,3460,.64);tone(0,.047,1620,607,.18,'triangle');
    noise(.023,.066,1500,.34);noise(.089,.49,470,.34);
    tone(.08,.55,155,35,.24);tone(.12,.48,77,31,.12,'triangle');
    tone(.112,.52,1760,1470,.044);
  } else {
    const chord=bloodNotes[key];
    chord.forEach((n,i)=>tone(i*.054,.31,n*1.08,n,.093,'triangle'));
    tone(0,.39,chord[0]/2,chord[2]/2,.11);
    noise(0,.19,880,.14);
  }
  return true;
}
