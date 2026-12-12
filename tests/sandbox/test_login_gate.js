/**
 * LOGIN GATE test (server-side) — 2026-12-12.
 * mimic 2026-12-10 13:54Z: the MUD was reconnected and sitting at its name prompt;
 * a typed "awake" (an alias) went in as her character name, was captured as her
 * char, and the next resumes' 3klient lines followed ("Invalid character in
 * position 29/17/12"). RULE: while the MUD is at its name prompt only a character
 * name may reach it; everything else is HELD and sent once we're in the game.
 *
 *   G1  at the name prompt a non-name command ("kill rat") is HELD: never reaches the
 *       mock (no 'Password:') and the player gets a "Not logged in yet" notice
 *   G2  an alias whose name looks like a name ("awake") is HELD on the first send
 *   G3  the KNOWN name (WMT slot name) flows → mock replies 'Password:'
 *   G4  after login, the in-game line releases the held commands IN ORDER
 *       (mock answers the kill, then the awake alias body)
 *   G5  a bare "What is your name:" re-prompt after a login RE-ARMS the gate even
 *       though a name was captured (the 12-10 bypass) → next command HELD
 *   G6  an unknown name-shaped word sent TWICE goes through (slot label != MUD name)
 *
 * Negative control: against the pre-fix server G1 fails ('kill rat' reaches the mock).
 * Run: sudo -n node test_login_gate.js   (SERVER_JS=… to point at another build)
 */
const http = require('http');
const crypto = require('crypto');
const { spawn } = require('child_process');
const WebSocket = require('ws');

const SERVER_JS = process.env.SERVER_JS || '/opt/wmt/server.js';
const BRIDGE_JS = '/opt/wmt/bridge.js';
const ADMIN_KEY = 'test-admin-key-12345';
const MUD_HOST = 'localhost', MUD_PORT = '4000';
const BRIDGE_PORT = 4189, PORT = 3995;
const DB_PATH = '/tmp/wmt_logingate_test.db';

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

const USER = 'lgate-user', CHAR = 'lgate-char';
async function authMud(c, token, extra = {}) {
  c.send('auth', { token, userId: USER, characterId: CHAR, characterName: 'GateRunner', packetPatch: 0, ...extra });
  await sleep(600); c.send('set_server', { host: 'localhost', port: 4000 });
  await sleep(400); c.send('set_aliases', { aliases: [] }); c.send('set_triggers', { triggers: [] }); c.send('set_variables', { variables: {} }); c.send('set_functions', { functions: {} });
  await sleep(1200);
}

