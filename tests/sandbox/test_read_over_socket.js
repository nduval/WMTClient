/**
 * #read OVER THE WEBSOCKET (2026-12-24).
 *
 * Why: on Nathan's Mac laptop, a tab returning after hours idle sends its
 * background GETs WITHOUT the session cookie (auth.log `_sm_byp ... cookie=NOT
 * SET`), so `#read startup.tin` fails with a red "Failed to read script" line
 * until a hard refresh — while the WebSocket stays healthy. Fix: the browser
 * asks wmt-server (`read_script`), which fetches scripts.php server-to-server
 * with the admin key for the SESSION's own user/character. The browser fetch is
 * kept only as a fallback when the server can't answer.
 *
 * Real chain under test: real api/scripts.php under `php -S` (staged phpsrc,
 * throwaway data dir, test admin key) ← real server.js ← WebSocket browser.
 *
 *   P1  admin read returns the file (subfolder path) with the right key
 *   P2  wrong admin key → 403; admin key + non-get action → 403 (read-only)
 *   P3  admin read of a path-traversal filename is refused
 *   P4  the browser (cookie) path is unchanged: no cookie → 401
 *   S1  read_script over the socket returns the file content
 *   S2  missing file → success:false "not found" (NOT unavailable → no fallback)
 *   S3  ids come from the SESSION: a session for char B can't read char A's file
 *   S4  reply goes only to the asking browser, not other attached tabs
 *   S5  PHP unreachable → unavailable:true (client falls back to its own fetch)
 *   C1  client: server answers → script runs, browser fetch NOT used
 *   C2  client: server "unavailable" → falls back to browser fetch
 *   C3  client: server says not found → red error, no fallback fetch
 *   C4  client: not connected → browser fetch
 *   C5  client: no answer (old server) → fallback after timeout, then stops asking
 *
 * Negative control: on the pre-change server/PHP, S1-S3 get no script_content
 * (old server ignores read_script) and P1 is a 401 (no admin path).
 * Run: sudo -n node test_read_over_socket.js   (SERVER_JS / PHP_SRC / APP_JS to override)
 */
const http = require('http');
const fs = require('fs');
const vm = require('vm');
const crypto = require('crypto');
const { spawn, execSync } = require('child_process');
const WebSocket = require('ws');

const SERVER_JS = process.env.SERVER_JS || '/opt/wmt/server.js';
const BRIDGE_JS = '/opt/wmt/bridge.js';
const PHP_SRC = process.env.PHP_SRC || '/opt/wmt/phpsrc';
const APP_JS = process.env.APP_JS || '/opt/wmt/assets/js/app.js';
const ADMIN_KEY = 'test-admin-key-readsock';
const BRIDGE_PORT = 4197, PORT = 3991, PHP_PORT = 8097;
const ROOT = `/tmp/wmt_readsock_${process.pid}`;
const DB_PATH = `/tmp/wmt_readsock_${process.pid}.db`;
const UID = 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa';
const CID_A = 'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb';
const CID_B = 'cccccccccccccccccccccccccccccccc';
const BOT_TEXT = '#alias {secon} {party;con}\n#action {coins here.} {#delay {secdelay} {!kill balangool} {4}}\n';

const sleep = (ms) => new Promise(r => setTimeout(r, ms));
let pass = 0, fail = 0;
const ok = (n) => { pass++; console.log('  PASS: ' + n); };
const bad = (n, m) => { fail++; console.log('  FAIL: ' + n + (m ? ' — ' + m : '')); };
const check = (n, c, m) => c ? ok(n) : bad(n, m);

function get(path, headers = {}) {
  return new Promise((resolve) => {
    const r = http.request({ host: '127.0.0.1', port: PHP_PORT, method: 'GET', path, headers }, (res) => {
      let d = ''; res.on('data', c => d += c); res.on('end', () => resolve({ status: res.statusCode, body: d }));
    });
    r.on('error', e => resolve({ status: 0, body: e.message })); r.end();
  });
}

