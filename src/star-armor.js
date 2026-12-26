// 星門專用的暫定承傷曲線。以一秒的合計值取差，拆段、分隊都不能繞過遞減。
export function starDamage(d,target,amount,source) {
  if(amount<=0 || target.hp<=0) return 0;
  let net=amount;
  if(d.deep || d.armyArmor) {
    const unit=target.max/(d.deep?245:105);
    const after=x=>x<=unit?x:unit*(1+Math.log1p((x-unit)/unit*6)/6);
    net=after(d.pressure+amount)-after(d.pressure);
    d.pressure+=amount;
    if(d.deep && d.breach>d.ticks) net*=1.65;
  }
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
    '<span>高傷害遞減更強，成功閃避後 4 秒增傷 65%。'+(trial?'本次試演不記入正式圖鑑。':'正式首勝可收集本階星印。體驗卡仍只給經驗。')+'</span></div>';
}