async function main() {
  console.log('=== LoginGate ===');
  require('fs').copyFileSync('/opt/wmt/wmt.db', DB_PATH);
  const mock = await startMock();
  const bl = []; const blob = () => bl.join('');
  const sl = []; const slob = () => sl.join('');
  const A = crypto.randomBytes(32).toString('hex'), Ashort = A.slice(0, 8);
  let bridge, srvA, srvB, cA, cC;
  const since = (m) => cC.raw.slice(m).join('');
  try {
    bridge = spawnBridge(bl); await sleep(700);
    srvA = spawnServer(mock.port, sl, 'A'); await waitListening();
    cA = await connect(); await authMud(cA, A);
    if (!await waitFor(() => new RegExp(`MUD connected:.*\\(${Ashort}\\)`).test(blob()), 9000)) return bad('setup: MUD connected'), done();
    cA.send('command', { command: 'GateRunner' }); await sleep(600);
    cA.send('command', { command: 'password' }); await sleep(1500);
    try { cA.ws.close(); } catch (e) {}
    const exited = new Promise(r => srvA.on('exit', r));
    srvA.kill('SIGKILL'); await Promise.race([exited, sleep(4000)]);
    srvB = spawnServer(mock.port, sl, 'B'); await waitListening();
    cC = await connect(); await authMud(cC, A, { autoReconnect: true });
    await sleep(2500);
    // An alias like mimic's: awake -> wake;afk clear
    cC.send('set_aliases', { aliases: [{ id: 'lg1', pattern: 'awake', replacement: 'wake;afk clear', enabled: true, class: '' }] });
    await sleep(500);

    const slMark = slob().length;
    cC.send('command', { command: '__nameprompt' });
    if (!await waitFor(() => /AUTOLOGIN_RELINK/.test(slob().slice(slMark)), 6000)) { bad('setup: reach name prompt', slob().slice(slMark).slice(-300)); return done(); }
    await sleep(400);

    // G1
    let m = cC.raw.length;
    cC.send('command', { command: 'kill rat' });
    await sleep(1200);
    let out = since(m);
    if (!out.includes('Password:') && out.includes('Not logged in yet')) ok('G1: non-name command HELD at name prompt + player notified');
    else bad('G1: non-name held', `reachedMud=${out.includes('Password:')} notice=${out.includes('Not logged in yet')}`);

    // G2
    m = cC.raw.length;
    cC.send('command', { command: 'awake' });
    await sleep(1200);
    out = since(m);
    if (!out.includes('Password:')) ok('G2: name-shaped alias "awake" HELD on first send');
    else bad('G2: awake held', 'alias reached the name prompt');

    // G3 (wait out the resume's 8s _suppressAutoLogin window, which would drop
    // the slot name as a stale browser auto-login — unrelated to the gate)
    await sleep(4000);
    m = cC.raw.length;
    cC.send('command', { command: 'gaterunner' });
    if (await waitFor(() => since(m).includes('Password:'), 4000)) ok('G3: known name flows to the MUD');
    else bad('G3: known name flows', 'no Password: from mock');
    await sleep(300);

    // G4: password, then the in-game line releases the held queue in order.
    m = cC.raw.length;
    cC.send('command', { command: 'pw-' + crypto.randomBytes(3).toString('hex') });
    await waitFor(() => since(m).includes('Welcome back'), 4000);
    await sleep(500);
    m = cC.raw.length;
    cC.send('command', { command: '__emit 3Kingdoms welcomes you back from linkdeath.' });
    // Mock replies: kill → 'There is no "rat" here to attack.'; wake → 'What? "wake"'.
    const KILL_RE = /no \\?"rat\\?" here to attack/, WAKE_RE = /What\? \\?"wake/;
    const released = await waitFor(() => KILL_RE.test(since(m)) && WAKE_RE.test(since(m)), 5000);
    out = since(m);
    const iKill = out.search(KILL_RE), iWake = out.search(WAKE_RE);
    if (released && iKill >= 0 && iWake > iKill) ok('G4: held commands released in order once in game');
    else bad('G4: release', `released=${released} kill@${iKill} wake@${iWake} tail=${out.slice(-300)}`);

    // G5: bare re-prompt after a captured login re-arms the gate.
    cC.send('command', { command: '__emit What is your name:' });
    await sleep(700);
    m = cC.raw.length;
    cC.send('command', { command: 'look around' });
    await sleep(1200);
    out = since(m);
    if (out.includes('Not logged in yet') && !/What\? \\?"look around/.test(out)) ok('G5: "What is your name:" re-arms the gate after a captured name');
    else bad('G5: re-arm', `notice=${out.includes('Not logged in yet')} forwarded=${/What\? \\?"look around/.test(out)}`);

    // G6: an unknown name-shaped word twice gets through. (Mock is logged in, so it
    // answers 'What? "othername"' — the point is that the server forwarded it.)
    m = cC.raw.length;
    cC.send('command', { command: 'othername' });
    await sleep(900);
    const firstFwd = /What\? \\?"othername/.test(since(m));
    cC.send('command', { command: 'othername' });
    const secondFwd = await waitFor(() => /What\? \\?"othername/.test(since(m)), 3000);
    if (!firstFwd && secondFwd) ok('G6: unknown name sent twice goes through (slot label != MUD name)');
    else bad('G6: confirm-twice', `firstForwarded=${firstFwd} secondForwarded=${secondFwd}`);
  } finally { done(); }

  function done() {
    for (const c of [cA, cC]) { try { if (c) c.ws.close(); } catch (e) {} }
    try { if (srvB) srvB.kill('SIGKILL'); } catch (e) {}
    try { if (srvA) srvA.kill('SIGKILL'); } catch (e) {}
    try { if (bridge) bridge.kill('SIGKILL'); } catch (e) {}
    try { mock.server.close(); } catch (e) {}
    for (const e of ['', '-wal', '-shm']) require('fs').rmSync(DB_PATH + e, { force: true });
    console.log(`\n=== Results: ${pass} passed, ${fail} failed ===\n`);
    process.exit(fail > 0 ? 1 : 0);
  }
}
main().catch(e => { console.error('FATAL', e); process.exit(1); });
