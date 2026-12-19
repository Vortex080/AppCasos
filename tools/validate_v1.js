#!/usr/bin/env node
// Validador de casos. Uso: node tools/validate.js cases/<id>/case.json
const fs = require('fs');
const file = process.argv[2];
if (!file) { console.error('Uso: node tools/validate.js <case.json>'); process.exit(2); }

let c;
try { c = JSON.parse(fs.readFileSync(file, 'utf8')); }
catch (e) { console.error('JSON no valido: ' + e.message); process.exit(1); }

const errors = [];
const err = (m) => errors.push(m);
const words = (s) => String(s || '').trim().split(/\s+/).filter(Boolean).length;
const arr = (x) => (Array.isArray(x) ? x : []);
const need = (cond, m) => { if (!cond) err(m); return !!cond; };
const maxWords = (txt, n, where) => { if (words(txt) > n) err(`${where}: ${words(txt)} palabras (maximo ${n})`); };
const snake = /^[a-z0-9]+(_[a-z0-9]+)*$/;

// 1. Estructura minima
for (const k of ['meta','intro','map','suspects','clues','timeline','phases','solution','accusation_options'])
  need(c[k] !== undefined, `Falta el campo raiz "${k}"`);
if (errors.length) done();

const rooms = arr(c.map.rooms), suspects = arr(c.suspects), clues = arr(c.clues), phases = arr(c.phases);

// 2. Cantidades
need(suspects.length === 5, `Sospechosos: ${suspects.length} (deben ser 5)`);
need(rooms.length === 6, `Salas: ${rooms.length} (deben ser 6)`);
need(phases.length === 3, `Fases: ${phases.length} (deben ser 3)`);
const objects = rooms.flatMap(r => arr(r.objects).map(o => ({ ...o, room: r.id })));
need(objects.length >= 12 && objects.length <= 16, `Objetos: ${objects.length} (12-16)`);
rooms.forEach(r => { const n = arr(r.objects).length; if (n < 2 || n > 3) err(`Sala ${r.id}: ${n} objetos (2-3)`); });
need(clues.length >= 14 && clues.length <= 18, `Pistas: ${clues.length} (14-18)`);
const keyClues = clues.filter(x => x.is_key), reds = clues.filter(x => x.is_red_herring);
need(keyClues.length >= 6 && keyClues.length <= 7, `Pistas clave: ${keyClues.length} (6-7)`);
need(reds.length >= 3 && reds.length <= 4, `Pistas falsas: ${reds.length} (3-4)`);
need(arr(c.intro.paragraphs).length === 4, `Parrafos de intro: ${arr(c.intro.paragraphs).length} (4)`);
arr(c.intro.paragraphs).forEach((p, i) => { const w = words(p); if (w < 40 || w > 70) err(`intro.paragraphs[${i}]: ${w} palabras (40-70)`); });
suspects.forEach(s => {
  need(arr(s.questions).length === 4, `Sospechoso ${s.id}: ${arr(s.questions).length} preguntas (4)`);
  const r = arr(s.reactions).length; if (r < 2 || r > 3) err(`Sospechoso ${s.id}: ${r} reacciones (2-3)`);
});

// 3. Ids unicos y formato
const seen = new Map();
const reg = (id, kind) => {
  if (!id || !snake.test(id)) err(`Id invalido en ${kind}: "${id}" (snake_case)`);
  if (seen.has(id)) err(`Id duplicado: "${id}" (${seen.get(id)} y ${kind})`); else seen.set(id, kind);
};
rooms.forEach(r => reg(r.id, 'sala'));
objects.forEach(o => reg(o.id, 'objeto'));
suspects.forEach(s => { reg(s.id, 'sospechoso'); arr(s.questions).forEach(q => reg(q.id, 'pregunta')); });
clues.forEach(x => reg(x.id, 'pista'));

const roomIds = new Set(rooms.map(r => r.id));
const suspectIds = new Set(suspects.map(s => s.id));
const clueIds = new Set(clues.map(x => x.id));
const refClue = (id, where) => { if (id != null && !clueIds.has(id)) err(`${where}: pista inexistente "${id}"`); };

