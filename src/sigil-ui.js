import { sigilDiff, sigilName, sigilText, sigilLimit } from './sigil.js';
export function sigilPanel(p,confirmId) {
  const v=p.sigils;
  if(!v) return '';
  const worn=v.items.find(o=>o.id===v.on);
  return '<section class="sigilBox"><b>裂隙星印　'+v.items.length+' / '+sigilLimit+'　·　星砂 '+v.dust+'</b>'+
    '<p>同時裝一枚。強化主詞條，鑑定開啟潛能。角色死亡後星印與星砂消失。</p>'+
    v.items.map(a=>{
      const button=(cmd,name)=>'<button data-act="gear-sigil-'+cmd+'-'+a.id+'">'+name+'</button>';
      return '<article class="sigilGrade'+a.grade+'"><b>'+(worn===a?'穿戴中　':'')+sigilName(a)+'</b>'+
        '<div>'+sigilText(a)+'</div>'+(worn!==a?'<small>換上後　'+sigilDiff(a,worn)+'</small>':'')+
        '<div>'+button('equip',worn===a?'卸下':'穿戴')+(a.level<3?button('raise','強化 · '+(a.level+1)+' 砂'):'')+
        (a.awake?'':button('wake','鑑定 · 2 砂'))+(worn===a?'':confirmId===a.id?
        button('scrap','確定分解，無法復原')+button('cancel','取消'):button('ask','分解 +'+(1+a.grade)+' 砂'))+'</div></article>';
    }).join('')+'</section>';
}
