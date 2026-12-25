/**
 * Session-file prune suite (2026-12-24) — pruneSessionFilesDaily() in includes/functions.php.
 *
 * data/sessions on IONOS never shrank (30,153 files back to 2026-02-16): PHP's GC
 * doesn't run there. The daily prune deletes sess_* files untouched for
 * SESSION_LIFETIME + 1 day. Runs the REAL includes/ + config/ (staged by deploy.py
 * at /opt/wmt/phpsrc) under php CLI against a throwaway data dir.
 *
 *   S1 a sess_ file older than the cutoff is deleted
 *   S2 a sess_ file just inside the lifetime (7.5 days) is kept
 *   S3 a fresh sess_ file is kept
 *   S4 an old file NOT named sess_* is kept (only session files are touched)
 *   S5 the run is logged to auth.log with the count
 *   S6 a second call the same day is a no-op (marker): a new old file survives
 *   S7 a real login session (php -S) still authenticates after a prune
 *
 * Run: node test_session_prune.js   (ignores any ws:// arg the gate passes)
 */
const fs = require('fs');
const http = require('http');
const { spawn, execSync } = require('child_process');

const PHP_SRC = process.env.PHP_SRC || '/opt/wmt/phpsrc';
const PORT = parseInt(process.env.PHP_TEST_PORT || '8097', 10);
const ROOT = `/tmp/wmt_sessprune_${process.pid}`;
const SESS = `${ROOT}/data/sessions`;
const DAY = 86400;

let pass = 0, fail = 0;
const ok = (n) => { pass++; console.log('  PASS: ' + n); };
const bad = (n, m) => { fail++; console.log('  FAIL: ' + n + (m ? ' — ' + m : '')); };
const check = (c, n, m) => (c ? ok(n) : bad(n, m));
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

function mk(name, ageDays) {
  const p = `${SESS}/${name}`;
  fs.writeFileSync(p, 'user_id|s:4:"test";');
  const t = (Date.now() / 1000) - ageDays * DAY;
  fs.utimesSync(p, t, t);
  return p;
}
const runPrune = () => execSync(
  `php -r 'require "${ROOT}/includes/functions.php"; pruneSessionFilesDaily();'`,
  { cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'] }).toString();

function req(path, { method = 'GET', body = null, cookie = '' } = {}) {
  return new Promise((resolve) => {
    const headers = { 'Content-Type': 'application/json' };
    if (cookie) headers.Cookie = cookie;
    const r = http.request({ host: '127.0.0.1', port: PORT, path, method, headers }, (res) => {
      let d = ''; res.on('data', c => d += c); res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: d }));
    });
    r.on('error', () => resolve({ status: 0, headers: {}, body: '' }));
    if (body) r.write(JSON.stringify(body));
    r.end();
  });
}

(async () => {
  console.log('=== SessionPrune ===');
  execSync(`rm -rf ${ROOT} && mkdir -p ${ROOT}`);
  for (const d of ['includes', 'config', 'api']) execSync(`cp -r ${PHP_SRC}/${d} ${ROOT}/${d}`);
  execSync(`chmod -R u+w ${ROOT}`);
  execSync(`rm -f ${ROOT}/config/render_admin_key.php`);
  execSync(`mkdir -p ${ROOT}/data/users ${ROOT}/data/logs ${SESS}`);

  const old = mk('sess_oldoldold', 10);
  const edge = mk('sess_edgeedge', 7.5);
  const fresh = mk('sess_freshfresh', 0.01);
  const other = mk('notasession.txt', 30);

  try { runPrune(); } catch (e) { bad('prune ran', String(e.stderr || e.message)); }
  check(!fs.existsSync(old), 'S1 10-day-old session file deleted');
  check(fs.existsSync(edge), 'S2 7.5-day-old session file kept');
  check(fs.existsSync(fresh), 'S3 fresh session file kept');
  check(fs.existsSync(other), 'S4 non-session file kept');
  const log = fs.existsSync(`${ROOT}/data/logs/auth.log`) ? fs.readFileSync(`${ROOT}/data/logs/auth.log`, 'utf8') : '';
  check(/session files PRUNED: 1 /.test(log), 'S5 prune logged with count', log.slice(-200));

  const old2 = mk('sess_secondold', 10);
  try { runPrune(); } catch (e) { bad('second prune ran', String(e.stderr || e.message)); }
  check(fs.existsSync(old2), 'S6 second run same day is a no-op (marker)');

  // S7: a real login session survives a prune (clear the marker so the prune actually runs).
  const hash = execSync(`php -r 'echo password_hash("testpass123", PASSWORD_DEFAULT);'`).toString().trim();
  fs.writeFileSync(`${ROOT}/data/users/users_index.json`,
    JSON.stringify([{ id: 'harness1', username: 'harnessuser', password: hash, email: 'h@test.local' }]));
  let srv;
  try {
    try { execSync(`pkill -f "php -S 127.0.0.1:${PORT}"`); } catch (e) {}
    srv = spawn('php', ['-S', `127.0.0.1:${PORT}`, '-t', ROOT], { stdio: 'ignore' });
    await sleep(800);
    const login = await req('/api/auth.php?action=login', { method: 'POST', body: { username: 'harnessuser', password: 'testpass123' } });
    const m = (login.headers['set-cookie'] || []).map(c => /^(wmt_session=[^;]+)/.exec(c)).find(Boolean);
    if (!m) { bad('S7 login for prune check', `status ${login.status} ${login.body.slice(0, 160)}`); }
    else {
      fs.rmSync(`${ROOT}/data/logs/.sessions_prune_day`, { force: true });
      mk('sess_thirdold', 10);
      runPrune();
      const chk = await req('/api/auth.php?action=check', { cookie: m[1] });
      check(/"logged_in":\s*true/.test(chk.body) && !fs.existsSync(`${SESS}/sess_thirdold`),
        'S7 live login still authenticates after a prune', chk.body.slice(0, 160));
    }
  } finally {
    if (srv) srv.kill();
  }

  try { execSync(`rm -rf ${ROOT}`); } catch (e) {}
  console.log(`\nSessionPrune: ${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})();
