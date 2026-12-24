/**
 * MIP spec conformance + game room numbers (2026-12-24).
 * Source: https://3k.org/resources/mip-reference/ — checked against live 3K frames that day.
 *
 * The mock MUD writes exact bytes (__miphex), so frames carry real byte lengths:
 *   F1  `^^` in a field is a typed `~` (live: "bastards^^!" on Flappers)
 *   F2  an element over 999 bytes (4-digit length) is parsed, not shown as text
 *   F3  lengths are BYTES: a 3-byte char (║) then a second frame with no linefeed —
 *       both parse, nothing leaks
 *   F4  a raw Latin-1 byte (decoded as U+FFFD) counts as 1 byte (live: Kedrimond's tell)
 *   F5  BBC is the 3Scapes mercenary, not the HP label (live: "Folgen" set HP label)
 *   F6  BCA experience is stored (xp, level)
 *   F7  BAH sets the game room number and the current room name
 *   F8  DDD exits sent as one space-separated field are split
 *   F9  DDD with no BAH before it drops the stale room number
 *   F10 map: two confident entries bind game id → map vnum; a bound id then places
 *       the player even when the reckoner couldn't (name no longer matches)
 *   F11 every seen game room is recorded with a count
 *   F12 room-to-room moves are recorded: an alias that sends `n` records cmd `n`
 *       (the command that reached the game), a move with no command records cmd ''
 * Run: sudo -n node test_mip_spec.js     (SERVER_JS=... to run against another build)
 */
const fs = require('fs');
const http = require('http');
const crypto = require('crypto');
const { spawn } = require('child_process');
const WebSocket = require('ws');
const Database = require('/opt/wmt/node_modules/better-sqlite3');

const SERVER_JS = process.env.SERVER_JS || '/opt/wmt/server.js';
const ADMIN_KEY = 'test-admin-key-mipspec';
const PORT = 3987;
const DB_PATH = `/tmp/wmt_mipspec_${process.pid}.db`;
const MAP_USER = 'bd035a266e8aa6c77e69d950ba0120c0';   // MAP_ENABLED_USERS (map dev gate)
const MIPID = '12345';
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
let pass = 0, fail = 0;
const check = (n, c, m) => { if (c) { pass++; console.log('  PASS: ' + n); } else { fail++; console.log('  FAIL: ' + n + (m ? ' — ' + m : '')); } };
async function waitFor(pred, ms = 4000, step = 100) { const s = Date.now(); while (Date.now() - s < ms) { if (pred()) return true; await sleep(step); } return false; }

// One MIP frame as bytes: #K%<id><len><code><data>, len = bytes of code + data.
function frame(code, data, { lf = true } = {}) {
  const body = Buffer.concat([Buffer.from(code, 'latin1'), Buffer.isBuffer(data) ? data : Buffer.from(data, 'utf8')]);
  const len = String(body.length).padStart(3, '0');
  return Buffer.concat([Buffer.from(`#K%${MIPID}${len}`, 'latin1'), body, Buffer.from(lf ? '\r\n' : '', 'latin1')]);
}

function startMock() {
  const server = http.createServer((req, res) => { req.on('data', () => {}); req.on('end', () => { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ success: true, sessions: [], password: '' })); }); });
  return new Promise(r => server.listen(0, '127.0.0.1', () => r({ server, port: server.address().port })));
}
function connect() {
  return new Promise((res, rej) => {
    const ws = new WebSocket(`ws://localhost:${PORT}`);
    const msgs = [];
    ws.on('message', r => { try { msgs.push(JSON.parse(r.toString())); } catch (e) {} });
    ws.on('open', () => res({ ws, msgs, send: (type, d = {}) => ws.send(JSON.stringify({ type, ...d })) }));
    ws.on('error', rej); setTimeout(() => rej(new Error('connect timeout')), 5000);
  });
}

