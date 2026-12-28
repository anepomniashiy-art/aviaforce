// Preserve deep links on HTTP visits while Pages serves both protocols.
if (location.protocol === 'http:' && ['aviaforce.ru','www.aviaforce.ru'].includes(location.hostname)) {
  location.replace('https://aviaforce.ru' + location.pathname + location.search + location.hash);
}

(function(){
'use strict';
document.documentElement.classList.add('js');
const menu=document.getElementById('menu'),explorer=document.getElementById('explorer');
const find=document.getElementById('find'),matches=document.getElementById('matches');
const offline=!!window.AviaText;
const getBook=()=>window.AviaBook(window.AviaIndex,document.documentElement.lang,offline,window.AviaNames||[]);
let library=getBook();
const normalize=s=>s.toLowerCase().replaceAll('ё','е').trim();
function search(){
 const terms=normalize(find.value).split(/\s+/).filter(Boolean);
 const found=terms.length?library.pages.map(p=>{
   
   const name=normalize(p.title);
   const searchText=normalize([p.title,p.desc,p.tip,p.keywords,...(p.list||[])].join(' '));
   if(!terms.every(q=>searchText.includes(q)))return null;
   const score=terms.reduce((s,w)=>s+(name.startsWith(w)?4:name.includes(w)?2:0),0);
   return {p,score};
 }).filter(Boolean).sort((a,b)=>b.score-a.score):[];
 matches.replaceChildren();
 for(const {p} of found){
   const line=document.createElement('a');line.href=library.href(p.id);
   const prefix=document.createElement('small');prefix.textContent=p.up?.title||'AVIAFORCE';
   const name=document.createElement('span');name.textContent=p.title;
   line.append(prefix,name);matches.append(line);
 }
 matches.hidden=!found.length;
 document.getElementById('empty').hidden=!terms.length||!!found.length;
 document.getElementById('menu-map').hidden=!!found.length;
}
function toggleMenu(open){
 menu.setAttribute('aria-expanded',String(open));
 document.documentElement.classList.toggle('menu-shown',open);
 if(open){find.value='';search();explorer.showModal();explorer.scrollTop=0;find.focus({preventScroll:true})}
 else if(explorer.open)explorer.close();
}
menu.addEventListener('click',()=>toggleMenu(true));
document.getElementById('dismiss').addEventListener('click',()=>toggleMenu(false));
explorer.addEventListener('close',()=>{document.documentElement.classList.remove('menu-shown');menu.setAttribute('aria-expanded','false')});
explorer.addEventListener('click',event=>{if(event.target.closest('a')||event.target===explorer)toggleMenu(false)});
find.addEventListener('input',search);
find.addEventListener('keydown',e=>{if(e.key==='Enter'&&matches.firstElementChild){e.preventDefault();matches.firstElementChild.click()}});
function setupCatalogue(){
 const root=document.querySelector('.inventory');
 if(!root||root.dataset.attached)return;
 root.dataset.attached='1';
 const query=root.querySelector('#catalog-input'), results=root.querySelector('#catalog-hits');
 const table=root.querySelector('.parts-groups'), list=root.querySelector('.search-hits');
 const data=root.querySelector('#part-index');
 const labels=data?JSON.parse(data.content.textContent):Array.from(root.querySelectorAll('.item-list li')).map(row=>[row.textContent,row,'']);
 const normalizeName=s=>normalize(s).replace(/[^a-zа-я0-9]+/g,' ').trim();
 const items=labels.map(([label,where,section])=>({label,where,section,value:normalizeName(label+' '+section), code:normalizeName(label).replace(/ /g,'')}));
 root.querySelector('.catalog-form').hidden=false;
 function display(){
   const words=normalizeName(query.value).split(/\s+/).filter(Boolean);
   const fragment=document.createDocumentFragment();
   let n=0;
   for(const e of items){
     const fit=words.every(word=>e.value.includes(word)) || (!!words.length && /[0-9]/.test(query.value) && e.code.includes(words.join('')));
     if(fit)++n;
     if(!data){e.where.hidden=!fit;continue}
     if(!fit||!words.length)continue;
     const li=document.createElement('li'),a=document.createElement('a'),caption=document.createElement('span'),topic=document.createElement('small');
     a.href=e.where;caption.lang='en';caption.textContent=e.label;topic.textContent=e.section;
     a.append(caption,topic);li.append(a);fragment.append(li);
   }
   if(data){list.replaceChildren(fragment);list.hidden=!words.length;table.hidden=!!words.length}
   results.textContent=String(n).replace(/\B(?=(\d{3})+(?!\d))/g,document.documentElement.lang==='ru'?' ':',');
   root.querySelector('#no-matches').hidden=n!==0;
   root.dispatchEvent(new Event('af-catalog-results'));
 }
 query.addEventListener('input',display);
 root.querySelector('#clear-index').addEventListener('click',()=>{query.value='';display();query.focus()});
 if(data&&!offline){query.value=(new URLSearchParams(location.search).get('q')||query.value).slice(0,80);}
 if(query.value)display();
}

setupCatalogue();
function renderOffline(stay=false){
 if(!offline)return;
 const lang=document.documentElement.lang,hash=location.hash.slice(1);
 const [id,part]=hash.startsWith('page-')?hash.slice(5).split('!'):['',''];
 const node=Object.prototype.hasOwnProperty.call(library.nodes,id)?library.nodes[id]:null;
 const article=document.getElementById('entry'),home=document.getElementById('home');
 document.body.dataset.page=node?id:'';
 document.body.className=node?'reading':'front';
 article.hidden=!node;home.hidden=!!node;
 article.innerHTML=node?library.article(id):'';
 setupCatalogue();
 document.title=node?node.title+' — AVIAFORCE':window.AviaText[lang].title;
 if(part&&/^gear-[1-4]$/.test(part)&&node?.gear){
   document.getElementById(part)?.scrollIntoView({block:'start',behavior:'instant'});return;
 }
 const pointed=node&&part&&part.startsWith('part-')?document.getElementById(part):null;
 if(pointed){pointed.classList.add('pointed');pointed.scrollIntoView({block:'center',behavior:'instant'});return}
 if(stay)return;
 if(node||!hash||hash==='top')window.scrollTo({top:0,behavior:'instant'});
 else document.getElementById(hash)?.scrollIntoView();
}
if(offline){
 window.addEventListener('hashchange',()=>renderOffline());
 renderOffline();
}

const copy = document.querySelector('#copy');
const feedback = document.querySelector('#feedback');
const address = document.querySelector('.email');
let timer;
copy.hidden=false;
copy.addEventListener('click',async()=>{
  let ok=false;
  try {
    await navigator.clipboard.writeText(address.textContent);
    ok=true;
  }catch{
    const selected=window.getSelection();
    const range=document.createRange();
    range.selectNodeContents(address);
    selected.removeAllRanges();
    selected.addRange(range);
    try{ok=document.execCommand('copy')}catch{}
    if(ok) selected.removeAllRanges();
  }
  clearTimeout(timer);
  feedback.textContent=ok?copy.dataset.copied:copy.dataset.select;
  copy.classList.toggle('done',ok);
  timer=setTimeout(()=>{copy.classList.remove('done');feedback.textContent=''},2600);
});

const one=selector=>document.querySelector(selector);
const many=selector=>Array.from(document.querySelectorAll(selector));
const listen=(mq,fn)=>mq.addEventListener?mq.addEventListener('change',fn):mq.addListener(fn);

if(one('#home')){
const items=many('.catalog details'), photos=many('.scene');
let photoIndex=0;
function slide(n){
  photoIndex=(n+items.length)%items.length;
  items.forEach((el,i)=>{if(el.open!==(i===photoIndex))el.open=(i===photoIndex)});
  photos.forEach((el,i)=>el.classList.toggle('visible',i===photoIndex));
  one('#counter').textContent=String(photoIndex+1).padStart(2,'0')+' / '+String(items.length).padStart(2,'0');
}
items.forEach((el,i)=>el.addEventListener('toggle',()=>{if(el.open && i!==photoIndex)slide(i)}));
one('#prev').addEventListener('click',()=>slide(photoIndex-1));
one('#next').addEventListener('click',()=>slide(photoIndex+1));
one('.photo-tools').hidden=false;
const modes=many('.switch button'),panels=many('.choice');
function setMode(index){
  modes.forEach((el,i)=>el.setAttribute('aria-pressed',String(i===index)));
  panels.forEach((el,i)=>{el.hidden=i!==index});
}
modes.forEach((el,i)=>el.addEventListener('click',()=>setMode(i)));
setMode(0);one('.switch').hidden=false;
}
if('IntersectionObserver' in window){
  const appear=new IntersectionObserver(entries=>entries.forEach(e=>{
    if(!e.isIntersecting)return;
    e.target.classList.add('seen');appear.unobserve(e.target);
    if(e.target.classList.contains('warehouse')&&!document.body.classList.contains('motion-off')&&!window.matchMedia('(prefers-reduced-motion:reduce)').matches){
      const start=performance.now(),output=one('#area');
      function count(now){
        const u=document.body.classList.contains('motion-off')?1:Math.max(0,Math.min((now-start)/1350,1));
        const n=Math.round(1200*(1-Math.pow(1-u,4)));
        output.textContent=n>=1000?'1 '+String(n-1000).padStart(3,'0'):String(n);
        if(u<1)requestAnimationFrame(count);
      }
      requestAnimationFrame(count);
    }
  }),{threshold:.09});
  many('main section:not(.hero)').forEach(el=>appear.observe(el));
}

const motion=one('#motion');
const reduced=window.matchMedia('(prefers-reduced-motion:reduce)');
let paused=reduced.matches;
function motionLabel(){
  const label=paused?motion.dataset.play:motion.dataset.pause;
  motion.classList.toggle('paused',paused);
  motion.setAttribute('aria-label',label);
  motion.title=label;
}
function language(lang){
  const words=window.AviaText[lang], read=k=>k.split('.').reduce((obj,n)=>obj[n],words);
  document.documentElement.lang=lang;
  document.title=words.title;
  one('meta[name="description"]').content=words.description;
  one('meta[property="og:title"]').content=words.title;
  one('meta[property="og:description"]').content=words.description;
  many('[data-t]').forEach(el=>el.innerHTML=read(el.dataset.t));
  many('[data-label]').forEach(el=>el.setAttribute('aria-label',read(el.dataset.label)));
  many('.language a').forEach(el=>{
    if(el.lang===lang)el.setAttribute('aria-current','page');else el.removeAttribute('aria-current');
  });
  menu.dataset.open=words.menu;menu.dataset.close=words.close;
  motion.dataset.play=words.play;motion.dataset.pause=words.pause;
  copy.dataset.copied=words.copied;copy.dataset.select=words.select;
  copy.title=words.copy;copy.setAttribute('aria-label',words.copy);
  if(address.tagName==='A')address.href='mailto:'+address.textContent+'?subject='+encodeURIComponent(words.mailSubject);
  feedback.textContent='';toggleMenu(false);motionLabel();
  menu.setAttribute('aria-label',words.menu);
  find.placeholder=words.query;
  library=getBook();
  one('#footmap').innerHTML=library.directory();one('#menu-map').innerHTML=library.directory();
  renderOffline(true);
}
many('.language a').forEach(el=>el.addEventListener('click',event=>{
  if(el.lang===document.documentElement.lang){event.preventDefault();return}
  if(window.AviaText){event.preventDefault();language(el.lang)}
  else if(location.hash)el.hash=location.hash;
}));


})();

