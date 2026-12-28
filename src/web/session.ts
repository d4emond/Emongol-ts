// The session is kept only in memory. Nothing here submits to a remote service.
const routes=Object.create(null);
function initialState(){
  return {
    records:[],mail:[],alerts:[],cards:[],payments:[],paid:new Set(),voted:new Map(),likes:new Set(),
    notify:true,receipts:true,showAmounts:true,showProfile:true,linked:false,alertsRead:false,
    contacts:{email:'',phone:''},city:0,device:true,certs:[],seq:0,arrival:new Date()
  };
}
let state=initialState();
function resetSession(){state=initialState()}
function syncRoot(node){
  const bell=$('[data-go="alerts"]',node);
  if(bell)bell.classList.toggle('dot',state.alerts.some(a=>!a.read));
  const city=$('[data-go="weather:0"]',node);
  if(city)city.innerHTML=ic('CloudMoon')+weatherLabel();
  node.classList.toggle('obscure',!state.showProfile);
  const total=$('.savings .blue',node);
  if(total&&Number.isFinite(Number(person.count)))total.textContent=Number(person.count)+state.records.filter(r=>r.kind==='service'&&!r.cancelled).length;
}
function live(title,render,tool='',above='',cls='',below=''){
  const node=sub(title,render(),tool,above,cls,below);
  node.repaint=()=>{
    const scroll=$('.scroll.sub',node), y=scroll.scrollTop;
    scroll.innerHTML=render();scroll.scrollTop=y;
  };
  return node;
}
const pad2=x=>String(x).padStart(2,'0');
function day(offset=0){
  const d=new Date();d.setDate(d.getDate()+offset);
  return `${d.getFullYear()}-${pad2(d.getMonth()+1)}-${pad2(d.getDate())}`;
}
function stamp(d=new Date()){
  return `${d.getFullYear()}/${pad2(d.getMonth()+1)}/${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}
const money=n=>Number(n).toLocaleString('en-US')+'₮';
const note=(s,icon='Info')=>`<div class="infotip">${ic(icon)}<span>${esc(s)}</span></div>`;
const demoNote=()=>note('Энэ бол туршилт. Мэдээлэл илгээгдэхгүй, төлбөр суутгахгүй.','ShieldCheck');
const infoBox=(title,body,icon='Info')=>`<section class="card block"><div class="info-title">${ic(icon)}<h3>${esc(title)}</h3></div><p>${esc(body)}</p></section>`;
const facts=items=>`<dl class="card facts">${items.filter(Boolean).map(([k,v])=>`<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`;
const detail=(title,body)=>`<details class="card"><summary>${esc(title)}${ic('ChevronDown')}</summary><p>${esc(body)}</p></details>`;
const settingsRow=(key,label,note='')=>btn(`pref:${key}`,`<span class="flex">${esc(label)}${note?`<small>${esc(note)}</small>`:''}</span><i class="lever"></i>`,'setting card full line','','role="switch" aria-checked="'+state[key]+'"');
function options(items,selected){
  return items.map(v=>`<option${v===selected?' selected':''}>${esc(v)}</option>`).join('');
}
function control(key,label,type='text',value='',extra=''){
  const attrs=`name="${key}" aria-label="${esc(label)}" required ${extra}`;
  let html;
  if(Array.isArray(type))html=`<select ${attrs}>${options(type,value)}</select>${ic('ChevronDown')}`;
  else if(type==='area')html=`<textarea ${attrs} maxlength="1200" rows="4" placeholder="Энд бичнэ үү">${esc(value)}</textarea>`;
  else html=`<input type="${type}" ${attrs} maxlength="140" value="${esc(value)}" ${type==='tel'?'inputmode="tel" pattern="[0-9]{8}" title="8 оронтой дугаар" placeholder="8 оронтой дугаар"':''}>`;
  return `<label class="form-item"><span>${esc(label)}</span><span class="input-wrap">${html}</span></label>`;
}
const area=label=>control('text',label,'area');
const select=(key,label,vals,selected)=>control(key,label,vals,selected);
const dateField=(label='Огноо',ahead=1)=>control('date',label,'date',day(ahead),`min="${day(ahead)}" max="${day(ahead+60)}"`);
const submit=(label='Үргэлжлүүлэх')=>`<button class="primary gap-lg" type="submit">${label}</button>`;
const formWrap=(html,label)=>`<form class="local-form" autocomplete="off">${html}<div role="alert" class="warn" hidden></div>${submit(label)}</form>`;
function warn(node,text){
  const msg=$('.warn',node);
  msg.textContent=text;msg.hidden=false;
  msg.scrollIntoView({block:'nearest'});
}
function handleForm(node,fn){
  const form=$('form',node);
  form.addEventListener('input',()=>{$('.warn',node).hidden=true});
  form.addEventListener('submit',e=>{
    e.preventDefault();if(!person||page()!==node||node.inert)return;
    const data=Object.fromEntries(Array.from(new FormData(form),([k,v])=>[k,v.trim()]));
    const labels=[];
    for(const field of Array.from(form.elements)){
      if(!field.name||field.disabled||!(field.name in data))continue;
      if(field.required&&!data[field.name]){warn(node,'Талбарыг бөглөнө үү.');field.focus();return}
      labels.push([field.getAttribute('aria-label'),data[field.name]]);
    }
    fn(data,labels,node);
  });
  return node;
}
function editForm(title,body,fn,label='Хадгалах'){
  return handleForm(sub(title,formWrap(body,label)),fn);
}
function notify(title,message,id=null){
  if(state.notify)state.alerts.unshift({uid:++state.seq,title,message,id,when:stamp(),read:false});
}
function mailToSelf(title,message,id=null,sender='Үйлчилгээ'){
  if(state.receipts)state.mail.unshift({uid:++state.seq,title,message,id,when:stamp(),sender,read:false});
}
function addRecord({title,kind='request',details=[],result='Таны хүсэлтийг туршилтын түүхэд хадгаллаа.',status='Хүлээгдэж буй',amount=0,again='',cancel=true}){
  const r={id:++state.seq,title,kind,details,result,status,when:stamp(),amount,again,cancel:cancel&&!amount};
  state.records.unshift(r);
  notify(title,result,r.id);
  mailToSelf(title,result,r.id);
  return r;
}
const num=id=>'D-'+String(id).padStart(4,'0');
const statusOf=r=>r.cancelled?'Цуцалсан':r.status;
const recordRows=records=>records.map(r=>`<section class="record card">
  <div class="line"><time>${esc(r.when)}</time><span class="tag ${r.cancelled?'void':''}">${esc(statusOf(r))}</span></div>
  <h3>${esc(r.title)}</h3>${btn('record:'+r.id,'Дэлгэрэнгүй'+ic('ChevronRight'),'line blue full')}</section>`).join('');
function recordDetail(id){
  const r=state.records.find(r=>r.id===id);if(!r)return;
  live('Дэлгэрэнгүй',()=>infoBox(r.title,r.cancelled?'Туршилтын хүсэлт цуцлагдсан.':r.result,r.cancelled?'CircleX':'CircleCheck')+
    facts([['Туршилтын дугаар',num(r.id)],['Огноо',r.when],['Төлөв',statusOf(r)],...r.details,
      r.amount&&['Жишиг дүн',money(r.amount)]])+demoNote()+
    (r.again?btn(r.again,'Дахин авах','primary gap'):'')+
    (r.cancel&&!r.cancelled?btn('cancelAsk:'+id,'Хүсэлт цуцлах','flat danger full gap-sm'):'')+
    btn('done','Буцах','soft full gap-sm'));
}
function cancelRequest(id){
  const r=state.records.find(r=>r.id===id);
  if(!r||!r.cancel||r.cancelled)return;
  r.cancelled=true;modal.close();page().repaint?.();
  notify(r.title,'Хүсэлтийг цуцаллаа.',r.id);
}
function review(item,formNode,onSave){
  const amount=item.amount||0;
  const draw=()=>infoBox(item.title,'Доорх мэдээллийг нягтална уу.','ClipboardList')+
    facts([...item.details,amount&&['Жишиг дүн',money(amount)]])+
    (amount?paymentChoices():'')+demoNote()+
    btn('approve',amount?'Төлбөр турших':'Баталгаажуулах','primary gap')+
    btn('back','Засах','flat full gap-sm');
  const n=live('Хянах',draw);
  n.approve=()=>{
    if(n!==page()||n.inert||!person)return;
    const card=$('[name="payFrom"]',n)?.value;
    n.inert=true;
    const savedItem=addRecord(item);
    if(amount)recordPayment(savedItem,card);
    onSave?.(savedItem);
    n.remove();
    formNode?.remove();
    recordDetail(savedItem.id);
  };
}
function workflow(config,body,configure){
  const n=editForm(config.title,body+demoNote(),(d,pairs,node)=>{
    let item={...config,details:pairs};
    const check=configure?.(d,item);
    if(check){warn(node,check);return}
    review(item,node,item.onSave);
  },'Үргэлжлүүлэх');
  return n;
}
function activity(){
  live('Хүсэлт, захиалга',()=>recordRows(state.records)||empty('Хүсэлт, захиалга байхгүй байна.'));
}
Object.assign(routes,{
  pref:(i,el,key)=>{state[key]=!state[key];el.setAttribute('aria-checked',state[key]);syncRoot(screens.firstElementChild)},
  activity,record:recordDetail,approve:()=>page().approve?.(),done:()=>back(),
  cancelAsk:id=>popup('Хүсэлт цуцлах','Энэ хүсэлтийг цуцлах уу?',btn('close','Буцах','flat')+btn('cancelRequest:'+id,'Цуцлах','primary')),
  cancelRequest
});

