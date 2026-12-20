'use strict';
// Cronologia para los jugadores: se construye SOLO con lo que ya han descubierto.
// Cada texto descubierto (pista, objeto examinado, archivo leido, respuesta) aporta eventos:
//  - si el item trae `timeline_entry: {time:"21:30", text:"..."}` se usa tal cual;
//  - si no, se toman las frases que mencionan una hora ("21:30", "a las nueve y media").

const H = { una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12 };
const M = { cuarto: 15, media: 30, veinte: 20, diez: 10, cinco: 5, veinticinco: 25 };
const RE_DIG = /\b([01]?\d|2[0-3])[:h]([0-5]\d)\b/g;
const RE_WORD = /\b(?:a|sobre|hacia|pasadas|antes\s+de|desde|hasta)\s+la?s?\s+(una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce)(?:\s+y\s+(cuarto|media|veinte|diez|cinco|veinticinco)|\s+menos\s+(cuarto|veinte|diez|cinco|veinticinco))?(?:\s+(?:de\s+la\s+)?(manana|mañana|tarde|noche|madrugada))?/gi;

const pad = n => String(n).padStart(2, '0');
const fmt = min => { const m = ((min % 1440) + 1440) % 1440; return pad(Math.floor(m / 60)) + ':' + pad(m % 60); };

function windowOf(text) {
  let lo = 1e9, hi = -1; let m; RE_DIG.lastIndex = 0;
  while ((m = RE_DIG.exec(text))) { const v = (+m[1]) * 60 + (+m[2]); lo = Math.min(lo, v); hi = Math.max(hi, v); }
  return hi < 0 ? null : { lo, hi };
}

function timesIn(sentence, win) {
  const out = []; let m;
  RE_DIG.lastIndex = 0;
  while ((m = RE_DIG.exec(sentence))) out.push((+m[1]) * 60 + (+m[2]));
  RE_WORD.lastIndex = 0;
  while ((m = RE_WORD.exec(sentence))) {
    let h = H[m[1].toLowerCase()], mm = 0;
    if (m[2]) mm = M[m[2].toLowerCase()];
    if (m[3]) { h -= 1; mm = 60 - M[m[3].toLowerCase()]; }
    const q = (m[4] || '').toLowerCase();
    let t;
    if (q === 'tarde' || q === 'noche') t = (h % 12 + 12) * 60 + mm;
    else if (q === 'madrugada') t = (h % 12) * 60 + mm;
    else if (q) t = (h % 12) * 60 + mm;
    else {
      const a = (h % 12) * 60 + mm, b = a + 720;
      if (win) { const d = x => (x < win.lo ? win.lo - x : x > win.hi ? x - win.hi : 0); t = d(b) <= d(a) ? b : a; }
      else t = h >= 6 && h <= 11 ? b : a;
    }
    out.push(t);
  }
  return out;
}

function sentences(text) { return String(text || '').split(/(?<=[.!?…])\s+/).map(s => s.trim()).filter(Boolean); }

function build(caso, state, ix) {
  const win = windowOf(JSON.stringify(caso));
  const items = []; // {key, source, texts[], entry}
  for (const id of state.clues) { const c = ix.clues.get(id); if (c) items.push({ key: 'c:' + id, source: 'Pista: ' + c.title, texts: [c.text, c.body], entry: c.timeline_entry }); }
  for (const id of state.examined) { const o = ix.objects.get(id); if (o) items.push({ key: 'o:' + id, source: 'Examinado: ' + o.name, texts: [o.examine_text], entry: o.timeline_entry }); }
  for (const id of state.files) { const f = ix.files.get(id); if (f) items.push({ key: 'f:' + id, source: 'Archivo: ' + f.title, texts: (f.sections || []).map(s => s.text), entry: f.timeline_entry }); }
  for (const id of state.asked) { const q = ix.questions.get(id); if (q) { const s = ix.suspects.get(q.suspect); items.push({ key: 'q:' + id, source: s ? 'Respuesta de ' + s.name : '', texts: [q.answer], entry: q.timeline_entry }); } }
  // un solo momento por hora: si varias fuentes cuentan lo mismo se junta; si cuentan cosas distintas, se suman (max. 2 frases)
  const tok = t => new Set(String(t).toLowerCase().replace(/[^a-záéíóúñü0-9 ]/g, ' ').split(/\s+/).filter(w => w.length > 3));
  const sim = (a, b) => { const A = tok(a), B = tok(b); let i = 0; A.forEach(w => { if (B.has(w)) i++; }); return i / Math.max(1, Math.min(A.size, B.size)); };
  const byTime = new Map();
  const push = (key, time, text, source) => {
    const g = byTime.get(time) || byTime.set(time, { time, id: key, parts: [], sources: [] }).get(time);
    if (g.parts.some(p => sim(p, text) >= 0.45)) { if (!g.sources.includes(source)) g.sources.push(source); return; }
    if (g.parts.length < 2) { g.parts.push(text); if (!g.sources.includes(source)) g.sources.push(source); }
  };
  for (const it of items) {
    if (it.entry && it.entry.time && it.entry.text) { const m = /^(\d{1,2})[:h](\d{2})$/.exec(it.entry.time); if (m) push(it.key, (+m[1]) * 60 + (+m[2]), it.entry.text, it.source); continue; }
    for (const t of it.texts) for (const s of sentences(t)) {
      const ts = timesIn(s, win); if (!ts.length) continue;
      push(it.key, ts[0], s.length > 230 ? s.slice(0, 227).replace(/\s+\S*$/, '') + '…' : s, it.source);
    }
  }
  const ev = [...byTime.values()].map(g => ({ id: 't' + g.time, time: g.time, text: g.parts.join(' '), source: g.sources.slice(0, 2).join(' · '), parts: g.parts, sources: g.sources }));
  const late = ev.some(e => e.time >= 18 * 60), early = ev.some(e => e.time < 6 * 60);
  const key = e => (late && early && e.time < 6 * 60 ? e.time + 1440 : e.time);
  ev.sort((a, b) => key(a) - key(b));
  return ev.map(e => ({ id: e.id, time: fmt(e.time), text: e.text, source: e.source, parts: e.parts, sources: e.sources }));
}

module.exports = { build, timesIn, fmt };
