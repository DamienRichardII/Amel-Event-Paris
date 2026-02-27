(() => {
  const yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());
  runOpeningLuxeAnimation();



  // Luxe opening animation: petals (flowers) + rice thrown in the air, like a wedding
  function runOpeningLuxeAnimation(){
    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    try{
      if (sessionStorage.getItem('aep_intro_shown') === '1') return;
      sessionStorage.setItem('aep_intro_shown','1');
    }catch(_e){ /* ignore */ }

    const overlay = document.createElement('div');
    overlay.className = 'intro-overlay';
    overlay.innerHTML = `
      <canvas aria-hidden="true"></canvas>
      <div class="intro-overlay__brand" aria-hidden="true">
        <img src="assets/img/logo.png" alt="AmelEventParis" />
        <p>Organisation • Décoration • Design floral</p>
      </div>
    `;
    document.body.appendChild(overlay);

    // Prevent scroll while intro runs
    const previousOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';

    const canvas = overlay.querySelector('canvas');
    const ctx = canvas.getContext('2d', { alpha: true });
    const dpr = Math.max(1, window.devicePixelRatio || 1);

    function resize(){
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      canvas.style.width = window.innerWidth + 'px';
      canvas.style.height = window.innerHeight + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener('resize', resize, { passive: true });

    const petals = [];
    const grains = [];
    const palette = ['#F5EEE8', '#EBD6C8', '#E6C3B3', '#D9B38C', '#F0D7C7'];

    function hexToRgba(hex, a){
      const h = hex.replace('#','');
      const r = parseInt(h.substring(0,2), 16);
      const g = parseInt(h.substring(2,4), 16);
      const b = parseInt(h.substring(4,6), 16);
      return `rgba(${r},${g},${b},${a})`;
    }

    function spawnPetal(){
      const W = window.innerWidth;
      const H = window.innerHeight;
      const spread = W * 0.38;
      const x = (W * 0.5) + (Math.random() - 0.5) * spread;
      const y = H * 0.78 + Math.random() * 24;
      const vx = (Math.random() - 0.5) * 1.8;
      const vy = -(4.3 + Math.random() * 3.4);
      const r = 7 + Math.random() * 9;
      petals.push({
        x, y, vx, vy, r,
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 0.09,
        drift: (Math.random() - 0.5) * 1.2,
        col: palette[(Math.random() * palette.length) | 0],
        life: 0,
        max: 240 + Math.random() * 90
      });
    }

    function spawnRice(){
      const W = window.innerWidth;
      const H = window.innerHeight;
      const spread = W * 0.34;
      const x = (W * 0.5) + (Math.random() - 0.5) * spread;
      const y = H * 0.79 + Math.random() * 18;
      const vx = (Math.random() - 0.5) * 2.3;
      const vy = -(5.0 + Math.random() * 3.9);
      const w = 4 + Math.random() * 3;
      const h = 1.2 + Math.random() * 1.2;
      grains.push({
        x, y, vx, vy, w, h,
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 0.22,
        life: 0,
        max: 200 + Math.random() * 70
      });
    }

    function drawPetal(p){
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);

      const grad = ctx.createLinearGradient(0, -p.r, 0, p.r);
      grad.addColorStop(0, hexToRgba(p.col, 0.92));
      grad.addColorStop(1, hexToRgba('#FFFFFF', 0.55));

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, -p.r);
      ctx.bezierCurveTo(p.r * 0.95, -p.r * 0.35, p.r * 0.90, p.r * 0.65, 0, p.r);
      ctx.bezierCurveTo(-p.r * 0.90, p.r * 0.65, -p.r * 0.95, -p.r * 0.35, 0, -p.r);
      ctx.closePath();
      ctx.fill();

      // subtle highlight line
      ctx.strokeStyle = hexToRgba('#C5A171', 0.22);
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.restore();
    }

    function roundRectPath(x, y, w, h, r){
      const rr = Math.min(r, w/2, h/2);
      ctx.beginPath();
      ctx.moveTo(x + rr, y);
      ctx.lineTo(x + w - rr, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
      ctx.lineTo(x + w, y + h - rr);
      ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
      ctx.lineTo(x + rr, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
      ctx.lineTo(x, y + rr);
      ctx.quadraticCurveTo(x, y, x + rr, y);
      ctx.closePath();
    }

    function drawRice(g){
      ctx.save();
      ctx.translate(g.x, g.y);
      ctx.rotate(g.rot);
      ctx.fillStyle = 'rgba(252, 250, 244, 0.92)';
      roundRectPath(-g.w/2, -g.h/2, g.w, g.h, g.h);
      ctx.fill();

      // tiny shadow for depth
      ctx.globalAlpha = 0.18;
      ctx.fillStyle = 'rgba(0,0,0,1)';
      roundRectPath(-g.w/2 + 0.6, -g.h/2 + 0.6, g.w, g.h, g.h);
      ctx.fill();
      ctx.restore();
    }

    let start = performance.now();
    let last = start;

    function tick(now){
      const dt = Math.min(32, now - last);
      last = now;
      const t = now - start;

      // clear
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

      // spawn burst during first ~1.2s
      if (t < 1200){
        const petalCount = 2 + (Math.random() * 3) | 0;
        const riceCount = 4 + (Math.random() * 6) | 0;
        for (let i=0;i<petalCount;i++) spawnPetal();
        for (let i=0;i<riceCount;i++) spawnRice();
      } else if (t < 2200 && Math.random() < 0.25){
        spawnPetal();
        spawnRice();
      }

      const gPetal = 0.055;
      const gRice = 0.09;

      // soft breeze
      const breeze = Math.sin(t * 0.001) * 0.35;

      // update + draw petals
      for (let i = petals.length - 1; i >= 0; i--){
        const p = petals[i];
        p.life += 1;
        p.vy += gPetal;
        p.vx += (breeze * 0.006) + Math.sin((p.life * 0.06) + p.drift) * 0.004;
        p.x += p.vx * (dt / 16);
        p.y += p.vy * (dt / 16);
        p.rot += p.vr * (dt / 16);

        // fade near end
        const fade = Math.max(0, Math.min(1, 1 - (p.life / p.max)));
        ctx.globalAlpha = 0.92 * fade;

        drawPetal(p);

        if (p.life > p.max || p.y > window.innerHeight + 60){
          petals.splice(i, 1);
        }
      }

      // update + draw rice
      for (let i = grains.length - 1; i >= 0; i--){
        const g = grains[i];
        g.life += 1;
        g.vy += gRice;
        g.vx += (breeze * 0.010);
        g.x += g.vx * (dt / 16);
        g.y += g.vy * (dt / 16);
        g.rot += g.vr * (dt / 16);

        const fade = Math.max(0, Math.min(1, 1 - (g.life / g.max)));
        ctx.globalAlpha = 0.9 * fade;

        drawRice(g);

        if (g.life > g.max || g.y > window.innerHeight + 80){
          grains.splice(i, 1);
        }
      }

      ctx.globalAlpha = 1;

      // End after ~3.8s
      if (t < 3800){
        requestAnimationFrame(tick);
      } else {
        overlay.classList.add('is-out');
        window.removeEventListener('resize', resize);
        setTimeout(() => {
          overlay.remove();
          document.documentElement.style.overflow = previousOverflow;
        }, 850);
      }
    }

    requestAnimationFrame(tick);
  }


  // Mobile nav
  const toggle = document.querySelector('.nav__toggle');
  const menu = document.getElementById('navMenu');

  function setExpanded(isOpen){
    if (!toggle || !menu) return;
    toggle.setAttribute('aria-expanded', String(isOpen));
    menu.classList.toggle('is-open', isOpen);
  }

  if (toggle && menu){
    toggle.addEventListener('click', () => {
      const isOpen = toggle.getAttribute('aria-expanded') === 'true';
      setExpanded(!isOpen);
    });

    menu.querySelectorAll('a').forEach(a => {
      a.addEventListener('click', () => setExpanded(false));
    });

    document.addEventListener('click', (e) => {
      if (!menu.classList.contains('is-open')) return;
      const target = e.target;
      if (target instanceof Element){
        if (!menu.contains(target) && !toggle.contains(target)) setExpanded(false);
      }
    });
  }

  // Smooth scroll (native if supported)
  document.querySelectorAll('a[href^="#"]').forEach(a => {
    a.addEventListener('click', (e) => {
      const href = a.getAttribute('href');
      if (!href || href === '#') return;
      const target = document.querySelector(href);
      if (!target) return;
      e.preventDefault();
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      history.pushState(null, '', href);
    });
  });

  // Gallery modal
  const modal = document.getElementById('modal');
  const modalImg = modal?.querySelector('.modal__img');
  const closeBtn = modal?.querySelector('.modal__close');

  function closeModal(){
    if (!modal) return;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (modalImg) modalImg.src = '';
  }

  function openModal(src, alt){
    if (!modal || !modalImg) return;
    modalImg.src = src;
    modalImg.alt = alt || '';
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  document.querySelectorAll('.gallery__item').forEach(btn => {
    btn.addEventListener('click', () => {
      const src = btn.getAttribute('data-img');
      const img = btn.querySelector('img');
      if (!src) return;
      openModal(src, img?.getAttribute('alt') || '');
    });
  });

  closeBtn?.addEventListener('click', closeModal);
  modal?.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeModal();
  });
})();
