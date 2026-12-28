const serviceAliases={
 0:'ндш нд',1:'иргэний үнэмлэх иргэний бүртгэл',2:'хаяг оршин суугаа',3:'жолооны үнэмлэх машин',
 4:'торгууль машин',5:'эмнэлэг',6:'эмд',9:'эмч үзлэг',10:'цэрэг',11:'машин',15:'сургууль оюутан',16:'эрүүл мэндийн даатгал',17:'оюутан сурагч сургууль',
 18:'гадаад паспорт аялал',19:'үнэмлэх сунгах',20:'жолооч',21:'аялал',22:'сургууль',25:'зээл банк',26:'компани',27:'хувьцаа',30:'хаяг нүүх'
};
function matchesService(i,term){
  const [name,group]=services[i];
  const hay=[name,categories[group],serviceAliases[i]||''].join(' ').toLowerCase();
  return term.toLowerCase().trim().split(/\s+/).every(t=>hay.includes(t));
}
const channelIcons=i=>channelsFor(i).map((enabled,j)=>`<span class="${enabled?'':'inactive'}" aria-label="${channelLabels[j]}${enabled?'':' идэвхгүй'}">${ic(['Smartphone','Monitor','UserRoundCheck'][j])}</span>`).join('');
const costs={11:8500,16:12000,19:30000,20:12500,21:82500,22:5000};
const slots=['09:00','10:30','11:20','13:30','15:00','16:10'];
const isAppointment=i=>[9,28,33].includes(i);
const isApplication=i=>[10,11,19,20,21,22,24,29,30,31,32].includes(i);
const explain=[
 'Сонгосон хугацааны нийгмийн даатгалын шимтгэлийн төлөлтийг шалгаж, лавлагааны жишээ авна.',
 'Иргэний үнэмлэхээ биедээ авч яваагүй тохиолдолд нотлох баримт шаардлагатай болсон үед эсвэл түүнийг дахин баталгаажуулах шаардлагатай тохиолдолд “Төрийн үйлчилгээний портал систем”-ээс цахимаар авч хэрэглэнэ.',
 'Оршин суугаа газрын хаягийн бүртгэлийн лавлагааг монгол эсвэл англи хэлээр сонгож болно.',
 'Жолооны үнэмлэхийн бүртгэл, ангиллын лавлагааг сонгоно уу.',
 'Жишээ тээврийн хэрэгслээр торгуулийн жагсаалт шалгана. Төлбөрийг хэтэвчинд турших боломжтой.',
 'Шинжилгээний төрөл, хугацаагаар жишээ хариу хайна.',
 'Эрүүл мэндийн даатгалын шимтгэлийг сонгосон хугацаагаар шалгана.',
 'Өмчлөх эрхийн шилжилтийн мэдээллийг хугацаагаар сонгоно.',
 'Үл хөдлөх эд хөрөнгийн төрлөөр лавлагаа авна.',
 'Эмнэлэг, тасаг, өдөр, цагаа сонгоно. Захиалгаа үйлчилгээний түүхээс цуцлах боломжтой.',
 'Бүртгэлтэй дүүрэг болон үйлчилгээ авах сувгаа сонгож хүсэлт бэлтгэнэ.',
 'Бүртгэлээс хасах тээврийн хэрэгсэл, шалтгаанаа сонгоно.',
 'Хөдөлмөрийн чадвар алдалтын актын бүртгэлийг хугацаагаар шүүнэ.',
 'Цалингийн тодорхойлолт хэрэгтэй хугацаагаа сонгоно.',
 'Ажил эрхлэлтийн тодорхойлолтын зориулалтаа сонгоно.',
 'Сургалтын түвшин, лавлагааны хэлээ сонгоно.',
 'Даатгалын сар болон төлбөрийн хэлбэрээ сонгож жишээ төлбөр хийнэ.',
 'Суралцаж байгаа тухай тодорхойлолтын хэл болон зориулалтаа сонгоно.',
 'Гадаад паспортын бүртгэлийн лавлагааг сонгосон хэлээр бэлтгэнэ.'
];
function serviceDetail(i){
  if(i===9)return albumGate();
  const [title,group,paid]=services[i];
  const agency=i===1||i===18||i===19||i===21?agencyNames[1]:agencyNames[group];
  const about=explain[i]||(renewServices.includes(i)?'Дахин захиалах шалтгаан, баримт хүлээн авах хэлбэрээ сонгоно. Жишиг үнийг дараагийн алхамд шалгаарай.':
    isAppointment(i)?'Салбар, өдөр, сул цагийг сонгон цаг захиална. Захиалгыг түүхээс цуцалж болно.':
    isApplication(i)?'Хүсэлтийн мэдээллээ бөглөж, хянасны дараа хүсэлтийн түүхээс явцаа харах боломжтой.':
    'Лавлагааны зориулалт, хэлээ сонгоод түүх хэсгээс хүсэлтээ шалгаарай.');
  const n=sub('',`<div class="service-title"><h3>${title}</h3></div>
    <div class="line service-term"><span>Хугацаа<br><b class="blue">${isApplication(i)?'Хүсэлтээр':isAppointment(i)?'Товлосон цагт':'Шууд'}</b></span>
    <b>${paid?'Төлбөртэй':'Төлбөргүй'}</b></div>
    <div class="service-info detail-channels"><div class="line"><small class="flex">Үйлчилгээ авах боломжтой сувгууд</small>${channelIcons(i)}</div></div>
    ${heading('Үйлчилгээ үзүүлэгч байгууллага')}
    <section class="provider"><b class="line">${ic('Landmark')}<span class="flex">${agency}</span></b>
    ${i===1?`<div class="line">${ic('Headphones')}<span class="flex">1800-1890</span></div><div class="line">${ic('MapPin')}<span class="flex">Цагдаагийн гудамж, Улсын бүртгэлийн ерөнхий газар</span></div>`:''}</section>
    ${heading('Үйлчилгээний тухай')}<p class="provider">${about}</p>`+
    (i===4?btn('bill:3','Торгуулийн төлбөр','soft gap full'):'')+
    (paid?note('Туршилтын дүн '+money(costs[i])):''),
    btn('bookmark:'+i,bookmarkIcon(i),'bookmark icon-button',saved.has(i)?'Хадгалснаас хасах':'Хадгалах',`aria-pressed="${saved.has(i)}"`),
    '','detail-page',`<div class="bottom-action">${btn('start:'+i,'Үйлчилгээ авах','primary')}</div>`);
  playLoad(n,480);
}
const districts=['Баянзүрх','Сүхбаатар','Хан-Уул','Сонгинохайрхан','Чингэлтэй','Баянгол','Налайх','Багануур','Багахангай'];
const periods=['Сүүлийн 1 сар','Сүүлийн 3 сар','Сүүлийн 6 сар','Сүүлийн 12 сар'];
const period=()=>select('period','Хугацаа',periods);
function paymentMonths(){
  const now=new Date();
  return [0,1,2].map(n=>{
    const month=new Date(now.getFullYear(),now.getMonth()+n,1);
    return month.getFullYear()+'-'+pad2(month.getMonth()+1);
  });
}
const purpose=()=>select('purpose','Зориулалт',['Хувийн хэрэгцээ','Сургуульд өгөх','Ажилд орох','Байгууллагад өгөх']);
function serviceFields(i){
  if(isAppointment(i))return select('branch',i===28?'Салбар':'Эмнэлэг',i===28?['Дүнжингарав','Драгон','Мишээл']:['Дүүргийн эрүүл мэндийн төв','Өрхийн эрүүл мэндийн төв'])+
    (i!==28?select('unit','Тасаг',i===33?['Хүүхдийн үзлэг','Шүдний үзлэг']:['Ерөнхий үзлэг','Дотор','Нүд','Чих, хамар, хоолой']):purpose())+dateField()+select('slot','Сул цаг',slots);
  if(renewServices.includes(i))return select('reason','Захиалах шалтгаан',['Хугацаа дууссан','Гээсэн','Гэмтсэн'])+
    select('district','Хүлээн авах дүүрэг',districts)+select('method','Хүлээн авах хэлбэр',['Салбараас авах','Хүргэлт']);
  const language=select('lang','Хэл',['Монгол','Англи']);
  switch(i){
    case 0:case 6:case 7:case 12:case 13:return period()+purpose();
    case 3:return select('info','Мэдээлэл',['Жолоочийн лавлагаа','Ангиллын бүртгэл'])+language;
    case 4:case 11:return select('vehicle','Тээврийн хэрэгсэл',['Жишээ машин 01','Жишээ машин 02'])+(i===4?period():select('reason','Шалтгаан',['Ашиглалтаас гарсан','Экспортолсон']));
    case 5:return select('test','Шинжилгээ',['Цусны ерөнхий','Шээсний ерөнхий','Биохими'])+period();
    case 8:return select('property','Хөрөнгийн төрөл',['Орон сууц','Газар','Бусад'])+purpose();
    case 10:return select('district','Бүртгэлтэй дүүрэг',districts)+select('channel','Үйлчилгээ авах суваг',channelLabels.slice(1));
    case 15:return select('school','Боловсролын түвшин',['Бакалавр','Магистр','Доктор'])+language;
    case 16:return select('month','Төлөх сар',paymentMonths());
    case 23:case 29:return select('child','Хүүхэд',['Жишээ хүүхэд 01','Жишээ хүүхэд 02'])+(i===23?language:select('district','Дүүрэг',districts));
    case 24:return select('duration','Даатгалын хугацаа',['3 сар','6 сар','12 сар'])+dateField('Эхлэх өдөр');
    case 26:return select('company','Байгууллага',['Жишээ ХХК','Жишээ хоршоо'])+purpose();
    case 30:return select('district','Шинэ дүүрэг',districts)+control('subdistrict','Хороо','number','1','min="1" max="60"');
    case 31:return select('support','Чиглэл',['Гэр бүл','Асаргаа','Хөдөлмөр эрхлэлт'])+area('Тайлбар');
    case 32:return select('contract','Гэрээний төрөл',['Орон сууц','Зогсоол'])+control('reference','Жишээ гэрээний дугаар','text','DEMO-01');
    default:return language+purpose();
  }
}
function startService(i){
  const appointment=isAppointment(i),application=isApplication(i);
  const node=workflow({title:services[i][0],kind:'service',amount:costs[i]||0,again:'service:'+i,
    status:application?'Хүлээгдэж буй':appointment?'Захиалсан':'Бэлэн',cancel:appointment||application},
    facts([['Хүсэлт гаргагч',person.name],['Төрөл',categories[services[i][1]]]])+serviceFields(i),
    (d,item)=>{
      if(appointment){
        const clash=state.records.some(r=>!r.cancelled&&r.slot===d.date+' '+d.slot);
        if(clash)return 'Энэ цагт өөр захиалгатай байна. Өөр цаг сонгоно уу.';
        item.result=`${d.branch} · ${d.date} ${d.slot}. Туршилтын цаг захиаллаа.`;
        item.onSave=r=>{r.slot=d.date+' '+d.slot};
      }else if(application)item.result='Таны хүсэлтийг бэлтгэлээ. Төлөв болон дэлгэрэнгүйг үйлчилгээний түүхээс үзнэ үү.';
      else item.result=({
        0:'Сонгосон хугацааны төлөлтийн лавлагааны жишээг бэлтгэлээ.',
        1:'Иргэний үнэмлэхийн лавлагааны хүсэлтийг түүхэд хадгаллаа.',
        4:'Жишээ машинд нэг торгууль байна. Хэтэвч дэх үйлчилгээний төлбөрөөс харна уу.',
        5:'Сонгосон хугацаанд шинжилгээний хариу бүртгэгдээгүй байна.',
        6:'Жишээ мэдээлэлд төлөлтийн тасалдал байхгүй.',
        16:'Даатгалын жишээ төлбөрийг хэтэвчинд бүртгэлээ.',
        25:'Жишээ бүртгэлд идэвхтэй зээл байхгүй.'
      })[i]||'Сонгосон мэдээллээр жишээ хүсэлт бэлтгэлээ. Энэхүү хуулга албан ёсны баримт болохгүй.';
    });
  if(appointment){
    const update=()=>{
      const date=$('[name=date]',node).value, field=$('[name=slot]',node);
      for(const o of field.options)o.disabled=state.records.some(r=>!r.cancelled&&r.slot===date+' '+o.value);
      if(field.selectedIndex<0||field.selectedOptions[0].disabled)field.selectedIndex=Array.from(field.options).findIndex(o=>!o.disabled);
    };
    $('[name=date]',node).addEventListener('change',update);update();
  }
}
function guidePage(i){
  const source=guides[i],srcIcon=guideIcon(i);
  const icon=ART[srcIcon]?art(srcIcon):ic(srcIcon);
  const agency=source?.[1]||agencyNames[services[guideTopics[i][0]][1]];
  sub(topicName(i),`<section class="card agency">
   <div class="line">${icon}<div><p>Хөтөч үүсгэсэн байгууллага</p><b>${agency}</b></div></div>
   ${source?.[2]?`<p>Сүүлд шинэчилсэн огноо</p><b>${source[2]}</b>`:''}
   <div class="guide-jumps">${['Асуудал тодорхойлох асуулт','Хууль эрх зүй','Холбоотой үйлчилгээ'].map((s,j)=>btn('jump:'+j,ic('Sparkles')+s)).join('')}</div>
   </section>
   <article class="card guide-faq gap">${ic('Sparkles')}<h3>Асуудал тодорхойлох асуулт</h3>
   <p>Бид таны нөхцөл байдлыг үнэлж, хэрэгцээнд чинь нийцсэн үйлчилгээ, мэдээлэл санал болгох болно.</p>
   ${btn('quiz:'+i,'Асуулга эхлүүлэх','primary')}</article>
   <div class="gap">${detail('Хууль эрх зүй',guideTips[i]+' Холбогдох журмын хүчинтэй хувилбарыг үйлчилгээ үзүүлэгч байгууллагаас нягтлаарай.')}</div>`+
   heading('Холбоотой үйлчилгээнүүд','Бүгд','related:'+i)+serviceCard(guideTopics[i][0])+
   heading('Түгээмэл асуулт хариулт')+detail('Юунаас эхлэх вэ?',guideTips[i])+
   detail('Хүсэлтээ хаанаас шалгах вэ?','Профайл → Үйлчилгээний түүх хэсэгт хандаарай.'));
}
function guideQuiz(i){
  const ids=guideTopics[i];
  editForm('Асуулга',infoBox(topicName(i),guideTips[i],'Sparkles')+
    select('topic','Ямар үйлчилгээ хэрэгтэй вэ?',ids.map(k=>services[k][0]))+
    select('channel','Хаанаас авах вэ?',channelLabels),d=>{
      const id=ids.find(k=>services[k][0]===d.topic);
      const available=channelLabels.filter((_,j)=>channelsFor(id)[j]);
      sub('Танд тохирох үйлчилгээ',infoBox(topicName(i),available.includes(d.channel)?'Сонгосон суваг ашиглах боломжтой.':'Боломжтой сувгууд — '+available.join(', '),'CheckCircle2')+
        serviceCard(id)+btn('back','Сонголтоо өөрчлөх','soft full gap'));
    },'Үр дүн харах');
}
Object.assign(routes,{
  start:startService,quiz:guideQuiz,related:i=>sub(topicName(i),serviceList(guideTopics[i])),
  jump:i=>{const t=$(['.guide-faq','details','.heading'][i],page());if(i===1)t.open=true;t.scrollIntoView({block:'start',behavior:reduce.matches?'instant':'smooth'})}
});

