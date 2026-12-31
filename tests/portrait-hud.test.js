import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { hudCoinText } from '../src/hud.js';

test('頭像右側顯示姓名、電梯幣及等級，經驗進度與飲食按鈕保留獨立區域',()=>{
  const page=readFileSync('index.html','utf8');
  const header=page.match(/<div id="portraitHUD">([\s\S]*?)<div class="floor">/)[1];
  const status=header.match(/<button class="status panel"[^>]*data-menu="character"[^>]*>([\s\S]*?)<\/button>/)[1];
  assert.match(status,/id="face"[\s\S]+class="profileName"[\s\S]+id="player"[\s\S]+id="elevatorCoins"[\s\S]+id="rank"/);
  for(const name of ['elevatorCoins','rank'])assert.equal(page.split('id="'+name+'"').length,2);
  assert.match(page,/<div id="experience"[^>]*><i id="xpFill"><\/i><span id="xpLabel">/);
  assert.match(header,/<\/button>\s*<small id="needAlert"><\/small>\s*<button id="needs" data-menu="provisions"/);
});

test('頭像列保留六位數以內的餘額，大額縮寫不會進位高估',()=>{
  for(const [amount,expected] of [[0,'0'],[25,'25'],[999999,'999999'],[1000000,'100萬'],
    [1234999,'123.4萬'],[99999999,'9999萬'],[100000000,'1億'],[199999999,'1.9億'],
    [1000000000000,'1兆'],[Number.MAX_SAFE_INTEGER,'9007兆']]){
    assert.equal(hudCoinText(amount),expected);
  }
});
