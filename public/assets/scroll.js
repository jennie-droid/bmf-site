/* ============================================================
   bemyfriends — Scroll Effects (Stitch Bionic Noir)
   - Intersection Observer reveal (fade + translateY)
   - Stat counter on view
   - Hero image parallax
   - Kicker / sec-head stagger
   ============================================================ */
(function(){
  if (window.__bmfScrollInit) return;
  window.__bmfScrollInit = true;

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---- 1. Tag reveal targets ----
  const revealSelectors = [
    '.hero-eyebrow','.hero-lead','.hero-foot',
    '.hero-image',
    '.sec-head','.kicker','.sec-title','.sec-sub',
    '.arch-card','.biz-card',
    '.bbd-copy','.bbd-info',
    '.dreamus','.dreamus-stats > *',
    '.inv-cell','.career-card','.cta-btn',
    '.cta-final h2','.cta-final p',
    '.ed-head','.ed-num','.brand-row','.news-row','.case-card','.edhero-media','.ed-cta h2','.inv-logo-chip'
  ];
  const nodes = document.querySelectorAll(revealSelectors.join(','));
  nodes.forEach((el,i)=>{
    el.classList.add('rv');
    // stagger within common parent: compute index among siblings with same class
    const parent = el.parentElement;
    const idx = parent ? Array.from(parent.children).indexOf(el) : 0;
    el.style.setProperty('--rv-delay', (Math.min(idx,6)*60)+'ms');
  });

  if (prefersReduced) {
    nodes.forEach(el=>el.classList.add('rv-in'));
    return;
  }

  const io = new IntersectionObserver((entries)=>{
    entries.forEach(e=>{
      if (e.isIntersecting){
        e.target.classList.add('rv-in');
        io.unobserve(e.target);
      }
    });
  },{threshold:.12, rootMargin:'0px 0px -8% 0px'});
  nodes.forEach(n=>io.observe(n));

  // ---- 2. Stat / big-number counter ----
  const numRegex = /^(\D*)([\d,.]+)(\D*)$/;
  const counters = document.querySelectorAll('.stat-num,.big-num,.dreamus-stats strong,.dreamus-stats b');
  const animateCount = (el)=>{
    const raw = el.textContent.trim();
    const m = raw.match(numRegex);
    if (!m) return;
    const prefix = m[1], suffix = m[3];
    const targetStr = m[2].replace(/,/g,'');
    const target = parseFloat(targetStr);
    if (isNaN(target)) return;
    const hasDecimal = targetStr.includes('.');
    const decimals = hasDecimal ? (targetStr.split('.')[1].length) : 0;
    const dur = 1200;
    const start = performance.now();
    const step = (t)=>{
      const p = Math.min(1,(t-start)/dur);
      const eased = 1-Math.pow(1-p,3);
      const v = target*eased;
      const formatted = decimals
        ? v.toFixed(decimals)
        : Math.round(v).toLocaleString();
      el.textContent = prefix+formatted+suffix;
      if (p<1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  const countIO = new IntersectionObserver((entries)=>{
    entries.forEach(e=>{
      if (e.isIntersecting){
        animateCount(e.target);
        countIO.unobserve(e.target);
      }
    });
  },{threshold:.5});
  counters.forEach(c=>countIO.observe(c));

  // ---- 3. Hero parallax — DISABLED (user preference: calm hero) ----

  // ---- 3b. Hero headline entrance + cursor parallax ----
  const fxHead = document.querySelector('.hero-headline[data-fx]');
  if (fxHead) {
    requestAnimationFrame(()=>requestAnimationFrame(()=>fxHead.classList.add('fx-in')));
    if (!prefersReduced) {
      let pRaf = null;
      const onMove = (ev)=>{
        if (pRaf) return;
        pRaf = requestAnimationFrame(()=>{
          const r = fxHead.getBoundingClientRect();
          const cx = r.left + r.width/2;
          const cy = r.top  + r.height/2;
          const dx = (ev.clientX - cx) / (window.innerWidth/2);
          const dy = (ev.clientY - cy) / (window.innerHeight/2);
          fxHead.style.setProperty('--mx', Math.max(-1,Math.min(1,dx)).toFixed(3));
          fxHead.style.setProperty('--my', Math.max(-1,Math.min(1,dy)).toFixed(3));
          pRaf = null;
        });
      };
      window.addEventListener('mousemove', onMove, {passive:true});
    }
  }

  // ---- 4. Section label progress indicator (sticky kicker underline) ----
  const secHeads = document.querySelectorAll('.sec-head');
  const progressIO = new IntersectionObserver((entries)=>{
    entries.forEach(e=>{
      if (e.isIntersecting) e.target.classList.add('sec-head-active');
      else e.target.classList.remove('sec-head-active');
    });
  },{threshold:0, rootMargin:'-30% 0px -60% 0px'});
  secHeads.forEach(h=>progressIO.observe(h));
})();
