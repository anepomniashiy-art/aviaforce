(() => {
  'use strict';
  const one = selector => document.querySelector(selector);
  const all = selector => Array.from(document.querySelectorAll(selector));
  const hero = one('.hero'), shots = all('.take'), bars = all('.segment'), labels = all('.frame-name span');
  const film = one('#film'), player = film.querySelector('video'), watch = one('.watch');
  const motion = one('#motion'), orbit = one('#motion .orbit'), explorer = one('#explorer');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const small = matchMedia('(max-width: 760px)');
  const fine = matchMedia('(pointer: fine)');
  const save = !!navigator.connection?.saveData;
  const length = [9400, 8000, 7600];
  const drawing = one('.rotor-drawing'), galleryClip = one('.scene1 video'), turbineScene = one('.scene1');
  let atGallery = false;
  function inGallery() {
    const run = !document.querySelector(".af-modal[open]") && atGallery && !paused && !document.hidden && !film.open && !explorer.open && turbineScene.classList.contains('visible');
    if (!run) { galleryClip.pause(); return; }
    loadClip(galleryClip);
    galleryClip.play().then(() => galleryClip.classList.add('running')).catch(() => {});
  }
  new MutationObserver(inGallery).observe(turbineScene,{attributes:true,attributeFilter:['class']});
  const clips = shots.map(s => s.querySelector('video'));
  let frame = 0, elapsed = 0, previous = 0, raf = 0, inside = true;
  let paused = reduce.matches || save, pin = false, focus = false;
  let tx = 0, ty = 0, dx = 0, dy = 0, scrolling = 0;
  let heroH = hero.offsetHeight;
  const busy = () => !!document.querySelector(".af-modal[open]") || document.hidden || !inside || film.open || explorer.open;
  const running = () => !(busy() || paused);
  const canAdvance = () => running() && !focus && !pin;
  const parts = all('.warehouse-photo,.steel,.wing,.photo,.feature-photo').map(el => ({
    el, amount:el.classList.contains('feature-photo') ? .046 : .061
  }));

  function paint() {
    const progress = elapsed / length[frame];
    bars[frame].firstElementChild.style.transform = 'scaleX(' + progress + ')';
    orbit.style.strokeDashoffset = String(1 - progress);
  }
  function loadClip(clip) {
    if (!clip || clip.hasAttribute('src')) return;
    clip.muted = true;
    clip.src = (small.matches || save) && clip.dataset.mobile || clip.dataset.src;
    clip.load();
  }
  function sync() {
    cancelAnimationFrame(raf);
    const playing = running();
    inGallery();
    document.body.classList.toggle('held',!playing);
    document.body.classList.toggle('motion-off',paused);
    motion.classList.toggle('paused',paused);
    motion.title = paused ? motion.dataset.play : motion.dataset.pause;
    motion.setAttribute('aria-label',motion.title);
    clips.forEach((v,i) => {
      if (!v) return;
      if (playing && i === frame) {
        loadClip(v);
        v.play().catch(() => {
          // A browser in battery-saving mode may require a deliberate tap.
          if (v.paused && frame === i && running() && !v.error) {
            paused = true;
            sync();
          }
        });
      } else v.pause();
    });
    previous = 0;
    if (playing) raf = requestAnimationFrame(tick);
  }
  function show(next) {
    frame = (next + shots.length) % shots.length;
    previous = elapsed = 0;
    pin = focus = false;
    shots.forEach((shot,i) => {
      const current = i === frame;
      if (current) {
        shot.classList.add('incoming');
        void shot.offsetWidth;
        shot.classList.remove('incoming');
      }
      shot.classList.toggle('current',current);
      shot.inert = !current;
      shot.setAttribute('aria-hidden',String(!current));
      labels[i].hidden = !current;
      bars[i].setAttribute('aria-pressed',String(current));
      bars[i].firstElementChild.style.transform = 'scaleX(' + (i < frame ? 1 : 0) + ')';
    });
    if (clips[frame]?.readyState >= 1) clips[frame].currentTime=0;
    one('#frame-no').textContent = String(frame+1).padStart(2,'0');
    paint();
    sync();
  }
  function tick(now) {
    if (!running()) return;
    if (previous && canAdvance()) elapsed += Math.min(900,now - previous);
    previous = now;
    if (elapsed >= length[frame]) { show(frame+1); return; }
    if (!save && elapsed > length[frame]-1800) loadClip(clips[(frame+1)%3]);
    paint();
    if (Math.abs(tx-dx) > .05 || Math.abs(ty-dy) > .05) {
      dx += (tx-dx)*.078; dy += (ty-dy)*.078;
      hero.style.setProperty('--mouseX', dx.toFixed(2)+'px');
      hero.style.setProperty('--mouseY', dy.toFixed(2)+'px');
    }
    raf = requestAnimationFrame(tick);
  }
  function depth() {
    scrolling = 0;
    const h = window.innerHeight;
    const t = paused ? 0 : Math.min(Math.max(0,window.scrollY/heroH),1);
    const offsets = parts.map(({el,amount}) => {
      const r = el.getBoundingClientRect();
      if (paused) return 0;
      if (r.bottom < 0 || r.top > h) return null;
      return amount * r.height * (1 - 2 * r.bottom/(h+r.height));
    });
    if (!paused && drawing.classList.contains('visible-on-page')) {
      const travel = 1-drawing.getBoundingClientRect().top/h;
      drawing.style.setProperty('--drawing-offset',(travel*32-16)+'px');
      drawing.style.setProperty('--angle',(travel*68)+'deg');
    }
    if (inside || paused) {
      // The aircraft moves below the controls as the hero scrolls away.
      hero.classList.toggle('past-intro', t > .17);
      hero.style.setProperty('--parallax', (t*heroH*.24).toFixed(2)+'px');
      hero.style.setProperty('--pull', String(1+t*.14));
      hero.style.setProperty('--text-rise',(-t*heroH*.09).toFixed(2)+'px');
    }
    parts.forEach(({el},i) => {
      if (offsets[i] !== null) el.style.setProperty('--drift',offsets[i].toFixed(2)+'px');
    });
  }
  function scheduleDepth() {if (!scrolling) scrolling=requestAnimationFrame(depth);}
  function pause(value) {
    paused = value;
    sync();
    if (!value) scheduleDepth();
  }
  watch.hidden = false;
  watch.addEventListener('click',() => {
    film.showModal();
    sync();
    player.currentTime = 0;
    player.play().catch(() => {});
  });
  const closeFilm = () => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    film.close();
  };
  one('.exit-film').addEventListener('click',closeFilm);
  film.addEventListener('click',e => { if (e.target === film) closeFilm(); });
  film.addEventListener('close',() => {
    player.pause();
    watch.focus({preventScroll:true});
    sync();
  });
  film.addEventListener('keydown',e => {
    if (e.code === 'Space' && e.target!==player) {
      e.preventDefault();
      if (player.paused) player.play().catch(()=>{}); else player.pause();
    }
  });
  document.addEventListener('request-dialog',sync);
  new MutationObserver(sync).observe(explorer,{attributes:true,attributeFilter:['open']});
  bars.forEach((btn,i) => btn.addEventListener('click',()=>show(i)));
  motion.addEventListener('click',()=>pause(!paused));
  one('#scene-back').addEventListener('click',()=>show(frame-1));
  one('#scene-next').addEventListener('click',()=>show(frame+1));
  hero.addEventListener('keydown',e => {
    if (e.target.closest("a,button") && e.key===" ") return;
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (e.key==='ArrowRight' || e.key==='ArrowLeft') {
      e.preventDefault();
      if (e.target.closest('.pin')) motion.focus({preventScroll:true});
      show(frame+(e.key==='ArrowRight'?1:-1));
    }
  });
  all('.pin').forEach(p => {
    p.addEventListener('pointerenter',e => {if (e.pointerType === 'mouse') pin=true;});
    p.addEventListener('pointerleave',()=>pin=false);
    p.addEventListener('focus',()=>focus=true);
    p.addEventListener('blur',()=>focus=false);
  });
  hero.addEventListener('pointermove',e => {
    if (!fine.matches || !running() || pin || focus) return;
    tx=(e.clientX/window.innerWidth-.5)*23;
    ty=((e.clientY+window.scrollY)/heroH-.5)*16;
  },{passive:true});
  hero.addEventListener('pointerleave',()=>tx=ty=0);
  let touch = null;
  hero.addEventListener('touchstart',e=>{
    touch = !e.target.closest('button,a') && e.touches.length===1 ? e.touches[0] : null;
  },{passive:true});
  hero.addEventListener('touchend',e=>{
    if (!touch || !e.changedTouches[0]) return;
    const x=e.changedTouches[0].clientX-touch.clientX, y=e.changedTouches[0].clientY-touch.clientY;
    if (Math.abs(x)>54 && Math.abs(y)<Math.abs(x)*.48) show(frame+(x<0?1:-1));
    touch=null;
  },{passive:true});
  window.addEventListener('scroll',scheduleDepth,{passive:true});
  window.addEventListener('resize',()=>{heroH=hero.offsetHeight;scheduleDepth();});
  document.addEventListener('visibilitychange',sync);
  window.addEventListener('pageshow',sync);
  reduce.addEventListener('change',()=>{pause(reduce.matches);scheduleDepth()});
  all('.catalog .list,.gear-links,.audience-grid>div,.reference .wrap>div,.faqs .list').forEach(group => {
    Array.from(group.children).forEach((el,i) => el.style.setProperty('--delay',i*.102+'s'));
  });
  if ('IntersectionObserver' in window) {
    const visibility=new IntersectionObserver(events=>events.forEach(e=>{
      if (e.target === hero) { inside=e.isIntersecting;sync();scheduleDepth(); }
      else if (e.target === turbineScene) { atGallery=e.isIntersecting;inGallery(); }
      else if (e.target === drawing) { drawing.classList.toggle('visible-on-page',e.isIntersecting);scheduleDepth(); }
      else if (e.isIntersecting) { e.target.classList.add('seen');visibility.unobserve(e.target); }
    }));
    visibility.observe(hero);
    visibility.observe(drawing);
    visibility.observe(turbineScene);
    visibility.observe(one('#contact'));
  }
  one('.reel').hidden = false;
  show(0);
  scheduleDepth();
})();