// Keep native image links available when a modal viewer is not supported.
(function(){
 'use strict';
 if(!window.HTMLDialogElement || !HTMLDialogElement.prototype.showModal)return;
 let viewer,items,index,opener,origin;
 function createViewer(){
   const dialog=document.createElement('dialog');
   dialog.className='gear-viewer';
   dialog.setAttribute('aria-labelledby','viewer-name');
   const arrow='<svg width="26" height="26" viewBox="0 0 28 28" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M3 14h22m-9-9 9 9-9 9"/></svg>';
   dialog.innerHTML=`<button type="button" class="gear-close" autofocus><svg width="26" height="26" viewBox="0 0 28 28" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5"><path d="m5 5 18 18M5 23 23 5"/></svg></button>
   <div class="gear-stage"><img alt=""></div>
   <div class="gear-toolbar"><div aria-live="polite" aria-atomic="true"><small></small><b id="viewer-name"></b></div>
    <button type="button" class="gear-prev">${arrow}</button><button type="button" class="gear-next">${arrow}</button></div>`;
   document.body.append(dialog);
   dialog.querySelector('.gear-next').onclick=()=>show(index+1);
   dialog.querySelector('.gear-prev').onclick=()=>show(index-1);
   dialog.querySelector('.gear-close').onclick=()=>dialog.close();
   dialog.addEventListener('click',e=>{
      if(e.target!==dialog)return;
      const r=dialog.getBoundingClientRect();
      if(e.clientX<r.left||e.clientY<r.top||e.clientX>r.right||e.clientY>r.bottom)dialog.close();
   });
   dialog.addEventListener('keydown',e=>{
     if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();show(index+(e.key==='ArrowRight'?1:-1))}
   });
   dialog.addEventListener('close',()=>{
     document.documentElement.classList.remove('gear-lock');
     if(opener?.isConnected)opener.focus({preventScroll:true});
     dialog.querySelector('img').removeAttribute('src');
     items=opener=origin=null;
   });
   const stage=dialog.querySelector('.gear-stage');
   stage.addEventListener('touchstart',e=>{origin=e.touches.length===1?e.touches[0]:null},{passive:true});
   stage.addEventListener('touchend',e=>{
     if(!origin||!e.changedTouches.length)return;
     const t=e.changedTouches[0],dx=t.clientX-origin.clientX,dy=t.clientY-origin.clientY;
     origin=null;
     if(Math.abs(dx)>46&&Math.abs(dx)>Math.abs(dy)*1.5)show(index+(dx<0?1:-1));
   },{passive:true});
   window.addEventListener('hashchange',()=>{if(dialog.open)dialog.close()});
   return dialog;
 }
 function show(n){
   index=(n+items.length)%items.length;
   const el=items[index].querySelector('img'),large=viewer.querySelector('img');
   large.src=el.src;large.alt=el.alt;
   viewer.querySelector('#viewer-name').textContent=el.alt;
   viewer.querySelector('small').textContent=String(index+1).padStart(2,'0')+' / '+items.length;
 }
 document.addEventListener('click',e=>{
   const link=e.target.closest('a.gear-photo');
   if(!link||e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
   e.preventDefault();opener=link;
   items=Array.from(link.closest('.equipment-gallery').querySelectorAll('.gear-photo'));
   if(!viewer)viewer=createViewer();
   const labels=document.documentElement.lang==='ru'?['Закрыть','Предыдущее фото','Следующее фото']:['Close','Previous photo','Next photo'];
   viewer.querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-label',labels[i]));
   show(items.indexOf(link));
   viewer.showModal();
   document.documentElement.classList.add('gear-lock');
 });
})();