function stagePhp() {
  execSync(`rm -rf ${ROOT} && mkdir -p ${ROOT}`);
  for (const d of ['includes', 'config', 'api']) execSync(`cp -r ${PHP_SRC}/${d} ${ROOT}/${d}`);
  execSync(`chmod -R u+w ${ROOT}`);
  fs.writeFileSync(`${ROOT}/config/render_admin_key.php`, `<?php define('RENDER_ADMIN_KEY', '${ADMIN_KEY}');\n`);
  execSync(`mkdir -p ${ROOT}/data/users/${UID}/characters/${CID_A}/scripts/bots ${ROOT}/data/users/${UID}/characters/${CID_B}/scripts ${ROOT}/data/logs ${ROOT}/data/sessions`);
  fs.writeFileSync(`${ROOT}/data/users/${UID}/characters/${CID_A}/scripts/bots/Xsecbot.tin`, BOT_TEXT);
  fs.writeFileSync(`${ROOT}/data/users/${UID}/secret.tin`, 'SHOULD-NOT-LEAK');
}

// Mock for the server's other PHP calls (persistent sessions, characters).
function startMock() {
  const server = http.createServer((req, res) => {
    let b = ''; req.on('data', c => b += c); req.on('end', () => {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ success: true, sessions: [], password: '' }));
    });
  });
  return new Promise(r => server.listen(0, '127.0.0.1', () => r({ server, port: server.address().port })));
}
function spawnBridge() { return spawn('node', [BRIDGE_JS], { env: { ...process.env, BRIDGE_PORT: String(BRIDGE_PORT) }, cwd: '/opt/wmt', stdio: 'ignore' }); }
function spawnServer(mockPort, phpUrl, log) {
  const env = { ...process.env, PORT: String(PORT), ADMIN_KEY,
    PHP_SESSIONS_URL: `http://127.0.0.1:${mockPort}/persistent_sessions.php`,
    PHP_SCRIPTS_URL: phpUrl,
    WMT_DB_PATH: DB_PATH, MUD_HOST: 'localhost', MUD_PORT: '4000', BRIDGE_URL: `ws://localhost:${BRIDGE_PORT}`, NODE_ENV: 'production' };
  const c = spawn('node', [SERVER_JS], { env, cwd: '/opt/wmt' });
  c.stdout.on('data', d => { log.push(d.toString()); if (process.env.VERBOSE) process.stdout.write('[srv] ' + d); });
  c.stderr.on('data', d => { log.push(d.toString()); if (process.env.VERBOSE) process.stderr.write('[srv ERR] ' + d); });
  return c;
}
function waitListening(t = 12000) { const s = Date.now(); return new Promise((res, rej) => { (function p() { const ws = new WebSocket(`ws://localhost:${PORT}`); ws.on('open', () => { ws.close(); res(); }); ws.on('error', () => { if (Date.now() - s > t) return rej(new Error('no listen')); setTimeout(p, 250); }); })(); }); }

function connect() {
  return new Promise((res, rej) => {
    const ws = new WebSocket(`ws://localhost:${PORT}`);
    const c = { ws, msgs: [] };
    c.send = (type, d = {}) => ws.send(JSON.stringify({ type, ...d }));
    ws.on('message', r => { try { c.msgs.push(JSON.parse(r.toString())); } catch (e) {} });
    ws.on('open', () => res(c)); ws.on('error', rej); setTimeout(() => rej(new Error('connect timeout')), 5000);
  });
}
async function auth(c, token, cid) { c.send('auth', { token, userId: UID, characterId: cid, characterName: 'Reader', packetPatch: 0 }); await sleep(800); }
async function readScript(c, filename, ms = 6000) {
  const reqId = 'r' + crypto.randomBytes(3).toString('hex');
  c.send('read_script', { reqId, filename });
  const s = Date.now();
  while (Date.now() - s < ms) { const m = c.msgs.find(x => x.type === 'script_content' && x.reqId === reqId); if (m) return m; await sleep(100); }
  return null;
}

