// Comprueba que las salas llenas caben en proyector y movil. Uso: node tools/check_rooms.js <id_caso>
const { chromium } = require('playwright'); const { spawn } = require('child_process'); const fs = require('fs'), os = require('os'), path = require('path');
const id = process.argv[2]; const PORT = 4100 + Math.floor(Math.random() * 40), BASE = `http://localhost:${PORT}`; const STATE_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'rc-'));
(async () => {
  const srv = spawn('node', [path.join(__dirname, '../server/index.js'), String(PORT)], { env: { ...process.env, STATE_DIR }, stdio: 'ignore' }); const bad = [];
  try {
    for (let i = 0; i < 40; i++) { try { await fetch(BASE + '/api/cases'); break; } catch (e) { await new Promise(r => setTimeout(r, 150)); } }
    const { Engine, newState } = require('../server/engine'); const full = JSON.parse(fs.readFileSync(path.join(__dirname, '../cases/' + id + '/case.json'), 'utf8'));
    const S = new Engine(full, newState(full)).state; S.phase = 3; S.visitedRooms = full.map.rooms.map(r => r.id); fs.writeFileSync(path.join(STATE_DIR, id + '.json'), JSON.stringify(S));
    await fetch(BASE + '/api/start', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, reset: false }) });
    const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
    const ctx = await browser.newContext(); const screen = await ctx.newPage(); await screen.setViewportSize({ width: 1920, height: 1080 }); const mando = await ctx.newPage(); await mando.setViewportSize({ width: 390, height: 844 });
    await screen.goto(BASE + '/'); await mando.goto(BASE + '/mando'); const sleep = ms => new Promise(r => setTimeout(r, ms));
    const act = a => fetch(BASE + '/api/action', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(a) });
    for (const r of full.map.rooms) {
      await act({ type: 'enter_room', room: r.id }); await sleep(500);
      const o = await screen.evaluate(() => { const st = document.getElementById('stage').getBoundingClientRect(); const els = [...document.querySelectorAll('.panel, .objlist, .objlist li, .salawrap svg')]; const out = els.filter(e => { const b = e.getBoundingClientRect(); return b.bottom > st.bottom + 1 || b.right > st.right + 1; }).length; const li = [...document.querySelectorAll('.objlist li')].length; const pnl = document.querySelector('.panel'); return { out, li, clip: pnl ? pnl.scrollHeight > pnl.clientHeight + 2 : false }; });
      if (o.out || o.clip || o.li !== r.objects.length) bad.push(`proyector ${r.id}: ${JSON.stringify(o)}`);
      const m = await mando.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1); if (!m) bad.push('movil ancho ' + r.id);
      console.log(r.id, r.objects.length, JSON.stringify(o));
    }
    await browser.close();
  } finally { srv.kill(); }
  if (bad.length) { console.log('PROBLEMAS:\n' + bad.join('\n')); process.exit(1); } console.log('Salas OK');
})();
