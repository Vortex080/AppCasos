'use strict';
// Coloca los muebles de cada sala sin solapes. Uso: node tools/layout.js cases/<id>/case.json
const fs = require('fs');
const { T, box, overlap } = require('../web/shared/furniture-meta');
const file = process.argv[2];
const caso = JSON.parse(fs.readFileSync(file, 'utf8'));
const MARGIN = 0.12;   // separacion con las paredes (celdas)

function fits(cand, placed, room) {
  const b = box(cand, room);
  if (b.x1 < MARGIN - 1e-6 || b.y1 < MARGIN - 1e-6 || b.x2 > room.w - MARGIN + 1e-6 || b.y2 > room.h - MARGIN + 1e-6) return false;
  if (b.flat) return true;
  return placed.every(p => box(p, room).flat || !overlap(b, box(p, room)));
}

function place(items, room) {
  // items: [{ref, type}] ; se coloca en orden de tamaño, recorriendo la sala desde las paredes hacia el centro
  const placed = [];
  const order = [...items].sort((a, b) => (T[b.type].w * T[b.type].h) - (T[a.type].w * T[a.type].h));
  let scale = 1;
  for (let attempt = 0; attempt < 8; attempt++) {
    placed.length = 0; let ok = true;
    for (const it of order) {
      const t = T[it.type];
      const variants = [[t.w * scale, t.h * scale]];
      if (it.type === 'shelf' || it.type === 'counter') variants.push([t.h * scale, t.w * scale]);
      let done = false;
      for (const [w, h] of variants) {
        for (let y = MARGIN; y <= room.h - h - MARGIN + 1e-6 && !done; y += 0.05) for (let x = MARGIN; x <= room.w - w - MARGIN + 1e-6 && !done; x += 0.05) {
          const cand = { type: it.type, x: x / room.w, y: y / room.h, w: w / room.w, h: h / room.h };
          if (fits(cand, placed, room)) { placed.push(Object.assign(cand, { ref: it.ref })); done = true; }
        }
        if (done) break;
      }
      if (!done) { ok = false; break; }
    }
    if (ok) return placed;
    scale *= 0.88;
  }
  return null;
}

let bad = 0;
for (const r of caso.map.rooms) {
  const objs = (r.objects || []).map(o => ({ ref: o, type: (o.furniture && T[o.furniture.type]) ? o.furniture.type : 'generic' }));
  const decor = (r.decor || []);
  const body = decor.find(d => d.type === 'body');
  const rug = decor.find(d => d.type === 'rug');
  // el cuerpo se reserva primero, centrado
  const items = [];
  if (body) items.push({ ref: body, type: 'body' });
  items.push(...objs);
  const res = place(items, r);
  if (!res) { console.log(`Sala ${r.id}: no caben ${items.length} elementos`); bad++; continue; }
  res.forEach(p => { const f = { type: p.type, x: +p.x.toFixed(3), y: +p.y.toFixed(3), w: +p.w.toFixed(3), h: +p.h.toFixed(3) }; if (p.ref.furniture || p.type !== 'body') { if (objs.some(o => o.ref === p.ref)) p.ref.furniture = f; else Object.assign(p.ref, f); } });
  if (rug) { // alfombra bajo el mueble mas grande que no sea el cuerpo
    const big = res.filter(p => p.type !== 'body').sort((a, b) => b.w * b.h - a.w * a.h)[0];
    if (big) Object.assign(rug, { x: +Math.max(MARGIN / r.w, big.x - .03).toFixed(3), y: +Math.max(MARGIN / r.h, big.y - .05).toFixed(3), w: +Math.min(1 - MARGIN / r.w, big.w + .08).toFixed(3), h: +Math.min(1 - MARGIN / r.h, big.h + .15).toFixed(3) });
    r.decor = decor.map(d => d === rug ? rug : d);
    if (big) { rug.w = Math.min(rug.w, 1 - rug.x - 0.02); rug.h = Math.min(rug.h, 1 - rug.y - 0.02); }
  }
}
fs.writeFileSync(file, JSON.stringify(caso, null, 2));
console.log(bad ? `${bad} salas sin resolver` : 'Mobiliario colocado sin solapes.');
process.exit(bad ? 1 : 0);
