#!/usr/bin/env node
// Validador de casos v2. Uso: node tools/validate.js cases/<id>/case.json
const fs = require('fs');
const file = process.argv[2];
if (!file) { console.error('Uso: node tools/validate.js <case.json>'); process.exit(2); }
let c;
try { c = JSON.parse(fs.readFileSync(file, 'utf8')); }
catch (e) { console.error('JSON no valido: ' + e.message); process.exit(1); }

const errors = [];
const err = (m) => errors.push(m);
const arr = (x) => (Array.isArray(x) ? x : []);
const words = (s) => String(s || '').trim().split(/\s+/).filter(Boolean).length;
const need = (cond, m) => { if (!cond) err(m); return !!cond; };
const max = (t, n, w) => { const k = words(t); if (k > n) err(`${w}: ${k} palabras (maximo ${n})`); };
const range = (t, a, b, w) => { const k = words(t); if (k < a || k > b) err(`${w}: ${k} palabras (${a}-${b})`); };
const DEMO = !!(c.meta && c.meta.demo);
const between = (n, a, b, w) => DEMO || need(n >= a && n <= b, `${w}: ${n} (debe estar entre ${a} y ${b})`);
const snake = /^[a-z0-9]+(_[a-z0-9]+)*$/;

for (const k of ['meta','dossier','intro','hypotheses','map','suspects','interrogation_rounds','clues','files','timeline','phases','solution','accusation'])
  need(c[k] !== undefined, `Falta el campo raiz "${k}"`);
if (errors.length) done();

const rooms = arr(c.map.rooms), suspects = arr(c.suspects), clues = arr(c.clues);
const files = arr(c.files), phases = arr(c.phases), rounds = arr(c.interrogation_rounds), hyps = arr(c.hypotheses);

// ---- Cantidades
const V3 = c.meta.version === 3; need(c.meta.version === 2 || V3, 'meta.version debe ser 2 o 3');
if (V3) { const mx = { facil: 6, medio: 10, dificil: 15 }[c.meta.difficulty] || 6; need(suspects.length >= 2 && suspects.length <= mx, `Sospechosos: ${suspects.length} (2-${mx} segun nivel)`); } else need(suspects.length === 6, `Sospechosos: ${suspects.length} (6)`);
need(hyps.length === 3, `Hipotesis: ${hyps.length} (3)`);
if (V3) need(rooms.length >= 1 && rooms.length <= 20, `Salas: ${rooms.length} (1-20)`); else need(rooms.length >= 9 && rooms.length <= 12, `Salas: ${rooms.length} (9-12; los pasillos cuentan como sala)`);
need(phases.length === 4, `Fases: ${phases.length} (4)`);
need(rounds.length === 2, `Rondas: ${rounds.length} (2)`);
need(files.length === 5, `Archivos: ${files.length} (5)`);
const objects = rooms.flatMap(r => arr(r.objects).map(o => ({ ...o, room: r.id })));
// Densidad de objetos segun nivel: facil muy guiado, dificil con muchos sitios donde perderse
const DENS = { facil: { tot: [22, 28], room: [2, 3], scene: [2, 6] }, medio: { tot: [36, 50], room: [4, 6], scene: [6, 8] }, dificil: { tot: [52, 80], room: V3 ? [4, 9] : [6, 9], scene: [9, 12] } }[c.meta.difficulty] || { tot: [22, 28], room: [2, 3], scene: [2, 6] };
const RICH = !DEMO && ['medio', 'dificil'].includes(c.meta.difficulty);
between(objects.length, DENS.tot[0], DENS.tot[1], 'Objetos totales');
if (RICH) need(objects.filter(o => !o.gives_clue).length >= objects.length * 0.5, 'Al menos la mitad de los objetos deben ser de relleno (gives_clue null) para que el jugador decida que es pista');
rooms.forEach(r => {
  const n = arr(r.objects).length;
  if (r.corridor) between(n, 2, 4, `Objetos en el pasillo ${r.id}`);
  else if (r.id === c.intro.found_in_room) between(n, DENS.scene[0], DENS.scene[1], `Objetos en sala de la escena ${r.id}`);
  else between(n, DENS.room[0], DENS.room[1], `Objetos en sala ${r.id}`);
});
between(clues.length, 28, 34, 'Pistas');
const keyClues = clues.filter(x => x.is_key), reds = clues.filter(x => x.is_red_herring);
between(keyClues.length, 10, 12, 'Pistas clave');
between(reds.length, 6, 8, 'Pistas falsas');
need(clues.length - keyClues.length - reds.length >= 8, 'Debe haber al menos 8 pistas ni clave ni falsas');
files.forEach(f => between(arr(f.sections).length, 2, 3, `Secciones del archivo ${f.id}`));
suspects.forEach(s => {
  const qs = arr(s.questions);
  need(qs.length >= 3 && qs.length <= 10, `Sospechoso ${s.id}: ${qs.length} preguntas (3-10; cada uno distinto segun lo que sepa)`);
  need(qs.filter(q => q.round === 1).length >= 2, `Sospechoso ${s.id}: la ronda 1 debe tener al menos 2 preguntas`);
  between(arr(s.reactions).length, 2, 3, `Reacciones de ${s.id}`);
  need(arr(s.chats).length === 1, `Sospechoso ${s.id}: debe tener 1 hilo de chat`);
  arr(s.chats).forEach(ch => between(arr(ch.messages).length, 3, 5, `Mensajes del chat de ${s.id}`));
});
between(arr(c.dossier.synopsis).length, 3, 4, 'dossier.synopsis');
between(arr(c.dossier.background).length, 2, 3, 'dossier.background');
need(arr(c.intro.paragraphs).length === 4, 'intro.paragraphs debe tener 4');

