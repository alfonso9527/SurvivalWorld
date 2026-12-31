// 裝備欄的像素徽記。僅表示分類，實際出戰外觀另行設計。
const companionBadges={
  pet:[
    '................','..##........##..','.#aa##....##aa#.','.#wba######abw#.','.#wbwaaaaaawbw#.','..#waaaaaaaaw#..',
    '..#awwaaaawwa#..','.#aww#waaw#wwa#.','.#aww#wwww#wwa#.','.#bwwwwrrwwwwb#.','..#bwwwwwwwwb#..','...##bbbbbb##...',
    '....#rrrrrr#....','.....##yy##.....','......#y#.......','.......#........'
  ],
  mount:[
    '.....#...#......','....#w###a##....','....#wwwaaaa##..','...#wwwwbaawaa#.','...#wywwwbaab##.','..#ww#wwwrbaaa#.',
    '..#wwwwwrrwbaab#','.#wwwwwrrwwba##.','.#rrrrrywwwbaaa#','#bbwwrrbwwwbaab#','#b#bwr#wwwwba##.','.#bbb##wwwwbaa#.',
    '..###.#wwwbbaa#.','.....#wwwbbba#..','....#rrryyrr#...','.....#######....'
  ]
};
export function paintCompanion(canvas,kind) {
  const colors={'#':'#081427',a:kind==='pet'?'#f9b055':'#54ccec',w:'#fff4d6',b:kind==='pet'?'#bc683c':'#5376a2',r:'#ef6475',y:'#ffdc58'};
  const context=canvas.getContext('2d');
  companionBadges[kind].forEach((row,y)=>[...row].forEach((code,x)=>{
    if(colors[code]){context.fillStyle=colors[code];context.fillRect(x,y,1,1);}
  }));
}