// 4. Referencias
need(roomIds.has(c.intro.found_in_room), `intro.found_in_room: sala inexistente "${c.intro.found_in_room}"`);
arr(c.map.doors).forEach((d, i) => {
  need(roomIds.has(d.from), `doors[${i}].from inexistente "${d.from}"`);
  need(roomIds.has(d.to), `doors[${i}].to inexistente "${d.to}"`);
});
objects.forEach(o => refClue(o.gives_clue, `objeto ${o.id}.gives_clue`));
suspects.forEach(s => arr(s.reactions).forEach((r, i) => {
  refClue(r.trigger_clue, `${s.id}.reactions[${i}].trigger_clue`);
  refClue(r.unlocks_clue, `${s.id}.reactions[${i}].unlocks_clue`);
}));
clues.forEach(x => arr(x.points_to).forEach(p => need(suspectIds.has(p), `Pista ${x.id}.points_to: sospechoso inexistente "${p}"`)));
phases.forEach(p => {
  const a = p.advance_when || {};
  arr(a.required_clues).forEach(id => refClue(id, `fase ${p.id}.required_clues`));
  arr(a.required_presentations).forEach(r => { refClue(r.clue, `fase ${p.id}.required_presentations`); need(suspectIds.has(r.suspect), `fase ${p.id}: sospechoso inexistente "${r.suspect}"`); });
});
arr(c.solution.key_clue_chain).forEach(id => refClue(id, 'solution.key_clue_chain'));
arr(c.timeline).forEach((t, i) => { if (t.who !== 'victim' && !suspectIds.has(t.who)) err(`timeline[${i}].who inexistente "${t.who}"`); });

// 5. Culpable
const culprits = suspects.filter(s => s.is_culprit);
need(culprits.length === 1, `Culpables: ${culprits.length} (debe ser 1)`);
if (culprits.length === 1) need(culprits[0].id === c.solution.culprit, `solution.culprit "${c.solution.culprit}" no coincide con is_culprit "${culprits[0].id}"`);
const culpritId = c.solution.culprit;
const keyOnCulprit = keyClues.filter(x => arr(x.points_to).includes(culpritId) && !x.is_red_herring);
need(keyOnCulprit.length >= 4, `Pistas clave que apuntan al culpable: ${keyOnCulprit.length} (minimo 4)`);
need(arr(c.solution.key_clue_chain).length >= 4, 'key_clue_chain: minimo 4 pistas');
reds.forEach(x => { need(!!x.explained_by, `Pista falsa ${x.id}: falta explained_by`); need(!arr(x.points_to).includes(culpritId), `Pista falsa ${x.id}: no puede senalar al culpable`); });

// 6. Plano: limites, solapes y conexion
const cols = c.map.grid && c.map.grid.cols, rws = c.map.grid && c.map.grid.rows;
need(cols === 12 && rws === 8, 'map.grid debe ser 12x8');
rooms.forEach(r => {
  if (![r.x, r.y, r.w, r.h].every(Number.isInteger) || r.w < 1 || r.h < 1 || r.x < 0 || r.y < 0 || r.x + r.w > cols || r.y + r.h > rws)
    err(`Sala ${r.id}: fuera de la cuadricula o medidas invalidas`);
});
for (let i = 0; i < rooms.length; i++) for (let j = i + 1; j < rooms.length; j++) {
  const a = rooms[i], b = rooms[j];
  if (a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h) err(`Salas solapadas: ${a.id} y ${b.id}`);
}
if (rooms.length) {
  const adj = new Map(rooms.map(r => [r.id, new Set()]));
  arr(c.map.doors).forEach(d => { if (adj.has(d.from) && adj.has(d.to)) { adj.get(d.from).add(d.to); adj.get(d.to).add(d.from); } });
  const start = rooms.find(r => (r.unlock_phase || 1) === 1) || rooms[0];
  const vis = new Set([start.id]), q = [start.id];
  while (q.length) for (const n of adj.get(q.shift())) if (!vis.has(n)) { vis.add(n); q.push(n); }
  rooms.forEach(r => { if (!vis.has(r.id)) err(`Sala inalcanzable por puertas: ${r.id}`); });
}
need(rooms.some(r => r.unlock_phase === 2), 'Debe haber una sala con unlock_phase 2');
need(rooms.some(r => r.unlock_phase === 3), 'Debe haber una sala con unlock_phase 3');

