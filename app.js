{
  // ======================================================================
  //  Panda — water tracker prototype
  //  Screens: splash → welcome → first sip → reminders → goal → feel →
  //           analyzing → home (with drink modal + celebration)
  // ======================================================================
  const A = window.ART, IMG = window.ASSETS, I = A.icons;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const el = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const E = {
    spring: 'cubic-bezier(.34,1.56,.64,1)',
    soft: 'cubic-bezier(.34,1.3,.64,1)',
    out: 'cubic-bezier(.22,1,.36,1)',
    inout: 'cubic-bezier(.65,0,.35,1)',
    sheet: 'cubic-bezier(.32,.72,0,1)',
  };
  const root = document.documentElement;
  root.style.setProperty('--panda', `url("${IMG.mask || IMG.panda}")`);
  root.style.setProperty('--face', `url("${IMG.face}")`);

  const screenEl = $('#screen'), screens = $('#screens'), overlays = $('#overlays'), statusbar = $('#statusbar');

  // ---------------------------------------------------------------- data
  const DRINKS = [
    { id: 'water', name: 'Water', color: '#1EC3E8', tint: '#D8F5FC', hyd: 1, shape: 'glass' },
    { id: 'chai', name: 'Milk tea', color: '#C98A55', tint: '#F5ECE2', hyd: .9, shape: 'cutting', btn: '#B8743F' },
    { id: 'tea', name: 'Green tea', color: '#7CC63A', tint: '#E2F4CF', hyd: 1, shape: 'mug' },
    { id: 'coffee', name: 'Coffee', color: '#8B5A3C', tint: '#EADBD0', hyd: .8, shape: 'takeaway' },
    { id: 'juice', name: 'Juice', color: '#FFAA0E', tint: '#FFE7B8', hyd: .9, shape: 'juice' },
    { id: 'smoothie', name: 'Smoothie', color: '#F47C9C', tint: '#FDE1E9', hyd: .85, shape: 'smoothie' },
    { id: 'milk', name: 'Milk', color: '#FFFFFF', tint: '#DCE7F4', hyd: .9, shape: 'bottle', btn: '#5B8DEF' },
    { id: 'soda', name: 'Soda', color: '#E8384F', tint: '#F9CFD5', hyd: .85, shape: 'can' },
  ];
  // drinks the user made themselves live in S.drinks; removed ones stay (gone: true) so old log rows keep their name
  const myDrinks = () => S.drinks || [];
  const allDrinks = () => [...DRINKS, ...myDrinks().filter(d => !d.gone)];
  const drink = id => DRINKS.find(d => d.id === id) || myDrinks().find(d => d.id === id) || DRINKS[0];
  const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const tintOf = hex => { const n = parseInt(hex.slice(1), 16); return '#' + [n >> 16, (n >> 8) & 255, n & 255].map(v => Math.round(v + (255 - v) * .8).toString(16).padStart(2, '0')).join(''); };
  const CUP_SHAPES = [['glass', 'Glass'], ['cutting', 'Chai glass'], ['mug', 'Mug'], ['takeaway', 'Takeaway cup'], ['bottle', 'Bottle'], ['can', 'Can']];
  const CUP_COLOURS = [['#C98A55', 'Chai'], ['#1EC3E8', 'Sky'], ['#7CC63A', 'Leaf'], ['#FFAA0E', 'Mango'], ['#F47C9C', 'Rose'], ['#E8384F', 'Berry'], ['#8B5CF6', 'Grape'], ['#6A4027', 'Cocoa']];
  const LIGHT_SWATCH = ['#1EC3E8', '#7CC63A', '#FFAA0E', '#F47C9C'];   // get a dark tick
  const OZ = 29.5735;

  // ---------------------------------------------------------------- state
  const KEY = 'panda.v1';
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const fresh = () => ({
    onboarded: false, unit: 'ml', goal: 2000, reminders: false, streak: 1, day: today(), log: [],
    profile: { sex: null, weight: null, wUnit: 'kg', activity: 'medium', climate: 'temperate', custom: null },
  });
  let S = (() => { try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.profile) return s; } catch (e) { } return fresh(); })();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } };
  if (S.day !== today()) { if (S.log.length) S.streak = (S.streak || 1) + 1; S.log = []; S.day = today(); save(); }

  const total = () => S.log.reduce((a, e) => a + e.hyd, 0);
  const fmt = (ml, u = S.unit) => u === 'oz' ? `${Math.round(ml / OZ)}oz` : `${Math.round(ml)}ml`;
  const presets = () => S.unit === 'oz' ? [4, 6, 8, 10, 12, 16, 20, 24].map(o => o * OZ) : [100, 150, 200, 250, 330, 400, 500, 750];
  const defaultIdx = () => S.unit === 'oz' ? 2 : 3;

  function calcGoal(p = S.profile) {
    if (p.custom) return p.custom;
    if (!p.sex || !p.weight) return 2000;
    const kg = p.wUnit === 'kg' ? p.weight : p.weight * 0.4536;
    let g = kg * 31;
    if (p.sex === 'female') g *= 0.92;
    g += { low: 0, medium: 300, high: 650 }[p.activity] || 0;
    g += { cold: -150, temperate: 0, hot: 450 }[p.climate] || 0;
    if (p.sex === 'pregnant') g += 300;
    if (p.sex === 'breastfeeding') g += 700;
    return Math.round(g / 10) * 10;
  }

  // ---------------------------------------------------------------- frame + geometry
  // Browser zoom must make the phone bigger or smaller, so the frame is fitted to
  // the window as it would be at the zoom the page opened with. Zoom changes the
  // pixel ratio while the window keeps its width in real pixels; a window resize
  // or a move to another monitor does not, so those keep the current zoom.
  let zoom = 1, lastDpr = devicePixelRatio || 1, lastPx = innerWidth * lastDpr;
  function fit() {
    const dpr = devicePixelRatio || 1, px = innerWidth * dpr;
    if (dpr !== lastDpr && Math.abs(px - lastPx) / lastPx < .04) zoom *= dpr / lastDpr;
    lastDpr = dpr; lastPx = px;
    const native = innerWidth * zoom <= 500;
    root.classList.toggle('native', native);
    const dev = $('#device');
    const k = Math.min(1, (innerHeight * zoom - 32) / 868, (innerWidth * zoom - 32) / 414);
    dev.style.transform = native ? '' : `scale(${k})`;
    // give the scaled phone a layout box of its real size, so a zoomed page can scroll to all of it
    dev.style.margin = native ? '' : `${868 * (k - 1) / 2}px ${414 * (k - 1) / 2}px`;
    fx.size();
  }
  const pxRatio = () => Math.min(4, (devicePixelRatio || 1) * scaleK());
  const scaleK = () => screenEl.getBoundingClientRect().width / screenEl.offsetWidth || 1;
  function localRect(node) {
    const r = node.getBoundingClientRect(), s = screenEl.getBoundingClientRect(), k = scaleK();
    return { x: (r.left - s.left) / k, y: (r.top - s.top) / k, w: r.width / k, h: r.height / k };
  }
  function tickClock() { const d = new Date(); $('#clock').textContent = `${d.getHours() % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')}`; }

  // ---------------------------------------------------------------- effects
  const fx = (() => {
    const cv = $('#fx'), ctx = cv.getContext('2d');
    let parts = [], running = false, W = 390, H = 844, dpr = 1;
    const COLORS = ['#FF5C8A', '#FFC83D', '#22C4EA', '#7C5CFA', '#5CD27A', '#FF8A3D', '#3E7BE6'];
    function size() { dpr = pxRatio(); W = screenEl.offsetWidth; H = screenEl.offsetHeight; cv.width = W * dpr; cv.height = H * dpr; }
    function confetti({ x = W / 2, y = H * .35, n = 120, spread = Math.PI * 1.3, power = 10, dir = -Math.PI / 2, rain = false } = {}) {
      for (let i = 0; i < n; i++) {
        const a = dir + (Math.random() - .5) * spread, v = power * (.35 + Math.random() * .85);
        parts.push({
          x: rain ? Math.random() * W : x + (Math.random() - .5) * 40, y: rain ? -20 - Math.random() * 120 : y + (Math.random() - .5) * 30, term: 1.6 + Math.random() * 2.4, g: .11 + Math.random() * .1,
          vx: rain ? (Math.random() - .5) * 1.5 : Math.cos(a) * v, vy: rain ? 1 + Math.random() * 2 : Math.sin(a) * v,
          w: 4 + Math.random() * 3, h: 10 + Math.random() * 7, r: Math.random() * 6.28, vr: (Math.random() - .5) * .25,
          t: Math.random() * 6.28, vt: .06 + Math.random() * .1, c: COLORS[(Math.random() * COLORS.length) | 0],
          life: 0, max: 260 + Math.random() * 140, round: Math.random() < .2,
        });
      }
      run();
    }
    function run() {
      if (running) return; running = true;
      let last = performance.now();
      const f = now => {
        const dt = Math.min(2.5, (now - last) / 16.67); last = now;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
        parts = parts.filter(p => p.life < p.max && p.y < H + 30);
        for (const p of parts) {
          p.life += dt; p.vy = Math.min(p.vy + p.g * dt, p.term); p.vx *= Math.pow(.975, dt);
          p.x += (p.vx + Math.sin(p.t) * .7) * dt; p.y += p.vy * dt; p.r += p.vr * dt; p.t += p.vt * dt;
          ctx.globalAlpha = Math.min(1, (p.max - p.life) / 40);
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.scale(1, Math.cos(p.t * 1.3));
          ctx.fillStyle = p.c;
          if (p.round) { ctx.beginPath(); ctx.arc(0, 0, p.w * .8, 0, 6.28); ctx.fill(); }
          else { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-p.w / 2, -p.h / 2, p.w, p.h, 2) : ctx.rect(-p.w / 2, -p.h / 2, p.w, p.h); ctx.fill(); }
          ctx.restore();
        }
        if (parts.length) requestAnimationFrame(f); else { running = false; ctx.clearRect(0, 0, W, H); }
      };
      requestAnimationFrame(f);
    }
    return { confetti, size, clear: () => { parts = []; }, get W() { return W; }, get H() { return H; } };
  })();

  // droplets / bubbles that burst out of a point
  function burst(x, y, { color = '#1EC3E8', n = 10, dist = 46, size = 7, host = overlays, dur = 650 } = {}) {
    for (let i = 0; i < n; i++) {
      const d = document.createElement('i');
      const s = size * (.6 + Math.random() * .8);
      d.style.cssText = `position:absolute;left:${x}px;top:${y}px;width:${s}px;height:${s}px;border-radius:50%;background:${color};pointer-events:none;z-index:20`;
      host.append(d);
      const a = (i / n) * Math.PI * 2 + Math.random() * .5, r = dist * (.55 + Math.random() * .7);
      d.animate([
        { transform: 'translate(-50%,-50%) scale(.3)', opacity: 1 },
        { transform: `translate(calc(-50% + ${Math.cos(a) * r * .7}px), calc(-50% + ${Math.sin(a) * r * .7}px)) scale(1)`, opacity: 1, offset: .55 },
        { transform: `translate(calc(-50% + ${Math.cos(a) * r}px), calc(-50% + ${Math.sin(a) * r + 6}px)) scale(.2)`, opacity: 0 },
      ], { duration: dur + Math.random() * 200, easing: E.out }).finished.then(() => d.remove());
    }
  }

  function countUp(node, from, to, ms = 900, f = fmt) {
    const tok = node._cu = {};
    const t0 = performance.now();
    const step = now => {
      if (node._cu !== tok) return;
      const p = Math.min(1, (now - t0) / ms), e = 1 - Math.pow(1 - p, 3);
      node.textContent = f(from + (to - from) * e);
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  const pop = (node, delay = 0, from = .4) => node.animate(
    [{ transform: `scale(${from})`, opacity: 0 }, { transform: 'scale(1)', opacity: 1 }],
    { duration: 520, delay, easing: E.spring, fill: 'backwards' });
  const rise = (node, delay = 0, dy = 24, dur = 560) => node.animate(
    [{ transform: `translateY(${dy}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }],
    { duration: dur, delay, easing: E.out, fill: 'backwards' });

  // ---------------------------------------------------------------- keyed clips
  // Higgsfield (Seedance 2.5) clips are rendered on a green screen and keyed
  // out live on a canvas, so the panda sits on top of any coded scene.
  const CLIPS = { sip: 'media/sip.mp4', leap: 'media/leap.mp4', swim: 'media/swim.mp4' };
  const clipCache = {};
  const loadClip = k => clipCache[k] ??= fetch(CLIPS[k]).then(r => r.ok ? r.blob() : Promise.reject(r.status))
    .then(b => URL.createObjectURL(b)).catch(() => CLIPS[k]);
  const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function keyed(k, { cls = '', alt = '', loop = true, autoplay = true, still = 0, fallback = IMG.panda, onFrame } = {}) {
    const node = el(`<div class="keyed ${cls}" role="img" aria-label="${alt}"><canvas></canvas></div>`);
    const cv = node.firstElementChild, ctx = cv.getContext('2d', { willReadFrequently: true });
    const v = document.createElement('video');
    Object.assign(v, { muted: true, playsInline: true, loop, preload: 'auto' });
    v.setAttribute('muted', ''); v.setAttribute('playsinline', '');
    let dead = false, broken = false, wantPlay = autoplay && !REDUCED;
    const draw = () => {
      if (broken || !v.videoWidth) return;
      if (cv.width !== v.videoWidth) { cv.width = v.videoWidth; cv.height = v.videoHeight; }
      ctx.drawImage(v, 0, 0);
      let img;
      try { img = ctx.getImageData(0, 0, cv.width, cv.height); }
      catch { broken = true; if (fallback) node.replaceChildren(el(`<img src="${fallback}" alt="">`)); else node.style.opacity = 0; return; }
      const d = img.data;
      for (let i = 0; i < d.length; i += 4) {
        const r = d[i], g = d[i + 1], b = d[i + 2], m = r > b ? r : b, sp = g - m;
        if (sp <= 0) continue;
        if (sp >= 104) { d[i + 3] = 0; continue; }
        if (sp > 26) d[i + 3] = 255 * (104 - sp) / 78;
        d[i + 1] = m;                       // despill the green fringe
      }
      ctx.putImageData(img, 0, 0);
      onFrame?.(v.currentTime);
    };
    const tick = () => {
      if (dead) return;
      if (node.isConnected || !v.currentTime) draw();
      if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(tick); else requestAnimationFrame(tick);
    };
    const tryPlay = () => { if (!dead && wantPlay) v.play().catch(() => addEventListener('pointerdown', tryPlay, { once: true })); };
    v.addEventListener('loadeddata', () => { if (!wantPlay) v.currentTime = still; draw(); tick(); tryPlay(); }, { once: true });
    v.addEventListener('seeked', draw);
    loadClip(k).then(src => { if (!dead) v.src = src; });
    return {
      node, video: v,
      play() { wantPlay = !REDUCED; tryPlay(); },
      stop() { dead = true; v.pause(); },
    };
  }

  // ---------------------------------------------------------------- router
  function mkScope() {
    const ids = [], offs = []; let alive = true;
    return {
      onKill: fn => offs.push(fn),
      get alive() { return alive; },
      wait: ms => new Promise(r => ids.push(setTimeout(() => alive && r(), ms))),
      every: (fn, ms) => ids.push(setInterval(() => alive && fn(), ms)),
      loop(fn) { const f = t => { if (!alive) return; fn(t); requestAnimationFrame(f); }; requestAnimationFrame(f); },
      kill() { alive = false; ids.forEach(i => { clearTimeout(i); clearInterval(i); }); offs.forEach(fn => fn()); },
    };
  }
  const SCR = {};
  let cur = null;
  function go(name, opt = {}) {
    const def = SCR[name];
    const sc = mkScope();
    const node = def.build(sc, opt);
    node.classList.add('screen', 'scr-' + name);
    screens.append(node);
    const old = cur;
    cur = { name, node, sc, def };
    statusbar.classList.toggle('light', !!def.light);
    if (old) {
      old.sc.kill();
      if (opt.instant) old.node.remove();
      else {
        old.node.style.pointerEvents = 'none';
        old.node.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, easing: 'ease', fill: 'forwards' }).finished.then(() => old.node.remove());
        node.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 340, easing: 'ease' });
      }
    }
    def.enter?.(node, sc, opt);
  }
  const clearOverlays = () => { overlays.replaceChildren(); fx.clear(); };

  // ---------------------------------------------------------------- shared UI
  let sheetN = 0;
  function sheet(inner, { onClose, cls = '', guard } = {}) {
    const bd = el('<div class="backdrop"></div>');
    const sh = el(`<div class="sheet ${cls}" role="dialog" aria-modal="true"><div class="grab"></div><button class="round-x" aria-label="Close">${I.close}</button>${inner}</div>`);
    const h = $('h3', sh); if (h) { h.id = 'sheet-h' + (++sheetN); sh.setAttribute('aria-labelledby', h.id); }
    overlays.append(bd, sh);
    bd.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 320, easing: 'ease' });
    sh.animate([{ transform: 'translateY(100%)' }, { transform: 'translateY(0)' }], { duration: 560, easing: E.sheet });
    let closed = false;
    const close = val => {
      if (closed) return; closed = true;
      bd.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 280, fill: 'forwards' });
      const from = sh.style.transform || 'translateY(0)';
      sh.animate([{ transform: from }, { transform: 'translateY(105%)' }], { duration: 320, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' })
        .finished.then(() => { bd.remove(); sh.remove(); });
      onClose?.(val);
    };
    // closing by hand (backdrop, ✕, drag down) can be held back by guard, e.g. to confirm discarding input
    const ask = async () => { if (!guard || await guard()) close(); };
    bd.onclick = ask;
    $('.round-x', sh).onclick = ask;
    // drag down to dismiss
    let y0 = null, dy = 0;
    sh.addEventListener('pointerdown', e => {
      if (e.target.closest('button, input, .wheel, .log-list, .nd-scroll')) return;
      y0 = e.clientY; dy = 0; sh.setPointerCapture(e.pointerId);
    });
    sh.addEventListener('pointermove', e => { if (y0 == null) return; dy = Math.max(0, (e.clientY - y0) / scaleK()); sh.style.transform = `translateY(${dy}px)`; });
    const end = () => {
      if (y0 == null) return; y0 = null;
      if (dy > 90 && !guard) return close();
      if (dy > 90) ask();
      sh.animate([{ transform: `translateY(${dy}px)` }, { transform: 'translateY(0)' }], { duration: 380, easing: E.soft });
      sh.style.transform = '';
    };
    sh.addEventListener('pointerup', end); sh.addEventListener('pointercancel', end);
    return { el: sh, close };
  }

  function iosAlert(title, msg, btns) {
    return new Promise(res => {
      const bd = el('<div class="backdrop" style="background:rgba(0,0,0,.32)"></div>');
      const a = el(`<div class="ios-alert" role="alertdialog"><div class="t">${title}</div><div class="m">${msg}</div><div class="bs">${btns.map((b, i) => `<button data-i="${i}">${b}</button>`).join('')}</div></div>`);
      overlays.append(bd, a);
      bd.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220 });
      a.animate([{ opacity: 0, transform: 'scale(1.18)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 320, easing: E.out });
      a.onclick = e => {
        const b = e.target.closest('button'); if (!b) return;
        a.animate([{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(.96)' }], { duration: 200, fill: 'forwards' });
        bd.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: 'forwards' }).finished.then(() => { a.remove(); bd.remove(); });
        res(+b.dataset.i);
      };
    });
  }

  // a band of water that rises over the whole screen; `midway` runs while it covers everything
  const wavePath = (w, h, amp = 9, per = 100) => {
    let d = `M0 ${h / 2}`;
    for (let x = 0; x < w; x += per / 2) d += ` Q${x + per / 4} ${(x / (per / 2)) % 2 ? h / 2 + amp : h / 2 - amp} ${x + per / 2} ${h / 2}`;
    return d + ` V${h} H0 Z`;
  };
  async function waveTx(midway, color = '#14C1E6') {
    const w = el(`<div class="wave-tx" style="--wc:${color}"><svg viewBox="0 0 800 32" preserveAspectRatio="none"><path d="${wavePath(800, 32)}"/></svg><div class="body"></div></div>`);
    overlays.append(w);
    await w.animate([{ transform: 'translateY(102%)' }, { transform: 'translateY(-44px)' }], { duration: 950, easing: 'cubic-bezier(.55,0,.25,1)', fill: 'forwards' }).finished;
    await midway?.();
    await w.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 450, easing: 'ease', fill: 'forwards' }).finished;
    w.remove();
  }

  // panda silhouette that fills with water
  function pandaFill({ drips = false } = {}) {
    const wv = c => `<svg class="w ${c}" viewBox="0 0 200 16" preserveAspectRatio="none"><path d="M0 8 Q12.5 0 25 8 T50 8 T75 8 T100 8 T125 8 T150 8 T175 8 T200 8 V16 H0Z"/></svg>`;
    const node = el(`<div class="pfill">
      <div class="sil"><div class="water">${wv('b')}${wv('')}${[16, 34, 55, 72, 86].map((x, i) => `<i class="bubble" style="left:${x}%;animation-delay:${i * .7}s"></i>`).join('')}</div></div>
      ${drips ? '<i class="drip" style="left:24%"></i><i class="drip" style="left:68%"></i>' : ''}
    </div>`);
    const water = $('.water', node);
    let level = 0;
    const h = v => v <= 0 ? '0%' : `calc(${(v * 100).toFixed(2)}% + 3px)`;
    water.style.visibility = 'hidden';
    return {
      node,
      get level() { return level; },
      set(p, ms = 1500, delay = 0) {
        p = clamp(p, 0, 1);
        const from = level; level = p;
        if (p > 0) water.style.visibility = '';
        water.animate([{ height: h(from) }, { height: h(p) }], { duration: ms, delay, easing: 'cubic-bezier(.3,1.2,.5,1)', fill: 'both' })
          .finished.then(() => { if (level <= 0) water.style.visibility = 'hidden'; });
      },
      surfaceY() { const r = localRect(node); return r.y + r.h * (1 - level); },
    };
  }

  // full-screen drink picker with amount scroller; the cup flies into the panda on add
  function openDrink(d, { onAdd, target }) {
    const ps = presets();
    let idx = defaultIdx(), busy = false;
    const lvl = i => .42 + .54 * i / (ps.length - 1);
    const m = el(`<div class="drink-modal" style="--c:${d.btn || d.color}" role="dialog" aria-label="Add ${esc(d.name)}">
      <button class="round-x" aria-label="Close">${I.close}</button>
      <div class="cup-zone"><div class="cupw">${A.vessel(d, lvl(idx), { wave: true, bubbles: d.id !== 'milk' && d.shape !== 'cutting' })}</div><div class="drag-hint">${I.up}${I.down}</div></div>
      <div class="amounts">${ps.map((ml, i) => `<button data-i="${i}">${fmt(ml)}</button>`).join('')}</div>
      <div class="drink-actions">
        <button class="side" data-s="-1" aria-label="Smaller">${I.minus}</button>
        <button class="add-btn">+ ${esc(d.name.toUpperCase())}</button>
        <button class="side" data-s="1" aria-label="Bigger">${I.plus}</button>
      </div>
    </div>`);
    overlays.append(m);
    const cup = $('.cupw', m), liq = $('.liq', m), am = $('.amounts', m), hint = $('.drag-hint', m);
    const items = $$('.amounts button', m);
    const W = 140;
    const setIdx = (i, scroll = true) => {
      i = clamp(i, 0, ps.length - 1);
      if (i !== idx) cup.animate([{ transform: 'scale(1)' }, { transform: `scale(${i > idx ? 1.04 : .97})` }, { transform: 'scale(1)' }], { duration: 300, easing: E.out });
      idx = i;
      items.forEach((b, j) => b.classList.toggle('on', j === idx));
      liq.style.transform = `translateY(${A.liquidY(d, lvl(idx))}px)`;
      if (scroll) am.scrollTo({ left: idx * W, behavior: 'smooth' });
    };
    am.scrollLeft = idx * W; setIdx(idx, false);
    let raf = 0;
    am.addEventListener('scroll', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { const i = Math.round(am.scrollLeft / W); if (i !== idx) setIdx(i, false); }); });
    items.forEach(b => b.onclick = () => setIdx(+b.dataset.i));
    $$('.side', m).forEach(b => b.onclick = () => setIdx(idx + +b.dataset.s));

    // entrance
    m.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: 'ease' });
    cup.animate([{ transform: 'translateY(160px) scale(.35)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 620, easing: E.soft });
    rise(am, 120, 30); rise($('.drink-actions', m), 200, 30); pop($('.round-x', m), 250);
    const hintT = setTimeout(() => hint.classList.add('on'), 1100);

    // drag up/down on the cup to change the amount
    const zone = $('.cup-zone', m);
    let y0 = null, i0 = 0;
    zone.addEventListener('pointerdown', e => { y0 = e.clientY; i0 = idx; zone.setPointerCapture(e.pointerId); hint.classList.remove('on'); clearTimeout(hintT); });
    zone.addEventListener('pointermove', e => { if (y0 == null) return; setIdx(i0 + Math.round((y0 - e.clientY) / scaleK() / 34)); });
    zone.addEventListener('pointerup', () => { y0 = null; });

    const close = () => {
      clearTimeout(hintT);
      cup.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(80px) scale(.6)', opacity: 0 }], { duration: 260, easing: 'ease-in', fill: 'forwards' });
      m.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, delay: 60, fill: 'forwards' }).finished.then(() => m.remove());
    };
    $('.round-x', m).onclick = close;

    $('.add-btn', m).onclick = async () => {
      if (busy) return; busy = true; clearTimeout(hintT); hint.classList.remove('on');
      const ml = ps[idx];
      const t = target(), c = localRect(cup);
      const dx = (t.x + t.w / 2) - (c.x + c.w / 2), dy = (t.y + t.h * .82) - (c.y + c.h / 2);
      $$('.amounts, .drink-actions, .round-x', m).forEach(n => n.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, fill: 'forwards' }));
      m.animate([{ backgroundColor: '#fff' }, { backgroundColor: 'rgba(255,255,255,0)' }], { duration: 520, delay: 140, fill: 'forwards' });
      await cup.animate([
        { transform: 'none', opacity: 1 },
        { transform: `translate(0px, -22px) scale(1.04)`, opacity: 1, offset: .18 },
        { transform: `translate(${dx * .6}px, ${dy * .55}px) scale(.42)`, opacity: .95, offset: .65 },
        { transform: `translate(${dx}px, ${dy}px) scale(.16)`, opacity: 0 },
      ], { duration: 820, easing: 'cubic-bezier(.45,0,.55,1)', fill: 'forwards' }).finished;
      m.remove();
      onAdd(d, ml);
    };
  }

  // ======================================================================
  //  SCREENS
  // ======================================================================

  // ---- Splash: the panda logo assembles itself
  SCR.splash = {
    build: () => el(`<section>${A.logo()}<div class="splash-word">${[...'Panda'].map(c => `<span>${c}</span>`).join('')}</div></section>`),
    async enter(n, sc) {
      const g = s => $(s, n);
      g('.lg-head').animate([{ transform: 'scale(0)' }, { transform: 'scale(1.12)', offset: .6 }, { transform: 'scale(1)' }], { duration: 620, easing: E.out, fill: 'backwards' });
      [['.lg-ear.l', 200], ['.lg-ear.r', 260]].forEach(([s, d]) => g(s).animate([{ transform: 'translateY(26px) scale(0)' }, { transform: 'none' }], { duration: 560, delay: d, easing: E.spring, fill: 'backwards' }));
      [['.lg-patch.l', 360], ['.lg-patch.r', 400]].forEach(([s, d]) => g(s).animate([{ transform: 'scale(0) rotate(-30deg)' }, { transform: 'none' }], { duration: 520, delay: d, easing: E.spring, fill: 'backwards' }));
      [['.lg-eye.l', 520], ['.lg-eye.r', 560], ['.lg-nose', 620], ['.lg-blush', 680]].forEach(([s, d]) => pop(g(s), d, 0));
      g('.lg-drop').animate([
        { transform: 'translateY(-120px)', opacity: 0 }, { transform: 'translateY(-120px)', opacity: 1, offset: .05 },
        { transform: 'translateY(14px) scale(.9,1.15)', opacity: 1, offset: .7 }, { transform: 'translateY(16px) scale(2.2,.2)', opacity: 0 },
      ], { duration: 700, delay: 760, easing: 'cubic-bezier(.55,0,1,.45)', fill: 'both' });
      $$('.splash-word span', n).forEach((s, i) => s.animate([{ transform: 'translateY(26px) scale(.6)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 520, delay: 820 + i * 60, easing: E.spring, fill: 'backwards' }));
      await sc.wait(1240);
      const r = localRect(g('.lg-head'));
      burst(r.x + r.w / 2, r.y + 6, { n: 9, dist: 40, size: 6, color: '#22C4EA' });
      await sc.wait(260);
      $$('.lg-eye', n).forEach(e => e.animate([{ transform: 'scaleY(1)' }, { transform: 'scaleY(.1)' }, { transform: 'scaleY(1)' }], { duration: 260 }));
      await sc.wait(700);
      $('.logo', n).animate([{ transform: 'none' }, { transform: 'scale(1.08)', offset: .3 }, { transform: 'scale(.2)', opacity: 0 }], { duration: 420, easing: 'ease-in', fill: 'forwards' });
      $('.splash-word', n).animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(10px)' }], { duration: 300, fill: 'forwards' });
      await sc.wait(300);
      go(S.onboarded ? 'home' : 'welcome');
    },
  };

  // ---- Welcome: a reel of animal friends that lands on the panda
  SCR.welcome = {
    build(sc) {
      const n = el(`<section>
      ${A.hands()}
      <h1 class="title">Track your intake</h1>
      <div class="reel"><div class="reel-track">
        ${A.critters.map(f => `<div>${f()}</div>`).join('')}
        <div class="hero-slot"></div>
      </div></div>
      <div class="welcome-bar"><span class="lang">${I.globe}EN</span><button class="btn get">GET STARTED</button></div>
    </section>`);
      const sip = keyed('sip', { cls: 'hero-panda', alt: 'Panda sipping a glass of water', autoplay: false });
      $('.hero-slot', n).append(sip.node); n._sip = sip; sc.onKill(sip.stop);
      return n;
    },
    async enter(n, sc) {
      pop($('.hands', n), 100); rise($('.title', n), 160); rise($('.welcome-bar', n), 260, 40);
      $('.get', n).onclick = () => { fx.clear(); go('firstsip'); };
      const track = $('.reel-track', n), slides = [...track.children], N = slides.length - 1;
      slides[0].firstElementChild.animate([{ transform: 'translateY(40px) scale(.7)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 620, delay: 200, easing: E.spring, fill: 'backwards' });
      await sc.wait(1000);
      for (let i = 1; i <= N; i++) {
        track.animate([{ transform: `translateX(${-(i - 1) * 100}%)` }, { transform: `translateX(${-i * 100}%)` }], { duration: 340, easing: 'cubic-bezier(.75,0,.2,1)' });
        track.style.transform = `translateX(${-i * 100}%)`;
        await sc.wait(330);
        slides[i].firstElementChild.animate([{ transform: 'scale(1.05,.95)' }, { transform: 'scale(.98,1.03)' }, { transform: 'none' }], { duration: 320, easing: 'ease-out' });
        if (i < N) await sc.wait(250);
      }
      const hero = $('.hero-panda', n);
      hero.animate([{ transform: 'scale(.86,1.1)' }, { transform: 'scale(1.08,.92)' }, { transform: 'scale(.98,1.02)' }, { transform: 'none' }], { duration: 640, easing: 'ease-out' });
      const r = localRect(hero);
      fx.confetti({ x: r.x + r.w / 2, y: r.y + r.h * .35, n: 150, power: 12 });
      let k = 0; sc.every(() => { if (k++ < 10) fx.confetti({ rain: true, n: 16 }); }, 420);
      await sc.wait(450);
      n._sip.play();                       // and the panda takes a sip
    },
  };

  // ---- First sip: units sheet, then add a drink and watch the panda fill
  SCR.firstsip = {
    build(sc) {
      const n = el(`<section>
        <button class="skip">SKIP</button>
        <div class="head"><h1 class="title">Add your first sip</h1><div class="amount" style="opacity:0">0ml</div></div>
        <div class="stage-panda"></div>
        <button class="sip-btn" aria-label="Add water"><i class="halo"></i>${A.vessel(DRINKS[0], .9)}<i class="tag">${I.plus}</i><span class="lbl">WATER</span></button>
      </section>`);
      const f = pandaFill({ drips: true });
      $('.stage-panda', n).append(f.node);
      n._fill = f;
      return n;
    },
    async enter(n, sc) {
      const f = n._fill, btn = $('.sip-btn', n);
      rise($('.title', n), 80); rise(f.node, 120, 30, 700); pop(btn, 300);
      $('.skip', n).onclick = () => go('reminders');
      btn.onclick = () => {
        btn.animate([{ transform: 'scale(1)' }, { transform: 'scale(.88)' }, { transform: 'scale(1)' }], { duration: 260 });
        openDrink(DRINKS[0], {
          target: () => localRect(f.node),
          onAdd: async (d, ml) => {
            S.log.push({ id: Date.now(), d: d.id, ml, hyd: Math.round(ml * d.hyd), t: Date.now() }); save();
            $$('.drip', n).forEach(x => x.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: 'forwards' }));
            f.set(total() / S.goal, 1400);
            const r = localRect(f.node);
            burst(r.x + r.w * .5, r.y + r.h * .9, { n: 14, dist: 70, size: 8 });
            const t = $('.title', n), a = $('.amount', n);
            t.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(-14px)' }], { duration: 260, fill: 'forwards' });
            a.style.opacity = 1; rise(a, 160, 16);
            countUp(a, 0, total(), 1100);
            $('.halo', btn).animate([{ opacity: 1 }, { opacity: 0, transform: 'scale(1.6)' }], { duration: 500, fill: 'forwards' });
            const br = localRect(btn); burst(br.x + br.w / 2, br.y + br.h / 2, { n: 8, dist: 36, size: 6 });
            await sc.wait(2000);
            go('reminders');
          },
        });
      };
      await sc.wait(650);
      sheet(`<h3>Choose your<br>units</h3>
        <div class="stack"><button class="pill-btn" data-u="oz">oz (ounces)</button><button class="pill-btn" data-u="ml">ml (milliliters)</button></div>`,
        { cls: 'units' });
      $$('.units .pill-btn').forEach(b => b.onclick = e => {
        S.unit = b.dataset.u; save();
        b.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.08)' }, { transform: 'scale(1)' }], { duration: 220 });
        setTimeout(() => $('.units .round-x')?.click(), 160);
      });
    },
  };

  // ---- Smart reminders: jumping panda, rotating notification banners, permission prompt
  const NOTES = [
    ['Water reduces stress', ''], ['1 cup left.', 'You got this!'], ['Bamboo break!', 'Time for a quick sip'],
    ['Your panda is thirsty', 'Top up with a glass of water'],
  ];
  SCR.reminders = {
    build: () => el(`<section>
      <button class="skip">SKIP</button>
      <h1 class="title">Smart Reminders</h1>
      <p class="sub">Gentle nudges when you forget to drink water</p>
      <div class="r-card">
        <div class="clip"><i class="ray" style="left:56%"></i><i class="ray" style="left:74%;animation-delay:-2.4s"></i>${A.skyline()}<i class="leap-slot"></i>${A.bushes()}</div>
      </div>
      <button class="btn remind">Remind me to drink water</button>
    </section>`),
    async enter(n, sc) {
      rise($('.title', n), 60); rise($('.sub', n), 120);
      const card = $('.r-card', n), clip = $('.clip', n);
      card.animate([{ transform: 'translateY(40px) scale(.92)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 700, delay: 140, easing: E.soft, fill: 'backwards' });
      rise($('.remind', n), 260, 40);
      // notifications
      let k = 0, curN = null;
      const showNote = () => {
        const [t, s] = NOTES[k++ % NOTES.length];
        const d = new Date(); const time = `${d.getHours() % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')} ${d.getHours() < 12 ? 'AM' : 'PM'}`;
        const nn = el(`<div class="notif"><i class="app-ic"></i><div class="tx">${t}${s ? `<small>${s}</small>` : ''}</div><time>${time}</time></div>`);
        if (curN) { const o = curN; o.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(-30px) scale(.9)', opacity: 0 }], { duration: 320, easing: 'ease-in', fill: 'forwards' }).finished.then(() => o.remove()); }
        card.append(nn); curN = nn;
        nn.animate([{ transform: 'translateY(-90px) scale(.9)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 620, delay: curN ? 120 : 0, easing: E.soft, fill: 'backwards' });
      };
      await sc.wait(500); showNote(); sc.every(showNote, 2600);
      // leaves kick up each time the panda lands
      const leaves = () => {
        for (let i = 0; i < 4; i++) {
          const l = el(`<i class="leaf" style="left:${44 + Math.random() * 12}%;bottom:15%;background:${['#5CC85A', '#8FDB6B', '#3FB25A'][i % 3]}"></i>`);
          clip.append(l);
          const dx = (Math.random() - .5) * 140, up = 40 + Math.random() * 50;
          l.animate([
            { transform: 'translate(0,0) rotate(0)', opacity: 1 },
            { transform: `translate(${dx * .6}px, ${-up}px) rotate(${180 * Math.sign(dx)}deg)`, opacity: 1, offset: .45 },
            { transform: `translate(${dx}px, ${-up * .4}px) rotate(${360 * Math.sign(dx)}deg)`, opacity: 0 },
          ], { duration: 1100 + Math.random() * 300, easing: 'ease-out' }).finished.then(() => l.remove());
        }
      };
      // the clip: crouch, take off ~1.1s, land ~3.6s, settle, loop (5s)
      let last = 0;
      const crossed = (a, b, t) => a < t && b >= t;
      const leap = keyed('leap', { cls: 'leap', alt: 'Panda leaping for joy', still: 2.2, onFrame: t => {
        if (crossed(last, t, 1.05) || crossed(last, t, 3.55)) leaves();
        last = t;
      } });
      $('.leap-slot', n).replaceWith(leap.node); sc.onKill(leap.stop);

      const next = () => waveTx(() => go('goal', { instant: true }));
      $('.skip', n).onclick = next;
      $('.remind', n).onclick = async () => {
        const i = await iosAlert('“Panda” Would Like to Send You Notifications', 'Notifications may include alerts, sounds and icon badges. These can be configured in Settings.', ['Don’t Allow', 'Allow']);
        S.reminders = i === 1; save();
        next();
      };
    },
  };

  // ---- Goal calculator
  const LBL = {
    sex: { male: 'Male', female: 'Female', pregnant: 'Pregnant', breastfeeding: 'Breastfeeding', none: 'Prefer not to say' },
    activity: { low: 'Low activity', medium: 'Medium activity', high: 'High activity' },
    climate: { cold: 'Cold', temperate: 'Temperate', hot: 'Hot' },
  };
  const SEX_IC = { male: I.male, female: I.female, pregnant: I.pregnant, breastfeeding: I.bottle, none: I.dots };
  const ACT_IC = { low: I.leaf, medium: I.shoe, high: I.flame };
  const CLI_IC = { cold: I.snow, temperate: I.climate, hot: I.sun };
  SCR.goal = {
    light: true,
    build(sc) {
      const ices = ['left:-26px;top:20%;width:84px', 'right:-22px;top:27%;width:74px', 'left:-34px;top:57%;width:96px', 'right:-30px;top:64%;width:80px', 'left:62%;top:3%;width:38px', 'right:40px;top:88%;width:56px', 'left:22%;top:87%;width:44px'];
      const n = el(`<section>
        <div class="goal-bg">
          ${ices.map(st => `<div style="position:absolute;${st}">${A.ice()}</div>`).join('')}
          ${Array.from({ length: 8 }, (_, i) => `<i class="tw" style="left:${(i * 37) % 95 + 2}%;top:${(i * 53) % 90 + 5}%;animation-delay:${(i % 5) * .5}s"></i>`).join('')}
        </div>
        <button class="skip">SKIP</button>
        <div class="goal-label"><span class="gl">Common goal</span><i>i</i></div>
        <div class="goal-num">2000ml</div>
        <div class="goal-sub">Calculate your goal</div>
        <div class="goal-rows">
          <button class="grow" data-k="sex"><span></span>${I.person}</button>
          <button class="grow" data-k="weight"><span></span>${I.scale}</button>
          <button class="grow" data-k="activity"><span></span>${I.shoe}</button>
          <button class="grow" data-k="climate"><span></span>${I.climate}</button>
        </div>
        <button class="custom-link">CUSTOM GOAL</button>
      </section>`);
      const swim = keyed('swim', { cls: 'swim', alt: 'Panda swimming across', still: 2.5, fallback: null });
      $('.goal-bg', n).append(swim.node); sc.onKill(swim.stop);
      $$('.goal-bg .ice', n).forEach((s, i) => s.style.animationDelay = `${-i * 1.3}s`);
      return n;
    },
    async enter(n, sc) {
      const P = S.profile, num = $('.goal-num', n);
      let shown = calcGoal();
      num.textContent = fmt(shown);
      const ready = () => !!(P.custom || (P.sex && P.weight));
      let doneBtn = null;
      const paint = () => {
        const rows = $$('.grow', n);
        rows[0].firstChild.textContent = P.sex ? LBL.sex[P.sex] : 'Sex';
        rows[1].firstChild.textContent = P.weight ? `${P.weight} ${P.wUnit}` : 'Weight';
        rows[2].firstChild.textContent = LBL.activity[P.activity];
        rows[3].firstChild.textContent = LBL.climate[P.climate];
        rows[0].classList.toggle('set', !!P.sex); rows[1].classList.toggle('set', !!P.weight);
        rows[2].classList.add('set'); rows[3].classList.add('set');
        $('.gl', n).textContent = P.custom ? 'Custom goal' : ready() ? 'Recommended goal' : 'Common goal';
        $('.goal-sub', n).textContent = ready() ? 'Your hydration goal' : 'Calculate your goal';
        if (ready() && !doneBtn) {
          doneBtn = el('<button class="done-pill">DONE</button>');
          n.append(doneBtn); pop(doneBtn, 0, .2);
          $('.skip', n).animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' });
          doneBtn.onclick = finish;
        }
      };
      const refresh = () => {
        paint();
        const g = calcGoal();
        if (g === shown) return;
        countUp(num, shown, g, 900); shown = g;
        num.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.1)' }, { transform: 'scale(1)' }], { duration: 520, easing: E.out });
        const r = localRect(num);
        burst(r.x + r.w / 2, r.y + r.h / 2, { n: 18, dist: 120, size: 16, color: 'rgba(255,255,255,.75)', host: n, dur: 800 });
        burst(r.x + r.w / 2, r.y + r.h / 2, { n: 10, dist: 70, size: 9, color: 'rgba(255,255,255,.9)', host: n, dur: 650 });
      };
      const finish = () => { S.goal = calcGoal(); save(); go('feel'); };
      $('.skip', n).onclick = finish;
      paint();
      // entrance
      [$('.goal-label', n), num, $('.goal-sub', n)].forEach((x, i) => rise(x, 200 + i * 70, 20));
      $$('.grow', n).forEach((x, i) => rise(x, 420 + i * 80, 30));
      rise($('.custom-link', n), 760);

      const pick = (key, title, opts, icons) => {
        const sh = sheet(`${title ? `<h3>${title}</h3>` : '<div style="height:34px"></div>'}<div class="stack">${Object.entries(opts).map(([v, l]) => `<button class="opt ${P[key] === v ? 'on' : ''}" data-v="${v}">${l}${icons[v]}</button>`).join('')}</div><p class="note">Your personal information stays on this device</p>`);
        $$('.opt', sh.el).forEach((b, i) => {
          rise(b, 120 + i * 45, 18, 420);
          b.onclick = () => {
            P[key] = b.dataset.v; if (key !== 'activity' && key !== 'climate') P.custom = null; save();
            $$('.opt', sh.el).forEach(o => o.classList.toggle('on', o === b));
            setTimeout(() => { sh.close(); refresh(); }, 220);
          };
        });
      };
      const weightSheet = () => {
        let u = P.wUnit, v = P.weight || (u === 'kg' ? 70 : 154);
        const sh = sheet(`<h3>Weight</h3>
          <div class="wheel-wrap"><div style="position:relative"><i class="wheel-band"></i><div class="wheel"></div></div><div class="unit-tg"><button data-u="kg">kg</button><button data-u="lbs">lbs</button></div></div>
          <p class="note">Your personal information stays on this device</p><button class="btn wdone">DONE</button>`);
        const wh = $('.wheel', sh.el);
        const range = () => u === 'kg' ? [30, 200] : [66, 440];
        const build = () => {
          const [a, b] = range();
          wh.innerHTML = Array.from({ length: b - a + 1 }, (_, i) => `<button tabindex="-1">${a + i}</button>`).join('');
          wh.scrollTop = (v - a) * 44; mark();
          $$('.unit-tg button', sh.el).forEach(x => x.classList.toggle('on', x.dataset.u === u));
        };
        const mark = () => { const [a] = range(); const i = Math.round(wh.scrollTop / 44); v = a + i; [...wh.children].forEach((c, j) => c.classList.toggle('on', j === i)); };
        let raf = 0; wh.addEventListener('scroll', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(mark); });
        wh.addEventListener('click', e => { const b = e.target.closest('button'); if (b) wh.scrollTo({ top: [...wh.children].indexOf(b) * 44, behavior: 'smooth' }); });
        $$('.unit-tg button', sh.el).forEach(b => b.onclick = () => {
          if (b.dataset.u === u) return;
          v = Math.round(u === 'kg' ? v / 0.4536 : v * 0.4536); u = b.dataset.u; build();
        });
        requestAnimationFrame(build);
        $('.wdone', sh.el).onclick = () => { P.weight = v; P.wUnit = u; P.custom = null; save(); sh.close(); refresh(); };
      };
      const customSheet = () => {
        const step = S.unit === 'oz' ? 2 * OZ : 50;
        let v = calcGoal();
        const sh = sheet(`<h3>Custom goal</h3><div class="stepper"><button data-s="-1" aria-label="Less">${I.minus}</button><b>${fmt(v)}</b><button data-s="1" aria-label="More">${I.plus}</button></div><button class="btn cdone">SET GOAL</button>`);
        const b = $('.stepper b', sh.el);
        $$('.stepper button', sh.el).forEach(x => x.onclick = () => {
          v = clamp(v + step * +x.dataset.s, 500, 6000); b.textContent = fmt(v);
          b.animate([{ transform: `translateY(${x.dataset.s > 0 ? -6 : 6}px)`, opacity: .5 }, { transform: 'none', opacity: 1 }], { duration: 220 });
        });
        $('.cdone', sh.el).onclick = () => { P.custom = Math.round(v); save(); sh.close(); refresh(); };
      };
      $$('.grow', n).forEach(b => b.onclick = () => {
        const k = b.dataset.k;
        if (k === 'sex') pick('sex', '', LBL.sex, SEX_IC);
        if (k === 'weight') weightSheet();
        if (k === 'activity') pick('activity', 'Activity', LBL.activity, ACT_IC);
        if (k === 'climate') pick('climate', 'Climate', LBL.climate, CLI_IC);
      });
      $('.custom-link', n).onclick = customSheet;
    },
  };

  // ---- Feel your best: before/after cards
  SCR.feel = {
    build: () => el(`<section>
      <h1 class="title">Feel your best<br>every day</h1>
      <div class="cards">
        <div class="fcard bad"><h4>When<br>dehydrated</h4>
          <ul>${['Constant fatigue during the day', 'More sensitive to stress', 'Brain fog and headaches'].map(t => `<li>${I.x}<span>${t}</span></li>`).join('')}</ul>
          <div class="art"><img src="${IMG.panda}" alt="Tired panda">
            <i style="position:absolute;left:6%;top:22%">${A.swirl('#F58A6B')}</i><i style="position:absolute;right:6%;top:12%">${A.swirl('#9AD14B')}</i><i style="position:absolute;left:42%;top:4%">${A.swirl('#F2689E')}</i>
          </div></div>
        <div class="fcard good"><h4>When drinking more water</h4>
          <ul>${['Wake up feeling refreshed', 'Feel calmer and in control', 'Focus better and get more done'].map(t => `<li>${I.check}<span>${t}</span></li>`).join('')}</ul>
          <div class="art"><img src="${IMG.panda}" alt="Happy panda">
            <i style="position:absolute;left:4%;top:6%">${A.sparkle('#FFC83D')}</i><i style="position:absolute;right:6%;top:0">${A.sparkle('#fff')}</i><i style="position:absolute;right:34%;top:2%">${A.sparkle('#FFC83D')}</i>
          </div></div>
        <div class="go-arrow">${I.arrow}</div>
      </div>
      <button class="btn feel">Feel my best!</button>
    </section>`),
    async enter(n, sc) {
      $$('.fcard .swirl', n).forEach((s, i) => { s.style.position = 'static'; s.style.animationDuration = `${1.4 + i * .3}s`; });
      $$('.fcard .sparkle', n).forEach((s, i) => { s.style.position = 'static'; s.style.animationDelay = `${i * .35}s`; });
      rise($('.title', n), 60);
      const bad = $('.fcard.bad', n), good = $('.fcard.good', n);
      bad.animate([{ transform: 'translateX(-70px) rotate(-6deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 720, delay: 160, easing: E.soft, fill: 'backwards' });
      good.animate([{ transform: 'translateX(90px) rotate(6deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 760, delay: 340, easing: E.soft, fill: 'backwards' });
      $$('.bad li', n).forEach((li, i) => rise(li, 520 + i * 90, 12, 420));
      $$('.good li', n).forEach((li, i) => { rise(li, 760 + i * 110, 12, 420); pop($('svg', li), 820 + i * 110, 0); });
      const arrow = $('.go-arrow', n);
      pop(arrow, 1100, 0);
      await sc.wait(1700);
      arrow.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(5px)' }, { transform: 'translateX(0)' }], { duration: 1100, iterations: Infinity, easing: 'ease-in-out' });
      $('.feel', n).onclick = () => {
        [bad, good, arrow].forEach((c, i) => c.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateX(-120%) rotate(-4deg)', opacity: 0 }], { duration: 420, delay: i * 50, easing: 'cubic-bezier(.5,0,.75,0)', fill: 'forwards' }));
        setTimeout(() => go('analyzing'), 300);
      };
    },
    // enter() is async but rise() of the button must happen immediately
  };

  // ---- Analyzing: rings of dots shimmer while progress bars fill
  const BARS = [
    { t: 'Analyzing your data', c: '#26C3EC', bg: '#DDF6FD' },
    { t: 'Personalizing goals', c: '#3E7BE6', bg: '#E1EAFB' },
    { t: 'Playing with pandas', c: '#F27CB4', bg: '#FDE6F1' },
  ];
  SCR.analyzing = {
    build: () => el(`<section>
      <div class="orb"><canvas width="290" height="290"></canvas><div class="face"></div></div>
      <div class="bars">${BARS.map(b => `<div class="bar"><label style="color:${b.c}">${b.t}</label><div class="row"><div class="track" style="background:${b.bg}"><div class="fill" style="background:${b.c}"></div></div><span class="pc" style="color:${b.c}">0%</span><span class="ok" style="background:${b.c}">${I.check}</span></div></div>`).join('')}</div>
    </section>`),
    async enter(n, sc) {
      const cv = $('canvas', n), ctx = cv.getContext('2d');
      const PAL = [[61, 213, 243], [63, 127, 224], [138, 106, 224], [240, 122, 184], [61, 213, 243]];
      const RINGS = [{ r: 132, n: 26, s: 7.2 }, { r: 112, n: 26, s: 5.2 }, { r: 94, n: 22, s: 3.8 }, { r: 78, n: 18, s: 2.8 }];
      const t0 = performance.now();
      pop($('.face', n), 200, .2);
      sc.loop(now => {
        const t = now - t0, intro = Math.min(1, t / 900), ei = 1 - Math.pow(1 - intro, 3);
        const k = pxRatio(), px = Math.round(290 * k);
        if (cv.width !== px) { cv.width = cv.height = px; }
        ctx.setTransform(px / 290, 0, 0, px / 290, 0, 0); ctx.clearRect(0, 0, 290, 290);
        RINGS.forEach((R, k) => {
          for (let j = 0; j < R.n; j++) {
            const a = j / R.n * Math.PI * 2 + k * .12 + t * .00008 * (k % 2 ? 1 : -1);
            let u = ((a / (Math.PI * 2)) + t * .00022) % 1; if (u < 0) u += 1;
            const seg = u * 4, i0 = Math.floor(seg), f = seg - i0;
            const c = PAL[i0].map((v, q) => Math.round(v + (PAL[i0 + 1][q] - v) * f));
            const pulse = .55 + .45 * Math.sin(a * 3 - t * .0042 + k * .9);
            const rr = R.r * (.55 + .45 * ei);
            ctx.globalAlpha = (.35 + .65 * pulse) * ei;
            ctx.fillStyle = `rgb(${c})`;
            ctx.beginPath(); ctx.arc(145 + Math.cos(a) * rr, 145 + Math.sin(a) * rr, R.s * (.5 + .6 * pulse), 0, 6.283); ctx.fill();
          }
        });
      });
      $$('.bar', n).forEach((b, i) => rise(b, 300 + i * 90, 16));
      await sc.wait(700);
      for (const b of $$('.bar', n)) {
        const fill = $('.fill', b), pc = $('.pc', b), dur = 1500 + Math.random() * 400, st = performance.now();
        await new Promise(res => {
          const step = now => {
            if (!sc.alive) return;
            const p = Math.min(1, (now - st) / dur);
            const e = p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
            const v = Math.round(e * 100);
            fill.style.width = v + '%'; pc.textContent = v + '%';
            p < 1 ? requestAnimationFrame(step) : res();
          };
          requestAnimationFrame(step);
        });
        b.classList.add('done'); pop($('.ok', b), 0, .2);
        await sc.wait(220);
      }
      await sc.wait(600);
      S.onboarded = true; save();
      go('home', { fromOnboarding: true });
    },
  };

  // ---- Home
  const drinkTile = d => `<button class="drink${d.custom ? ' mine' : ''}" data-id="${esc(d.id)}" aria-label="Add ${esc(d.name)}"><div class="ico">${A.vessel(d, .9)}<i class="tag">${I.plus}</i></div><span>${esc(d.name.toUpperCase())}</span></button>`;

  // ---- making your own drink: one form. Name and cup are required; colour and water share have defaults.
  const QUICK = [
    { name: 'Masala chai', shape: 'cutting', color: '#C98A55', hyd: .9 },
    { name: 'Nimbu pani', shape: 'glass', color: '#7CC63A', hyd: 1 },
    { name: 'Mango lassi', shape: 'glass', color: '#FFAA0E', hyd: .75 },
    { name: 'Coconut water', shape: 'bottle', color: '#1EC3E8', hyd: 1 },
    { name: 'Cold coffee', shape: 'takeaway', color: '#6A4027', hyd: .75 },
  ];
  const HYD = [[1, '100%', 'Water'], [.9, '90%', 'Chai, milk'], [.75, '75%', 'Coffee, lassi'], [.5, '50%', 'Sweet, fizzy']];
  const NAME_MAX = 16;
  const FIELD = { name: 'a name', shape: 'a cup' };

  function newDrinkSheet(onSave) {
    const f = { name: '', shape: null, color: CUP_COLOURS[1][0], hyd: 1 };
    const dirty = () => !!(f.name.trim() || f.shape);
    const sh = sheet(`<h3>New drink</h3><p class="nd-legend">Fields marked <i class="req">*</i> are required</p>
      <div class="nd-scroll">
        <div class="nd-pin"><div class="nd-card" aria-live="polite"><div class="nd-cup"></div><div class="nd-meta"><b class="nd-title"></b><span class="nd-sum"></span></div></div></div>
        <div class="nd-group" data-f="name"><label class="nd-lab" for="nd-name">Name <i class="req" aria-hidden="true">*</i><em class="count"></em></label><input id="nd-name" maxlength="${NAME_MAX}" placeholder="e.g. Masala chai" autocomplete="off" enterkeyhint="next" aria-required="true" aria-describedby="nd-name-err"><p class="nd-err" id="nd-name-err"></p></div>
        <div class="nd-quick"><span>Or start from a favourite</span><div class="chips">${QUICK.map((q, i) => `<button type="button" data-q="${i}">${A.vessel({ ...q, tint: tintOf(q.color) }, .8)}${q.name}</button>`).join('')}</div></div>
        <div class="nd-group" data-f="shape"><div class="nd-lab" id="nd-cup-l">Cup <i class="req" aria-hidden="true">*</i></div><div class="nd-cups" role="radiogroup" aria-labelledby="nd-cup-l" aria-required="true" aria-describedby="nd-shape-err">${CUP_SHAPES.map(([k, l]) => `<button type="button" role="radio" aria-checked="false" data-s="${k}"><span class="cv"></span><span class="cl">${l}</span><i class="ok">${I.check}</i></button>`).join('')}</div><p class="nd-err" id="nd-shape-err"></p></div>
        <div class="nd-group"><div class="nd-lab" id="nd-col-l">Colour <span class="opt-tag">Optional</span></div><div class="nd-cols" role="radiogroup" aria-labelledby="nd-col-l">${CUP_COLOURS.map(([c, l]) => `<button type="button" role="radio" data-c="${c}" style="--c:${c}" class="${LIGHT_SWATCH.includes(c) ? 'lt' : ''}"><i>${I.check}</i><span>${l}</span></button>`).join('')}</div></div>
        <div class="nd-group"><div class="nd-lab" id="nd-w-l">Counts as water <span class="opt-tag">Optional</span></div><div class="nd-seg" role="radiogroup" aria-labelledby="nd-w-l">${HYD.map(([h, l, k]) => `<button type="button" role="radio" data-h="${h}"><b>${l}</b><small>${k}</small></button>`).join('')}</div><p class="nd-help">How much of each sip fills your panda. Plain water counts 100%.</p></div>
      </div>
      <div class="nd-foot"><p class="nd-need" id="nd-need" role="alert"></p><button class="btn nd-save" aria-describedby="nd-need">Add to my drinks</button></div>`,
      { cls: 'nd-sheet', guard: async () => !dirty() || await iosAlert('Discard this drink?', 'What you’ve entered so far will be lost.', ['Keep editing', 'Discard']) === 1 });
    const e = sh.el, input = $('#nd-name', e), scroller = $('.nd-scroll', e), need = $('#nd-need', e), tried = {};
    const taken = n => allDrinks().some(d => d.name.toLowerCase() === n.toLowerCase());
    const ERR = {
      name: () => !f.name.trim() ? 'Give your drink a name' : taken(f.name.trim()) ? `You already have a drink called “${f.name.trim()}”` : '',
      shape: () => f.shape ? '' : 'Choose a cup for your drink',
    };
    const show = (k, msg) => {
      const g = $(`[data-f="${k}"]`, e);
      g.classList.toggle('bad', !!msg);
      const p = $('.nd-err', g); p.innerHTML = msg ? `${I.alert}<span></span>` : ''; if (msg) p.lastChild.textContent = msg;
      (k === 'name' ? input : $('.nd-cups', e)).setAttribute('aria-invalid', msg ? 'true' : 'false');
    };
    // summary beside the button, so a problem below the fold is never missed
    const summary = () => {
      const bad = Object.keys(tried).filter(k => ERR[k]());
      need.innerHTML = bad.length ? `${I.alert}<span>Still needed:</span> ${bad.map(k => `<button type="button" data-go="${k}">${FIELD[k]}</button>`).join('<span>and</span>')}` : '';
      $$('[data-go]', need).forEach(b => b.onclick = () => focusField(b.dataset.go));
      return bad;
    };
    const focusField = k => {
      const g = $(`[data-f="${k}"]`, e);
      g.scrollIntoView({ block: 'center', behavior: 'smooth' });
      g.animate([{ transform: 'none' }, { transform: 'translateX(-8px)' }, { transform: 'translateX(7px)' }, { transform: 'translateX(-4px)' }, { transform: 'none' }], { duration: 380, easing: 'ease-out' });
      (k === 'name' ? input : $('.nd-cups button', e)).focus({ preventScroll: true });
    };
    const serving = () => presets()[defaultIdx()];
    const paint = bounce => {
      const name = f.name.trim(), d = { id: 'preview', name, color: f.color, tint: tintOf(f.color), hyd: f.hyd, shape: f.shape || 'glass' };
      const card = $('.nd-card', e);
      card.style.setProperty('--tint', tintOf(f.color));
      $('.nd-cup', card).innerHTML = f.shape ? A.vessel(d, .8, { wave: true }) : `<i class="nd-empty">${I.cup}</i>`;
      const t = $('.nd-title', card); t.textContent = name || 'Your drink'; t.classList.toggle('ph', !name);
      $('.nd-sum', card).textContent = name && f.shape ? `${fmt(serving())} adds ${fmt(serving() * f.hyd)} to your goal` : !name && !f.shape ? 'Name your drink and pick a cup' : name ? 'Now pick a cup' : 'Now give it a name';
      if (bounce) $('.nd-cup', card).animate([{ transform: 'scale(1)' }, { transform: 'scale(1.12)' }, { transform: 'scale(1)' }], { duration: 380, easing: E.out });
      $('.count', e).textContent = `${f.name.length}/${NAME_MAX}`;
      $$('.nd-quick button', e).forEach(b => { const q = QUICK[+b.dataset.q]; b.classList.toggle('on', q.name === name && q.shape === f.shape && q.color === f.color && q.hyd === f.hyd); });
      $$('.nd-cups button', e).forEach(b => { $('.cv', b).innerHTML = A.vessel({ ...d, shape: b.dataset.s }, .8); const on = b.dataset.s === f.shape; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); });
      $$('.nd-cols button', e).forEach(b => { const on = b.dataset.c === f.color; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); });
      $$('.nd-seg button', e).forEach(b => { const on = +b.dataset.h === f.hyd; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); });
    };
    const recheck = () => { Object.keys(tried).forEach(k => show(k, ERR[k]())); summary(); };
    input.oninput = () => { f.name = input.value; recheck(); paint(); };
    $$('.nd-quick button', e).forEach(b => b.onclick = () => { Object.assign(f, QUICK[+b.dataset.q]); input.value = f.name; recheck(); paint(true); });
    $$('.nd-cups button', e).forEach(b => b.onclick = () => { f.shape = b.dataset.s; recheck(); paint(true); });
    $$('.nd-cols button', e).forEach(b => b.onclick = () => { f.color = b.dataset.c; paint(true); });
    $$('.nd-seg button', e).forEach(b => b.onclick = () => { f.hyd = +b.dataset.h; paint(); });
    const submit = () => {
      ['name', 'shape'].forEach(k => { tried[k] = 1; show(k, ERR[k]()); });
      const bad = summary();
      if (bad.length) { focusField(bad[0]); navigator.vibrate?.(30); return; }
      const d = { id: 'my-' + Date.now(), name: f.name.trim(), color: f.color, tint: tintOf(f.color), hyd: f.hyd, shape: f.shape, custom: true };
      S.drinks = [...myDrinks(), d]; save();
      sh.close(); onSave(d);
    };
    $('.nd-save', e).onclick = submit;
    // Enter: check the name, then move on to the cups, then add
    input.onkeydown = ev => {
      if (ev.key !== 'Enter') return;
      ev.preventDefault();
      tried.name = 1; show('name', ERR.name()); summary();
      if (ERR.name()) return focusField('name');
      if (!f.shape) { input.blur(); return focusField('shape'); }
      submit();
    };
    paint();
    $$('.nd-scroll > *', e).forEach((x, i) => rise(x, 100 + i * 40, 16, 420));
  }

  function toast(msg) {
    const t = el('<div class="toast" role="status"></div>'); t.textContent = msg; overlays.append(t);
    t.animate([{ opacity: 0, transform: 'translate(-50%, -12px)' }, { opacity: 1, transform: 'translate(-50%, 0)' }], { duration: 360, easing: E.out, fill: 'both' });
    setTimeout(() => t.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: 'forwards' }).finished.then(() => t.remove()), 3600);
  }

  function setupSteps() { return [['Set your daily goal', true], ['Log your first drink', S.log.length > 0 || S.firstSip], ['Turn on reminders', S.reminders]]; }
  SCR.home = {
    build() {
      const n = el(`<section>
        <div class="home-top">
          <button class="streak" aria-label="Day streak"><svg class="ring" viewBox="0 0 48 48"><circle cx="24" cy="24" r="21" stroke="#C9F1FB"/><circle class="arc" cx="24" cy="24" r="21" stroke="#0FA9CF" stroke-dasharray="132" stroke-dashoffset="132" transform="rotate(-90 24 24)"/></svg><b>${S.streak || 1}</b><span class="d">day</span></button>
          <button class="menu-btn" aria-label="Today's log">${I.waves}</button>
        </div>
        <div class="amount">0ml</div>
        <p class="sub">Hydration · 0% of your goal</p>
        <div class="stage-panda"></div>
        <div class="drinks">${allDrinks().map(drinkTile).join('')}<button class="drink add-drink" aria-label="Make a new drink"><div class="ico"><i class="plus-ring">${I.plus}</i></div><span>NEW DRINK</span></button></div>
        <button class="setup-pill"><span class="chip">2/3</span><span class="pt">Finish your setup</span><i class="peek"></i></button>
      </section>`);
      const f = pandaFill();
      $('.stage-panda', n).append(f.node);
      n._fill = f;
      return n;
    },
    async enter(n, sc, opt) {
      const f = n._fill, amount = $('.amount', n), sub = $('.sub', n), arc = $('.arc', n), streak = $('.streak', n);
      let shownTotal = 0;
      const pct = () => Math.round(total() / S.goal * 100);
      const paint = (anim = true) => {
        const t = total();
        countUp(amount, shownTotal, t, anim ? 1100 : 0); shownTotal = t;
        sub.textContent = `Hydration · ${pct()}% of your goal`;
        arc.animate([{ strokeDashoffset: getComputedStyle(arc).strokeDashoffset }, { strokeDashoffset: 132 * (1 - Math.min(1, t / S.goal)) }], { duration: 1200, easing: E.out, fill: 'forwards' });
        f.set(t / S.goal, anim ? 1500 : 0);
        const st = setupSteps(), k = st.filter(s => s[1]).length, pill = $('.setup-pill', n);
        $('.chip', pill).textContent = `${k}/3`;
        $('.pt', pill).textContent = k === 3 ? 'You’re all set' : 'Finish your setup';
        pill.classList.toggle('done', k === 3);
      };
      // entrance
      rise($('.home-top', n), 60, -16); rise(amount, 140, 14); rise(sub, 200, 10); rise(f.node, 160, 30, 800);
      $$('.drink', n).forEach((d, i) => rise(d, 320 + i * 55, 36, 600));
      rise($('.setup-pill', n), 520, 40);
      await sc.wait(450);
      paint();
      await sc.wait(500);
      streak.classList.add('open');
      $('.ring', n).animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250, fill: 'forwards' });
      sc.wait(2200).then(() => { streak.classList.remove('open'); $('.ring', n).animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: 250, fill: 'forwards' }); });
      streak.onclick = () => {
        const open = streak.classList.toggle('open');
        $('.ring', n).animate([{ opacity: open ? 1 : 0 }, { opacity: open ? 0 : 1 }], { duration: 250, delay: open ? 0 : 250, fill: 'forwards' });
      };

      // add drinks
      const row = $('.drinks', n), addTile = $('.add-drink', n);
      const wire = b => {
        let held = false, t = 0, x0 = 0;
        if (b.classList.contains('mine')) {
          // press and hold a drink you made to remove it
          const cancel = () => clearTimeout(t);
          b.addEventListener('pointerdown', ev => { held = false; x0 = ev.clientX; t = setTimeout(async () => {
            held = true; const d = drink(b.dataset.id);
            b.animate([{ transform: 'scale(1)' }, { transform: 'scale(.9)' }, { transform: 'scale(1)' }], { duration: 300, easing: E.out });
            const i = await iosAlert(`Remove “${esc(d.name)}”?`, 'It leaves your drinks row. Anything you already logged today stays in your log.', ['Cancel', 'Remove']);
            if (i !== 1) return;
            d.gone = true; save();
            b.animate([{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(.3)', opacity: 0 }], { duration: 260, easing: 'ease-in', fill: 'forwards' }).finished
              .then(() => b.animate([{ flexBasis: '82px' }, { flexBasis: '0px', marginRight: '-4px' }], { duration: 220, easing: E.out, fill: 'forwards' }).finished).then(() => b.remove());
          }, 550); });
          b.addEventListener('pointermove', ev => { if (Math.abs(ev.clientX - x0) > 8) cancel(); });
          ['pointerup', 'pointercancel', 'pointerleave'].forEach(k => b.addEventListener(k, cancel));
          b.addEventListener('contextmenu', ev => ev.preventDefault());
        }
        b.onclick = () => {
        if (held) { held = false; return; }
        const d = drink(b.dataset.id);
        openDrink(d, {
          target: () => localRect(f.node),
          onAdd: async (d, ml) => {
            const before = total();
            S.log.push({ id: Date.now(), d: d.id, ml, hyd: Math.round(ml * d.hyd), t: Date.now() }); S.firstSip = true; save();
            paint();
            const r = localRect(f.node);
            burst(r.x + r.w / 2, r.y + r.h * (1 - Math.max(.05, f.level * .6)), { n: 14, dist: 80, size: 8 });
            const ir = localRect($('.ico', b));
            burst(ir.x + ir.w / 2, ir.y + ir.h * .3, { n: 8, dist: 34, size: 5, color: d.id === 'milk' ? '#9DB8DA' : d.color });
            amount.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.12)' }, { transform: 'scale(1)' }], { duration: 500, delay: 200, easing: E.out });
            if (before < S.goal && total() >= S.goal) { await sc.wait(1500); celebrate(); }
          },
        });
        };
      };
      $$('.drink[data-id]', n).forEach(wire);

      // make your own drink: it joins the row with its own + button
      addTile.onclick = () => newDrinkSheet(d => {
        const b = el(drinkTile(d));
        row.insertBefore(b, addTile); wire(b);
        row.scrollTo({ left: row.scrollWidth, behavior: 'smooth' });
        setTimeout(() => {
          b.animate([{ transform: 'scale(0)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], { duration: 620, easing: E.spring, fill: 'backwards' });
          $('.tag', b).animate([{ transform: 'scale(0)' }, { transform: 'scale(1)' }], { duration: 520, delay: 260, easing: E.spring, fill: 'backwards' });
          const r = localRect($('.ico', b));
          burst(r.x + r.w / 2, r.y + r.h / 2, { n: 12, dist: 44, size: 6, color: d.color });
          toast(`${d.name} is in your drinks. Tap it to log some, or press and hold to remove it.`);
        }, 380);
      });

      // today's log
      $('.menu-btn', n).onclick = () => {
        const rows = S.log.slice().reverse();
        const time = t => new Date(t).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
        const sh = sheet(`<h3>Today</h3>
          <div class="log-list">${rows.length ? rows.map(r => `<div class="log-row" data-id="${r.id}">${A.vessel(drink(r.d), .9)}<b>${fmt(r.ml)} ${esc(drink(r.d).name.toLowerCase())}</b><time>${time(r.t)}</time><button aria-label="Delete">${I.trash}</button></div>`).join('') : '<p class="empty">No drinks yet. Your panda is waiting.</p>'}</div>
          <p class="note">Daily goal ${fmt(S.goal)} · hydration counts drinks by water content</p>
          <button class="text-btn" data-a="unit">Switch to ${S.unit === 'ml' ? 'ounces' : 'milliliters'}</button>
          <button class="text-btn" data-a="reset">Restart onboarding</button>`);
        $$('.log-row', sh.el).forEach((row, i) => {
          rise(row, 100 + i * 40, 14, 380);
          $('button', row).onclick = () => {
            S.log = S.log.filter(e => String(e.id) !== row.dataset.id); save();
            row.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateX(60px)' }], { duration: 260, fill: 'forwards' })
              .finished.then(() => { row.animate([{ height: row.offsetHeight + 'px' }, { height: '0px', padding: '0px', margin: '-4px 0' }], { duration: 200, fill: 'forwards' }).finished.then(() => row.remove()); });
            paint();
          };
        });
        $('[data-a=unit]', sh.el).onclick = () => { S.unit = S.unit === 'ml' ? 'oz' : 'ml'; save(); sh.close(); shownTotal = 0; paint(false); countUp(amount, 0, total(), 0); };
        $('[data-a=reset]', sh.el).onclick = () => { sh.close(); restart(); };
      };

      // setup checklist
      $('.setup-pill', n).onclick = () => {
        const st = setupSteps();
        const sh = sheet(`<h3>Finish your setup</h3><div class="stack">${st.map(([t, ok], i) => `<button class="opt ${ok ? 'on' : ''}" data-i="${i}">${t}${ok ? I.check : I.bell}</button>`).join('')}</div><p class="note">${st.every(s => s[1]) ? 'Everything is ready. Keep sipping!' : 'Turn on reminders so your panda can nudge you.'}</p>`);
        $$('.opt', sh.el).forEach((o, i) => { rise(o, 100 + i * 50, 14, 380); });
        const r = $('.opt[data-i="2"]', sh.el);
        if (!S.reminders) r.onclick = async () => {
          const i = await iosAlert('“Panda” Would Like to Send You Notifications', 'Notifications may include alerts, sounds and icon badges. These can be configured in Settings.', ['Don’t Allow', 'Allow']);
          if (i === 1) { S.reminders = true; save(); r.classList.add('on'); r.lastElementChild.outerHTML = I.check; pop(r, 0, .9); paint(false); setTimeout(() => sh.close(), 600); }
        };
      };

      async function celebrate() {
        let c;
        await waveTx(() => {
          c = el(`<div class="celebrate">
            <div class="sea"><svg viewBox="0 0 800 22" preserveAspectRatio="none"><path d="${wavePath(800, 22, 7)}"/></svg></div>
            <div class="float-slot"></div><div class="board"></div>
            <span class="tag-new">GOAL REACHED</span>
            <h2>Your panda is fully<br>hydrated today!</h2>
            <p>You drank ${fmt(total())}. Come back tomorrow for day ${(S.streak || 1) + 1}.</p>
            <button class="btn">High five!</button>
          </div>`);
          const sip = keyed('sip', { cls: 'float', alt: 'Panda sipping water on a surfboard' });
          $('.float-slot', c).replaceWith(sip.node); c._stop = sip.stop;
          overlays.append(c);
          statusbar.classList.add('light');
        });
        fx.confetti({ x: fx.W / 2, y: fx.H * .3, n: 160, power: 13 });
        [$('.tag-new', c), $('h2', c), $('p', c), $('.btn', c)].forEach((x, i) => rise(x, i * 90, 24));
        $('.btn', c).onclick = () => {
          statusbar.classList.remove('light'); c._stop();
          c.animate([{ opacity: 1 }, { opacity: 0, transform: 'scale(1.04)' }], { duration: 380, fill: 'forwards' }).finished.then(() => c.remove());
        };
      }
    },
  };

  // ======================================================================
  //  boot
  // ======================================================================
  function restart() { const keep = S.drinks; S = fresh(); if (keep) S.drinks = keep; save(); clearOverlays(); go('splash'); }
  $('#restart').onclick = restart;
  $('#skiphome').onclick = () => { S.onboarded = true; save(); clearOverlays(); go('home'); };
  addEventListener('resize', fit);
  addEventListener('hashchange', () => { const h = location.hash.slice(1); if (SCR[h]) { clearOverlays(); if (h === 'home') { S.onboarded = true; save(); } go(h); } });

  function start(data) {
    Object.keys(CLIPS).forEach(loadClip);
    fit(); tickClock(); setInterval(tickClock, 15000);
    const h = location.hash.slice(1);
    if (SCR[h]) { if (h === 'home') { S.onboarded = true; save(); } go(h, { instant: true }); }
    else if (data && SCR[data.screen] && data.screen !== 'splash') go(data.screen, { instant: true });
    else go('splash');
  }
  window.claude?.hot?.snapshot?.(() => ({ screen: cur?.name }));
  window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? {});
}
