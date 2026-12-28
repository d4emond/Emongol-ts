const loadedSlots=()=>albumTypes.map((_,i)=>i).filter(i=>person?.album?.[i]);
const albumCount=()=>loadedSlots().reduce((n,i)=>n+albumTypes[i].sides,0);
const galleryName='Хувийн зургийн архив';
const albumHint='Зөвхөн энэ төхөөрөмжид хадгална. Энэ бүртгэлээр нэвтэрсэн хүн бүр зургийг үзэх боломжтой.';
const profileSlots=()=>albumTypes.map((_,i)=>i).filter(i=>person?.album?.[i]||CARD_ART[i]);
function emptyAlbum(){
  if(person.errors.length===4)return `<div class="album-empty card">${ic('CircleAlert')}<h3>Зургийн санг нээж чадсангүй</h3><p>${storageMessage}</p></div>`;
  return `<div class="album-empty card"><span class="album-orb">${ic('Image')}</span>
    <h3>Зураг нэмээгүй байна</h3><p>Үйлчилгээ → Эмнэлэгт цаг захиалах → Хувийн зургийн архив</p>
    ${btn('archiveStart',ic('Plus')+' Зураг нэмэх','soft')}</div>`;
}
const photoAlt=(i,back)=>albumTypes[i].name+' · '+(back?'Ар тал':'Урд тал')+' · Хувийн зураг · FAKE';
function summaryCard(i){
  const src=person.album[i]?.front;
  if(src)return `<span class="summary-tile"><img draggable="false" alt="${photoAlt(i,false)}" src="${src}"></span>`;
  const template=CARD_ART[i]?.front;
  return template?`<span class="summary-tile template-tile"><img draggable="false" alt="${albumTypes[i].name} · SVG загвар · Демо" src="${template}"></span>`:'';
}
function tileDisplay(i){
  const card=person?.album?.[i],template=CARD_ART[i];
  const isTemplate=!card?.front&&!!template;
  const frontSrc=card?.front||template?.front;
  const backSrc=card?.back||template?.back;
  const frontImage=`<img class="sheet-photo" draggable="false" alt="${photoAlt(i,false)}${isTemplate?' · SVG загвар · Демо':''}" src="${frontSrc}">`;
  if(!allowsBack(i))return `<div class="single-tile">${frontImage}</div>`;
  const front=`<span class="flip-face flip-face--front">${frontImage}</span>`;
  const back=`<span class="flip-face flip-face--back"><img class="sheet-photo" draggable="false" alt="${photoAlt(i,true)}${isTemplate?' · SVG загвар · Демо':''}" src="${backSrc}"></span>`;
  return btn('flip',`<span class="flip-inner">${front}${back}</span>`,'flip'+(isTemplate?' template-flip':''),'Ар талыг харуулах',`aria-pressed="false" data-slot="${i}" data-template="${isTemplate}"`)+
    '<span class="photo-position" aria-hidden="true"><i></i><i></i></span>'+
    '<div class="photo-warning warn" hidden role="alert"></div>';
}
// Wait for the next face before rotating the card so slow SVGs do not flash blank.
async function flipPhoto(_,button){
  if(!button||!modal.open||button!==$('.flip',modal))return;
  const i=Number(button.dataset.slot),card=person?.album?.[i];
  const template=CARD_ART[i];
  if(!allowsBack(i)||(!card?.front&&!template)||(card?.front&&!card.back))return;
  if(button.pendingFlip){
    button.pendingFlip=null;button.removeAttribute('aria-busy');return;
  }
  const reverse=button.getAttribute('aria-pressed')!=='true';
  const next=$('.flip-face--'+(reverse?'back':'front')+' .sheet-photo',button);
  if(!next)return;
  const warning=$('.photo-warning',modal);
  const token={};
  const current=()=>button.pendingFlip===token&&modal.open&&button===$('.flip',modal)&&person?.album?.[i]===card;
  warning.hidden=true;
  button.pendingFlip=token;button.setAttribute('aria-busy','true');
  try{
    await next.decode();
    if(!current())return;
    if(!next.naturalWidth||!next.naturalHeight)throw Error('IMAGE');
    button.setAttribute('aria-pressed',String(reverse));
    button.setAttribute('aria-label',reverse?'Урд талыг харуулах':'Ар талыг харуулах');
  }catch{
    if(current()){
      warning.textContent='Зургийн нөгөө талыг нээж чадсангүй. Дахин дарж үзнэ үү.';
      warning.hidden=false;
    }
  }finally{
    if(button.pendingFlip===token){button.pendingFlip=null;button.removeAttribute('aria-busy')}
  }
}
function userFields(){
  sub('Профайлын мэдээлэл',facts([['Нэвтрэх нэр',person.login],['Карт',loadedSlots().length+' / 4'],['Зураг',albumCount()+' / 6']])+
    note(albumHint,'FolderLock')+btn('archiveStart','Зургийн архив нээх','primary gap'));
}
function albumGate(){
  const owner=person;
  const booking=`<section class="card booking">
    <div>${ic('CalendarDays')}<h3>Цаг захиалах</h3></div><p>Туршилтын захиалгад PIN шаардахгүй.</p>
    ${btn('start:9','Эмнэлэг сонгох'+ic('ChevronRight'),'flat full')}</section>`;
  const node=sub(services[9][0],
    `<form class="card album-gate" autocomplete="off">
      <span class="album-orb">${ic('FolderLock')}</span>
      <h3>${galleryName}</h3>
      <p>Зураг нэмэх, солих, устгахын тулд 4 оронтой PIN кодоо оруулна уу.</p>
      <label for="album-pin">Архивын PIN код</label>
      <input id="album-pin" name="pin" class="pin-digits" type="password" autocomplete="off" inputmode="numeric" pattern="[0-9]{4}" maxlength="4" enterkeyhint="go" required placeholder="••••">
      <div class="warn" role="alert" hidden></div>
      <button type="submit" class="primary">Архив нээх ${ic('ArrowRight')}</button>
    </form>${booking}`,
    btn('bookmark:9',bookmarkIcon(9),'bookmark icon-button',saved.has(9)?'Хадгалснаас хасах':'Хадгалах',`aria-pressed="${saved.has(9)}"`));
  const field=$('#album-pin',node),form=$('form',node),submitter=$('[type="submit"]',node);
  let checking=false,round=0;
  const check=async()=>{
    if(checking||person!==owner||node!==page()||node.inert)return;
    const pin=field.value;
    if(!/^[0-9]{4}$/.test(pin)){warn(node,'4 оронтой PIN кодоо оруулна уу.');return}
    const current=++round;
    checking=submitter.disabled=field.disabled=true;
    const valid=await checkAlbumPin(owner,pin);
    if(current!==round||person!==owner||node!==page()||node.inert)return;
    checking=submitter.disabled=field.disabled=false;field.value='';
    if(!valid){warn(node,'PIN код буруу байна. Дахин оруулна уу.');field.focus();return}
    field.blur();albumList({owner});
  };
  node.suspend=()=>{
    round++;field.value='';checking=submitter.disabled=field.disabled=false;
    $('.warn',node).hidden=true;
  };
  field.addEventListener('input',()=>{
    field.value=field.value.replace(/\D/g,'').slice(0,4);
    $('.warn',node).hidden=true;
    if(field.value.length===4)return check();
  });
  form.addEventListener('submit',e=>{e.preventDefault();return check()});
  return node;
}
function albumList(permission){
  const owner=permission.owner;
  const render=()=>{
    const count=albumCount();
    const rows=albumTypes.map(({name,icon,sides},i)=>{
      const blocked=owner.errors.includes(i),present=!!owner.album[i];
      const line=blocked?'Уншиж чадсангүй':sides===2?'Урд ба ар тал':'Зөвхөн урд тал';
      return btn('editPhoto:'+i,`<span class="type-icon">${ic(icon)}</span>
        <span class="flex"><b>${name}</b><small>${line}</small></span>
        <span class="side-count">${present?sides:0}/${sides}</span>${ic(blocked?'CircleAlert':present?'ChevronRight':'Plus')}`,
        'album-option'+(present?' has-photo':''),name+' · '+line,blocked?'disabled':'');
    });
    return `<div class="album-progress">
      <div><strong>Картаа сонгоно уу</strong><span>${count} / 6 зураг</span></div>
      <div class="album-meter">${Array.from({length:6},(_,i)=>`<i class="${i<count?'filled':''}"></i>`).join('')}</div>
      </div>${rows.join('')}`+
      (owner.errors.length?note('Нээгдээгүй зургийг дарж бичихгүй. '+storageMessage,'CircleAlert'):'')+
      (count?btn('tab:3','Профайл дээр харах'+ic('ArrowRight'),'primary gap'):'')+
      note(albumHint,'Smartphone');
  };
  const node=live(galleryName,render);
  node.albumAccess=permission;
}

