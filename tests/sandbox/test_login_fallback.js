/**
 * LOGIN FALLBACK test (server-side) — 2026-12-12.
 * mimic 2026-12-10: three times the server opened a fresh MUD connection on resume,
 * the MUD showed its name prompt, and the browser never sent the name (3K timed her
 * out). RULE: if a server-opened fresh connection sits at the name prompt for
 * LOGIN_FALLBACK_MS with no name, the server dispatches session_new so the browser
 * logs in. A browser that DOES send the name gets no second login.
 *
 *   F1  MUD drops, client asks to reconnect (set_server), MUD shows the real 3K
 *       banner, client sends NOTHING → server sends session_new + AUTOLOGIN_FALLBACK.
 *       (Also proves the fresh connection re-arms the name prompt after an earlier
 *       login in the same run — _nameCaptured reset.)
 *   F2  same, but the client sends its name on "Connected to" → NO session_new
 *   F4  a command typed while the MUD is disconnected → mud_reconnect + notice,
 *       held, and sent once logged back in (was: silently dropped)
 *   F5  idle auto-#end closes the session, the player types (TYPED_RECONNECT) and is
 *       logged back in → the session must be LIVE again: a second #end closes it.
 *       Was: the reconnect ran on the closed object, every later #end was a no-op and
 *       the char never went linkdead (2026-12-13 zombie → 12-14 takeover).
 *   F6  …and a second device (new token, same char) then JOINS it (SESSION_REKEY), not
 *       SESSION_NEW + a second MUD login that takes the character over
 *   F3  a late duplicate auto-login name (loginName) at the password prompt is
 *       DROPPED, not taken as the password; the real password then logs in
 *
 * Negative control: on the pre-fix server F1 fails (no session_new).
 * Run: sudo -n node test_login_fallback.js
 */
const http = require('http');
const crypto = require('crypto');
const { spawn } = require('child_process');
const WebSocket = require('ws');

const SERVER_JS = process.env.SERVER_JS || '/opt/wmt/server.js';
const BRIDGE_JS = '/opt/wmt/bridge.js';
const ADMIN_KEY = 'test-admin-key-12345';
const MUD_HOST = 'localhost', MUD_PORT = '4000';
const BRIDGE_PORT = 4191, PORT = 3997;
const DB_PATH = '/tmp/wmt_loginfb_test.db';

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
  const env = { ...process.env, WMT_LOGIN_FALLBACK_MS: '3000', AUTO_END_IDLE_GRACE_MS: '0', PORT: String(PORT), ADMIN_KEY, PHP_SESSIONS_URL: `http://127.0.0.1:${mockPort}/persistent_sessions.php`, WMT_DB_PATH: DB_PATH, MUD_HOST, MUD_PORT, BRIDGE_URL: `ws://localhost:${BRIDGE_PORT}`, NODE_ENV: 'production' };
  const c = spawn('node', [SERVER_JS], { env, cwd: '/opt/wmt' });
  c.stdout.on('data', d => { log.push(d.toString()); if (process.env.VERBOSE) process.stdout.write(`[${label}] ` + d); });
  c.stderr.on('data', d => { if (process.env.VERBOSE) process.stderr.write(`[${label} ERR] ` + d); });
  return c;
}
function waitListening(t = 12000) { const s = Date.now(); return new Promise((res, rej) => { (function p() { const ws = new WebSocket(`ws://localhost:${PORT}`); ws.on('open', () => { ws.close(); res(); }); ws.on('error', () => { if (Date.now() - s > t) return rej(new Error('no listen')); setTimeout(p, 250); }); })(); }); }
function connect() { return new Promise((res, rej) => { const ws = new WebSocket(`ws://localhost:${PORT}`); const msgs = [], raw = []; ws.on('message', r => { const s = r.toString(); raw.push(s); try { msgs.push(JSON.parse(s)); } catch (e) {} }); ws.on('open', () => res({ ws, msgs, raw, send: (type, d = {}) => ws.send(JSON.stringify({ type, ...d })) })); ws.on('error', rej); setTimeout(() => rej(new Error('connect timeout')), 5000); }); }

const USER = 'lfb-user', CHAR = 'lfb-char';
async function authMud(c, token, extra = {}) {
  c.send('auth', { token, userId: USER, characterId: CHAR, characterName: 'FbRunner', packetPatch: 0, ...extra });
  await sleep(600); c.send('set_server', { host: 'localhost', port: 4000 });
  await sleep(400); c.send('set_aliases', { aliases: [] }); c.send('set_triggers', { triggers: [] }); c.send('set_variables', { variables: {} }); c.send('set_functions', { functions: {} });
  await sleep(1200);
}

