/**
 * #read resilience test (client-side) — 2026-12-12.
 * Nathan at work: red "Failed to read script X" lines that only a hard refresh cleared.
 * The web host's login log shows NO auth denials on his sessions, so these were
 * transient fetch failures (network blip / 429 / 5xx / HTML error page).
 *
 *   R1  a transient failure (network error, then 503) is RETRIED and the script loads
 *   R2  three failures → one red line WITH a reason and a one-click Retry action that
 *       re-runs the top-level script
 *   R4  a 401 while the web login is ALIVE (request lost its cookie — the `_sm_byp`
 *       case in auth.log) is retried, never logs out, and reports CLIENT_REPORT
 *   R5  a 401 with the login really dead: no auto-logout, error + Reload button
 *   R6  page load: a failed trigger list no longer aborts the rest (aliases still
 *       load) and shows an error with Reload (was silent)
 *   R3  a nested #read that fails before loading must NOT pop the parent off the read
 *       stack (it used to → the rest of the parent ran unbatched: hundreds of saves)
 *
 * Loads the REAL assets/js/app.js into a vm (like test_login_conflict).
 * Negative control: on the pre-fix app.js R1/R2/R3 fail.
 * Run: node test_read_retry.js [/path/to/app.js]
 */
const fs = require('fs');
const vm = require('vm');
const args = process.argv.slice(2).filter(a => !a.startsWith('ws'));   // gate passes the ws URL first
const APP_JS = args[0] || '/opt/wmt/assets/js/app.js';

let pass = 0, fail = 0;
const check = (n, c, why) => { if (c) { pass++; console.log('  PASS: ' + n); } else { fail++; console.log('  FAIL: ' + n + (why ? ' — ' + why : '')); } };

