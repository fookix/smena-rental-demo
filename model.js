(function (root) {
  "use strict";
  const products = [
    {id:"sony",slot:"camera",name:"Sony α7 III",tag:"Sony E · без объектива",price:1700,file:"sony",mount:"E",description:"Для одной камеры. В демонстрационный комплект входят аккумулятор и карта памяти; объектив выбирается отдельно.",picture:"Камера Sony Alpha 7 III",stock:2},
    {id:"canon",slot:"camera",name:"Canon EOS RP",tag:"Canon RF · без объектива",price:1500,file:"canon",mount:"RF",description:"Корпус с креплением RF, без объектива. В демо включены аккумулятор и карта памяти; нужен объектив RF.",picture:"Камера Canon EOS RP",stock:1},
    {id:"zoomlens",slot:"lens",name:"Sony FE 28–70 OSS",tag:"Sony E · 28–70 мм",price:650,file:"zoomlens",mount:"E",description:"Зум для выбора общего и крупного плана. Подходит к камере Sony E в этом каталоге.",picture:"Объектив Sony FE 28–70",stock:1},
    {id:"prime",slot:"lens",name:"Sony FE 50 F1.8",tag:"Sony E · 50 мм",price:550,file:"prime",mount:"E",description:"Фиксированный объектив. Для другого плана придётся менять расстояние до человека.",picture:"Объектив Sony FE 50",stock:2},
    {id:"canlens",slot:"lens",name:"Canon RF 24–105 F4 L",tag:"Canon RF · 24–105 мм",price:850,file:"canlens",mount:"RF",description:"Объектив RF. В этом демо используется без адаптеров только с Canon EOS RP.",picture:"Объектив Canon RF 24–105, установленный на камере; корпус не входит",stock:1},
    {id:"light",slot:"light",name:"Свет с софтбоксами",tag:"Постоянный свет · комплект",price:850,file:"set",description:"В условный набор входят два источника постоянного света, софтбоксы, стойки и питание. На фотографии показан пример пары софтбоксов, точные модели и комплектация уточняются.",picture:"Два студийных светильника с софтбоксами",stock:2},
    {id:"light2",slot:"light",name:"RGB-трубки Yongnuo",tag:"Цветной постоянный свет",price:450,file:"light",description:"Цветные световые трубки, не равноценная замена ключевому свету. Для лица нужно проверить достаточное освещение на площадке; уточнить стойки и питание.",picture:"Цветные светодиодные трубки Yongnuo",stock:1},
    {id:"rode",slot:"sound",name:"RØDE Wireless GO II",tag:"Петличная радиосистема",price:900,file:"rode",description:"Два передатчика, приёмник и кабель TRS 3,5 мм. В демо предусмотрено питание; сделайте пробную запись.",picture:"Радиосистема Rode Wireless GO II",stock:2},
    {id:"zoom",slot:"sound",name:"Zoom H1",tag:"Самостоятельная запись",price:450,file:"zoom",description:"Звук пишет отдельно на рекордер. В демо предусмотрены элемент AA и microSD. Длительность записи зависит от настроек и питания; при монтаже потребуется синхронизация.",picture:"Аудиорекордер Zoom H1",stock:1},
    {id:"tripod",slot:"support",name:"Штатив Manfrotto",tag:"Для статичного кадра",price:500,file:"tripod",description:"Пример штатива Manfrotto для статичного кадра. Модель головки, крепление и допустимую нагрузку уточнить у проката.",picture:"Штатив Manfrotto в разложенном виде",stock:2},
    {id:"phones",slot:"monitor",name:"Sony MDR-7506",tag:"Закрытые наушники",price:350,file:"phones",description:"Для контроля записи на рекордере либо совместимом выходе. Точное подключение уточняется.",picture:"Наушники Sony MDR-7506",stock:1}
  ];
  const slots = [
    {id:"camera",name:"Камера",required:true},{id:"lens",name:"Объектив",required:true},
    {id:"light",name:"Свет",required:true},{id:"sound",name:"Звук",required:true},
    {id:"support",name:"Штатив",required:true},{id:"monitor",name:"Контроль звука",required:false}
  ];
  const index = Object.fromEntries(products.map(p=>[p.id,p]));
  const starter = {camera:"sony",lens:"zoomlens",light:"light",sound:"rode",support:"tripod"};
  const dayString = d => [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");
  const shift = (d,n) => {const r=new Date(d.getTime());r.setDate(r.getDate()+n);return r};
  const defaultPeriod = now => ({sd:dayString(shift(now,1)),st:"10:00",ed:dayString(shift(now,1)),et:"18:00"});
  function instant(date,time) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date||"")||!/^\d{2}:\d{2}$/.test(time||""))return NaN;
    const d = new Date(date+"T"+time);
    if(!Number.isFinite(+d)||dayString(d)!==date||String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0")!==time)return NaN;
    return +d;
  }
  function validate(period,now=new Date()) {
    period=period||{};
    const start=instant(period.sd,period.st),end=instant(period.ed,period.et);
    if(!Number.isFinite(start)||!Number.isFinite(end))return {valid:false,message:"Укажите обе даты и время."};
    if(end<=start)return {valid:false,message:"Возврат должен быть позже получения."};
    if(start<+now)return {valid:false,message:"Выберите будущее время получения."};
    if(end-start>7*864e5)return {valid:false,message:"В демонстрации доступны периоды до 7 суток."};
    if(period.sd>dayString(shift(now,29))||period.ed>dayString(shift(now,30)))return {valid:false,message:"Демо-календарь открыт на 30 дней вперёд."};
    return {valid:true,start,end,days:Math.ceil((end-start)/864e5)};
  }
  function fixtures(now=new Date()) {
    // Deterministic fake reservations relative to local date of visit; [begin,end).
    const at=(n,t)=>instant(dayString(shift(now,n)),t);
    return [
      {id:"zoomlens",start:at(1,"09:00"),end:at(1,"22:00")},
      {id:"sony",start:at(1,"08:00"),end:at(3,"10:00")},
      {id:"canon",start:at(3,"09:00"),end:at(4,"15:00")},
      {id:"prime",start:at(2,"10:00"),end:at(3,"12:00")},
      {id:"light",start:at(2,"12:00"),end:at(4,"11:00")},
      {id:"light2",start:at(4,"10:00"),end:at(4,"20:00")},
      {id:"rode",start:at(3,"08:00"),end:at(3,"18:00")},
      {id:"zoom",start:at(5,"10:00"),end:at(6,"10:00")},
      {id:"tripod",start:at(1,"09:00"),end:at(2,"10:00")},
      {id:"phones",start:at(2,"10:00"),end:at(3,"10:00")}
    ];
  }
  function availability(p,validated,bookings) {
    if(!validated.valid)return {ok:false,unknown:true,free:null};
    const hit=bookings.filter(b=>b.id===p.id&&b.start<validated.end&&validated.start<b.end);
    // Peak simultaneous overlapping reservations, not their naive total count.
    const times=hit.flatMap(b=>[[Math.max(b.start,validated.start),1],[Math.min(b.end,validated.end),-1]]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]);let n=0,peak=0;
    for(const t of times){n+=t[1];peak=Math.max(peak,n)}
    const free=Math.max(0,p.stock-peak);return {ok:free>=1,free,conflicts:hit};
  }
  function compatible(p,kit) {
    if(p.slot==="lens"&&index[kit.camera]&&index[kit.camera].mount!==p.mount)return false;
    if(p.slot==="camera"&&index[kit.lens]&&index[kit.lens].mount!==p.mount)return false;
    return true;
  }
  function cleanKit(raw) {return Object.fromEntries(slots.filter(s=>index[raw?.[s.id]]?.slot===s.id).map(s=>[s.id,raw[s.id]]))}
  function analyze(kit,period,now=new Date(),bookings=fixtures(now)){
    kit=cleanKit(kit);
    const v=validate(period,now),selected=Object.values(kit).map(id=>index[id]),missing=slots.filter(s=>s.required&&!kit[s.id]),states=Object.fromEntries(selected.map(p=>[p.id,{availability:availability(p,v,bookings),compatible:compatible(p,kit)}]));
    const total=v.valid?selected.reduce((sum,p)=>sum+p.price,0)*v.days:null;
    const needsKeyLight=kit.light==="light2";
    return {v,selected,states,missing,total,needsKeyLight,ready:v.valid&&missing.length===0&&!needsKeyLight&&selected.every(p=>states[p.id].availability.ok&&states[p.id].compatible)};
  }
  function alternatives(slot,kit,validated,bookings) {
    return products.filter(p=>p.slot===slot&&p.id!==kit[slot])
      .map(p=>({p,available:availability(p,validated,bookings),compatible:compatible(p,kit)}))
      .sort((a,b)=>Number(b.available.ok&&b.compatible)-Number(a.available.ok&&a.compatible)||Number(b.compatible)-Number(a.compatible)||a.p.price-b.p.price);
  }
  // Resolve one complete, internally coherent interview preset for the requested period.
  // Do not inherit any user draft choices; the confirmation step below owns that decision.
  function resolvePreset(period,now=new Date(),bookings=fixtures(now)) {
    const v=validate(period,now),kit={...starter};
    const available=id=>v.valid&&availability(index[id],v,bookings).ok;
    if(v.valid){
      const pairs=[["sony","zoomlens"],["sony","prime"],["canon","canlens"]];
      const pair=pairs.find(([c,l])=>available(c)&&available(l));
      if(pair){kit.camera=pair[0];kit.lens=pair[1];}
      // A recorder is a valid standalone sound option; RGB accent lights are not a key light.
      if(!available(kit.sound)&&available("zoom"))kit.sound="zoom";
    }
    const replacements=slots.flatMap(s=>starter[s.id]&&starter[s.id]!==kit[s.id]?[
      {slot:s,from:index[starter[s.id]],to:index[kit[s.id]]}]:[]);
    return {kit,analysis:analyze(kit,period,now,bookings),replacements};
  }
  function sameKit(left,right) {
    left=cleanKit(left);right=cleanKit(right);
    return slots.every(s=>left[s.id]===right[s.id]);
  }
  function planPreset(current,period,now=new Date(),bookings=fixtures(now)){
    const had=cleanKit(current),preset=resolvePreset(period,now,bookings);
    const changes=slots.flatMap(s=>had[s.id]===preset.kit[s.id]?[]:[{
      slot:s,from:index[had[s.id]]||null,to:index[preset.kit[s.id]]||null
    }]);
    return {...preset,changes,needsConsent:Object.keys(had).length>0&&changes.length>0};
  }
  const api={products,slots,index,starter,resolvePreset,sameKit,planPreset,dayString,shift,defaultPeriod,instant,validate,fixtures,availability,compatible,cleanKit,analyze,alternatives};
  if(typeof module==="object"&&module.exports)module.exports=api;else root.Smena=api;
})(globalThis);
