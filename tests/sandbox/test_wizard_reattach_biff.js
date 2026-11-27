/**
 * Wizard reattach mail check (`biff`) — server-side. 2026-11-27.
 *
 * Wizards are kept logged in 24/7; a MUD-mail arrival fires ONE alert line, which is
 * missed if no browser is attached at that moment. 3K's `biff` prints nothing when
 * there is no new mail, so the server sends it whenever a WIZARD's browser re-attaches
 * to an ALREADY-LIVE, logged-in MUD session.
 *
 *   T1  fresh wizard login                → NO biff
 *   T2  wizard same-token reattach        → biff reaches the MUD (mock echoes What? "biff")
 *   T3  reconnect storm right after T2    → NO second biff (debounce)
 *   T4  non-wizard reattach               → NO biff
 *   T5  wizard rekey (new token/device)   → biff reaches the MUD
 *   T6  wizard reattach at a NAME PROMPT  → NO biff (it would be taken as a char name)
 *   T7  name captured, logged in, then back at the name prompt (stale _actualMudChar,
 *       _atNamePrompt suppressed by _nameCaptured) → NO biff: requires a MIP frame newer
 *       than the last login prompt as in-game proof
 *
 * The mock MUD answers any unknown in-game command with `What? "<cmd>"`, and treats any
 * input at its name prompt as the name (replies 'Password:'), so both "reached the MUD"
 * and "typed into the prompt" are observable on the wire.
 * Negative control: on the pre-fix server T2/T3/T5 FAIL (nothing sends biff); T7 FAILS
 * on a variant that gates only on _actualMudChar.
 * Run: sudo -n node test_wizard_reattach_biff.js
 */
const http = require('http');
const crypto = require('crypto');
const { spawn } = require('child_process');
const WebSocket = require('ws');

const SERVER_JS = process.env.SERVER_JS || '/opt/wmt/server.js';
const BRIDGE_JS = '/opt/wmt/bridge.js';
const ADMIN_KEY = 'test-admin-key-12345';
const MUD_HOST = 'localhost', MUD_PORT = '4000';
const BRIDGE_PORT = 4193, PORT = 3998;
const DB_PATH = '/tmp/wmt_wizbiff_test.db';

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
function spawnServer(mockPort, log) {
  const env = { ...process.env, PORT: String(PORT), ADMIN_KEY, PHP_SESSIONS_URL: `http://127.0.0.1:${mockPort}/persistent_sessions.php`, WMT_DB_PATH: DB_PATH, MUD_HOST, MUD_PORT, BRIDGE_URL: `ws://localhost:${BRIDGE_PORT}`, NODE_ENV: 'production', WMT_REATTACH_BIFF_DELAY_MS: '800' };
  const c = spawn('node', [SERVER_JS], { env, cwd: '/opt/wmt' });
  c.stdout.on('data', d => { log.push(d.toString()); if (process.env.VERBOSE) process.stdout.write('[srv] ' + d); });
  c.stderr.on('data', d => { if (process.env.VERBOSE) process.stderr.write('[srv ERR] ' + d); });
  return c;
}
function waitListening(t = 12000) { const s = Date.now(); return new Promise((res, rej) => { (function p() { const ws = new WebSocket(`ws://localhost:${PORT}`); ws.on('open', () => { ws.close(); res(); }); ws.on('error', () => { if (Date.now() - s > t) return rej(new Error('no listen')); setTimeout(p, 250); }); })(); }); }
function connect() { return new Promise((res, rej) => { const ws = new WebSocket(`ws://localhost:${PORT}`); const raw = []; ws.on('message', r => raw.push(r.toString())); ws.on('open', () => res({ ws, raw, text: (from = 0) => raw.slice(from).join(''), send: (type, d = {}) => ws.send(JSON.stringify({ type, ...d })) })); ws.on('error', rej); setTimeout(() => rej(new Error('connect timeout')), 5000); }); }

