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
