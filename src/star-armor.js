// 星門先算破綻，再比較降神保底。未命中不補傷害，來源統計只計實扣生命。
export function starDamage(d,target,amount,source,authority='',minimum=0,fixed=0) {
  if(amount<=0 || target.hp<=0) return 0;
  const net=authority!=='percent' && d.deep && d.breach>d.ticks?amount*1.65:amount;
  // 終焉的劍心比例只加一次，與一般收刀合計後才套用剩餘生命上限。
  const loss=Math.min(target.hp,Math.max(net,minimum)+fixed);
  const kind=['spirit','status','finish'].includes(source)?source:'hero';
  d.sources[kind]+=loss;
  return loss;
}
export function starOpening(d,before,emit) {
  if(d.deep && d.dodges>before) {
    d.breach=d.ticks+240;
    emit('note','精準避開！星甲破綻 4 秒 · 傷害 +65%');
  }
}
export function starChoice(deep=false,trial=false) {
  return '<div class="starChoice"><label><input id="starDeep" type="checkbox" '+(deep?'checked':'')+'> 深層星門</label>'+
    '<span>成功閃避後 4 秒增傷 65%，可直接擊倒首領。'+(trial?'本次試演不記入正式圖鑑。':'正式首勝可收集本階星印。體驗卡仍只給經驗。')+'</span></div>';
}