const BIFF_RE = /What\?.{0,14}biff/g;   // mock's echo, tolerant of JSON/HTML quote encoding
const hasBiff = (t) => { BIFF_RE.lastIndex = 0; return BIFF_RE.test(t); };
async function authMud(c, token, user, char, name, isWizard, extra = {}) {
  c.send('auth', { token, userId: user, characterId: char, characterName: name, isWizard, packetPatch: 0, ...extra });
  await sleep(600); c.send('set_server', { host: 'localhost', port: 4000 });
  await sleep(400); c.send('set_aliases', { aliases: [] }); c.send('set_triggers', { triggers: [] }); c.send('set_variables', { variables: {} }); c.send('set_functions', { functions: {} });
  await sleep(1200);
}
// In-game proof the server requires: a real-format 3K MIP frame (#K%<id><len><TYPE>)
// newer than the last login prompt. The real client enables MIP after login/resume.
async function mipFrame(c) {
  c.send('set_mip', { enabled: true, mipId: '12345' }); await sleep(200);
  c.send('command', { command: '__emit #K%12345006BAB500' }); await sleep(500);
}
async function loginFresh(token, user, char, name, isWizard) {
  const c = await connect(); await authMud(c, token, user, char, name, isWizard);
  c.send('command', { command: name }); await sleep(600);
  c.send('command', { command: 'password' });
  const inGame = await waitFor(() => c.text().includes('Welcome back'), 5000);
  await mipFrame(c);
  return { c, inGame };
}
const close = (c) => { try { c.ws.close(); } catch (e) {} };

