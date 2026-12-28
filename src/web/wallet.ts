const cardModels=['Цэнхэр карт • 1001','Ногоон карт • 1002','Нил ягаан карт • 1003'];
const billGroups=['Хэрэглээний төлбөр','Үйлчилгээний төлбөр','Төлбөрийн нэхэмжлэл'];
const bills=[['Цахилгаан',26500,0],['Ус, дулаан',19200,0],['Интернэт',29900,0],
 ['Автотээврийн торгууль',20000,1],['Даатгалын шимтгэл',12000,1],['Сургалтын төлбөр',75000,2],['СӨХ-ийн төлбөр',15000,2]];
function cardSample(i){
  return btn('manageCard:'+i,`<span class="line">${ic('CreditCard')}<small>ДЕМО</small></span>
   <b>${cardModels[i]}</b><span class="line"><small>${i===state.cards[0]?'Үндсэн карт':'Жишээ карт'}</small>${ic('ChevronRight')}</span>`,'samplecard full bank'+i);
}
const addCardButton=()=>state.cards.length<cardModels.length?btn('addCard',ic('CreditCard')+' Карт нэмэх','card add-card full d-flex'):'';
function wallet(){
  live('Хэтэвч',()=>heading('Холбосон карт','Бүх карт','cards')+
   (state.cards.length?cardSample(state.cards[0]):
    `<div class="wallet-bg"><section class="card text-center"><b>Та хараахан карт холбоогүй байна</b>
     <p>“Карт нэмэх” дээр дарж картаа холбоно уу.</p></section></div>`)+addCardButton()+
   `<div class="card wallet-menu">${billGroups.map((v,i)=>btn('bills:'+i,art(['p2','p3','p4'][i])+v)).join('')}</div>`+
   heading('Төлбөрийн түүх','Бүгд','payments')+paymentRows(2)+
   `<div class="center">${btn('payments','Төлбөрийн түүх бүгдийг үзэх','flat')}</div>`,gear(1));
}
function cards(){
  live('Бүх карт',()=>state.cards.map(cardSample).join('')+addCardButton()+(!state.cards.length?empty('Та хараахан карт холбоогүй байна'):''));
}
function addCard(){
  const opts=cardModels.filter((v,i)=>!state.cards.includes(i));
  if(!opts.length)return;
  editForm('Карт нэмэх',infoBox('Жишээ карт сонгох','Картын дугаар, банкны нууц мэдээлэл оруулах шаардлагагүй.','CreditCard')+
    select('card','Карт',opts)+select('main','Үндсэн карт болгох',['Тийм','Үгүй'])+demoNote(),d=>{
      const i=cardModels.indexOf(d.card);
      if(i<0||state.cards.includes(i))return;
      if(d.main==='Тийм')state.cards.unshift(i);else state.cards.push(i);
      back();toast('Жишээ картыг холболоо.');
    },'Холбох');
}
function manageCard(i){
  sub('Картын тохиргоо',facts([['Карт',cardModels[i]],['Төлөв',i===state.cards[0]?'Үндсэн':'Холбосон']])+
    (i!==state.cards[0]?btn('primaryCard:'+i,'Үндсэн карт болгох','primary gap'):'')+
    btn('removeCard:'+i,'Карт салгах','flat full danger gap-sm'));
}
function changeCard(i,keep){
  state.cards=state.cards.filter(c=>c!==i);
  if(keep)state.cards.unshift(i);
  back();
}
function paymentChoices(){
  return select('payFrom','Төлөх хэлбэр',[...state.cards.map(i=>cardModels[i]),'Туршилтын хэтэвч']);
}
function recordPayment(record,method){
  state.payments.unshift({record,method});
  record.details.push(['Төлөх хэлбэр',method]);
}
function paymentRows(limit){
  return state.payments.slice(0,limit).map(({record:r,method})=>
    links([row(esc(r.title),'Wallet','record:'+r.id,esc(method)+' · '+(state.showAmounts?money(r.amount):'••••₮'))])).join('');
}
function payments(){
  live('Төлбөрийн түүх',()=>paymentRows()||empty('Төлбөрийн түүх байхгүй байна.'));
}
function billList(group){
  const items=bills.flatMap(([name,amount,k],i)=>k===group?[i]:[]);
  live(billGroups[group],()=>note('Туршилтын нэхэмжлэлүүд')+links(items.map(i=>row(bills[i][0],'FileText','bill:'+i,
    state.paid.has(i)?'Төлсөн · Хуулга харах':money(bills[i][1])))));
}
function bill(i){
  const [title,amount,group]=bills[i];
  if(state.paid.has(i)){recordDetail(state.records.find(r=>r.bill===i).id);return}
  review({title,amount,kind:'bill',status:'Туршсан',result:'Жишээ төлбөрийг хэтэвчний түүхэд хадгаллаа.',
    details:[['Төрөл',billGroups[group]],['Нэхэмжлэл','TEST-'+(101+i)]]},null,r=>{state.paid.add(i);r.bill=i});
}
Object.assign(routes,{cards,addCard,manageCard,primaryCard:i=>changeCard(i,true),removeCard:i=>changeCard(i,false),
  bills:billList,bill,payments});