async function main() {
  console.log('=== MipSpec ===');
  let srv, mock, c;
  const log = [];
  try {
    fs.copyFileSync('/opt/wmt/wmt.db', DB_PATH);
    // Two map rooms with names no other map room has (reckoner snaps on those).
    const map = new Database('/opt/wmt/3k_map.db', { readonly: true });
    const uniq = map.prepare(`SELECT vnum, name FROM rooms WHERE name IN (SELECT name FROM rooms GROUP BY name HAVING COUNT(*) = 1) AND name GLOB '[A-Z]*' AND name NOT LIKE '%(%' LIMIT 2`).all();
    map.close();
    if (uniq.length < 2) throw new Error('need 2 unique-name map rooms');

    mock = await startMock();
    srv = spawn('node', [SERVER_JS], { cwd: '/opt/wmt', env: { ...process.env, PORT: String(PORT), ADMIN_KEY,
      PHP_SESSIONS_URL: `http://127.0.0.1:${mock.port}/persistent_sessions.php`, WMT_DB_PATH: DB_PATH,
      MUD_HOST: 'localhost', MUD_PORT: '4000', NODE_ENV: 'production' } });
    srv.stdout.on('data', d => log.push(d.toString())); srv.stderr.on('data', d => log.push(d.toString()));
    await sleep(2500);

    c = await connect();
    c.send('auth', { token: crypto.randomBytes(32).toString('hex'), userId: MAP_USER, characterId: crypto.randomBytes(16).toString('hex'), characterName: 'MipSpec', packetPatch: 0 });
    await sleep(600); c.send('set_server', { host: 'localhost', port: 4000 });
    await sleep(400); c.send('set_aliases', { aliases: [] }); c.send('set_triggers', { triggers: [] }); c.send('set_variables', { variables: {} }); c.send('set_functions', { functions: {} });
    await sleep(1200);
    c.send('command', { command: 'MipSpec' }); await sleep(500);
    c.send('command', { command: 'pw' }); await sleep(1200);
    c.send('set_mip', { enabled: true, mipId: MIPID });
    await sleep(300);

    const emit = async (buf, wait = 700) => { c.send('command', { command: '__miphex ' + buf.toString('hex') }); await sleep(wait); };
    const stats = () => { const s = c.msgs.filter(m => m.type === 'mip_stats'); return s.length ? s[s.length - 1].stats : {}; };
    const chats = () => c.msgs.filter(m => m.type === 'mip_chat');
    const leaked = () => c.msgs.filter(m => m.type === 'mud' && /#K%|K%12345|\d{5}\d{3,}[A-I]{3}/.test(String(m.line || '')));

    // F1
    await emit(frame('CAA', 'flapchat~Flappers~Fluffy~Fluffy flaps : you heathens^^!'));
    const f1 = chats().find(m => /heathens/.test(m.rawText || ''));
    check('F1: ^^ in a field becomes ~', f1 && /heathens~!/.test(f1.rawText) && !/\^\^/.test(f1.rawText), f1 && f1.rawText);

    // F2
    const longText = 'Borin: ' + 'x'.repeat(1100) + ' END';
    await emit(frame('CAA', 'ooc~OOC~Borin~[ooc] ' + longText), 1000);
    const f2 = chats().find(m => /END/.test(m.rawText || ''));
    check('F2: element over 999 bytes (4-digit length) parses', f2 && f2.rawText.includes('x'.repeat(1100) + ' END') && leaked().length === 0,
      `chat=${!!f2} leaked=${leaked().length}`);

    // F3
    await emit(Buffer.concat([frame('CAA', 'hm~High Mortal~Sally~Sally: box ║ end', { lf: false }), frame('DDD', 'n~s')]));
    const f3 = chats().find(m => /box/.test(m.rawText || ''));
    check('F3: byte lengths — multi-byte char then a second frame on the same line', f3 && /box ║ end$/.test(f3.rawText) && stats().exits === 'n, s' && leaked().length === 0,
      `text=${f3 && JSON.stringify(f3.rawText)} exits=${stats().exits} leaked=${leaked().length}`);

    // F4
    await emit(Buffer.concat([frame('BAB', Buffer.from('~Kedrimond~God Jul p\xe9re', 'latin1'), { lf: false }), frame('DDD', 'e~w')]), 900);
    check('F4: raw Latin-1 byte counts as one byte (next frame still parses)', stats().exits === 'e, w' && leaked().length === 0,
      `exits=${stats().exits} leaked=${leaked().length}`);

    // F5
    await emit(frame('BBC', '23250~23250~4078~4078~2032~2032~Folgen~0~26~20~77~24803~8030~2~300~500~10~Edged~1~50000~1200~None~~'));
    const s5 = stats();
    check('F5: BBC is the mercenary, HP label untouched', s5.hp && s5.hp.label === 'HP' && s5.merc && s5.merc.name === 'Folgen' && s5.merc.hp === 23250,
      JSON.stringify({ label: s5.hp && s5.hp.label, merc: s5.merc }));

    // F6
    await emit(frame('BCA', '50263559962624~35376133701632~53064200552448~145'));
    const s6 = stats().xp || {};
    check('F6: BCA experience stored', s6.xp === 50263559962624 && s6.level === 145 && s6.nextLevel === 53064200552448, JSON.stringify(s6));

    // F7 + F8
    await emit(Buffer.concat([frame('BAH', '31161~Section 28 (d,n,u)'), frame('DDD', 'd n u')]));
    const s7 = stats();
    check('F7: BAH sets game room number and room name', s7.gameRoomId === 31161 && s7.room === 'Section 28', JSON.stringify({ id: s7.gameRoomId, room: s7.room }));
    check('F8: space-separated exits in one field are split', s7.exits === 'd, n, u', s7.exits);

    // F9
    await emit(frame('DDD', 'd~n~u'));
    check('F9: exits with no BAH before them drop the room number', stats().gameRoomId == null, String(stats().gameRoomId));

    // F10 — bind by two confident entries, then use the binding
    const [A, B] = uniq;
    const enter = async (id, name) => emit(Buffer.concat([frame('BAH', `${id}~${name} (n)`), frame('DDD', 'n')]), 800);
    await enter(70001, A.name);
    await enter(70002, B.name);
    await enter(70001, A.name);
    const db = new Database(DB_PATH, { readonly: true });
    const rowA = db.prepare("SELECT * FROM map_game_rooms WHERE game='3k' AND game_id=70001").get() || {};
    const rowB = db.prepare("SELECT * FROM map_game_rooms WHERE game='3k' AND game_id=70002").get() || {};
    await enter(70002, B.name);                       // step away (same room isn't re-sent)
    const before = c.msgs.length;
    await enter(70001, 'A Room Name Nobody Has');
    const ctx = c.msgs.slice(before).filter(m => m.type === 'map_context').pop();
    check('F10: two entries bind id→vnum; one entry does not; bound id places the player', rowA.vnum === A.vnum && !rowB.vnum && rowB.cand_vnum === B.vnum && ctx && ctx.currentVnum === A.vnum,
      JSON.stringify({ A: [A.vnum, rowA.vnum, rowA.vnum_source], B: [rowB.vnum, rowB.cand_vnum, rowB.cand_hits], ctx: ctx && ctx.currentVnum }));

    // F11
    const r31161 = db.prepare("SELECT * FROM map_game_rooms WHERE game='3k' AND game_id=31161").get() || {};
    check('F11: seen rooms recorded with counts', r31161.short === 'Section 28 (d,n,u)' && r31161.seen === 1 && rowA.seen === 2,
      JSON.stringify({ short: r31161.short, seen: r31161.seen, aSeen: rowA.seen }));
    db.close();

    // F12 — moves between numbered rooms, via an alias and with no command
    c.send('set_aliases', { aliases: [{ id: 'gn1', pattern: 'gonorth', replacement: 'n', enabled: true, class: '' }] });
    await sleep(400);
    await emit(Buffer.concat([frame('BAH', '80001~Room One (n)'), frame('DDD', 'n')]));
    c.send('command', { command: 'gonorth' }); await sleep(500);
    await emit(Buffer.concat([frame('BAH', '80002~Room Two (n,s)'), frame('DDD', 'n~s')]));
    await emit(Buffer.concat([frame('BAH', '80003~Room Three (s)'), frame('DDD', 's')]));
    const db2 = new Database(DB_PATH, { readonly: true });
    const edges = db2.prepare("SELECT from_id, to_id, cmd, seen FROM map_game_exits WHERE game='3k' AND from_id >= 80001 ORDER BY from_id").all();
    const cols = db2.prepare("PRAGMA table_info(map_game_exits)").all().map(r => r.name);
    db2.close();
    const e12 = edges.find(e => e.from_id === 80001 && e.to_id === 80002);
    const e23 = edges.find(e => e.from_id === 80002 && e.to_id === 80003);
    check('F12: moves recorded — alias → cmd n, no command → cmd "", no player stored',
      e12 && e12.cmd === 'n' && e23 && e23.cmd === '' && edges.length === 2 && !cols.some(n => /user|char/.test(n)),
      JSON.stringify({ edges, cols }));
  } catch (e) {
    check('harness', false, e.stack || e.message);
  } finally {
    try { c && c.ws.close(); srv && srv.kill(); mock && mock.server.close(); } catch (e) {}
    try { fs.unlinkSync(DB_PATH); } catch (e) {}
    if (fail && process.env.VERBOSE) console.log(log.join('').slice(-3000));
  }
  console.log(`\nResults: ${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
}
main();
