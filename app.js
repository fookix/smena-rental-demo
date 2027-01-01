"use strict";
(() => {
 const M=window.Smena,$=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
 const dateFields=["sd","st","ed","et"],storageKey="smena-portfolio-draft-v1";
 const esc=s=>String(s??"").replace(/[&<>"']/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[m]);
 const money=n=>n===null?"—":new Intl.NumberFormat("ru-RU",{maximumFractionDigits:0}).format(n)+" ₽";
 const motion=()=>!matchMedia("(prefers-reduced-motion: reduce)").matches;
 const fmtD=d=>new Intl.DateTimeFormat("ru-RU",{day:"numeric",month:"short"}).format(d);
 const fmtTime=d=>new Intl.DateTimeFormat("ru-RU",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"}).format(d);
 const durationText=n=>n+" сут.";
 const perDayText=n=>n===1?"одни сутки":n+" суток";
 let now=new Date(),bookings=M.fixtures(now);
 const refreshClock=()=>{const t=new Date();if(M.dayString(t)!==M.dayString(now)){bookings=M.fixtures(t);for(const k of ["sd","ed"]){$("#"+k).min=M.dayString(t);$("#"+k).max=M.dayString(M.shift(t,k==="sd"?29:30))}}now=t;return t;};
 const dock=$("#mobileCart");
 function reserveDockSpace(){
   if(!document.documentElement||typeof dock.getBoundingClientRect!=="function"||!Number.isFinite(window.innerHeight))return;
   const r=dock.getBoundingClientRect();
   const inset=r.height>0?Math.ceil(window.innerHeight-r.top+16):94;
   document.documentElement.style.setProperty("--dock-inset",Math.max(94,inset)+"px");
 }
 if(typeof ResizeObserver!=="undefined"){const ro=new ResizeObserver(reserveDockSpace);ro.observe(dock)}
 if(typeof window.addEventListener==="function")window.addEventListener("resize",reserveDockSpace);
 let storageOK=true,kit={},period=M.defaultPeriod(now),category="all",term="",only=false,openDetails=new Set(),expanded=new Set(),clearPending=false,mode="welcome",starterNote="",catalogOpen=false,pendingPreset=null,presetReturnFocus=null,lastRenderedValid=null;
 try{const old=JSON.parse(localStorage.getItem(storageKey)||"null");if(old){
   kit=M.cleanKit(old.kit);
   if(old.period&&dateFields.every(k=>typeof old.period[k]==="string"))period={...old.period};
   if(old.mode==="manual"||Object.keys(kit).length)mode=old.mode==="manual"?"manual":"guide";
 }}catch{storageOK=false}
 const initialPlan=M.resolvePreset(period,now,bookings);
 if(mode==="guide"&&!M.sameKit(kit,initialPlan.kit))mode="manual";
 const setPeriod=p=>{period={...p};for(const k of dateFields)$("#"+k).value=period[k];};
 function save(){
   try{localStorage.setItem(storageKey,JSON.stringify({kit:M.cleanKit(kit),period,mode}));storageOK=true;}catch{storageOK=false}
   $("#storage").textContent=storageOK?"Список сохраняется в этом браузере. Ничего не отправляется.":"Локальное хранилище недоступно. Скачайте список, прежде чем закрыть страницу.";
 }
 for(const k of ["sd","ed"]){$("#"+k).min=M.dayString(now);$("#"+k).max=M.dayString(M.shift(now,k==="sd"?29:30))}
 setPeriod(period);
 const view=()=>M.analyze(kit,period,refreshClock(),bookings);
 const kitImages=new Map(),catalogImages=new Map();
 if(typeof Image==="function"){for(const p of M.products){const src="assets/"+p.file+".webp",img=new Image(64,60);img.alt="";img.src=src;kitImages.set(src,img)}}
 function markup(box,html,pool){if(typeof box.querySelectorAll!=="function"){box.innerHTML=html;return}
  for(const img of box.querySelectorAll("img"))pool.set(img.getAttribute("src"),img);
  box.innerHTML=html;for(const img of box.querySelectorAll("img")){const src=img.getAttribute("src"),old=pool.get(src);
   if(old&&old!==img&&old.complete&&old.naturalWidth){old.alt=img.alt;old.width=img.width;old.height=img.height;img.replaceWith(old)}
  }
 }

 const slotOf=p=>M.slots.find(x=>x.id===p.slot).name;
 const slotObject=Object.freeze({camera:"камеру",lens:"объектив",light:"свет",sound:"звук",support:"штатив",monitor:"наушники"});
 const formatEndpoint=(date,time)=>{const n=M.instant(date,time);return Number.isFinite(n)?new Intl.DateTimeFormat("ru-RU",{day:"numeric",month:"long",year:"numeric"}).format(new Date(n))+" · "+time:"Уточните дату и время"};
 function announce(msg){$("#live").textContent=msg}
 function show(id){const el=$(id);el.scrollIntoView({behavior:motion()?"smooth":"instant",block:"start"});}
 function pulse(el){if(el&&typeof el.animate==="function"&&motion())el.animate([{transform:"translateY(2px)",opacity:.86},{transform:"translateY(0)",opacity:1}],{duration:235,easing:"cubic-bezier(.2,.8,.2,1)"});}
 function renderHero(){
   const example=M.defaultPeriod(now),preview=M.resolvePreset(example,now,bookings),a=preview.analysis;
   $("#heroPeriod").textContent="Пример на "+fmtD(new Date(example.sd+"T12:00"))+", 10:00–18:00";
   $("#heroTotal").textContent=money(a.total);
   $("#heroSamples").innerHTML=M.slots.filter(x=>x.required).map(sl=>{
     const p=M.index[preview.kit[sl.id]],caption=p.id==="canlens"?" · корпус не входит":p.id==="light"?" · пример":p.id==="tripod"?" · пример":"";
     return '<figure><div class="hero-sample-image"><img src="assets/'+p.file+'.webp" width="120" height="96" alt="'+esc(p.picture)+'"></div><figcaption><small>'+sl.name+'</small><strong>'+esc(p.name)+'</strong>'+caption+'</figcaption></figure>';
   }).join("");
 }
 function setMode(next,move=true){
   const old=mode;mode=next;
   if(next==="welcome")catalogOpen=false;
   document.body.setAttribute("data-mode",next);
   $("#workbench").hidden=next==="welcome";$("#catalog").hidden=next==="welcome"||!catalogOpen;$("#navKit").hidden=next==="welcome";
   $("#editKit").hidden=next==="welcome";$("#editKit").textContent=catalogOpen?"К каталогу ↓":"Изменить состав";
   $("#manualMode").textContent=catalogOpen?"К каталогу ↓":"Открыть каталог";
   $("#simpleMode").hidden=next==="guide"&&!catalogOpen;
   $("#workLabel").textContent=next==="manual"?"Ручной список":"Подборка 01";
   $("#workTitle").textContent=next==="manual"?"Свой комплект":"Интервью";
   $("#workLead").textContent=next==="manual"?"Ваш выбор оборудования. Проверьте совместимость и даты.":"Один список оборудования на нужные даты.";
   if(next==="manual"&&old!=="manual")drawFilters();
   if(move&&next!=="welcome"){show("#workbench");$("#workTitle").setAttribute("tabindex","-1");$("#workTitle").focus({preventScroll:true})}
 }
 function showCatalog(focus=true){catalogOpen=true;setMode(mode==="welcome"?"manual":mode,false);render();if(focus){show("#catalog");$("#catalogTitle").setAttribute("tabindex","-1");$("#catalogTitle").focus({preventScroll:true});}}
 function hideCatalog(){catalogOpen=false;setMode(mode,false);show("#kit");$("#editKit").focus({preventScroll:true})}
 function markManual(){if(mode==="guide")setMode("manual",false);}

 function focusRow(slot){const el=$("#row-"+slot+" .row-name")||$("#kitTitle");el.setAttribute("tabindex","-1");el.focus({preventScroll:true})}
 function focusButton(scope,action,key){return $(scope+" [data-action='"+action+"'][data-key='"+key+"']")?.focus({preventScroll:true})}
 function status(p,v,forKit=false){
   const a=M.availability(p,v,bookings),compatible=M.compatible(p,kit);
   if(!v.valid)return {label:"Уточните период",class:"warn",a,compatible};
   if(!a.ok)return {label:"Занято в этот период",class:"busy",a,compatible};
   if(!compatible)return {label:"Не совпадает крепление",class:"busy",a,compatible};
   if(p.id==="light2")return {label:"Доступно · дополнительный свет",class:"warn",a,compatible};
   if(p.slot==="lens"&&!kit.camera)return {label:"Доступно · "+p.mount,class:"ok",a,compatible};
   return {label:a.free+" "+(a.free===1?"свободная единица":"свободные единицы"),class:"ok",a,compatible};
 }
 function mismatchText(p){
  const other=p.slot==="camera"?M.index[kit.lens]:M.index[kit.camera];return other?"Крепление "+p.mount+" не совпадает с "+other.name+" ("+other.mount+").":"Крепление не совпадает.";
 }
 function altDate(a) {
   if(!a.v.valid||!a.selected.length||a.missing.length||a.needsKeyLight||a.selected.some(p=>!M.compatible(p,kit)))return null;
   const start=new Date(a.v.start),end=new Date(a.v.end);
   for(let i=1;i<30;i++){
     const sd=M.dayString(M.shift(start,i)),ed=M.dayString(M.shift(end,i)),p={sd,st:period.st,ed,et:period.et};
     const v=M.validate(p,new Date());if(!v.valid)continue;
     if(a.selected.every(x=>M.availability(x,v,bookings).ok))return p;
   } return null;
 }
 function drawPeriod(a) {
   const v=a.v,err=$("#periodError");err.hidden=v.valid;err.textContent=v.message||"";
   $("#duration").textContent=v.valid?durationText(v.days):"Уточните время";
   const short=d=>{const n=M.instant(d,"12:00");return Number.isFinite(n)?fmtD(new Date(n)):"?"};
   $("#periodShort").textContent=v.valid?(period.sd===period.ed?(short(period.sd)+" · "+period.st+"–"+period.et):(short(period.sd)+" "+period.st+" — "+short(period.ed)+" "+period.et)):"Проверьте даты получения и возврата";
   if(!v.valid&&mode!=="welcome")$("#periodEdit").open=true;
   $("#datesDone").disabled=!v.valid;
   $("#sdText").textContent=formatEndpoint(period.sd,period.st);$("#edText").textContent=formatEndpoint(period.ed,period.et);
   for(const k of dateFields)$("#"+k).setAttribute("aria-invalid",String(!v.valid));
 }
 function actionBtn(action,key,label,klass="",more=""){return '<button class="'+klass+'" type="button" data-action="'+action+'" data-key="'+esc(key)+'" '+more+'>'+label+'</button>'}
 function previewRows(a) {
   return M.slots.map(s=>{
    const p=M.index[kit[s.id]];
    if(!p){
      if(!s.required&&mode==="guide")return "";
      let rec=s.id==="lens"&&kit.camera?"Крепление "+M.index[kit.camera].mount+".":"";
      return '<article id="row-'+s.id+'" class="kit-row empty-row"><div class="empty-icon" aria-hidden="true">'+({camera:"К",lens:"О",light:"С",sound:"З",support:"Ш",monitor:"Н"})[s.id]+'</div><div class="row-content"><p class="row-name">'+s.name+'</p><p class="row-muted">'+(s.required?(rec||"Не выбрано"):"По желанию")+'</p></div>'+actionBtn("browse",s.id,"Выбрать","row-link",'aria-label="Выбрать '+slotObject[s.id]+'"')+'</article>';
    }
    const st=status(p,a.v,true),av=st.a,comp=st.compatible,alts=M.alternatives(s.id,kit,a.v,bookings),useful=alts.find(x=>x.available.ok&&x.compatible&&x.p.id!=="light2");
    const caution=p.id==="light2",bad=(!av.ok&&!av.unknown)||!comp||caution;
    let reason="";
    if(caution)reason="RGB-трубки — дополнительный свет. Для лица нужен основной свет.";
    if(p.id==="zoom")reason="Звук пишется отдельно — синхронизация при монтаже.";
    if(!comp)reason=mismatchText(p);
    if(!av.ok&&!av.unknown){const earliest=av.conflicts?.length?Math.max(...av.conflicts.map(c=>c.end)):null;reason+=(reason?" ":"")+"Занято по тестовым данным"+(earliest?" до "+fmtTime(new Date(earliest)):"")+"."}
    const showOptions=expanded.has(s.id);
    let quick="";
    if(bad&&useful){const delta=useful.p.price-p.price;const why=p.id==="light2"?"Основной свет":useful.p.mount?"Крепление "+useful.p.mount:"Подходит по типу";quick='<div class="quick-swap"><p>'+esc(why)+' · '+(delta===0?"та же цена":(delta>0?"+":"−")+money(Math.abs(delta))+"/сутки")+'</p>'+actionBtn("replace",useful.p.id,'Заменить на '+esc(useful.p.name),"button swap-button")+'</div>'}
    let opts="";
    if(showOptions){opts='<div class="alternatives">'+(alts.length?alts.map(x=>'<div class="alternative"><span><strong>'+esc(x.p.name)+'</strong><small>'+money(x.p.price)+'/сутки · '+(x.available.unknown?"Уточните период":x.available.ok?(x.compatible?(x.p.id==="light2"?"Дополнительный свет":"Доступно"):"Другое крепление"):"Занято")+'</small></span>'+actionBtn("replace",x.p.id,"Выбрать","text-button",'aria-label="Заменить на '+esc(x.p.name)+'"')+'</div>').join(""):"<p>Других моделей этого типа в демо нет.</p>")+'</div>'}
    const label=(bad||mode==="manual")?'<span class="availability '+st.class+'">'+st.label+'</span>':'';
    const actions=mode==="manual"?actionBtn("remove",s.id,"Убрать","text-button",'aria-label="Убрать '+esc(p.name)+'"'):'';
    const tools=mode==="manual"?'<div class="row-tools">'+actionBtn("options",s.id,showOptions?"Скрыть варианты":"Другие модели","text-button",'aria-expanded="'+showOptions+'"')+'</div>'+opts:'';
    const note=p.id==="canlens"?"Корпус на фото не входит":p.id==="tripod"?"Фото-пример штатива":p.id==="light"?"2 софтбокса · фото-пример":"";
    const rowPrice=a.v.valid?money(p.price*a.v.days):money(p.price);
    const subPrice=a.v.valid&&a.v.days>1?money(p.price)+" / сут.":a.v.valid?"за период":"за сутки";
    return '<article data-kit-row="'+s.id+'" id="row-'+s.id+'" class="kit-row selected-row'+(bad?" row-problem":"")+'"><div class="row-main"><img src="assets/'+p.file+'.webp" alt="" width="64" height="60"><div class="row-content"><p class="row-slot">'+s.name+'</p><p class="row-name">'+esc(p.name)+'</p>'+(note?'<p class="row-muted">'+esc(note)+'</p>':"")+label+'</div><div class="row-end"><strong>'+rowPrice+'</strong><small>'+subPrice+'</small>'+actions+'</div></div>'+(reason?'<p class="reason">'+esc(reason)+'</p>':"")+quick+tools+'</article>';
   }).join("");
 }
 function drawKit(a) {
  const n=a.selected.length,req=M.slots.filter(s=>s.required).length,filled=req-a.missing.length;
  $("#navCount").textContent=$("#mobileCount").textContent=n;$("#mobileCart").hidden=!n||mode==="welcome";$("#mobileCart").setAttribute("href","#kitTotal");$("#mobileTotal").textContent=$("#total").textContent=money(a.total);
  $("#progress").style.width=(filled/req*100)+"%";$("#progressLabel").textContent=!n?"Добавьте оборудование":filled===req?(n+" поз. в списке"):(filled+" из "+req+" основных позиций выбрано");
  $("#simpleMode").hidden=mode==="guide"&&!catalogOpen&&M.sameKit(kit,M.resolvePreset(period,now,bookings).kit);
  const busy=a.selected.filter(p=>a.v.valid&&!a.states[p.id].availability.ok),mismatch=a.selected.filter(p=>!a.states[p.id].compatible);
  let info="",state="";
  if(!n)info="Добавьте готовый набор или соберите комплект из каталога.";
  else if(!a.v.valid)info="Сначала исправьте период.";
  else if(busy.length||mismatch.length||a.needsKeyLight){
    const parts=[];if(busy.length)parts.push("Занято: "+busy.map(p=>p.name).join(", "));if(mismatch.length)parts.push("Крепления камеры и объектива не совпадают");if(a.needsKeyLight)parts.push("Ключевой свет не подтверждён");info=parts.join(". ");state="bad";
  }else if(a.missing.length)info="Осталось выбрать: "+a.missing.map(s=>slotObject[s.id]).join(", ")+".";
  else {info="Доступно по тестовому календарю, крепления совпадают. Остальные подключения уточните.";state="good";}
  let dateButton="";
  const swaps=busy.some(p=>M.alternatives(p.slot,kit,a.v,bookings).some(x=>x.available.ok&&x.compatible&&x.p.id!=="light2"));
  if(busy.length&&!mismatch.length&&!a.needsKeyLight&&(!swaps||mode==="manual")){const d=altDate(a);if(d)dateButton=actionBtn("nextdate","","Тот же комплект: "+fmtD(new Date(d.sd+"T12:00"))+" "+d.st+" — "+fmtD(new Date(d.ed+"T12:00"))+" "+d.et,"button secondary date-alternative");}
  const box=$("#kitRows");markup(box,'<div class="kit-alert '+state+'"><p>'+esc(info)+'</p>'+dateButton+'</div>'+previewRows(a),kitImages);
  $("#starterNote").hidden=!starterNote;$("#starterNote").textContent=starterNote;
  $("#clearKit").hidden=!n||mode!=="manual";$("#clearBox").hidden=!clearPending;
  $("#kitSummary").textContent=a.v.valid?(n?durationText(a.v.days)+" · "+n+" поз. · условная сумма":"За выбранный период; добавьте оборудование"):"Сумма появится после исправления дат";
  // Any nonempty valid draft can be exported, including clearly flagged conflicts/missing roles.
  $("#download").disabled=$("#copyKit").disabled=!(n&&a.v.valid);
  $("#download").textContent=a.ready?"Скачать комплект":"Скачать черновик";
  const warning=n&&a.v.valid&&!a.ready?(busy.length||mismatch.length||a.needsKeyLight?"Есть конфликт: это черновик, не готовый комплект.":"Не все основные позиции выбраны."):"";
  $("#kitTotalStatus").hidden=!warning;$("#kitTotalStatus").textContent=warning;
  const mobileIssue=n&&!a.v.valid?"Проверьте даты":busy.length||mismatch.length||a.needsKeyLight?"Есть конфликт":n&&a.missing.length?"Неполный набор":"";
  $("#mobileAlert").hidden=!mobileIssue;$("#mobileAlert").textContent=mobileIssue;$("#mobileCart").classList.toggle("needs-attention",!!mobileIssue);$("#mobileCart").setAttribute("aria-label","Мой комплект: "+n+" поз.; "+money(a.total)+(mobileIssue?"; "+mobileIssue:""));reserveDockSpace();
  save();
 }
 function drawFilters(){
  $("#filters").innerHTML=[{id:"all",name:"Всё"},...M.slots].map(s=>actionBtn("filter",s.id,s.name,"filter",'aria-pressed="'+(category===s.id)+'"')).join("");
 }
 function drawCatalog(a) {
  const normalized=term.trim().toLocaleLowerCase("ru");
  const items=M.products.filter(p=>(category==="all"||p.slot===category)&&(!normalized||[p.name,p.tag,p.description,slotOf(p)].join(" ").toLocaleLowerCase("ru").includes(normalized))&&(!only||M.availability(p,a.v,bookings).ok));
  $("#count").textContent="Показано "+items.length+" из "+M.products.length;
  const cardMarkup=items.length?items.map(p=>{
    const st=status(p,a.v),active=kit[p.slot]===p.id,rep=!!kit[p.slot]&&!active;
    const sub=active?"Убрать":rep?"Заменить "+slotObject[p.slot]:"Добавить";
    let caption=p.id==="canlens"?"На камере · корпус не входит":p.id==="tripod"?"Пример штатива · модель головки уточнить":p.id==="light"?"Пример двух софтбоксов":"";
    return '<article data-card="'+p.id+'" class="product '+(active?"product-active":"")+'"><div class="product-photo"><img src="assets/'+p.file+'.webp" alt="'+esc(p.picture)+'" width="480" height="300" loading="lazy">'+(caption?'<small class="photo-caption">'+esc(caption)+'</small>':"")+'</div><div class="product-body"><p class="product-tag">'+esc(p.tag)+'</p><h3>'+esc(p.name)+'</h3><p class="availability '+st.class+'">'+st.label+'</p><div class="product-bottom"><div class="price"><strong>'+money(p.price)+'</strong><span> за 24 ч</span></div>'+actionBtn("add",p.id,sub,active?"button added":"button card-add",'aria-label="'+(active?"Убрать ":rep?"Заменить на ":"Добавить ")+esc(p.name)+'" aria-pressed="'+active+'"')+'</div><details data-details="'+p.id+'" '+(openDetails.has(p.id)?"open":"")+'><summary>Что входит</summary><p>'+esc(p.description)+'</p></details></div></article>';
  }).join(""):'<div class="no-results"><h3>Ничего не найдено</h3><p>Попробуйте другую модель, категорию или период.</p><button type="button" class="button secondary" id="resetFilters">Сбросить фильтры</button></div>';
  markup($("#productGrid"),cardMarkup,catalogImages);
  $$("details[data-details]").forEach(d=>d.addEventListener("toggle",()=>d.open?openDetails.add(d.dataset.details):openDetails.delete(d.dataset.details)));
 }
 function render({catalog=true,period:truePeriod=true}={}){
   const a=view();if(truePeriod)drawPeriod(a);drawKit(a);if(catalog&&catalogOpen)drawCatalog(a);lastRenderedValid=a.v.valid;return a;
 }
 function changed(msg,note=""){
   starterNote=note;clearPending=false;$("#saveStatus").textContent="";$("#copyFallback").hidden=true;render();if(msg)announce(msg);
 }
 function pick(p){markManual();kit={...kit,[p.slot]:p.id};changed(p.name+" добавлено в комплект.");pulse($("#row-"+p.slot));pulse($("#productGrid [data-card=\""+p.id+"\"]"));pulse($("#total"));}
 function browse(s){category=s;term="";only=false;$("#search").value="";$("#onlyAvailable").checked=false;drawFilters();showCatalog(false);show("#catalog");focusButton("#filters","filter",s);}
 function presetMessage(plan){
   if(!plan.analysis.v.valid)return "Комплект не проверен: уточните период.";
   if(!plan.analysis.ready)return "Подборка не полностью доступна по тестовым данным. Проверьте отмеченные позиции.";
   return "Подборка «Интервью» выбрана для этих дат.";
 }
 function applyPlanned(plan){
   kit={...plan.kit};catalogOpen=false;expanded.clear();pendingPreset=null;
   const note=plan.replacements.map(({from,to})=>from.name+" → "+to.name+(to.id==="prime"?" (фикс 50 мм, без зума)":to.id==="zoom"?" (запись отдельно)":"")+".").join(" ");
   setMode("guide",false);changed(presetMessage(plan),note?(note+" Замены подобраны по тестовому календарю."):"");setMode("guide",true);
 }
 function paintPresetDialog(plan){
   $("#presetChanges").innerHTML=plan.changes.map(({slot,from,to})=>'<li><strong>'+esc(slot.name)+'</strong><span>'+esc(from?from.name:"Не выбрано")+' → '+esc(to?to.name:"Будет убрано")+'</span></li>').join("");
   $("#presetState").textContent=(!plan.analysis.v.valid?"Даты пока не проверены.":plan.analysis.ready?"После восстановления набор будет совместим и доступен по тестовому календарю.":"После восстановления часть позиций может остаться недоступной по тестовым данным.")+(plan.analysis.v.valid?" Ориентир: "+money(plan.analysis.total)+".":"");
 }
 function requestPreset(e){
   const plan=M.planPreset(kit,period,refreshClock(),bookings);
   if(!plan.needsConsent){applyPlanned(plan);return}
   pendingPreset=plan;presetReturnFocus=e?.currentTarget||document.activeElement;paintPresetDialog(plan);
   $("#presetDialog").showModal();$("#presetKeep").focus();
 }
 function keepPreset(){
   $("#presetDialog").close();pendingPreset=null;
   setMode("manual",false);changed("Ваш состав и даты сохранены.");
   if(presetReturnFocus?.isConnected&&!presetReturnFocus.hidden)presetReturnFocus.focus({preventScroll:true});
   else {show("#workbench");$("#workTitle").setAttribute("tabindex","-1");$("#workTitle").focus({preventScroll:true})}
 }
 $("#presetKeep").onclick=keepPreset;
 $("#presetDialog").addEventListener("cancel",e=>{e.preventDefault();keepPreset()});
 $("#presetRestore").onclick=()=>{
   const fresh=M.planPreset(kit,period,refreshClock(),bookings);
   if(!pendingPreset||!M.sameKit(fresh.kit,pendingPreset.kit)){pendingPreset=fresh;paintPresetDialog(fresh);return}
   $("#presetDialog").close();applyPlanned(fresh);
 };
 $("#starter").addEventListener("click",requestPreset);$("#simpleMode").onclick=requestPreset;
 $("#manualMode").onclick=()=>showCatalog();$("#manualStart").onclick=()=>showCatalog();$("#editKit").onclick=()=>showCatalog();$("#hideCatalog").onclick=hideCatalog;

 $("#datesDone").onclick=()=>{$("#periodEdit").open=false;$("#periodEdit summary").focus({preventScroll:true})};
 $("#tomorrow").onclick=()=>{setPeriod(M.defaultPeriod(new Date()));changed("Период: завтра, с 10 до 18.")};
 for(const k of dateFields){const el=$("#"+k);const update=()=>{if(period[k]===el.value)return;period[k]=el.value;changed("Период обновлён.");};el.addEventListener("input",update);el.addEventListener("change",update);}
 $("#filters").addEventListener("click",e=>{const b=e.target.closest("[data-action=filter]");if(!b)return;category=b.dataset.key;drawFilters();drawCatalog(view());focusButton("#filters","filter",category)});
 $("#search").addEventListener("input",()=>{term=$("#search").value;drawCatalog(view())});
 $("#onlyAvailable").addEventListener("change",()=>{only=$("#onlyAvailable").checked;drawCatalog(view())});
 $("#productGrid").addEventListener("click",e=>{
  const b=e.target.closest("[data-action=add]");if(e.target.id==="resetFilters"){category="all";term="";only=false;$("#search").value="";$("#onlyAvailable").checked=false;drawFilters();drawCatalog(view());$("#search").focus();return}
  if(!b)return;const p=M.index[b.dataset.key];if(!p)return;
  if(kit[p.slot]===p.id){markManual();delete kit[p.slot];changed("Позиция убрана: "+p.name+".");pulse($("#total"))}else pick(p);
  // Selected state is visible in the card without moving catalogue scroll.
  focusButton("#productGrid","add",p.id);
 });
 $("#kitRows").addEventListener("click",e=>{
   const b=e.target.closest("[data-action]");if(!b)return;const key=b.dataset.key,action=b.dataset.action;
   if(action==="remove"){markManual();delete kit[key];expanded.delete(key);changed("Позиция убрана.");focusRow(key);pulse($("#total"))}
   if(action==="browse"){browse(key)}
   if(action==="replace"){let p=M.index[key];if(!p)return;expanded.delete(p.slot);pick(p);focusRow(p.slot)}
   if(action==="options"){expanded.has(key)?expanded.delete(key):expanded.add(key);drawKit(view());focusButton("#kitRows","options",key)}
   if(action==="nextdate"){const d=altDate(view());if(d){setPeriod(d);changed("Период изменён на "+fmtD(new Date(d.sd+"T12:00"))+". Техника сохранена.");$("#kitTitle").focus({preventScroll:true})}}
 });
 $("#clearKit").onclick=()=>{clearPending=!clearPending;$("#clearBox").hidden=!clearPending;if(clearPending)$("#clearConfirm").focus()};
 $("#clearCancel").onclick=()=>{clearPending=false;$("#clearBox").hidden=true;$("#clearKit").focus()};
 $("#clearConfirm").onclick=()=>{kit={};expanded.clear();changed("Комплект очищен.");$("#kitTitle").setAttribute("tabindex","-1");$("#kitTitle").focus({preventScroll:true})};
 function textDraft(){
   const a=view();if(!a.v.valid||!a.selected.length){render();return "";}
   const lines=["СМЕНА — ЧЕРНОВИК КОМПЛЕКТА (демонстрация)","",
    "Получение: "+period.sd+" "+period.st,"Возврат: "+period.ed+" "+period.et+" (местное время)",
    "Тарифный период: "+perDayText(a.v.days),"",...a.selected.map(p=>{
      const st=status(p,a.v),warnings=[];
      if(!st.a.ok)warnings.push("ЗАНЯТО по тестовым записям");
      if(!st.compatible)warnings.push("НЕ СОВПАДАЕТ КРЕПЛЕНИЕ");
      if(p.id==="light2")warnings.push("КЛЮЧЕВОЙ СВЕТ НЕ ПОДТВЕРЖДЁН");
      return slotOf(p)+": "+p.name+" — "+money(p.price*a.v.days)+(warnings.length?" ["+warnings.join("; ")+"]":" ["+st.label+" по тестовым данным]")+". "+p.description;
    }),"",a.missing.length?"Не выбрано: "+a.missing.map(s=>s.name).join(", "):"Все пять основных типов выбраны.",
    "Итоговый ориентир: "+money(a.total)+" (условные тарифы за начатые 24 часа; не коммерческое предложение).",
    a.ready?"Комплект согласуется по ограниченным правилам демо; подтверждение поставщика необходимо.":"Черновик пока не готов: есть незаполненные позиции, конфликт периода/креплений или не подтверждён ключевой свет.",
    "Никакое обращение, бронь или оплата не отправлены. Наличие и все подключения подтвердить у выбранного проката."];
   return lines.join("\n");
 }
 $("#download").onclick=()=>{const t=textDraft();if(!t)return;const u=URL.createObjectURL(new Blob(["\uFEFF"+t],{type:"text/plain;charset=utf-8"})),l=document.createElement("a");l.href=u;l.download=view().ready?"smena-komplekt.txt":"smena-chernovik.txt";document.body.append(l);l.click();l.remove();setTimeout(()=>URL.revokeObjectURL(u),3000);$("#saveStatus").textContent="Файл подготовлен. Вы можете сами отправить его выбранному прокату."};
 $("#copyKit").onclick=async()=>{const t=textDraft();if(!t)return;const el=$("#copyFallback");el.hidden=false;el.value=t;el.focus();el.select();try{await navigator.clipboard.writeText(t);$("#saveStatus").textContent="Текст подготовлен. Если не скопировался, скопируйте выделенный список."}catch{$("#saveStatus").textContent="Скопируйте выделенный текст вручную."}};
 $$('a[href^="#"]').forEach(el=>el.addEventListener("click",e=>{const target=el.getAttribute("href");if(!$(target))return;e.preventDefault();show(target);history.replaceState(null,"",target);const h=$(target+" h2")||$(target+" h1")||$(target);if(h){h.setAttribute("tabindex","-1");h.focus({preventScroll:true})}}));
 renderHero();setMode(mode,false);drawFilters();render();
 function checkCalendar(){const beforeDay=M.dayString(now);const a=view();if(M.dayString(now)!==beforeDay){renderHero();render();}else if(a.v.valid!==lastRenderedValid){changed("Проверьте выбранные даты.");}}
 document.addEventListener("visibilitychange",()=>{if(!document.hidden)checkCalendar()});
 window.setInterval(checkCalendar,30000);
})();
