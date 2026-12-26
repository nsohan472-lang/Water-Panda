// Panda — illustrations drawn in code (SVG strings)
window.ART = (() => {
  const INK = '#2E2B4A';
  let uid = 0;

  // ---------- Logo: panda head built from parts (each part animates on the splash) ----------
  const logo = () => `
  <svg class="logo" viewBox="0 0 120 112" aria-hidden="true">
    <g class="lg-ear l"><circle cx="27" cy="27" r="19" fill="${INK}"/><circle cx="27" cy="27" r="9" fill="#5B5675"/></g>
    <g class="lg-ear r"><circle cx="93" cy="27" r="19" fill="${INK}"/><circle cx="93" cy="27" r="9" fill="#5B5675"/></g>
    <g class="lg-head"><ellipse cx="60" cy="62" rx="50" ry="44" fill="#fff" stroke="${INK}" stroke-width="5"/></g>
    <g class="lg-patch l"><ellipse cx="39" cy="60" rx="13" ry="17" transform="rotate(28 39 60)" fill="${INK}"/></g>
    <g class="lg-patch r"><ellipse cx="81" cy="60" rx="13" ry="17" transform="rotate(-28 81 60)" fill="${INK}"/></g>
    <g class="lg-eye l"><circle cx="41" cy="58" r="6" fill="#fff"/><circle cx="42" cy="59" r="3.4" fill="${INK}"/></g>
    <g class="lg-eye r"><circle cx="79" cy="58" r="6" fill="#fff"/><circle cx="78" cy="59" r="3.4" fill="${INK}"/></g>
    <g class="lg-blush"><ellipse cx="28" cy="80" rx="7" ry="4.5" fill="#F7A9B8"/><ellipse cx="92" cy="80" rx="7" ry="4.5" fill="#F7A9B8"/></g>
    <g class="lg-nose"><ellipse cx="60" cy="75" rx="7" ry="5" fill="${INK}"/><path d="M53 84 Q60 90 67 84" fill="none" stroke="${INK}" stroke-width="3.2" stroke-linecap="round"/></g>
    <g class="lg-drop"><path d="M60 -2 C66 8 70 13 70 18 a10 10 0 0 1 -20 0 C50 13 54 8 60 -2Z" fill="#22C4EA"/></g>
  </svg>`;

  // ---------- Chibi critters for the intro carousel ----------
  const eyes = (y = 92, gap = 22) => `
    <circle cx="${100 - gap}" cy="${y}" r="7.5" fill="${INK}"/><circle cx="${100 + gap}" cy="${y}" r="7.5" fill="${INK}"/>
    <circle cx="${102 - gap}" cy="${y - 3}" r="2.6" fill="#fff"/><circle cx="${102 + gap}" cy="${y - 3}" r="2.6" fill="#fff"/>`;
  const blush = (y = 108) => `<ellipse cx="62" cy="${y}" rx="9" ry="5.5" fill="#F59BB0" opacity=".75"/><ellipse cx="138" cy="${y}" rx="9" ry="5.5" fill="#F59BB0" opacity=".75"/>`;
  const smile = (y = 112) => `<path d="M90 ${y} Q100 ${y + 9} 110 ${y}" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`;
  const S = `stroke="${INK}" stroke-width="5" stroke-linejoin="round"`;

  function body(c, belly, legs = c) {
    return `
      <rect x="62" y="196" width="30" height="34" rx="14" fill="${legs}" ${S}/>
      <rect x="108" y="196" width="30" height="34" rx="14" fill="${legs}" ${S}/>
      <ellipse cx="100" cy="168" rx="60" ry="52" fill="${c}" ${S}/>
      <ellipse cx="100" cy="178" rx="36" ry="30" fill="${belly}"/>
      <ellipse cx="46" cy="166" rx="15" ry="24" transform="rotate(20 46 166)" fill="${legs}" ${S}/>
      <ellipse cx="154" cy="166" rx="15" ry="24" transform="rotate(-20 154 166)" fill="${legs}" ${S}/>`;
  }
  const wrap = (inner, cls) => `<svg class="critter ${cls}" viewBox="0 0 200 240" aria-hidden="true">${inner}</svg>`;

  const critters = [
    // brown bear with a cap
    () => wrap(`
      ${body('#B07A50', '#D3A57C')}
      <circle cx="52" cy="44" r="22" fill="#B07A50" ${S}/><circle cx="52" cy="44" r="10" fill="#8C5C3A"/>
      <circle cx="148" cy="44" r="22" fill="#B07A50" ${S}/><circle cx="148" cy="44" r="10" fill="#8C5C3A"/>
      <circle cx="100" cy="88" r="62" fill="#B07A50" ${S}/>
      <path d="M44 66 Q50 18 100 18 Q150 18 156 66 Z" fill="#2F9A62" ${S}/>
      <path d="M100 62 Q140 56 176 66" fill="none" ${S}/><path d="M96 64 Q140 54 178 66 Q160 76 100 70Z" fill="#257F50" ${S}/>
      <ellipse cx="100" cy="112" rx="22" ry="16" fill="#E2BE95"/>
      ${eyes(92, 24)}<ellipse cx="100" cy="104" rx="8" ry="6" fill="${INK}"/>${smile(114)}${blush(110)}`, 'bear'),
    // red panda with striped tail
    () => wrap(`
      <path d="M150 196 Q196 190 188 140 Q184 120 170 128" fill="none" stroke="${INK}" stroke-width="30" stroke-linecap="round"/>
      <path d="M150 196 Q196 190 188 140 Q184 120 170 128" fill="none" stroke="#D9662F" stroke-width="20" stroke-linecap="round" stroke-dasharray="14 10"/>
      ${body('#D9662F', '#E9874F', '#4A2E2E')}
      <path d="M40 60 L52 16 L86 40 Z" fill="#D9662F" ${S}/><path d="M50 46 L55 28 L70 40Z" fill="#FFF3E6"/>
      <path d="M160 60 L148 16 L114 40 Z" fill="#D9662F" ${S}/><path d="M150 46 L145 28 L130 40Z" fill="#FFF3E6"/>
      <ellipse cx="100" cy="90" rx="64" ry="56" fill="#D9662F" ${S}/>
      <path d="M58 100 Q60 70 84 76 Q84 108 64 120Z" fill="#FFF6EC"/><path d="M142 100 Q140 70 116 76 Q116 108 136 120Z" fill="#FFF6EC"/>
      <ellipse cx="100" cy="114" rx="20" ry="14" fill="#FFF6EC"/>
      ${eyes(94, 24)}<ellipse cx="100" cy="106" rx="7" ry="5" fill="${INK}"/>${smile(115)}`, 'redpanda'),
    // polar bear with scarf
    () => wrap(`
      ${body('#F3F6FB', '#E3EAF4')}
      <circle cx="54" cy="44" r="20" fill="#F3F6FB" ${S}/><circle cx="54" cy="44" r="9" fill="#F6C9D4"/>
      <circle cx="146" cy="44" r="20" fill="#F3F6FB" ${S}/><circle cx="146" cy="44" r="9" fill="#F6C9D4"/>
      <circle cx="100" cy="88" r="62" fill="#F3F6FB" ${S}/>
      <path d="M50 138 Q100 160 150 138 L148 156 Q100 176 52 156Z" fill="#E8505B" ${S}/>
      <path d="M126 152 L140 196 L120 194 L112 158Z" fill="#E8505B" ${S}/>
      ${eyes(90, 24)}<ellipse cx="100" cy="106" rx="9" ry="6.5" fill="${INK}"/>${smile(115)}${blush(108)}`, 'polar'),
    // koala with a flower
    () => wrap(`
      ${body('#9DA6B8', '#DCE1EA')}
      <circle cx="44" cy="60" r="30" fill="#9DA6B8" ${S}/><circle cx="44" cy="62" r="17" fill="#E9ECF3"/>
      <circle cx="156" cy="60" r="30" fill="#9DA6B8" ${S}/><circle cx="156" cy="62" r="17" fill="#E9ECF3"/>
      <circle cx="100" cy="92" r="60" fill="#9DA6B8" ${S}/>
      <ellipse cx="100" cy="108" rx="13" ry="18" fill="${INK}"/>
      ${eyes(90, 27)}${blush(112)}
      <g transform="translate(150 30)"><circle r="9" cx="0" cy="-9" fill="#FF8DB2"/><circle r="9" cx="9" cy="0" fill="#FF8DB2"/><circle r="9" cx="0" cy="9" fill="#FF8DB2"/><circle r="9" cx="-9" cy="0" fill="#FF8DB2"/><circle r="6" fill="#FFD447"/></g>`, 'koala'),
    // penguin with bow tie
    () => wrap(`
      <ellipse cx="78" cy="228" rx="18" ry="9" fill="#FF9E2C" ${S}/><ellipse cx="122" cy="228" rx="18" ry="9" fill="#FF9E2C" ${S}/>
      <ellipse cx="100" cy="140" rx="70" ry="90" fill="#34395A" ${S}/>
      <ellipse cx="100" cy="150" rx="48" ry="72" fill="#fff"/>
      <ellipse cx="34" cy="150" rx="14" ry="36" transform="rotate(16 34 150)" fill="#34395A" ${S}/>
      <ellipse cx="166" cy="150" rx="14" ry="36" transform="rotate(-16 166 150)" fill="#34395A" ${S}/>
      ${eyes(98, 20)}${blush(114)}
      <path d="M88 108 L112 108 L100 124Z" fill="#FF9E2C" ${S}/>
      <path d="M80 150 L100 160 L80 170Z M120 150 L100 160 L120 170Z" fill="#22C4EA" ${S}/><circle cx="100" cy="160" r="6" fill="#22C4EA" ${S}/>`, 'penguin'),
    // frog
    () => wrap(`
      ${body('#78C94A', '#D3EFA6')}
      <circle cx="64" cy="54" r="24" fill="#78C94A" ${S}/><circle cx="136" cy="54" r="24" fill="#78C94A" ${S}/>
      <ellipse cx="100" cy="98" rx="70" ry="52" fill="#78C94A" ${S}/>
      <circle cx="64" cy="54" r="13" fill="#fff"/><circle cx="136" cy="54" r="13" fill="#fff"/>
      <circle cx="66" cy="56" r="7.5" fill="${INK}"/><circle cx="134" cy="56" r="7.5" fill="${INK}"/>
      <path d="M66 106 Q100 132 134 106" fill="#F56C8A" ${S}/>${blush(98)}`, 'frog'),
  ];

  // ---------- Drinks ----------
  const SHAPES = {
    glass: { top: 10, body: 'M10 8 H90 L81 108 Q80 116 71 116 H29 Q20 116 19 108 Z' },
    mug: {
      top: 24, body: 'M8 22 H76 V94 Q76 116 54 116 H30 Q8 116 8 94 Z',
      back: c => `<path d="M74 40 Q96 40 96 62 Q96 86 74 86" fill="none" stroke="${c}" stroke-width="10" stroke-linecap="round"/>`,
      front: (c, t, d) => d.id !== 'tea' ? '' : `<path d="M28 6 V36" stroke="#fff" stroke-width="2.5"/><rect x="20" y="36" width="16" height="20" rx="4" fill="#fff"/><path d="M25 46 q3 -5 6 0" stroke="#C9E8B0" stroke-width="2.4" fill="none"/>`,
    },
    takeaway: {
      top: 22, body: 'M13 22 H87 L79 110 Q78 116 72 116 H28 Q22 116 21 110 Z',
      front: (c, t) => `<path d="M8 22 Q8 10 18 10 H82 Q92 10 92 22 Z" fill="${shade(c, -18)}"/><rect x="30" y="4" width="40" height="8" rx="4" fill="${shade(c, -18)}"/><path d="M17 58 H83 L80 86 H20 Z" fill="${t}" opacity=".55"/>`,
    },
    juice: {
      top: 22, body: 'M13 22 H87 L79 110 Q78 116 72 116 H28 Q22 116 21 110 Z',
      back: () => `<path d="M58 24 L74 -2" stroke="#E2565F" stroke-width="7" stroke-linecap="round"/>`,
      front: (c) => `<path d="M8 24 Q8 12 20 12 H80 Q92 12 92 24 Z" fill="${shade(c, -14)}"/><g transform="translate(50 70)"><circle r="17" fill="#fff"/><circle r="13" fill="#FFD25A"/><path d="M0 0 L0 -13 M0 0 L11 -6.5 M0 0 L11 6.5 M0 0 L0 13 M0 0 L-11 6.5 M0 0 L-11 -6.5" stroke="#fff" stroke-width="2.6"/></g>`,
    },
    smoothie: {
      top: 14, body: 'M18 14 H82 L75 108 Q74 116 66 116 H34 Q26 116 25 108 Z',
      back: () => `<path d="M60 16 L70 -6" stroke="#8B5CF6" stroke-width="7" stroke-linecap="round"/>`,
      front: () => `<g transform="translate(76 12) rotate(20)"><path d="M0 -10 C10 -10 13 0 0 14 C-13 0 -10 -10 0 -10Z" fill="#F0435E"/><path d="M-6 -11 L0 -6 L6 -11" stroke="#5FBF4A" stroke-width="3" fill="none"/></g>`,
    },
    bottle: {
      top: 30, body: 'M38 14 H62 V20 Q62 26 68 31 Q80 42 80 58 V106 Q80 116 70 116 H30 Q20 116 20 106 V58 Q20 42 32 31 Q38 26 38 20 Z',
      front: (c, t, d) => d.id !== 'milk' ? `<rect x="35" y="3" width="30" height="13" rx="4" fill="${shade(c, -40)}"/>` : `<rect x="35" y="3" width="30" height="13" rx="4" fill="#5B8DEF"/><path d="M20 70 H80 V92 H20Z" fill="#5B8DEF" opacity=".9"/><text x="50" y="86" text-anchor="middle" font-size="13" font-weight="900" fill="#fff" font-family="Nunito,sans-serif">MILK</text>`,
      stroke: '#B8CBE4',
    },
    // small fluted "cutting chai" glass with a wisp of steam
    cutting: {
      top: 34, body: 'M14 28 H86 L78 110 Q77 116 70 116 H30 Q23 116 22 110 Z',
      back: () => `<g fill="none" stroke="#DCE0E8" stroke-width="3.6" stroke-linecap="round"><path d="M40 20 q-6 -6 0 -12 t0 -12"/><path d="M60 22 q-6 -6 0 -12 t0 -12"/></g>`,
      front: (c, t) => `<g stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".3"><path d="M28 36 L32 108"/><path d="M42 36 L44 110"/><path d="M58 36 L56 110"/><path d="M72 36 L68 108"/></g><path d="M12 28 H88" stroke="${shade(t, -34)}" stroke-width="4.5" stroke-linecap="round"/>`,
    },
    can: {
      top: 16, body: 'M22 14 Q22 8 30 8 H70 Q78 8 78 14 V108 Q78 116 70 116 H30 Q22 116 22 108 Z',
      front: () => `<rect x="24" y="6" width="52" height="8" rx="4" fill="#C9CFDB"/><path d="M22 66 Q50 52 78 66 V80 Q50 66 22 80Z" fill="#fff" opacity=".9"/>`,
    },
  };

  function shade(hex, amt) {
    const n = parseInt(hex.slice(1), 16);
    const f = v => Math.max(0, Math.min(255, v + amt));
    return '#' + ((1 << 24) + (f(n >> 16) << 16) + (f((n >> 8) & 255) << 8) + f(n & 255)).toString(16).slice(1);
  }

  const WAVE = 'M-100 0 Q-87.5 -5 -75 0 T-50 0 T-25 0 T0 0 T25 0 T50 0 T75 0 T100 0 T125 0 T150 0 T175 0 T200 0 V220 H-100 Z';

  // level: 0..1. Returns svg string; liquid group has class "liq" so it can be re-levelled.
  function vessel(d, level = 0.85, o = {}) {
    const s = SHAPES[d.shape];
    const id = 'vc' + (++uid);
    const y = liquidY(d, level);
    const bubbles = o.bubbles ? [18, 34, 52, 68, 80].map((x, i) =>
      `<circle class="bub" cx="${x}" cy="${100}" r="${1.6 + (i % 3)}" fill="#fff" opacity=".5" style="animation-delay:${i * .55}s"/>`).join('') : '';
    return `<svg class="vessel" viewBox="0 -8 100 128" aria-hidden="true">
      <defs><clipPath id="${id}"><path d="${s.body}"/></clipPath></defs>
      ${s.back ? s.back(d.color, d.tint, d) : ''}
      <path d="${s.body}" fill="${d.tint}" ${s.stroke ? `stroke="${s.stroke}" stroke-width="3"` : ''}/>
      <g clip-path="url(#${id})">
        <g class="liq" style="transform:translateY(${y}px)"><path class="${o.wave ? 'wavey' : ''}" d="${WAVE}" fill="${d.color}"/></g>
        ${bubbles}
        ${d.shape === 'glass' ? `<path d="M22 20 L30 104" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".28"/>` : ''}
      </g>
      ${s.stroke ? `<path d="${s.body}" fill="none" stroke="${s.stroke}" stroke-width="3"/>` : ''}
      ${s.front ? s.front(d.color, d.tint, d) : ''}
    </svg>`;
  }
  function liquidY(d, level) {
    const top = SHAPES[d.shape].top;
    return 116 - (116 - top) * Math.max(0, Math.min(1, level));
  }

  // ---------- Small UI icons (line style) ----------
  const ic = (p, w = 2.2) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
  const icons = {
    close: ic('<path d="M6 6l12 12M18 6L6 18"/>', 2.6),
    waves: ic('<path d="M3 8c2-1.6 4-1.6 6 0s4 1.6 6 0 4-1.6 6 0M3 12.5c2-1.6 4-1.6 6 0s4 1.6 6 0 4-1.6 6 0M3 17c2-1.6 4-1.6 6 0s4 1.6 6 0 4-1.6 6 0"/>'),
    person: ic('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="10" r="3"/><path d="M6.5 18.5c1.4-2.3 3.2-3.4 5.5-3.4s4.1 1.1 5.5 3.4"/>'),
    scale: ic('<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M8.5 10a3.5 3.5 0 0 1 7 0"/><path d="M12 10l1.4-1.6"/>'),
    shoe: ic('<path d="M3 16.5V9.5c0-.8.7-1.3 1.4-1l2 .8c.8.3 1.6-.1 2-.8L9.5 6l6 6.5 4 1c1 .3 1.5 1.1 1.5 2v1H3z"/><path d="M3 19.5h18"/>'),
    climate: ic('<circle cx="9" cy="9" r="3.2"/><path d="M9 2.5v1.3M3.8 4.3l.9.9M2.5 9h1.3M14.2 4.3l-.9.9"/><path d="M8 19.5h9a3.5 3.5 0 0 0 .4-7 5 5 0 0 0-9.6 1.5A2.8 2.8 0 0 0 8 19.5z"/>'),
    male: ic('<circle cx="10" cy="14" r="5.5"/><path d="M14 10l6-6M15 4h5v5"/>'),
    female: ic('<circle cx="12" cy="9" r="5.5"/><path d="M12 14.5V21M9 18h6"/>'),
    pregnant: ic('<path d="M12 20.5s-7.5-4.3-7.5-10A4.3 4.3 0 0 1 12 7.8a4.3 4.3 0 0 1 7.5 2.7c0 5.7-7.5 10-7.5 10z"/>'),
    bottle: ic('<path d="M10 2.5h4M10.5 2.5v3L8.5 8v12a1.5 1.5 0 0 0 1.5 1.5h4a1.5 1.5 0 0 0 1.5-1.5V8l-2-2.5v-3"/><path d="M8.5 12h7"/>'),
    dots: ic('<circle cx="5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/>', 2.8),
    leaf: ic('<path d="M5 19c0-8 5-13 15-14-1 10-6 15-14 15"/><path d="M5 19l7-7"/>'),
    flame: ic('<path d="M12 21.5c4 0 6.5-2.6 6.5-6.3 0-4.7-4.6-6.7-5-12-2.8 2-5.6 5.2-5.1 8.9-1.2-.6-2-1.8-2.2-3C5 11 5.5 13.4 5.5 15.2c0 3.7 2.5 6.3 6.5 6.3z"/>'),
    snow: ic('<path d="M12 2.5v19M3.8 7.2l16.4 9.6M3.8 16.8l16.4-9.6M9.5 4l2.5 2.5L14.5 4M9.5 20l2.5-2.5 2.5 2.5"/>'),
    sun: ic('<circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"/>'),
    check: ic('<path d="M5 12.5l4.5 4.5L19 7.5"/>', 3),
    x: ic('<path d="M7 7l10 10M17 7L7 17"/>', 2.6),
    arrow: ic('<path d="M5 12h14M13 6l6 6-6 6"/>', 2.6),
    up: ic('<path d="M6 15l6-6 6 6"/>', 2.8),
    down: ic('<path d="M6 9l6 6 6-6"/>', 2.8),
    minus: ic('<path d="M6 12h12"/>', 2.8),
    plus: ic('<path d="M12 6v12M6 12h12"/>', 2.8),
    globe: ic('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.6 2.6 3.8 5.6 3.8 9S14.6 18.4 12 21c-2.6-2.6-3.8-5.6-3.8-9S9.4 5.6 12 3z"/>', 1.8),
    trash: ic('<path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13"/>'),
    bell: ic('<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>'),
    cup: ic('<path d="M5 8h11v6a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z"/><path d="M16 10h1.5a2.5 2.5 0 0 1 0 5H16"/><path d="M9 3.5c-.8 1 .8 1.6 0 2.8M12.5 3.5c-.8 1 .8 1.6 0 2.8"/>'),
    alert: ic('<circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5M12 16.5v.01"/>', 2.4),
    lock: ic('<rect x="5" y="10.5" width="14" height="10" rx="3"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>'),
  };

  // ---------- Raised hands (welcome) ----------
  const hand = (fill) => `
    <rect x="-11" y="-6" width="22" height="22" rx="8" fill="${fill}"/>
    <rect x="-11" y="-24" width="6" height="22" rx="3" fill="${fill}"/>
    <rect x="-4.5" y="-28" width="6" height="26" rx="3" fill="${fill}"/>
    <rect x="2" y="-26" width="6" height="24" rx="3" fill="${fill}"/>
    <rect x="8" y="-20" width="5.5" height="18" rx="2.75" fill="${fill}"/>
    <rect x="-20" y="-2" width="6" height="16" rx="3" transform="rotate(-40 -17 6)" fill="${fill}"/>`;
  const hands = () => `
    <svg class="hands" viewBox="0 0 120 80" aria-hidden="true">
      <g class="spark"><path d="M60 6v10M48 10l4 8M72 10l-4 8" stroke="#22C4EA" stroke-width="4" stroke-linecap="round"/></g>
      <g class="hand l" transform="translate(40 52) rotate(-12)">${hand('#39C3EC')}</g>
      <g class="hand r" transform="translate(80 52) scale(-1 1) rotate(-12)">${hand('#39C3EC')}</g>
    </svg>`;

  // ---------- Scenery ----------
  const skyline = () => `
    <svg class="skyline" viewBox="0 0 300 120" preserveAspectRatio="none" aria-hidden="true">
      <g fill="#A9E4F4">
        <rect x="6" y="60" width="26" height="60"/><rect x="36" y="40" width="22" height="80"/><rect x="62" y="70" width="30" height="50"/>
        <rect x="98" y="30" width="18" height="90"/><rect x="104" y="6" width="6" height="26"/><circle cx="107" cy="34" r="9"/>
        <rect x="122" y="56" width="28" height="64"/><rect x="156" y="44" width="20" height="76"/><rect x="182" y="66" width="34" height="54"/>
        <rect x="222" y="36" width="24" height="84"/><rect x="252" y="58" width="22" height="62"/><rect x="278" y="48" width="22" height="72"/>
      </g>
    </svg>`;
  const bushes = () => `
    <svg class="bushes" viewBox="0 0 300 90" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 50 Q20 20 46 34 Q60 6 92 26 Q112 10 134 30 Q160 4 190 28 Q214 12 236 32 Q262 10 300 36 V90 H0Z" fill="#8FDB6B"/>
      <path d="M0 64 Q28 40 56 56 Q84 34 116 54 Q146 36 176 56 Q206 38 236 58 Q266 40 300 58 V90 H0Z" fill="#5CC85A"/>
      <path d="M0 78 Q40 64 80 76 Q130 62 170 78 Q220 64 260 78 Q284 70 300 76 V90 H0Z" fill="#3FB25A"/>
    </svg>`;
  const cloud = () => `
    <svg class="cloud" viewBox="0 0 160 80" aria-hidden="true">
      <path d="M26 70 Q4 70 6 52 Q8 36 28 38 Q30 16 56 18 Q70 2 92 12 Q114 6 120 28 Q146 26 150 46 Q156 70 128 70 Z" fill="#fff"/>
      <path d="M30 62 Q60 70 128 62" stroke="#DDF3FA" stroke-width="5" fill="none" stroke-linecap="round"/>
    </svg>`;
  const ice = () => `
    <svg class="ice" viewBox="0 0 100 100" aria-hidden="true">
      <path d="M50 6 L88 26 Q92 28 92 33 V67 Q92 72 88 74 L50 94 L12 74 Q8 72 8 67 V33 Q8 28 12 26 Z" fill="#fff" fill-opacity=".22" stroke="#fff" stroke-opacity=".45" stroke-width="3" stroke-linejoin="round"/>
      <path d="M50 6 L50 48 L92 30 M50 48 L8 30" stroke="#fff" stroke-opacity=".35" stroke-width="3" fill="none"/>
    </svg>`;
  const swirl = (c) => `<svg class="swirl" viewBox="0 0 40 40" aria-hidden="true"><path d="M20 20 m0 -2 a2 2 0 1 1 -2 2 a5 5 0 0 1 5 -5 a8 8 0 0 1 8 8 a11 11 0 0 1 -11 11 a14 14 0 0 1 -14 -14" fill="none" stroke="${c}" stroke-width="3.4" stroke-linecap="round"/></svg>`;
  const sparkle = (c) => `<svg class="sparkle" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1 C13 9 15 11 23 12 C15 13 13 15 12 23 C11 15 9 13 1 12 C9 11 11 9 12 1Z" fill="${c}"/></svg>`;

  return { logo, critters, vessel, liquidY, icons, hands, skyline, bushes, cloud, ice, swirl, sparkle, shade, INK };
})();
