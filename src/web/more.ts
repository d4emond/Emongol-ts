function extrasPage(){
  return brand()+`<div class="scroll extraScroll"><div class="extraGrid">${extras.map((name,i)=>
    btn(`extra:${i}`,art('a'+i,'tile-icon')+`<strong>${name}</strong>`,'card')).join('')}</div></div>`;
}
function parliament(){
  const items=['Хууль тогтоомжийн төсөлд санал өгөх','Нийтийн өргөдөл санаачлах, дэмжих','УИХ-ын гишүүний ирцийн мэдээлэлтэй танилцах'];
  sub(extras[0],links(items.map((t,i)=>row(t,['ScrollText','ClipboardList','Users'][i],'parliament:'+i)))+
    `<section class="card invite">${ic('Landmark')}<h3>ТАНЫГ СОНСОЖ БАЙНА</h3>${btn('parliament:3','Санал илгээх','primary gap')}</section>`);
}
const samplePetitions=['Сургуулийн бүсэд гарц нэмэх','Нийтийн номын сангийн цагийг уртасгах','Дугуйн замын сүлжээг өргөтгөх'];
function parliamentPart(i){
  if(i===1){
    live('Нийтийн өргөдөл',()=>btn('newPetition',ic('Plus')+'Өргөдөл санаачлах','primary')+
      heading('Дэмжих өргөдлүүд')+links(samplePetitions.map((s,j)=>row(s,state.likes.has(j)?'CheckCircle2':'Users','like:'+j,
        (110+j*87+Number(state.likes.has(j)))+' дэмжигч · '+(state.likes.has(j)?'Дэмжсэн':'Дэмжих'))))+
        note('Дэмжигчдийн тоо жишээ утгатай.')+recordRows(state.records.filter(r=>r.kind==='public')));
    return;
  }
  if(i===2){
    let period=0;
    const n=live('Гишүүдийн ирц',()=>seg(['Энэ сар','Өмнөх сар'],'attendance',period)+
      note('Зохиомол ирцийн жишээ')+facts([['Хуралдаан','10 удаа'],...['А','Б','В','Г'].map((s,j)=>['Гишүүн '+s,[100,90,70,80][(j+period)%4]+'%'])]));
    n.period=v=>{period=v;n.repaint()};return;
  }
  const title=['Хуулийн төсөлд санал өгөх','','','Санал илгээх','Өргөдөл санаачлах'][i];
  workflow({title,kind:i===4?'public':'opinion'},(i===0?select('draft','Хуулийн төсөл',['Боловсролын тухай','Хот байгуулалтын тухай'])+
    select('stance','Байр суурь',['Дэмжиж байна','Өөрчлөх саналтай','Дэмжихгүй байна']):control('subject','Гарчиг'))+area('Саналын агуулга'),
    (d,item)=>{if(d.subject)item.title=d.subject});
}
function publicWorkers(){
  sub(extras[1],links(['Анкет харах','Зарлагдсан шалгалтууд','Шалгалтын нөөцөд бүртгэлтэй эсэх','Төрийн албаны ангилал'].map((v,i)=>row(v,['UserRound','BookOpenText','Files','Landmark'][i],'worker:'+i)))+
    heading('Танд хэрэгтэй')+serviceList([13,14]));
}
const exams=['Ерөнхий шалгалт','Тусгай шалгалт'];
function workerPage(i){
  if(i===0)sub('Миний анкет',facts([['Овог',person.parent],['Нэр',person.given],['Хаяг',person.address]])+
    links([row('Холбоо барих мэдээлэл','CircleUserRound','contacts'),row('Боловсрол','GraduationCap','student:0')]));
  if(i===1)live('Зарлагдсан шалгалтууд',()=>note('Жишиг хуваарь')+links(exams.map((v,j)=>row(v,'CalendarDays','exam:'+j,day((j+1)*7))))+
    recordRows(state.records.filter(r=>r.kind==='exam')));
  if(i===2)sub('Шалгалтын нөөц',infoBox(person.name,'Жишээ бүртгэлд шалгалтын нөөцийн мэдээлэл байхгүй байна.','ClipboardList')+
    btn('worker:1','Зарлагдсан шалгалт үзэх','primary gap'));
  if(i===3)sub('Төрийн албаны ангилал',['Улс төрийн','Захиргааны','Тусгай','Үйлчилгээний'].map((v,j)=>detail(v+' алба',
    ['Бодлого боловсруулах, шийдвэр гаргах ажил.','Бодлого хэрэгжүүлэх, удирдан зохион байгуулах ажил.','Тусгай чиг үүрэг бүхий ажил.','Иргэдэд боловсрол, эрүүл мэнд зэрэг үйлчилгээ хүргэх ажил.'][j])).join('')+
    btn('extra:3','Ажлын байр','primary gap'));
}
function exam(i){
  workflow({title:exams[i],kind:'exam'},select('date','Огноо',[day(7*(i+1))])+select('time','Цаг',['09:00','14:00'])+
    select('city','Шалгалт өгөх газар',['Улаанбаатар','Дархан','Эрдэнэт']));
}
function student(){
  sub('Оюутан',links([row('Миний мэдээлэл','GraduationCap','student:0'),row('Тэтгэлэг','Award','student:1')])+heading('Танд хэрэгтэй')+serviceList([15,16,17]));
}
const grants=['Сургалтын төлбөрийн дэмжлэг','Судалгааны тэтгэлэг','Солилцооны хөтөлбөр'];
function studentDetail(i){
  if(!i){
    sub('Оюутны мэдээлэл',facts([['Нэр',person.name],['Баримт',docTitles[3]]])+
      (person.album[3]?btn('enlarge:3','Оюутны үнэмлэх үзэх','soft full'):btn('archiveStart','Оюутны картын зураг нэмэх','soft full'))+heading('Лавлагаа')+serviceList([17,15]));return;
  }
  live('Тэтгэлэг',()=>note('Жишээ хөтөлбөрүүд')+
    links(grants.map((v,j)=>row(v,'Award','grant:'+j,'Материал хүлээн авах хугацаа · '+day(10+j*7))))+
    recordRows(state.records.filter(r=>r.kind==='grant')));
}
function grant(i){
  workflow({title:grants[i],kind:'grant'},infoBox('Хүсэлт гаргах',['Сургалтын төлбөрийн дэмжлэг авах зорилгоо тайлбарлаарай.','Судалгааныхаа сэдэв, үр дүнг товч бичнэ үү.','Солилцооны хөтөлбөрт оролцох зорилгоо бичнэ үү.'][i],'Award')+
    select('year','Дамжаа',['I','II','III','IV','V','Бусад'])+area('Товч танилцуулга'));
}
const jobOffers=[
 ['Программ хөгжүүлэгч','Мэдээлэл технологи','Бүтэн цаг','Веб үйлчилгээний шинэ боломж хөгжүүлж, автомат тест бичнэ.'],
 ['Үйлчилгээний ажилтан','Үйлчилгээ','Цагийн','Захиалга авах, хэрэглэгчид мэдээлэл өгөх.'],
 ['Дизайны дадлагажигч','Дизайн','Дадлага','Утасны аппын дэлгэц зохиож, хэрэглэгчтэй туршина.'],
 ['Электроникийн техникч','Инженер','Бүтэн цаг','Төхөөрөмжийн бүртгэл, засвар үйлчилгээ хариуцна.'],
 ['Мэдээллийн ажилтан','Захиргаа','Бүтэн цаг','Иргэдэд үйлчилгээний талаарх мэдээлэл өгнө.'],
 ['Төслийн туслах','Төсөл','Цагийн','Төслийн хуваарь, тайланг хөтөлнө.']
];
function jobs(){
  sub('Ажлын байр','<h3>Платформ сонгох</h3><p class="small muted gap-sm">Ажлын байрны зарыг үзэхийн тулд доорх платформоос сонгоно уу.</p>'+
    jobCards.map(([name,description,mark],i)=>btn('jobs:'+i,`<b class="jobLogo j${i}">${mark}</b>
     <span class="flex"><strong>${name}</strong><small>${description}</small><span class="soft">Дэлгэрэнгүй ${ic('ChevronRight')}</span></span>`,'card row job gap')).join(''));
}
function vacancies(i){
  const n=sub(jobCards[i][0],`<label class="field search-field">${ic('Search')}<input aria-label="Ажлын байр хайх" type="search" placeholder="Ажлын байр хайх"></label>`+
    note('Туршилтын ажлын зарууд')+'<div class="results"></div>');
  const draw=()=>{
    const q=$('input',n).value.toLowerCase().trim();
    const rows=jobOffers.flatMap(([title,industry,type],k)=>Math.floor(k/2)===i&&(title+' '+industry+' '+type).toLowerCase().includes(q)?
      [row(title,'BriefcaseBusiness','apply:'+k,industry+' · '+type)]:[]);
    $('.results',n).innerHTML=rows.length?links(rows):empty('Зар олдсонгүй.');
  };
  $('input',n).addEventListener('input',draw);draw();
}
function applyJob(i){
  const [title,industry,type,desc]=jobOffers[i];
  workflow({title,kind:'job'},infoBox(industry+' · '+type,desc,'BriefcaseBusiness')+
    select('experience','Туршлага',['Анх удаа','1 жил хүртэл','1–3 жил','3-аас дээш жил'])+area('Өөрийгөө танилцуулах'));
}
function tickets(){
  popup('Баталгаажуулах','Уг үйлчилгээг хүргэхийн тулд таны гадаад паспортын мэдээллийг “Тапатрип” хамтрагч байгууллага руу дамжуулахыг зөвшөөрч байна уу?<br><br><b class="blue small">Демо горимд мэдээлэл дамжуулахгүй.</b>',
  btn('accept','Баталгаажуулах','primary')+btn('close','Татгалзах','flat'),'Info');
}
function travel(){
  const cities=weatherPlaces.map(v=>v[0]);
  editForm('Тасалбар захиалга',select('from','Хаанаас',cities)+select('to','Хаашаа',cities,cities[1])+dateField('Явах өдөр')+
    select('qty','Зорчигчийн тоо',['1','2','3','4'])+demoNote(),(d,fields,n)=>{
      if(d.from===d.to){warn(n,'Явах болон очих хот ялгаатай байна.');return}
      const base=15000+Math.abs(cities.indexOf(d.from)-cities.indexOf(d.to))*5000;
      const tripNode=sub('Аялал сонгох',facts(fields)+note('Жишээ хуваарь · Нийт үнэ')+
        links(['08:00','11:30','17:00'].map((s,j)=>row(s+' · '+(j===1?'Экспресс':'Энгийн'),'Bus','trip:'+j,money((base+j*2500)*d.qty)))));
      tripNode.trip=j=>{
        const time=['08:00','11:30','17:00'][j];
        const seats=new Set();
        const draw=()=>infoBox(d.from+' → '+d.to,d.date+' · '+time,'Bus')+
          `<h4>Суудал сонгох · ${seats.size}/${d.qty}</h4><div class="seats">${Array.from({length:24},(_,z)=>
            btn('seat:'+(z+1),String(z+1),seats.has(z+1)?'chosen':'','',`aria-pressed="${seats.has(z+1)}" ${[3,8,12,15,17].includes(z)?'disabled':''}`)).join('')}</div>`+
          btn('reserve','Үргэлжлүүлэх','primary gap','',''+(seats.size!==+d.qty?'disabled':''));
        const sn=live('Суудал сонгох',draw);
        sn.seat=k=>{if(seats.has(k))seats.delete(k);else if(seats.size<+d.qty)seats.add(k);else toast('Сонгосон суудлаа эхлээд чөлөөлнө үү.');sn.repaint()};
        sn.reserve=()=>review({title:d.from+' → '+d.to,kind:'trip',details:[...fields,['Цаг',time],['Суудал',[...seats].join(', ')]],
          result:'Жишээ захиалга. Зорчих тасалбарын оронд ашиглах боломжгүй.',status:'Захиалсан',amount:(base+j*2500)*d.qty},sn,()=>{tripNode.remove();n.remove()});
      };
    },'Аялал хайх');
}
const readOnly=(k,v)=>`<div class="form-item"><span>${k}</span><div class="read-only">${esc(v)}</div></div>`;
function petition(agency){
  const title=agency?'Авлигатай тэмцэх газарт өргөдөл, гомдол гаргах':extras[5];
  const controls=agency?select('repeat','Энэ асуудлаар өмнө нь АТГ-т хандаж байсан эсэх',['Үгүй','Тийм']):
    select('type','Хүсэлтийн төрөл',['11-11 төвд өргөдөл, гомдол илгээх','Санал','Хүсэлт','Талархал']);
  workflow({title,kind:agency?'atg':'petition'},
    `<h4>Санамж</h4><p class="notice-copy">${agency?'Өмнө нь хандаж байсан эсэхээ сонгож, асуудлынхаа агуулгыг товч бичнэ үү.':'Хүсэлт, саналынхаа агуулгыг тодорхой бичнэ үү. Хүсэлтээ Профайл → Өргөдөл, гомдол хэсгээс харна.'} Туршилтад зөвхөн жишээ мэдээлэл ашиглаарай.</p>`+
    controls+readOnly('Овог',person.parent)+readOnly('Нэр',person.given)+
    (agency?readOnly('Оршин суугаа хаяг',person.address):readOnly(person.reg&&person.reg!=='—'?'Регистрийн дугаар':'Хэрэглэгчийн нэр',person.reg&&person.reg!=='—'?person.reg:person.handle))+
    control('email','Цахим шуудан','email',state.contacts.email)+control('phone','Утасны дугаар','tel',state.contacts.phone)+
    control('subject','Гарчиг')+area('Агуулга'),(d,item)=>{item.title=(agency?'АТГ':'11-11')+' · '+d.subject});
}
function lawyer(){
  const topics=['Иргэний эрх зүй','Гэр бүл','Хөдөлмөрийн харилцаа','Бизнес, гэрээ'];
  live('Өмгөөлөгчид хандах',()=>note('Уулзалт хүсэх чиглэлээ сонгоно уу.')+
    links(topics.map((v,j)=>row(v,'UserRoundCheck','law:'+j)))+recordRows(state.records.filter(r=>r.kind==='law'))).topics=topics;
}
function requestLaw(i){
  const topic=page().topics[i];
  workflow({title:topic,kind:'law'},select('mode','Уулзалтын хэлбэр',['Цахим','Биечлэн','Утсаар'])+dateField('Уулзах өдөр')+
    select('time','Цаг',slots)+area('Асуух зүйл'));
}
function risk(){
  workflow({title:'Эрсдэл мэдэгдэх',kind:'risk'},note('Энэ маягт бодит дуудлага хүлээн авахгүй.','CircleAlert')+
    select('category','Эрсдэлийн төрөл',['Зам, талбай','Барилга байгууламж','Орчны бохирдол','Бусад'])+
    select('district','Дүүрэг',districts)+control('location','Байршил')+area('Нөхцөл байдлын тайлбар'));
}
function extraPage(i){
  [parliament,publicWorkers,student,jobs,tickets,()=>petition(false),()=>petition(true),lawyer,risk,()=>assistantPage(true)][i]();
}
Object.assign(routes,{extra:extraPage,parliament:parliamentPart,worker:workerPage,student:studentDetail,exam,grant,jobs:vacancies,apply:applyJob,
  like:i=>{if(state.likes.has(i))state.likes.delete(i);else state.likes.add(i);page().repaint()},
  attendance:i=>page().period(i),newPetition:()=>parliamentPart(4),accept:travel,trip:i=>page().trip(i),seat:i=>page().seat(i),
  reserve:()=>page().reserve(),law:requestLaw});

