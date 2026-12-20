'use strict';
const Timeline = require('./timeline');
// Motor del juego: logica pura, sin red ni disco. Recibe un caso (case.json) y aplica acciones al estado.

const PUBLIC_VIEWS = ['expediente', 'historia', 'cronologia', 'plano', 'sala', 'tablon', 'sospechosos', 'archivos', 'acusacion', 'final'];

function newState(caso) {
  return {
    caseId: caso.meta.id,
    phase: 1,
    room: caso.intro.found_in_room,
    view: { name: 'expediente', id: null },
    visitedRooms: [],
    examined: [],
    clues: [],            // pistas halladas (descubiertas), en orden
    board: { links: [], tags: {} }, // tablon editable: hilos entre piezas y etiquetas
    pinned: [],           // lo que los jugadores han fijado en el tablon (id de pista u 'obj:<id>')
    deferred: [],         // pistas cuya fase aun no llega
    asked: [],            // ids de preguntas hechas
    files: [],            // archivos leidos
    presented: [],        // {clue, suspect}
    flags: [],
    notifications: [],    // avisos para mostrar en pantalla ({kind,text})
    accusation: { step: 0, answers: {}, attempts: 0, result: null },
    finished: false,
    started: Date.now(),
    updated: Date.now(),
  };
}

function index(caso) {
  const rooms = new Map(caso.map.rooms.map(r => [r.id, r]));
  const objects = new Map();
  caso.map.rooms.forEach(r => (r.objects || []).forEach(o => objects.set(o.id, { ...o, room: r.id })));
  const clues = new Map(caso.clues.map(c => [c.id, c]));
  const suspects = new Map(caso.suspects.map(s => [s.id, s]));
  const questions = new Map();
  caso.suspects.forEach(s => (s.questions || []).forEach(q => questions.set(q.id, { ...q, suspect: s.id })));
  const files = new Map(caso.files.map(f => [f.id, f]));
  const rounds = new Map(caso.interrogation_rounds.map(r => [r.id, r]));
  return { rooms, objects, clues, suspects, questions, files, rounds };
}

function c_id(e) { return (e.caso.meta && e.caso.meta.id) || (e.caso.meta && e.caso.meta.title) || 'caso'; }

class Engine {
  constructor(caso, state) {
    this.caso = caso;
    this.ix = index(caso);
    this.state = state || newState(caso);
    if (!this.state.pinned) this.state.pinned = this.state.clues.slice();
  }

  // ---- utilidades ----
  _notify(kind, text) { const n = this.state.notifications; n.push({ kind, text, at: Date.now() }); if (n.length > 20) n.splice(0, n.length - 20); }

  _grant(clueId) {
    const s = this.state;
    if (!clueId || s.clues.includes(clueId) || s.deferred.includes(clueId)) return false;
    const clue = this.ix.clues.get(clueId);
    if (!clue) return false;
    if (clue.phase > s.phase) { s.deferred.push(clueId); return false; }
    s.clues.push(clueId);
    if (this._guided()) s.pinned.push(clueId);
    this._notify('clue', clue.title);
    return true;
  }

  // Facil/demo: guiado (todo lo que se halla va al tablon). Medio y dificil: los jugadores eligen que fijar.
  _guided() { const m = this.caso.meta; return process.env.MISTERIO_GUIDED === '1' || m.difficulty === 'facil' || !!m.demo || !m.difficulty; }

  _releaseDeferred() {
    const s = this.state;
    const still = [];
    for (const id of s.deferred) {
      const c = this.ix.clues.get(id);
      if (c.phase <= s.phase) { s.clues.push(id); if (this._guided()) s.pinned.push(id); this._notify('clue', c.title); } else still.push(id);
    }
    s.deferred = still;
  }

  _canAdvance() {
    const s = this.state;
    if (s.phase >= this.caso.phases.length) return false;
    const w = (this.caso.phases.find(p => p.id === s.phase) || {}).advance_when || {};
    if (w.min_clues_found != null && s.clues.length < w.min_clues_found) return false;
    if (w.min_questions_asked != null && s.asked.length < w.min_questions_asked) return false;
    if ((w.required_clues || []).some(c => !s.clues.includes(c))) return false;
    if ((w.required_presentations || []).some(p => !s.presented.some(x => x.clue === p.clue && x.suspect === p.suspect))) return false;
    return true;
  }

