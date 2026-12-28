function profilePage(){
  const buttons=ids=>links(ids.map(i=>row(profileMenu[i],'p'+i,`profile:${i}`,'',i===8?'exit':'')));
  const account=`<section class="card summary">
   ${btn('account',`<span class="face local-avatar">${ic('UserRound')}</span><span class="flex"><strong>${esc(person.name)}</strong><small>@${esc(person.handle||person.login||person.name)}</small></span>${ic('ChevronRight')}`,'account')}
   ${btn('savings',`<span>Та нийт <b class="blue">${esc(person.count)}</b> үйлчилгээ авч дараах хэмнэлтийг хийсэн байна.</span>${art('tree')}`+
      `<i>${ic('ChevronsDown')}</i>`,'savings','','aria-expanded="'+expanded+'"')}
   <div class="saved" ${expanded?'':'hidden'}>
    <div class="numbers"><b>${ic('Clock3')}${esc(person.time)}</b><b><i>₮</i>${esc(person.saved)}</b></div>
    Нийт <b>12,000</b> 🌳 <b>1 сая тонн</b> 💧 хэмнэн эх дэлхийгээ хайрлахад хувь нэмрээ оруулсан танд баярлалаа.
   </div></section>`;
  const slots=profileSlots();
  const documents=slots.length?`<div class="deck" tabindex="0" aria-label="Миний бичиг баримтууд" role="group">${slots.map((i,pos)=>
    btn('doc:'+pos,summaryCard(i),'slide',albumTypes[i].name+(person.album[i]?' · Хувийн зураг · FAKE':' · SVG загвар · Демо'),'tabindex="-1"')).join('')}</div>`:
    `<div class="content">${emptyAlbum()}</div>`;
  return `<div class="scroll profile"><div class="content">${account}${heading('Миний бичиг баримтууд',slots.length?'Удирдах':'','archiveStart','pill blue')}</div>`+
    documents+'<div class="content">'+(slots.length?`<div class="center">${btn('docs','Бүх бичиг баримтыг харах','flat view-all')}</div>`:'')+
    buttons([0,1])+buttons([2])+buttons([3,4,5,6,7])+buttons([8])+'</div></div>';
}
async function copyID(){
  try {await navigator.clipboard.writeText(String(person.id));if(person)toast('Нэвтрэх нэрийг хууллаа.')}
  catch {
    if(!person)return;
    const field=$('.citizen strong',page());
    if(!field)return;
    const selection=getSelection(),range=document.createRange();
    range.selectNodeContents(field);selection.removeAllRanges();selection.addRange(range);
    let copied=false;try{copied=document.execCommand('copy')}catch{}
    toast(copied?'Нэвтрэх нэрийг хууллаа.':'Нэрийг сонголоо. Хуулах үйлдлийг сонгоно уу.');
  }
}
function accountPage(){
  const list=[
    ['Профайлын мэдээлэл','UserRound','userFields'],
    ['Холбоо барих мэдээлэл','CircleUserRound','contacts','Хувийн имэйл хаяг болон холбоо барих дугаар'],
    ['E-Barimt холболт','Files','link'],['Хандсан төхөөрөмжүүд','Smartphone','devices'],['Тохиргоо','Settings','settings:0']
  ];
  sub('Миний мэдээлэл',`<section class="card citizen"><div class="line">
    <div class="flex">${String(person.id).startsWith('@')?'Хэрэглэгчийн нэр':'Иргэний бүртгэлийн дугаар'}<strong>${esc(person.id)}</strong></div>${btn('copy',ic('Copy')+' Хуулах','flat')}</div></section>`+
    list.map(v=>links([row(...v)])).join(''),ib('scan','ScanQrCode','QR код уншуулах'));
}
function allDocs(){
  if(!profileSlots().length)return sub('Миний бичиг баримт',emptyAlbum());
  lockedCards=!state.showProfile;
  sub('Миний бичиг баримт',btn('hideDocs',`<span class="lead">${ic(lockedCards?'Eye':'EyeOff')}</span>
    <span class="flex">Бичиг баримтын<br>мэдээлэл</span><i class="lever"></i>`,'setting line card full docs-switch',lockedCards?'Мэдээлэл харуулах':'Мэдээлэл нуух',`role="switch" aria-checked="${lockedCards}"`)+
    `<div class="stack ${lockedCards?'covered':''}">${profileSlots().map(i=>btn('enlarge:'+i,summaryCard(i)+'<span class="mask">'+ic('EyeOff')+albumTypes[i].name+'</span>','paper card',albumTypes[i].name+' · Демо')).join('')}</div>`,refresh());
}
function toggleDocs(i,el){
  lockedCards=!lockedCards;
  $('.lead',el).innerHTML=ic(lockedCards?'Eye':'EyeOff');
  el.setAttribute('aria-checked',lockedCards);
  el.setAttribute('aria-label',lockedCards?'Мэдээлэл харуулах':'Мэдээлэл нуух');
  $('.stack',page()).classList.toggle('covered',lockedCards);
}
const docServices=[1,3,18,17],renewServices=[19,20,21,22];
function positionSheet(){
  if(!modal.open||!modal.classList.contains('sheet'))return;
  const r=$('#app').getBoundingClientRect();
  modal.style.width=r.width+'px';modal.style.left=r.left+'px';
  modal.style.bottom=Math.max(0,innerHeight-r.bottom)+'px';
  modal.style.maxHeight=(r.height-12)+'px';
}
function viewDoc(i){
  if(!person?.album?.[i]?.front&&!CARD_ART[i])return;
  if(lockedCards&&$('.stack',page())){toast('Мэдээллээ эхлээд ил болгоно уу.');return}
  const title=albumTypes[i].name;
  modal.className='sheet';modal.setAttribute('aria-label',title);
  modal.innerHTML=`<div class="grip">${btn('close','<i></i>','','Хаах')}</div>
   <div class="sheet-body">
    <h2 class="sheet-title">${title}</h2>
    ${tileDisplay(i)}
    <div class="sheet-actions">
      ${btn('service:'+docServices[i],'Лавлагаа авах','primary')}
      ${btn('service:'+renewServices[i],'Дахин захиалах','soft full')}
    </div>
   </div>`;
  modal.showModal();positionSheet();modal.scrollTop=0;
}
function statePage(){
  const group=indices=>links(indices.map(i=>row(stateInfo[i][0],'s'+i,'state:'+i,stateInfo[i][1])));
  sub(profileMenu[0],group([0])+group([1,2,3])+group([4,5,6,7,8]));
}
function stateDetail(i){
  const sections=[
    [['Автомашин','0'],['Үл хөдлөх хөрөнгө','0'],['Эзэмшлийн газар','0']],
    [['Овог',person.parent],['Нэр',person.given],['Регистрийн дугаар',person.reg],['Хаяг',person.address]],
    [['Хуулийн этгээд','Бүртгэлгүй'],['Эрх бүхий төлөөлөгч','Бүртгэлгүй']],
    [['Өрхийн гишүүн',person.name],['Бусад гишүүн','Мэдээлэлгүй']],
    [['Хугацаа','Сүүлийн 3 сар'],['Даатгалын төрөл','Сайн дурын'],['Төлөлт','3 сар']],
    [['Гүйлгээний тоо','0'],['Дансны хөдөлгөөн','0₮']],
    [['Идэвхтэй зээл','0'],['Үлдэгдэл','0₮']],
    [['Жолоочийн даатгал','Бүртгэлгүй'],['Гэрээний тоо','0']],
    [['Данс','Жишээ данс'],['Үнэт цаас','0 ширхэг']]
  ];
  const ids=[[7,8,3],[1,2,18],[26],[23],[0,24],[13],[25],[3],[27]][i];
  sub(stateInfo[i][0],note(i===1?'Профайлд хадгалсан мэдээлэл.':'Жишээ өгөгдөл. Бүртгэлээс мэдээлэл татахгүй.')+facts(sections[i])+
    (i===1?btn('docs','Бичиг баримт үзэх','soft full gap'):'')+heading('Холбоотой үйлчилгээ')+serviceList(ids),refresh());
}
function serviceHistory(){
  live('Миний авсан үйлчилгээ',()=>(recordRows(state.records.filter(r=>r.kind==='service'))+
    person.history.map(([when,name],i)=>`<section class="record card">
    <div class="line"><time>${esc(when)}</time><span class="tag">Зөвшөөрсөн</span></div>
    <h3>${esc(name)}</h3>${btn('history:'+i,'Дэлгэрэнгүй'+ic('ChevronRight'),'line blue full')}</section>`).join(''))||(empty('Үйлчилгээний түүх байхгүй байна.')));
}
function showHistory(i){
  const [when,name]=person.history[i],id=[1,2,8,17,2][i];
  sub('Дэлгэрэнгүй',infoBox(name,'Профайлд хадгалсан үйлчилгээний түүх.','FileBadge')+
    facts([['Хүсэлт гаргагч',person.name],['Огноо',when],['Төлөв','Зөвшөөрсөн']])+
    btn('service:'+id,'Дахин авах','primary gap'));
}
function settings(i=0){
  const titles=['Тохиргоо','Хэтэвчний тохиргоо','Шуудангийн тохиргоо'];
  sub(titles[i],
    (i!==2?settingsRow('notify','Мэдэгдэл авах','Шинэ хүсэлт, төлбөрийн мэдээлэл'):'')+
    (i!==1?settingsRow('receipts','Хариуг шуудангаар авах','Үйлчилгээний хүсэлт, төлбөрийн хуулбар'):'')+
    (i===0?settingsRow('showProfile','Профайлд бичиг баримт харуулах')+links([row('Хандсан төхөөрөмжүүд','Smartphone','devices'),row('Тусламж','CircleHelp','help')]):'')+
    (i===1?settingsRow('showAmounts','Гүйлгээний дүн харуулах')+links([row('Картаа удирдах','CreditCard','cards')]):'')+
    (i===2?links([row('Холбоо барих мэдээлэл','UserRound','contacts'),row('Бүгдийг уншсанд тооцох','CheckCheck','readAll:0')]):'')+
    note('Тохиргоо зөвхөн энэ удаагийн нэвтрэлтэд үйлчилнэ.'));
}
function contacts(){
  editForm('Холбоо барих мэдээлэл',infoBox(person.name,'Жишээ хаяг, 8 оронтой утасны дугаар оруулна уу.','CircleUserRound')+
    control('email','Цахим шуудан','email',state.contacts.email)+control('phone','Утасны дугаар','tel',state.contacts.phone)+
    note('Мэдээлэл энэ төхөөрөмж дээр түр хадгалагдана.'),d=>{state.contacts=d;back();toast('Холбоо барих мэдээллийг хадгаллаа.')});
}
function linkPage(){
  live('E-Barimt холболт',()=>infoBox('E-Barimt',state.linked?'Жишээ бүртгэл холбогдсон. Төлбөрийн түүхээ хэтэвчнээс үзээрэй.':'Туршилтын бүртгэл холбож, хэтэвчний гүйлгээгээ хараарай.','Files')+
    facts([['Холболт',state.linked?'Идэвхтэй':'Холбоогүй'],state.linked&&['Бүртгэл','DEMO-01']])+
    btn('toggleLink',state.linked?'Холболт салгах':'Жишээ бүртгэл холбох','primary gap')+
    (state.linked?btn('payments','Баримт үзэх','flat full gap-sm'):'')+demoNote());
}
function devices(){
  live('Хандсан төхөөрөмжүүд',()=>infoBox('Энэ төхөөрөмж','Одоогийн нэвтрэлт','Smartphone')+
    facts([['Нэвтэрсэн цаг',stamp(state.arrival)],['Орчин',bridge()?'iOS':'Хөтөч']])+
    (state.device?heading('Бусад төхөөрөмж')+infoBox('Жишээ компьютер','Өмнөх нэвтрэлтийн жишээ','Laptop')+
      btn('removeDevice','Жагсаалтаас хасах','flat full gap-sm'):note('Өөр төхөөрөмж бүртгэлгүй.')));
}
function messageCenter(alerts=false){
  const list=alerts?state.alerts:state.mail;
  let mode=0;
  const draw=()=>{
    const shown=list.filter(m=>!mode||m.read===(mode===2));
    return shown.length?links(shown.map(m=>row(esc(m.title),m.read?'CheckCheck':alerts?'Bell':'Mail',(alerts?'notice:':'letter:')+m.uid,esc(m.when)+(m.read?'':' · Шинэ')))):
      empty(mode?'Энэ ангилалд зурвас алга.':alerts?'Мэдэгдэл байхгүй байна':'Таны цахим шуудан одоогоор хоосон байна');
  };
  const node=live(alerts?'Мэдэгдэл':'Үндэсний цахим шуудан',draw,alerts?ib('readAll:1','CheckCheck','Бүгдийг уншсанд тооцох'):gear(2),
    seg(['Бүгд','Уншаагүй','Уншсан'],'mailMode',0,'chips gap-sm'),'mailbox',
    alerts?'':btn('compose','Шинээр бичих'+ic('Send'),'primary write'));
  node.setMode=v=>{mode=v;node.repaint()};
}
function readMessage(id,alerts){
  const m=(alerts?state.alerts:state.mail).find(m=>m.uid===id);
  if(!m)return;
  m.read=true;
  sub(alerts?'Мэдэгдэл':'Шуудан',infoBox(m.title,m.message,alerts?'Bell':'Mail')+
    facts([['Огноо',m.when],m.sender&&['Илгээгч',m.sender]])+
    (m.id?btn('record:'+m.id,'Дэлгэрэнгүй','primary gap'):'')+
    (alerts?'':btn('reply:'+id,'Хариу бичих','soft full gap-sm'))+
    btn((alerts?'unreadAlert:':'unreadMail:')+id,'Уншаагүй болгох','flat full gap-sm'));
}
function compose(id){
  const prev=state.mail.find(m=>m.uid===id);
  editForm('Шинээр бичих',note('Захиа энэ шуудангийн хайрцагт жишээ байдлаар хадгалагдана.')+
    control('to','Хүлээн авагч','text',prev?.sender||'')+
    control('subject','Гарчиг','text',prev?'Хариу — '+prev.title:'')+
    area('Захиа'),d=>{
      state.mail.unshift({uid:++state.seq,title:d.subject,message:d.text,when:stamp(),sender:'Би → '+d.to,read:true});
      back();toast('Захиаг шуудангийн хайрцагт хадгаллаа.');
    },'Илгээхийг турших');
}
function thanks(){
  playLoad(sub('Талархал',links([row('Татварын талархлын бичиг','tax','thankYou')]),refresh()),1100);
}
function thankYou(){
  sub('Татварын талархлын бичиг',`<section class="card thanks-letter">${art('tax')}<h3>${esc(person.name)}</h3>
    <p>Хот, орон нутгийнхаа хөгжилд хувь нэмэр оруулж буй танд баярлалаа.</p><b>ДЕМО · Талархлын жишээ</b></section>`+btn('payments','Төлбөрийн түүх','flat full gap'));
}
const surveys=[['Цахим үйлчилгээ авахад хэр хялбар байсан бэ?',['Хялбар','Дунд зэрэг','Хүндрэлтэй']],
 ['Дараагийн шинэчлэлээр аль хэсгийг сайжруулах вэ?',['Хайлт','Хэтэвч','Хөтөч','Шуудан']]];
