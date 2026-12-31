'use strict';
(() => {
  const header = document.querySelector('header');
  const hero = document.querySelector('#mod');
  const world = hero.querySelector('.world');
  const brand = header.querySelector('.brand');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(pointer: fine)');
  let onscreen = true, frame = 0;
  const observer = window.IntersectionObserver && new IntersectionObserver(records => {
    for (const {target, isIntersecting} of records) {
      if (target === hero) {
        onscreen = isIntersecting;
        hero.classList.toggle('paused',!onscreen);
      } else if (isIntersecting) {
        target.classList.add('entered');
        observer.unobserve(target);
      }
    }
  }, {rootMargin:'0px 0px 12px 0px'});
  function observe(root) {
    if (!observer || reduce.matches) return;
    for (const el of root.querySelectorAll('.mod-card,.sectionTop,.steps,#faq,.roster')) {
      el.classList.add('reveal');
      if (performance.now()<450 && el.matches('.mod-card') && !location.hash.includes('saved')) el.style.setProperty('--first','470ms');
      observer.observe(el);
    }
  }
  reduce.addEventListener?.('change',()=>{
    if(reduce.matches)document.querySelectorAll('.reveal').forEach(el=>el.classList.add('entered'));
  });
  window.sgObserve = observe;
  observer?.observe(hero);
  observe(document);
  if (world) {
    const sparks = world.querySelector('.cinders');
    for (let i=0; i<21; i++) {
      const spark = document.createElement('i');
      spark.style.cssText = 'left:'+((i*31)%99)+'%;top:'+(26+(i*23)%76)+'%;--wind:'+(i%2?20:-24)+'px;--size:'+(i%3+1)+'px;--lag:'+(-i*.83)+'s;--duration:'+(4.3+i%6)+'s';
      sparks.append(spark);
    }
    hero.addEventListener('pointermove',e=>{
      if (!onscreen || !fine.matches || reduce.matches) return;
      const {left,top,width,height}=hero.getBoundingClientRect();
      world.style.setProperty('--mx',(((e.clientX-left)/width-.5)*16).toFixed(1)+'px');
      world.style.setProperty('--my',(((e.clientY-top)/height-.5)*10).toFixed(1)+'px');
    },{passive:true});
    hero.addEventListener('pointerleave',()=>{world.style.removeProperty('--mx');world.style.removeProperty('--my')});
    brand.addEventListener('click',e=>{
      if(e.ctrlKey || e.metaKey || e.shiftKey || reduce.matches) return;
      // Repeat the signature on demand, without blocking an anchor navigation.
      document.body.classList.add('replaying');
      void header.offsetWidth;
      document.body.classList.remove('replaying');
    });
  }
  function update() {
    frame = 0;
    header.classList.toggle('scrolled',scrollY>6);
    if (world && !reduce.matches) world.style.setProperty('--scroll',Math.max(0,Math.min(22,scrollY*.075))+'px');
  }
  addEventListener('scroll',()=>{if(!frame)frame=requestAnimationFrame(update)},{passive:true});
  update();
})();