// Pasillos, ventanas y decorado (sensacion de sala llena)
{ const SIDES = ['n', 's', 'e', 'w'];
  rooms.forEach(r => {
    arr(r.windows).forEach((w, i) => { if (!SIDES.includes(w.side) || typeof w.at !== 'number' || w.at < 0 || w.at > 1) err(`Ventana ${i} de ${r.id}: side n|s|e|w y at entre 0 y 1`); });
    if (RICH && !r.corridor) need(arr(r.decor).length >= 3, `Sala ${r.id}: al menos 3 elementos de decorado (alfombra, reloj, planta, sillas...) para que se vea llena`);
  });
  if (!DEMO && ['medio', 'dificil'].includes(c.meta.difficulty)) need(rooms.filter(r => arr(r.windows).length).length >= Math.ceil(rooms.length / 2), 'Al menos la mitad de las salas deben tener ventana');
  const sx = new Set(rooms.map(r => r.w + 'x' + r.h)); if (!DEMO && ['medio', 'dificil'].includes(c.meta.difficulty)) need(sx.size >= Math.min(4, rooms.length), 'El plano debe tener salas de tamaños variados (al menos 4 tamaños distintos), no una cuadricula uniforme');
  if (!DEMO && ['medio', 'dificil'].includes(c.meta.difficulty)) need(rooms.some(r => r.corridor), 'Debe haber al menos un pasillo (room.corridor: true)');
}
// ---- Ids
const seen = new Map();
const reg = (id, kind) => {
  if (!id || !snake.test(String(id))) err(`Id invalido en ${kind}: "${id}" (snake_case)`);
  if (seen.has(id)) err(`Id duplicado: "${id}" (${seen.get(id)} y ${kind})`); else seen.set(id, kind);
};
hyps.forEach(h => reg(h.id, 'hipotesis'));
rooms.forEach(r => reg(r.id, 'sala'));
// Mobiliario del plano
const FURN_TYPES = Object.keys(require('../web/shared/furniture-meta').T);
rooms.forEach(r => {
  const items = [...arr(r.objects).map(o => [o.id, o.furniture]), ...arr(r.decor).map((d, i) => [`decor${i}`, d])];
  items.forEach(([id, f]) => {
    if (!f) return err(`Mueble: ${id} (sala ${r.id}) no tiene "furniture"`);
    if (!FURN_TYPES.includes(f.type)) err(`Mueble ${id}: tipo "${f.type}" no esta en el catalogo`);
    const ok = [f.x, f.y, f.w, f.h].every(n => typeof n === 'number' && n >= 0 && n <= 1);
    if (!ok || f.x + f.w > 1.0001 || f.y + f.h > 1.0001) err(`Mueble ${id}: x,y,w,h deben estar entre 0 y 1 y caber en la sala`);
  });
});

