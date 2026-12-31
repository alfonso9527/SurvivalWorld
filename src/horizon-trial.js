import { returnTrial } from './haven-trial.js';
import { horizonBase } from './horizon.js';

// 航站試演沿用正式商街與回訪記錄。所有操作只寫入試演的記憶體。
export function horizonTrial(){
  const s=returnTrial();
  s.floor.frontierSeed=11;s.floor.frontierProgress=s.floor.seen=502;
  s.elevator.tier=2;s.elevator.decks=[1];
  s.elevator.items=[{type:'bed',x:66,rise:0,id:'試演床'},{type:'plant',x:95,rise:170,id:'試演盆栽'},
    {type:'radio',x:-46,rise:0,id:'試演收音機'}];
  const v=horizonBase();
  Object.assign(v,{turn:3,goods:[12,12,12],logs:[{n:19,id:2,person:1,at:0,done:false},{n:20,id:18,person:0,at:2,done:false}],
    staff:[{person:1,deck:0,kind:2}]});
  Object.assign(s.home,{residents:3,research:12,frontier:v,gear:18,wood:16});
  return s;
}