// Supply requests, purchase offers and general messages use the same public Web3Forms delivery alias.
(() => {
  'use strict';
  const foot = document.querySelector('#contact .feedback');
  if (!foot || !HTMLDialogElement.prototype.showModal || window.AviaText) return;
  const ru=document.documentElement.lang === 'ru', tr=(a,b)=>ru?a:b;
  const quote=tr('Запросить цену','Request a quote'), write=tr('Написать письмо','Send a message');
  const contact='info@aviaforce.ru';
  const sell=tr('Предложить к продаже','Send us an offer');
  const salesLabel=tr('Продать нам','Sell to us');
  const forms=new Map();
  const quickMenu=document.querySelector('#explorer .quicknav');
  if(quickMenu) {
    const link=document.createElement('a');
    link.href=(ru?'./index.html':'./en.html')+'#purchase';
    link.textContent=salesLabel;
    quickMenu.querySelector('[data-t="nav.4"]')?.before(link);
  }
  const bar=document.createElement('div');
  bar.className='af-bar';
  bar.innerHTML='<button data-request="quote" class="cta" type="button" aria-haspopup="dialog">'+quote+' <span aria-hidden="true">↗</span></button><button type="button" class="af-write" aria-haspopup="dialog" data-request="letter">'+write+' <span aria-hidden="true">↗</span></button>';
  const sellButton=bar.lastElementChild.cloneNode(true);
  sellButton.dataset.request='sell';
  sellButton.firstChild.textContent=salesLabel+' ';
  bar.firstElementChild.after(sellButton);
  foot.after(bar);
  foot.classList.add('af-feedback');
  const chapter=document.querySelector('body.reading .chapter .wrap');
  if(chapter && !chapter.querySelector('[data-request]')) {
    const title=document.body.dataset.page;
    const buttons=document.createElement('div');
    buttons.className='af-chapter-actions';
    if(title!=='partnership')buttons.append(bar.firstElementChild.cloneNode(true));
    if(['company','partnership','warehouse'].includes(title)){
      const action=sellButton.cloneNode(true);
      action.firstChild.textContent=sell+' ';
      if(title==='partnership')action.className='cta';
      buttons.append(action);
    }
    chapter.append(buttons);
  }
  function create(mode) {
    const letter=mode==='letter', selling=mode==='sell';
    const title=letter?write:selling?sell:quote;
    const aircraftHint=tr('Модель, год выпуска, MSN, местонахождение, статус, цена и срок передачи. Укажите то, что уже известно.','Model, year, MSN, location, status, asking price and handover date. Share whatever information you have.');
    const partsHint=tr('Название или P/N, количество, состояние и цена. Можно вставить список из таблицы.','Part name or P/N, quantity, condition and asking price. You can paste a list from a spreadsheet.');
    const dialog=document.createElement('dialog');
    dialog.className='af-modal';
    dialog.dataset.mode=mode;
    dialog.setAttribute('aria-labelledby','af-heading-'+mode);
    dialog.innerHTML=`
      <div class="af-card">
        <button type="button" class="af-dismiss" aria-label="${tr('Закрыть','Close')}"><svg width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M4 4l16 16M20 4 4 20"/></svg></button>
        <div class="caption">AVIAFORCE</div>
        <h2 tabindex="-1" autofocus id="af-heading-${mode}">${title}</h2>
        <form method="post" action="https://api.web3forms.com/submit">
          <div class="af-pair">
            <label>${tr('Ваше имя','Your name')}<input name="name" autocomplete="name" maxlength="90" placeholder="${tr('Имя или компания','Name or company')}"></label>
            <label>${tr('Почта для ответа','Reply email')} *<input name="email" type="email" autocomplete="email" inputmode="email" required maxlength="180" pattern=".+@.+[.].+" placeholder="name@company.com"></label>
          </div>
          ${letter?'':selling?`<label>${tr('Что вы продаёте?','What are you selling?')}<select name="item"><option value="aircraft">${tr('Самолёт','Aircraft')}</option><option value="parts">${tr('Запчасти','Spare parts')}</option></select></label>`:`<label>${tr('Срок поставки','Priority')}<select name="priority"><option value="planned">${tr('Плановая поставка','Scheduled delivery')}</option><option value="urgent">${tr('Срочная поставка','Urgent delivery')}</option></select></label>`}
          <label>${letter?tr('Сообщение','Message'):selling?tr('Ваше предложение','Offer details'):tr('Запчасти и оборудование','Parts and equipment')} *
            <textarea name="message" rows="4" required maxlength="6500" placeholder="${selling?aircraftHint:letter?tr('Чем мы можем помочь?','How can we help?'):tr('Укажите P/N или название детали, количество и нужную дату. Можно вставить список из таблицы.','Enter part numbers or names, quantities and required dates. You can paste a list from a spreadsheet.')}"></textarea>
          </label>
          <input type="checkbox" name="botcheck" hidden tabindex="-1" autocomplete="off" aria-hidden="true">
          <label class="af-consent"><input type="checkbox" required><span>${tr('Согласен на обработку данных для ответа на мой запрос и передачу через Web3Forms.','I agree to my details being sent via Web3Forms and used to respond to my enquiry.')}</span></label>
          <p class="af-alert" role="alert" hidden>${tr('Не удалось подтвердить отправку. Повторите попытку или напишите на','Delivery was not confirmed. Try again or email')} <a href="mailto:${contact}">${contact}</a>.</p>
          <div class="af-send"><button type="submit">${selling?tr('Отправить предложение','Send offer'):letter?tr('Отправить письмо','Send message'):tr('Отправить заявку','Send request')}</button><span>${selling?tr('Спецификацию можно прислать на','Email specifications to'):tr('Файлы можно отправить на','Send attachments to')} <a href="mailto:${contact}">${contact}</a></span></div>
        </form>
        <div class="af-result" role="status" hidden><p>${tr('Ответим на указанную вами почту.','We will reply to the email address you provided.')}</p><button type="button">${tr('Готово','Done')}</button></div>
      </div>`;
    document.body.append(dialog);
    const form=dialog.querySelector('form'), result=dialog.querySelector('.af-result'), alert=dialog.querySelector('.af-alert');
    const heading=dialog.querySelector('h2'), submit=form.querySelector('button'), sendLabel=submit.textContent;
    const field=n=>form.elements.namedItem(n);
    const offerHint=()=>{
      if(selling)field('message').placeholder=field('item').value==='aircraft'?aircraftHint:partsHint;
    };
    if(selling)field('item').addEventListener('change',offerHint);
    const sync=()=>document.dispatchEvent(new Event('request-dialog'));
    const close=()=>dialog.close();
    dialog.querySelector('.af-dismiss').onclick=close;
    dialog.querySelector('.af-result button').onclick=close;
    dialog.addEventListener('click',e=>{if(e.target===dialog)close()});
    const reset=()=>{
      heading.textContent=title;
      form.hidden=false;
      result.hidden=true;
    };
    dialog.addEventListener('close',()=>{sync();if(!result.hidden)reset()});
    field('message').addEventListener('input',()=>field('message').setCustomValidity(''));
    form.addEventListener('submit',async e=>{
      e.preventDefault();
      if(submit.disabled || field('botcheck').checked)return;
      const message=field('message').value.trim();
      if(!message) {
        field('message').setCustomValidity(tr('Введите текст запроса.','Enter a message.'));
        field('message').reportValidity();
        return;
      }
      const subject=selling
        ? (field('item').value==='aircraft'?'Предложение о продаже самолёта':'Предложение о продаже запчастей')
        : letter?'Письмо':field('priority').value==='urgent'?'СРОЧНАЯ ЗАЯВКА':'Запрос цены';
      const data={
        access_key:'93b903ab-5de3-4de4-a452-4520d92ac7a3', subject:'AVIAFORCE — '+subject+' ('+(ru?'RU':'EN')+')',
        from_name:'AVIAFORCE', email:field('email').value.trim(),
        name:field('name').value.trim()||'—',message,
        'Страница':location.origin+location.pathname, 'Тип запроса':subject,
        botcheck:false
      };
      const abort=new AbortController(), timer=setTimeout(()=>abort.abort(),24000);
      alert.hidden=true;
      submit.disabled=true;
      submit.textContent=tr('Отправляем…','Sending…');
      form.setAttribute('aria-busy','true');
      Array.from(form.elements).forEach(f=>f.disabled=true);
      try {
        const response=await fetch(form.action,{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify(data),signal:abort.signal,credentials:'omit'});
        const responseData=await response.json();
        if(!response.ok||responseData.success!==true)throw new Error('Rejected');
        form.reset();
        offerHint();
        form.hidden=true;
        result.hidden=false;
        heading.textContent=selling?tr('Предложение отправлено','Offer sent'):letter?tr('Письмо отправлено','Message sent'):tr('Заявка отправлена','Request sent');
        if(dialog.open)heading.focus();
      } catch {
        alert.hidden=false;
        if(dialog.open)alert.scrollIntoView({block:'nearest'});
      } finally {
        clearTimeout(timer);
        form.removeAttribute('aria-busy');
        Array.from(form.elements).forEach(f=>f.disabled=false);
        submit.textContent=sendLabel;
      }
    });
    return (type,cartText)=>{
      if(cartText && mode==='quote' && !submit.disabled) {
        const fieldMessage=field('message');
        fieldMessage.value=cartText;
        fieldMessage.setCustomValidity('');
      }
      if(mode==='quote' && !submit.disabled)field('priority').value=type==='urgent'?'urgent':'planned';
      dialog.showModal();
      dialog.scrollTop=0;
      sync();
    };
  }
  document.addEventListener('click',e=>{
    const button=e.target.closest('[data-request]');
    if(!button || e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey)return;
    const type=button.dataset.request, mode=type==='letter'||type==='sell'?type:'quote';
    if(!forms.has(mode))forms.set(mode,create(mode));
    forms.get(mode)(type,button.dataset.cartText);
    e.preventDefault();
  });
})();