function polls(){
  let voted=false;
  const n=live('Санал асуулга',()=>seg(['Бүгд','Миний өгсөн'],'pollMode',+voted)+
    `<p class="gap muted small">Төрийн үйлчилгээ, бодлого, шийдвэрүүдийг сайжруулахад таны оролцоо үнэтэй хувь нэмэр болно.</p>`+
    (voted&&!state.voted.size?empty('Одоогоор санал өгөөгүй байна.'):heading('Туршилтын санал асуулга')+
    links(surveys.flatMap(([q],i)=>voted&&!state.voted.has(i)?[]:[row(q,'ClipboardList','survey:'+i,state.voted.get(i)||'Санал өгөх')]))));
  n.filter=v=>{voted=!!v;n.repaint()};
}
function survey(i){
  const [q,opts]=surveys[i];
  editForm('Санал асуулга',select('choice',q,opts,state.voted.get(i))+demoNote(),d=>{state.voted.set(i,d.choice);back();toast('Таны сонголтыг хадгаллаа.')},state.voted.has(i)?'Санал өөрчлөх':'Санал өгөх');
}
function complaints(){
  let filter=0;
  const labels=['Өргөдөл, гомдлын нэгдсэн санд бүртгэгдсэн өргөдөл','11-11 төв','АТГ','Эрсдэл мэдэгдэх'];
  const node=live('Өргөдөл, гомдол',()=>{
    const list=state.records.filter(r=>['petition','atg','risk'].includes(r.kind)&&(!filter||['','petition','atg','risk'][filter]===r.kind));
    return select('type','Төрөл',labels,labels[filter])+btn('extra:'+([5,5,6,8][filter]),ic('Plus')+' Хүсэлт гаргах','flat full gap')+
      (list.length?'<div class="gap">'+recordRows(list)+'</div>':empty());
  });
  node.addEventListener('change',e=>{filter=e.target.selectedIndex;node.repaint()});
}
function confirmations(){
  live('Баталгаажуулалт',()=>state.certs.length?links(state.certs.map(id=>row('Туршилтын ирц','CheckCheck','record:'+id,num(id)))):empty());
}
function exitDialog(){
  popup('Системээс гарах','Та системээс гарах уу?',btn('close','Болих','flat')+btn('logout','Гарах','primary'));
}
const profileRoutes=[statePage,wallet,serviceHistory,()=>messageCenter(),thanks,polls,complaints,confirmations,exitDialog];
Object.assign(routes,{
  profile:i=>profileRoutes[i](),account:accountPage,copy:copyID,docs:allDocs,enlarge:viewDoc,hideDocs:toggleDocs,
  doc:(i,el)=>{if(i!==selected)updateSlide(el,Math.sign(+el.style.getPropertyValue('--pos')));
    else if(!state.showProfile)allDocs();else viewDoc(profileSlots()[i])},
  flip:flipPhoto,
  savings:(_,el)=>{expanded=!expanded;el.setAttribute('aria-expanded',expanded);$('.saved',page()).hidden=!expanded},
  state:stateDetail,history:showHistory,settings,contacts,devices,link:linkPage,thankYou,
  toggleLink:()=>{state.linked=!state.linked;page().repaint()},removeDevice:()=>{state.device=false;page().repaint()},
  alerts:()=>messageCenter(true),letter:id=>readMessage(id,false),notice:id=>readMessage(id,true),
  mailMode:(v,el)=>{choose(el);page().setMode(v)},compose:()=>compose(),reply:compose,
  unreadMail:id=>{state.mail.find(m=>m.uid===id).read=false;back()},
  unreadAlert:id=>{state.alerts.find(m=>m.uid===id).read=false;back()},
  readAll:i=>{(i?state.alerts:state.mail).forEach(m=>m.read=true);if(i)page().repaint();else back();toast('Бүгдийг уншсанд тооцлоо.')},
  pollMode:v=>page().filter(v),survey
});