// ── Client (app.js) checks in a VM ──
function loadWMTClient() {
  const noop = () => {};
  const fakeEl = new Proxy({}, { get: () => noop });
  const sandbox = {
    document: { addEventListener: noop, getElementById: () => null, querySelector: () => null, createElement: () => fakeEl, body: fakeEl },
    window: { location: { hostname: 'localhost' }, addEventListener: noop, WMT_CONFIG: {} },
    navigator: { userAgent: 'test' }, localStorage: { getItem: () => null, setItem: noop, removeItem: noop },
    WebSocket: function () {}, setTimeout, clearTimeout, setInterval: () => 0, clearInterval: noop,
    console: { log: noop, error: noop, warn: noop }, JSON, Date, Math,
    fetch: (...a) => sandbox.__fetch(...a), __fetch: null,
  };
  vm.createContext(sandbox);
  const raw = fs.readFileSync(APP_JS, 'utf8');
  return { WMT: vm.runInContext('(function(){\n' + raw + '\nreturn WMTClient;\n})()', sandbox), sandbox };
}
function makeClient(P, sandbox, { connected = true, answer } = {}) {
  const f = Object.create(P);
  f.triggers = []; f.aliases = []; f.tickers = []; f.classes = [];
  f.out = []; f.ran = []; f.fetches = 0; f.sent = [];
  f.appendOutput = (t, k) => f.out.push([k, t]);
  f.executeTinTinLine = async (l) => { f.ran.push(l); };
  f.saveTriggers = f.saveAliases = f.saveTickers = async () => {};
  f.sendFilteredTriggersAndAliases = () => {};
  f.syncCharacterSession = async () => {};
  f.logout = () => f.out.push(['logout', '']);
  f.connection = {
    isConnected: () => connected,
    send: (type, d) => { f.sent.push(type); if (type === 'read_script' && answer) setTimeout(() => f.onMessage({ type: 'script_content', reqId: d.reqId, ...answer }), 20); return connected; },
  };
  sandbox.__fetch = async () => { f.fetches++; return { status: 200, json: async () => ({ success: true, content: '#alias {viahttp} {x}\n' }) }; };
  return f;
}

async function clientChecks() {
  const { WMT, sandbox } = loadWMTClient();
  const P = WMT.prototype;
  let f = makeClient(P, sandbox, { answer: { success: true, filename: 'bots/Xsecbot.tin', content: BOT_TEXT } });
  await f.cmdRead(['bots/Xsecbot.tin']);
  check('C1: server answers → script lines run, no browser fetch', f.ran.length === 2 && f.ran[0].startsWith('#alias {secon}') && f.fetches === 0, `ran=${f.ran.length} fetches=${f.fetches}`);

  f = makeClient(P, sandbox, { answer: { unavailable: true, error: 'x' } });
  await f.cmdRead(['startup.tin']);
  check('C2: server unavailable → falls back to browser fetch', f.fetches === 1 && f.ran.some(l => l.includes('viahttp')), `fetches=${f.fetches}`);

  f = makeClient(P, sandbox, { answer: { success: false, error: 'Script file not found' } });
  await f.cmdRead(['nope.tin']);
  check('C3: not found → red error, no fallback fetch', f.fetches === 0 && f.out.some(([k, t]) => k === 'error' && /Failed to read script "nope.tin".*not found/.test(t)), JSON.stringify(f.out));

  f = makeClient(P, sandbox, { connected: false });
  await f.cmdRead(['startup.tin']);
  check('C4: not connected → browser fetch', f.fetches === 1 && !f.sent.includes('read_script'), `fetches=${f.fetches}`);

  f = makeClient(P, sandbox, {});   // connected, but nobody ever answers (old server)
  const t0 = Date.now();
  await f.cmdRead(['startup.tin']);
  const waited = Date.now() - t0;
  const sentBefore = f.sent.filter(s => s === 'read_script').length;
  await f.cmdRead(['gags.tin']);
  const sentAfter = f.sent.filter(s => s === 'read_script').length;
  check('C5: no answer → fallback after timeout, then stops asking', f.fetches === 2 && waited >= 9000 && sentBefore === 1 && sentAfter === 1, `fetches=${f.fetches} waited=${waited} sent=${sentAfter}`);
}

