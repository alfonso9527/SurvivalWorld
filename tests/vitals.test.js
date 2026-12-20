import test from 'node:test';
import assert from 'node:assert/strict';
import { start } from '../src/game.js';
import { readyTrial } from '../src/contract-trial.js';
import { maxMana } from '../src/contract.js';
import { updateVitals } from '../src/vitals.js';

function panel() {
  const nodes=new Map();
  function el(id) {
    if(!nodes.has(id)) nodes.set(id,{style:{},hidden:['mana','specialResource'].includes(id)});
    return nodes.get(id);
  }
  return {el,render:p=>updateVitals(p,el,(id,value)=>el(id).textContent=value)};
}
test('血量、魔力和魂力各自按比例顯示，歸零時保留已解鎖的空槽',()=>{
  const {el,render}=panel(),p=readyTrial(7).hero;
  p.hp=24.5;p.max=100;p.pack.mp=maxMana(p)/2;p.pack.souls=37;
  render(p);
  assert.equal(el('health').style.width,'24.5%');
  assert.equal(el('life').textContent,'25 / 100');
  assert.equal(el('manaFill').style.width,'50%');
  assert.equal(el('resourceFill').style.width,'37%');
  assert.equal(el('resourceName').textContent,'魂力');
  assert.equal(el('resourceValue').textContent,'37 / 100');
  p.pack.mp=p.pack.souls=0;
  render(p);
  assert.equal(el('manaFill').style.width,'0%');
  assert.equal(el('resourceFill').style.width,'0%');
  assert.equal(el('specialResource').hidden,false);
});
test('切換角色或試演階級時按契約和靈魂儲存解鎖狀態顯示',()=>{
  const {el,render}=panel();
  for(const tier of [7,6,9,0]) {
    render(readyTrial(tier).hero);
    assert.equal(el('mana').hidden,false);
    assert.equal(el('specialResource').hidden,tier<7);
  }
  render(start(()=>.31).hero);
  assert.equal(el('mana').hidden,true);
  assert.equal(el('specialResource').hidden,true);
});