  _advance() {
    const s = this.state;
    let moved = false;
    while (this._canAdvance()) {
      s.phase += 1;
      moved = true;
      const ph = this.caso.phases.find(p => p.id === s.phase);
      this._releaseDeferred();
      this._notify('phase', ph ? ph.name : `Fase ${s.phase}`);
      const newFiles = this.caso.files.filter(f => f.unlock_phase === s.phase);
      newFiles.forEach(f => this._notify('file', f.title));
      const extra = newFiles.map(f => f.unlock_text).filter(Boolean).join(' ');
      s.pendingNarration = ph ? { phase: s.phase, name: ph.name, text: ph.enter_narration + (extra ? ' ' + extra : '') } : null;
    }
    return moved;
  }

  _done(extra = {}) {
    this._advance();
    this.state.updated = Date.now();
    return { ok: true, ...extra };
  }

  _fail(error) { return { ok: false, error }; }

  // ---- acciones ----
  apply(action) {
    const fn = this['do_' + action.type];
    if (!fn) return this._fail('Accion desconocida: ' + action.type);
    return fn.call(this, action);
  }

  do_set_view({ view, id }) {
    if (!PUBLIC_VIEWS.includes(view)) return this._fail('Vista desconocida');
    if (view === 'final' && !this.state.finished) return this._fail('El caso aun no esta resuelto');
    this.state.view = { name: view, id: id || null };
    this.state.ui = { presenting: false };
    this.state.updated = Date.now();
    return { ok: true };
  }

  do_set_ui({ presenting, accSel }) {
    this.state.ui = { presenting: !!presenting, accSel: Array.isArray(accSel) ? accSel.filter(x => this.state.pinned.includes(x)).slice(0, 12) : [] };
    this.state.updated = Date.now();
    return { ok: true };
  }

  // El filtro del tablon en el movil se refleja en el proyector
  do_board_filter({ ids, label }) {
    this.state.boardFilter = Array.isArray(ids) ? { ids: ids.filter(x => typeof x === 'string').slice(0, 60), label: String(label || '').slice(0, 60) } : null;
    this.state.updated = Date.now(); return { ok: true };
  }

  do_dismiss_notification() {
    this.state.notifications.shift();
    return { ok: true };
  }

  do_dismiss_narration() {
    delete this.state.pendingNarration;
    return { ok: true };
  }

  do_enter_room({ room }) {
    const r = this.ix.rooms.get(room);
    if (!r) return this._fail('Sala desconocida');
    if (r.unlock_phase > this.state.phase) return this._fail('Sala todavia cerrada');
    this.state.room = room;
    if (!this.state.visitedRooms.includes(room)) this.state.visitedRooms.push(room);
    this.state.view = { name: 'sala', id: room };
    this.state.last = null;
    return this._done();
  }

  do_examine({ object }) {
    const o = this.ix.objects.get(object);
    if (!o) return this._fail('Objeto desconocido');
    const r = this.ix.rooms.get(o.room);
    if (r.unlock_phase > this.state.phase) return this._fail('Sala todavia cerrada');
    if (!this.state.examined.includes(object)) this.state.examined.push(object);
    const got = this._grant(o.gives_clue);
    const cid = o.gives_clue && this.state.clues.includes(o.gives_clue) ? o.gives_clue : null;
    this.state.last = { type: 'examine', object, name: o.name, text: o.examine_text, clue: got ? this.ix.clues.get(o.gives_clue).title : null, clueId: cid };
    return this._done({ text: o.examine_text, clue: got ? o.gives_clue : null, clueId: cid });
  }

  do_read_file({ file }) {
    const f = this.ix.files.get(file);
    if (!f) return this._fail('Archivo desconocido');
    if (f.unlock_phase > this.state.phase) return this._fail('Archivo todavia bloqueado');
    if (!this.state.files.includes(file)) this.state.files.push(file);
    this.state.view = { name: 'archivos', id: file };
    const got = this._grant(f.gives_clue);
    this.state.last = { type: 'file', file, clueId: f.gives_clue && this.state.clues.includes(f.gives_clue) ? f.gives_clue : null };
    return this._done({ clue: got ? f.gives_clue : null });
  }