// Direct catalogue access and a persistent, editable request list.
(() => {
  'use strict';
  if(window.AviaText)return;
  const ru=document.documentElement.lang==='ru', tr=(a,b)=>ru?a:b;
  const catalog=ru?'./catalog.html':'./en-catalog.html';
  const arrow='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M3 12h17m-7-7 7 7-7 7"/></svg>';
  const make=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e;};
  const catalogLink=make('a','af-catalog-nav',tr('Каталог','Catalogue'));
  catalogLink.href=catalog;
  document.querySelector('.header .tools')?.prepend(catalogLink);
  if(document.body.dataset.page==='catalog')catalogLink.setAttribute('aria-current','page');
  // Keep all existing catalogue categories, but make the actual catalogue entrance unmistakable.
  for(const aside of document.querySelectorAll('.browse-index')){
    const a=aside.querySelector('a[href$="catalog.html"]');
    if(!a)continue;
    const header=a.parentElement;
    const h=header.querySelector('h2');
    if(h){h.className='af-catalog-heading';h.textContent=tr('Каталог авиазапчастей','Aircraft parts catalogue');}
    a.classList.add('af-catalog-cta');
    a.replaceChildren(document.createTextNode(tr('Перейти в каталог','Open catalogue')));
    a.insertAdjacentHTML('beforeend',arrow);
    const form=make('form','af-catalog-search');
    form.action=catalog;form.method='get';form.setAttribute('role','search');
    const input=make('input');input.type='search';input.name='q';input.maxLength=80;
    input.placeholder=tr('Название или Part Number (P/N)','Part name or Part Number (P/N)');input.setAttribute('aria-label',input.placeholder);
    const button=make('button','',tr('Найти','Search'));button.type='submit';
    form.append(input,button);
    const right=aside.querySelector('.wrap > div:nth-child(2)')||header;
    right.prepend(form);
    const hint=make('p','af-search-hint',tr('Поиск по наименованиям и обозначениям из каталога.','Search names and identifiers in the catalogue.'));
    form.after(hint);
  }
  // The stored catalogue index contains descriptions, not a separate verified P/N column.
  const storageKey='aviaforce-request-v1';
  let cart=[];
  try{const value=JSON.parse(localStorage.getItem(storageKey)||'[]');if(Array.isArray(value))cart=value.filter(x=>x&&typeof x.key==='string'&&typeof x.name==='string').slice(0,80).map(x=>({key:x.key,name:x.name.slice(0,240),pn:String(x.pn||'').slice(0,100),qty:Math.max(1,Math.min(999999,parseInt(x.qty)||1))}));}catch{}
  const save=()=>{try{localStorage.setItem(storageKey,JSON.stringify(cart));}catch{}};
  const inv=document.querySelector('.inventory');
  if(inv?.querySelector('.item-list')){
    const returnNav=make('div','af-catalog-return');
    const back=make('a','',tr('Вернуться в каталог','Back to catalogue'));
    back.href=catalog;
    try{const previous=new URL(document.referrer);const target=new URL(catalog,location.href);if(previous.origin===target.origin&&previous.pathname===target.pathname&&previous.searchParams.has('q'))back.href=target.pathname+'?'+new URLSearchParams({q:previous.searchParams.get('q')});}catch{}
    back.insertAdjacentHTML('afterbegin','<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M21 12H4m7-7-7 7 7 7"/></svg>');
    returnNav.append(back);const indexHead=inv.querySelector('.index-head');if(indexHead)returnNav.append(indexHead);inv.prepend(returnNav);
  }
  if(inv){
    const q=inv.querySelector('#catalog-input');
    if(q){q.placeholder=tr('Название или Part Number (P/N)','Part name or Part Number (P/N)');q.setAttribute('aria-label',q.placeholder);}
    const label=inv.querySelector('label[for="catalog-input"]');if(label)label.textContent=q.placeholder;
  }
  const dock=make('button','af-cart-dock');dock.type='button';dock.setAttribute('aria-haspopup','dialog');dock.hidden=true;document.body.append(dock);
  if(!window.HTMLDialogElement||!HTMLDialogElement.prototype.showModal)return;
  const dialog=make('dialog','af-modal af-cart');dialog.setAttribute('aria-labelledby','af-cart-title');
  const card=make('div','af-card');const close=make('button','af-dismiss','×');close.type='button';close.setAttribute('aria-label',tr('Закрыть','Close'));close.onclick=()=>dialog.close();
  const title=make('h2','','');title.id='af-cart-title';
  const rows=make('div','af-cart-rows');const empty=make('p','',tr('В заявке пока нет позиций.','No parts in your request yet.'));
  const footer=make('div','af-cart-actions');
  const continueBtn=make('button','af-cart-continue',tr('Продолжить подбор','Continue browsing'));continueBtn.type='button';continueBtn.onclick=()=>dialog.close();
  const submit=make('button','af-cart-submit',tr('Оформить заявку','Request a quote'));submit.type='button';submit.dataset.request='quote';
  // The existing RFQ handler reads the complete selection and opens its normal contact form.
  submit.addEventListener('click',e=>{
    if(!cart.length){e.stopPropagation();return;}
    const msg=cart.map((x,i)=>String(i+1)+'. '+x.name+(x.pn?' | P/N: '+x.pn:'')+' | '+tr('Количество: ','Qty: ')+x.qty).join('\n');
    if(msg.length>6500){e.stopPropagation();alert(tr('Слишком длинная заявка. Уберите часть позиций и отправьте отдельно.','Request is too long. Remove some parts and send separately.'));return;}
    submit.dataset.cartText=msg;dialog.close();
  });
  footer.append(continueBtn,submit);card.append(close,title,empty,rows,footer);dialog.append(card);document.body.append(dialog);
  const selected=make('p','sr');selected.setAttribute('role','status');document.body.append(selected);
  function keyFor(a){const u=new URL(a.href,location.href);return u.pathname.replace(/\/en-/,'/')+u.hash;}
  function sync(){
    const n=cart.length;dock.hidden=!n&&!inv;dock.textContent=tr('Моя заявка','My request')+' ('+n+')';
    title.textContent=tr('Моя заявка','My request')+' · '+n;empty.hidden=!!n;submit.disabled=!n;
    for(const b of document.querySelectorAll('button.af-add-part')){
      const inCart=cart.some(x=>x.key===b.dataset.key);b.textContent=inCart?tr('В заявке ✓','Added ✓'):tr('+ В заявку','+ Add to request');
      b.setAttribute('aria-pressed',String(inCart));
    }
  }
  function render(){
    rows.replaceChildren();
    for(const x of cart){
      const row=make('div','af-cart-row');const name=make('strong','',x.name);
      const pnLabel=make('label','',tr('Part Number (если известен)','Part Number (if known)'));
      const pn=make('input');pn.type='text';pn.maxLength=100;pn.value=x.pn;pn.oninput=()=>{x.pn=pn.value;save();};pnLabel.append(pn);
      const qtyLabel=make('label','',tr('Кол-во','Qty'));const qty=make('input');qty.type='number';qty.min='1';qty.max='999999';qty.step='1';qty.value=x.qty;qty.inputMode='numeric';qty.onchange=()=>{x.qty=Math.max(1,Math.min(999999,parseInt(qty.value)||1));qty.value=x.qty;save();};qtyLabel.append(qty);
      const remove=make('button','af-cart-remove',tr('Удалить','Remove'));remove.type='button';remove.onclick=()=>{cart=cart.filter(i=>i.key!==x.key);save();render();sync();};
      const fields=make('div','af-cart-fields');fields.append(pnLabel,qtyLabel,remove);row.append(name,fields);rows.append(row);
    }
    sync();
  }
  function open(){render();dialog.showModal();}
  dock.onclick=open;
  function add(item){
    if(cart.some(x=>x.key===item.key)){open();return;}
    if(cart.length>=80){open();return;}
    cart.push(item);save();sync();selected.textContent=tr('Добавлено в заявку: ','Added to request: ')+item.name;
  }
  function decorate(){
    if(!inv)return;
    for(const li of inv.querySelectorAll('.item-list li,.search-hits li')){
      if(li.querySelector('.af-add-part'))continue;
      const a=li.querySelector('a');if(!a)continue;
      const name=(a.querySelector('span')?.textContent||a.textContent).trim();
      const key=keyFor(a);if(!name)continue;
      const button=make('button','af-add-part');button.type='button';button.dataset.key=key;button.onclick=()=>add({key,name,pn:'',qty:1});li.append(button);
    }
    sync();
  }
  if(inv){
    const q=inv.querySelector('#catalog-input');
    const helper=make('div','af-inventory-help');
    const copy=make('p','',tr('Выберите нужные позиции и добавьте их в заявку. Наличие и точный P/N уточним при обработке.','Add the parts you need to your request. We will confirm availability and exact P/N.'));
    const custom=make('button','af-custom-part',tr('Не нашли деталь? Добавить свой P/N','Can’t find a part? Add your P/N'));custom.type='button';
    custom.onclick=()=>{
      const query=(q?.value||'').trim();
      const key='custom:'+Date.now();add({key,name:query||tr('Запчасть по запросу','Part on request'),pn:query,qty:1});open();
    };
    helper.append(copy,custom);
    inv.querySelector('.catalog-form')?.after(helper);
    inv.addEventListener('af-catalog-results',decorate);
    decorate();
  }
  sync();
})();
