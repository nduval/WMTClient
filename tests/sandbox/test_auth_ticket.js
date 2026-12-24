/**
 * SIGNED AUTH TICKET — phase 1 (observe only), 2026-12-24.
 *
 * app.php signs {token,userId,characterId,isWizard,issuedAt} with the shared
 * admin key (WMT_CONFIG.wsTicket); the browser sends it in `auth`; wmt-server
 * verifies it locally (verifyWsTicket) and logs AUTH_TICKET status=... .
 * Phase 1 must NOT change who gets in: every connection is still accepted.
 *
 *   T1  a ticket made by app.php's own PHP code → status=ok
 *   T2  no ticket (old cached page) → status=missing, connection still works
 *   T3  tampered signature → status=invalid, connection still works
 *   T4  valid ticket for a different user/char → status=mismatch
 *   T5  ticket older than 30 days → status=expired
 *   T6  app.php still lints and still emits wsTicket into WMT_CONFIG
 * Run: sudo -n node test_auth_ticket.js
 */
const http = require('http');
const fs = require('fs');
const crypto = require('crypto');
const { spawn, execFileSync } = require('child_process');
const WebSocket = require('ws');

const SERVER_JS = process.env.SERVER_JS || '/opt/wmt/server.js';
const PHP_SRC = process.env.PHP_SRC || '/opt/wmt/phpsrc';
const ADMIN_KEY = 'test-admin-key-ticket';
const PORT = 3995;
const DB_PATH = `/tmp/wmt_ticket_${process.pid}.db`;
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
let pass = 0, fail = 0;
const check = (n, c, m) => { if (c) { pass++; console.log('  PASS: ' + n); } else { fail++; console.log('  FAIL: ' + n + (m ? ' — ' + m : '')); } };
const hex = (n) => crypto.randomBytes(n).toString('hex');

// Mint a ticket with app.php's exact PHP lines (copied from the staged app.php).
function phpTicket(token, uid, cid, wiz, issuedAt) {
  const src = fs.readFileSync(`${PHP_SRC}/app.php`, 'utf8');
  const m = /\$ticketPayload = [^\n]+\n\s*\$b64url = [^\n]+\n\s*\$wsTicket = [^\n]+/.exec(src);
  if (!m) throw new Error('ticket code not found in app.php');
  const code = `define('RENDER_ADMIN_KEY', '${ADMIN_KEY}'); $wsToken='${token}'; $userId='${uid}'; $characterId='${cid}'; $isWizard=${wiz ? 'true' : 'false'};`
    + m[0].replace('(string)time()', `'${issuedAt}'`) + ' echo $wsTicket;';
  return execFileSync('php', ['-r', code]).toString().trim();
}

function startMock() {
  const server = http.createServer((req, res) => { req.on('data', () => {}); req.on('end', () => { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ success: true, sessions: [], password: '' })); }); });
  return new Promise(r => server.listen(0, '127.0.0.1', () => r({ server, port: server.address().port })));
}
function connect() {
  return new Promise((res, rej) => {
    const ws = new WebSocket(`ws://localhost:${PORT}`);
    const c = { ws, raw: [] };
    ws.on('message', r => c.raw.push(r.toString()));
    ws.on('open', () => res(c)); ws.on('error', rej); setTimeout(() => rej(new Error('connect timeout')), 5000);
  });
}

async function main() {
  console.log('=== AuthTicket ===');
  const now = Math.floor(Date.now() / 1000);
  let srv, mock;
  const log = [];
  try {
    const appPhp = `${PHP_SRC}/app.php`;
    let lintOk = false;
    try { lintOk = /No syntax errors/.test(execFileSync('php', ['-l', appPhp]).toString()); } catch (e) {}
    const emits = /wsTicket: '<\?= \$wsTicket \?>'/.test(fs.readFileSync(appPhp, 'utf8'));
    check('T6: app.php lints and emits wsTicket into WMT_CONFIG', lintOk && emits, `lint=${lintOk} emits=${emits}`);

    fs.copyFileSync('/opt/wmt/wmt.db', DB_PATH);
    mock = await startMock();
    srv = spawn('node', [SERVER_JS], { cwd: '/opt/wmt', env: { ...process.env, PORT: String(PORT), ADMIN_KEY,
      PHP_SESSIONS_URL: `http://127.0.0.1:${mock.port}/persistent_sessions.php`, WMT_DB_PATH: DB_PATH,
      MUD_HOST: 'localhost', MUD_PORT: '4000', NODE_ENV: 'production' } });
    srv.stdout.on('data', d => log.push(d.toString())); srv.stderr.on('data', d => log.push(d.toString()));
    await sleep(2500);

    async function tryAuth(label, ticketFor) {
      const token = hex(32), uid = hex(16), cid = hex(16);
      const ticket = ticketFor(token, uid, cid);
      const c = await connect();
      const before = log.join('').length;
      c.ws.send(JSON.stringify({ type: 'auth', token, ticket, userId: uid, characterId: cid, characterName: 'Tk' + label, packetPatch: 0 }));
      await sleep(900);
      const got = log.join('').slice(before);
      const m = /AUTH_TICKET[^\n]*status[=:]\s*"?(\w+)/.exec(got);
      const accepted = c.ws.readyState === WebSocket.OPEN && !/Invalid auth token|Must authenticate/.test(c.raw.join(''));
      c.ws.close();
      return { status: m && m[1], accepted };
    }

    let r = await tryAuth('1', (t, u, c) => phpTicket(t, u, c, false, now));
    check('T1: PHP-minted ticket → status=ok, accepted', r.status === 'ok' && r.accepted, JSON.stringify(r));
    r = await tryAuth('2', () => undefined);
    check('T2: no ticket → status=missing, still accepted', r.status === 'missing' && r.accepted, JSON.stringify(r));
    r = await tryAuth('3', (t, u, c) => { const k = phpTicket(t, u, c, false, now); return k.slice(0, -4) + (k.endsWith('AAAA') ? 'BBBB' : 'AAAA'); });
    check('T3: tampered signature → status=invalid, still accepted', r.status === 'invalid' && r.accepted, JSON.stringify(r));
    r = await tryAuth('4', (t) => phpTicket(t, hex(16), hex(16), false, now));
    check('T4: ticket for another user/char → status=mismatch', r.status === 'mismatch' && r.accepted, JSON.stringify(r));
    r = await tryAuth('5', (t, u, c) => phpTicket(t, u, c, false, now - 31 * 24 * 3600));
    check('T5: ticket older than 30 days → status=expired', r.status === 'expired' && r.accepted, JSON.stringify(r));
  } catch (e) {
    check('harness', false, e.stack || e.message);
  } finally {
    try { srv && srv.kill(); mock && mock.server.close(); } catch (e) {}
    try { fs.unlinkSync(DB_PATH); } catch (e) {}
  }
  console.log(`\nResults: ${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
}
main();
