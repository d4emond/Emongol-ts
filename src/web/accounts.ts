// The single local login protects its own photo album.
const bridge=()=>globalThis.webkit?.messageHandlers?.localAccounts;
const stringBytes=s=>new TextEncoder().encode(s);
function base64FromBytes(bytes){
  let s='';
  for(let i=0;i<bytes.length;i+=16384)s+=String.fromCharCode(...bytes.subarray(i,i+16384));
  return btoa(s);
}
const fromBase64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
async function deriveAccountKey(password,salt,mode){
  const bytes=stringBytes(password);
  try{
    const raw=await crypto.subtle.importKey('raw',bytes,'PBKDF2',false,['deriveKey']);
    return await crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:600000,hash:'SHA-256'},raw,
      {name:'AES-GCM',length:256},false,[mode]);
  }finally{bytes.fill(0)}
}
async function sealAccount(key,password,data){
  if(!key||!password)throw Error('DENIED');
  const payload=JSON.stringify(data);
  if(!globalThis.crypto?.subtle){
    if(!bridge())throw Error('UNSUPPORTED');
    return JSON.parse(await bridge().postMessage({op:'seal',key,password,payload}));
  }
  const salt=crypto.getRandomValues(new Uint8Array(16)), iv=crypto.getRandomValues(new Uint8Array(12));
  const secret=await deriveAccountKey(password,salt,'encrypt'),plain=stringBytes(payload);
  try{
    const encrypted=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:stringBytes('Minii/2/'+key)},secret,plain);
    return {v:2,iterations:600000,salt:base64FromBytes(salt),iv:base64FromBytes(iv),data:base64FromBytes(new Uint8Array(encrypted))};
  }finally{plain.fill(0)}
}
async function readAccount(key,password,box){
  if(!password||box?.v!==2||box?.iterations!==600000)throw Error('DENIED');
  if(!globalThis.crypto?.subtle){
    if(!bridge())throw Error('UNSUPPORTED');
    return JSON.parse(await bridge().postMessage({op:'open',key,password,payload:JSON.stringify(box)}));
  }
  const salt=fromBase64(box.salt),iv=fromBase64(box.iv);
  if(salt.length!==16||iv.length!==12)throw Error('DENIED');
  const secret=await deriveAccountKey(password,salt,'decrypt');
  const raw=await crypto.subtle.decrypt({name:'AES-GCM',iv,additionalData:stringBytes('Minii/2/'+key)},secret,fromBase64(box.data));
  try{return JSON.parse(new TextDecoder().decode(raw))}finally{new Uint8Array(raw).fill(0)}
}
const storageMessage=bridge()?'Утасны сул зайг шалгаад дахин нэвтэрнэ үү.':'Хөтчийн ердийн цонхонд нээж, хадгалах зөвшөөрөл болон сул зайг шалгана уу.';
const albumTypes=[
  {name:'Иргэний үнэмлэх',icon:'UserRound',sides:2},
  {name:'Жолооны үнэмлэх',icon:'IdCard',sides:2},
  {name:'Гадаад паспорт',icon:'Plane',sides:1},
  {name:'Оюутны карт',icon:'GraduationCap',sides:1}
];
const allowsBack=i=>albumTypes[i]?.sides===2;
const slotKey=i=>'album-'+i;
const photoOK=v=>typeof v==='string'&&v.length<=1120000&&/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(v);
const cardOK=(i,v)=>!!albumTypes[i]&&v?.type===i&&photoOK(v.front)&&(allowsBack(i)?photoOK(v.back):!v.back);
function emptyProfile(){
  return {login:'admin',name:'Хувийн профайл',id:'@admin',given:'—',parent:'—',reg:'—',address:'—',
    count:0,time:'0 мин',saved:'0₮',history:[],album:Array(4).fill(null),revision:0,errors:[]};
}
// A single atomic write covers both sides. Previous versions used a different
// database for their account list and are never queried or erased here.
function browserRecord(op,key,box){
  return new Promise((resolve,reject)=>{
    const request=indexedDB.open('MiniiPersonalAlbum',1);
    request.onupgradeneeded=()=>request.result.createObjectStore('pictures');
    let stopped=false;
    request.onerror=request.onblocked=()=>{stopped=true;reject(Error('STORAGE'))};
    request.onsuccess=()=>{
      const db=request.result;
      if(stopped){db.close();return}
      try{
        const tx=db.transaction('pictures',op==='get'?'readonly':'readwrite');
        const store=tx.objectStore('pictures');
        const req=op==='get'?store.get(key):op==='put'?store.put(box,key):store.delete(key);
        tx.oncomplete=()=>{db.close();resolve(op==='get'?(req.result||null):null)};
        tx.onabort=()=>{db.close();reject(Error('STORAGE'))};
      }catch{db.close();reject(Error('STORAGE'))}
    };
  });
}
async function albumRecord(op,i,box=null){
  if(!Number.isInteger(i)||!albumTypes[i]||!['get','put','delete'].includes(op))throw Error('DENIED');
  const key=slotKey(i);
  try{
    if(!bridge())return await browserRecord(op,key,box);
    const reply=await bridge().postMessage({op,key,payload:box?JSON.stringify(box):''});
    if(op==='get')return reply?JSON.parse(reply):null;
    if(reply!=='OK')throw Error();
  }catch{throw Error('STORAGE')}
}
async function loginAccount(name,password){
  if(name.trim().toLowerCase()!=='admin'||!password)throw Error('DENIED');
  const profile=emptyProfile(),auth=await readAccount('admin',password,BUILTINS.admin);
  if(auth?.kind!=='personal-album'||!auth.token||!auth.pinLock)throw Error('DENIED');
  profile.token=auth.token;profile.pinLock=auth.pinLock;
  await Promise.all(albumTypes.map(async(_,i)=>{
    try{
      const box=await albumRecord('get',i);
      if(!box)return;
      const card=await readAccount(slotKey(i),auth.token,box);
      if(!cardOK(i,card))throw Error('FILE');
      profile.album[i]=card;
    }catch{profile.errors.push(i)}
  }));
  return profile;
}
async function checkAlbumPin(owner,pin){
  if(!owner||!/^[0-9]{4}$/.test(pin))return false;
  try{
    const gate=await readAccount('pin',pin,owner.pinLock);
    return gate?.kind==='album-edit'&&gate.token===owner.token;
  }catch{return false}
}
async function changeAlbum(owner,permission,i,card,active){
  const allowed=()=>owner===person&&owner?.token&&permission?.owner===owner&&active();
  if(!allowed()||!albumTypes[i]||owner.errors.includes(i))throw Error('DENIED');
  if(card!==null&&!cardOK(i,card))throw Error('FILE');
  const box=card?await sealAccount(slotKey(i),owner.token,card):null;
  if(!allowed())throw Error('DENIED');
  await albumRecord(card?'put':'delete',i,box);
  if(owner===person){
    owner.album[i]=card;owner.revision++;
    const current=loadedSlots().indexOf(i);
    selected=Math.max(0,current);
  }
}

