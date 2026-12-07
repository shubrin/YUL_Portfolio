'use strict';
// Horizontal presentation: keep the original content and interactive demos intact.
(() => {
  const main = document.getElementById('main');
  const projectSection = document.getElementById('projects');
  const track = document.createElement('div');
  track.className = 'slide-track';
  const slides = [], labels = [];
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const add = (label, id, nodes, type = '') => {
    const pane = document.createElement('section');
    pane.className = 'slide-pane ' + type;
    pane.id = id;
    pane.setAttribute('aria-label', label);
    pane.setAttribute('role', 'group');
    pane.tabIndex = -1;
    const content = document.createElement('div');
    content.className = 'slide-content';
    content.append(...nodes); pane.append(content); track.append(pane);
    slides.push(pane); labels.push(label);
  };
  add('홈', 'slide-home', [main.querySelector('.hero'), main.querySelector('.quick')], 'home-pane');
  add('소개', 'slide-about', [document.getElementById('about')]);
  const intro = projectSection.querySelector('.section-head');
  [...projectSection.querySelectorAll('.project')].forEach((project, i) => {
    const section = document.createElement('div'); section.className = 'section projects-section';
    const wrap = document.createElement('div'); wrap.className = 'wrap';
    if(i === 0){section.id = 'projects'; wrap.append(intro);}
    wrap.append(project); section.append(wrap);
    add(['업무 관리 시스템','홈페이지 제작 시스템','블로그 통계','홈페이지·마케팅'][i], 'slide-project-' + (i+1), [section], 'project-pane');
  });
  projectSection.remove();
  add('보유 역량', 'slide-skills', [document.getElementById('skills')]);
  main.append(track);
  const controls = document.createElement('div'); controls.className = 'slide-controls';
  controls.setAttribute('role', 'navigation'); controls.setAttribute('aria-label', '페이지 이동');
  controls.innerHTML = '<div class="wrap slide-controls-inner"><div class="slide-caption"><span class="slide-count"></span><span class="slide-label" aria-live="polite"></span></div><div class="slide-dots"></div><div class="slide-actions"><span class="slide-hint">휠 또는 ← →</span><button type="button" class="slide-prev" aria-label="이전 화면">←</button><button type="button" class="slide-next" aria-label="다음 화면">→</button></div></div>';
  main.after(controls);
  const dots = controls.querySelector('.slide-dots');
  labels.forEach((label,i) => {const b = document.createElement('button'); b.type='button'; b.setAttribute('aria-label',`${i+1}. ${label}`); b.title=label; b.addEventListener('click',()=>go(i)); dots.append(b);});
  const prev = controls.querySelector('.slide-prev'), next = controls.querySelector('.slide-next');
  let current = 0, movingUntil = 0, lastWheel = 0, wheelTotal = 0, wheelLatched = false;
  const hashMap = {'#top':0,'#main':0,'#about':1,'#projects':2,'#skills':6};
  slides.forEach((pane,i)=>hashMap['#'+pane.id]=i);
  function go(index, initial = false) {
    index = Math.max(0, Math.min(slides.length-1,index));
    if(index===current && !initial) return;
    const old=slides[current];
    // Prevent a control on an outgoing page retaining keyboard focus off screen.
    if(old && old.contains(document.activeElement)) document.activeElement.blur();
    track.style.setProperty('--enter-x', index >= current ? '24px' : '-24px');
    current=index; track.style.setProperty('--slide-index',current);
    slides.forEach((pane,i)=>{pane.inert=i!==current; pane.classList.toggle('active',i===current);});
    [...dots.children].forEach((b,i)=>{if(i===current)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current');});
    controls.querySelector('.slide-count').textContent=String(current+1).padStart(2,'0')+' / '+String(slides.length).padStart(2,'0');
    controls.querySelector('.slide-label').textContent=labels[current];
    controls.style.setProperty('--progress', (100*(current+1)/slides.length)+'%');
    prev.disabled=current===0; next.disabled=current===slides.length-1;
    document.querySelectorAll('#nav-links a').forEach(a=>{const target=hashMap[a.getAttribute('href')];const active=target===2?current>=2&&current<=5:target===current;if(active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
    movingUntil = initial ? 0 : performance.now()+(motion.matches?80:900);
  }
  prev.addEventListener('click',()=>go(current-1));next.addEventListener('click',()=>go(current+1));
  document.addEventListener('click',e=>{
    const a=e.target.closest('a[href^="#"]'); if(!a)return;
    const hash=a.getAttribute('href'); if(!(hash in hashMap))return;
    e.preventDefault();go(hashMap[hash]);
    if(hash==='#main')slides[current].focus({preventScroll:true});
  });
  window.addEventListener('hashchange',()=>{if(location.hash in hashMap)go(hashMap[location.hash]);});
  const canScroll = (el,delta,axis) => {
    const vertical = axis==='y'; const style=getComputedStyle(el); const overflow=vertical?style.overflowY:style.overflowX;
    if(!/auto|scroll/.test(overflow))return false;
    const max=vertical?el.scrollHeight-el.clientHeight:el.scrollWidth-el.clientWidth;
    const pos=vertical?el.scrollTop:el.scrollLeft;
    return max>2 && (delta>0?pos<max-2:pos>2);
  };
  const nestedCanScroll = (target,delta,axis) => {
    for(let el=target instanceof Element?target:null;el && el!==main;el=el.parentElement) if(canScroll(el,delta,axis))return true;
    return false;
  };
  main.addEventListener('wheel', e=>{
    if(e.ctrlKey || e.defaultPrevented || e.target.closest('select,textarea,input,[contenteditable]'))return;
    const horizontal=Math.abs(e.deltaX)>Math.abs(e.deltaY), axis=horizontal?'x':'y';
    const delta=horizontal?e.deltaX:e.deltaY; if(!delta)return;
    const now=performance.now(); if(now-lastWheel>200){wheelTotal=0;wheelLatched=false;} lastWheel=now;
    if(now<movingUntil || wheelLatched){e.preventDefault();return;}
    // Let long pages and demo tables scroll normally until their edge.
    if(nestedCanScroll(e.target,delta,axis)){wheelTotal=0;return;}
    e.preventDefault();
    const scaled=delta*(e.deltaMode===1?16:e.deltaMode===2?main.clientHeight:1);
    if(Math.sign(wheelTotal)!==Math.sign(scaled))wheelTotal=0;
    wheelTotal+=scaled;
    if(Math.abs(wheelTotal)>=45){const dest=current+Math.sign(wheelTotal);wheelTotal=0;wheelLatched=true;go(dest);}
  },{passive:false});
  document.addEventListener('keydown',e=>{
    if(e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey||e.target.closest('input,select,textarea,button,[contenteditable],.demo'))return;
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();go(current+(e.key==='ArrowRight'?1:-1));}
  });
  let touch=null;
  main.addEventListener('touchstart',e=>{
    if(e.touches.length!==1||e.target.closest('.demo,button,a,input,select,textarea,[contenteditable]')){touch=null;return;}
    touch={x:e.touches[0].clientX,y:e.touches[0].clientY};
  },{passive:true});
  main.addEventListener('touchcancel',()=>{touch=null;},{passive:true});
  main.addEventListener('touchend',e=>{
    if(!touch)return; const t=e.changedTouches[0],dx=t.clientX-touch.x,dy=t.clientY-touch.y;touch=null;
    if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*1.35&&performance.now()>=movingUntil)go(current+(dx<0?1:-1));
  },{passive:true});
  // CSS print restores the full document; temporarily remove inert for print accessibility.
  window.addEventListener('beforeprint',()=>slides.forEach(p=>p.inert=false));
  window.addEventListener('afterprint',()=>slides.forEach((p,i)=>p.inert=i!==current));
  document.documentElement.classList.add('horizontal-mode');
  go(hashMap[location.hash]??0,true);
  requestAnimationFrame(()=>requestAnimationFrame(()=>track.classList.add('slide-ready')));
})();
