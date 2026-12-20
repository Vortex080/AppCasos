'use strict';
// Partida automatica: comprueba que el caso se puede jugar de principio a fin con el motor.
// No imprime nada de la historia, solo contadores y errores.
const fs = require('fs');
const { Engine } = require('../server/engine');

const file = process.argv[2];
if (!file) { console.error('Uso: node tools/playtest.js cases/<id>/case.json'); process.exit(2); }
const caso = JSON.parse(fs.readFileSync(file, 'utf8'));
const e = new Engine(caso);
const errors = [];
{ const t = new Engine(caso); const g = t._guided(); const o0 = caso.map.rooms.flatMap(r => (r.objects || []).map(o => ({ ...o, room: r.id }))).find(o => o.gives_clue && caso.clues.find(c => c.id === o.gives_clue).phase === 1);
  if (o0) { t.apply({ type: 'examine', object: o0.id }); const n = t.publicState().cluesData.length; if (!g && n !== 0) errors.push('En medio/dificil el hallazgo no debe ir solo al tablon'); if (g && n !== 1) errors.push('En facil el hallazgo debe ir solo al tablon');
    if (!g) { const bad = t.apply({ type: 'present', suspect: caso.suspects[0].id, clue: o0.gives_clue }); if (!bad.ok) errors.push('Una pista hallada, aunque no se fije, debe poder presentarse (si no, la fase puede atascarse)'); if (!t.apply({ type: 'pin', id: o0.gives_clue }).ok || t.publicState().cluesData.length !== 1) errors.push('Fijar una pista no funciona'); const ob = caso.map.rooms.flatMap(r => r.objects || []).find(o => !o.gives_clue && t.ix.rooms.get(t.ix.objects.get(o.id).room).unlock_phase === 1); if (ob) { t.apply({ type: 'examine', object: ob.id }); if (!t.apply({ type: 'pin', id: 'obj:' + ob.id }).ok || t.publicState().cluesData.length !== 2) errors.push('Fijar un objeto sin pista no funciona'); } } } }
const act = a => { const r = e.apply(a); if (!r.ok) errors.push(`${a.type}: ${r.error}`); e.state.clues.forEach(id => { if (!e.state.pinned.includes(id)) e.apply({ type: 'pin', id }); }); return r; };
// El jugador elige que fijar: aqui simula que fija todo lo que halla

// Estado inicial y vista publica sin secretos
const pub = JSON.stringify(e.publicCase());
const secrets = [];
caso.suspects.forEach(s => { if (s.hidden_background) secrets.push(s.hidden_background.slice(0, 40)); if (s.secret) secrets.push(s.secret.slice(0, 40)); });
caso.clues.forEach(c => { if (c.explained_by) secrets.push(c.explained_by.slice(0, 40)); });
secrets.push(caso.solution.explanation.slice(0, 40));
secrets.forEach(t => { if (pub.includes(JSON.stringify(t).slice(1, -1))) errors.push('Fuga de secreto en publicCase'); });
if (/is_culprit|hidden_background|knowledge_slip|"correct"/.test(pub)) errors.push('Campos secretos en publicCase');

const phaseLog = [e.state.phase];
for (let round = 0; round < 60 && e.state.phase <= caso.phases.length; round++) {
  const before = JSON.stringify([e.state.clues, e.state.asked, e.state.files, e.state.presented, e.state.phase]);
  for (const r of caso.map.rooms) if (r.unlock_phase <= e.state.phase) { act({ type: 'enter_room', room: r.id }); (r.objects || []).forEach(o => act({ type: 'examine', object: o.id })); }
  for (const f of caso.files) if (f.unlock_phase <= e.state.phase) act({ type: 'read_file', file: f.id });
  for (const s of caso.suspects) for (const q of s.questions) { const rd = caso.interrogation_rounds.find(x => x.id === q.round); if (rd.unlock_phase <= e.state.phase) act({ type: 'ask', suspect: s.id, question: q.id }); }
  for (const s of caso.suspects) for (const re of (s.reactions || [])) if (e.state.clues.includes(re.trigger_clue)) act({ type: 'present', suspect: s.id, clue: re.trigger_clue });
  if (phaseLog[phaseLog.length - 1] !== e.state.phase) phaseLog.push(e.state.phase);
  if (before === JSON.stringify([e.state.clues, e.state.asked, e.state.files, e.state.presented, e.state.phase])) break;
}

const missing = caso.clues.filter(c => !e.state.clues.includes(c.id)).map(c => c.id);
if (e.state.phase !== caso.phases.length) errors.push(`No se llega a la fase final (se queda en ${e.state.phase})`);
if (missing.length) errors.push(`Pistas inalcanzables: ${missing.join(', ')}`);

// Acusacion: primero una respuesta mala, luego la buena
const steps = caso.accusation.steps;
const good = {};
steps.forEach(s => { good[s.id] = s.id === 'modo' ? caso.solution.mode : s.id === 'culpable' ? caso.solution.culprit : s.kind === 'evidence' ? s.valid.slice(0, s.pick) : s.correct; });
const bad = { ...good, metodo: steps.find(s => s.id === 'metodo').options.find(o => o !== good.metodo) };
steps.forEach(s => act({ type: 'accuse_answer', step: s.id, value: bad[s.id] }));
let r = act({ type: 'accuse_submit' });
if (r.finished || r.result.all) errors.push('Una acusacion con un error no deberia cerrar el caso');
const acc = e.state.accusation;
if (JSON.stringify(acc.wrong) !== JSON.stringify(['metodo'])) errors.push('Tras fallar solo debe quedar marcado el paso fallado');
if (e.apply({ type: 'accuse_reopen', step: 'culpable' }).ok) errors.push('No se debe poder editar un paso acertado');
steps.filter(s => acc.wrong.includes(s.id)).forEach(s => act({ type: 'accuse_answer', step: s.id, value: good[s.id] }));
r = act({ type: 'accuse_submit' });
if (!r.finished) errors.push('La acusacion correcta no cierra el caso');
if (!e.publicState().ending) errors.push('Falta el final');

// Persistencia: el estado se puede serializar y reanudar
const again = new Engine(caso, JSON.parse(JSON.stringify(e.state)));
if (again.state.clues.length !== e.state.clues.length) errors.push('El estado no se reanuda bien');

console.log(`Fases recorridas: ${phaseLog.join(' > ')} | pistas ${e.state.clues.length}/${caso.clues.length} | preguntas ${e.state.asked.length} | archivos ${e.state.files.length}`);
if (errors.length) { console.log('ERRORES:\n- ' + [...new Set(errors)].join('\n- ')); process.exit(1); }
console.log('Partida completa OK.');
