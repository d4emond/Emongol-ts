// SVG-only fictional card studio. Fixed demo markings are part of the base SVG.
type MockLayer = {
  id: string; kind: 'text'|'image'|'rect'|'ellipse'; x: number; y: number;
  w: number; h: number; angle: number; opacity: number; fill: string;
  text?: string; font?: string; size?: number; bold?: boolean; src?: string;
  iw?: number; ih?: number; zoom?: number; panX?: number; panY?: number;
};
type MockCards = Record<string, Record<string, MockLayer[]>>;
const mockFonts=['sans-serif','serif','monospace','Arial','Georgia','Verdana','Tahoma'];
const mockCache=new WeakMap<object,MockCards>();
let mockSeq=0;
const mockId=()=>String(Date.now())+'-'+String(++mockSeq);
const mockClone=<T>(value:T):T=>JSON.parse(JSON.stringify(value));
const mockClamp=(n:number,min:number,max:number)=>Math.min(max,Math.max(min,Number.isFinite(n)?n:min));
function mockDefault(card:number,side:number):MockLayer[]{
  if(side){
    const values=card===1?['2000-01-01','2005-01-01','Жишээ']:['2000-01-01','2005-01-01','Жишээ хаяг'];
    return values.map((text,i)=>({
      id:'back-value-'+i,kind:'text',text,x:340,y:215+i*72,w:100,h:50,
      angle:0,opacity:1,fill:'#183f79',font:'sans-serif',size:27,bold:false
    }));
  }
  const doc=new DOMParser().parseFromString(side?MOCKUP_SVG_BACK:MOCKUP_SVG_BASE,'image/svg+xml');
  return Array.from(doc.querySelectorAll('[data-mock-kind]')).map(group=>{
    const transform=group.getAttribute('transform')?.match(/translate\(([-\d.]+)\s+([-\d.]+)\)/);
    const kind=group.getAttribute('data-mock-kind') as MockLayer['kind'];
    const image=group.querySelector('image'),text=group.querySelector('text');
    return {
      id:group.getAttribute('data-mock-id')||mockId(),kind,
      x:Number(transform?.[1]||0),y:Number(transform?.[2]||0),
      w:Number(image?.getAttribute('width')||100),h:Number(image?.getAttribute('height')||50),
      angle:0,opacity:1,fill:group.getAttribute('fill')||'#183f79',
      ...(text?{text:text.textContent||'',size:Number(group.getAttribute('font-size')||27),
        font:group.getAttribute('font-family')||'sans-serif',bold:group.getAttribute('font-weight')==='bold'}:{}),
      ...(image?{src:image.getAttribute('href')||''}:{})
    } as MockLayer;
  });
}
function mockSaved():MockCards{
  if(!person)return {};
  let cards=mockCache.get(person);
  if(!cards){
    cards={};
    try{
      const stored=JSON.parse(localStorage.getItem('minii-svg-studio:'+String(person.login))||'{}');
      if(stored&&typeof stored==='object'&&!Array.isArray(stored))cards=stored;
    }catch{}
    mockCache.set(person,cards);
  }
  return cards;
}
function mockHas(card:number,side=0){return Array.isArray(mockSaved()[card]?.[side])}
function mockIsLabel(layer:MockLayer){return /^(?:label-\d+|portrait-label)$/.test(layer.id)}
function mockLayers(cards:MockCards,card:number,side:number):MockLayer[]{
  const saved=cards[card]?.[side];
  if(side){
    const back=(saved||[]).filter(l=>l.id.startsWith('back-'));
    return back.length?back:mockDefault(card,side);
  }
  return (saved||mockDefault(card,side)).filter(l=>!mockIsLabel(l)&&!l.id.startsWith('back-'));
}
function mockCropBox(l:MockLayer){
  const w=mockClamp(l.w,1,1000),h=mockClamp(l.h,1,620);
  const iw=l.iw||w,ih=l.ih||h,scale=Math.max(w/iw,h/ih)*mockClamp(l.zoom||1,1,5);
  const rw=iw*scale,rh=ih*scale,dx=Math.max(0,(rw-w)/2),dy=Math.max(0,(rh-h)/2);
  return {w,h,rw,rh,dx,dy,x:-dx+mockClamp(l.panX||0,-1,1)*dx,y:-dy+mockClamp(l.panY||0,-1,1)*dy};
}
async function mockImageDimensions(src:string){
  const image=new Image();image.src=src;await image.decode();
  if(!image.naturalWidth||!image.naturalHeight)throw Error('Image dimensions');
  return {iw:image.naturalWidth,ih:image.naturalHeight};
}
function mockMarkup(layer:MockLayer,selected=false,editing=false):string{
  const x=mockClamp(layer.x,0,1000),y=mockClamp(layer.y,0,620);
  const w=mockClamp(layer.w,1,1000),h=mockClamp(layer.h,1,620);
  const opacity=mockClamp(layer.opacity,0,1),angle=mockClamp(layer.angle,-180,180);
  const fill=/^#[0-9a-f]{6}$/i.test(layer.fill)?layer.fill:'#183f79';
  let content='',bw=w,bh=h;
  if(layer.kind==='text'){
    const size=mockClamp(layer.size||30,8,160),font=mockFonts.includes(layer.font||'')?layer.font:'sans-serif';
    const value=String(layer.text||'').slice(0,160);
    bw=Math.max(size*.7,value.length*size*.66);bh=size*1.25;
    content='<text class="mock-text" x="0" y="'+size+'" font-family="'+esc(font)+'" font-size="'+size+'" font-weight="'+(layer.bold?'bold':'normal')+'" fill="'+fill+'" xml:space="preserve">'+esc(value)+'</text>';
  }else if(layer.kind==='image'){
    const src=String(layer.src||'');
    if(/^data:image\/(?:svg\+xml|jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(src))
      {const c=mockCropBox(layer);
      if(!layer.iw||!layer.ih)content='<image width="'+w+'" height="'+h+'" preserveAspectRatio="xMidYMid slice" href="'+src+'" xlink:href="'+src+'"/>';
      else content='<svg width="'+c.w+'" height="'+c.h+'" viewBox="0 0 '+c.w+' '+c.h+'" overflow="hidden">'+
        '<image x="'+c.x+'" y="'+c.y+'" width="'+c.rw+'" height="'+c.rh+'" preserveAspectRatio="none" href="'+src+'" xlink:href="'+src+'"/></svg>';}
  }else if(layer.kind==='ellipse'){
    content='<ellipse cx="'+w/2+'" cy="'+h/2+'" rx="'+w/2+'" ry="'+h/2+'" fill="'+fill+'"/>';
  }else{
    content='<rect width="'+w+'" height="'+h+'" fill="'+fill+'"/>';
  }
  const hit=editing?'<rect class="mock-hit" width="'+bw+'" height="'+bh+'" fill="transparent"/>':'';
  const outline=editing?'<rect class="mock-outline" width="'+bw+'" height="'+bh+'" fill="none"/>':'';
  return '<g '+(editing?'data-layer="'+esc(layer.id)+'" class="mock-layer'+(selected?' selected':'')+'" ':'')+
    'transform="translate('+x+' '+y+') rotate('+angle+')" opacity="'+opacity+'">'+hit+content+outline+'</g>';
}
function mockSvg(layers:MockLayer[],selected='',editing=false,card=0,side=0){
  const art=MOCKUP_ART[card]?.[side]||MOCKUP_ART[0][0];
  const background='<image width="1000" height="620" preserveAspectRatio="xMidYMid meet" href="'+art+'" xlink:href="'+art+'"/>';
  const content=layers.filter(l=>side?l.id.startsWith('back-'):!l.id.startsWith('back-')).map(l=>mockMarkup(l,l.id===selected,editing)).join('');
  const frame=MOCKUP_SVG_BASE.replaceAll('<rect width="1000" height="80" fill="#183f79"/>','')
    .replace(/<text x="26" y="51"[\s\S]*?<\/text>/,'')
    .replace(/<text x="974" y="51"[\s\S]*?<\/text>/,'');
  return frame.replace(/<!-- LAYERS -->[\s\S]*?<!-- END LAYERS -->/,()=>
    background+(editing?'<g class="mock-edit-layers">'+content+'</g>':content));
}
function mockCardSrc(card:number,side=0){
  return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(mockSvg(mockLayers(mockSaved(),card,side),'',false,card,side));
}
function mockAdjustTextBounds(stage:Element){
  for(const group of $$('.mock-layer',stage)){
    const t=$('.mock-text',group) as SVGGraphicsElement|null;
    if(!t)continue;
    try{
      const b=t.getBBox();
      for(const r of $$('.mock-hit,.mock-outline',group)){
        r.setAttribute('x',String(b.x));r.setAttribute('y',String(b.y));
        r.setAttribute('width',String(Math.max(12,b.width)));r.setAttribute('height',String(Math.max(12,b.height)));
      }
    }catch{}
  }
}
async function mockReadSvg(file:File):Promise<string>{
  if(file.size>400000)throw Error('SVG size');
  const source=await file.text(),doc=new DOMParser().parseFromString(source,'image/svg+xml');
  if(doc.querySelector('parsererror')||doc.documentElement.localName!=='svg')throw Error('SVG format');
  const bytes=new TextEncoder().encode(source);
  let binary='';for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
  return 'data:image/svg+xml;base64,'+btoa(binary);
}
async function mockReadImage(file:File):Promise<string>{
  if(file.type==='image/svg+xml'||file.name.toLowerCase().endsWith('.svg'))return mockReadSvg(file);
  if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>2000000)throw Error('Image format');
  const src=await new Promise<string>((resolve,reject)=>{
    const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=()=>reject(Error('Image'));reader.readAsDataURL(file);
  });
  const image=new Image();image.src=src;await image.decode();return src;
}
function mockShowProfile(card:number){
  const position=profileSlots().indexOf(card);if(position>=0)selected=position;
  offsets[3]=0;rootTab(3);
}
const mockFieldNames=['Овог','Эцэг эхийн нэр','Нэр','Хүйс','Төрсөн он сар өдөр','Иргэний бүртгэлийн дугаар'];
function mockNames(card:number,side:number){
  return side?(card===1?['Олгосон огноо','Хүчинтэй хугацаа','Ангилал']:
    ['Олгосон он, сар, өдөр','Хүчинтэй хугацаа','Хаяг']):mockFieldNames;
}
const mockValueId=(side:number,i:number)=>(side?'back-value-':'value-')+i;
const mockPhotoId=(side:number)=>side?'back-portrait':'portrait';
function mockupEditorPage(index=0){
  let card=Number.isInteger(index)&&index>=0&&index<4?index:0,side=0,selected='value-0',drag:any=null,cropMode=false;
  let drafts:MockCards=mockClone(mockSaved());
  const sides=()=>card<2?2:1,normalized=new Set<string>();
  function face():MockLayer[]{
    if(!drafts[card])drafts[card]={};
    if(!drafts[card][side])drafts[card][side]=mockDefault(card,side);
    const items=drafts[card][side],key=card+'-'+side;
    if(normalized.has(key))return items;
    for(let i=items.length-1;i>=0;i--)if(mockIsLabel(items[i]))items.splice(i,1);
    const defaults=mockDefault(card,side);
    // Keep previously saved positions and recover values from older combined fields.
    mockFieldNames.forEach((name,i)=>{
      const id='value-'+i,label='label-'+i;
      if(!items.some(l=>l.id===id)){
        const old=items.find(l=>l.kind==='text'&&String(l.text||'').startsWith(name+' · '));
        if(old){old.id=id;old.text=String(old.text).slice(name.length+3)}
        else {const d=defaults.find(l=>l.id===id);if(d)items.push(d)}
      }
    });
    if(!items.some(l=>l.id==='portrait')){
      const old=items.find(l=>l.kind==='image');
      if(old)old.id='portrait';
      else {const d=defaults.find(l=>l.id==='portrait');if(d)items.push(d)}
    }
    normalized.add(key);return items;
  }
  const layer=(id:string)=>face().find(l=>l.id===id);
  const node=sub('SVG · Мэдээлэл засах',
    '<div class="mock-studio">'+
    '<div class="card mock-preview"><label>Загвар<select class="mock-card-select">'+
    ['Иргэний жишээ карт','Жолоочийн жишээ карт','Паспортын жишээ','Оюутны жишээ карт'].map((n,i)=>'<option value="'+i+'">'+n+'</option>').join('')+
    '</select></label><div class="mock-sides"><button type="button" data-face="0">Урд тал</button><button type="button" data-face="1">Ар тал</button></div>'+
    '<div class="mock-stage" tabindex="0" aria-label="SVG засварлах талбар"></div>'+
    '<small>Текст эсвэл зургийг чирж байрлуулна. Сумтай товчоор нарийн хөдөлгөнө.</small></div>'+
    '<div class="card mock-tools"><h3>Картын мэдээлэл</h3><div class="mock-fields"></div>'+
    '<label class="mock-upload"><span class="mock-photo-label">Цээж зураг оруулах</span><input class="mock-photo" type="file" accept=".svg,image/svg+xml,image/jpeg,image/png,image/webp"></label>'+
    '<p class="mock-error" role="alert" hidden></p></div>'+
    '<div class="card mock-tools"><h3>Фонт ба байрлал</h3><label>Фонт засах талбар<select class="mock-font-field"></select></label><div class="mock-inspector"></div></div>'+
    '<div class="mock-actions"><button type="button" class="mock-reset">Анхны загвар</button>'+
    '<button type="button" class="mock-export">SVG татах</button></div>'+
    '<button type="button" class="primary mock-save">Хадгалах · Профайлд харуулах</button></div>');
  const stage=$('.mock-stage',node),fields=$('.mock-fields',node),inspector=$('.mock-inspector',node);
  const error=$('.mock-error',node),chooseCard=$('.mock-card-select',node),photo=$('.mock-photo',node) as HTMLInputElement;
  const fontField=$('.mock-font-field',node) as HTMLSelectElement;
  function fontOptions(){
    fontField.innerHTML=mockNames(card,side).map((name,i)=>'<option value="'+mockValueId(side,i)+'">'+esc(name)+'</option>').join('');
  }
  let stageFace='';
  function preview(){
    const key=card+'-'+side,group=$('.mock-edit-layers',stage);
    if(stageFace===key&&group)group.innerHTML=face().map(l=>mockMarkup(l,l.id===selected,true)).join('');
    else{stage.innerHTML=mockSvg(face(),selected,true,card,side);stageFace=key}
    mockAdjustTextBounds(stage);
    $('svg',stage)?.setAttribute('aria-label','DEMO · FAKE');
  }
  function field(label:string,key:string,value:any,type='number',attrs=''){
    return '<label>'+label+'<input data-prop="'+key+'" type="'+type+'" value="'+esc(value)+'" '+attrs+'></label>';
  }
  function inspect(){
    const l=layer(selected);
    if(!l){inspector.innerHTML='<p>Текст эсвэл зураг сонгоно уу.</p>';return}
    let html='';
    if(l.kind==='text'){
      if(/^(?:back-)?value-\d+$/.test(l.id))fontField.value=l.id;
      html+='<label>Фонт<select data-prop="font">'+mockFonts.map(f=>'<option'+(f===l.font?' selected':'')+'>'+f+'</option>').join('')+'</select></label>';
      html+=field('Үсгийн хэмжээ','size',l.size||27,'number','min="8" max="160"');
      html+=field('Өнгө','fill',l.fill,'color');
      html+='<label class="mock-check"><input data-prop="bold" type="checkbox" '+(l.bold?'checked':'')+'> Тод</label>';
    }
    html+=field('X','x',l.x,'number','min="0" max="1000"')+field('Y','y',l.y,'number','min="0" max="620"');
    if(l.kind==='image'){
      html+=field('Өргөн','w',l.w,'number','min="1" max="1000"')+field('Өндөр','h',l.h,'number','min="1" max="620"');
      html+='<button type="button" class="mock-crop-toggle" aria-pressed="'+cropMode+'">Зураг тайрах</button>';
      if(cropMode){
        const slider=(label,key,value,min,max,step)=>'<label>'+label+'<input data-prop="'+key+'" type="range" min="'+min+'" max="'+max+'" step="'+step+'" value="'+value+'"></label>';
        html+=slider('Томруулах','zoom',l.zoom||1,1,5,.05)+slider('Зүүн / баруун','panX',l.panX||0,-1,1,.01)+slider('Дээш / доош','panY',l.panY||0,-1,1,.01);
        html+='<p class="mock-crop-help">Зургийн дотор чирж тайрах хэсгийг тохируулна.</p>';
      }
    }
    html+=field('Эргүүлэх °','angle',l.angle,'number','min="-180" max="180"');
    inspector.innerHTML=html;
  }
  function select(id:string){selected=id;preview();inspect()}
  function renderFields(){
    fields.innerHTML=mockNames(card,side).map((name,i)=>'<label>'+esc(name)+
      '<input type="text" data-value="'+i+'" maxlength="160" value="'+esc(layer(mockValueId(side,i))?.text||'')+'"></label>').join('');
  }
  function refresh(){
    chooseCard.value=String(card);
    $('.mock-photo-label',node).textContent=side?'Ар талын зураг оруулах':'Цээж зураг оруулах';
    for(const b of $$('.mock-sides button',node)){
      b.hidden=Number(b.dataset.face)>=sides();b.setAttribute('aria-pressed',String(Number(b.dataset.face)===side));
    }
    face();fontOptions();renderFields();preview();inspect();
  }
  chooseCard.onchange=()=>{card=Number(chooseCard.value);side=0;selected='value-0';cropMode=false;refresh()};
  for(const b of $$('.mock-sides button',node))b.onclick=()=>{side=Number(b.dataset.face);selected=mockValueId(side,0);cropMode=false;refresh()};
  fields.addEventListener('focusin',e=>{
    const input=e.target as HTMLInputElement;if(input.dataset.value!==undefined)select(mockValueId(side,Number(input.dataset.value)));
  });
  fields.addEventListener('input',e=>{
    const input=e.target as HTMLInputElement,l=layer(mockValueId(side,Number(input.dataset.value)));
    if(l){l.text=input.value;preview()}
  });
  photo.onchange=async()=>{
    const file=photo.files?.[0],c=card,s=side;photo.value='';if(!file)return;
    try{
      const src=await mockReadImage(file);if(!node.isConnected||card!==c||side!==s)return;
      const dimensions=await mockImageDimensions(src);if(!node.isConnected||card!==c||side!==s)return;
      const id=mockPhotoId(side);let l=layer(id);
      if(!l){l={id,kind:'image',x:460,y:390,w:80,h:100,angle:0,opacity:1,fill:'#183f79'};face().push(l)}
      Object.assign(l,dimensions,{src,zoom:1,panX:0,panY:0});error.hidden=true;select(id);cropMode=true;inspect();
    }catch{error.textContent='SVG, JPG, PNG эсвэл WebP зураг сонгоно уу.';error.hidden=false}
  };
  inspector.oninput=e=>{
    const input=e.target as HTMLInputElement,l=layer(selected),key=input.dataset.prop;if(!l||!key)return;
    const obj=l as any;
    if(key==='bold')obj[key]=input.checked;
    else if(['x','y','w','h','size','angle','zoom','panX','panY'].includes(key)){
      if(input.value==='')return;
      const ranges:any={x:[0,1000],y:[0,620],w:[1,1000],h:[1,620],size:[8,160],angle:[-180,180],zoom:[1,5],panX:[-1,1],panY:[-1,1]};
      obj[key]=mockClamp(Number(input.value),...ranges[key]);
    }else obj[key]=input.value;
    preview();
  };
  function point(e:PointerEvent){
    const svg=$('svg',stage) as SVGSVGElement,pt=svg.createSVGPoint();pt.x=e.clientX;pt.y=e.clientY;
    const m=svg.getScreenCTM();return m?pt.matrixTransform(m.inverse()):pt;
  }
  stage.addEventListener('pointerdown',(e:PointerEvent)=>{
    if(e.button!==0)return;
    const group=(e.target as Element).closest('[data-layer]');if(!group)return;
    e.preventDefault();e.stopPropagation();const id=group.getAttribute('data-layer')||'';
    const l=layer(id),p=point(e);if(!l)return;
    const cropping=cropMode&&l.kind==='image'&&l.id===mockPhotoId(side);
    drag={id:e.pointerId,px:p.x,py:p.y,x:l.x,y:l.y,cropping,panX:l.panX||0,panY:l.panY||0};
    stage.setPointerCapture(e.pointerId);stage.focus({preventScroll:true});select(id);
  });
  stage.addEventListener('pointermove',(e:PointerEvent)=>{
    if(!drag||drag.id!==e.pointerId)return;
    const l=layer(selected),p=point(e);if(!l)return;
    if(drag.cropping){
      const c=mockCropBox(l),a=-l.angle*Math.PI/180,dx=p.x-drag.px,dy=p.y-drag.py;
      l.panX=c.dx?mockClamp(drag.panX+(dx*Math.cos(a)-dy*Math.sin(a))/c.dx,-1,1):0;
      l.panY=c.dy?mockClamp(drag.panY+(dx*Math.sin(a)+dy*Math.cos(a))/c.dy,-1,1):0;
      preview();
      for(const k of ['panX','panY']){const input=$('[data-prop="'+k+'"]',inspector);if(input)input.value=String((l as any)[k])}
      return;
    }
    l.x=Math.round(mockClamp(drag.x+p.x-drag.px,0,1000));l.y=Math.round(mockClamp(drag.y+p.y-drag.py,0,620));
    preview();
    for(const k of ['x','y']){const input=$('[data-prop="'+k+'"]',inspector);if(input)input.value=String((l as any)[k])}
  });
  const end=(e:PointerEvent)=>{if(drag?.id===e.pointerId)drag=null};
  stage.addEventListener('pointerup',end);stage.addEventListener('pointercancel',end);stage.addEventListener('lostpointercapture',end);
  stage.addEventListener('keydown',(e:KeyboardEvent)=>{
    const delta:any={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]},l=layer(selected);
    if(!delta[e.key]||!l)return;
    e.preventDefault();e.stopPropagation();const [dx,dy]=delta[e.key],n=e.shiftKey?10:1;
    l.x=mockClamp(l.x+dx*n,0,1000);l.y=mockClamp(l.y+dy*n,0,620);preview();inspect();
  });
  $('.mock-reset',node).onclick=()=>{drafts[card][side]=mockDefault(card,side);selected=mockValueId(side,0);cropMode=false;refresh()};
  $('.mock-export',node).onclick=()=>{
    const blob=new Blob([mockSvg(face(),'',false,card,side)],{type:'image/svg+xml'}),url=URL.createObjectURL(blob),a=document.createElement('a');
    a.href=url;a.download='demo-card-'+card+'-'+(side?'back':'front')+'.svg';a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);
  };
  $('.mock-save',node).onclick=()=>{
    const saved=mockSaved();Object.assign(saved,mockClone(drafts));
    let persisted=true;
    try{localStorage.setItem('minii-svg-studio:'+String(person.login),JSON.stringify(saved))}catch{persisted=false}
    toast(persisted?'Профайлд хадгаллаа.':'Энэ удаагийн сессэд хадгаллаа.');
    mockShowProfile(card);
  };
  refresh();
}
Object.assign(routes,{fictionalEditor:mockupEditorPage});
