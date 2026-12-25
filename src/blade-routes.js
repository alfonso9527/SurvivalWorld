// 每一列同時用於手動接技、九階自動施放與終焉追擊，避免三套出招順序分歧。
export const bladeRoutes=[
  ['moonCut','drawCut','thousandCuts'],
  ['swiftPierce','moonCut','windCut'],
  ['cragCut','moonCut','ringCut'],
  ['flyingBlade','returnGale','drawCut'],
  ['bloodMoon','shadowChase','drawCut'],
  ['cloudRift','rainBlades','thousandCuts'],
  ['sunWheel','sunPierce','sunPierce','sunPierce'],
  ['thunderCut','starArray','icePetals'],
  ['edgeDomain','fallingSky','soulReap']
];
export const bladeBooks=[
  {key:'firstScroll',tiers:[0,1,2]},
  {key:'secondScroll',tiers:[3,4,5]},
  {key:'heavenGate',tiers:[6],closing:true},
  {key:'myriadSwords',tiers:[7],closing:true},
  {key:'worldCut',tiers:[8],closing:true}
].map(book=>({...book,steps:[...book.tiers.flatMap(t=>bladeRoutes[t]),...(book.closing?[book.key]:[])]}));
export const finalBlade='bladeEnd';
// 僅限終焉時停內的合招。手動施放與後續亂斬不使用合招倍率。
export const endMultipliers={book:10,finish:100};
export const endDamageHint='時停中五套合招各造成 '+endMultipliers.book+' 倍傷害。亂斬維持原傷害，收刀對每個目標追加全體時停總傷害的 '+endMultipliers.finish+' 倍。';
export const bookFor=key=>bladeBooks.find(b=>b.key===key);
export const routeFor=tier=>tier===9?[...bladeBooks.map(b=>b.key),finalBlade]:[...new Set(bladeRoutes[tier])];
export const routeSlots=tier=>tier===9?[5,0,1,2,3,4]:tier===0?[0,1,4]:[0,1,2];
export const routeKeys=tier=>tier===9?'J K L U I O':tier===6?'K → L → L → L':tier===0?'K → L → O':'K → L → U';
