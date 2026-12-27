// 星門最後一步只處理反擊與剩餘生命。破綻只提供反擊加成，來源統計只計實扣生命。
export function starDamage(d,target,amount,source) {
  if(amount<=0 || target.hp<=0) return 0;
  const net=d.deep && d.breach>d.ticks?amount*1.65:amount;
  const loss=Math.min(target.hp,net);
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
