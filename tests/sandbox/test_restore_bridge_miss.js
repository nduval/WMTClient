/**
 * RESTORE BRIDGE-MISS test (server-side) — 2026-12-12.
 * unattended-upgrades restarted wmt-bridge AND wmt-server at 06:56Z: every MUD socket
 * died. On restore the bridge answered "No active MUD connection for token", but the
 * server kept the dead BridgeSocket on the session, so for 10h every browser resume
 * said "MUD connection active" while typed commands went nowhere (mimic, Crolack).
 * RULE: a restored session whose bridge resume misses drops the socket, so the next
 * resume reports the MUD as disconnected and the browser reconnects + logs in.
 *
 *   M1  after bridge+server both restart, restore logs RESTORE_BRIDGE_MISS
 *   M2  the browser's resume reports mudConnected falsy (not "active")
 *   M3  the browser's reconnect (set_server) opens a NEW MUD connection
 *
 * Negative control: on the pre-fix server M1/M2 fail (mudConnected=true zombie).
 * Run: sudo -n node test_restore_bridge_miss.js
 */
const http = require('http');
const crypto = require('crypto');
const { spawn } = require('child_process');
const WebSocket = require('ws');

const SERVER_JS = process.env.SERVER_JS || '/opt/wmt/server.js';
const BRIDGE_JS = '/opt/wmt/bridge.js';
const ADMIN_KEY = 'test-admin-key-12345';
const MUD_HOST = 'localhost', MUD_PORT = '4000';
const BRIDGE_PORT = 4193, PORT = 3999;
const DB_PATH = '/tmp/wmt_bridgemiss_test.db';

const sleep = (ms) => new Promise(r => setTimeout(r, ms));
let pass = 0, fail = 0;
const ok = (n) => { pass++; console.log('  PASS: ' + n); };
const bad = (n, m) => { fail++; console.log('  FAIL: ' + n + (m ? ' — ' + m : '')); };
async function waitFor(pred, ms = 9000, step = 150) { const s = Date.now(); while (Date.now() - s < ms) { if (pred()) return true; await sleep(step); } return false; }

function startMock() {
  const state = { store: [] };
  const server = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://localhost'); const action = u.searchParams.get('action');
    if ((req.headers['x-admin-key'] || '') !== ADMIN_KEY) { res.writeHead(403); return res.end('{}'); }
    let body = ''; req.on('data', c => body += c); req.on('end', () => {
      const json = (o) => { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(o)); };
      if (action === 'save') { let i = {}; try { i = JSON.parse(body || '{}'); } catch (e) {} state.store = (i.sessions || []); return json({ success: true }); }
      if (action === 'list') return json({ success: true, sessions: state.store });
      return json({ success: true });
    });
  });
  return new Promise(r => server.listen(0, '127.0.0.1', () => r({ server, port: server.address().port })));
}
function spawnBridge(log) { const c = spawn('node', [BRIDGE_JS], { env: { ...process.env, BRIDGE_PORT: String(BRIDGE_PORT) }, cwd: '/opt/wmt' }); c.stdout.on('data', d => { log.push(d.toString()); if (process.env.VERBOSE) process.stdout.write('[bridge] ' + d); }); return c; }
function spawnServer(mockPort, log, label) {
  const env = { ...process.env, PORT: String(PORT), ADMIN_KEY, PHP_SESSIONS_URL: `http://127.0.0.1:${mockPort}/persistent_sessions.php`, WMT_DB_PATH: DB_PATH, MUD_HOST, MUD_PORT, BRIDGE_URL: `ws://localhost:${BRIDGE_PORT}`, NODE_ENV: 'production' };
  const c = spawn('node', [SERVER_JS], { env, cwd: '/opt/wmt' });
  c.stdout.on('data', d => { log.push(d.toString()); if (process.env.VERBOSE) process.stdout.write(`[${label}] ` + d); });
  c.stderr.on('data', d => { if (process.env.VERBOSE) process.stderr.write(`[${label} ERR] ` + d); });
  return c;
}
function waitListening(t = 12000) { const s = Date.now(); return new Promise((res, rej) => { (function p() { const ws = new WebSocket(`ws://localhost:${PORT}`); ws.on('open', () => { ws.close(); res(); }); ws.on('error', () => { if (Date.now() - s > t) return rej(new Error('no listen')); setTimeout(p, 250); }); })(); }); }
function connect() { return new Promise((res, rej) => { const ws = new WebSocket(`ws://localhost:${PORT}`); const msgs = [], raw = []; ws.on('message', r => { const s = r.toString(); raw.push(s); try { msgs.push(JSON.parse(s)); } catch (e) {} }); ws.on('open', () => res({ ws, msgs, raw, send: (type, d = {}) => ws.send(JSON.stringify({ type, ...d })) })); ws.on('error', rej); setTimeout(() => rej(new Error('connect timeout')), 5000); }); }