// Store the rendered copy only. The original stays in the user's photo library.
function stampCopy(ctx,w,h){
  const base=Math.min(w,h*1.3),scale=base/100;
  ctx.save();
  ctx.translate(w/2,h/2);ctx.rotate(-Math.PI/8);
  ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.font=`bold ${scale*10}px sans-serif`;
  ctx.fillStyle='rgba(14,35,79,.32)';
  ctx.fillRect(-scale*44,-scale*7.4,scale*88,scale*14.8);
  ctx.fillStyle='rgba(255,255,255,.85)';
  ctx.fillText('MINII · ДЕМО',0,0,scale*81);
  ctx.restore();
  ctx.save();
  const x=w-29*scale,y=h-13.6*scale;
  ctx.fillStyle='#ffffff';ctx.fillRect(x,y,27*scale,11.6*scale);
  ctx.fillStyle='#b80f32';ctx.fillRect(x+scale*.5,y+scale*.5,26*scale,10.6*scale);
  ctx.fillStyle='#fff';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.font=`bold ${scale*7.8}px sans-serif`;
  ctx.fillText('FAKE',x+scale*13.5,y+scale*6.15,scale*23);
  ctx.restore();
}
async function readPhoto(file){
  if(!file||!file.size)throw Error('FILE');
  if(file.size>16*1024*1024)throw Error('SIZE');
  if(file.type&&!file.type.toLowerCase().startsWith('image/'))throw Error('FILE');
  const url=URL.createObjectURL(file),image=new Image(),canvas=document.createElement('canvas');
  try{
    image.src=url;await image.decode();
    const width=image.naturalWidth,height=image.naturalHeight;
    if(!width||!height||width*height>50000000||Math.max(width/height,height/width)>5)throw Error('DIMENSIONS');
    const ctx=canvas.getContext('2d',{alpha:false});
    if(!ctx)throw Error('FILE');
    for(const limit of [1440,1100,840]){
      const scale=Math.min(1,limit/Math.max(width,height));
      const w=canvas.width=Math.round(width*scale),h=canvas.height=Math.round(height*scale);
      ctx.fillStyle='#fff';ctx.fillRect(0,0,w,h);
      ctx.drawImage(image,0,0,w,h);
      stampCopy(ctx,w,h);
      for(const quality of [.88,.76,.62]){
        const copy=canvas.toDataURL('image/jpeg',quality);
        if(photoOK(copy))return copy;
      }
    }
    throw Error('FILE');
  }finally{
    URL.revokeObjectURL(url);canvas.width=canvas.height=0;
  }
}
function photoEditor(i){
  const list=page(),permission=list?.albumAccess,owner=person,type=albumTypes[i];
  if(!type||!owner||owner!==permission?.owner||list.inert||owner.errors.includes(i))return;
  const old=owner.album[i],draft={type:i,front:old?.front||null,back:old?.back||null};
  const sides=allowsBack(i)?['front','back']:['front'];
  const title=side=>side==='front'?'Урд тал':'Ар тал';
  const preview=side=>draft[side]?`<img src="${draft[side]}" alt="${title(side)} · FAKE">`:
    CARD_ART[i]?.[side]?`<span class="side-template"><img src="${CARD_ART[i][side]}" alt="${title(side)} · SVG загвар"><small>SVG загвар · өөрийн зураг нэмэх</small></span>`:
    `<span>${ic('Image')} Зураг сонгох</span>`;
  const section=side=>`<label class="card side-picker">
    <span class="side-title"><b>${title(side)}</b><span class="choice-label">${draft[side]?'Солих':'Нэмэх'}</span></span>
    <span class="side-image">${preview(side)}</span>
    <input type="file" aria-label="${title(side)} · Зураг сонгох" data-side="${side}" accept="image/*,.svg">
    </label>`;
  const node=sub(type.name,`<form class="photo-editor" autocomplete="off">
    <div class="picker-note">${ic('Info')}<span>Хадгалсан хуулбар дээр <b>FAKE</b> тэмдэглэгээ нэмэгдэнэ. Эх зураг хэвээр үлдэнэ.</span></div>
    ${sides.map(section).join('')}
    <p class="size-note">Бүх дэмжигдэх зургийн формат, үүнд WebP · Зураг бүр 16 МБ хүртэл</p>
    <div class="warn" role="alert" hidden></div>
    <button type="submit" class="primary">${ic('Check')} Хадгалах</button>
    ${old?btn('removePhoto','Картыг устгах','flat full remove-photo'):''}</form>`);
  const form=$('form',node),inputs=$$('input',form),saveButton=$('[type="submit"]',form),remove=$('.remove-photo',form);
  const active=()=>person===owner&&page()===node&&!node.inert&&list.albumAccess===permission;
  let writing=false,decoding=0;
  const update=()=>{
    saveButton.disabled=writing||decoding>0;
    if(remove)remove.disabled=saveButton.disabled;
    for(const el of inputs)el.disabled=writing||decoding>0;
    form.setAttribute('aria-busy',saveButton.disabled);
  };
  for(const input of inputs)input.addEventListener('change',async()=>{
    const file=input.files?.[0],side=input.dataset.side;
    if(!file||!active()||writing||decoding||!sides.includes(side))return;
    input.value='';decoding++;update();$('.warn',node).hidden=true;
    const picker=input.closest('.side-picker');
    picker.classList.add('decoding');
    try{
      const result=await readPhoto(file);
      if(!active())return;
      draft[side]=result;
      $('.side-image',picker).innerHTML=preview(side);
      $('.choice-label',picker).textContent='Солих';
    }catch(e){
      if(active())warn(node,e.message==='SIZE'?'16 МБ хүртэлх хэмжээтэй зураг сонгоно уу.':
        e.message==='DIMENSIONS'?'50 мегапиксел хүртэлх, урт тал нь богино талаасаа 5 дахинаас ихгүй зураг сонгоно уу.':
        'Энэ зураг төхөөрөмж дээр нээгдэхгүй байна. WebP, JPG, PNG, HEIC эсвэл SVG зураг сонгоод дахин оролдоно уу.');
    }finally{decoding--;picker.classList.remove('decoding');update()}
  });
  const commit=async card=>{
    if(!active()||writing||decoding)return;
    if(card&&sides.some(side=>!draft[side])){warn(node,allowsBack(i)?'Урд болон ар талын зургийг хоёуланг нь оруулна уу.':'Урд талын зургийг сонгоно уу.');return}
    writing=true;update();$('.warn',node).hidden=true;
    try{
      await changeAlbum(owner,permission,i,card,active);
      if(!active())return;
      back();toast(card?'Зургийг хадгаллаа.':'Картыг устгалаа.');
    }catch(e){if(active())warn(node,e.message==='STORAGE'?'Өөрчлөлтийг хадгалж чадсангүй. '+storageMessage:'Өөрчлөлтийг хадгалж чадсангүй. Дахин оролдоно уу.')}
    finally{writing=false;update()}
  };
  form.addEventListener('submit',e=>{e.preventDefault();return commit(draft)});
  node.askDelete=()=>{
    if(!old||!active()||decoding||writing)return;
    popup('Картыг устгах уу?',`«${type.name}» картын ${sides.length} зургийг энэ архиваас устгана.`,
      btn('close','Болих','flat')+'<button type="button" class="primary confirm-delete">Устгах</button>');
    $('.confirm-delete',modal).addEventListener('click',()=>{
      if(!active()||!modal.open)return;
      modal.close();return commit(null);
    });
  };
}
Object.assign(routes,{
  archiveStart:()=>{rootTab(1);serviceDetail(9)},
  editPhoto:photoEditor,
  removePhoto:()=>page()?.askDelete?.(),
  userFields
});

