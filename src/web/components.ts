const $ = (s,el=document)=>el.querySelector(s);
const $$ = (s,el=document)=>Array.from(el.querySelectorAll(s));
const esc = s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const wait = ms=>new Promise(resolve=>setTimeout(resolve,reduce.matches ? 10 : ms));
const screens = $('#screens'), modal=$('#modal');
const page = ()=>{let n=screens.lastElementChild;while(n?.classList.contains('leaving'))n=n.previousElementSibling;return n}
let person=null, tab=3, selected=0, expanded=false, lockedCards=false;
let saved = new Set(), toastTimer, promoTimer;
const art = (name,cls='',alt='')=>`<img class="${cls}" src="${ART[name]}" alt="${esc(alt)}" draggable="false">`;
const ic = (name,cls='')=>`<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">${SVG[name]}</svg>`;
const btn = (go,inner,cls='',label='',attrs='')=>`<button type="button" data-go="${esc(go)}" class="${cls}" ${label?`aria-label="${esc(label)}"`:''} ${attrs}>${inner}</button>`;
const ib = (go,icon,label)=>btn(go,ic(icon),'icon-button',label);
const bar = ()=>'<div class="bar" aria-hidden="true"></div>';
const wordmark=()=>`<span class="wordmark">${art('wordmark','','e-mongolia')}</span>`;
const brand = (tools='')=>`<div class="brand">${wordmark()}<div class="actions">${tools}</div></div>`;
const head = (title,tool='')=>`<header class="head">${ib('back','ChevronLeft','Буцах')}<h2>${title}</h2>${tool||'<span></span>'}</header>`;
const heading=(title,link,action,cls='')=>`<div class="heading"><h3>${title}</h3>${link?btn(action,link+(cls?'':ic('ChevronRight')),cls):''}</div>`;
const row = (title,icon,action,note='',cls='')=>btn(action,
  (icon?(ART[icon]?art(icon,'lead'):`<span class="lead">${ic(icon)}</span>`):'')+
  `<span class="flex">${title}${note?`<small>${note}</small>`:''}</span>`+ic('ChevronRight','end'),cls);
const links = list=>`<div class="links card">${list.join('')}</div>`;
const seg = (labels,action,active=0,cls='seg')=>`<div class="${cls}">${labels.map((v,i)=>btn(`${action}:${i}`,v,i===active?'chosen':'','',`aria-pressed="${i===active}"`)).join('')}</div>`;
function choose(button){
  for(const b of button.parentElement.children){
    b.classList.toggle('chosen',b===button);
    b.setAttribute('aria-pressed',b===button);
  }
}
const empty = (text='Хоосон байна')=>`<div class="empty">${art('box')}<div>${text}</div></div>`;
const loader = (asset='loading')=>`<div class="loader" role="status" aria-label="Ачаалж байна">${art(reduce.matches?'still':asset)}</div>`;
const refresh = ()=>ib('reload','RotateCw','Шинэчлэх');
const gear = (topic=0)=>ib('settings:'+topic,'Settings','Тохиргоо');
function navigation(index) {
  const buttons=tabs.map((t,i)=>btn(`tab:${i}`,art('nav'+i+(index===i?'-on':''))+t,
    index===i?'active':'','',index===i?'aria-current="page"':''));
  buttons.splice(2,0,btn('scan',`<span>${art('scan')}</span>`,'scan','QR код уншуулах'));
  return `<nav class="nav" aria-label="Үндсэн цэс">${buttons.join('')}</nav>`;
}
function toast(text) {
  clearTimeout(toastTimer);
  const node=$('#toast');
  node.textContent=text;node.hidden=false;
  toastTimer=setTimeout(()=>{node.hidden=true;node.textContent=''},2400);
}
function popup(title,message,actions=btn('close','Хаах','primary'),icon=''){
  modal.className='';modal.removeAttribute('style');modal.setAttribute('aria-label',title);
  modal.innerHTML=(icon?`<div class="alert-sign">${ic(icon)}</div>`:'')+
    `<h3>${title}</h3><p>${message}</p><div class="d-flex">${actions}</div>`;
  if(!modal.open)modal.showModal();
}
function mount(markup,cls='',root=false) {
  if(modal.open)modal.close();
  page()?.suspend?.();
  for(const old of $$('.page.leaving',screens))old.remove();
  if(root)screens.replaceChildren();
  else if(page()){page().inert=true; page().classList.remove('above','entering');page().classList.add('under')}
  const node=document.createElement('section');
  node.className=`page ${cls} ${root?'root':'entering'}`;
  node.innerHTML=bar()+markup;
  screens.append(node);
  return node;
}
function sub(title,body,tool='',above='',cls='',below='') {
  return mount(head(title,tool)+above+`<div class="scroll sub">${body}</div>`+below,cls);
}
function back(){
  if(modal.open){modal.close();return}
  const current=page(),prev=current?.previousElementSibling;
  if(!prev||current.inert)return;
  current.suspend?.();current.inert=true;prev.inert=false;
  prev.repaint?.();
  if(prev.classList.contains('root'))syncRoot(prev);
  current.classList.remove('entering','above');current.classList.add('leaving');prev.classList.replace('under','above');
  wait(228).then(()=>current.remove());
}
async function playLoad(node=page(),ms=1050){
  if(!node||$('.veil',node))return;
  const veil=document.createElement('div');
  veil.className='veil';veil.innerHTML=loader();
  node.append(veil);
  await wait(ms);veil.remove();
}
function paintSlide(container,index,smooth=true){
  if(!container)return;
  const slide=$$('.slide',container);
  slide.forEach((s,i)=>{
    let delta=i-index;
    if(delta>slide.length/2)delta-=slide.length;
    if(delta< -slide.length/2)delta+=slide.length;
    if(Math.abs(delta)>1||!smooth||s.hidden)s.style.transition='none';
    else s.style.transition='';
    s.classList.toggle('near',!!delta);
    s.setAttribute('aria-current',delta===0);
    s.style.setProperty('--pos',delta);
    s.style.setProperty('--card-scale',delta===0?'1':'.8');
    s.style.setProperty('--card-tilt',`${-delta*9}deg`);
    s.hidden=Math.abs(delta)>1;
  });
}
function updateSlide(el,dir){
  const box=el.closest('.deck,.gallery');
  if(!box)return;
  if(box.classList.contains('deck')){
    const count=$$('.slide',box).length;
    if(count<=1)return;
    selected=(selected+dir+count)%count;
    paintSlide(box,selected);
  }else setAd(box,+box.dataset.active+dir);
}
