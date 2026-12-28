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
   if(!document.body.dataset.page&&p.id.startsWith('catalog'))return null;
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
 const items=labels.map(([label,where,section])=>({label,where,section,value:normalizeName(label+' '+section)}));
 root.querySelector('.catalog-form').hidden=false;
 function display(){
   const words=normalizeName(query.value).split(/\s+/).filter(Boolean);
   const fragment=document.createDocumentFragment();
   let n=0;
   for(const e of items){
     const fit=words.every(word=>e.value.includes(word));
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
 }
 query.addEventListener('input',display);
 root.querySelector('#clear-index').addEventListener('click',()=>{query.value='';display();query.focus()});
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
    if(e.target.classList.contains('warehouse')&&!window.matchMedia('(prefers-reduced-motion:reduce)').matches){
      const start=performance.now(),output=one('#area');
      function count(now){
        const u=Math.max(0,Math.min((now-start)/1350,1));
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


if(motion){
 const shots=many('.shot'),labels=many('.frame-name span'), track=one('.bar i'),dial=one('.orbit'),number=one('#frame-no');
 const duration=9500;
 let frame=0,visible=true,spent=0,start=0,raf=0;
 function paint(){
   const v=spent/duration;
   track.style.transform='scaleX('+v+')';
   dial.style.strokeDashoffset=String(1-v);
   shots[frame].style.setProperty('--zoom',String(1.002+v*.053));
 }
 function show(next){
   frame=(next+shots.length)%shots.length;spent=start=0;
   shots.forEach((s,i)=>{s.classList.toggle('active',i===frame);labels[i].hidden=i!==frame});
   number.textContent=String(frame+1).padStart(2,'0');paint();
 }
 function tick(now){
   if(start)spent+=Math.max(0,Math.min(120,now-start));
   start=now;if(spent>=duration)show(frame+1);else paint();
   raf=requestAnimationFrame(tick);
 }
 function play(){
   cancelAnimationFrame(raf);start=0;motionLabel();
   if(!paused&&visible&&!document.hidden)raf=requestAnimationFrame(tick);
 }
 motion.addEventListener('click',()=>{paused=!paused;play()});
 one('#scene-back').addEventListener('click',()=>show(frame-1));
 one('#scene-next').addEventListener('click',()=>show(frame+1));
 listen(reduced,()=>{paused=reduced.matches;play()});
 document.addEventListener('visibilitychange',play);
 if('IntersectionObserver' in window)new IntersectionObserver(entries=>{
   visible=entries[0].isIntersecting;play()
 }).observe(one('.hero'));
 one('.reel').hidden=false;
 show(0);play();
}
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
