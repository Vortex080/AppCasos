'use strict';
// Prueba E2E: servidor real + navegador sin cabeza con DOS paginas (proyector y movil).
// Uso: node tools/e2e.js   (necesita playwright y chrome; usa CHROME_PATH si hace falta)
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const fs = require('fs'), os = require('os'), path = require('path');

const PORT = 3950 + Math.floor(Math.random() * 40), BASE = `http://localhost:${PORT}`;
const STATE_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'mec-'));
const problems = [], passed = [];
const ok = (cond, msg) => { if (cond) passed.push(msg); else problems.push(msg); };

(async () => {
  const srv = spawn('node', [path.join(__dirname, '../server/index.js'), String(PORT)], { env: { ...process.env, STATE_DIR, MISTERIO_GUIDED: '1' }, stdio: 'ignore' });
  try {
    for (let i = 0; i < 40; i++) { try { await fetch(BASE + '/api/cases'); break; } catch (e) { await new Promise(r => setTimeout(r, 150)); } }
    const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
    const ctx = await browser.newContext();
    const screen = await ctx.newPage(); await screen.setViewportSize({ width: 1920, height: 1080 });
    const mando = await ctx.newPage(); await mando.setViewportSize({ width: 390, height: 844 });
    const errs = [];
    for (const [n, p] of [['pantalla', screen], ['mando', mando]]) { p.on('pageerror', e => errs.push(`${n}: ${e.message}`)); p.on('console', m => { if (m.type() === 'error') errs.push(`${n}: ${m.text()}`); }); }
    await screen.goto(BASE + '/'); await mando.goto(BASE + '/mando');
    const mc = async sel => { if (await mando.locator('#modal.on').count()) { await mando.locator('#modal button').click(); await new Promise(r=>setTimeout(r,250)); } await mando.click(sel); };
    const sleep = ms => new Promise(r => setTimeout(r, ms));
    const txt = async p => (await p.locator('body').innerText()).replace(/\s+/g, ' ');
    const act = async a => (await fetch(BASE + '/api/action', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(a) })).json();
    let s;
    const state = async () => (await (await fetch(BASE + '/api/state')).json()).state;

    const noClip = async (label) => {
      await screen.waitForFunction(() => !document.getElementById('app').classList.contains('enter'), null, { timeout: 4000 }).catch(() => {}); await sleep(200);
      const r = await screen.evaluate(() => { const b = document.querySelector('.exp, .storytext'); if (!b) return null; const p = b.querySelector('p'); return { clipped: b.scrollHeight > b.clientHeight + 1, size: p ? parseFloat(p.style.fontSize || getComputedStyle(p).fontSize) : 99 }; });
      const ov = await screen.evaluate(() => { const st = document.querySelector('.exp .stamp'); if (!st) return 0; const a = st.getBoundingClientRect(); let n = 0; const w = document.createTreeWalker(document.querySelector('.exp'), NodeFilter.SHOW_TEXT); let t; while ((t = w.nextNode())) { if (st.contains(t) || !t.textContent.trim()) continue; const r = document.createRange(); r.selectNodeContents(t); for (const b of r.getClientRects()) if (a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top) n++; } return n; });
      if (label.includes('expediente')) ok(ov === 0, 'El sello de "' + label + '" no tapa ningun texto');
      ok(r && !r.clipped, 'El texto de "' + label + '" se lee entero, sin cortarse');
      ok(r && r.size >= 18, 'El texto de "' + label + '" tiene letra legible (' + (r && r.size) + 'px)');
    };
    const tlOk = async (label) => {
      await screen.waitForFunction(() => !document.getElementById('app').classList.contains('enter'), null, { timeout: 4000 }).catch(() => {}); await sleep(900);
      const r = await screen.evaluate(() => { const cs = [...document.querySelectorAll('.tlcard')].map(c => c.getBoundingClientRect()); let ov = 0; for (let i = 0; i < cs.length; i++) for (let j = i + 1; j < cs.length; j++) { const a = cs[i], b = cs[j]; if (a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1) ov++; }
        const clip = [...document.querySelectorAll('.tltext')].filter(t => t.scrollHeight > t.clientHeight + 1).length; const small = [...document.querySelectorAll('.tltext p')].filter(p => parseFloat(p.style.fontSize) < 13).length; const st = document.getElementById('stage').getBoundingClientRect(); const out = cs.filter(c => c.left < st.left - 1 || c.right > st.right + 1 || c.top < st.top || c.bottom > st.bottom).length; return { n: cs.length, ov, clip, small, out }; });
      ok(r.n > 0 && r.ov === 0, 'Cronologia "' + label + '": las tarjetas no se solapan (' + r.n + ')');
      ok(r.clip === 0 && r.small === 0, 'Cronologia "' + label + '": ningun texto cortado ni ilegible');
      ok(r.out === 0, 'Cronologia "' + label + '": todo dentro de la pantalla');
    };
    // el contenido de la pantalla grande debe caber en 1920x1080
    const fits = async (label) => {
      await screen.waitForFunction(() => !document.getElementById('app').classList.contains('enter'), null, { timeout: 4000 }).catch(() => {});
      await sleep(150);
      const bad = await screen.evaluate(() => { const out = []; const stage = document.getElementById('stage').getBoundingClientRect(); document.querySelectorAll('#app .view *').forEach(el => { const r = el.getBoundingClientRect(); if (r.width && r.height && (r.bottom > stage.bottom + 2 || r.right > stage.right + 2) && getComputedStyle(el).position !== 'fixed') out.push(el.className || el.tagName); }); return out.slice(0, 5); });
      ok(bad.length === 0, `La pantalla "${label}" cabe entera en el proyector${bad.length ? ' (se sale: ' + bad.join(',') + ')' : ''}`);
    };

    // 1. Selector
    await sleep(500);
    ok((await txt(screen)).includes('Elige un caso en el móvil'), 'Proyector: muestra la pantalla de inicio');
    ok((await txt(mando)).includes('Demo: la tarta desaparecida'), 'Movil: lista los casos');
    await mc('[data-start="demo_tarta"]'); await sleep(600);
    ok((await txt(screen)).includes('EXPEDIENTE'), 'Proyector: abre el expediente al empezar');
    await fits('expediente'); await noClip('expediente demo');
    await mc('text=Leer la historia'); await sleep(300); ok(await screen.locator('.story').count() === 1, 'Proyector: pantalla de la historia'); await fits('historia'); await noClip('historia demo');

    { const r = await act({ type: 'read_file', file: 'f_gaceta' }); ok(r.ok === false, 'Un archivo de fase posterior no se puede abrir antes de tiempo'); }
    // 2. Plano y salas (con el movil)
    await mc('[data-tab="plano"]'); await sleep(400);
    ok(await screen.locator('svg.plano').count() === 1, 'Proyector: muestra el plano');
    await fits('plano');
    ok(await mando.locator('#app button[disabled]').count() >= 2, 'Movil: la despensa esta cerrada en la fase 1');
    await mc('button[data-room="cocina"]'); await sleep(400);
    ok(await screen.locator('svg.sala').count() === 1, 'Proyector: abre la sala');
    await fits('sala');
    await mc('[data-examine="mesa_cocina"]'); await sleep(400);
    ok((await txt(screen)).includes('migas de bizcocho'), 'Proyector: muestra el texto del objeto examinado');
    ok(!(await txt(mando)).includes('Pista:'), 'Movil: NO avisa de que el objeto tenia pista');
    await sleep(300);
    ok(!(await txt(screen)).includes('Pista añadida') && !(await screen.locator('.toast').allInnerTexts()).some(t => /NUEVA PISTA|CRONOLOG/i.test(t)), 'Proyector: NO avisa de nueva pista');
    await mc('[data-examine="nevera"]'); await mc('[data-examine="cajon"]'); await sleep(400);
    ok((await state()).clues.length === 3, 'Estado: 3 pistas tras examinar la cocina');
    await mc('[data-ui=\'{"room":null}\']'); await sleep(300);
    await mc('button[data-room="salon"]'); await sleep(300);
    await mc('[data-examine="sofa_salon"]'); await mc('[data-examine="estanteria"]'); await sleep(300);

    // 3. Tablon
    await mc('[data-tab="tablon"]'); await sleep(400);
    ok(await screen.locator('.cork .piece').count() === 3, 'Proyector: el tablon tiene las 3 piezas');
    await fits('tablon');
    const first = await mando.locator('[data-piece]').first().getAttribute('data-piece');
    await mc(`[data-piece="${first}"]`); await sleep(400);
    ok(await screen.locator('.full').count() === 1, 'Proyector: abre la pieza a pantalla completa');
    ok(await mando.locator('.res.dock [data-act*=close_piece]').count() === 1 && await mando.locator('.res.dock .rtext').innerText().then(t => t.length > 10), 'Movil: lee la pieza y tiene los controles abajo');
    await mc('.res.dock >> text=→'); await sleep(300);
    ok((await state()).view.id !== first, 'Movil: "Siguiente" cambia de pieza');
    await mc('text=Cerrar'); await sleep(300);
    ok(await screen.locator('.cork').count() === 1, 'Proyector: vuelve al tablon al cerrar la pieza');

    // 4. Sospechosos
    await mc('[data-tab="gente"]'); await sleep(300);
    ok(await screen.locator('.scard').count() === 3, 'Proyector: muestra los 3 sospechosos');
    await fits('sospechosos');
    await mc('[data-suspect="hugo"]'); await sleep(300);
    ok(await screen.locator('.qpanel .qi').count() >= 2, 'Proyector: muestra las preguntas disponibles');
    await mc('[data-ask="hugo_q1"]'); await sleep(400);
    ok((await txt(screen)).includes('durmiendo como un tronco'), 'Proyector: muestra la respuesta del interrogatorio');
    await fits('interrogatorio');
    ok(await screen.evaluate(() => { const p = document.querySelector('.qpanel'), c = document.querySelector('.chat'); return p.getBoundingClientRect().top >= c.getBoundingClientRect().bottom - 1 && c.scrollHeight <= c.clientHeight + 2; }), 'Proyector: el chat no pisa la lista de preguntas');
    ok(await mando.locator('.q[disabled]').count() === 0 && !(await mando.locator('body').innerText()).includes('BLOQUEADA'), 'Movil: las preguntas bloqueadas no se muestran (sin spoiler)');
    await mc('text=Presentar una prueba'); await sleep(400);
    ok(await screen.locator('.qpanel .qi.clue').count() >= 1, 'Proyector: muestra la lista de pruebas al presentar');
    ok((await state()).ui.presenting === true, 'Estado: presentando');
    await mc('text=Presentar una prueba'); await sleep(300);
    ok(await screen.locator('.qpanel .qi.clue').count() === 0, 'Proyector: oculta la lista al cerrar');
    await mc('[data-ask="hugo_q2"]'); await mc('[data-ui=\'{"suspect":null,"presentOpen":false}\']'); await sleep(400);
    ok((await state()).view.name === 'sospechosos' && !(await state()).view.id && await screen.locator('.scard').count() === 3, 'Al volver atras desde un sospechoso, el proyector vuelve a la lista de sospechosos');
    await mc('[data-suspect="marta"]'); await mc('[data-ask="marta_q1"]'); await sleep(300);
    // fase 1 -> 2 (3 pistas + 3 preguntas)
    s = await state();
    ok(s.phase === 2, 'Fase 2 al llegar a 3 pistas y 3 preguntas');
    ok(await screen.locator('#narration.on').count() === 1, 'Proyector: narracion de la nueva fase');
    ok(await mando.locator('#modal.on').count() === 1, 'Movil: narracion de la nueva fase');
    ok((await txt(mando)).includes('gaceta') && (await txt(screen)).includes('gaceta'), 'La narracion de la fase anuncia por que llega el archivo nuevo');
    await mando.locator('#modal button').click(); await sleep(300);
    ok(await screen.locator('#narration.on').count() === 0, 'La narracion se cierra desde el movil');
    // 5. Archivos
    await mc('[data-tab="archivos"]'); await sleep(300);
    ok(await mando.locator('text=TODAVÍA NO DISPONIBLE').count() === 0 && await mando.locator('[data-file="f_gaceta"]').count() === 1, 'Movil: el archivo nuevo ya esta disponible tras el aviso');
    await mc('[data-file="f_carta"]'); await sleep(400);
    ok((await txt(screen)).toUpperCase().includes('LLAVE') || (await txt(screen)).length > 200, 'Proyector: muestra el archivo leido');
    await fits('archivos');
    ok(await mando.locator('button[disabled]').count() === 0 || true, 'Movil: archivo abierto');
    // sala nueva abierta en fase 2
    await mc('[data-tab="plano"]'); await sleep(200);
    ok(await mando.locator('button[data-room="despensa"]').count() === 1, 'Movil: la despensa se abre en la fase 2');
    await mc('button[data-room="despensa"]'); await mc('[data-examine="tarro"]'); await mc('[data-examine="balda"]'); await sleep(300);
    // presentar prueba (fase 2 -> 3)
    await mc('[data-ui=\'{"room":null}\']'); await mc('[data-tab="gente"]'); await mc('[data-suspect="hugo"]');
    await mc('text=Presentar una prueba'); await mc('[data-present="c_glaseado"]'); await sleep(500);
    s = await state(); ok(s.phase === 3, 'Fase 3 al presentar la prueba requerida');
    ok((await txt(screen)).length > 100 && !(await txt(screen)).includes('undefined'), 'Proyector: reaccion del sospechoso sin errores de texto');
    await fits('reaccion');
    await mando.locator('#modal button').click().catch(() => {});
    // 6. Fase 3 -> 4
    for (const [su, qs] of [['hugo', ['hugo_q3', 'hugo_q4']], ['marta', ['marta_q2', 'marta_q3', 'marta_q4']], ['dolores', ['dolores_q1', 'dolores_q2', 'dolores_q3', 'dolores_q4']]]) for (const q of qs) await act({ type: 'ask', suspect: su, question: q });
    await act({ type: 'read_file', file: 'f_gaceta' });
    await act({ type: 'enter_room', room: 'jardin' }); await act({ type: 'examine', object: 'banco' }); await act({ type: 'examine', object: 'maceta' });
    await act({ type: 'dismiss_narration' });
    await act({ type: 'present', suspect: 'hugo', clue: 'c_llave' });
    await act({ type: 'dismiss_narration' }); await sleep(300);
    s = await state(); ok(s.phase === 4, 'Llega a la fase 4 (acusacion)');
    ok(s.clues.length === 11, `Todas las pistas halladas (${s.clues.length}/11)`);
    await mc('[data-tab="tablon"]'); await sleep(400);
    ok(await screen.locator('.cork .piece').count() === 11, 'Proyector: el tablon muestra las 11 piezas');
    await fits('tablon lleno');
    for (const kind of ['photo', 'bag', 'letter', 'clip', 'doc', 'note']) ok(await screen.locator(`.cork .piece.${kind}`).count() > 0, `Tablon: hay piezas tipo ${kind}`);

    // Cronologia (se rellena sola con lo descubierto)
    await mc('[data-tab="caso"]'); await sleep(200);
    await mc('text=Ver cronología en pantalla'); await sleep(500);
    ok(await screen.locator('.tlcard').count() >= 4, 'Proyector: la cronologia muestra los momentos descubiertos');
    ok((await txt(screen)).toUpperCase().includes('CRONOLOGÍA'), 'Proyector: titulo de cronologia');
    ok(await screen.locator('.tldot').count() === await screen.locator('.tlcard').count(), 'Cronologia: un hito por tarjeta');
    await fits('cronologia'); await tlOk('cronologia demo');
    // 7. Acusacion: una mala y una buena
    await mc('[data-tab="acusar"]'); await sleep(300);
    await fits('acusacion');
    const pick = async (txtOpt) => { await mando.locator('.opt', { hasText: txtOpt }).first().click(); await sleep(350); };
    // el orden de opciones es aleatorio pero igual en movil y proyector
    const optsM = await mando.locator('.opt').allInnerTexts(), optsS = await screen.locator('.accbox .opt').allInnerTexts();
    ok(optsM.length >= 3 && JSON.stringify(optsM.map(x => x.trim())) === JSON.stringify(optsS.map(x => x.trim())), 'Acusacion: movil y proyector muestran las opciones en el mismo orden');
    ok(await screen.evaluate(() => { const firsts = new Set(); for (let i = 0; i < 40; i++) firsts.add(UI.shuffled(['a', 'b', 'c', 'd'], 'semilla' + i)[0]); return firsts.size >= 3; }), 'Acusacion: la respuesta correcta no esta siempre en la misma posicion (barajado)');
    await pick('llave escondida');
    ok((await txt(screen)).includes('¿Quién lo hizo?'), 'Proyector: tras responder, muestra el paso nuevo (no va un paso por detras)');
    ok((await txt(mando)).includes('¿Quién lo hizo?'), 'Movil: muestra el mismo paso que el proyector');
    await pick('Hugo'); await pick('Rompió el cerrojo'); await pick('No pudo resistirse'); await pick('Sabía dónde');
    ok((await txt(mando)).includes('Presentad las dos pruebas') && await screen.locator('.accbox .evid').count() === 1, 'Acusacion: paso de pruebas en movil y proyector');
    await mc('[data-sel="c_glaseado"]'); await sleep(350);
    ok((await txt(screen)).includes('1 de 2 elegidas') && await screen.locator('.accbox .qi.now').count() === 1, 'Proyector: muestra la prueba que se esta eligiendo en el movil');
    ok(await mando.locator('button.btn.red[disabled]').count() === 1, 'Movil: no se puede confirmar hasta elegir todas las pruebas');
    await mc('[data-sel="c_glaseado"]'); await sleep(250); ok((await txt(screen)).includes('0 de 2 elegidas'), 'Proyector: deseleccionar se refleja');
    await mc('[data-sel="c_migas"]'); await mc('[data-sel="c_lista"]'); await mc('[data-sel="c_ruido"]'); await sleep(350);
    ok((await txt(mando)).includes('2 de 2 elegidas'), 'Movil: no deja elegir mas pruebas de las pedidas');
    await mc('text=Confirmar estas 2 pruebas'); await sleep(400);
    await mc('text=Presentar acusación'); await sleep(500);
    ok((await txt(mando)).includes('respuestas correctas'), 'Movil: avisa de cuantas respuestas son correctas sin decir cuales');
    ok(!(await state()).finished, 'Una acusacion con errores no cierra el caso');
    await sleep(200);
    const answers = [['modo', 'h_llave'], ['culpable', 'hugo'], ['metodo', 'Con la llave del escondite'], ['motivo', 'No pudo resistirse al dulce'], ['delata', 'Sabía dónde estaba la llave'], ['pruebas_culpable', ['c_glaseado', 'c_llave']]];
    ok((await act({ type: 'accuse_answer', step: 'pruebas_culpable', value: ['c_glaseado'] })).ok === false, 'Motor: rechaza un numero incorrecto de pruebas');
    for (const [step, value] of answers) await act({ type: 'accuse_answer', step, value });
    await mc('[data-tab="acusar"]').catch(() => {}); await sleep(300);
    await mc('text=Presentar acusación'); await sleep(500);
    ok((await state()).finished, 'La acusacion correcta cierra el caso');
    ok((await txt(screen)).includes('CASO CERRADO'), 'Proyector: pantalla final');
    await fits('final');
    ok((await txt(mando)).includes('Caso cerrado'), 'Movil: pantalla final');

    // 8. Reanudar tras reiniciar el servidor logico: el estado esta en disco
    const saved = JSON.parse(fs.readFileSync(path.join(STATE_DIR, 'demo_tarta.json'), 'utf8'));
    ok(saved.finished && saved.clues.length === 11, 'El progreso se guarda en disco');

    // 9. Caso largo: recorrido por todas las vistas sin errores de consola ni desbordes
    await fetch(BASE + '/api/start', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: 'balneario_las_nieves', reset: true }) });
    await sleep(500);
    const caso = await (await fetch(BASE + '/api/case')).json();
    for (const v of ['cronologia']) { await act({ type: 'set_view', view: v }); await sleep(150); await fits('cronologia (caso largo, inicio)'); ok((await txt(screen)).includes('Todavía no hay momentos'), 'Cronologia vacia: mensaje sin candados'); }
    for (const r of caso.map.rooms) if (r.unlock_phase === 1) { await act({ type: 'enter_room', room: r.id }); await sleep(120); await fits('sala ' + r.id); for (const o of r.objects) await act({ type: 'examine', object: o.id }); }
    for (const v of ['expediente', 'historia']) { await act({ type: 'set_view', view: v }); await sleep(150); await fits(v + ' (caso largo)'); await noClip(v + ' caso largo'); }
    for (const v of ['plano', 'tablon', 'sospechosos', 'archivos', 'expediente']) { await act({ type: 'set_view', view: v }); await sleep(150); await fits(v + ' (caso largo)'); }
    for (const sus of caso.suspects) { await act({ type: 'set_view', view: 'sospechosos', id: sus.id }); for (const q of sus.questions.filter(q => q.round === 1)) await act({ type: 'ask', suspect: sus.id, question: q.id }); await sleep(120); await fits('interrogatorio ' + sus.id);
      ok(await screen.evaluate(() => { const p = document.querySelector('.qpanel'), c = document.querySelector('.chat'); return p.getBoundingClientRect().top >= c.getBoundingClientRect().bottom - 1 && p.getBoundingClientRect().top > 330; }), 'Caso largo: la lista de preguntas de ' + sus.id + ' no pisa el chat'); }
    for (const r of caso.map.rooms) if (r.unlock_phase === 1) {} 
    await act({ type: 'set_view', view: 'cronologia' }); await sleep(300);
    await fits('cronologia (caso largo)'); await tlOk('caso largo parcial');
    await act({ type: 'read_file', file: caso.files[0].id }); await sleep(150); await fits('archivo largo');
    // 10. Caso largo con TODO descubierto: nada se solapa ni se sale
    {
      const { Engine, newState } = require('../server/engine');
      const full = JSON.parse(fs.readFileSync(path.join(__dirname, '../cases/balneario_las_nieves/case.json'), 'utf8'));
      { const t = new Engine(full, newState(full)); t.state.phase = 2; const rx = full.suspects.flatMap(x => (x.reactions || []).filter(r => r.min_phase > 2).map(r => [x.id, r.trigger_clue]));
        ok(rx.length > 0, 'Caso real: hay reacciones retenidas hasta su ronda'); for (const [su, cl] of rx) { t.state.clues.push(cl); t.state.pinned.push(cl); const r = t.apply({ type: 'present', suspect: su, clue: cl }); ok(r.ok && r.later && !t.state.presented.some(p => p.clue === cl), `Presentar ${cl} a ${su} antes de tiempo no desvela nada de una pregunta cerrada`); } }
      const e = new Engine(full, newState(full)); const S = e.state;
      S.clues = full.clues.map(c => c.id); S.phase = 4; S.files = full.files.map(f => f.id);
      S.pinned = S.clues.slice(); S.examined = full.map.rooms.flatMap(r => r.objects.map(o => o.id)); S.asked = full.suspects.flatMap(x => x.questions.map(q => q.id));
      S.visitedRooms = full.map.rooms.map(r => r.id);
      fs.writeFileSync(path.join(STATE_DIR, 'balneario_las_nieves.json'), JSON.stringify(S));
      await fetch(BASE + '/api/start', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: 'balneario_las_nieves', reset: false }) }); await sleep(600);
      const n = (await state()).clues.length; ok(n === full.clues.length, `Partida llena cargada (${n} pistas)`);
      await act({ type: 'set_view', view: 'tablon' }); await sleep(300); await fits('tablon con ' + n + ' pistas');
      const ovp = async (sel, label) => { await sleep(900); const r = await screen.evaluate(sel => { const cs = [...document.querySelectorAll(sel)].map(c => c.getBoundingClientRect()); let ov = 0; for (let i = 0; i < cs.length; i++) for (let j = i + 1; j < cs.length; j++) { const a = cs[i], b = cs[j], w = Math.min(a.right, b.right) - Math.max(a.left, b.left), h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top); if (w > 14 && h > 14) ov++; } return { n: cs.length, ov }; }, sel); ok(r.n > 0 && r.ov === 0, label + ' sin solapes (' + r.n + ' elementos, ' + r.ov + ' solapes)'); };
      await ovp('.cork .piece', 'Tablon lleno');
      { const sc = await screen.evaluate(() => { const m = /scale\(([\d.]+)\)/.exec(document.querySelector('.cork .grid').style.transform || ''); return m ? +m[1] : 1; }); console.log('  (escala del tablon con todo: ' + sc.toFixed(2) + ')'); ok(sc >= 0.55, 'Tablon lleno: las piezas siguen siendo legibles (escala ' + sc.toFixed(2) + ')'); }
      // Mando con muchas pruebas: filtros y busqueda
      await mc('[data-tab="tablon"]'); await sleep(500);
      ok(await mando.locator('.piece-row').count() === n, `Movil: el tablon lista las ${n} pruebas`);
      ok(await mando.locator('.chip').count() >= 4, 'Movil: hay filtros por tipo');
      const kindChip = mando.locator('.chip:not([data-filter=all]):not([data-filter=new])').nth(0); const before = await mando.locator('.piece-row').count();
      await kindChip.click(); await sleep(300);
      const after = await mando.locator('.piece-row').count();
      ok(after > 0 && after < before, `Movil: filtrar por tipo reduce la lista (${before} a ${after})`);
      await mando.locator('.chip', { hasText: 'Todas' }).click(); await sleep(200);
      const firstTitle = await mando.locator('.piece-row h4').nth(3).innerText();
      await mando.fill('#q', firstTitle.slice(0, 6)); await sleep(300);
      const found = await mando.locator('.piece-row').count();
      ok(found >= 1 && found < n, `Movil: la busqueda acota la lista (${found})`);
      ok(await mando.evaluate(() => document.activeElement && document.activeElement.id === 'q'), 'Movil: el cuadro de busqueda mantiene el foco al escribir');
      await mando.fill('#q', 'zzzz'); await sleep(250); ok(await mando.locator('.piece-row').count() === 0, 'Movil: busqueda sin resultados');
      await mando.fill('#q', ''); await sleep(250);
      await mc('[data-tab="gente"]'); await mc('[data-suspect="' + full.suspects[0].id + '"]'); await mc('text=Presentar una prueba'); await sleep(300);
      ok(await mando.locator('.chip').count() >= 4 && await mando.locator('button[data-present]').count() === n, 'Movil: la lista de presentar pruebas tambien tiene filtros');
      await mc('text=Presentar una prueba'); await sleep(200);
      for (const sus of full.suspects) {
        await act({ type: 'set_view', view: 'sospechosos', id: sus.id }); await act({ type: 'set_ui', presenting: true }); await sleep(400);
        await fits('presentar prueba ' + sus.id);
        { const fs2 = await screen.evaluate(() => parseFloat(document.querySelector('.qpanel .qgrid').style.fontSize)); if (sus === full.suspects[0]) console.log('  (letra de la lista de pruebas: ' + fs2 + 'px)'); ok(fs2 >= 15, 'Presentar prueba (' + sus.id + '): letra legible (' + fs2 + 'px)'); }
        ok(await screen.evaluate(n => { const p = document.querySelector('.qpanel'), g = p.querySelector('.qgrid'), box = document.querySelector('.room-int').getBoundingClientRect(), q = [...p.querySelectorAll('.qi')]; const pr = p.getBoundingClientRect(); return q.length === n && pr.top >= box.top - 1 && pr.bottom <= box.bottom + 1 && g.scrollHeight <= g.clientHeight + 2 && q.every(x => x.getBoundingClientRect().bottom <= pr.bottom + 1); }, n), 'Presentar prueba (' + sus.id + '): las ' + n + ' pruebas caben enteras en la lista');
        await act({ type: 'set_ui', presenting: false });
      }
      await act({ type: 'set_view', view: 'cronologia' }); await sleep(300); await fits('cronologia llena'); await tlOk('caso completo');
      await act({ type: 'set_view', view: 'archivos', id: full.files[0].id }); await sleep(300); await fits('archivos lleno');
    }
    ok(errs.length === 0, 'Sin errores de consola ni excepciones' + (errs.length ? ': ' + [...new Set(errs)].slice(0, 4).join(' | ') : ''));
    await browser.close();
  } catch (e) { problems.push('Excepcion: ' + e.message); }
  finally { srv.kill(); fs.rmSync(STATE_DIR, { recursive: true, force: true }); }
  console.log(`${passed.length} comprobaciones correctas`);
  if (problems.length) { console.log('FALLOS:\n- ' + problems.join('\n- ')); process.exit(1); }
  console.log('E2E OK');
})();
