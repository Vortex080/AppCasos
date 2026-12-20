// Mando del movil: elige que se ve en el proyector y hace todas las acciones.
(function () {
  const { API, live, esc, icon, planoSvg, thumbSvg, KIND_LABEL } = UI;
  const app = document.getElementById('app'), modal = document.getElementById('modal');
  let caso = null, activeId = null, st = null, cases = [];
  const ui = { help: false, tl: null, filter: 'all', q: '', seenCount: 0, tab: 'caso', room: null, suspect: null, file: null, result: null, presentOpen: false, confirmReset: false };

  const NAV = [['caso', 'doc', 'Caso'], ['plano', 'map', 'Plano'], ['tablon', 'pin', 'Tablón'], ['gente', 'person', 'Gente'], ['archivos', 'folder', 'Archivos'], ['acusar', 'scale', 'Acusar']];

  async function run(action) {
    const r = await API.act(action);
    if (!r.ok) ui.result = { error: r.error };
    return r;
  }

  // ---------- pantallas ----------
  function selector() {
    return `<div class="hd"><span>MISTERIO EN CASA</span></div><div class="pad"><h2 class="t">Elige un caso</h2><p class="sub">Se verá en el proyector.</p>
      ${cases.map(c => `<div class="card case">${c.difficulty ? `<i class="ribbon ${c.difficulty}">${{facil:'FÁCIL',medio:'MEDIO',dificil:'DIFÍCIL'}[c.difficulty] || ''}</i>` : ''}<h4>${esc(c.title)}</h4><p class="tag">${c.duration_min || '?'} MIN${c.progress ? ` · FASE ${c.progress.phase} · ${c.progress.clues} PISTAS${c.progress.finished ? ' · RESUELTO' : ''}` : ''}</p>
        <button class="btn gold" data-start="${c.id}">${c.progress ? 'Continuar' : 'Empezar'}</button>${c.progress ? `<button class="btn ghost" data-start="${c.id}" data-reset="1">Empezar de cero</button>` : ''}</div>`).join('')}</div>`;
  }

  function header() {
    const ph = (caso.phases.find(p => p.id === st.phase) || {}).name || '';
    return `<div class="hd"><span>FASE ${st.phase}/${caso.phases.length} · <b>${esc(ph.toUpperCase())}</b></span><span>${st.guided ? `PISTAS <b>${st.clues.length}/${caso.clueCount}</b>` : `TABLÓN <b>${st.cluesData.length}</b>`}</span></div>`;
  }

  // Elegir si algo va al tablon (solo medio/dificil; en facil todo va solo)
  function pinBox(id) {
    if (!id || st.guided) return '';
    return st.pinned.includes(id)
      ? `<div class="pinbox"><span class="pinned">&#10003; En el tablón</span><button class="btn sm ghost" data-unpin="${id}">Quitar</button></div>`
      : `<div class="pinbox"><button class="btn sm gold" data-pin="${id}">Coger como pista</button><button class="btn sm ghost" data-dismiss="1">No coger</button></div>`;
  }
  // Panel fijo abajo: el texto se lee sin subir y los botones de pista siempre a la vista
  function dock(title, text, pin) {
    return `<div class="res dock"><b>${esc(title)}</b><div class="rtext">${esc(text)}</div>${pin || ''}</div>`;
  }
  function resBox() {
    const r = ui.result; if (!r) return '';
    if (r.error) return `<div class="res"><b>AVISO</b>${esc(r.error)}</div>`;
    return dock(r.title || 'RESULTADO', r.text || '', pinBox(r.clueId || (r.objectId ? 'obj:' + r.objectId : null)));
  }

  function tCronologia() {
    const ev = st.timelineData || [], e = ev.find(x => x.id === ui.tl);
    if (e) {
      const i = ev.indexOf(e);
      return `<div class="pad"><button class="bk" data-tl="list">← Cronología</button><div class="tlm-time">${esc(e.time)}</div>
        <div class="card"><h4>Qué ocurrió</h4>${(e.parts && e.parts.length ? e.parts : [e.text]).map(p => `<p>${esc(p)}</p>`).join('')}</div>
        <div class="card"><h4>De dónde lo sabéis</h4>${(e.sources && e.sources.length ? e.sources : [e.source]).filter(Boolean).map(x => `<p>${esc(x)}</p>`).join('') || '<p>Sin fuente registrada.</p>'}</div>
        <div class="card"><h4>Contexto</h4><p>${i > 0 ? `Antes, a las <b>${esc(ev[i - 1].time)}</b>: ${esc(ev[i - 1].text)}` : 'Es el primer momento que conocéis.'}</p><p>${i < ev.length - 1 ? `Después, a las <b>${esc(ev[i + 1].time)}</b>: ${esc(ev[i + 1].text)}` : 'Es el último momento que conocéis.'}</p></div>
        <div class="tlnav">${i > 0 ? `<button class="btn ghost" data-tl="${ev[i - 1].id}">← ${esc(ev[i - 1].time)}</button>` : '<span></span>'}${i < ev.length - 1 ? `<button class="btn ghost" data-tl="${ev[i + 1].id}">${esc(ev[i + 1].time)} →</button>` : '<span></span>'}</div></div>`;
    }
    return `<div class="pad"><button class="bk" data-ui='{"tl":null}'>← Caso</button><h2 class="t">Cronología de la noche</h2><p class="sub">Se va escribiendo a medida que descubrís cosas. Toca un momento para ver el detalle; también se marca en el proyector.</p>
      ${ev.length ? ev.map(x => `<div class="card row tlrow" data-tl="${x.id}"><div class="tlm-t">${esc(x.time)}</div><div class="grow"><p>${esc(x.text.length > 110 ? x.text.slice(0, 107).replace(/\s+\S*$/, '') + '…' : x.text)}</p></div></div>`).join('') : '<div class="card"><p>Todavía no hay momentos fechados. Examinad, interrogad y leed.</p></div>'}</div>`;
  }

  function tAyuda() {
    return `<div class="pad"><button class="bk" data-ui='{"help":false}'>← Caso</button><h2 class="t">¿Qué nos falta?</h2><p class="sub">Un caminito, no la solución.</p>
      ${(st.help || []).map(h => `<div class="card"><p>${esc(h)}</p></div>`).join('')}</div>`;
  }

  function tCaso() {
    if (ui.help) return tAyuda();
    if (ui.tl) return tCronologia();
    return `<div class="pad"><h2 class="t">${esc(caso.meta.title)}</h2><p class="sub">${esc(caso.meta.tagline || '')}</p>
      <button class="btn" data-act='{"type":"set_view","view":"expediente"}'>Ver expediente en pantalla</button>
      <button class="btn gold" data-act='{"type":"set_view","view":"historia"}'>Leer la historia en pantalla</button>
      <button class="btn" data-ui='{"help":true}'>¿Estamos atascados? Pedir ayuda</button>
      <button class="btn gold" data-tl="list">Cronología de la noche (${(st.timelineData || []).length})</button>
      <button class="btn" data-act='{"type":"set_view","view":"cronologia"}'>Ver cronología en pantalla</button>
      <div class="card"><h4>Progreso</h4><p>Pistas: ${st.clues.length} / ${caso.clueCount}<br>Preguntas hechas: ${st.asked.length}<br>Archivos leídos: ${st.files.length}</p></div>
      <button class="btn ghost" data-exit="1">Cambiar de caso</button></div>`;
  }

  function tPlano() {
    const rooms = caso.map.rooms;
    return `<div class="pad"><h2 class="t">Plano</h2><p class="sub">Elige una sala para ir.</p><div class="planom card" id="planom">${planoSvg(caso, st)}</div>
      ${resBox()}<div class="rlegend"><span class="rs here">Aquí</span><span class="rs vis">Visitada</span><span class="rs open">Abierta</span><span class="rs lock">Cerrada</span></div>${rooms.map(r => { const rs = st.rooms.find(x => x.id === r.id), cls = st.room === r.id ? 'here' : !rs.unlocked ? 'lock' : rs.visited ? 'vis' : 'open', lab = { here: 'AQUÍ', lock: 'CERRADA', vis: 'VISITADA', open: 'ABIERTA' }[cls]; return `<button class="btn rrow ${cls}" ${rs.unlocked ? `data-room="${r.id}"` : 'disabled'}><span>${esc(r.name)}</span><em>${lab}</em></button>`; }).join('')}</div>`;
  }

  function tSala() {
    const room = caso.map.rooms.find(r => r.id === ui.room); if (!room) { ui.room = null; return tPlano(); }
    return `<div class="pad"><button class="bk" data-ui='{"room":null}'>← Plano</button><h2 class="t">${esc(room.name)}</h2><p class="sub">${esc(room.description)}</p>
      <button class="btn ghost" data-act='{"type":"set_view","view":"sala","id":"${room.id}"}'>Mostrar sala en pantalla</button>${resBox()}
      ${(() => { const left = room.objects.filter(o => !st.examined.includes(o.id)).length; return `<div class="objcount ${left ? '' : 'done'}">${left ? `Te quedan ${left} por examinar de ${room.objects.length}` : `Sala completa: ${room.objects.length} de ${room.objects.length} examinados`}</div>`; })()}
      ${room.objects.map((o, i) => { const seen = st.examined.includes(o.id); return `<div class="card row obj ${seen ? 'seen' : 'new'}"><div class="grow"><h4>${i + 1}. ${esc(o.name)}</h4><span class="tag ${seen ? 'ok' : 'pend'}">${seen ? '&#10003; EXAMINADO' : '&#9679; SIN EXAMINAR'}</span></div><button class="btn sm ${seen ? 'ghost' : 'gold'}" data-examine="${o.id}">${seen ? 'Releer' : 'Examinar'}</button></div>`; }).join('')}</div>`;
  }

  // ---- filtros de pruebas (tablon y presentar): evitan la lista interminable ----
  const norm = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const kindIcon = k => (k === 'document' || k === 'letter' || k === 'clipping') ? 'doc' : k === 'photo' ? 'lens' : k === 'evidence' ? 'key' : 'pin';
  function filtered() {
    const all = st.cluesData.map((c, i) => ({ ...c, idx: i, isNew: i >= ui.seenCount })).reverse(); // mas recientes primero
    if (ui.filter === 'new' && !all.some(c => c.isNew)) ui.filter = 'all';
    const q = norm(ui.q);
    const list = all.filter(c => (ui.filter === 'all' || (ui.filter === 'new' ? c.isNew : c.kind === ui.filter || (!c.kind && ui.filter === 'note'))) && (!q || norm(c.title + ' ' + (KIND_LABEL[c.kind] || '')).includes(q)));
    return { all, list };
  }
  function filterBar(all) {
    const kinds = Object.keys(KIND_LABEL).filter(k => all.some(c => (c.kind || 'note') === k));
    const newN = all.filter(c => c.isNew).length;
    const chip = (id, label, n) => `<button class="chip ${ui.filter === id ? 'on' : ''}" data-filter="${id}">${label} <b>${n}</b></button>`;
    return `<input id="q" class="search" type="search" placeholder="Buscar pista…" value="${esc(ui.q)}" autocomplete="off" autocapitalize="off">
      <div class="chips">${chip('all', 'Todas', all.length)}${newN ? chip('new', 'Nuevas', newN) : ''}${kinds.map(k => chip(k, KIND_LABEL[k] + 's', all.filter(c => (c.kind || 'note') === k).length)).join('')}</div>`;
  }
  function shortName(n) { const t = n.split(' ').filter(w => !/^(Dr\.?|Dra\.?|Padre|Don|Doña|Sr\.?|Sra\.?|Capitán|Cabo|Doctor)$/i.test(w)); return t[0] || n; }
  function boardDock(c, nav, pos) {
    const bd = st.board || { links: [], tags: {} }, tags = bd.tags[c.id] || [], links = bd.links.filter(l => l.includes(c.id)).map(l => l[0] === c.id ? l[1] : l[0]);
    const ttl = id => (st.cluesData.find(x => x.id === id) || {}).title || id;
    if (ui.tagging) {
      return `<div class="res dock"><b>ETIQUETAR: ${esc(c.title.toUpperCase())}</b><div class="rtext"><div class="tag" style="margin:4px 0">QUIÉN</div><div class="pk">${caso.suspects.map(x => `<button class="chip" data-act='${JSON.stringify({ type: 'tag', id: c.id, kind: 'suspect', ref: x.id }).replace(/'/g, '&#39;')}'>${esc(shortName(x.name))}</button>`).join('')}</div>
        <div class="tag" style="margin:10px 0 4px">DÓNDE SE ENCONTRÓ</div><div class="pk">${caso.map.rooms.map(x => `<button class="chip" data-act='${JSON.stringify({ type: 'tag', id: c.id, kind: 'room', ref: x.id })}'>${esc(x.name)}</button>`).join('')}</div>
        <div class="tag" style="margin:10px 0 4px">NOTA LIBRE</div><div class="row"><input id="tagtxt" class="search" maxlength="40" placeholder="Qué pasa aquí…" autocomplete="off"><button class="btn sm gold" data-tagtext="${c.id}">Añadir</button></div></div>
        <div class="pinbox"><button class="btn sm ghost" data-ui='{"tagging":false}'>Listo</button></div></div>`;
    }
    return `<div class="res dock"><b>${esc(c.title.toUpperCase())}</b><div class="rtext">${esc(c.text || '')}${tags.length || links.length ? `<div class="mine">${tags.map((t, k) => `<span class="chip on">${esc(t.label)} <a data-act='${JSON.stringify({ type: 'untag', id: c.id, idx: k })}'>&times;</a></span>`).join('')}${links.map(o => `<span class="chip lk">hilo: ${esc(ttl(o))} <a data-act='${JSON.stringify({ type: 'link', a: c.id, b: o })}'>&times;</a></span>`).join('')}</div>` : ''}</div>
      <div class="pinbox"><button class="btn sm ghost" data-piece="${nav[(pos - 1 + nav.length) % nav.length]}">&larr;</button><button class="btn sm ghost" data-piece="${nav[(pos + 1) % nav.length]}">&rarr;</button><button class="btn sm gold" data-ui='{"linkFrom":"${c.id}"}'>Unir hilo</button><button class="btn sm gold" data-ui='{"tagging":true}'>Etiquetar</button><button class="btn sm red" data-act='{"type":"close_piece"}'>Cerrar</button></div></div>`;
  }
  function tTablon() {
    const openId = st.view.name === 'tablon' ? st.view.id : null;
    const cl = st.cluesData, i = cl.findIndex(c => c.id === openId);
    const { all, list } = filtered();
    const nav = list.length ? list.map(c => c.id) : cl.map(c => c.id), pos = nav.indexOf(openId);
    return `<div class="pad"><h2 class="t">Tablón <span class="cnt">${cl.length}</span></h2><p class="sub">Toca una pieza: la leéis aquí abajo y se ve en grande en el proyector.</p>
      ${ui.linkFrom ? `<div class="card linkbar"><b>Unir con hilo:</b> ${esc((cl.find(c => c.id === ui.linkFrom) || {}).title || '')}<br>Toca otra pieza de la lista para unirla (o quitar el hilo).<button class="btn sm ghost" data-ui='{"linkFrom":null}'>Cancelar</button></div>` : ''}
      ${openId && i >= 0 && !ui.linkFrom ? boardDock(cl[i], nav, pos) : ''}
      ${cl.length ? filterBar(all) + (list.length ? list.map(c => `<div class="card row piece-row" data-piece="${c.id}">${icon(kindIcon(c.kind), 28, '#2b2118')}<div class="grow"><h4>${esc(c.title)}</h4><span class="tag">${esc((KIND_LABEL[c.kind] || 'Nota').toUpperCase())}</span></div>${c.isNew ? '<span class="newtag">NUEVA</span>' : ''}</div>`).join('') : '<p class="sub">Ninguna pista coincide.</p>') : '<p class="sub">Aún no hay pistas. Examinad salas e interrogad.</p>'}${!st.guided && st.unpinnedData.length ? `<div class="tag" style="margin:18px 0 6px">HALLADAS SIN FIJAR (${st.unpinnedData.length})</div>${st.unpinnedData.map(c => `<div class="card row"><div class="grow"><h4>${esc(c.title)}</h4></div><button class="btn sm gold" data-pin="${c.id}">Fijar</button></div>`).join('')}` : ''}</div>`;
  }

  function tGente() {
    if (!ui.suspect) return `<div class="pad"><h2 class="t">Sospechosos</h2><p class="sub">Elige a quién interrogar.</p>${caso.suspects.map(s => { const n = st.askedData.filter(a => a.suspect === s.id).length, tot = s.questions.filter(q => (caso.interrogation_rounds.find(r => r.id === q.round) || {}).unlock_phase <= st.phase).length; return `<div class="card row" data-suspect="${s.id}" style="cursor:pointer"><div>${icon('person', 40, '#2b2118', 1.2)}</div><div class="grow"><h4>${esc(s.name)}</h4><span class="tag">${esc(s.role.toUpperCase())} · ${n}/${tot}</span></div></div>`; }).join('')}</div>`;
    const s = caso.suspects.find(x => x.id === ui.suspect), unlockedRounds = caso.interrogation_rounds.filter(r => r.unlock_phase <= st.phase).map(r => r.id);
    const last = st.last && st.last.suspect === s.id && (st.last.type === 'ask' || st.last.type === 'present') ? st.last : null;
    return `<div class="pad"><button class="bk" data-ui='{"suspect":null,"presentOpen":false}'>← Sospechosos</button><h2 class="t">${esc(s.name)}</h2><p class="sub">${esc(s.role)}</p>
      <div class="card"><p>${esc(s.description)}</p>${s.statement ? `<p><b>Declaración:</b> ${esc(s.statement.text)}</p>` : ''}</div>
      ${last ? dock(last.type === 'ask' ? 'RESPUESTA' : 'REACCIÓN', last.type === 'ask' ? last.answer : last.text, pinBox(last.clueId)) : ''}${ui.result && ui.result.error ? resBox() : ''}
      ${caso.interrogation_rounds.filter(r => unlockedRounds.includes(r.id)).map(r => { const qs = s.questions.filter(q => q.round === r.id); return `<div class="tag" style="margin:14px 0 4px">${esc(r.name.toUpperCase())}</div>${qs.map(q => `<button class="q ${st.asked.includes(q.id) ? 'done' : ''}" data-ask="${q.id}">${st.asked.includes(q.id) ? '✓ ' : ''}${esc(q.text)}</button>`).join('')}`; }).join('')}
      <div class="sep"></div><button class="btn gold" data-ui='{"presentOpen":${!ui.presentOpen}}'>Presentar una prueba</button>
      ${ui.presentOpen ? (st.cluesData.length ? (() => { const f = filtered(); return filterBar(f.all) + (f.list.length ? f.list.map(c => `<button class="q" data-present="${c.id}">${esc(c.title)}</button>`).join('') : '<p class="sub">Ninguna pista coincide.</p>'); })() : '<p class="sub">Aún no tenéis pistas.</p>') : ''}
      ${ui.presentOpen && st.unpinnedData && st.unpinnedData.length ? `<div class="tag" style="margin:14px 0 4px">HALLADAS SIN FIJAR</div>${st.unpinnedData.map(c => `<button class="q" data-present="${c.id}">${esc(c.title)}</button>`).join('')}` : ''}</div>`;
  }

  function tArchivos() {
    const f = ui.file ? st.filesData.find(x => x.id === ui.file) : null;
    if (f) return `<div class="pad"><button class="bk" data-ui='{"file":null}'>← Archivos</button><h2 class="t">${esc(f.title)}</h2><p class="sub">${esc(f.subtitle)}</p>${f.sections.map(s => `<div class="card"><h4>${esc(s.heading)}</h4><p>${esc(s.text)}</p></div>`).join('')}${st.last && st.last.type === 'file' && st.last.file === f.id && st.last.clueId ? dock('ARCHIVO', '¿Esto os sirve como pista?', pinBox(st.last.clueId)) : ''}</div>`;
    return `<div class="pad"><h2 class="t">Archivos</h2><p class="sub">Se leen en el proyector.</p>${resBox()}${caso.files.filter(x => st.phase >= x.unlock_phase).map(x => { const open = true; return `<div class="card row" ${open ? `data-file="${x.id}" style="cursor:pointer"` : 'style="opacity:.5"'}><div>${icon(open ? 'folder' : 'lock', 32, '#2b2118')}</div><div class="grow"><h4>${esc(x.title)}</h4><span class="tag ${open ? 'ok' : 'lock'}">${open ? (st.files.includes(x.id) ? 'LEÍDO' : 'DISPONIBLE') : 'TODAVÍA NO DISPONIBLE'}</span></div></div>`; }).join('')}</div>`;
  }

  function askBox(cs) {
    const k = UI.accAsk(caso, cs, st);
    return `<div class="askbox"><b>${esc(k.what)}</b>${k.claim ? `<div class="claim">Vuestra respuesta: <i>${esc(k.claim)}</i></div>` : ''}<p>${esc(k.how)}</p>${k.warn ? `<p class="warn">${esc(k.warn)}</p>` : ''}</div>`;
  }
  function tAcusar() {
    const steps = caso.accusation.steps, a = st.accusation;
    if (st.phase < caso.phases.length) return `<div class="pad"><h2 class="t">Acusación</h2><p class="sub">Todavía no podéis acusar. Seguid investigando.</p><div class="card">${icon('lock', 34, '#8c2f23')}<p>Se abre en la última fase.</p></div></div>`;
    const answered = steps.filter(s => a.answers[s.id] != null).length, firstOpen = steps.findIndex(s => a.answers[s.id] == null), cs = steps[firstOpen < 0 ? steps.length - 1 : firstOpen];
    const allDone = answered === steps.length;
    const lastDone = [...steps].reverse().find(s => a.answers[s.id] != null && !(a.locked || []).includes(s.id));
    const back = lastDone ? `<div class="accback"><button class="btn sm ghost" data-act='${JSON.stringify({ type: 'accuse_reopen', step: lastDone.id })}'>&larr; Volver al paso anterior</button><div class="pk">${steps.filter(s => a.answers[s.id] != null).map(s => (a.locked || []).includes(s.id) ? `<span class="chip lockd">&#128274; ${esc(s.id.replace(/_/g, ' '))}</span>` : `<button class="chip" data-act='${JSON.stringify({ type: 'accuse_reopen', step: s.id })}'>&#9998; ${esc(s.id.replace(/_/g, ' '))}</button>`).join('')}</div><small>Toca un paso para cambiar su respuesta.</small></div>` : '';
    const head = `<h2 class="t">Acusación formal</h2><p class="sub">Paso ${(firstOpen < 0 ? steps.length : firstOpen + 1)} de ${steps.length}</p>${a.result && !a.result.all ? `<div class="res"><b>INTENTO ${a.attempts}</b>${a.result.correct} de ${a.result.total} respuestas correctas. Las acertadas ya están bloqueadas (candado). Corregid solo las ${(a.wrong || []).length} que fallasteis: ${esc((a.wrong || []).map(x => x.replace(/_/g, ' ')).join(', '))}.</div>` : ''}`;
    if (allDone) return `<div class="pad">${head}${back}<div class="card"><p>Habéis respondido todo. ¿Presentáis la acusación?</p></div><button class="btn red" data-act='{"type":"accuse_submit"}'>Presentar acusación</button></div>`;
    if (cs.kind === 'evidence') {
      const sel = (st.ui && st.ui.accSel) || [], { all, list } = filtered();
      return `<div class="pad">${head}${back}<h4 style="font-size:20px;margin:6px 0">${esc(cs.prompt)}</h4>${askBox(cs)}<div class="selbar"><b>${sel.length}</b> de ${cs.pick} elegidas</div>
        <button class="btn red" ${sel.length === cs.pick ? `data-accuse='${esc(JSON.stringify({ step: cs.id, value: sel }))}'` : 'disabled'}>Confirmar estas ${cs.pick} pruebas</button>
        ${filterBar(all)}${list.map(c => `<div class="card row piece-row ${sel.includes(c.id) ? 'picked' : ''}" data-sel="${c.id}">${icon(sel.includes(c.id) ? 'check' : kindIcon(c.kind), 28, sel.includes(c.id) ? '#3f5b3a' : '#2b2118')}<div class="grow"><h4>${esc(c.title)}</h4><span class="tag">${esc((KIND_LABEL[c.kind] || 'Nota').toUpperCase())}</span></div>${sel.includes(c.id) ? `<span class="pickn">${sel.indexOf(c.id) + 1}</span>` : ''}</div>`).join('') || '<p class="sub">Ninguna pista coincide.</p>'}</div>`;
    }
    const opts = UI.accOptions(caso, cs, st);
    return `<div class="pad">${head}${back}<h4 style="font-size:20px">${esc(cs.prompt)}</h4>${askBox(cs)}${opts.map(o => `<button class="opt" data-accuse='${esc(JSON.stringify({ step: cs.id, value: o.v }))}'>${esc(o.t)}</button>`).join('')}</div>`;
  }

  function tFinal() {
    const e = st.ending || {};
    return `<div class="pad"><h2 class="t">Caso cerrado</h2><div class="card"><p>${esc(e.text)}</p><p>${esc(e.explanation)}</p><p class="tag">${esc(e.prize)}</p></div><button class="btn gold" data-exit="1">Volver al inicio</button></div>`;
  }

  function nav() {
    return `<div class="nav"><div>${NAV.map(([k, ic, n]) => `<button class="${ui.tab === k ? 'on' : ''}" data-tab="${k}">${icon(ic, 22, ui.tab === k ? '#b8893a' : '#9a8667')}${n}</button>`).join('')}</div></div>`;
  }

  function render() {
    // narracion de fase
    if (st && st.pendingNarration) {
      const p = st.pendingNarration; modal.className = 'on';
      modal.innerHTML = `<h2>FASE ${p.phase} · ${esc((p.name || '').toUpperCase())}</h2><p>${esc(p.text)}</p><button class="btn gold" data-act='{"type":"dismiss_narration"}'>Continuar</button>`;
    } else modal.className = '';
    if (!st) { paint(selector()); return; }
    let body;
    if (st.finished && st.view.name === 'final') body = tFinal();
    else body = ({ caso: tCaso, plano: ui.room ? tSala : tPlano, tablon: tTablon, gente: tGente, archivos: tArchivos, acusar: tAcusar })[ui.tab]();
    paint(header() + body + (st.finished ? '' : nav()));
    syncFilter();
  }
  function accEvidence() { const steps = caso.accusation.steps, a = st.accusation, o = steps.find(x => a.answers[x.id] == null); return st.phase >= caso.phases.length && o && o.kind === 'evidence'; }
  let sentFilter = 'null';
  function syncFilter() {
    let sig = 'null', payload = { type: 'board_filter', ids: null };
    if ((ui.tab === 'tablon' || (ui.tab === 'acusar' && accEvidence())) && st && !st.finished) {
      const { all, list } = filtered(), q = (ui.q || '').trim();
      if (ui.filter !== 'all' || q) {
        const nm = ui.filter === 'all' ? '' : ui.filter === 'new' ? 'Nuevas' : (KIND_LABEL[ui.filter] || ui.filter) + 's';
        payload = { type: 'board_filter', ids: list.map(c => c.id), label: [nm, q ? '“' + q + '”' : ''].filter(Boolean).join(' · ') };
        sig = JSON.stringify(payload);
      }
    }
    if (sig === sentFilter) return;
    if (sig === 'null' && !(st && st.boardFilter)) { sentFilter = sig; return; }
    sentFilter = sig; run(payload);
  }
  let lastHtml = '';
  function paint(html) {
    if (html === lastHtml) return;
    const key = ui.tab + '|' + ui.tagging + '|' + ui.linkFrom + '|' + ui.help + '|' + ui.tl + '|' + ui.room + '|' + ui.suspect + '|' + ui.file + '|' + (st ? st.finished : '') + '|' + (st ? st.view.name === 'tablon' && st.view.id : '') + '|' + !!ui.presentOpen + '|' + (st ? st.accusation.answers && Object.keys(st.accusation.answers).length : '');
    const ae = document.activeElement, keepQ = ae && ae.id === 'q', caret = keepQ ? ae.selectionStart : 0;
    const y = window.scrollY, changed = key !== lastKey; lastHtml = html; lastKey = key; app.innerHTML = html; document.body.classList.toggle('hasdock', !!app.querySelector('.res.dock'));
    app.querySelectorAll('.card,.q,.opt,.btn').forEach((el, i) => el.style.setProperty('--i', Math.min(i, 10)));
    if (changed) { window.scrollTo(0, ui.keepScroll ? y : 0); app.classList.remove('enter'); void app.offsetWidth; app.classList.add('enter'); clearTimeout(window.__t); window.__t = setTimeout(() => app.classList.remove('enter'), 900); } else window.scrollTo(0, y);
    if (keepQ) { const q = document.getElementById('q'); if (q) { q.focus(); try { q.setSelectionRange(caret, caret); } catch (e) {} } }
  }
  let lastKey = '';

  // ---------- eventos ----------
  document.addEventListener('click', async e => {
    const t = e.target.closest('[data-sel],[data-filter],[data-start],[data-exit],[data-act],[data-tab],[data-room],[data-examine],[data-piece],[data-suspect],[data-ask],[data-present],[data-file],[data-accuse],[data-ui],[data-pin],[data-unpin],[data-tagtext],[data-dismiss],[data-tl]');
    const g = e.target.closest('#planom g.room');
    if (g && !t) { const r = g.dataset.room; if (r) await goRoom(r); return; }
    if (!t) return;
    const d = t.dataset;
    if (d.tl) { ui.tl = d.tl === 'list' ? 'list' : d.tl; if (d.tl !== 'list') await run({ type: 'set_view', view: 'cronologia', id: d.tl }); else { await run({ type: 'set_view', view: 'cronologia' }); render(); } return; }
    if (d.sel) { const cur = (st.ui && st.ui.accSel) || [], nx = cur.includes(d.sel) ? cur.filter(x => x !== d.sel) : [...cur, d.sel]; const cs = caso.accusation.steps.find(x => x.kind === 'evidence' && st.accusation.answers[x.id] == null); if (cs && nx.length > cs.pick) { ui.result = null; return; } await run({ type: 'set_ui', accSel: nx }); return; }
    if (d.filter) { ui.filter = d.filter; render(); return; }
    if (d.start) { await API.post('/api/start', { id: d.start, reset: !!d.reset }); ui.tab = 'caso'; ui.room = ui.suspect = ui.file = null; ui.result = null; return; }
    if (d.exit) { await API.post('/api/exit'); return; }
    if (d.tab) { if (ui.tab === 'tablon' && d.tab !== 'tablon') ui.seenCount = st.cluesData.length; if (d.tab === 'tablon') { ui.filter = ui.filter; } if (ui.presentOpen) run({ type: 'set_ui', presenting: false }); ui.tab = d.tab; ui.help = false; ui.tl = null; ui.linkFrom = null; ui.tagging = false; ui.result = null; ui.suspect = null; ui.file = null; ui.presentOpen = false; ui.room = ui.tab === 'plano' ? ui.room : null; const v = { caso: 'expediente', plano: 'plano', tablon: 'tablon', gente: 'sospechosos', archivos: 'archivos', acusar: 'acusacion' }[d.tab]; if (!(d.tab === 'plano' && ui.room)) await run({ type: 'set_view', view: v }); render(); return; }
    if (d.ui) { Object.assign(ui, JSON.parse(d.ui)); ui.result = null; run({ type: 'set_ui', presenting: !!(ui.presentOpen && ui.suspect) }); const o = JSON.parse(d.ui);
      if (o.linkFrom) await run({ type: 'close_piece' });
      if (ui.room === null && ui.tab === 'plano') await run({ type: 'set_view', view: 'plano' });
      if (o.suspect === null && ui.tab === 'gente') await run({ type: 'set_view', view: 'sospechosos' });
      if (o.file === null && ui.tab === 'archivos') await run({ type: 'set_view', view: 'archivos' });
      render(); return; }
    if (d.act) { ui.result = null; await run(JSON.parse(d.act)); return; }
    if (d.room) return goRoom(d.room);
    if (d.pin) { await run({ type: 'pin', id: d.pin }); render(); return; }
    if (d.unpin) { await run({ type: 'unpin', id: d.unpin }); render(); return; }
    if (d.dismiss) { ui.result = null; if (st.last && st.last.clueId) st.last = Object.assign({}, st.last, { clueId: null }); render(); return; }
    if (d.examine) { const r = await run({ type: 'examine', object: d.examine }); ui.result = r.ok ? { title: 'EXAMINANDO', text: r.text, objectId: d.examine, clueId: r.clueId || null } : { error: r.error }; render(); return; }
    if (d.piece && ui.linkFrom) { if (d.piece !== ui.linkFrom) await run({ type: 'link', a: ui.linkFrom, b: d.piece }); await run({ type: 'close_piece' }); ui.linkFrom = null; render(); return; }
    if (d.tagtext) { const el = document.getElementById('tagtxt'); if (el && el.value.trim()) { await run({ type: 'tag', id: d.tagtext, kind: 'text', text: el.value }); } return; }
    if (d.piece) { ui.tagging = false; ui.result = null; await run({ type: 'open_piece', clue: d.piece }); return; }
    if (d.suspect) { ui.suspect = d.suspect; ui.result = null; await run({ type: 'set_view', view: 'sospechosos', id: d.suspect }); render(); return; }
    if (d.ask) { ui.result = null; await run({ type: 'ask', suspect: ui.suspect, question: d.ask }); return; }
    if (d.present) { ui.result = null; ui.presentOpen = false; await run({ type: 'present', suspect: ui.suspect, clue: d.present }); return; }
    if (d.file) { ui.file = d.file; ui.result = null; await run({ type: 'read_file', file: d.file }); render(); return; }
    if (d.accuse) { const a = JSON.parse(d.accuse); ui.result = null; await run({ type: 'accuse_answer', step: a.step, value: a.value }); return; }
  });

  document.addEventListener('input', e => { if (e.target.id === 'q') { ui.q = e.target.value; render(); } });

  async function goRoom(id) {
    ui.result = null; const r = await run({ type: 'enter_room', room: id });
    if (r.ok) ui.room = id; render();
  }

  // Las llamadas a /api/action ya provocan un SSE; tambien repintamos con cada estado
  live(async msg => {
    if (!msg.active) { caso = null; st = null; activeId = null; try { cases = await API.get('/api/cases'); } catch (e) {} render(); return; }
    if (msg.active !== activeId || !caso) { caso = await API.get('/api/case'); activeId = msg.active; ui.tab = 'caso'; ui.filter = 'all'; ui.q = ''; ui.seenCount = msg.state.cluesData.length; ui.room = ui.suspect = ui.file = null; }
    st = msg.state; render();
  });
})();

document.addEventListener('gesturestart', e => e.preventDefault());
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('/sw.js').catch(() => {});