  do_ask({ suspect, question }) {
    const q = this.ix.questions.get(question);
    if (!q || q.suspect !== suspect) return this._fail('Pregunta desconocida');
    const round = this.ix.rounds.get(q.round);
    if (round && round.unlock_phase > this.state.phase) return this._fail('Ronda todavia cerrada');
    if (!this.state.asked.includes(question)) this.state.asked.push(question);
    const got = this._grant(q.gives_clue);
    this.state.view = { name: 'sospechosos', id: suspect };
    this.state.ui = { presenting: false };
    this.state.last = { type: 'ask', suspect, question, text: q.text, answer: q.answer, clueId: q.gives_clue && this.state.clues.includes(q.gives_clue) ? q.gives_clue : null };
    return this._done({ answer: q.answer, clue: got ? q.gives_clue : null });
  }

  do_present({ suspect, clue }) {
    const s = this.ix.suspects.get(suspect);
    if (!s) return this._fail('Sospechoso desconocido');
    if (!this.state.pinned.includes(clue) && !this.state.clues.includes(clue)) return this._fail('Esa pista todavia no la habeis hallado');
    this.state.ui = { presenting: false };
    const reaction = (s.reactions || []).find(r => r.trigger_clue === clue);
    // reaccion que todavia no toca (su contenido equivale a una pregunta de una ronda cerrada): no responde y no cuenta como presentada
    if (reaction && reaction.min_phase > this.state.phase) { const t = 'No quiere hablar de eso ahora. Quizá más adelante, cuando haya más confianza.'; this.state.last = { type: 'present', suspect, clue, text: t }; this.state.view = { name: 'sospechosos', id: suspect }; return this._done({ text: t, generic: true, later: true }); }
    if (!this.state.presented.some(p => p.clue === clue && p.suspect === suspect)) this.state.presented.push({ clue, suspect });
    if (!reaction) { const t = 'No parece reconocer eso. Se encoge de hombros y no dice nada util.'; this.state.last = { type: 'present', suspect, clue, text: t }; this.state.view = { name: 'sospechosos', id: suspect }; return this._done({ text: t, generic: true }); }
    if (reaction.sets_flag && !this.state.flags.includes(reaction.sets_flag)) this.state.flags.push(reaction.sets_flag);
    const got = this._grant(reaction.unlocks_clue);
    this.state.last = { type: 'present', suspect, clue, text: reaction.text, clueId: reaction.unlocks_clue && this.state.clues.includes(reaction.unlocks_clue) ? reaction.unlocks_clue : null };
    this.state.view = { name: 'sospechosos', id: suspect };
    return this._done({ text: reaction.text, clue: got ? reaction.unlocks_clue : null });
  }

  // Fijar / quitar del tablon (id de pista descubierta, u 'obj:<id>' de un objeto examinado)
  do_pin({ id }) {
    const s = this.state;
    const ok = typeof id === 'string' && (id.startsWith('obj:') ? s.examined.includes(id.slice(4)) : s.clues.includes(id));
    if (!ok) return this._fail('Eso todavia no lo has examinado');
    if (!s.pinned.includes(id)) { s.pinned.push(id); s.pinEvent = { seq: ((s.pinEvent && s.pinEvent.seq) || 0) + 1, id, kind: 'add', ts: Date.now() }; }
    s.updated = Date.now();
    return { ok: true };
  }

  do_unpin({ id }) {
    const s = this.state;
    if (s.pinned.includes(id)) s.pinEvent = { seq: ((s.pinEvent && s.pinEvent.seq) || 0) + 1, id, kind: 'remove', ts: Date.now() };
    s.pinned = s.pinned.filter(x => x !== id);
    s.ui = { presenting: false, accSel: ((s.ui && s.ui.accSel) || []).filter(x => x !== id) };
    s.updated = Date.now();
    return { ok: true };
  }