// Sin solapes entre muebles (alfombras aparte) y dentro de la sala
{
  const FM = require('../web/shared/furniture-meta');
  rooms.forEach(r => {
    const els = [...arr(r.objects).map(o => ({ id: o.id, f: o.furniture })), ...arr(r.decor).filter(d => d.type !== 'rug').map((d, i) => ({ id: `decor${i}`, f: d }))].filter(e => e.f && FM.T[e.f.type]);
    const boxes = els.map(e => ({ id: e.id, b: FM.box(e.f, r) }));
    boxes.forEach(a => { if (a.b.x1 < 0 || a.b.y1 < 0 || a.b.x2 > r.w || a.b.y2 > r.h) err(`Mueble ${a.id} sobresale de la sala ${r.id}`); });
    for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) if (FM.overlap(boxes[i].b, boxes[j].b)) err(`Muebles solapados en ${r.id}: ${boxes[i].id} y ${boxes[j].id}`);
  });
}

objects.forEach(o => reg(o.id, 'objeto'));
suspects.forEach(s => { reg(s.id, 'sospechoso'); arr(s.questions).forEach(q => reg(q.id, 'pregunta')); });
clues.forEach(x => reg(x.id, 'pista'));
files.forEach(f => reg(f.id, 'archivo'));

const roomIds = new Set(rooms.map(r => r.id)), suspectIds = new Set(suspects.map(s => s.id));
const clueIds = new Set(clues.map(x => x.id)), hypIds = new Set(hyps.map(h => h.id));
const clueById = new Map(clues.map(x => [x.id, x]));
const refClue = (id, w) => { if (id != null && !clueIds.has(id)) err(`${w}: pista inexistente "${id}"`); };

// ---- Referencias
need(roomIds.has(c.intro.found_in_room), `intro.found_in_room inexistente "${c.intro.found_in_room}"`);
arr(c.map.doors).forEach((d, i) => { need(roomIds.has(d.from), `doors[${i}].from inexistente "${d.from}"`); need(roomIds.has(d.to), `doors[${i}].to inexistente "${d.to}"`); });
objects.forEach(o => refClue(o.gives_clue, `objeto ${o.id}`));
files.forEach(f => refClue(f.gives_clue, `archivo ${f.id}`));
suspects.forEach(s => {
  arr(s.questions).forEach(q => { refClue(q.gives_clue, `pregunta ${q.id}`); need(rounds.some(r => r.id === q.round), `Pregunta ${q.id}: ronda inexistente ${q.round}`); });
  arr(s.reactions).forEach((r, i) => { refClue(r.trigger_clue, `${s.id}.reactions[${i}].trigger_clue`); refClue(r.unlocks_clue, `${s.id}.reactions[${i}].unlocks_clue`); });
});
clues.forEach(x => arr(x.points_to).forEach(p => need(suspectIds.has(p), `Pista ${x.id}.points_to inexistente "${p}"`)));
phases.forEach(p => {
  const a = p.advance_when || {};
  arr(a.required_clues).forEach(id => refClue(id, `fase ${p.id}.required_clues`));
  arr(a.required_presentations).forEach(r => { refClue(r.clue, `fase ${p.id} presentacion`); need(suspectIds.has(r.suspect), `fase ${p.id}: sospechoso inexistente "${r.suspect}"`); });
});
arr(c.solution.key_clue_chain).forEach(id => refClue(id, 'solution.key_clue_chain'));
// Archivos: todo archivo que no esta desde la fase 1 debe explicar en la historia por que aparece ahora
arr(c.files).forEach(f => { if (f.unlock_phase > 1 && !(typeof f.unlock_text === 'string' && f.unlock_text.length > 10)) err(`El archivo "${f.id}" se abre en la fase ${f.unlock_phase}: falta unlock_text (frase que cuenta por que llega o aparece ahora)`); });
// timeline_entry opcional (pistas, archivos, objetos, preguntas): {time:"HH:MM", text:"..."}
{ const all = [...arr(c.clues), ...arr(c.files), ...arr(c.suspects).flatMap(x => arr(x.questions)), ...arr(c.map && c.map.rooms).flatMap(r => arr(r.objects))];
  all.forEach(x => { if (x.timeline_entry && !(/^\d{1,2}[:h]\d{2}$/.test(x.timeline_entry.time) && typeof x.timeline_entry.text === 'string' && x.timeline_entry.text.length > 5)) err(`timeline_entry invalido en ${x.id}`); }); }
