'use strict';
// Servidor sin dependencias: HTTP + SSE. Uso: node server/index.js [puerto]
const http = require('http');
const fs = require('fs');
const path = require('path');
const { Engine, newState } = require('./engine');

const ROOT = path.join(__dirname, '..');
const CASES = path.join(ROOT, 'cases');
const STATE = process.env.STATE_DIR || path.join(ROOT, 'state');
const WEB = path.join(ROOT, 'web');
const PORT = Number(process.argv[2] || process.env.PORT || 3000);

fs.mkdirSync(STATE, { recursive: true });

// ---- casos ----
function listCases() {
  return fs.readdirSync(CASES, { withFileTypes: true })
    .filter(d => d.isDirectory() && !d.name.startsWith('_') && fs.existsSync(path.join(CASES, d.name, 'case.json')))
    .map(d => {
      const c = JSON.parse(fs.readFileSync(path.join(CASES, d.name, 'case.json'), 'utf8'));
      const sf = path.join(STATE, d.name + '.json');
      let progress = null;
      if (fs.existsSync(sf)) { const s = JSON.parse(fs.readFileSync(sf, 'utf8')); progress = { phase: s.phase, clues: s.clues.length, finished: s.finished }; }
      return { id: d.name, title: c.meta.title, tagline: c.meta.tagline, setting: c.meta.setting, duration_min: c.meta.duration_min, difficulty: c.meta.difficulty, progress,
        thumb: { map: { grid: c.map.grid, doors: c.map.doors, entrance: c.map.entrance || null, rooms: c.map.rooms.map(r => ({ id: r.id, name: '', x: r.x, y: r.y, w: r.w, h: r.h,
          windows: r.windows || [], decor: (r.decor || []).filter(d => d.type !== 'body'), objects: (r.objects || []).map(o => ({ id: o.id, furniture: o.furniture })) })) } } };
    });
}

let engine = null;   // partida activa
let caseDir = null;

function loadCase(id) {
  if (!/^[a-z0-9_]+$/.test(id)) throw new Error('id de caso no valido');
  const file = path.join(CASES, id, 'case.json');
  if (!fs.existsSync(file)) throw new Error('caso no encontrado');
  const caso = JSON.parse(fs.readFileSync(file, 'utf8'));
  const sf = path.join(STATE, id + '.json');
  const state = fs.existsSync(sf) ? JSON.parse(fs.readFileSync(sf, 'utf8')) : newState(caso);
  engine = new Engine(caso, state);
  caseDir = id;
  save();
}

function save() {
  if (!engine) return;
  fs.writeFileSync(path.join(STATE, caseDir + '.json'), JSON.stringify(engine.state));
}

// ---- SSE ----
const clients = new Set();
function snapshot() {
  return JSON.stringify({ active: engine ? caseDir : null, state: engine ? engine.publicState() : null });
}
function broadcast() {
  const data = `data: ${snapshot()}\n\n`;
  for (const res of clients) res.write(data);
}

// ---- HTTP ----
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };

function json(res, code, obj) {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(obj));
}

function body(req) {
  return new Promise((resolve, reject) => {
    let b = '';
    req.on('data', c => { b += c; if (b.length > 1e6) { req.destroy(); reject(new Error('demasiado grande')); } });
    req.on('end', () => { try { resolve(b ? JSON.parse(b) : {}); } catch (e) { reject(e); } });
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  try {
    if (url.pathname === '/api/cases' && req.method === 'GET') return json(res, 200, listCases());

    if (url.pathname === '/api/start' && req.method === 'POST') {
      const { id, reset } = await body(req);
      if (reset) { const sf = path.join(STATE, id + '.json'); if (fs.existsSync(sf)) fs.unlinkSync(sf); }
      loadCase(id); broadcast();
      return json(res, 200, { ok: true });
    }

    if (url.pathname === '/api/exit' && req.method === 'POST') { engine = null; caseDir = null; broadcast(); return json(res, 200, { ok: true }); }

    if (url.pathname === '/api/case' && req.method === 'GET') {
      if (!engine) return json(res, 404, { error: 'No hay partida activa' });
      return json(res, 200, engine.publicCase());
    }

    if (url.pathname === '/api/state' && req.method === 'GET') return json(res, 200, JSON.parse(snapshot()));

    if (url.pathname === '/api/action' && req.method === 'POST') {
      if (!engine) return json(res, 400, { ok: false, error: 'No hay partida activa' });
      const result = engine.apply(await body(req));
      save(); broadcast();
      return json(res, result.ok ? 200 : 400, result);
    }

    if (url.pathname === '/api/events') {
      res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', Connection: 'keep-alive' });
      res.write(`data: ${snapshot()}\n\n`);
      clients.add(res);
      const ping = setInterval(() => res.write(': ping\n\n'), 20000);
      req.on('close', () => { clearInterval(ping); clients.delete(res); });
      return;
    }

    // estaticos: /  -> pantalla grande, /mando -> movil
    let p = url.pathname === '/' ? '/screen/index.html' : url.pathname === '/mando' ? '/mando/index.html' : url.pathname;
    const file = path.normalize(path.join(WEB, p));
    if (!file.startsWith(WEB) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end('No encontrado'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  } catch (e) {
    json(res, 400, { ok: false, error: e.message });
  }
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Misterio en casa en http://localhost:${PORT}  (pantalla grande: /   mando: /mando)`);
});

module.exports = { server };
