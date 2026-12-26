import { floorCourses } from './course-data.js';
// 試玩序章：只描述當前求生目標，電梯系統的身分與起源仍待確認。
// 穩定 ID 可供後續世界、NPC 或任務對話引用；已發布的台詞順序不任意替換。
export const storyScenes={
  ...Object.fromEntries(floorCourses.slice(1).map(unit=>['brief'+unit.n,{
    title:unit.n+'F · '+unit.title,lines:[unit.intro]
  }])),
  wake:{title:'甦醒',lines:[
    '喂……聽得見嗎？太好了。你剛才一動也不動，我還以為又只剩我了。',
    '我叫小叮，負責帶路。識別卡亮了！先看看你的能力，剩下的點數可以留著。'
  ]},
  awakened:{title:'天賦覺醒',lines:[
    '你手心那道光……原來天賦醒來是這個樣子。',
    '門外好像有間超市。我在電梯左邊等你，點一下我頭上的驚嘆號吧。'
  ]},
  gate:{title:'門外的世界',lines:[
    '聞到了嗎？超市的麵包香……好啦，我其實聞不到。',
    '門關著時可以慢慢準備。第一次開門，這個世界的時間才會開始走。'
  ]},
  search:{title:'第一份物資',lines:[
    '找到金色記號了！',
    '靠近一點，我幫你照亮。'
  ]},
  returnCargo:{title:'返回庇護所',lines:[
    '慢慢來，我替你看著門。'
  ]},
  combat:{title:'防身訓練',lines:[
    '別怕，這隻不會還手。',
    '我幫你望風！'
  ]},
  seal:{title:'準備離開',lines:[
    '我進來了，關門吧！'
  ]},
  depart:{title:'首次穿越',lines:[
    '這趟不用等。下一站，我有禮物給你。'
  ]},
  profession:{title:'新的力量',lines:[
    '還記得我說的禮物嗎？你搬回東西，又帶著我換了樓。職業卡開了！',
    '想和夥伴一起戰鬥，就選召喚師。喜歡近身連斬有刀客，遠程鎖敵有弓箭手，想隱身背刺就選刺客。噬血者能把生命存進血池，再靠攻擊吸回來。選定後，就會一直跟著這個角色喔。'
  ]},
  route:{title:'生存之道',lines:[
    '職業選好了！你想先去打怪、探路，還是清路障？這個回來還能改。'
  ]},
  freedom:{title:'旅程開始',lines:[
    '有人在無線電裡喊救命。聲音斷斷續續的……我想找到他。',
    '開門後，去找頭上有驚嘆號的刀客岑鋒。他一直守在斷掉的電線旁。'
  ]}
};
