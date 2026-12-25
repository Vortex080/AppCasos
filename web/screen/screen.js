// Pantalla grande (proyector). Solo muestra: todo se controla desde el movil.
(function () {
  const { API, live, esc, icon, planoSvg, salaSvg, pieceHtml, pieceFull, KIND_LABEL } = UI;
  const app = document.getElementById('app'), stage = document.getElementById('stage');
  let lastHtml = '', lastKey = '', caso = null, activeId = null, last = null, cases = [];
  const seen = new Set();

  function fit() { const s = Math.min(innerWidth / 1920, innerHeight / 1080); stage.style.transform = `scale(${s})`; stage.style.left = (innerWidth - 1920 * s) / 2 + 'px'; stage.style.top = (innerHeight - 1080 * s) / 2 + 'px'; }
  addEventListener('resize', fit); fit();

  const TABS = [['expediente', 'Expediente'], ['historia', 'Historia'], ['cronologia', 'Cronología'], ['plano', 'Plano'], ['sala', 'Sala'], ['tablon', 'Tablón'], ['sospechosos', 'Sospechosos'], ['archivos', 'Archivos'], ['acusacion', 'Acusación']];
  const top = st => {
    const ph = (caso.phases.find(p => p.id === st.phase) || {}).name || '';
    return `<div class="top"><span>FASE ${st.phase} DE ${caso.phases.length} · ${esc(ph.toUpperCase())}</span><div class="tabs">${TABS.map(([k, n]) => `<span class="${st.view.name === k ? 'on' : ''}">${n.toUpperCase()}</span>`).join('')}</div><span class="cnt">${st.guided ? `PISTAS ${st.clues.length} / ${caso.clueCount}` : `TABLÓN ${st.cluesData.length}`}</span></div>`;
  };
  const suspect = id => caso.suspects.find(s => s.id === id);
  const portrait = (s, size) => `<div class="pt" style="color:${esc((s.portrait || {}).color || '#6b4e2e')}">${icon('person', size, '#2b2118', 1)}</div>`;

  function vExpediente(st) {
    const d = caso.dossier, i = caso.intro;
    return `<div class="view"><div class="exp paper" data-fit="p" data-max="26"><div class="exphead"><div class="mono">EXPEDIENTE ${esc(d.case_number)}</div><div class="stamp">${esc((d.status || 'ABIERTO').toUpperCase())}</div></div><hr>
      <h1>${esc(caso.meta.title)}</h1><div class="sub">${esc(caso.meta.setting)}</div>
      <div class="meta"><b>Víctima</b><span>${esc(typeof d.victim === 'object' && d.victim ? [d.victim.name, d.victim.age ? d.victim.age + ' años' : '', d.victim.profession].filter(Boolean).join(', ') + (d.victim.description ? '. ' + d.victim.description : '') : d.victim)}</span><b>Lugar</b><span>${esc(d.place)}</span><b>Investigan</b><span>${esc((caso.meta.players || []).join(' y '))}</span></div>
      ${(d.synopsis || []).map(p => `<p>${esc(p)}</p>`).join('')}</div></div>`;
  }

  function vHistoria(st) {
    const i = caso.intro;
    return `<div class="view"><div class="story paper"><div class="mono" style="text-align:center;font-size:22px;color:var(--red);letter-spacing:6px">LA HISTORIA</div><hr>
      <div class="storytext" data-fit="p" data-max="32">${(i.paragraphs || []).map(p => `<p>${esc(p)}</p>`).join('')}</div></div></div>`;
  }

  // Reduce la letra hasta que el texto cabe entero: nada se corta nunca
  function fitBoard() {
    const g = document.querySelector('.cork .grid'); if (!g) return;
    const W = g.clientWidth, H = g.clientHeight; g.style.bottom = 'auto'; g.style.right = 'auto'; g.style.height = 'auto'; g.style.transformOrigin = 'top left';
    let sc = 1; for (; sc >= 0.3; sc -= 0.03) { g.style.width = (W / sc) + 'px'; if (g.scrollHeight * sc <= H) break; }
    sc = Math.max(sc, 0.3); g.style.width = (W / sc) + 'px'; g.style.transform = `scale(${sc})`;
  }

  function fitText() {
    fitBoard();
    document.querySelectorAll('[data-fitbox]').forEach(box => { let size = parseFloat(box.dataset.max || 22), n = 0; box.style.fontSize = size + 'px'; while (box.scrollHeight > box.clientHeight + 1 && size > 11 && n++ < 40) { size -= 1; box.style.fontSize = size + 'px'; } });
    document.querySelectorAll('[data-fit]').forEach(box => {
      const sel = box.dataset.fit; let size = parseFloat(box.dataset.max || 28);
      const set = () => box.querySelectorAll(sel).forEach(p => { p.style.fontSize = size + 'px'; p.style.margin = Math.round(size * .5) + 'px 0'; });
      set(); let n = 0;
      while (box.scrollHeight > box.clientHeight + 1 && size > 12 && n++ < 40) { size -= 1; set(); }
    });
  }

  let seenTl = null, freshTl = [];
  function vCronologia(st) {
    const ev = st.timelineData || [];
    if (seenTl === null) { seenTl = new Set(ev.map(e => e.id)); }
    else { const nw = ev.filter(e => !seenTl.has(e.id)).map(e => e.id); if (nw.length) { freshTl = nw; nw.forEach(i => seenTl.add(i)); } }
    const head = `<div class="tlhead"><div class="mono">CRONOLOGÍA DE LA NOCHE</div><div class="tlsub">Se va escribiendo a medida que descubrís cosas</div></div>`;
    if (!ev.length) return `<div class="view">${head}<div class="tlempty">Todavía no hay momentos fechados.<br>Examinad, interrogad y leed: la cronología se irá escribiendo sola.</div></div>`;
    const N = ev.length, T = N <= 8 ? 2 : 4, AX = 560, h = T === 2 ? 210 : 170, slot = Math.min(250, 1700 / N), x0 = 110 + slot / 2;
    const xs = ev.map((_, i) => x0 + i * slot), last = xs[N - 1];
    const w = Math.min(400, T * slot - 20);
    const cards = ev.map((e, i) => {
      const tier = i % T, up = tier % 2 === 0, far = tier >= 2;
      const top = up ? AX - 60 - h - (far ? h + 14 : 0) : AX + 60 + (far ? h + 14 : 0);
      const fresh = freshTl.includes(e.id), sel = st.view.id === e.id;
      const y1 = up ? top + h : AX, y2 = up ? AX : top;
      return `<div class="tlline ${fresh ? 'fresh' : ''}" style="left:${xs[i] - 1.5}px;top:${Math.min(y1, y2)}px;height:${Math.abs(y2 - y1)}px"></div>
        <div class="tlcard ${fresh ? 'fresh' : ''}${sel ? ' sel' : ''}" style="left:${Math.max(24, Math.min(1896 - w, xs[i] - w / 2))}px;top:${top}px;width:${w}px;height:${h}px"><div class="tltime">${esc(e.time)}${fresh ? '<span class="tag">NUEVO</span>' : ''}</div>
        <div class="tltext" data-fit="p" data-max="${T === 2 ? 23 : 20}"><p>${esc(e.text)}</p></div><div class="tlsrc">${esc(e.source)}</div></div>
        <div class="tldot ${fresh ? 'fresh' : ''}" style="left:${xs[i] - 11}px;top:${AX - 11}px"></div>`;
    }).join('');
    return `<div class="view">${head}<div class="tlaxis" style="left:60px;width:${last + 70 - 60}px;top:${AX - 3}px"></div><div class="tlaxis dashed" style="left:${last + 70}px;width:${1860 - last - 70}px;top:${AX - 2}px"></div><div class="tlend" style="left:${last + 62}px;top:${AX - 9}px"></div>${cards}<div class="tlcount">${N} momento${N > 1 ? 's' : ''} descubierto${N > 1 ? 's' : ''}</div></div>`;
  }

  function vPlano(st) {
    const rooms = caso.map.rooms;
    return `<div class="view"><div class="planowrap">${planoSvg(caso, st)}</div>
      <div class="side paper"><h3>LEYENDA</h3><ul style="padding:0;margin:0"><li><i class="dot" style="background:#f1d98f;border:2px solid var(--gold)"></i>Aquí estáis</li><li><i class="dot" style="background:#dfe9c6;border:2px solid var(--green)"></i>Visitada</li><li><i class="dot" style="background:#fffaec;border:2px dashed var(--gold)"></i>Abierta, sin visitar</li><li><i class="dot" style="background:repeating-linear-gradient(45deg,#cfc2a0 0 4px,#b9aa84 4px 8px)"></i>Cerrada</li></ul>
      <h3 style="margin-top:30px">SALAS</h3><ul style="padding:0;margin:0">${rooms.map(r => { const rs = st.rooms.find(x => x.id === r.id); return `<li style="opacity:${rs.unlocked ? 1 : .45}">${icon(rs.unlocked ? 'door' : 'lock', 22, '#6b4e2e')}${esc(r.name)}</li>`; }).join('')}</ul></div></div>`;
  }

  function vSala(st) {
    const room = caso.map.rooms.find(r => r.id === (st.view.id || st.room)) || caso.map.rooms[0];
    const l = st.last && st.last.type === 'examine' ? st.last : null;
    return `<div class="view"><div class="salawrap"><div class="roomtitle">${esc(room.name.toUpperCase())}</div>${salaSvg(room, st, caso)}</div>
      <div class="panel paper ${l ? 'focusing' : ''}">${l ? `<div class="focus" data-k="${esc(l.object)}"><div class="fnum">${room.objects.findIndex(o => o.id === l.object) + 1}</div><div class="flabel">ESTÁIS EXAMINANDO</div><h2>${esc(l.name)}</h2><p class="ftext">${esc(l.text)}</p>${st.guided ? '' : `<div class="fpin ${st.pinned.includes(l.clueId || 'obj:' + l.object) ? 'yes' : ''}">${st.pinned.includes(l.clueId || 'obj:' + l.object) ? '✓ EN EL TABLÓN' : 'DECIDIENDO SI SE COGE COMO PISTA…'}</div>`}</div>` : `<h3>${esc(room.name.toUpperCase())}</h3><p>${esc(room.description)}</p>`}
      <h3 style="margin-top:${l ? 18 : 30}px">OBJETOS</h3><ul class="objlist ${room.objects.length > 7 || l ? 'many' : ''}" style="padding:0;margin:0">${room.objects.map((o, i) => `<li><span class="n ${st.examined.includes(o.id) ? 'done' : ''}">${i + 1}</span>${esc(o.name)}</li>`).join('')}</ul></div></div>`;
  }

  function vTablon(st) {
    if (st.view.id) { const c = st.cluesData.find(x => x.id === st.view.id); if (c) return `<div class="view" style="top:0">${pieceFull(c)}</div>`; }
    return `<div class="view"><div class="cork"><div class="grid">${st.cluesData.length ? st.cluesData.map((c, i) => `<div class="pw ${st.boardFilter && !st.boardFilter.ids.includes(c.id) ? 'gone' : ''}" data-id="${esc(c.id)}">${pieceHtml(c, i)}${((st.board && st.board.tags[c.id]) || []).length ? `<div class="tags">${st.board.tags[c.id].map(t => `<span class="tg ${t.k}">${esc(t.label)}</span>`).join('')}</div>` : ''}</div>`).join('') : '<div class="empty">Todavía no hay pistas en el tablón.</div>'}</div>${st.boardFilter ? `<div class="fbar">FILTRO: ${esc(st.boardFilter.label)} · ${st.boardFilter.ids.length} DE ${st.cluesData.length}</div>` : ''}<div class="hint">ELIGE UNA PIEZA EN EL MÓVIL</div></div></div>`;
  }

  function vSospechosos(st) {
    const id = st.view.id;
    if (!id) {
      return `<div class="view"><div class="sgrid${caso.suspects.length > 9 ? ' dense' : ''}">${caso.suspects.map(s => { const n = st.askedData.filter(a => a.suspect === s.id).length, t = s.questions.filter(q => (caso.interrogation_rounds.find(r => r.id === q.round) || {}).unlock_phase <= st.phase).length; return `<div class="scard paper">${portrait(s, 110)}<div><h4>${esc(s.name)}</h4><div class="role">${esc(s.role)}${s.age ? ' · ' + s.age + ' años' : ''}</div><div class="desc">${esc(s.description)}</div></div><div class="prog">Interrogatorio: ${n} / ${t}<div class="bar"><i style="width:${t ? 100 * n / t : 0}%"></i></div></div></div>`; }).join('')}</div></div>`;
    }
    const s = suspect(id), qa = st.askedData.filter(a => a.suspect === id);
    const lastPresent = st.last && st.last.type === 'present' && st.last.suspect === id ? st.last : null;
    const stmt = s.statement && qa.length === 0 && !lastPresent ? `<div class="bub them"><span class="who">DECLARACIÓN</span>${esc(s.statement.text)}</div>` : '';
    const open = new Set(caso.interrogation_rounds.filter(r => r.unlock_phase <= st.phase).map(r => r.id));
    const lastAsk = st.last && st.last.type === 'ask' && st.last.suspect === id ? st.last.question : null;
    const presenting = st.ui && st.ui.presenting;
    const qs = s.questions.filter(q => open.has(q.round));
    const lockedN = s.questions.length - qs.length;
    const panel = presenting
      ? `<h3>PRESENTAR UNA PRUEBA</h3><div class="qgrid clues" data-fitbox="1" data-max="21">${st.cluesData.length ? st.cluesData.map(c => `<div class="qi clue">${icon('pin', 20, '#d9a441')}${esc(c.title)}</div>`).join('') : '<div class="qi">Aún no tenéis pistas.</div>'}</div>`
      : `<h3>PREGUNTAS</h3><div class="qgrid">${qs.map(q => `<div class="qi ${st.asked.includes(q.id) ? 'done' : ''} ${q.id === lastAsk ? 'now' : ''}">${st.asked.includes(q.id) ? icon('check', 20, '#6e8b4e') : icon('search', 20, '#d9a441')}${esc(q.text)}</div>`).join('')}</div>`;
    const exch = lastPresent ? [] : qa.slice(-1);
    return `<div class="view"><div class="ficha paper">${portrait(s, 150)}<h2>${esc(s.name)}</h2><div class="role">${esc(s.role)}${s.age ? ' · ' + s.age + ' años' : ''}</div><p>${esc(s.description)}</p><p><b>Relación:</b> ${esc(s.relation_to_victim)}</p></div>
      <div class="room-int ${presenting ? 'presenting' : ''}"><div class="chat"><h3>SALA DE INTERROGATORIOS</h3>${stmt}${exch.map(a => `<div class="bub you"><span class="who">VOSOTROS</span>${esc(a.text)}</div><div class="bub them"><span class="who">${esc(s.name.toUpperCase())}</span>${esc(a.answer)}</div>`).join('')}
      ${lastPresent ? `<div class="bub you"><span class="who">VOSOTROS PRESENTÁIS UNA PRUEBA</span>${esc((st.cluesData.find(c => c.id === lastPresent.clue) || {}).title || '')}</div><div class="bub them"><span class="who">${esc(s.name.toUpperCase())}</span>${esc(lastPresent.text)}</div>` : ''}</div>
      <div class="qpanel">${panel}</div></div></div>`;
  }

  function vArchivos(st) {
    const f = st.view.id ? st.filesData.find(x => x.id === st.view.id) : null;
    return `<div class="view"><div class="flist">${caso.files.filter(x => st.phase >= x.unlock_phase).map(x => { const open = true; return `<div class="fitem paper ${f && f.id === x.id ? 'on' : ''}" style="opacity:${open ? 1 : .5}"><h4>${esc(x.title)}</h4><div class="st">${open ? (st.files.includes(x.id) ? 'LEÍDO' : 'DISPONIBLE') : 'BLOQUEADO · FASE ' + x.unlock_phase}</div></div>`; }).join('')}</div>
      <div class="fdoc paper">${f ? `<h2>${esc(f.title)}</h2><div class="st2">${esc(f.subtitle)}</div><hr>${f.sections.map(s => `<h4>${esc(s.heading.toUpperCase())}</h4><p>${esc(s.text)}</p>`).join('')}` : '<div class="center" style="font-style:italic;font-size:32px;color:var(--sepia)">Elige un archivo en el móvil.</div>'}</div></div>`;
  }

  function vAcusacion(st) {
    if (st.phase < 4) return `<div class="view"><div class="acc"><div class="mono" style="text-align:center;font-size:30px;letter-spacing:10px;color:var(--red)">ACUSACIÓN FORMAL</div><div class="accbox paper"><h2>Aún no es el momento</h2><p style="font-size:26px;font-style:italic;text-align:center">La acusación se abre en la última fase, cuando tengáis todo sobre la mesa.</p></div></div></div>`;
    const steps = caso.accusation.steps, a = st.accusation;
    const answered = steps.filter(x => a.answers[x.id] != null).length, allDone = answered === steps.length;
    const firstOpen = steps.findIndex(x => a.answers[x.id] == null), cs = steps[firstOpen < 0 ? steps.length - 1 : firstOpen];
    const optsOf = step => UI.accOptions(caso, step, st);
    const askS = step => { const k = UI.accAsk(caso, step, st); return `<div class="askS"><b>${esc(k.what)}</b>${k.claim ? `<div class="claim">Vuestra respuesta: <i>${esc(k.claim)}</i></div>` : ''}<p>${esc(k.how)}</p>${k.warn ? `<p class="warn">${esc(k.warn)}</p>` : ''}</div>`; };
    const label = (step, v) => step.kind === 'evidence' ? '' : (optsOf(step).find(o => o.v === v) || {}).t || v;
    return `<div class="view"><div class="acc"><div class="mono" style="text-align:center;font-size:30px;letter-spacing:10px;color:var(--red)">ACUSACIÓN FORMAL</div>
      <div class="steps">${steps.map((x, i) => `<div class="step ${a.answers[x.id] != null ? 'done' : (!allDone && x.id === cs.id) ? 'on' : ''}${(a.locked || []).includes(x.id) ? ' lockd' : ''}${(a.wrong || []).includes(x.id) && a.answers[x.id] == null ? ' bad' : ''}"><i>${(a.locked || []).includes(x.id) ? '&#10003;' : i + 1}</i>${esc(x.id.replace(/_/g, ' ').toUpperCase())}</div>`).join('')}</div>
      <div class="accbox paper${!allDone && cs.kind === 'options' && optsOf(cs).length > 5 ? ' many' : ''}">${allDone ? `<h2>Vuestra acusación</h2>${steps.map(x => `<div class="opt sel"><small>${esc(x.id.toUpperCase())}</small> ${esc(Array.isArray(a.answers[x.id]) ? a.answers[x.id].map(id => (st.cluesData.find(c => c.id === id) || {}).title || id).join(' · ') : label(x, a.answers[x.id]))}</div>`).join('')}<div class="note">Presentadla desde el móvil cuando estéis de acuerdo.</div>`
        : cs.kind === 'evidence' ? (() => { const sel = (st.ui && st.ui.accSel) || []; return `<h2>${esc(cs.prompt)}</h2>${askS(cs)}<div class="selcount">${sel.length} de ${cs.pick} elegidas${st.boardFilter ? ` · FILTRO: ${esc(st.boardFilter.label)} (${st.boardFilter.ids.length} DE ${st.cluesData.length})` : ''}</div><div class="qgrid evid" data-fitbox="1" data-max="21">${(st.boardFilter ? st.cluesData.filter(c => st.boardFilter.ids.includes(c.id) || sel.includes(c.id)) : st.cluesData).map(c => `<div class="qi ${sel.includes(c.id) ? 'now picked' : ''}">${icon(sel.includes(c.id) ? 'check' : 'pin', 20, sel.includes(c.id) ? '#fff' : '#d9a441')}${esc(c.title)}${sel.includes(c.id) ? `<b class="pn">${sel.indexOf(c.id) + 1}</b>` : ''}</div>`).join('')}</div>${answered ? `<div class="given">${steps.filter(x => a.answers[x.id] != null).map(x => `<span><small>${esc(x.id.toUpperCase())}</small> ${esc(Array.isArray(a.answers[x.id]) ? a.answers[x.id].length + ' pruebas' : label(x, a.answers[x.id]))}</span>`).join('')}</div>` : ''}`; })()
        : `<h2>${esc(cs.prompt)}</h2>${askS(cs)}${optsOf(cs).map(o => `<div class="opt">${esc(o.t)}</div>`).join('')}${answered ? `<div class="given">${steps.filter(x => a.answers[x.id] != null).map(x => `<span><small>${esc(x.id.toUpperCase())}</small> ${esc(label(x, a.answers[x.id]))}</span>`).join('')}</div>` : ''}`}
      ${a.result && !a.result.all ? `<div class="note">Intento ${a.attempts}: ${a.result.correct} de ${a.result.total} correctas. Las acertadas quedan bloqueadas; corregid solo las ${(a.wrong || []).length} marcadas en rojo.</div>` : ''}</div></div></div>`;
  }

  function vFinal(st) {
    const e = st.ending || {};
    return `<div class="view"><div class="final paper"><div class="stamp2">CASO CERRADO</div><p>${esc(e.text)}</p><hr><p>${esc(e.explanation)}</p><p class="mono">${esc(e.prize)}</p></div></div>`;
  }

  function vSelector() {
    return `<div class="center"><div class="sel${cases.length > 10 ? ' many' : ''}"><div class="mono" style="font-size:26px;letter-spacing:14px">MISTERIO</div><h1 class="big">en casa</h1>
      <p style="font-size:28px;font-style:italic;color:var(--sepia);margin:18px 0 34px">Elige un caso en el móvil para empezar.</p>
      ${(() => { const n = cases.length, cols = n <= 4 ? Math.max(n, 1) : n <= 6 ? 3 : n <= 8 ? 4 : n <= 15 ? 5 : 6; return `<div class="cases" style="--cols:${cols};--rows:${Math.ceil(n / cols)}">`; })()}${cases.map(c => `<div class="ccard paper">${c.difficulty ? `<i class="ribbon ${c.difficulty}">${{facil:'FÁCIL',medio:'MEDIO',dificil:'DIFÍCIL'}[c.difficulty] || ''}</i>` : ''}<div class="cthumb">${UI.thumbSvg(c.thumb)}</div><h4>${esc(c.title)}</h4><div class="mono">${c.duration_min || '?'} MIN${c.progress ? ' · EN CURSO' : ''}</div></div>`).join('')}</div></div></div>`;
  }

  const VIEWS = { expediente: vExpediente, plano: vPlano, historia: vHistoria, cronologia: vCronologia, sala: vSala, tablon: vTablon, sospechosos: vSospechosos, archivos: vArchivos, acusacion: vAcusacion, final: vFinal };

  const knownTl = new Set(); let tlPrimed = false;
  function toasts(st) {
    const box = document.getElementById('toasts');
    for (const e of st.timelineData || []) {
      if (knownTl.has(e.id)) continue; knownTl.add(e.id);
      if (true) continue; // sin avisos: los jugadores deciden que es pista
      const el = document.createElement('div'); el.className = 'toast';
      el.innerHTML = `<small>NUEVO EN LA CRONOLOGÍA</small>${esc(e.time)} · ${esc(e.text.length > 90 ? e.text.slice(0, 87) + '…' : e.text)}`;
      box.appendChild(el); setTimeout(() => el.remove(), 5000);
    }
    tlPrimed = true;
    for (const n of st.notifications || []) {
      const key = n.at + n.text; if (seen.has(key)) continue; seen.add(key);
      if (!window.__primed || n.kind === 'clue') continue;
      const el = document.createElement('div'); el.className = 'toast';
      el.innerHTML = `<small>${n.kind === 'phase' ? 'NUEVA FASE' : n.kind === 'file' ? 'NUEVO ARCHIVO' : 'NUEVA PISTA'}</small>${esc(n.text)}`;
      box.appendChild(el); setTimeout(() => el.remove(), 5000);
    }
    window.__primed = true;
  }

  function narration(st) {
    const n = document.getElementById('narration'), p = st.pendingNarration;
    if (p) { n.className = 'on'; n.innerHTML = `<div><h2>FASE ${p.phase} · ${esc((p.name || '').toUpperCase())}</h2><p>${esc(p.text)}</p><small>PULSA CONTINUAR EN EL MÓVIL</small></div>`; } else n.className = '';
  }

  async function render(msg) {
    if (!msg.active) { caso = null; activeId = null; try { cases = await API.get('/api/cases'); } catch (e) {} { const h = vSelector(); if (h !== lastHtml) { lastHtml = h; lastKey = 'sel'; app.innerHTML = h; app.classList.remove('enter'); void app.offsetWidth; app.classList.add('enter'); clearTimeout(window.__t); window.__t = setTimeout(() => app.classList.remove('enter'), 1200); } } document.getElementById('narration').className = ''; return; }
    if (msg.active !== activeId || !caso) { caso = await API.get('/api/case'); activeId = msg.active; }
    const st = msg.state; window.__st = st;
    document.body.dataset.view = st.view.name;
    const html = (st.view.name === 'tablon' && st.view.id ? '' : top(st)) + (VIEWS[st.view.name] || vExpediente)(st);
    const key = st.view.name + '|' + (st.view.id || '') + '|' + (st.phase >= 0 ? activeId : '');
    if (html !== lastHtml) { lastHtml = html; app.innerHTML = html; if (key !== lastKey) { lastKey = key; app.classList.remove('enter'); void app.offsetWidth; app.classList.add('enter'); clearTimeout(window.__t); window.__t = setTimeout(() => app.classList.remove('enter'), 1200); } }
    app.querySelectorAll('.piece,.scard,.fitem,.ccard,.qi,.objlist li,.opt,.tlcard').forEach((el, i) => el.style.setProperty('--i', Math.min(i, 14)));
    fitText(); drawThreads(st);
    toasts(st); narration(st); pinFx(st);
  }
  // Hilos rojos entre piezas del tablon (los une el movil)
  function drawThreads(st) {
    const cork = document.querySelector('.cork'); if (!cork) return;
    const old = cork.querySelector('.threads'), links = (st.board && st.board.links) || [], cr = cork.getBoundingClientRect(), sig = JSON.stringify(links) + cr.width + st.cluesData.length + JSON.stringify(st.boardFilter);
    if (old && old.dataset.sig === sig) return; if (old) old.remove(); if (!links.length) return; let d = '', dots = '';
    const pos = id => { const el = cork.querySelector(`.pw[data-id="${id}"]`); if (!el) return null; const r = el.getBoundingClientRect(); return [r.left - cr.left + r.width / 2, r.top - cr.top + 22]; };
    for (const [a, b] of links) { if (st.boardFilter && !(st.boardFilter.ids.includes(a) && st.boardFilter.ids.includes(b))) continue; const p = pos(a), q = pos(b); if (!p || !q) continue; const mx = (p[0] + q[0]) / 2, my = Math.max(p[1], q[1]) + 40 + Math.abs(p[0] - q[0]) * .08; d += `<path d="M${p[0]} ${p[1]} Q${mx} ${my} ${q[0]} ${q[1]}" />`; dots += `<circle cx="${p[0]}" cy="${p[1]}" r="7"/><circle cx="${q[0]}" cy="${q[1]}" r="7"/>`; }
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('class', 'threads'); svg.dataset.sig = sig; svg.setAttribute('width', cr.width); svg.setAttribute('height', cr.height);
    svg.innerHTML = `<g class="th">${d}</g><g class="dt">${dots}</g>`; cork.appendChild(svg);
  }
  window.addEventListener('resize', () => { if (window.__st) drawThreads(window.__st); });
  // Animacion: lo que se coge en el movil aparece aqui y vuela al tablon
  let pinSeq = null;
  function pinFx(st) {
    const pe = st.pinEvent;
    if (pinSeq === null) { pinSeq = pe ? pe.seq : 0; return; }
    if (!pe || pe.seq === pinSeq) return; pinSeq = pe.seq;
    if (Date.now() - pe.ts > 8000) return;
    const add = pe.kind === 'add', cnt = document.querySelector('.top .cnt') || document.querySelector('.top > span:last-child');
    const el = document.createElement('div'); el.className = 'pinfx ' + (add ? 'add' : 'rem');
    el.innerHTML = `<div class="pinfx-card"><span class="pinfx-pin">${icon('pin', 44, '#8b2e2a')}</span><small>${add ? 'AÑADIDO AL TABLÓN' : 'RETIRADO DEL TABLÓN'}</small><b>${esc(pe.title)}</b></div>`;
    document.body.appendChild(el);
    const card = el.firstChild;
    requestAnimationFrame(() => { card.classList.add('in'); });
    setTimeout(() => {
      const r = cnt ? cnt.getBoundingClientRect() : { left: window.innerWidth - 120, top: 20, width: 80, height: 30 }, c = card.getBoundingClientRect();
      const dx = r.left + r.width / 2 - (c.left + c.width / 2), dy = r.top + r.height / 2 - (c.top + c.height / 2);
      card.style.transition = 'transform .8s cubic-bezier(.6,0,.4,1), opacity .8s ease-in';
      card.style.transform = add ? `translate(${dx}px, ${dy}px) scale(.05)` : `translate(0, 60px) scale(.6)`; card.style.opacity = '0';
      if (add && cnt) setTimeout(() => { cnt.classList.add('bump'); setTimeout(() => cnt.classList.remove('bump'), 700); }, 700);
      setTimeout(() => el.remove(), 900);
    }, 1900);
    // en el tablon, la pieza nueva destaca
    if (add) setTimeout(() => { const ps = document.querySelectorAll('.cork .piece'); const last = ps[ps.length - 1]; if (last) { last.classList.add('justadded'); setTimeout(() => last.classList.remove('justadded'), 2500); } }, 2300);
  }

  live(m => render(m).catch(e => { console.error(e); }));
})();
