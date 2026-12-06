const assets = '../../play/img/';
const illust = assets + 'illust/';
const heroes = [
  { name:'유키', title:'설화 성녀', role:'서리 · 회복', src:illust+'h115.jpg', x:48, y:18 },
  { name:'제피라', title:'창공 지휘관', role:'질풍 · 지원', src:illust+'h105t.jpg', x:57, y:18 },
  { name:'미즈하', title:'해일 검성', role:'서리 · 공격', src:illust+'h103s.jpg', x:54, y:24 },
  { name:'글라시아', title:'빙하 군주', role:'서리 · 방어', src:'art/h102v.jpg', x:54, y:18 },
  { name:'벨리알', title:'마왕', role:'화염 · 공격', src:illust+'h063.jpg', x:50, y:22 }
];
const get = id => document.getElementById(id);
let index = 0;
function selectHero(i) {
  index = i;
  const hero = heroes[i], painting = get('painting');
  painting.src = hero.src;
  painting.alt = hero.title+' '+hero.name+' 원화';
  painting.style.objectPosition = hero.x+'% '+hero.y+'%';
  for (const field of ['name','title','role']) get(field).textContent=hero[field];
  [...get('roster').children].forEach((b,n)=>b.setAttribute('aria-pressed', String(n===i)));
}
heroes.forEach((hero,i)=>{
  const button=document.createElement('button');
  button.innerHTML='<img alt="" src="'+hero.src+'" style="object-position:'+hero.x+'% '+hero.y+'%"><b>'+hero.name+'</b>';
  button.onclick=()=>selectHero(i);
  get('roster').append(button);
});
selectHero(0);
const dialog=document.querySelector('dialog');
get('expand').onclick=()=>{
  get('full').src=heroes[index].src;
  get('full').alt=get('painting').alt;
  dialog.showModal();
};
get('close').onclick=()=>dialog.close();
const icons={field:'battle',gallery:'heroes',fusion:'fusion'};
document.querySelectorAll('nav button').forEach(button=>{
  const key=button.dataset.screen;
  button.insertAdjacentHTML('afterbegin','<img alt="" src="'+assets+'ui/nav-'+icons[key]+'.png">');
  button.onclick=()=>{
    document.querySelector('nav [aria-current]')?.removeAttribute('aria-current');
    button.setAttribute('aria-current','page');
    get('gallery').hidden=key!=='gallery';
    get('scene').hidden=key==='gallery';
    if(key!=='gallery'){
      get('scene').src='art/'+key+'.webp';
      get('scene').alt=key==='field'?'도트 전투 시안':'영웅 조합 시안';
    }
    document.querySelector('aside').hidden=key==='field';
  };
});