arr(c.timeline).forEach((t, i) => { if (t.who !== 'victim' && !suspectIds.has(t.who)) err(`timeline[${i}].who inexistente "${t.who}"`); });
between(arr(c.timeline).length, 10, 14, 'Eventos de timeline');
need(hypIds.has(c.solution.mode), `solution.mode inexistente "${c.solution.mode}"`);

// ---- Culpable
const culprits = suspects.filter(s => s.is_culprit);
need(culprits.length === 1, `Culpables: ${culprits.length} (1)`);
const culpritId = c.solution.culprit;
if (culprits.length === 1) {
  need(culprits[0].id === culpritId, `solution.culprit "${culpritId}" no coincide con is_culprit "${culprits[0].id}"`);
  need(!!culprits[0].hidden_background, 'El culpable debe tener hidden_background');
  const d = String(culprits[0].description || '').toLowerCase();
  const hb = String(culprits[0].hidden_background || '').toLowerCase().split(/\s+/).filter(w => w.length > 7);
  if (hb.length && hb.some(w => d.includes(w))) err('La descripcion del culpable parece mencionar su hidden_background');
}
need(keyClues.filter(x => arr(x.points_to).includes(culpritId) && !x.is_red_herring).length >= 6, 'Al menos 6 pistas clave deben señalar al culpable');
need(arr(c.solution.key_clue_chain).length >= 5, 'key_clue_chain: minimo 5 pistas');
reds.forEach(x => { need(!!x.explained_by, `Pista falsa ${x.id}: falta explained_by`); need(!arr(x.points_to).includes(culpritId), `Pista falsa ${x.id}: no puede señalar al culpable`); });

// ---- Plano
need(c.map.grid && c.map.grid.cols === 12 && c.map.grid.rows === 8, 'map.grid debe ser 12x8');
rooms.forEach(r => {
  if (![r.x, r.y, r.w, r.h].every(Number.isInteger) || r.w < 1 || r.h < 1 || r.x < 0 || r.y < 0 || r.x + r.w > 12 || r.y + r.h > 8) err(`Sala ${r.id}: fuera de la cuadricula`);
  need([1, 2, 3].includes(r.unlock_phase), `Sala ${r.id}: unlock_phase debe ser 1, 2 o 3`);
});
for (let i = 0; i < rooms.length; i++) for (let j = i + 1; j < rooms.length; j++) {
  const a = rooms[i], b = rooms[j];
  if (a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h) err(`Salas solapadas: ${a.id} y ${b.id}`);
}
if (rooms.length) {
  const adj = new Map(rooms.map(r => [r.id, new Set()]));
  arr(c.map.doors).forEach(d => { if (adj.has(d.from) && adj.has(d.to)) { adj.get(d.from).add(d.to); adj.get(d.to).add(d.from); } });
  const start = rooms.find(r => r.unlock_phase === 1) || rooms[0];
  const vis = new Set([start.id]), q = [start.id];
  while (q.length) for (const n of adj.get(q.shift())) if (!vis.has(n)) { vis.add(n); q.push(n); }
  rooms.forEach(r => { if (!vis.has(r.id)) err(`Sala inalcanzable por puertas: ${r.id}`); });
}