// 7. Alcanzabilidad de pistas (objeto o reaccion) y bucles
const fromObject = new Map(); objects.forEach(o => { if (o.gives_clue) fromObject.set(o.gives_clue, o); });
const fromReaction = new Map();
suspects.forEach(s => arr(s.reactions).forEach(r => { if (r.unlocks_clue) fromReaction.set(r.unlocks_clue, { trigger: r.trigger_clue, suspect: s.id }); }));
const roomPhase = new Map(rooms.map(r => [r.id, r.unlock_phase || 1]));
clues.forEach(x => {
  const viaObj = fromObject.get(x.id), viaReac = fromReaction.get(x.id);
  if (!viaObj && !viaReac) { err(`Pista inalcanzable: ${x.id} (ni objeto ni reaccion)`); return; }
  if (viaObj && roomPhase.get(viaObj.room) > (x.phase || 1)) err(`Pista ${x.id}: esta en la sala ${viaObj.room} que se desbloquea despues de la fase ${x.phase}`);
});
const reach = (id, path = new Set()) => {
  if (fromObject.has(id)) return true;
  if (path.has(id)) return false;
  const r = fromReaction.get(id); if (!r) return false;
  path.add(id); const ok = reach(r.trigger, path); path.delete(id); return ok;
};
clues.forEach(x => { if (!reach(x.id)) err(`Pista ${x.id}: depende de un bucle o de una pista inalcanzable`); });
need(objects.some(o => o.gives_clue && roomPhase.get(o.room) === 1), 'Debe haber pistas en salas de la fase 1');

// 8. Fases: avance alcanzable
phases.forEach((p, i) => {
  const a = p.advance_when || {};
  arr(a.required_clues).forEach(id => { const x = clues.find(k => k.id === id); if (x && (x.phase || 1) > p.id) err(`Fase ${p.id}: required_clues incluye ${id}, de la fase ${x.phase}`); });
  if (i < phases.length - 1) need(a.min_clues_found || arr(a.required_clues).length, `Fase ${p.id}: sin condicion de avance`);
  const avail = clues.filter(x => (x.phase || 1) <= p.id).length;
  if (a.min_clues_found > avail) err(`Fase ${p.id}: min_clues_found ${a.min_clues_found} > pistas disponibles ${avail}`);
});
const p2 = phases.find(p => p.id === 2);
if (p2) need(arr(p2.advance_when && p2.advance_when.required_presentations).length >= 1, 'Fase 2: debe exigir al menos una presentacion de prueba');

// 9. Dialogos y longitudes
suspects.forEach(s => {
  arr(s.questions).forEach(q => {
    need(q.answers && typeof q.answers['1'] === 'string', `Pregunta ${q.id}: falta respuesta para la fase "1"`);
    Object.entries(q.answers || {}).forEach(([ph, t]) => maxWords(t, 45, `Respuesta ${q.id} fase ${ph}`));
  });
  arr(s.reactions).forEach((r, i) => maxWords(r.text, 45, `${s.id}.reactions[${i}]`));
});
objects.forEach(o => maxWords(o.examine_text, 35, `Objeto ${o.id}`));
clues.forEach(x => maxWords(x.text, 40, `Pista ${x.id}`));
phases.forEach(p => maxWords(p.enter_narration, 60, `Fase ${p.id}.enter_narration`));
const fw = words(c.solution.final_scene_text); if (fw < 80 || fw > 120) err(`final_scene_text: ${fw} palabras (80-120)`);
maxWords(c.solution.explanation, 120, 'solution.explanation');
need(arr(c.accusation_options.weapons).length === 4, 'accusation_options.weapons: deben ser 4');
need(arr(c.accusation_options.motives).length === 4, 'accusation_options.motives: deben ser 4');

need(arr(c.accusation_options.weapons).includes(c.solution.weapon), "solution.weapon no aparece exacto en accusation_options.weapons");
need(arr(c.accusation_options.motives).includes(c.solution.motive), "solution.motive no aparece exacto en accusation_options.motives");

done();
function done() {
  if (errors.length) { console.error(`\nCASO NO VALIDO (${errors.length} problemas):\n`); errors.forEach(e => console.error(' - ' + e)); process.exit(1); }
  console.log('Caso valido.'); process.exit(0);
}
