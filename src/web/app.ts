let gesture=null, suppress=0, generation=0, busy=false, lastHidden=0;
const offsets=[0,0,0,0];
const login=$('#login'), pass=$('#pass');
const intro=document.createElement('button');
intro.className='splash';
intro.type='button';
intro.innerHTML=wordmark()+'<small>MINII · ДЕМО</small>';
intro.setAttribute('aria-label','Демо эхлэл · Алгасах');
$('#app').append(intro);login.inert=true;
let introTimer=setTimeout(endIntro,reduce.matches?360:7990);
function endIntro(){
  if(intro.disabled)return;
  clearTimeout(introTimer);intro.disabled=true;intro.classList.add('fade');
  login.inert=false;setTimeout(()=>intro.remove(),reduce.matches?5:240);
}
intro.addEventListener('click',endIntro);
for(const el of $$('[data-icon]'))el.innerHTML=ic(el.dataset.icon);
function reveal(on){
  pass.type=on?'text':'password';
  const btn=$('#reveal');
  btn.innerHTML=ic(on?'EyeOff':'Eye');
  btn.setAttribute('aria-pressed',on);
  btn.setAttribute('aria-label',on?'Нууц үг нуух':'Нууц үг харах');
}
$('#reveal').addEventListener('click',()=>reveal(pass.type==='password'));
function rootTab(i,enter=false){
  if(page())offsets[tab]=$('.scroll',screens.firstElementChild)?.scrollTop||0;
  if(i===tab&&!enter)offsets[i]=0;
  tab=i;
  clearInterval(promoTimer);
  const render=[homePage,servicesPage,extrasPage,profilePage][tab];
  const node=mount(render()+navigation(tab),(tab<2?'light':'')+(enter?' entering':''),true);
  if(tab===3)paintSlide($('.deck',node),selected,false);
  if(tab===0)autoSlide();
  syncRoot(node);
  if(tab<2&&!offsets[i])skeleton(node,i===0?365:480);
  $('.scroll',node).scrollTop=offsets[i];
}
function lock(){
  page()?.suspend?.();resetSession();
  generation++;clearInterval(promoTimer);clearTimeout(toastTimer);
  if(modal.open)modal.close();
  modal.replaceChildren();screens.replaceChildren();screens.hidden=true;
  $('#toast').hidden=true;$('#toast').textContent='';$('.auth-loading')?.remove();
  person=null;selected=0;expanded=false;lockedCards=false;
  gesture=null;sheetY=null;suppress=0;saved.clear();offsets.fill(0);
  pass.value='';reveal(false);$('#user').value='admin';$('#error').textContent='';
  busy=false;$('#enter').disabled=false;login.hidden=false;login.inert=false;
  login.scrollTop=0;
}
$('#signin').addEventListener('submit',async event=>{
  event.preventDefault();
  if(busy||person||login.inert)return;
  const current=++generation;
  busy=true;login.inert=true;$('#enter').disabled=true;
  $('#error').textContent='';pass.blur();
  const overlay=document.createElement('div');
  overlay.className='auth-loading';overlay.innerHTML=loader('entry');
  $('#app').append(overlay);
  try{
    const pending=loginAccount($('#user').value,pass.value);
    pass.value='';reveal(false);
    const [profile]=await Promise.all([pending,wait(1090)]);
    if(current!==generation)return;
    person=profile;login.hidden=true;screens.hidden=false;
    rootTab(3,true);
    overlay.classList.add('behind');
    await wait(315);
  }catch(err){
    if(current!==generation)return;
    if(person){lock();$('#error').textContent='Профайлыг нээж чадсангүй.';return}
    $('#error').textContent=err.message==='STORAGE'?storageMessage:
      err.message==='UNSUPPORTED'?
    'Файлыг Safari, Chrome эсвэл Edge хөтөч дээр нээнэ үү.':'Хэрэглэгчийн нэр эсвэл нууц үг буруу байна.';
  }finally{
    overlay.remove();
    if(current===generation){
      busy=false;$('#enter').disabled=false;login.inert=false;
      if(!person)pass.focus();
    }
  }
});
$('#signin').addEventListener('input',()=>$('#error').textContent='');
modal.addEventListener('close',()=>{if(!modal.open)modal.replaceChildren()});
modal.addEventListener('click',e=>{
  if(e.target!==modal)return;
  const r=modal.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close();
});
$('#app').addEventListener('click',event=>{
  const el=event.target.closest('[data-go]');
  if(!el||!person)return;
  if(performance.now()<suppress){event.preventDefault();return}
  const [action,arg]=el.dataset.go.split(':'), i=Number(arg);
  switch(action){
    case 'tab':rootTab(i);break;
    case 'logout':if(modal.open&&el.closest('#modal')&&tab===3)lock();break;
    case 'close':modal.close();break;
    case 'back':back();break;
    case 'reload':{
      const node=page();
      node.repaint?.();
      if(node.classList.contains('root')){syncRoot(node);if(tab===3)paintSlide($('.deck',node),selected,false)}
      playLoad(node,620);break;
    }
    default:if(Object.hasOwn(routes,action))routes[action](i,el,arg);
      else serviceAction(action,i,el);
  }
});
function finishDrag(g,advance=false){
  if(!g?.dragged)return;
  if(g.deck){
    for(const slide of g.cards){slide.style.transform='';slide.style.zIndex=''}
    if(!advance)paintSlide(g.box,selected);
  }else if(g.edge){
    const {current,previous}=g;
    current.style.setProperty('--edge-start',advance?current.style.transform:'translateX(0)');
    current.style.transition=advance?'':'transform .2s ease-out';
    previous.style.transition='';previous.style.transform='';current.style.transform='';
    if(!advance)wait(220).then(()=>{current.style.transition=''});
  }
}
screens.addEventListener('pointerdown',event=>{
  if(!event.isPrimary||event.button!==0||!page())return;
  const box=event.target.closest('.deck,.gallery'),strip=event.target.closest('.strip,.chips');
  const current=page(),previous=current.previousElementSibling,r=current.getBoundingClientRect();
  const edge=!box&&!strip&&previous&&event.clientX-r.left<24;
  if(!box&&!edge&&(!strip||event.pointerType!=='mouse'))return;
  const deck=box?.classList.contains('deck');
  if(deck&&$$('.slide',box).length<2)return;
  gesture={id:event.pointerId,x:event.clientX,y:event.clientY,box,edge,strip,start:strip?.scrollLeft,
    current,previous,width:r.width,deck,cards:deck?$$('.slide',box):[]};
});
screens.addEventListener('pointermove',event=>{
  const g=gesture;
  if(!g||g.id!==event.pointerId)return;
  const dx=event.clientX-g.x,dy=event.clientY-g.y;
  if(g.strip&&!g.edge){g.strip.scrollLeft=g.start-dx;return}
  if(reduce.matches||(!g.dragged&&(Math.abs(dx)<5||Math.abs(dx)<1.3*Math.abs(dy))))return;
  if(g.deck){
    g.dragged=true;
    const shift=Math.max(-1,Math.min(1,dx/(g.width*.665)));
    for(const slide of g.cards){
      const p=Number(slide.style.getPropertyValue('--pos'));
      if(Math.abs(p)>1)continue;
      const delta=p+shift,dist=Math.min(1,Math.abs(delta));
      slide.style.transition='none';
      slide.style.transform=`translateX(${delta*86}%) scale(${1-.2*dist}) rotateY(${-delta*9}deg)`;
      slide.style.zIndex=dist<.5?'2':'1';
    }
  }else if(g.edge){
    const fraction=Math.max(0,Math.min(1,dx/g.width));
    g.dragged=true;
    g.current.classList.remove('entering','above');
    g.current.style.transition=g.previous.style.transition='none';
    g.current.style.transform=`translateX(${100*fraction}%)`;
    g.previous.style.transform=`translateX(${-22*(1-fraction)}%)`;
  }
});
window.addEventListener('pointerup',event=>{
  const g=gesture;
  if(!g||g.id!==event.pointerId)return;
  gesture=null;
  const dx=event.clientX-g.x,dy=event.clientY-g.y;
  const change=Math.abs(dx)>=(g.edge?46:25)&&Math.abs(dx)>=1.3*Math.abs(dy)&&(!g.edge||dx>0);
  finishDrag(g,change);
  if(!change)return;
  suppress=performance.now()+135;
  if(g.box)updateSlide(g.box,dx<0?1:-1);
  else if(g.edge&&g.current===page())back();
});
window.addEventListener('pointercancel',()=>{finishDrag(gesture);gesture=null});