if (V3 && !DEMO) {
  const en = c.map.entrance, byR = new Map(rooms.map(r => [r.id, r]));
  need(en && byR.has(en.room) && ['n', 's', 'e', 'w'].includes(en.side) && en.at >= 0 && en.at <= 1, 'map.entrance {room, side n|s|e|w, at 0-1} obligatorio: la entrada real del lugar');
  if (en && byR.has(en.room)) {
    const r = byR.get(en.room), onEdge = en.side === 'n' ? r.y === 0 : en.side === 's' ? r.y + r.h === (c.map.grid.rows) : en.side === 'w' ? r.x === 0 : r.x + r.w === c.map.grid.cols;
    need(onEdge, `La entrada (${en.room}, ${en.side}) debe estar en el borde exterior del plano`);
    need(r.unlock_phase === 1, 'La sala de la entrada debe estar abierta desde la fase 1');
    const adj2 = new Map(rooms.map(x => [x.id, new Set()])); arr(c.map.doors).forEach(d => { if (adj2.has(d.from) && adj2.has(d.to)) { adj2.get(d.from).add(d.to); adj2.get(d.to).add(d.from); } });
    const vis2 = new Set([en.room]), q2 = [en.room]; while (q2.length) for (const n of adj2.get(q2.shift())) if (!vis2.has(n)) { vis2.add(n); q2.push(n); }
    rooms.forEach(x => need(vis2.has(x.id), `Sala inalcanzable desde la entrada: ${x.id}`));
  }
  arr(c.map.doors).forEach((d, i) => { const a = byR.get(d.from), b = byR.get(d.to); if (!a || !b) return;
    const sv = (a.x + a.w === b.x || b.x + b.w === a.x) && Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) >= 1, sh = (a.y + a.h === b.y || b.y + b.h === a.y) && Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) >= 1;
    need(sv || sh, `Puerta ${d.from}-${d.to}: las salas no comparten pared (puerta imposible)`); });
}
[2, 3].forEach(p => need(rooms.some(r => r.unlock_phase === p), `Debe haber una sala con unlock_phase ${p}`));

// ---- Origen y fase de cada pista
const roomPhase = new Map(rooms.map(r => [r.id, r.unlock_phase]));
const roundPhase = new Map(rounds.map(r => [r.id, r.unlock_phase]));
const sources = new Map(); // clue -> [{kind, phase, trigger?}]
const addSrc = (id, s) => { if (!id) return; if (!sources.has(id)) sources.set(id, []); sources.get(id).push(s); };
objects.forEach(o => addSrc(o.gives_clue, { kind: `objeto ${o.id}`, phase: roomPhase.get(o.room) }));
files.forEach(f => addSrc(f.gives_clue, { kind: `archivo ${f.id}`, phase: f.unlock_phase }));
suspects.forEach(s => {
  arr(s.questions).forEach(q => addSrc(q.gives_clue, { kind: `pregunta ${q.id}`, phase: roundPhase.get(q.round), suspect: s.id }));
  arr(s.reactions).forEach(r => addSrc(r.unlocks_clue, { kind: `reaccion ${s.id}`, phase: 1, trigger: r.trigger_clue }));
});
clues.forEach(x => {
  const ss = sources.get(x.id);
  if (!ss) { err(`Pista inalcanzable: ${x.id}`); return; }
  if (!ss.some(s => s.trigger || (s.phase || 1) <= (x.phase || 1))) err(`Pista ${x.id} (fase ${x.phase}): su fuente se desbloquea despues (${ss.map(s => s.kind + ' f' + s.phase).join(', ')})`);
  ss.forEach(s => { if (s.trigger) { const t = clueById.get(s.trigger); if (t && t.phase > x.phase) err(`Pista ${x.id}: la reaccion depende de ${s.trigger}, de fase posterior`); } });
});
const reach = (id, path = new Set()) => {
  const ss = sources.get(id) || [];
  if (ss.some(s => !s.trigger)) return true;
  if (path.has(id)) return false;
  path.add(id); const ok = ss.some(s => s.trigger && reach(s.trigger, path)); path.delete(id); return ok;
};
clues.forEach(x => { if (!reach(x.id)) err(`Pista ${x.id}: depende de un bucle o de una pista inalcanzable`); });