async function main() {
  console.log('=== LoginFallback ===');
  require('fs').copyFileSync('/opt/wmt/wmt.db', DB_PATH);
  const mock = await startMock();
  const bl = []; const sl = []; const slob = () => sl.join('');
  const A = crypto.randomBytes(32).toString('hex'), Ashort = A.slice(0, 8);
  let bridge, srv, c;
  const since = (m) => c.raw.slice(m).join('');
  const msgsSince = (m) => c.msgs.slice(m);
  try {
    bridge = spawnBridge(bl); await sleep(700);
    srv = spawnServer(mock.port, sl, 'S'); await waitListening();
    c = await connect(); await authMud(c, A);
    if (!await waitFor(() => new RegExp(`MUD connected:.*\\(${Ashort}\\)`).test(bl.join('')), 9000)) return bad('setup: MUD connected'), done();
    c.send('command', { command: 'fbrunner' }); await sleep(700);
    c.send('command', { command: 'pw1' });
    if (!await waitFor(() => c.raw.join('').includes('Welcome back'), 5000)) return bad('setup: first login'), done();
    await sleep(800);

    async function dropAndReconnect() {
      c.send('command', { command: '__realbanner' }); await sleep(400);
      const m = c.raw.length;
      c.send('command', { command: '__disconnect' });
      if (!await waitFor(() => since(m).includes('Connection to MUD closed'), 6000)) return false;
      await sleep(500);
      c.send('set_server', { host: 'localhost', port: 4000 });   // = onSessionResumed(mudConnected=false)
      return true;
    }

    // F1: client never sends the name.
    if (!await dropAndReconnect()) return bad('F1 setup: MUD close'), done();
    let mm = c.msgs.length, sm = slob().length;
    const gotNew = await waitFor(() => msgsSince(mm).some(x => x.type === 'session_new'), 8000);
    const logged = /AUTOLOGIN_FALLBACK/.test(slob().slice(sm));
    const sawBanner = msgsSince(mm).some(x => x.type === 'mud' && /Enter your character name/.test(x.line || ''));
    if (gotNew && logged) ok('F1: name prompt with no name → server dispatched session_new (AUTOLOGIN_FALLBACK)');
    else bad('F1: fallback', `session_new=${gotNew} logged=${logged} bannerSeen=${sawBanner}`);

    // log back in (as the browser would after session_new)
    let m = c.raw.length;
    c.send('command', { command: 'fbrunner', loginName: true });
    await waitFor(() => since(m).includes('Password:'), 4000);
    c.send('command', { command: 'pw2' });
    if (!await waitFor(() => since(m).includes('Welcome back'), 5000)) return bad('F2 setup: relogin'), done();
    await sleep(800);

    // F2: client sends its name on "Connected to" → no fallback.
    if (!await dropAndReconnect()) return bad('F2 setup: MUD close'), done();
    mm = c.msgs.length; sm = slob().length; m = c.raw.length;
    await waitFor(() => msgsSince(mm).some(x => x.type === 'system' && /Connected to/.test(x.message || '')), 5000);
    await sleep(500);
    c.send('command', { command: 'fbrunner', loginName: true });
    await waitFor(() => since(m).includes('Password:'), 4000);
    await sleep(4500);
    const newAgain = msgsSince(mm).some(x => x.type === 'session_new');
    if (!newAgain && !/AUTOLOGIN_FALLBACK/.test(slob().slice(sm))) ok('F2: browser sent the name → no fallback login');
    else bad('F2: no fallback', `session_new=${newAgain}`);

    // F3: late duplicate auto-login name at the password prompt is dropped.
    m = c.raw.length; sm = slob().length;
    c.send('command', { command: 'fbrunner', loginName: true });
    await sleep(1200);
    const tookAsPw = since(m).includes('Welcome back');
    const dropped = /dropped duplicate auto-login name/.test(slob().slice(sm));
    c.send('command', { command: 'pw3' });
    const inAfter = await waitFor(() => since(m).includes('Welcome back'), 5000);
    if (!tookAsPw && dropped && inAfter) ok('F3: duplicate auto-login name dropped at password prompt; real password logs in');
    else bad('F3: dup name', `takenAsPassword=${tookAsPw} dropLog=${dropped} loggedInAfter=${inAfter}`);

    // F4: a command typed while the MUD is DISCONNECTED is held, the browser is told
    // to reconnect (mud_reconnect + notice), and the command is sent after login.
    await sleep(800);
    c.send('command', { command: '__realbanner' }); await sleep(400);
    m = c.raw.length;
    c.send('command', { command: '__disconnect' });
    await waitFor(() => since(m).includes('Connection to MUD closed'), 6000);
    await sleep(500);
    mm = c.msgs.length;
    c.send('command', { command: 'xyzzy' });
    const told = await waitFor(() => msgsSince(mm).some(x => x.type === 'mud_reconnect'), 4000);
    const notice = msgsSince(mm).some(x => x.type === 'system' && /Not connected to the MUD/.test(x.message || ''));
    // act like the client: reconnect, then log in
    m = c.raw.length;
    c.send('set_server', { host: 'localhost', port: 4000 });
    await waitFor(() => /Connected to/.test(since(m)), 5000); await sleep(500);
    c.send('command', { command: 'fbrunner', loginName: true });
    await waitFor(() => since(m).includes('Password:'), 4000);
    c.send('command', { command: 'pw4' });
    await waitFor(() => since(m).includes('Welcome back'), 5000); await sleep(400);
    c.send('command', { command: '__emit 3Kingdoms welcomes you back from linkdeath.' });
    const sent = await waitFor(() => /What\? \\?"xyzzy/.test(since(m)), 5000);
    if (told && notice && sent) ok('F4: typed while disconnected → reconnect requested, command sent after login');
    else bad('F4: typed reconnect', `mud_reconnect=${told} notice=${notice} commandSentAfterLogin=${sent}`);

    // F5
    await sleep(800);
    c.send('set_aliases', { aliases: [{ id: 'f5', pattern: 'goidle', replacement: '#end', matchType: 'exact', enabled: true, class: '' }] });
    await sleep(500);
    sm = slob().length;
    c.send('command', { command: 'goidle' });
    const closed1 = await waitFor(() => /SESSION_CLOSE:.*serverside #end/.test(slob().slice(sm)), 5000);
    await sleep(800);
    c.send('command', { command: '__realbanner' }); await sleep(300);   // dropped (closed) — harmless
    mm = c.msgs.length; m = c.raw.length;
    c.send('command', { command: 'plugh' });
    await waitFor(() => msgsSince(mm).some(x => x.type === 'mud_reconnect'), 4000);
    c.send('set_server', { host: 'localhost', port: 4000 });
    await waitFor(() => /Connected to/.test(since(m)), 5000); await sleep(500);
    c.send('command', { command: 'fbrunner', loginName: true });
    await waitFor(() => since(m).includes('Password:'), 4000);
    c.send('command', { command: 'pw5' });
    const back = await waitFor(() => since(m).includes('Welcome back'), 5000); await sleep(600);
    c.send('set_aliases', { aliases: [{ id: 'f5', pattern: 'goidle', replacement: '#end', matchType: 'exact', enabled: true, class: '' }] });
    await sleep(500);
    sm = slob().length;
    c.send('command', { command: 'goidle' });
    const closed2 = await waitFor(() => /SESSION_CLOSE:.*serverside #end/.test(slob().slice(sm)), 5000);
    if (closed1 && back && closed2) ok('F5: session reopened after typed reconnect — a later idle #end closes it again');
    else bad('F5: reopen after #end', `firstClose=${closed1} loggedBackIn=${back} secondCloseWorked=${closed2}`);

    // F6: after another #end → typed reconnect → login, a SECOND device (new token, same
    // user+char) must JOIN this session (rekey), not open its own and take the char over.
    await sleep(800);
    mm = c.msgs.length; m = c.raw.length;
    c.send('command', { command: 'xyzzy2' });
    await waitFor(() => msgsSince(mm).some(x => x.type === 'mud_reconnect'), 4000);
    c.send('set_server', { host: 'localhost', port: 4000 });
    await waitFor(() => /Connected to/.test(since(m)), 5000); await sleep(500);
    c.send('command', { command: 'fbrunner', loginName: true });
    await waitFor(() => since(m).includes('Password:'), 4000);
    c.send('command', { command: 'pw6' });
    await waitFor(() => since(m).includes('Welcome back'), 5000); await sleep(800);
    sm = slob().length;
    const B = crypto.randomBytes(32).toString('hex');
    const c2 = await connect();
    c2.send('auth', { token: B, userId: USER, characterId: CHAR, characterName: 'FbRunner', packetPatch: 0, autoReconnect: true });
    await waitFor(() => /SESSION_(REKEY|NEW)/.test(slob().slice(sm)), 6000); await sleep(500);
    const after = slob().slice(sm);
    try { c2.ws.close(); } catch (e) {}
    if (/SESSION_REKEY:.*oldToken=/.test(after) && !/SESSION_NEW:/.test(after)) ok('F6: second device joins the reopened session (rekey, no second login)');
    else bad('F6: second device join', after.split('\n').filter(l => /SESSION_(REKEY|NEW|RESUME)/.test(l)).join(' | ').slice(0, 300));
  } finally { done(); }

  function done() {
    try { if (c) c.ws.close(); } catch (e) {}
    try { if (srv) srv.kill('SIGKILL'); } catch (e) {}
    try { if (bridge) bridge.kill('SIGKILL'); } catch (e) {}
    try { mock.server.close(); } catch (e) {}
    for (const e of ['', '-wal', '-shm']) require('fs').rmSync(DB_PATH + e, { force: true });
    console.log(`\n=== Results: ${pass} passed, ${fail} failed ===\n`);
    process.exit(fail > 0 ? 1 : 0);
  }
}
main().catch(e => { console.error('FATAL', e); process.exit(1); });
