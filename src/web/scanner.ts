// Static demo code. It contains only the text MINII:DEMO:PROFILE.
const demoMatrix=[
 "1111111000101001101111111",
 "1000001001110011001000001",
 "1011101010010011101011101",
 "1011101011111000001011101",
 "1011101011100101101011101",
 "1000001010000111101000001",
 "1111111010101010101111111",
 "0000000011001101000000000",
 "1011111001011010001111100",
 "0110000011001001101100101",
 "0100011010111001010101111",
 "0000110111000010110110011",
 "0111011110010001001001000",
 "1111110010101111110101101",
 "1001011110000111100100011",
 "1010100000101100100100011",
 "1011011010001010111111010",
 "0000000011000001100011101",
 "1111111001011001101010011",
 "1000001011010010100011000",
 "1011101010010001111110101",
 "1011101011101111111001111",
 "1011101010100111011101101",
 "1000001001101100001000001",
 "1111111011001010001101011"
];
function sampleQR(){
  const path=demoMatrix.map((row,y)=>Array.from(row,(b,x)=>b==='1'?`M${x} ${y}h1v1h-1Z`:'').join('')).join('');
  return `<svg class="demo-qr" viewBox="-4 -4 33 33" role="img" aria-label="MINII:DEMO:PROFILE" shape-rendering="crispEdges"><rect x="-4" y="-4" width="33" height="33" fill="#fff"/><path d="${path}" fill="#071120"/></svg>`;
}
// On devices without a general scanner, recognize only our own unrotated test tile.
function matchSample(canvas){
  const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
  const p=c.getImageData(0,0,w,h).data;
  const dark=(x,y)=>{const j=4*(x+y*w);return p[j]+p[j+1]+p[j+2]<325&&p[j+3]>100};
  let x1=w,x2=0,y1=h,y2=0;
  for(let y=0;y<h;y+=2)for(let x=0;x<w;x+=2){
    if(!dark(x,y))continue;
    x1=Math.min(x1,x);x2=Math.max(x2,x);y1=Math.min(y1,y);y2=Math.max(y2,y);
  }
  if(x2-x1<75||Math.abs((x2-x1)-(y2-y1))>10)return '';
  let misses=0;
  for(let y=0;y<25;y++)for(let x=0;x<25;x++){
    if(dark(Math.round(x1+(x+.5)*(x2-x1)/25),Math.round(y1+(y+.5)*(y2-y1)/25))!==(demoMatrix[y][x]==='1'))misses++;
  }
  return misses<6?'MINII:DEMO:PROFILE':'';
}
async function decodeQR(input,max=1200){
  const w=input.videoWidth||input.naturalWidth,h=input.videoHeight||input.naturalHeight;
  if(!w||!h)return '';
  const scale=Math.min(1,max/Math.max(w,h)),canvas=document.createElement('canvas');
  canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);
  canvas.getContext('2d',{willReadFrequently:true}).drawImage(input,0,0,canvas.width,canvas.height);
  const native=globalThis.webkit?.messageHandlers?.readLocalQR;
  try{
    if(native)return await native.postMessage(canvas.toDataURL('image/jpeg',.88).split(',')[1]);
    if(globalThis.BarcodeDetector){
      const list=await new BarcodeDetector({formats:['qr_code']}).detect(canvas);
      return list[0]?.rawValue||'';
    }
  }catch{}
  return matchSample(canvas);
}
function scanner(){
  const n=mount(head('QR код уншуулах',ib('pickImage','Image','Зураг сонгох'))+
    `<div class="scroll camera">
      <video muted autoplay playsinline hidden></video>
      <input type="file" hidden accept="image/*" class="qr-file">
      <input type="file" hidden accept="image/*" capture="environment" class="qr-photo">
      <div class="qr-toggle">${seg(['QR уншуулах','Миний QR'],'qr')}</div>
      <div class="scan-box">
        <div class="lens"><i></i><i></i><i></i><i></i>
          ${btn('camera',ic('Camera')+'Камер нээх','qr-hint')}
          <div class="ar-target" hidden>${ic('ScanLine')}<span>Кодыг хүрээнд тааруулна уу</span></div>
          ${btn('torch',ic('Flashlight'),'torch icon-button','Гэрэл','aria-pressed="false"')}
        </div>
        <section><h3>Дараах QR кодыг уншуулах боломжтой</h3>
          ${['e-mongolia.mn-д QR ашиглан нэвтрэх','Лавлагаа шалгах','Хурал, уулзалтын ирц бүртгэх'].map((t,i)=>btn('qrDemo:'+i,t,'line full')).join('')}
          ${btn('ar','AR камер нээх','flat full gap')}
          <p class="camera-caption">Жишээ үйлдэл турших бол дээрх мөрөөс сонгоно уу. Уншсан холбоос автоматаар нээгдэхгүй.</p>
        </section>
      </div>
      <div class="my-qr" hidden>${sampleQR()}<h3>Миний QR</h3><p>MINII:DEMO:PROFILE</p>
        <small>Энэ кодод хувийн мэдээлэл ороогүй.</small>${btn('qrDemo:0','Жишээг шалгах','flat full gap')}</div>
    </div>`,'scan-page');
  const video=$('video',n),camera=$('.qr-hint',n),torch=$('.torch',n),ar=$('[data-go="ar"]',n),target=$('.ar-target',n);
  let stream,timer,epoch=0,nativeScanner=false;
  const stop=()=>{
    epoch++;clearTimeout(timer);
    stream?.getTracks().forEach(t=>t.stop());stream=null;video.srcObject=null;
    nativeScanner=false;
    window.__MINII_NATIVE_QR__=undefined;window.__MINII_NATIVE_QR_CANCEL__=undefined;
    video.hidden=true;camera.hidden=false;camera.disabled=false;
    ar.textContent='AR камер нээх';target.hidden=true;torch.setAttribute('aria-pressed',false);
    torch.innerHTML=ic('Flashlight');n.classList.remove('streaming');
  };
  n.suspend=stop;
  const result=value=>{
    stop();
    if(value==='MINII:DEMO:PROFILE'){qrExample(0);return}
    if(!value){
      popup('Код олдсонгүй',globalThis.BarcodeDetector||globalThis.webkit?.messageHandlers?.readLocalQR?
        'QR код бүтнээрээ харагдсан, тод зураг сонгоно уу.':'Энэ хөтөч зөвхөн “Миний QR” жишээ кодын зургийг танина. Бусад кодыг iOS апп дээр уншуулна уу.');return;
    }
    popup('Уншсан мэдээлэл',`<span class="decoded">${esc(String(value).slice(0,4096))}</span>`);
  };
  n.mode=i=>{stop();$('.scan-box',n).hidden=!!i;$('.my-qr',n).hidden=!i;$('.camera',n).scrollTop=0};
  n.pick=()=>{stop();$('.qr-file',n).click()};
  for(const fileEl of $$('input[type=file]',n)){
    fileEl.addEventListener('change',async()=>{
      const file=fileEl.files[0];fileEl.value='';
      if(!file)return;
      if(file.size>24000000||!file.type.startsWith('image/')){toast('24 МБ-аас бага зураг сонгоорой.');return}
      const id=++epoch,img=new Image(),url=URL.createObjectURL(file);
      try{
        img.src=url;await img.decode();
        const value=await decodeQR(img);
        if(epoch===id&&n===page())result(value);
      }catch{if(epoch===id&&n===page())toast('Зургийг уншиж чадсангүй.')}
      finally{URL.revokeObjectURL(url)}
    });
  }
  const tick=async id=>{
    if(epoch!==id||!stream||page()!==n)return;
    try{
      const value=await decodeQR(video,800);
      if(epoch!==id||page()!==n)return;
      if(value){result(value);return}
    }catch{}
    if(epoch===id)timer=setTimeout(()=>tick(id),420);
  };
  n.start=async(mark=false)=>{
    if(stream&&mark){target.hidden=!target.hidden;ar.textContent=target.hidden?'AR камер нээх':'AR горим хаах';return}
    if(stream||camera.disabled)return;
    if(window.ReactNativeWebView){
      nativeScanner=true;camera.disabled=true;
      window.__MINII_NATIVE_QR__=result;
      window.__MINII_NATIVE_QR_CANCEL__=stop;
      window.ReactNativeWebView.postMessage(JSON.stringify({type:'scanQR',mark}));
      return;
    }
    if(!navigator.mediaDevices?.getUserMedia){$('.qr-photo',n).click();return}
    const id=++epoch;
    camera.disabled=true;
    try{
      const s=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:1280}}});
      if(id!==epoch||n!==page()||document.hidden){s.getTracks().forEach(t=>t.stop());return}
      stream=s;video.srcObject=stream;video.hidden=false;camera.hidden=true;n.classList.add('streaming');
      target.hidden=!mark;ar.textContent=mark?'AR горим хаах':'AR камер нээх';
      await video.play();
      if(epoch===id)tick(id);
    }catch{
      if(id===epoch){stop();popup('Камер нээгдсэнгүй','Камерын зөвшөөрлөө шалгана уу. Зургаас QR уншуулах боломжтой.',
        btn('close','Хаах','flat')+btn('photo','Зураг авах','primary'))}
    }
  };
  n.light=async()=>{
    if(nativeScanner){window.ReactNativeWebView?.postMessage(JSON.stringify({type:'toggleTorch'}));return}
    const track=stream?.getVideoTracks()[0];
    if(!track){toast('Эхлээд камераа нээнэ үү.');return}
    const on=torch.getAttribute('aria-pressed')!=='true';
    try{
      if(!track.getCapabilities?.().torch)throw Error();
      await track.applyConstraints({advanced:[{torch:on}]});
      if(!stream)return;
      torch.setAttribute('aria-pressed',on);torch.innerHTML=ic(on?'FlashlightOff':'Flashlight');
    }catch{if(page()===n)toast('Энэ камер гэрлээ удирдах боломжгүй байна.')}
  };
}
function qrExample(i){
  page().suspend?.();
  const examples=[
    ['Туршилтын QR','MINII:DEMO:PROFILE нь энэ аппын жишээ код. Өөр системд нэвтрэх эрх олгохгүй.','account','Профайл харах'],
    ['Лавлагаа шалгах','Туршилтаар авсан лавлагааныхаа түүхийг үзээрэй.','profile:2','Түүх үзэх'],
    ['Хурлын ирц','Туршилтын уулзалтад ирцээ бүртгэх үү?','arrival','Бүртгэх']];
  const [title,msg,go,label]=examples[i];
  popup(title,msg,btn('close','Хаах','flat')+btn(go,label,'primary'));
}
function registerArrival(){
  modal.close();
  if(!state.certs.length){
    const r=addRecord({title:'Жишээ уулзалт',kind:'meeting',result:'Ирцийг зөвхөн энэ төхөөрөмжид бүртгэлээ.',status:'Бүртгэсэн',cancel:false});
    state.certs.push(r.id);
  }
  recordDetail(state.certs[0]);
}
Object.assign(routes,{scan:scanner,pickImage:()=>page().pick(),qr:(i,el)=>{choose(el);page().mode(i)},camera:()=>page().start(),
  torch:()=>page().light(),ar:()=>page().start(true),qrDemo:qrExample,arrival:registerArrival,
  photo:()=>{modal.close();$('.qr-photo',page()).click()}});