// ---- Resbalon de conocimiento
const slip = clueById.get(c.solution.knowledge_slip);
if (!slip) err(`solution.knowledge_slip inexistente "${c.solution.knowledge_slip}"`);
else {
  const ok = (sources.get(slip.id) || []).some(s => s.suspect === culpritId && roundPhase.get(2) === s.phase);
  need(ok, 'knowledge_slip debe salir de una pregunta de ronda 2 del culpable');
}

// ---- Fases
phases.forEach((p, i) => {
  const a = p.advance_when || {};
  const availClues = clues.filter(x => (x.phase || 1) <= p.id).length;
  const availQ = suspects.reduce((n, s) => n + arr(s.questions).filter(q => roundPhase.get(q.round) <= p.id).length, 0);
  arr(a.required_clues).forEach(id => { const x = clueById.get(id); if (x && x.phase > p.id) err(`Fase ${p.id}: required_clues ${id} es de la fase ${x.phase}`); });
  arr(a.required_presentations).forEach(r => {
    const x = clueById.get(r.clue); if (x && x.phase > p.id) err(`Fase ${p.id}: presentacion de ${r.clue} (fase ${x.phase})`);
    const s = suspects.find(k => k.id === r.suspect);
    if (s) need(arr(s.reactions).some(k => k.trigger_clue === r.clue), `Fase ${p.id}: ${r.suspect} no tiene reaccion a ${r.clue}`);
  });
  if (a.min_clues_found > availClues) err(`Fase ${p.id}: min_clues_found ${a.min_clues_found} > pistas disponibles ${availClues}`);
  if (a.min_questions_asked > availQ) err(`Fase ${p.id}: min_questions_asked ${a.min_questions_asked} > preguntas disponibles ${availQ}`);
  if (i < 3) need(a.min_clues_found || arr(a.required_clues).length, `Fase ${p.id}: sin condicion de avance`);
  else need(Object.keys(a).length === 0, 'Fase 4: advance_when debe ser {}');
  if (p.id === 2 || p.id === 3) need(arr(a.required_presentations).length >= 1, `Fase ${p.id}: debe exigir al menos una presentacion de prueba`);
});

if (!DEMO && !['facil', 'medio', 'dificil'].includes(c.meta.difficulty)) err('meta.difficulty debe ser facil, medio o dificil');
// ---- Acusacion
const steps = arr(c.accusation.steps);
const firstN = V3 ? steps.findIndex(s => s.kind === 'evidence') : 5, headN = firstN < 0 ? steps.length : firstN;
if (V3) { need(steps.slice(0, 2).map(s => s.id).join(',') === 'modo,culpable', 'accusation.steps: los 2 primeros pasos deben ser modo,culpable'); ['metodo', 'motivo', 'delata'].forEach(id => need(steps.some(s => s.id === id && s.kind === 'options'), `accusation.steps: falta el paso de opciones "${id}"`)); steps.slice(2, headN).forEach(s => need(s.kind === 'options', `Paso ${s.id}: antes de las pruebas solo opciones`)); need(headN >= 5 && steps.length - headN >= 3, 'La acusacion v3 necesita al menos 3 pasos de opciones y 3 de pruebas'); }
else need(steps.slice(0, 5).map(s => s.id).join(',') === 'modo,culpable,metodo,motivo,delata', 'accusation.steps: los 5 primeros pasos deben ser modo,culpable,metodo,motivo,delata');
steps.slice(headN).forEach(s => {
  need(s.kind === 'evidence' && /^pruebas_/.test(s.id), `Paso extra ${s.id}: debe ser kind "evidence" con id pruebas_*`);
  need(Number.isInteger(s.pick) && s.pick >= 1 && arr(s.valid).length >= s.pick, `Paso ${s.id}: pick y valid (al menos pick pruebas validas)`);
  arr(s.valid).forEach(id => need(clueIds.has(id), `Paso ${s.id}: la prueba "${id}" no existe`));
  need(arr(s.valid).length <= s.pick + 4, `Paso ${s.id}: demasiadas pruebas validas (maximo pick+4)`);
});
steps.forEach(s => {
  if (s.kind === 'options') { need(V3 && c.meta.difficulty === 'dificil' ? (arr(s.options).length >= 6 && arr(s.options).length <= 8) : arr(s.options).length === 4, `Paso ${s.id}: ${V3 && c.meta.difficulty === 'dificil' ? '6-8' : '4'} opciones`); need(arr(s.options).includes(s.correct), `Paso ${s.id}: correct no coincide exacto con una opcion`); }
});