async function main() {
  console.log('=== WizardReattachBiff ===');
  require('fs').copyFileSync('/opt/wmt/wmt.db', DB_PATH);
  const mock = await startMock();
  const bl = [], sl = []; const slob = () => sl.join('');
  const open = [];
  let bridge, srv;
  try {
    bridge = spawnBridge(bl); await sleep(700);
    srv = spawnServer(mock.port, sl); await waitListening();

    // ---- T1: fresh wizard login → no biff
    const W = crypto.randomBytes(32).toString('hex');
    const w1 = await loginFresh(W, 'wb-user', 'wb-wiz1', 'WizOne', true); open.push(w1.c);
    if (!w1.inGame) { bad('setup: wizard logged in'); return done(); }
    await sleep(2000);   // > REATTACH_BIFF_DELAY_MS (800 via env)
    if (!hasBiff(w1.c.text())) ok('T1: fresh wizard login sends NO biff');
    else bad('T1: fresh login', 'biff was sent on a fresh login');

    // ---- T2: same-token reattach → biff
    close(w1.c); await sleep(800);
    const w2 = await connect(); open.push(w2);
    await authMud(w2, W, 'wb-user', 'wb-wiz1', 'WizOne', true, { autoReconnect: true });
    const got2 = await waitFor(() => hasBiff(w2.text()), 7000);
    const ev2 = /REATTACH_BIFF[^\n]*via[^\n]*resume/.test(slob());
    if (got2 && ev2) ok('T2: wizard same-token reattach sends biff to the MUD (via=resume)');
    else bad('T2: reattach biff', `reachedMud=${got2} event=${ev2}`);

    // ---- T3: reconnect storm → no second biff
    let storm = 0;
    for (let i = 0; i < 3; i++) {
      close(open[open.length - 1]); await sleep(300);
      const s = await connect(); open.push(s);
      s.send('auth', { token: W, userId: 'wb-user', characterId: 'wb-wiz1', characterName: 'WizOne', isWizard: true, packetPatch: 0, autoReconnect: true });
      await sleep(700);
    }
    await sleep(2000);
    for (const c of open.slice(-3)) storm += (c.text().match(BIFF_RE) || []).length;
    const evCount = (slob().match(/REATTACH_BIFF/g) || []).length;
    if (storm === 0 && evCount === 1) ok('T3: reconnect storm within debounce sends NO extra biff');
    else bad('T3: debounce', `biffEchoesDuringStorm=${storm} REATTACH_BIFF events total=${evCount}`);

    // ---- T4: non-wizard reattach → no biff
    const N = crypto.randomBytes(32).toString('hex');
    const n1 = await loginFresh(N, 'wb-user2', 'wb-player', 'PlayerOne', false); open.push(n1.c);
    if (!n1.inGame) { bad('setup: player logged in'); return done(); }
    close(n1.c); await sleep(800);
    const n2 = await connect(); open.push(n2);
    await authMud(n2, N, 'wb-user2', 'wb-player', 'PlayerOne', false, { autoReconnect: true });
    await sleep(2000);
    if (!hasBiff(n2.text())) ok('T4: non-wizard reattach sends NO biff');
    else bad('T4: non-wizard', 'biff sent for a non-wizard');

    // ---- T5: wizard rekey (different token, same user:char) → biff
    const R1 = crypto.randomBytes(32).toString('hex'), R2 = crypto.randomBytes(32).toString('hex');
    const r1 = await loginFresh(R1, 'wb-user3', 'wb-wiz2', 'WizTwo', true); open.push(r1.c);
    if (!r1.inGame) { bad('setup: wizard2 logged in'); return done(); }
    await sleep(500);
    const r2 = await connect(); open.push(r2);
    const evMark = slob().length;
    await authMud(r2, R2, 'wb-user3', 'wb-wiz2', 'WizTwo', true);
    const got5 = await waitFor(() => hasBiff(r2.text()), 7000);
    const ev5 = /REATTACH_BIFF[^\n]*via[^\n]*rekey/.test(slob().slice(evMark));
    if (got5 && ev5) ok('T5: wizard rekey/new-device reattach sends biff (via=rekey)');
    else bad('T5: rekey biff', `reachedMud=${got5} event=${ev5}`);

    // ---- T6: wizard reattach while the MUD sits at its NAME PROMPT → no biff
    const P = crypto.randomBytes(32).toString('hex');
    const p1 = await loginFresh(P, 'wb-user4', 'wb-wiz3', 'WizThree', true); open.push(p1.c);
    if (!p1.inGame) { bad('setup: wizard3 logged in'); return done(); }
    p1.c.send('command', { command: '__nameprompt' }); await sleep(1200);
    close(p1.c); await sleep(800);
    const p2 = await connect(); open.push(p2);
    await authMud(p2, P, 'wb-user4', 'wb-wiz3', 'WizThree', true, { autoReconnect: true });
    await sleep(2000);
    const t6 = p2.text();
    if (!t6.includes('Password:') && !hasBiff(t6) && /Skipped reattach biff for \S+ via=resume attempt=1: name_prompt/.test(slob())) ok('T6: wizard reattach at name prompt sends NO biff');
    else bad('T6: name prompt', `mockSawInputAtPrompt=${t6.includes('Password:')} biffEcho=${hasBiff(t6)}`);

    // ---- T7: name CAPTURED at a real 3K banner, logged in, then dropped back to the
    // name prompt. _actualMudChar stays set and _nameCaptured keeps _atNamePrompt false,
    // so only the "MIP newer than last prompt" proof stops biff being typed as a name.
    p2.send('command', { command: 'wizthree' }); await sleep(600);     // captured as the MUD char
    p2.send('command', { command: 'password' });
    const back = await waitFor(() => p2.text().includes('Welcome back'), 5000);
    await mipFrame(p2);
    p2.send('command', { command: '__nameprompt' }); await sleep(1200);
    close(p2); await sleep(800);
    const p3 = await connect(); open.push(p3);
    const mark7 = slob().length;
    await authMud(p3, P, 'wb-user4', 'wb-wiz3', 'WizThree', true, { autoReconnect: true });
    await sleep(2000);
    const t7 = p3.text();
    const blocked7 = /Skipped reattach biff[^\n]*not_in_game/.test(slob().slice(mark7));
    if (back && !t7.includes('Password:') && !hasBiff(t7) && blocked7) ok('T7: captured-name char back at name prompt → NO biff (not_in_game)');
    else bad('T7: stale _actualMudChar at name prompt', `relogged=${back} mockSawInputAtPrompt=${t7.includes('Password:')} biffEcho=${hasBiff(t7)} blockedNotInGame=${blocked7}`);
  } finally { done(); }

  function done() {
    for (const c of open) close(c);
    try { if (srv) srv.kill('SIGKILL'); } catch (e) {}
    try { if (bridge) bridge.kill('SIGKILL'); } catch (e) {}
    try { mock.server.close(); } catch (e) {}
    for (const e of ['', '-wal', '-shm']) require('fs').rmSync(DB_PATH + e, { force: true });
    console.log(`\n=== Results: ${pass} passed, ${fail} failed ===\n`);
    process.exit(fail > 0 ? 1 : 0);
  }
}
main().catch(e => { console.error('FATAL', e); process.exit(1); });