function load(fetchImpl) {
  const noop = () => {};
  const sandbox = {
    document: { addEventListener: noop, getElementById: () => null, querySelector: () => null, createElement: () => ({}), body: {} },
    window: { location: { hostname: 'localhost', search: '' }, addEventListener: noop, WMT_CONFIG: {} },
    navigator: { userAgent: 'test' }, localStorage: { getItem: () => null, setItem: noop, removeItem: noop },
    WebSocket: function () {}, fetch: fetchImpl,
    setTimeout: (fn) => { Promise.resolve().then(fn); return 0; }, clearTimeout: noop, setInterval: () => 0, clearInterval: noop,
    console: { log: noop, error: noop, warn: noop }, JSON, Date, Math, Promise,
  };
  vm.createContext(sandbox);
  const W = vm.runInContext('(function(){\n' + fs.readFileSync(APP_JS, 'utf8') + '\nreturn WMTClient;\n})()', sandbox);
  const c = Object.create(W.prototype);
  c.out = [];
  c.appendOutput = (text, type, options) => c.out.push({ text, type, options: options || {} });
  c.apiUrl = (u) => u;
  c.syncCharacterSession = async () => {};
  c.logouts = 0; c.logout = () => { c.logouts++; };
  c.executeTinTinLine = async (line) => { c.ran.push(line); const m = line.match(/^#read\s+(\S+)/i); if (m) await c.cmdRead([m[1]]); };
  c.ran = [];
  c.preprocessScript = (t) => t;
  c.saveTriggers = async () => {}; c.saveAliases = async () => {}; c.saveTickers = async () => {};
  c.sendFilteredTriggersAndAliases = noop;
  c.triggers = []; c.aliases = [];
  return c;
}
const okRes = (content) => ({ status: 200, json: async () => ({ success: true, content }) });

(async () => {
  console.log('=== ReadRetry ===');

  // R1
  let calls = 0;
  let c = load(async () => { calls++; if (calls === 1) throw new Error('Failed to fetch'); if (calls === 2) return { status: 503, json: async () => { throw new Error('html'); } }; return okRes('#alias {a} {b}'); });
  await c.cmdRead(['startup']);
  check('R1: transient failures retried, script loaded', calls === 3 && c.ran.includes('#alias {a} {b}') && !c.out.some(o => o.type === 'error'),
    `calls=${calls} ran=${c.ran.length} errors=${c.out.filter(o => o.type === 'error').map(o => o.text).join(' / ')}`);

  // R2
  calls = 0;
  c = load(async () => { calls++; return { status: 429, json: async () => ({}) }; });
  await c.cmdRead(['startup']);
  const errs = c.out.filter(o => o.type === 'error');
  const acts = (errs[0] && (errs[0].options.actions || (errs[0].options.action ? [errs[0].options.action] : []))) || [];
  const act = acts.find(a => /startup/.test(a.label || ''));
  check('R2: after 3 tries, one error with a reason + Retry action', calls >= 3 && errs.length === 1 && /429|busy/.test(errs[0].text) && act && typeof act.run === 'function' && /startup/.test(act.label || ''),
    `calls=${calls} errors=${errs.map(o => o.text).join(' / ')} action=${!!act}`);

  // R3: parent startup.tin reads a nested file that fails at fetch; the parent must
  // stay in bulk/silent mode for its remaining lines.
  let modeAfter = null;
  c = load(async (url) => {
    if (/startup/.test(url)) return okRes('#read bad\n#alias {x} {y}');
    throw new Error('Failed to fetch');   // network error → the catch path that popped the parent
  });
  const origExec = c.executeTinTinLine;
  c.executeTinTinLine = async (line) => { if (/^#alias \{x\}/.test(line)) modeAfter = { bulk: c._bulkLoading, stack: [...c._readStack] }; return origExec(line); };
  await c.cmdRead(['startup']);
  check('R3: failed nested read keeps the parent in bulk mode', modeAfter && modeAfter.bulk === true && modeAfter.stack.includes('startup.tin'),
    JSON.stringify(modeAfter));

  // R4
  let checks = [];
  calls = 0;
  c = load(async (url) => {
    if (/auth\.php\?action=check/.test(url)) { checks.push(url); return { status: 200, json: async () => ({ success: true, logged_in: true }) }; }
    calls++;
    if (calls === 1) return { status: 401, json: async () => ({ success: false, error: 'Authentication required' }) };
    return okRes('#alias {r4} {ok}');
  });
  await c.cmdRead(['startup']);
  check('R4: 401 with live login → retried, loaded, no logout, reported', c.ran.includes('#alias {r4} {ok}') && c.logouts === 0 && checks.some(u => /client_report=http_401/.test(u)),
    `ran=${c.ran.length} logouts=${c.logouts} checks=${checks.length}`);

  // R5
  checks = [];
  c = load(async (url) => {
    if (/auth\.php\?action=check/.test(url)) { checks.push(url); return { status: 200, json: async () => ({ success: true, logged_in: false }) }; }
    return { status: 401, json: async () => ({ success: false, error: 'Authentication required' }) };
  });
  await c.cmdRead(['startup']);
  const e5 = c.out.filter(o => o.type === 'error');
  const a5 = (e5[0] && e5[0].options.actions) || [];
  check('R5: dead login → no auto-logout, error with Reload button', c.logouts === 0 && e5.length === 1 && /expired/.test(e5[0].text) && a5.some(a => /Reload/.test(a.label)),
    `logouts=${c.logouts} errors=${e5.map(o => o.text).join(' / ')} actions=${a5.map(a => a.label)}`);

  // R6
  c = load(async (url) => {
    if (/triggers\.php/.test(url)) return { status: 200, json: async () => { throw new SyntaxError('Unexpected token <'); } };
    if (/aliases\.php/.test(url)) return { status: 200, json: async () => ({ success: true, aliases: [{ pattern: 'r6', matchType: 'exact' }] }) };
    if (/auth\.php/.test(url)) return { status: 200, json: async () => ({ success: true, logged_in: true }) };
    return { status: 200, json: async () => ({ success: true }) };
  });
  c.aliases = [];
  try { await c.loadSettings(); } catch (e) {}
  const e6 = c.out.filter(o => o.type === 'error' && /Couldn't load your triggers/.test(o.text));
  check('R6: failed trigger list → aliases still load + visible error with Reload', c.aliases.length === 1 && e6.length === 1 && (e6[0].options.actions || []).some(a => /Reload/.test(a.label)),
    `aliases=${c.aliases.length} errors=${c.out.filter(o => o.type === 'error').map(o => o.text).join(' / ')}`);

  console.log(`\n=== Results: ${pass} passed, ${fail} failed ===\n`);
  process.exit(fail > 0 ? 1 : 0);
})().catch(e => { console.error('FATAL', e); process.exit(1); });