// ---- Reacciones que duplican preguntas de rondas aun cerradas (se podria saltar el bloqueo presentando pruebas)
{ const tok = t => new Set(String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(w => w.length > 3));
  const sim = (a, b) => { const A = tok(a), B = tok(b); let i = 0; A.forEach(w => { if (B.has(w)) i++; }); return i / Math.max(1, Math.min(A.size, B.size)); };
  const roundPhase = new Map(arr(c.interrogation_rounds).map(r => [r.id, r.unlock_phase]));
  suspects.forEach(s => arr(s.reactions).forEach(r => {
    const cl = arr(c.clues).find(x => x.id === r.trigger_clue); const from = Math.max(cl ? cl.phase : 1, r.min_phase || 1);
    arr(s.questions).forEach(q => { const rp = roundPhase.get(q.round) || 1; if (!DEMO && rp > from && sim(r.text, q.answer) >= 0.3) err(`${s.id}: la reaccion a "${r.trigger_clue}" se parece a la respuesta de "${q.id}" (ronda ${q.round}, fase ${rp}) pero se puede obtener antes: pon reactions[].min_phase >= ${rp} o reescribela`); });
  })); }

// ---- Longitudes
arr(c.intro.paragraphs).forEach((p, i) => range(p, 40, 70, `intro.paragraphs[${i}]`));
arr(c.dossier.synopsis).forEach((p, i) => max(p, 90, `dossier.synopsis[${i}]`));
arr(c.dossier.background).forEach((b, i) => max(b.text, 90, `dossier.background[${i}]`));
suspects.forEach(s => {
  range(s.statement && s.statement.text, 40, 70, `Declaracion de ${s.id}`);
  max(s.statement && s.statement.summary, 20, `Resumen de declaracion de ${s.id}`);
  max(s.description, 45, `Descripcion de ${s.id}`);
  arr(s.questions).forEach(q => max(q.answer, 45, `Respuesta ${q.id}`));
  arr(s.reactions).forEach((r, i) => max(r.text, 45, `${s.id}.reactions[${i}]`));
  arr(s.chats).forEach(ch => arr(ch.messages).forEach((m, i) => max(m.text, 28, `Chat ${s.id}[${i}]`)));
});
files.forEach(f => arr(f.sections).forEach((s, i) => max(s.text, 90, `Archivo ${f.id}[${i}]`)));
objects.forEach(o => max(o.examine_text, 40, `Objeto ${o.id}`));
clues.forEach(x => max(x.text, 40, `Pista ${x.id}`));
phases.forEach(p => max(p.enter_narration, 60, `Fase ${p.id}.enter_narration`));
range(c.solution.final_scene_text, 80, 120, 'final_scene_text');
max(c.solution.explanation, 140, 'solution.explanation');

done();
function done() {
  if (DEMO) { const SIZE = /^(Sospechosos:|Salas:|Archivos:|Debe haber al menos 8|Sospechoso \w+: (\d+ preguntas|la ronda)|intro\.paragraphs|.*\d+ palabras|key_clue_chain: minimo|Al menos 6 pistas clave|Objetos|Pistas|Mensajes|Reacciones|Secciones|dossier\.|Eventos)/; for (let i = errors.length - 1; i >= 0; i--) if (SIZE.test(errors[i])) errors.splice(i, 1); }
  if (errors.length) { console.error(`\nCASO NO VALIDO (${errors.length} problemas):\n`); errors.forEach(e => console.error(' - ' + e)); process.exit(1); }
  console.log('Caso valido.'); process.exit(0);
}
