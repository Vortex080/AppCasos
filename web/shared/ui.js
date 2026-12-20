// Utilidades comunes: API, estado en vivo, iconos, mobiliario (vista cenital) y piezas del tablon.
(function () {
  const C = { paper: '#efe3c8', paper2: '#e6d5b0', ink: '#2b2118', sepia: '#6b4e2e', red: '#8c2f23', gold: '#b8893a', green: '#3f5b3a', line: '#c9b68a', dark: '#1d1611' };

  // ---------- API + estado en vivo ----------
  const API = {
    async get(p) { const r = await fetch(p, { cache: 'no-store' }); return r.json(); },
    async post(p, b) { const r = await fetch(p, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b || {}) }); return r.json(); },
    act(a) { return API.post('/api/action', a); },
  };

  function live(onState) {
    let es;
    const open = () => {
      es = new EventSource('/api/events');
      es.onmessage = e => onState(JSON.parse(e.data));
      es.onerror = () => { es.close(); setTimeout(open, 1500); };
    };
    open();
  }

  const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  // ---------- Iconos de trazo (24x24) ----------
  const ICON = {
    person: '<circle cx="12" cy="8" r="3.4"/><path d="M5 20c0-4 3-6.5 7-6.5s7 2.5 7 6.5"/>',
    doc: '<path d="M6 3h8l4 4v14H6Z"/><path d="M14 3v4h4M9 12h6M9 15.5h6"/>',
    map: '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2Z"/><path d="M9 4v14M15 6v14"/>',
    door: '<path d="M6 21V4h12v17M3 21h18"/><circle cx="15" cy="12.5" r=".9"/>',
    pin: '<path d="M9 3h6l-1 6 3 3H7l3-3Z"/><path d="M12 12v8"/>',
    folder: '<path d="M3 7a1 1 0 0 1 1-1h5l2 2h8a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1Z"/>',
    scale: '<path d="M12 4v16M7 20h10M5 7h14"/><path d="M5 7l-3 7a3.5 3 0 0 0 6 0ZM19 7l-3 7a3.5 3 0 0 0 6 0Z"/>',
    search: '<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l6 6"/>',
    clock: '<circle cx="12" cy="13" r="7.5"/><path d="M12 8.5V13l3 2M6 4l-2 2M18 4l2 2"/>',
    cabinet: '<rect x="5" y="3" width="14" height="18" rx="1"/><path d="M5 9h14M5 15h14M10.5 6h3M10.5 12h3M10.5 18h3"/>',
    book: '<path d="M12 6c-2-1.6-5-2-8-2v14c3 0 6 .4 8 2 2-1.6 5-2 8-2V4c-3 0-6 .4-8 2ZM12 6v14"/>',
    sofa: '<rect x="3" y="10" width="18" height="7" rx="2"/><path d="M5 10V8a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v2M6 17v2M18 17v2"/>',
    glass: '<path d="M7 3h10l-1 6a4 4 0 0 1-8 0Z"/><path d="M12 13v7M8.5 20h7"/>',
    lens: '<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l6 6"/>',
    knife: '<path d="M4 20L15 9c2-2 4-3 5-4-1 2-2 4-4 6L7 21Z"/><path d="M4 20l3 1"/>',
    key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M16 7l3 3M14 9l2 2"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    generic: '<rect x="5" y="7" width="14" height="11" rx="1.5"/><path d="M5 11h14"/>',
    lock: '<rect x="5" y="11" width="14" height="9" rx="1.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    check: '<path d="M5 12l4 4 10-10"/>',
  };
  const icon = (name, size = 24, color = C.ink, sw = 1.6) =>
    `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${ICON[name] || ICON.generic}</svg>`;

  // ---------- Mobiliario visto desde arriba ----------
  const P = (d, c = C.ink, w = 2, extra = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round" ${extra}/>`;
  const RR = (x, y, w, h, r = 3, c = C.ink, sw = 2, fill = 'none') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${c}" stroke-width="${sw}"/>`;
  const CI = (x, y, r, c = C.ink, sw = 2, fill = 'none') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${c}" stroke-width="${sw}"/>`;
  const LN = (x1, y1, x2, y2, c = C.sepia, w = 1.5) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="${w}"/>`;
  const CH = (x, y, s = 20, up = true) => `${RR(x, y, s, s, 5, C.sepia, 1.5)}${up ? RR(x + 2, y - 5, s - 4, 6, 3, C.sepia, 1.5) : RR(x + 2, y + s - 1, s - 4, 6, 3, C.sepia, 1.5)}`;
  const FURN = {
    sofa: (x, y, w, h) => { const a = Math.min(w * .12, 20), bk = h * .28, n = w > 130 ? 3 : 2, cw = (w - 2 * a) / n; return `${RR(x, y, w, h, 9)}${RR(x + 3, y + 3, w - 6, bk, 6, C.sepia, 1.5)}${RR(x, y + bk * .5, a, h - bk * .5, 6)}${RR(x + w - a, y + bk * .5, a, h - bk * .5, 6)}${Array.from({ length: n }, (_, i) => RR(x + a + i * cw + 3, y + bk + 4, cw - 6, h - bk - 9, 5, C.sepia, 1.5)).join('')}`; },
    armchair: (x, y, w, h) => { const a = w * .18, bk = h * .28; return `${RR(x, y, w, h, 9)}${RR(x + 3, y + 3, w - 6, bk, 6, C.sepia, 1.5)}${RR(x, y + bk * .5, a, h - bk * .5, 6)}${RR(x + w - a, y + bk * .5, a, h - bk * .5, 6)}${RR(x + a + 3, y + bk + 4, w - 2 * a - 6, h - bk - 9, 5, C.sepia, 1.5)}`; },
    bed: (x, y, w, h) => `${RR(x, y, w, h, 4)}${RR(x + w * .08, y + h * .06, w * .38, h * .15, 6, C.sepia, 1.5)}${RR(x + w * .54, y + h * .06, w * .38, h * .15, 6, C.sepia, 1.5)}${RR(x + 4, y + h * .32, w - 8, h * .64, 3, C.sepia, 1.5)}${P(`M${x + 4} ${y + h * .4} q${w * .25} 7 ${w * .5} 0 t${w * .5 - 8} 0`, C.sepia, 1.5)}`,
    table: (x, y, w, h) => { const n = Math.max(2, Math.round(w / 70)); return `${RR(x, y, w, h, 5)}${RR(x + 5, y + 5, w - 10, h - 10, 3, C.sepia, 1)}${Array.from({ length: n }, (_, i) => { const cx = x + w * (i + .5) / n - 9; return CH(cx, y - 20, 18, false) + CH(cx, y + h + 2, 18, true); }).join('')}`; },
    round: (x, y, w) => `${CI(x + w / 2, y + w / 2, w / 2)}${CI(x + w / 2, y + w / 2, w / 2 - 6, C.sepia, 1.5)}${[0, 72, 144, 216, 288].map(a => { const r = w / 2 + 13, cx = x + w / 2 + Math.cos((a - 90) * Math.PI / 180) * r, cy = y + w / 2 + Math.sin((a - 90) * Math.PI / 180) * r; return `<g transform="rotate(${a} ${cx} ${cy})">${CH(cx - 9, cy - 9, 18, false)}</g>`; }).join('')}`,
    desk: (x, y, w, h) => `${RR(x, y, w, h, 3)}${RR(x + w * .06, y + h * .15, w * .3, h * .6, 2, C.sepia, 1.5)}${P(`M${x + w * .45} ${y + h * .3} h${w * .4} M${x + w * .45} ${y + h * .5} h${w * .3}`, C.sepia, 1.5)}${RR(x + w / 2 - 12, y + h + 5, 24, 18, 6, C.sepia, 1.5)}`,
    shelf: (x, y, w, h) => { const v = h > w, n = Math.max(4, Math.floor((v ? h : w) / 9)); return `${RR(x, y, w, h, 1)}${Array.from({ length: n }, (_, i) => { const t = (i + .5) / n; return v ? LN(x + 3, y + h * t, x + w - 3, y + h * t, C.sepia, 1.5 + (i % 3) * .5) : LN(x + w * t, y + 3, x + w * t, y + h - 3, C.sepia, 1.5 + (i % 3) * .5); }).join('')}`; },
    fire: (x, y, w, h) => `${RR(x, y, w, h, 2)}${RR(x + w * .2, y + h * .18, w * .6, h * .64, 2, C.sepia, 1.5)}${P(`M${x + w * .38} ${y + h * .78} q${w * .05} -${h * .45} ${w * .12} -${h * .3} q${w * .05} -${h * .2} ${w * .12} ${h * .3}`, C.red, 1.8)}`,
    tub: (x, y, w, h) => `${RR(x, y, w, h, h * .4)}${RR(x + 6, y + 6, w - 12, h - 12, h * .32, C.sepia, 1.5)}${CI(x + 16, y + h / 2, 3.5, C.sepia, 1.5)}`,
    counter: (x, y, w, h) => { const v = h > w; return v ? `${RR(x, y, w, h, 2)}${RR(x + w * .2, y + h * .08, w * .6, h * .26, 4, C.sepia, 1.5)}${[0, 1, 2, 3].map(i => CI(x + w * (.32 + (i % 2) * .36), y + h * (.5 + Math.floor(i / 2) * .22), Math.max(w * .1, 3.5), C.sepia, 1.5)).join('')}` : `${RR(x, y, w, h, 2)}${RR(x + w * .08, y + h * .2, w * .26, h * .6, 4, C.sepia, 1.5)}${[0, 1, 2, 3].map(i => CI(x + w * (.5 + (i % 2) * .14), y + h * (.32 + Math.floor(i / 2) * .36), Math.max(h * .12, 3.5), C.sepia, 1.5)).join('')}${RR(x + w * .82, y + h * .2, w * .12, h * .6, 2, C.sepia, 1.5)}`; },
    piano: (x, y, w, h) => `${P(`M${x} ${y} h${w} v${h * .55} q-${w * .05} ${h * .45} -${w * .5} ${h * .45} q-${w * .45} 0 -${w * .5} -${h * .45} Z`)}${RR(x + w * .06, y + h * .05, w * .88, h * .16, 1, C.sepia, 1.2)}${Array.from({ length: 12 }, (_, i) => LN(x + w * (.06 + .88 * (i + 1) / 13), y + h * .05, x + w * (.06 + .88 * (i + 1) / 13), y + h * .21, C.sepia, 1)).join('')}${CH(x + w * .4, y + h + 3, 20, true)}`,
    tv: (x, y, w, h) => `${RR(x - 3, y + h, w + 6, h * 1.4, 2, C.sepia, 1.5)}${RR(x, y, w, h, 2)}`,
    wardrobe: (x, y, w, h) => `${RR(x, y, w, h, 2)}${P(`M${x + w / 2} ${y} v${h} M${x + w * .45} ${y + h * .45} v${h * .1} M${x + w * .55} ${y + h * .45} v${h * .1}`, C.sepia, 1.5)}`,
    rug: (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="#e0c892" fill-opacity=".45" stroke="${C.sepia}" stroke-width="1.5"/>${RR(x + 6, y + 6, w - 12, h - 12, 4, C.sepia, 1)}`,
    clock: (x, y, w, h) => `${RR(x, y, w, h, 2)}${CI(x + w / 2, y + h / 2, Math.min(w, h) * .25, C.sepia, 1.5)}`,
    chair: (x, y, w, h) => `${RR(x, y + 4, w, h - 4, 5, C.sepia, 1.5)}${RR(x + 2, y, w - 4, 6, 3, C.sepia, 1.5)}`,
    plant: (x, y, w, h) => `${CI(x + w / 2, y + h / 2, Math.min(w, h) / 2, C.green, 1.8)}${CI(x + w / 2, y + h / 2, Math.min(w, h) / 5, C.green, 1.2)}`,
    generic: (x, y, w, h) => `${RR(x, y, w, h, 3)}${LN(x, y, x + w, y + h, C.sepia, 1)}${LN(x + w, y, x, y + h, C.sepia, 1)}`,
    body: (x, y, w, h) => {
      const cy = y + h / 2, hr = h * .17, lim = (x1, y1, x2, y2, t) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${C.red}" stroke-width="${t}" stroke-linecap="round" opacity=".9"/>`;
      return `${lim(x + w * .3, cy - h * .12, x + w * .62, y + h * .08, h * .06)}${lim(x + w * .3, cy + h * .12, x + w * .58, y + h * .92, h * .06)}${lim(x + w * .62, cy - h * .05, x + w * .98, cy - h * .2, h * .07)}${lim(x + w * .62, cy + h * .05, x + w * .98, cy + h * .2, h * .07)}<ellipse cx="${x + w * .42}" cy="${cy}" rx="${w * .3}" ry="${h * .22}" fill="${C.red}" fill-opacity=".16" stroke="${C.red}" stroke-width="2" stroke-dasharray="6 4"/><circle cx="${x + hr}" cy="${cy}" r="${hr * 1.15}" fill="#f4ead2" stroke="${C.red}" stroke-width="2" stroke-dasharray="6 4"/>`;
    },
  };

  // ---------- Atrezo especifico y marcas (se dibuja lo que dice el texto) ----------
  Object.assign(FURN, {
    butacas: (x, y, w, h) => { const cols = Math.max(4, Math.round(w / 26)), rows = Math.max(2, Math.round(h / 28)), cw = w / cols, rh = h / rows, gap = cols > 6 ? Math.floor(cols / 2) : -1; let o = ''; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { if (c === gap) continue; const sx = x + c * cw + 2, sy = y + r * rh + 2; o += RR(sx, sy + 5, cw - 4, rh - 8, 3, C.sepia, 1.3) + RR(sx + 1, sy, cw - 6, 5, 2, C.sepia, 1.3); } return o; },
    contrabajo: (x, y, w, h) => `<ellipse cx="${x + w / 2}" cy="${y + h * .72}" rx="${w * .46}" ry="${h * .2}" fill="none" stroke="${C.ink}" stroke-width="2"/><ellipse cx="${x + w / 2}" cy="${y + h * .46}" rx="${w * .34}" ry="${h * .13}" fill="none" stroke="${C.ink}" stroke-width="2"/>${LN(x + w / 2, y + h * .06, x + w / 2, y + h * .4, C.ink, 2.4)}${CI(x + w / 2, y + h * .04, w * .09, C.ink, 1.6)}${P(`M${x + w * .34} ${y + h * .66} q${w * .05} ${h * .08} 0 ${h * .16} M${x + w * .66} ${y + h * .66} q-${w * .05} ${h * .08} 0 ${h * .16}`, C.sepia, 1.3)}`,
    trofeo: (x, y, w, h) => `${P(`M${x + w * .5} ${y + h * .55} l-${w * .12} -${h * .5} M${x + w * .5} ${y + h * .55} l${w * .12} -${h * .5} M${x + w * .38} ${y + h * .3} l-${w * .18} -${h * .1} M${x + w * .62} ${y + h * .3} l${w * .18} -${h * .1}`, C.ink, 2)}<ellipse cx="${x + w / 2}" cy="${y + h * .72}" rx="${w * .17}" ry="${h * .22}" fill="none" stroke="${C.ink}" stroke-width="2"/>${RR(x + w * .3, y + h * .9, w * .4, h * .1, 1, C.sepia, 1.3)}`,
    rack: (x, y, w, h) => `${RR(x, y, w, h, 2)}${Array.from({ length: 6 }, (_, i) => LN(x + w * (.08 + i * .16), y + h * .15, x + w * (.14 + i * .16), y + h * .85, C.sepia, 2.4)).join('')}`,
    estufa: (x, y, w, h) => `${CI(x + w / 2, y + h / 2, Math.min(w, h) * .42)}${CI(x + w / 2, y + h / 2, Math.min(w, h) * .16, C.sepia, 1.5)}${LN(x + w / 2, y + h / 2 - Math.min(w, h) * .42, x + w / 2, y, C.ink, 3)}`,
    vitrina: (x, y, w, h) => `${RR(x, y, w, h, 2)}${RR(x + 4, y + 4, w - 8, h - 8, 1, C.sepia, 1.2)}${LN(x + 4, y + 4, x + w - 4, y + h - 4, C.sepia, .8)}${LN(x + w - 4, y + 4, x + 4, y + h - 4, C.sepia, .8)}${Array.from({ length: 3 }, (_, i) => LN(x + w * (.2 + i * .28), y + h * .35, x + w * (.28 + i * .28), y + h * .65, C.ink, 2)).join('')}`,
    banco: (x, y, w, h) => `${RR(x, y, w, h, 2)}${Array.from({ length: Math.max(2, Math.round(w / 20)) }, (_, i) => LN(x + w * (i + 1) / (Math.max(2, Math.round(w / 20)) + 1), y + 2, x + w * (i + 1) / (Math.max(2, Math.round(w / 20)) + 1), y + h - 2, C.sepia, 1.2)).join('')}`,
    baul: (x, y, w, h) => `${RR(x, y, w, h, 3)}${LN(x, y + h * .35, x + w, y + h * .35, C.sepia, 1.6)}${RR(x + w / 2 - 5, y + h * .28, 10, 10, 2, C.sepia, 1.5)}`,
    barril: (x, y, w, h) => `${CI(x + w / 2, y + h / 2, Math.min(w, h) / 2)}${CI(x + w / 2, y + h / 2, Math.min(w, h) * .32, C.sepia, 1.4)}${CI(x + w / 2, y + h / 2, Math.min(w, h) * .12, C.sepia, 1.2)}`,
    maquina: (x, y, w, h) => `${RR(x, y + h * .3, w, h * .7, 3)}${RR(x + w * .15, y, w * .7, h * .32, 1, C.sepia, 1.3)}${Array.from({ length: 3 }, (_, i) => LN(x + w * .12, y + h * (.5 + i * .15), x + w * .88, y + h * (.5 + i * .15), C.sepia, 1.4)).join('')}`,
    escopeta: (x, y, w, h) => `${LN(x, y + h / 2, x + w * .72, y + h / 2, C.ink, 3)}${LN(x, y + h / 2 + 4, x + w * .72, y + h / 2 + 4, C.ink, 3)}${P(`M${x + w * .72} ${y + h / 2} l${w * .28} ${h * .3} l-${w * .04} ${h * .2} l-${w * .26} -${h * .1}`, C.ink, 2)}`,
    cuna: (x, y, w, h) => `<ellipse cx="${x + w / 2}" cy="${y + h / 2}" rx="${w / 2}" ry="${h / 2}" fill="none" stroke="${C.ink}" stroke-width="2"/><ellipse cx="${x + w / 2}" cy="${y + h / 2}" rx="${w * .33}" ry="${h * .33}" fill="none" stroke="${C.sepia}" stroke-width="1.4"/>`,
    cuadro: (x, y, w, h) => `${RR(x, y, w, h, 1)}${RR(x + 3, y + 3, w - 6, h - 6, 1, C.sepia, 1.2)}${P(`M${x + 5} ${y + h - 5} l${w * .3} -${h * .4} l${w * .2} ${h * .25} l${w * .2} -${h * .35}`, C.sepia, 1.2)}`,
    mesilla: (x, y, w, h) => `${RR(x, y, w, h, 2)}${CI(x + w * .35, y + h * .5, Math.min(w, h) * .22, C.sepia, 1.4)}${RR(x + w * .6, y + h * .3, w * .28, h * .4, 1, C.sepia, 1.2)}`,
    cajonera: (x, y, w, h) => `${RR(x, y, w, h, 2)}${[.33, .66].map(t => LN(x + 2, y + h * t, x + w - 2, y + h * t, C.sepia, 1.4)).join('')}${[.17, .5, .83].map(t => CI(x + w / 2, y + h * t, 1.8, C.sepia, 1.2)).join('')}`,
    perchero: (x, y, w, h) => `${CI(x + w / 2, y + h / 2, Math.min(w, h) * .12)}${[0, 60, 120, 180, 240, 300].map(a => LN(x + w / 2, y + h / 2, x + w / 2 + Math.cos(a * Math.PI / 180) * Math.min(w, h) * .45, y + h / 2 + Math.sin(a * Math.PI / 180) * Math.min(w, h) * .45, C.sepia, 1.6)).join('')}`,
    lampara: (x, y, w, h) => `${CI(x + w / 2, y + h / 2, Math.min(w, h) * .26)}${[0, 45, 90, 135, 180, 225, 270, 315].map(a => LN(x + w / 2 + Math.cos(a * Math.PI / 180) * Math.min(w, h) * .32, y + h / 2 + Math.sin(a * Math.PI / 180) * Math.min(w, h) * .32, x + w / 2 + Math.cos(a * Math.PI / 180) * Math.min(w, h) * .48, y + h / 2 + Math.sin(a * Math.PI / 180) * Math.min(w, h) * .48, C.sepia, 1.4)).join('')}`,
    caja: (x, y, w, h) => `${RR(x, y, w, h, 2)}${Array.from({ length: 6 }, (_, i) => CI(x + w * (.2 + (i % 3) * .3), y + h * (.32 + Math.floor(i / 3) * .36), 2.4, C.sepia, 1.2)).join('')}`,
    reclinatorio: (x, y, w, h) => `${RR(x, y, w, h, 2)}${RR(x + w * .1, y + h * .1, w * .8, h * .3, 2, C.sepia, 1.3)}`,
    altar: (x, y, w, h) => `${RR(x, y, w, h, 2)}${LN(x + w / 2, y + h * .15, x + w / 2, y + h * .85, C.ink, 2.2)}${LN(x + w * .38, y + h * .35, x + w * .62, y + h * .35, C.ink, 2.2)}`,
    cocina: (x, y, w, h) => FURN.counter(x, y, w, h),
    capa: (x, y, w, h) => `<path d="M${x + w * .5} ${y} q${w * .55} ${h * .15} ${w * .5} ${h * .6} q-${w * .25} ${h * .45} -${w * .5} ${h * .4} q-${w * .25} ${h * .05} -${w * .5} -${h * .4} q-${w * .05} -${h * .45} ${w * .5} -${h * .6}Z" fill="#c9a2a2" fill-opacity=".5" stroke="${C.ink}" stroke-width="2"/>${P(`M${x + w * .3} ${y + h * .3} q${w * .2} ${h * .25} ${w * .4} 0`, C.sepia, 1.3)}`,
    telon: (x, y, w, h) => `${RR(x, y, w, h, 1)}${Array.from({ length: Math.max(6, Math.round(w / 14)) }, (_, i) => P(`M${x + w * (i + .5) / Math.max(6, Math.round(w / 14))} ${y} q${3} ${h / 2} 0 ${h}`, C.red, 1.6)).join('')}`,
    concha: (x, y, w, h) => `${P(`M${x} ${y + h} a${w / 2} ${h} 0 0 1 ${w} 0 Z`)}${P(`M${x + w * .2} ${y + h} a${w * .3} ${h * .6} 0 0 1 ${w * .6} 0`, C.sepia, 1.3)}`,
    daga: (x, y, w, h) => `${P(`M${x} ${y + h / 2} L${x + w * .7} ${y + h * .2} L${x + w * .7} ${y + h * .8} Z`, C.ink, 2)}${LN(x + w * .7, y, x + w * .7, y + h, C.ink, 3)}${LN(x + w * .7, y + h / 2, x + w, y + h / 2, C.ink, 3)}`,
  });
  // Marcas sobre el suelo o sobre un mueble: sangre, tiza, sombrero, copa, papel, huellas...
  const MARK = {
    sangre: (x, y, s) => `<path d="M${x - s * .5} ${y} q${s * .1} -${s * .5} ${s * .5} -${s * .4} q${s * .5} -${s * .1} ${s * .5} ${s * .4} q-${s * .05} ${s * .5} -${s * .5} ${s * .45} q-${s * .5} ${s * .05} -${s * .5} -${s * .45}Z" fill="${C.red}" fill-opacity=".55" stroke="${C.red}" stroke-width="1.5"/>${CI(x + s * .7, y + s * .3, s * .1, C.red, 1, C.red)}${CI(x - s * .6, y - s * .35, s * .07, C.red, 1, C.red)}`,
    tiza: (x, y, s) => `<ellipse cx="${x}" cy="${y}" rx="${s}" ry="${s * .6}" fill="none" stroke="${C.red}" stroke-width="3" stroke-dasharray="9 6"/>`,
    sombrero: (x, y, s) => `<ellipse cx="${x}" cy="${y}" rx="${s}" ry="${s * .85}" fill="#e9dcb8" stroke="${C.ink}" stroke-width="2"/>${CI(x, y, s * .5, C.ink, 2, '#cdbb8c')}`,
    copa: (x, y, s) => `${CI(x, y, s * .6, C.ink, 2, '#f4ead2')}${CI(x, y, s * .3, C.sepia, 1.3)}`,
    papel: (x, y, s) => `<g transform="rotate(-12 ${x} ${y})">${RR(x - s * .6, y - s * .45, s * 1.2, s * .9, 1, C.ink, 1.6, '#fbf4de')}${LN(x - s * .4, y - s * .1, x + s * .4, y - s * .1, C.sepia, 1)}${LN(x - s * .4, y + s * .15, x + s * .25, y + s * .15, C.sepia, 1)}</g>`,
    huella: (x, y, s) => `<ellipse cx="${x}" cy="${y}" rx="${s * .35}" ry="${s * .7}" fill="${C.sepia}" fill-opacity=".45" stroke="${C.sepia}" stroke-width="1.2"/><ellipse cx="${x + s * .9}" cy="${y + s * .5}" rx="${s * .35}" ry="${s * .7}" fill="${C.sepia}" fill-opacity=".45" stroke="${C.sepia}" stroke-width="1.2"/>`,
    cartucho: (x, y, s) => `${RR(x - s * .5, y - s * .22, s, s * .44, 2, C.ink, 1.8, '#d9b45a')}${LN(x + s * .25, y - s * .22, x + s * .25, y + s * .22, C.ink, 1.4)}`,
    barro: (x, y, s) => `<ellipse cx="${x}" cy="${y}" rx="${s}" ry="${s * .55}" fill="#8a6a3a" fill-opacity=".45" stroke="#8a6a3a" stroke-width="1.2"/>`,
    llave: (x, y, s) => `${CI(x - s * .5, y, s * .3, C.ink, 2)}${LN(x - s * .2, y, x + s * .6, y, C.ink, 2)}${LN(x + s * .4, y, x + s * .4, y + s * .3, C.ink, 2)}`,
    vela: (x, y, s) => `${CI(x, y, s * .4, C.ink, 1.8, '#f4ead2')}${CI(x, y, s * .12, C.gold, 1.2, C.gold)}`,
    medalla: (x, y, s) => `${CI(x, y, s * .45, C.gold, 2, '#e8c86a')}${CI(x, y, s * .2, C.sepia, 1.2)}`,
    daga: (x, y, s) => `${P(`M${x - s * .9} ${y} L${x + s * .35} ${y - s * .18} L${x + s * .35} ${y + s * .18} Z`, C.ink, 2)}${LN(x + s * .35, y - s * .38, x + s * .35, y + s * .38, C.ink, 3)}${LN(x + s * .35, y, x + s * 1.0, y, C.ink, 3)}`,
    mancha: (x, y, s) => `<ellipse cx="${x}" cy="${y}" rx="${s}" ry="${s * .7}" fill="${C.sepia}" fill-opacity=".3" stroke="none"/>`,
  };
  const markSvg = (m, rx, ry, rw, rh) => (MARK[m.type] || MARK.mancha)(rx + m.x * rw, ry + m.y * rh, (m.s || .12) * Math.min(rw, rh));
  const marksOf = (f, rx, ry, rw, rh) => (f.marks || []).map(m => markSvg(m, rx + f.x * rw, ry + f.y * rh, f.w * rw, f.h * rh)).join('');
  const furnSvg = (f, rx, ry, rw, rh) => (FURN[f.type] || FURN.generic)(rx + f.x * rw, ry + f.y * rh, f.w * rw, f.h * rh) + marksOf(f, rx, ry, rw, rh);

  // Ventana en la pared de una sala: side n|s|e|w, at (0-1) centro, len (0-1) largo relativo
  function winSvg(win, x, y, w, h) {
    const len = (win.len || .28), t = 9, at = win.at == null ? .5 : win.at;
    let rx, ry, rw, rh;
    if (win.side === 'n' || win.side === 's') { rw = Math.min(w * len, 120); rh = t; rx = x + w * at - rw / 2; ry = (win.side === 'n' ? y : y + h) - t / 2; }
    else { rw = t; rh = Math.min(h * len, 120); rx = (win.side === 'w' ? x : x + w) - t / 2; ry = y + h * at - rh / 2; }
    const mid = (win.side === 'n' || win.side === 's') ? LN(rx, ry + t / 2, rx + rw, ry + t / 2, C.sepia, 1.2) : LN(rx + t / 2, ry, rx + t / 2, ry + rh, C.sepia, 1.2);
    return `<rect x="${rx}" y="${ry}" width="${rw}" height="${rh}" fill="#bcd4dc" stroke="${C.ink}" stroke-width="2"/>${mid}`;
  }

  // Entrada real del lugar: puerta en el borde exterior de una sala + rotulo
  function entranceSvg(en, x, y, w, h) {
    const at = en.at == null ? .5 : en.at, hz = en.side === 'n' || en.side === 's';
    const px = hz ? x + w * at : (en.side === 'w' ? x : x + w), py = hz ? (en.side === 'n' ? y : y + h) : y + h * at;
    const gap = hz ? `<rect x="${px - 38}" y="${py - 6}" width="76" height="12" fill="#f4ead2"/>${P(`M${px - 38} ${py} a38 38 0 0 ${en.side === 'n' ? 1 : 0} 76 0`, C.red, 2)}` : `<rect x="${px - 6}" y="${py - 38}" width="12" height="76" fill="#f4ead2"/>${P(`M${px} ${py - 38} a38 38 0 0 ${en.side === 'w' ? 0 : 1} 0 76`, C.red, 2)}`;
    const tx = hz ? px : (en.side === 'w' ? px + 52 : px - 52), ty = hz ? (en.side === 'n' ? py + 58 : py - 48) : py + 4;
    return gap + `<text x="${tx}" y="${ty}" text-anchor="middle" font-family="'Courier New',monospace" font-size="14" font-weight="bold" letter-spacing="3" fill="${C.red}">ENTRADA</text>`;
  }
  // Puertas de una sala (en pixeles de la sala ampliada)
  function doorsOfRoom(caso, room, W, H) {
    const byId = new Map(caso.map.rooms.map(r => [r.id, r])); let s = '';
    for (const d of caso.map.doors) {
      const o = d.from === room.id ? byId.get(d.to) : d.to === room.id ? byId.get(d.from) : null; if (!o) continue;
      const x1 = Math.max(room.x, o.x), x2 = Math.min(room.x + room.w, o.x + o.w), y1 = Math.max(room.y, o.y), y2 = Math.min(room.y + room.h, o.y + o.h);
      const sx = W / room.w, sy = H / room.h;
      let dx, dy, vert;
      if (room.x + room.w === o.x) { dx = W; dy = ((y1 + y2) / 2 - room.y) * sy; vert = true; }
      else if (o.x + o.w === room.x) { dx = 0; dy = ((y1 + y2) / 2 - room.y) * sy; vert = true; }
      else if (room.y + room.h === o.y) { dy = H; dx = ((x1 + x2) / 2 - room.x) * sx; vert = false; }
      else if (o.y + o.h === room.y) { dy = 0; dx = ((x1 + x2) / 2 - room.x) * sx; vert = false; }
      else continue;
      s += vert ? `<rect x="${dx - 5}" y="${dy - 34}" width="10" height="68" fill="#f4ead2"/>${P(`M${dx} ${dy - 34} a34 34 0 0 ${dx ? 0 : 1} 0 68`, C.sepia, 1.6)}` : `<rect x="${dx - 34}" y="${dy - 5}" width="68" height="10" fill="#f4ead2"/>${P(`M${dx - 34} ${dy} a34 34 0 0 ${dy ? 1 : 0} 68 0`, C.sepia, 1.6)}`;
    }
    return s;
  }

  // Plano completo (cuadricula 12x8). selected = sala resaltada; state.rooms indica desbloqueadas/visitadas.
  function planoSvg(caso, st, opts = {}) {
    const cell = opts.cell || 100, g = caso.map.grid, W = g.cols * cell, H = g.rows * cell;
    const roomState = id => (st.rooms || []).find(r => r.id === id) || {};
    let s = `<svg viewBox="-14 -14 ${W + 28} ${H + 28}" xmlns="http://www.w3.org/2000/svg" class="plano">`;
    s += `<defs><pattern id="hatch" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="12" height="12" fill="#cfc2a0"/><rect width="5" height="12" fill="#b9aa84"/></pattern></defs>`;
    s += `<rect x="-10" y="-10" width="${W + 20}" height="${H + 20}" fill="#f4ead2" stroke="${C.sepia}" stroke-width="3"/>`;
    for (const r of caso.map.rooms) {
      const rs = roomState(r.id), x = r.x * cell, y = r.y * cell, w = r.w * cell, h = r.h * cell;
      const here = st.room === r.id, locked = !rs.unlocked;
      s += `<g data-room="${r.id}" class="room${locked ? ' locked' : ''}">`;
      s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${here ? '#f1d98f' : locked ? 'url(#hatch)' : rs.visited ? '#dfe9c6' : '#fffaec'}" stroke="${C.ink}" stroke-width="4"/>`;
      if (!locked && !here && !rs.visited && opts.legend !== false) s += `<rect x="${x + 5}" y="${y + 5}" width="${w - 10}" height="${h - 10}" fill="none" stroke="${C.gold}" stroke-width="3" stroke-dasharray="10 7"/>`;
      if (!locked) {
        (r.decor || []).forEach(d => { s += furnSvg(d, x, y, w, h); });
        (r.objects || []).forEach(o => { if (o.furniture) s += furnSvg(o.furniture, x, y, w, h); });
        (r.marks || []).forEach(m => { s += markSvg(m, x, y, w, h); });
      } else {
        s += `<g transform="translate(${x + w / 2 - 22} ${y + h / 2 - 28}) scale(1.9)">${icon('lock', 24, '#6b5b3e')}</g>`;
      }
      (r.windows || []).forEach(wn => { s += winSvg(wn, x, y, w, h); });
      if (caso.map.entrance && caso.map.entrance.room === r.id) s += entranceSvg(caso.map.entrance, x, y, w, h);
      s += `<text x="${x + 10}" y="${y + 20}" font-family="'Courier New',monospace" font-size="13" letter-spacing="2" fill="${C.sepia}" stroke="#f4ead2" stroke-width="5" paint-order="stroke" stroke-linejoin="round">${esc(r.name.toUpperCase())}</text>`;
      if (opts.legend !== false) {
        const lab = here ? 'AQUÍ' : locked ? 'CERRADA' : rs.visited ? 'VISITADA' : 'ABIERTA', col = here ? C.gold : locked ? '#6b5b3e' : rs.visited ? C.green : '#b8893a', bw = lab.length * 9.5 + 22;
        s += `<g class="stt"><rect x="${x + w - bw - 8}" y="${y + h - 30}" width="${bw}" height="22" rx="11" fill="${col}" stroke="#fff" stroke-width="2"/><text x="${x + w - bw / 2 - 8}" y="${y + h - 14.5}" text-anchor="middle" font-family="'Courier New',monospace" font-weight="bold" font-size="13" letter-spacing="1" fill="#fff">${lab}</text></g>`;
      }
      s += '</g>';
    }
    // puertas
    const byId = new Map(caso.map.rooms.map(r => [r.id, r]));
    for (const d of caso.map.doors) {
      const a = byId.get(d.from), b = byId.get(d.to); if (!a || !b) continue;
      // lado compartido
      const x1 = Math.max(a.x, b.x), x2 = Math.min(a.x + a.w, b.x + b.w), y1 = Math.max(a.y, b.y), y2 = Math.min(a.y + a.h, b.y + b.h);
      if (a.x + a.w === b.x || b.x + b.w === a.x) { const x = (a.x + a.w === b.x ? b.x : a.x) * cell, y = ((y1 + y2) / 2) * cell; s += `<rect x="${x - 6}" y="${y - 22}" width="12" height="44" fill="#f4ead2"/>${P(`M${x} ${y - 22} a44 44 0 0 1 0 44`, C.sepia, 1.5)}`; }
      else if (a.y + a.h === b.y || b.y + b.h === a.y) { const y = (a.y + a.h === b.y ? b.y : a.y) * cell, x = ((x1 + x2) / 2) * cell; s += `<rect x="${x - 22}" y="${y - 6}" width="44" height="12" fill="#f4ead2"/>${P(`M${x - 22} ${y} a44 44 0 0 1 44 0`, C.sepia, 1.5)}`; }
    }
    return s + '</svg>';
  }

  // Textos claros de lo que se pide en cada paso de la acusacion
  function accAsk(caso, step, st) {
    const a = st.accusation, steps = caso.accusation.steps;
    const ans = id => { const x = steps.find(z => z.id === id); if (!x || a.answers[id] == null || x.kind === 'evidence') return null; const o = accOptions(caso, x, st).find(q => q.v === a.answers[id]); return o ? o.t : null; };
    if (step.kind === 'evidence') {
      const key = step.id.replace(/^pruebas_/, ''), claim = ans(key), x = steps.find(z => z.id === key);
      const topic = { culpable: 'que el culpable es quien habéis señalado', metodo: 'el método que habéis elegido', motivo: 'el motivo que habéis elegido' }[key] || ('vuestra respuesta sobre «' + key + '»');
      return { what: `Tenéis que demostrar ${topic}.`, claim: claim || null, how: `Elegid exactamente ${step.pick} pruebas de vuestro tablón que lo demuestren. Tocad una prueba para marcarla (otra vez para quitarla). Con ${step.pick} marcadas, confirmad.`, warn: (st.cluesData || []).length < step.pick ? `Solo tenéis ${st.cluesData.length} pruebas en el tablón. Fijad más hallazgos para poder elegir ${step.pick}.` : '' };
    }
    const kindTxt = step.kind === 'hypothesis' ? 'la hipótesis que mejor explica el caso' : step.kind === 'suspect' ? 'al sospechoso que creéis culpable' : 'la respuesta que creéis correcta';
    return { what: `Elegid ${kindTxt}.`, claim: null, how: 'Es UNA sola respuesta. Poneos de acuerdo antes de tocar: no se puede cambiar el paso anterior.', warn: '' };
  }

  // Barajado determinista (mismo orden en movil y proyector; cambia en cada intento)
  function shuffled(list, seed) {
    let h = 1779033703 ^ String(seed).length; for (const ch of String(seed)) { h = Math.imul(h ^ ch.charCodeAt(0), 3432918353); h = (h << 13) | (h >>> 19); }
    const rnd = () => { h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
    const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a;
  }
  function accOptions(caso, step, st) {
    const o = step.kind === 'hypothesis' ? caso.hypotheses.map(h => ({ v: h.id, t: h.text })) : step.kind === 'suspect' ? caso.suspects.map(x => ({ v: x.id, t: x.name + ' · ' + x.role })) : step.options.map(x => ({ v: x, t: x }));
    return shuffled(o, st.started + '|' + step.id + '|' + st.accusation.attempts);
  }

  // Miniatura del plano de un caso (sin nombres de salas)
  function thumbSvg(thumb) {
    const st = { rooms: thumb.map.rooms.map(r => ({ id: r.id, unlocked: true })), room: null };
    return planoSvg(thumb, st, { cell: 100, legend: false }).replace('class="plano"', 'class="thumb"');
  }

  // Sala ampliada: muebles numerados (los examinados se marcan)
  function salaSvg(room, st, caso) {
    const W = 760, H = Math.round(W * room.h / room.w), pad = 0;
    let s = `<svg viewBox="-8 -8 ${W + 16} ${H + 16}" xmlns="http://www.w3.org/2000/svg" class="sala">`;
    s += `<rect x="0" y="0" width="${W}" height="${H}" fill="#f4ead2" stroke="${C.ink}" stroke-width="7"/>`;
    (room.decor || []).forEach(d => { s += furnSvg(d, 0, 0, W, H); });
    const fid = st && st.last && st.last.type === 'examine' && (room.objects || []).some(x => x.id === st.last.object) ? st.last.object : null;
    (room.objects || []).forEach((o, i) => {
      if (!o.furniture) return;
      s += `<g class="fo ${fid ? (o.id === fid ? 'on' : 'off') : ''}">` + furnSvg(o.furniture, 0, 0, W, H);
      const cx = (o.furniture.x + o.furniture.w / 2) * W, cy = (o.furniture.y + o.furniture.h / 2) * H;
      const done = (st.examined || []).includes(o.id);
      if (o.id === fid) s += `<circle class="ring" cx="${cx}" cy="${cy}" r="34" fill="none" stroke="#8b2e2a" stroke-width="6"/><circle class="ring r2" cx="${cx}" cy="${cy}" r="34" fill="none" stroke="#d9a441" stroke-width="4"/>`;
      s += `<g class="tag"><circle cx="${cx}" cy="${cy}" r="16" fill="${done ? C.green : C.gold}"/><text x="${cx}" y="${cy + 6}" text-anchor="middle" font-family="Georgia,serif" font-weight="bold" font-size="17" fill="#fff">${i + 1}</text></g></g>`;
    });
    (room.marks || []).forEach(m => { s += markSvg(m, 0, 0, W, H); });
    (room.windows || []).forEach(wn => { s += winSvg(wn, 0, 0, W, H); });
    s += doorsOfRoom(caso, room, W, H);
    if (caso.map.entrance && caso.map.entrance.room === room.id) s += entranceSvg(caso.map.entrance, 0, 0, W, H);
    return s + '</svg>';
  }

  // ---------- Piezas del tablon ----------
  const KIND_ICON = (c) => {
    if (c.icon) return c.icon;
    const t = (c.title || '').toLowerCase();
    if (/llave/.test(t)) return 'key'; if (/arma|cuchillo|navaja/.test(t)) return 'knife';
    return 'lens';
  };
  const KIND_LABEL = { note: 'Nota', document: 'Documento', letter: 'Carta', clipping: 'Recorte', photo: 'Foto', evidence: 'Prueba' };

  function pieceHtml(c, idx) {
    const rot = [-3, 2, -2, 3, -1, 2.5][idx % 6];
    const k = c.kind || 'note';
    const style = `--r:${rot}deg`;
    if (k === 'photo') return `<div class="piece photo" style="${style}"><div class="img">${icon(KIND_ICON(c), 72, '#efe3c8', 1.1)}</div><div class="cap">${esc(c.title)}</div><i class="tape"></i></div>`;
    if (k === 'evidence') return `<div class="piece bag" style="${style}"><div class="bagtop">PRUEBA</div><div class="bagicon">${icon(KIND_ICON(c), 64, C.ink, 1.2)}</div><div class="cap">${esc(c.title)}</div></div>`;
    if (k === 'letter') return `<div class="piece letter" style="${style}"><svg viewBox="0 0 230 90" class="env"><path d="M0 0L115 80L230 0" fill="none" stroke="${C.sepia}" stroke-width="2"/></svg><div class="cap">${esc(c.title)}</div><i class="pin"></i></div>`;
    if (k === 'clipping') return `<div class="piece clip" style="${style}"><div class="h">${esc(c.title.toUpperCase())}</div><div class="cols"><b></b><b></b></div><i class="pin"></i></div>`;
    if (k === 'document') return `<div class="piece doc" style="${style}"><div class="t">${esc(c.title.toUpperCase())}</div><div class="ln"></div><div class="ln"></div><div class="ln"></div><div class="ln short"></div><i class="pin"></i></div>`;
    return `<div class="piece note" style="${style}"><span>${esc(c.title)}</span><i class="pin"></i></div>`;
  }

  // Pieza a pantalla completa (proyector)
  function pieceFull(c) {
    const k = c.kind || 'note';
    const body = c.body || c.text || '';
    const paras = esc(body).split(/\n+/).map(p => `<p>${p}</p>`).join('');
    if (k === 'photo' || k === 'evidence') {
      return `<div class="full photofull"><div class="frame"><div class="img">${icon(KIND_ICON(c), 280, '#efe3c8', .7)}</div><h2>${esc(c.title)}</h2><p class="mono">${esc(KIND_LABEL[k])}</p><p>${esc(c.text)}</p></div></div>`;
    }
    return `<div class="full docfull ${k}"><div class="sheet"><div class="kicker">${esc((KIND_LABEL[k] || '').toUpperCase())}</div><h2>${esc(c.title)}</h2><hr>${paras}</div></div>`;
  }

  window.UI = { C, API, live, esc, icon, ICON, planoSvg, thumbSvg, shuffled, accOptions, salaSvg, accAsk, pieceHtml, pieceFull, KIND_LABEL, FURN };
})();
