// Demo login and PIN are UI gates only: album photos are stored unencrypted.
const bridge=()=>globalThis.webkit?.messageHandlers?.localAccounts;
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
  if(name.trim().toLowerCase()!=='admin'||password!=='admin')throw Error('DENIED');
  const profile=emptyProfile();
  await Promise.all(albumTypes.map(async(_,i)=>{
    try{
      const card=await albumRecord('get',i);
      if(!card)return;
      // Old encrypted records fail here and stay untouched in storage.
      if(!cardOK(i,card))throw Error('FILE');
      profile.album[i]=card;
    }catch{profile.errors.push(i)}
  }));
  return profile;
}
async function checkAlbumPin(owner,pin){
  return !!owner&&pin==='6969';
}
async function changeAlbum(owner,permission,i,card,active){
  const allowed=()=>owner===person&&owner&&permission?.owner===owner&&active();
  if(!allowed()||!albumTypes[i]||owner.errors.includes(i))throw Error('DENIED');
  if(card!==null&&!cardOK(i,card))throw Error('FILE');
  await albumRecord(card?'put':'delete',i,card);
  if(owner===person){
    owner.album[i]=card;owner.revision++;
    const current=profileSlots().indexOf(i);
    selected=Math.max(0,current);
  }
}