  // Tablon editable: unir con hilo / etiquetar (sospechoso, sala o nota libre)
  _board() { const s = this.state; if (!s.board) s.board = { links: [], tags: {} }; return s.board; }
  do_link({ a, b }) {
    const s = this.state, bd = this._board();
    if (a === b || !s.pinned.includes(a) || !s.pinned.includes(b)) return this._fail('Las dos piezas tienen que estar en el tablon');
    const i = bd.links.findIndex(l => (l[0] === a && l[1] === b) || (l[0] === b && l[1] === a));
    if (i >= 0) bd.links.splice(i, 1); else bd.links.push([a, b]);
    s.updated = Date.now(); return { ok: true };
  }
  do_tag({ id, kind, ref, text }) {
    const s = this.state, bd = this._board();
    if (!s.pinned.includes(id)) return this._fail('Esa pieza no esta en el tablon');
    let t;
    if (kind === 'suspect' && this.caso.suspects.some(x => x.id === ref)) t = { k: 'suspect', ref };
    else if (kind === 'room' && this.caso.map.rooms.some(x => x.id === ref)) t = { k: 'room', ref };
    else if (kind === 'text' && typeof text === 'string' && text.trim()) t = { k: 'text', text: text.trim().slice(0, 40) };
    else return this._fail('Etiqueta no valida');
    const arr = bd.tags[id] = bd.tags[id] || [];
    if (!arr.some(x => x.k === t.k && x.ref === t.ref && x.text === t.text) && arr.length < 6) arr.push(t);
    s.updated = Date.now(); return { ok: true };
  }
  do_untag({ id, idx }) {
    const bd = this._board(), arr = bd.tags[id];
    if (arr && arr[idx]) arr.splice(idx, 1);
    this.state.updated = Date.now(); return { ok: true };
  }

  // Abrir una pieza del tablon en el proyector (solo cambia la vista)
  do_open_piece({ clue }) {
    if (!this.state.pinned.includes(clue)) return this._fail('Esa pista no esta en el tablon');
    this.state.view = { name: 'tablon', id: clue };
    this.state.updated = Date.now();
    return { ok: true };
  }

  do_close_piece() {
    this.state.view = { name: 'tablon', id: null };
    this.state.updated = Date.now();
    return { ok: true };
  }

  // ---- acusacion ----
  do_accuse_answer({ step, value }) {
    const steps = this.caso.accusation.steps;
    const acc = this.state.accusation;
    if (this.state.phase < this.caso.phases.length) return this._fail('Todavia no puedes acusar');
    const st = steps.find(x => x.id === step);
    if (!st) return this._fail('Paso desconocido');
    if ((acc.locked || []).includes(step)) return this._fail('Ese paso ya esta bien respondido');
    if (st.kind === 'evidence') {
      if (!Array.isArray(value) || new Set(value).size !== st.pick || value.length !== st.pick) return this._fail(`Elige exactamente ${st.pick} pruebas`);
      if (!value.every(id => this.state.pinned.includes(id))) return this._fail('Solo puedes presentar pruebas fijadas en el tablon');
    }
    acc.answers[step] = value;
    this.state.ui = { presenting: false, accSel: [] };
    acc.step = Math.max(acc.step, steps.findIndex(x => x.id === step) + 1);
    this.state.view = { name: 'acusacion', id: step };
    this.state.updated = Date.now();
    return { ok: true };
  }

  // Volver a un paso ya respondido para cambiarlo (sin perder los demas)
  do_accuse_reopen({ step }) {
    const acc = this.state.accusation, steps = this.caso.accusation.steps;
    if (!steps.some(x => x.id === step)) return this._fail('Paso desconocido');
    if ((acc.locked || []).includes(step)) return this._fail('Ese paso ya esta bien respondido');
    delete acc.answers[step];
    this.state.ui = { presenting: false, accSel: [] };
    this.state.view = { name: 'acusacion', id: step };
    this.state.updated = Date.now();
    return { ok: true };
  }

  do_accuse_submit() {
    const sol = this.caso.solution;
    const steps = this.caso.accusation.steps;
    const acc = this.state.accusation;
    if (steps.some(s => acc.answers[s.id] == null)) return this._fail('Faltan respuestas');
    const check = {};
    for (const st of steps) {
      if (st.id === 'modo') check.modo = acc.answers.modo === sol.mode;
      else if (st.id === 'culpable') check.culpable = acc.answers.culpable === sol.culprit;
      else if (st.kind === 'evidence') { const v = acc.answers[st.id]; check[st.id] = Array.isArray(v) && v.length === st.pick && v.every(id => st.valid.includes(id)); }
      else check[st.id] = acc.answers[st.id] === st.correct;
    }
    const correct = Object.values(check).filter(Boolean).length;
    acc.attempts += 1;
    const all = correct === steps.length;
    acc.result = { correct, total: steps.length, all };
    if (all || (check.culpable && acc.attempts >= 3)) {
      this.state.finished = true;
      this.state.view = { name: 'final', id: null };
    } else {
      // pista sobre el numero de aciertos, sin decir cuales
      // se conservan las correctas (bloqueadas) y se borran solo las falladas
      acc.locked = acc.locked || [];
      for (const st of steps) {
        const ck = check[st.id];
        if (ck) { if (!acc.locked.includes(st.id)) acc.locked.push(st.id); }
        else delete acc.answers[st.id];
      }
      acc.wrong = steps.filter(x => !check[x.id]).map(x => x.id);
      this.state.ui = { presenting: false, accSel: [] };
      this.state.view = { name: 'acusacion', id: null };
    }
    this.state.updated = Date.now();
    return { ok: true, result: acc.result, finished: this.state.finished };
  }