window.addEventListener('keydown',event=>{
  if(!intro.disabled&&['Enter','Escape',' '].includes(event.key)){event.preventDefault();endIntro();return}
  if(!person||modal.open)return;
  if(event.key==='Escape')back();
  const slide=event.target.closest('.deck,.gallery');
  if(slide&&['ArrowRight','ArrowLeft'].includes(event.key)){
    event.preventDefault();updateSlide(slide,event.key==='ArrowRight'?1:-1);
  }
  if(event.target.matches('.deck')&&event.key==='Enter'){event.preventDefault();if(state.showProfile)viewDoc(loadedSlots()[selected]);else allDocs()}
});
window.addEventListener('pagehide',lock);
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){
    finishDrag(gesture);gesture=null;page()?.suspend?.();lastHidden=Date.now();
    document.body.classList.add('conceal');
    if(modal.open)modal.close();
  }else{
    if(lastHidden&&Date.now()-lastHidden>=60000)lock();
    lastHidden=0;document.body.classList.remove('conceal');
  }
});
window.addEventListener('resize',positionSheet);
let sheetY;
modal.addEventListener('pointerdown',e=>{
  if(!modal.classList.contains('sheet')||e.target===modal)return;
  sheetY={x:e.clientX,y:e.clientY,id:e.pointerId};
});
modal.addEventListener('pointercancel',()=>sheetY=null);
modal.addEventListener('pointerup',e=>{
  if(!sheetY||sheetY.id!==e.pointerId||!modal.classList.contains('sheet'))return;
  const dy=e.clientY-sheetY.y,dx=e.clientX-sheetY.x;sheetY=null;
  if(dy>50&&dy>Math.abs(dx)){suppress=performance.now()+200;modal.close()}
  else if(Math.abs(dx)>36&&Math.abs(dx)>Math.abs(dy)&&e.target.closest('.flip')){
    routes.flip(0,$('.flip',modal));suppress=performance.now()+200;
  }
});

