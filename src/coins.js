// 電梯幣獨立於物資及衣櫃。舊存檔未記錄餘額時從零起算，不補發或折算物資。
export const coinBalance=home=>home.elevatorCoins===undefined?0:home.elevatorCoins;
export const validCoins=home=>Number.isSafeInteger(coinBalance(home)) && coinBalance(home)>=0;

// 暫定試玩獎勵。玩家與召喚物共用擊倒結算，不另擲掉落亂數。
export const coinRewards={enemy:1,king:5};
export function awardCoins(home,enemy) {
  if(enemy.practice || !validCoins(home)) return;
  const amount=enemy.kind==='king'?coinRewards.king:coinRewards.enemy;
  home.elevatorCoins=Math.min(Number.MAX_SAFE_INTEGER,coinBalance(home)+amount);
}

// 僅產生候選家園資料，商品和付款一併儲存成功後再生效。
export function payCoins(home,price) {
  if(!validCoins(home) || !Number.isSafeInteger(price) || price<=0 || coinBalance(home)<price) return null;
  return {...home,elevatorCoins:coinBalance(home)-price};
}

// 整批結帳的數量由玩家決定。超過餘額或持有上限時不縮單，也不分次扣款。
export function purchaseQuote(home,held,unit,quantity=1) {
  const balance=coinBalance(home);
  const capacity=Number.isSafeInteger(held) && held>=0?Number.MAX_SAFE_INTEGER-held:0;
  const max=validCoins(home)?Math.min(capacity,Math.floor(balance/unit)):0;
  const price=Number.isSafeInteger(quantity) && quantity>0 && Number.isSafeInteger(quantity*unit)?quantity*unit:0;
  const reason=!price?'請輸入正整數':quantity>capacity?'數量已達上限':
    !validCoins(home) || price>balance?'電梯幣不足':'';
  return {unit,quantity,price,max,reason,remaining:reason?null:balance-price};
}