  // ---- vista publica (sin secretos) ----
  // El orden de los sospechosos cambia en cada partida (el culpable no debe ir siempre en el mismo sitio)
  _mixed(list) {
    let h = 1779033703 ^ String(c_id(this)).length; for (const ch of String(c_id(this)) + '|' + (this.state.started || 0)) { h = Math.imul(h ^ ch.charCodeAt(0), 3432918353); h = (h << 13) | (h >>> 19); }
    const rnd = () => { h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
    const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a;
  }

  publicCase() {
    const c = this.caso;
    const strip = (obj, keys) => { const o = { ...obj }; keys.forEach(k => delete o[k]); return o; };
    return {
      meta: c.meta, dossier: c.dossier, intro: c.intro, hypotheses: c.hypotheses,
      map: {
        grid: c.map.grid, doors: c.map.doors, entrance: c.map.entrance || null,
        rooms: c.map.rooms.map(r => ({
          id: r.id, name: r.name, x: r.x, y: r.y, w: r.w, h: r.h, description: r.description, unlock_phase: r.unlock_phase,
          decor: r.decor || [], marks: r.marks || [], windows: r.windows || [], corridor: !!r.corridor,
          objects: (r.objects || []).map(o => ({ id: o.id, name: o.name, icon: o.icon, furniture: o.furniture })),
        })),
      },
      files: c.files.map(f => ({ id: f.id, icon: f.icon, title: f.title, subtitle: f.subtitle, unlock_phase: f.unlock_phase })),
      suspects: this._mixed(c.suspects).map(s => ({
        ...strip(s, ['secret', 'hidden_background', 'is_culprit', 'questions', 'reactions']),
        questions: (s.questions || []).map(q => ({ id: q.id, round: q.round, text: q.text })),
      })),
      interrogation_rounds: c.interrogation_rounds,
      phases: c.phases.map(p => ({ id: p.id, name: p.name })),
      accusation: { steps: c.accusation.steps.map(s => strip(s, ['correct', 'valid'])) },
      clueCount: c.clues.length,
    };
  }

  // Estado + contenido ya desbloqueado, para pintar las pantallas
  // Ayuda: un caminito de lo que falta para la siguiente fase, sin decir exactamente que
  _help() {
    const s = this.state, ix = this.ix, out = [];
    if (s.phase >= this.caso.phases.length) return ['Ya estáis en la última fase: solo queda acusar.'];
    const w = (this.caso.phases.find(p => p.id === s.phase) || {}).advance_when || {};
    const roomName = id => (ix.rooms.get(id) || {}).name;
    const missing = (w.required_clues || []).filter(c => !s.clues.includes(c));
    const where = new Set();
    for (const id of missing) {
      for (const r of this.caso.map.rooms) if (r.unlock_phase <= s.phase && r.objects.some(o => o.gives_clue === id && !s.examined.includes(o.id))) where.add('sala:' + r.id);
      for (const f of this.caso.files) if (f.gives_clue === id && f.unlock_phase <= s.phase && !s.files.includes(f.id)) where.add('archivo');
      for (const su of this.caso.suspects) if ((su.questions || []).some(q => q.gives_clue === id && !s.asked.includes(q.id))) where.add('gente:' + su.id);
      for (const su of this.caso.suspects) if ((su.reactions || []).some(r => r.unlocks_clue === id)) where.add('reaccion');
    }
    if (missing.length) {
      out.push(`Hay ${missing.length === 1 ? 'una pista imprescindible' : missing.length + ' pistas imprescindibles'} que todavía no habéis descubierto.`);
      const rs = [...where].filter(x => x.startsWith('sala:')).map(x => roomName(x.slice(5)));
      if (rs.length) out.push('Quedan cosas por examinar en: ' + rs.join(', ') + '.');
      if (where.has('archivo')) out.push('Hay documentos en los Archivos que aún no habéis leído.');
      const gs = [...where].filter(x => x.startsWith('gente:')).map(x => (ix.suspects.get(x.slice(6)) || {}).name);
      if (gs.length) out.push('Alguien os puede contar algo importante si le hacéis más preguntas: ' + gs.join(', ') + '.');
      if (where.has('reaccion')) out.push('A veces un sospechoso suelta algo cuando le enseñáis una prueba. Probad a presentar lo que ya tenéis.');
    }
    if (w.min_clues_found != null && s.clues.length < w.min_clues_found) out.push(`Aún os faltan pistas por descubrir (llevan ${s.clues.length}; hace falta algo más de rastro). Examinad más objetos y salas.`);
    if (w.min_questions_asked != null && s.asked.length < w.min_questions_asked) out.push(`Aún no habéis interrogado lo suficiente (${s.asked.length} preguntas hechas; hacen falta más). Preguntad a todos, también a los que parecen inocentes.`);
    const pend = (w.required_presentations || []).filter(p => !s.presented.some(x => x.clue === p.clue && x.suspect === p.suspect));
    for (const p of pend) {
      const su = ix.suspects.get(p.suspect), has = s.clues.includes(p.clue);
      out.push(has ? `Hay una prueba que ya tenéis, aunque no la hayáis fijado en el tablón, que debéis enseñar a ${su.name}. Mirad en "Gente → Presentar una prueba".` : `Os falta una prueba que enseñar a ${su.name}; primero hay que encontrarla.`);
    }
    if (!out.length) out.push('Ya tenéis todo lo necesario: la siguiente fase llegará con la próxima acción.');
    return out;
  }

  publicState() {
    const s = this.state;
    const ix = this.ix;
    const out = { ...s };
    out.guided = this._guided();
    out.help = this._help();
    out.cluesData = s.pinned.map(id => {
      if (id.startsWith('obj:')) { const o = ix.objects.get(id.slice(4)); return { id, title: o.name, text: o.examine_text, kind: 'evidence', type: 'physical', phase: 1, points_to: [], is_key: false, obj: true }; }
      return strip2(ix.clues.get(id));
    });
    if (s.pinEvent) { const pe = s.pinEvent, ob = pe.id.startsWith('obj:'), it = ob ? ix.objects.get(pe.id.slice(4)) : ix.clues.get(pe.id); out.pinEvent = { seq: pe.seq, id: pe.id, kind: pe.kind, ts: pe.ts, title: it ? (ob ? it.name : it.title) : '', ckind: ob ? 'evidence' : (it && it.kind) || 'note' }; }
    { const bd = s.board || { links: [], tags: {} }, nm = {}; this.caso.suspects.forEach(x => nm[x.id] = x.name); this.caso.map.rooms.forEach(x => nm[x.id] = x.name);
      out.board = { links: bd.links.filter(l => s.pinned.includes(l[0]) && s.pinned.includes(l[1])), tags: {} };
      for (const id of Object.keys(bd.tags)) if (s.pinned.includes(id)) out.board.tags[id] = bd.tags[id].map(t => ({ k: t.k, label: t.k === 'text' ? t.text : (nm[t.ref] || t.ref) })); }
    out.unpinnedData = s.clues.filter(id => !s.pinned.includes(id)).map(id => ({ id, title: ix.clues.get(id).title }));
    out.filesData = s.files.map(id => ix.files.get(id));
    out.examinedData = s.examined.map(id => { const o = ix.objects.get(id); return { id, room: o.room, name: o.name, text: o.examine_text }; });
    out.askedData = s.asked.map(id => { const q = ix.questions.get(id); return { id, suspect: q.suspect, text: q.text, answer: q.answer }; });
    out.rooms = this.caso.map.rooms.map(r => ({ id: r.id, unlocked: r.unlock_phase <= s.phase, visited: s.visitedRooms.includes(r.id) }));
    out.ending = s.finished ? { text: this.caso.solution.final_scene_text, explanation: this.caso.solution.explanation, prize: this.caso.solution.prize_text } : null;
    out.timelineData = Timeline.build(this.caso, s, ix);
    delete out.deferred;
    return out;
  }
}

function strip2(c) {
  const o = { ...c };
  ['points_to', 'is_key', 'is_red_herring', 'explained_by'].forEach(k => delete o[k]);
  return o;
}

module.exports = { Engine, newState, PUBLIC_VIEWS };
