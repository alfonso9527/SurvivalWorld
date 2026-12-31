import { atHaven, havenNumber } from './haven-data.js';

export const revivalPrice=1000;
export const revivalSeconds=10;
export const revivalShop=f=>atHaven(f) && havenNumber(f.n) && f.room===-1 && !!f.started && !f.tutorial;
export const revivalHint='每座安全層的交易市場都有販售。每張 '+revivalPrice+' 電梯幣，不限張數。隨身攜帶時，死亡自動消耗 1 張，'+revivalSeconds+' 秒後回到電梯復活。倉庫裡的卡不會自動使用。';
