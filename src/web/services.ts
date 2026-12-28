const findButton=()=>btn('find',ic('Mic')+'Үйлчилгээ хайх','finder');
function guideTile(i){
  return btn('guide:'+i,`<span>${guides[i][0]}</span>`+art(`g${i}`),'guide g'+i);
}
function gallery(){
  return `<div class="gallery" data-active="8" role="group" aria-label="Онцлох мэдээ" tabindex="0">
    ${btn('promo',art('ad8','ad',banners[8]),'full adButton')}
    <div class="dots">${banners.map((b,i)=>btn(`ad:${i}`,'',i===8?'on':'',b)).join('')}</div></div>`;
}
function setAd(box,i){
  i=(i+banners.length)%banners.length;
  box.dataset.active=i;
  $('.adButton',box).innerHTML=art(`ad${i}`,'ad',banners[i]);
  $$('.dots button',box).forEach((dot,k)=>dot.classList.toggle('on',k===i));
}
function autoSlide(){
  clearInterval(promoTimer);
  if(!reduce.matches)promoTimer=setInterval(()=>{
    const box=$('.gallery',page()||screens);
    if(box&&!document.hidden&&!modal.open&&!box.matches(':focus-within,:hover')&&!gesture)setAd(box,Number(box.dataset.active)+1);
  },4300);
}
function homePage(){
  const weather = `<div class="strip weather">${btn('weather:0',ic('CloudMoon')+weatherLabel(),'pill')}${btn('weather:1',ic('Wind')+'Агаарын чанар','pill')}</div>`;
  return brand(ib('alerts','Bell','Мэдэгдэл')+ib('menu','Menu','Цэс'))+`<div class="scroll home">
   <div class="hero"><div class="cloud c1"></div><div class="cloud c2"></div>
   <h1>Төрийн үйлчилгээ, мэдээллийг<br>нэг дороос</h1>${findButton()}${art('ornament','pattern')}</div>
   ${weather}<div class="content">${heading('Хөтөч','Бүгд','guides')}</div>
   <div class="strip guide-strip">${guides.map((g,i)=>guideTile(i)).join('')}</div>
   <div class="content">${gallery()}${openData()}</div></div>`+
   btn('bot',art('bot'),'bot','Туслах');
}
function guideRows(grouped){
  const rec=guides.map(([name],i)=>row(name,'g'+i,'guide:'+i));
  const other=guideList.map((name,i)=>row(name,guideIcon(i+guides.length),'guide:'+(i+guides.length)));
  if(grouped)return heading('Онцлох хөтөч')+links(rec)+heading('Бусад хөтөч')+links(other);
  return links([...other,...rec]);
}
function guideIndex(){
  sub('Хөтөч',seg(['Жагсаалт','Ангилал'],'guideMode')+`<div class="guide-list gap">${guideRows(false)}</div>`);
}
const bookmarkIcon=i=>ic(saved.has(i)?'BookmarkCheck':'Bookmark');
function serviceCard(i){
  const [title,,paid]=services[i];
  return `<article class="service card" data-service="${i}">
    <div class="d-flex"><span class="flex">${paid?'Төлбөртэй':'Төлбөргүй'}</span>${btn('bookmark:'+i,bookmarkIcon(i),'bookmark icon-button',saved.has(i)?'Хадгалснаас хасах':'Хадгалах',`aria-pressed="${saved.has(i)}"`)}</div>
    ${btn(`service:${i}`,`<strong>${title}</strong>${i===9?`<span class="album-shortcut">${ic('FolderLock')} Хувийн зургийн архив · PIN</span>`:''}<div class="line"><small class="flex">Үйлчилгээ авах боломжтой суваг</small>
    ${channelIcons(i)}</div>`,'full service-info')}</article>`;
}
const serviceList=ids=>ids.map(serviceCard).join('')||empty('Үйлчилгээ олдсонгүй.');
function servicesPage(){
  return brand(btn('bookmarks',ic('Bookmark')+' Хадгалсан','pill savedList'))+
  `<div class="scroll service-page"><div class="content">${findButton()}<h3 class="gap-lg">Танд зориулсан</h3>
  ${heading('Бүх үйлчилгээ','Ангилал','categories')} ${serviceList(Array.from({length:10},(_,k)=>k))}
  ${btn('all','Бүх үйлчилгээ үзэх','primary full gap')}</div></div>`;
}
function skeleton(node,ms=540){
  if(reduce.matches)return;
  node.classList.add('preload');
  const area=$('.guide-strip,.service-page .content',node);
  if(area){
    const bone=document.createElement('div');bone.className='bone';
    bone.innerHTML='<i></i><i></i><i></i>';
    if(area.classList.contains('guide-strip'))area.before(bone);
    else $('.service',area).before(bone);
    setTimeout(()=>{bone.remove();node.classList.remove('preload')},ms);
  }
}
const allServiceIds=()=>services.map((s,i)=>i);
function directory(mode=0,focus=false,onlySaved=false){
  const node=sub(onlySaved?'Хадгалсан':'Үйлчилгээ',
    `<label class="field search-field">${ic('Search')}<input type="search" id="query" placeholder="Үйлчилгээ хайх" aria-label="Үйлчилгээ хайх" autocomplete="off" spellcheck="false"></label>`+
    (onlySaved?'':seg(['Жагсаалт','Ангилал'],'viewMode',mode,'seg gap'))+
    `<div class="filter">${channelLabels.map((label,k)=>btn(`channel:${k}`,label,'','','aria-pressed="false"')).join('')}</div>`+
    '<div class="results" aria-live="polite"></div>');
  node.filters={mode,onlySaved,channel:-1};
  $('.search-field input',node).addEventListener('input',()=>renderResults(node));
  renderResults(node);
  if(focus)$('#query',node).focus();
}
function renderResults(node){
  const {mode,onlySaved,channel}=node.filters;
  const term=$('input',node).value.trim().toLocaleLowerCase();
  const ids=allServiceIds().filter(i=>{
    return (!onlySaved||saved.has(i))&&(channel===-1||channelsFor(i)[channel])&&
      matchesService(i,term);
  });
  const results=$('.results',node);
  if(!ids.length)results.innerHTML=empty(onlySaved&&!saved.size?'Хадгалсан үйлчилгээ байхгүй байна.':'Үйлчилгээ олдсонгүй.');
  else results.innerHTML=mode?categories.map((title,i)=>{
    const group=ids.filter(k=>services[k][1]===i);
    return group.length?`<details class="category card" ${term?'open':''}><summary>${title}${ic('ChevronDown')}</summary>${serviceList(group)}</details>`:'';
  }).join(''):serviceList(ids);
}
function toggleBookmark(i){
  const remove=saved.has(i);
  if(remove)saved.delete(i);else saved.add(i);
  for(const button of $$(`[data-go="bookmark:${i}"]`,screens)){
    button.innerHTML=bookmarkIcon(i);
    button.setAttribute('aria-pressed',!remove);
    button.setAttribute('aria-label',remove?'Хадгалах':'Хадгалснаас хасах');
  }
  for(const directoryNode of $$(".page",screens))if(directoryNode.filters?.onlySaved)renderResults(directoryNode);
  toast(remove?'Хадгалснаас хаслаа.':'Энэ удаагийн нэвтрэлтэд хадгаллаа.');
}
function serviceAction(action,i,el){
  switch(action){
    case 'menu':menuPage();break;
    case 'bot':assistantPage(false);break;
    case 'promo':openPromo(+el.closest('.gallery').dataset.active);break;
    case 'ad':setAd(el.closest('.gallery'),i);break;
    case 'guide':guidePage(i); break;
    case 'guides':guideIndex();break;
    case 'guideMode':choose(el);$('.guide-list',page()).innerHTML=guideRows(i);break;
    case 'service':serviceDetail(i);break;
    case 'bookmark':toggleBookmark(i);break;
    case 'bookmarks':directory(0,false,true);break;
    case 'all':directory();break;
    case 'find':if(modal.open)modal.close();directory(0,true);break;
    case 'categories':directory(1);break;
    case 'viewMode':choose(el);page().filters.mode=i;renderResults(page());break;
    case 'channel':{
      const f=page().filters;
      f.channel=f.channel===i?-1:i;
      [...el.parentElement.children].forEach((b,j)=>b.setAttribute('aria-pressed',f.channel===j));
      renderResults(page());break;
    }
    default:throw Error('Unknown action '+action);
  }
}
const weatherPlaces=[
 ['Улаанбаатар',-21,104],['Дархан',-19,71],['Эрдэнэт',-17,65],['Ховд',-20,52],['Мөрөн',-25,44]
];
const weatherLabel=()=>state.city?weatherPlaces[state.city][0]+' '+weatherPlaces[state.city][1]+' °C':'Шөнө  – ° C';
function weatherPage(i){
  const n=live(i?'Агаарын чанар':'Цаг агаар',()=>{
    const [place,t,aqi]=weatherPlaces[state.city];
    return select('place','Хот',weatherPlaces.map(p=>p[0]),place)+
      `<section class="forecast gap">${ic(i?'Wind':'CloudMoon')}<h3>${place}</h3><b>${i?aqi+' AQI':t+' °C'}</b><small>Жишээ хэмжилт</small></section>`+
      facts(i?[['PM2.5','35 мкг/м³'],['PM10','52 мкг/м³'],['Салхи','3 м/с']]:[['Өглөө',t+2+' °C'],['Өдөр',t+8+' °C'],['Орой',t+4+' °C']])+
      note('Эдгээр тоо нь офлайн загварын жишээ.');
  });
  n.addEventListener('change',e=>{state.city=e.target.selectedIndex;n.repaint()});
}
const indicators=[
 ['Инфляцын түвшин','14%','Хэрэглээний бараа, үйлчилгээний үнийн түвшний өөрчлөлт.'],
 ['Дотоодын нийт бүтээгдэхүүн','89.9 их наяд','Дотоодод үйлдвэрлэсэн эцсийн бүтээгдэхүүн, үйлчилгээний нийт үнэ цэнэ.'],
 ['Ажилгүйдлийн түвшин','5.2%','Ажиллах хүчинд ажилгүй иргэдийн эзлэх хувь.'],
 ['Ажиллах хүчний оролцоо','62.3%','Хөдөлмөрийн насны хүн амд ажиллах хүчний эзлэх хувь.'],
 ['Малын тоо','58.1 сая','Таван хошуу малын тоо толгой.'],
 ['Дундаж цалин','2.6 сая','Ажиллагчдын сарын дундаж цалин.'],
 ['Өрхийн дундаж орлого','3.6 сая','Нэг өрхөд ногдох дундаж орлого.'],
 ['Хүн амын тоо','3,591,120','Нийт хүн амын тоо.']
];
function openData(){
  const stat=i=>btn('stat:'+i,`<p>${indicators[i][0]}</p><b>${indicators[i][1]}</b>${i>=2?art('stat'+(i-2)):''}`,'stat');
  return `<section class="open-data">${heading('Нээлттэй мэдээлэл')}${btn('stat:7',art('map','map','Хүн амын тоо 3,591,120'),'full')}
  <div class="stats"><div>${stat(0)}${stat(1)}</div><div>${stat(2)}${stat(3)}${stat(4)}</div></div>
  <div class="stats">${stat(5)}${stat(6)}</div></section>`;
}
function statPage(i){
  const [title,value,descr]=indicators[i];
  sub(title,(i===7?art('map','map full'):'')+infoBox(value,descr,'ChartNoAxesCombined')+
    note('Эх бичлэгт харагдсан үеийн дүн. Шинэчлэгдээгүй.')+heading('Бусад үзүүлэлт')+
    links(indicators.flatMap(([t,v],j)=>j===i?[]:[row(t,'ChartNoAxesCombined','stat:'+j,v)])));
}
function menuPage(){
  sub('Цэс',links(tabs.map((name,j)=>row(name,'nav'+j,'tab:'+j)))+
    links([row('Хадгалсан үйлчилгээ','Bookmark','bookmarks'),row('Хүсэлт, захиалга','ClipboardList','activity'),
      row('Мэдэгдэл','Bell','alerts'),row('Тохиргоо','Settings','settings:0'),row('Тусламж','CircleHelp','help')]));
}
function helpPage(){
  sub('Тусламж',detail('Үйлчилгээг яаж хайх вэ?','Нүүр эсвэл Үйлчилгээ цэсний хайлтад түлхүүр үг оруулна. Хадгалах дүрсэн дээр дарвал Хадгалсан цэсэнд нэмэгдэнэ.')+
   detail('Хүсэлт хаана харагдах вэ?','Нүүр → Цэс → Хүсэлт, захиалга хэсгээс бүх туршилтаа, Профайл → Үйлчилгээний түүх хэсгээс зөвхөн үйлчилгээгээ харна.')+
   detail('Мэдээлэл хадгалагдах уу?','Аппаас гармагц туршилтын хүсэлт болон тохиргоо арилна. Нууц үг, банкны дугаар зэрэг мэдээллийг маягтад бүү оруулаарай.')+
   detail('Яаж гарах вэ?','Профайлын хамгийн доод талын Системээс гарах товчийг сонгоод баталгаажуулна.')+
   btn('bot','Туслах нээх','primary gap'));
}
function openPromo(i){
  [()=>serviceDetail(32),()=>extraPage(8),()=>stateDetail(8),()=>extraPage(3),()=>bill(3),
    ()=>extraPage(0),()=>guidePage(0),()=>serviceDetail(33),()=>extraPage(9)][i]();
}
function assistantPage(legal){
  const examples=legal?['Гэрээ','Хөдөлмөр','Гомдол','Өмгөөлөгч']:['Үнэмлэх','Паспорт','Эмнэлэг','Хэтэвч','Оюутан'];
  const n=sub(legal?'Хуульч AI':'Туслах',
    `<div class="assistant-start">${art(legal?'a9':'bot')}<h3>Танд юугаар туслах вэ?</h3></div>`+
    note(legal?'Түлхүүр үгээр үйлчилгээ санал болгоно. Хууль зүйн зөвлөгөө өгөхгүй.':'Үйлчилгээний нэр эсвэл сэдвээ бичээрэй. Хайлт төхөөрөмж дээр ажиллана.')+
    `<div class="suggest">${examples.map((v,j)=>btn('prompt:'+j,v,'pill')).join('')}</div><div class="chat-log" aria-live="polite"></div>`,
    '','','chat-page',`<form class="chat-box field"><input name="q" aria-label="Асуулт" maxlength="200" placeholder="Асуултаа бичнэ үү" autocomplete="off" required><button type="submit" aria-label="Илгээх">${ic('Send')}</button></form>`);
  n.ask=j=>{
    const input=$('[name=q]',n),text=(examples[j]||input.value).trim();
    if(!text)return;
    input.value='';
    const q=text.toLowerCase(),results=[];
    const rules=[
      [/өмгөөл|хуульч|гэрээ|хөдөлмөр|маргаан/,'Өмгөөлөгчид хандах','extra:7','Landmark'],
      [/өргөд|гомд|санал|11-11/,'11-11 төвд хандах','extra:5','a5'],[/эрсдэл|аюул/,'Эрсдэл мэдэгдэх','extra:8','Shield'],
      [/авлиг/,'АТГ-т хандах','extra:6','a6'],[/хэтэвч|төлбөр|карт/,'Цахим хэтэвч','profile:1','p1'],
      [/оюут|тэтгэ/,'Оюутан','extra:2','a2'],[/тасалбар|автобус/,'Тасалбар захиалах','extra:4','a4'],
      [/ажил/,'Ажлын байр','extra:3','a3'],[/баримт|үнэмлэх/,'Миний бичиг баримт','docs','IdCard'],
      [/түүх|захиалга/,'Хүсэлт, захиалга','activity','ClipboardList']
    ];
    for(const [pattern,name,go,icon] of rules)if(pattern.test(q))results.push(row(name,icon,go));
    const words=q.split(/[^\p{L}\p{N}]+/u).filter(v=>v.length>=3);
    for(const id of allServiceIds().filter(i=>matchesService(i,q)||words.some(word=>matchesService(i,word))).slice(0,3))
      results.push(row(services[id][0],'FileText','service:'+id));
    const reply=results.length?'Танд тохирох хэсгүүд':'Өөр түлхүүр үг оруулах эсвэл доорх цэсийг сонгоорой.';
    if(!results.length)results.push(legal?row('Өмгөөлөгчид хандах','a7','extra:7'):row('Бүх үйлчилгээ','Files','all'));
    const log=$('.chat-log',n);
    log.insertAdjacentHTML('beforeend',`<div class="bubble">${esc(text)}</div><p>${reply}</p>`+links(results));
    $('.scroll',n).scrollTop=$('.scroll',n).scrollHeight;
  };
  $('form',n).addEventListener('submit',e=>{e.preventDefault();n.ask()});
}
Object.assign(routes,{weather:weatherPage,stat:statPage,help:helpPage,prompt:i=>page().ask(i)});