const USER = 'bmiss-user', CHAR = 'bmiss-char';
async function authMud(c, token, extra = {}) {
  c.send('auth', { token, userId: USER, characterId: CHAR, characterName: 'MissRunner', packetPatch: 0, ...extra });
  await sleep(600); c.send('set_server', { host: 'localhost', port: 4000 });
  await sleep(400); c.send('set_aliases', { aliases: [] }); c.send('set_triggers', { triggers: [] }); c.send('set_variables', { variables: {} }); c.send('set_functions', { functions: {} });
  await sleep(1200);
}

async function main() {
  console.log('=== RestoreBridgeMiss ===');
  require('fs').copyFileSync('/opt/wmt/wmt.db', DB_PATH);
  const mock = await startMock();
  const bl = []; const sl = []; const slob = () => sl.join('');
  const A = crypto.randomBytes(32).toString('hex'), Ashort = A.slice(0, 8);
  let bridge, bridge2, srvA, srvB, cA, cC;
  try {
    bridge = spawnBridge(bl); await sleep(700);
    srvA = spawnServer(mock.port, sl, 'A'); await waitListening();
    cA = await connect(); await authMud(cA, A);
    if (!await waitFor(() => new RegExp(`MUD connected:.*\\(${Ashort}\\)`).test(bl.join('')), 9000)) return bad('setup: MUD connected'), done();
    cA.send('command', { command: 'MissRunner' }); await sleep(600);
    cA.send('command', { command: 'password' }); await sleep(2500);
    try { cA.ws.close(); } catch (e) {}
    await sleep(500);

    // Both services go down (the unattended-upgrades restart).
    // systemd stops wmt-server with SIGTERM (it persists sessions on the way down),
    // and the bridge restart drops every MUD socket.
    const ex = new Promise(r => srvA.on('exit', r));
    srvA.kill('SIGTERM');
    await Promise.race([ex, sleep(8000)]);
    bridge.kill('SIGKILL'); await sleep(800);
    const bl2 = []; bridge2 = spawnBridge(bl2); await sleep(800);
    const mark = slob().length;
    srvB = spawnServer(mock.port, sl, 'B'); await waitListening();
    const restored = await waitFor(() => /RESTORE_BRIDGE_RESUME|SESSION_RESTORED/.test(slob().slice(mark)), 12000);
    if (!restored) { bad('setup: session restored', slob().slice(mark).slice(-400)); return done(); }
    const miss = await waitFor(() => /RESTORE_BRIDGE_MISS/.test(slob().slice(mark)), 5000);
    if (miss) ok('M1: restore with no bridge connection logs RESTORE_BRIDGE_MISS');
    else bad('M1: bridge miss detected', slob().slice(mark).slice(-300));

    cC = await connect();
    cC.send('auth', { token: A, userId: USER, characterId: CHAR, characterName: 'MissRunner', packetPatch: 0, autoReconnect: true });
    await waitFor(() => cC.msgs.some(m => m.type === 'session_resumed' || m.type === 'session_new' || m.type === 'session_init'), 6000);
    const sr = cC.msgs.find(m => m.type === 'session_resumed');
    if (sr && !sr.mudConnected) ok('M2: browser resume reports the MUD as disconnected');
    else bad('M2: resume state', sr ? `mudConnected=${sr.mudConnected}` : `got ${cC.msgs.map(m => m.type).join(',')}`);

    const bmark = bl2.join('').length;
    cC.send('set_server', { host: 'localhost', port: 4000 });
    cC.send('set_aliases', { aliases: [] }); cC.send('set_triggers', { triggers: [] });
    const reconn = await waitFor(() => /MUD connected/.test(bl2.join('').slice(bmark)), 8000);
    if (reconn) ok('M3: browser reconnect opens a new MUD connection');
    else bad('M3: reconnect', 'bridge never opened a MUD connection');
  } finally { done(); }

  function done() {
    for (const c of [cA, cC]) { try { if (c) c.ws.close(); } catch (e) {} }
    for (const p of [srvB, srvA, bridge2, bridge]) { try { if (p) p.kill('SIGKILL'); } catch (e) {} }
    try { mock.server.close(); } catch (e) {}
    for (const e of ['', '-wal', '-shm']) require('fs').rmSync(DB_PATH + e, { force: true });
    console.log(`\n=== Results: ${pass} passed, ${fail} failed ===\n`);
    process.exit(fail > 0 ? 1 : 0);
  }
}
main().catch(e => { console.error('FATAL', e); process.exit(1); });