async function main() {
  console.log('=== ReadOverSocket ===');
  let php, bridge, srv, mock, cA, cA2, cB, srv2;
  const sl = [];
  try {
    fs.copyFileSync('/opt/wmt/wmt.db', DB_PATH);
    stagePhp();
    try { execSync(`pkill -f "php -S 127.0.0.1:${PHP_PORT}"`); } catch (e) {}
    php = spawn('php', ['-S', `127.0.0.1:${PHP_PORT}`, '-t', ROOT], { stdio: 'ignore' });
    await sleep(1200);

    const q = (u, c, f) => `/api/scripts.php?action=get&user_id=${u}&character_id=${c}&filename=${encodeURIComponent(f)}`;
    let r = await get(q(UID, CID_A, 'bots/Xsecbot.tin'), { 'X-Admin-Key': ADMIN_KEY });
    let j = {}; try { j = JSON.parse(r.body); } catch (e) {}
    check('P1: admin read returns the file (subfolder)', r.status === 200 && j.success && j.content === BOT_TEXT, `status=${r.status} body=${r.body.slice(0, 120)}`);
    r = await get(q(UID, CID_A, 'bots/Xsecbot.tin'), { 'X-Admin-Key': 'wrong' });
    const r2 = await get(`/api/scripts.php?action=list&user_id=${UID}&character_id=${CID_A}`, { 'X-Admin-Key': ADMIN_KEY });
    check('P2: wrong key → 403; admin key + non-get action → 403', r.status === 403 && r2.status === 403, `wrong=${r.status} list=${r2.status}`);
    r = await get(q(UID, CID_A, '../../secret.tin'), { 'X-Admin-Key': ADMIN_KEY });
    check('P3: path traversal refused', !r.body.includes('SHOULD-NOT-LEAK') && !/"success":true/.test(r.body), r.body.slice(0, 120));
    r = await get(`/api/scripts.php?action=get&filename=startup.tin&character_id=${CID_A}`);
    check('P4: browser path without cookie still 401', r.status === 401, `status=${r.status}`);

    mock = await startMock();
    bridge = spawnBridge(); await sleep(700);
    srv = spawnServer(mock.port, `http://127.0.0.1:${PHP_PORT}/api/scripts.php`, sl); await waitListening();

    const TA = crypto.randomBytes(32).toString('hex');
    cA = await connect(); await auth(cA, TA, CID_A);
    cA2 = await connect(); await auth(cA2, TA, CID_A);       // 2nd tab, same session
    let m = await readScript(cA, 'bots/Xsecbot.tin');
    check('S1: read_script returns the file over the socket', m && m.success && m.content === BOT_TEXT, JSON.stringify(m).slice(0, 160));
    await sleep(300);
    check('S4: reply only to the asking tab', !cA2.msgs.some(x => x.type === 'script_content'), 'second tab got script_content');
    m = await readScript(cA, 'missing.tin');
    check('S2: missing file → success:false not found (not unavailable)', m && m.success === false && !m.unavailable && /not found/i.test(m.error || ''), JSON.stringify(m));

    cB = await connect(); await auth(cB, crypto.randomBytes(32).toString('hex'), CID_B);
    m = await readScript(cB, 'bots/Xsecbot.tin');
    check('S3: session for char B cannot read char A\'s file', m && m.success === false, JSON.stringify(m));

    // S5: PHP unreachable → unavailable
    php.kill(); await sleep(500);
    m = await readScript(cA, 'bots/Xsecbot.tin', 12000);
    check('S5: PHP unreachable → unavailable:true', m && m.unavailable === true, JSON.stringify(m));
  } catch (e) {
    bad('harness', e.stack || e.message);
  } finally {
    for (const c of [cA, cA2, cB]) { try { c && c.ws.close(); } catch (e) {} }
    for (const p of [srv, srv2, bridge, php]) { try { p && p.kill(); } catch (e) {} }
    try { mock && mock.server.close(); } catch (e) {}
    try { execSync(`rm -rf ${ROOT} ${DB_PATH}`); } catch (e) {}
  }
  try { await clientChecks(); } catch (e) { bad('client harness', e.stack || e.message); }
  console.log(`\nResults: ${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
}
main();
