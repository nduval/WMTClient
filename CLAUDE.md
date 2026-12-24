# WMT Client - Project Notes

## ⛔ CARDINAL RULES — these override everything else in this file

If any other rule (including Session Resilience below) would mean breaking one
of these, stop and do these first. These are scars from real sessions; see
`memory/feedback_read_full_model_no_tunnel.md` and
`memory/feedback_dont_be_a_goldfish.md`.

### 1. Don't guess — verify with data
- Never state a cause, mechanism, or "it's fixed" as fact unless a log line,
  code line, DB row, or file read backs it. If you're inferring, SAY so —
  then go get the evidence before acting on it.
- Pull the logs / query the DB / read the **deployed** file. A plausible story
  is not evidence.
- Confirm a fix by re-checking real state after deploy (read the deployed file,
  re-query the DB), not by assuming the edit took.

### 2. Scope it fully — no tunnel vision
- Before saying anything is "done," grep for ALL call sites / read + write
  paths / edge cases. State the VERIFIED scope ("done for X and Y; Z pending"),
  never a blanket "done." (The 2026-05-25 char-sync gap and the 2026-06-17
  duplicate-character id-collision were both half-checked scopes.)
- For churn-prone subsystems (reconnect / bridge / resume / DB / auth), read the
  governing whole-system doc FIRST (see the context-loading table below) before
  touching code.
- When updating memory after work, document what was NOT covered as explicitly
  as what was.

### 3. Trace to the FIRST thing that went wrong — then decide
- A mechanism that explains the symptom is not the root cause. Keep asking
  "and why did THAT happen?" until you reach the first broken thing (a code
  defect, an outside system, a bad input), each link backed by a log/code/DB
  line. Fix that link, not a downstream one — if what you'd fix "works 99% of
  the time", keep going up. (2026-12-24: I stopped at a class-stack race; the
  real first link was a long-idle laptop tab losing its cookie.)
- When the evidence points to one right fix, build it — no menus. Ask only for
  a genuine trade-off (e.g. patch vs. structure on churn-prone code) or an
  approval (deploy, destructive, affects other users).
- Memory and these notes say where to look and how Nathan works. They are NOT
  evidence of today's cause — an old bug story that fits is a hypothesis to
  check against today's logs, not an answer.

**Everything below is secondary to these three.**

---

## Working norms (reads & credentials)

- **Routine reads are not permission-gated.** Do SFTP enumeration, log greps, DB
  SELECTs, file inspection, and public-data fetches directly — don't propose them
  first. Ask permission only for writes, deploys, destructive ops, or anything
  that affects other users.
- **Never echo secrets.** With credentials from local files (`sftp.txt`, ssh
  keys, `.pem`), verify with `wc -l <file>` or `test -f <file> && echo present` —
  never print contents. Pass credentials inline to python/ssh without printing.

---

## IMPORTANT: Pre-work Context Loading

The MEMORY.md index is auto-loaded, but the actual content of individual memory
files is NOT — I only have that context if I deliberately read the files BEFORE
making claims or writing code.

**Mandatory reads by work area:**

| If you're going to touch... | Read these first |
|---|---|
| `glitch/server.js` | `memory/regression-checklist.md`, `memory/admin_alias_endpoint.md`, `memory/feedback_db_is_source_of_truth.md` |
| Reconnect / bridge / session / token / resume / persist (in `glitch/server.js` or `glitch/bridge.js`) | `docs/connection-issues/005-resilience-identity-model-and-lockout.md` (READ FIRST — the whole-system model), `memory/bug_bridge_resume_miss_orphan_lockout.md`, plus `docs/connection-issues/001`–`004` |
| ANY login / name-send / password / `session_new` / `pendingReconnect` / login-gate / fallback code (client OR server) | `docs/connection-issues/006-single-login-owner.md` (READ FIRST — inventory of every login sender), `docs/connection-issues/005`, `memory/bug_double_name_send_on_relogin.md`. **If your fix adds another login guard/window/debounce, STOP — that is the 2026-12-15 failure; the fix is ownership (006), not another patch.** |
| `assets/js/app.js` (preferences) | The "Adding a Preference Touches THREE Files" section below |
| Any DB schema or migration claim | `memory/admin_alias_endpoint.md`, `memory/feedback_db_is_source_of_truth.md`, `memory/feedback_use_admin_endpoints_for_user_data.md`, `memory/bug_characters_not_synced_to_lightsail_db.md` |
| A `.tin` file (TinTin++ scripts) | `tintin-reference/parsing.md`, `tintin-reference/README.md`, `memory/feedback_lint_tin_files_via_ttrun.md` |
| New TinTin++ verb handler | `memory/feedback_porting_commands.md`, `memory/feedback_check_callers_first.md` |
| Anything someone reported as a bug | Grep `memory/` for related bug_*.md and feedback_*.md files |

This table is about how to change an area SAFELY. It is not a diagnosis
shortlist: find the cause from today's data first (cardinal rule 3), then read
what governs the code you'll change. Notes go stale — check dates and verify
anything they claim against current code.

**To force a comprehensive context load at session start**: the user can
type "read all relevant memory before starting" and I will do a full
context-loading pass on the listed files before any work.

---

## IMPORTANT: Session Resilience — the big picture (read before ANY reconnect/bridge work)

**STATUS (2026-12-15):** wmt-server restarts/deploys resume live players without
kicking them (bridge keyed by a stable `session.bridgeToken`; gated by
`tests/sandbox/test_bridge_rekey_resume.js`). **OPEN: login has no single owner** —
every attached browser and the server can each type the name/password. Design:
`docs/connection-issues/006-single-login-owner.md`. Full identity model:
`docs/connection-issues/005-resilience-identity-model-and-lockout.md`.

**What it's for:** a player never loses their MUD session from a browser close,
blip, app-switch or **server deploy**. `bridge.js` holds the MUD TCP and is never
restarted; `wmt-server` is disposable and resumes. **The invariant:** at most one
live MUD connection per (user, character), always found by the stable
`bridgeToken`, never the mutable session token. Details and failure history: 005.

**OPEN security item (2026-12-24) in WS auth** — read the LOCAL-ONLY
`docs/security/ws-auth-trust-2026-12-24.md` before touching the `auth` handler.
This repo is PUBLIC: unfixed security findings and their probes stay out of git
(`docs/security/` is in `.git/info/exclude`); describe them in commits only once fixed.

**Rules:**
- Restarting `wmt-server` is normal and doesn't kick players. Never ask about deploy
  timing; someone is always on. If a deploy ever does boot someone, that's a resume
  bug to fix, not a reason to wait. NEVER restart `wmt-bridge` (linkdeath for everyone).
- Login / name-send / password changes: read 005 + 006 first and name them in your
  reply. If the fix is another guard/window/debounce, stop and propose ownership
  instead. Before shipping one, show Nathan the sandbox scenario that proves it.
- Recovery for a stuck char: `GET /sessions` (admin key from the service env) is
  ground truth; any MUD socket not owned by a `/sessions` entry is a provable
  orphan you can `ss -K`. Do NOT guess orphans from TCP byte counters.
- If you change ANY part of this subsystem, update ALL the notes that describe it
  (this section, `docs/connection-issues/*`, `docs/claude-reference/architecture.md`,
  `memory/bug_bridge_resume_miss_orphan_lockout.md`, the MEMORY.md index) so the
  map never contradicts the code.

---

## IMPORTANT: Deploying

Deploy with `python deploy.py auto`: it ships only what changed (IONOS for PHP/JS/CSS,
Lightsail for server.js) and restarts wmt-server only when server.js changed. When work
is approved and done, finishing includes deploying it.

The deploy script **auto-commits tracked changes** before deploying (for easy rollback). Use `--no-commit` to skip. Only tracked files are staged (`git add -u`) — untracked files are never committed automatically, so `git add` new files before deploying.

**Gate once.** Don't pre-run `deploy.py test` when a deploy will follow — the deploy runs the same gate suites. If a full gate did already pass, deploy with `--reuse-gate` [MINUTES, default 30]: it skips the sandbox when the recorded green gate is young enough and every gated file is byte-identical (`.gate_pass.json`). Any edit invalidates it.

**NEVER restart `wmt-bridge`.** Bridge.js holds the raw TCP connections to the MUD for every user. Restarting it causes instant linkdeath for ALL connected players. `deploy.py all` and `deploy.py lightsail` are safe — they only restart `wmt-server` while bridge preserves connections. Do not run `deploy.py bridge`, `systemctl restart wmt-bridge`, or any command that stops/restarts the bridge service unless the user explicitly asks for it.

> Before deploying server.js: a syntax error in a site-wide-included PHP file (e.g. `includes/functions.php`) is a full outage — lint on the sandbox first (`php -l`).

---

## IMPORTANT: Git Security

**NEVER commit sensitive files to git.** The following are in `.gitignore` for a reason:
- `config/sendgrid.php` - Contains API keys
- `sftp.txt`, `ssh_user.txt`, `priv_key.txt`, `github_token.txt` - Credentials

Before running `git add -A` or committing, verify no secrets are being staged.

---

## IMPORTANT: Protected Functionality (DO NOT BREAK)

**Before modifying `server.js` or `app.js`, read `memory/regression-checklist.md` for the full list.** These behaviors have been tested and confirmed working. Any change that touches these areas MUST be verified against the checklist.

Critical behaviors (summary — see checklist for details):
1. **Sequential #var/#math in alias chains** — `serverProcessInlineCommand()` runs DURING `expandCommandWithAliases`, not after. `#var x 1;dostep$x` must see updated `$x`.
2. **Variable sync race protection** — `set_variables` handler merges with 2s timestamp window. Server-modified vars (`_varServerModified`) are NOT overwritten by stale client sync.
3. **#class {name} {read}** loads ALL items — update paths in `cmdAlias`/`cmdGag`/`cmdHighlight`/`cmdSubstitute`/`cmdTicker` reassign `class` when `currentScriptClass` is set.
4. **Bulk loading defers saves** — `_bulkLoading` flag prevents 450+ HTTP requests during `#read`.
5. **`!command` passes through to MUD** — NOT intercepted. 3K uses `!` for background execution.
6. **Trigger execution sends movement** — `expandCommandWithAliases` in trigger forEach fully expands alias chains (secwalk→secstepN→direction+kill) in one synchronous pass.

**When in doubt, run the gate.** After a deploy, `secon` on Beowulf stepping through rooms is a smoke test for the command pipeline only. It says nothing about login/resume.

---

## IMPORTANT: Adding a Preference Touches THREE Files

When adding a new preference (settings toggle, dropdown, slider, etc.), updates are required in **all three** of these places or the value won't persist:

1. **`assets/js/app.js`** — UI markup in the settings panel render code AND read the value into `this.preferences` inside `savePreferences()`.
2. **`api/preferences.php`** — add a validation block in `case 'save'`. This is a **default-deny whitelist**: fields not listed here are silently dropped before being saved to the DB. Easy to forget; symptom is "I toggle it, click save, reload, and it's back to default."
3. **`glitch/server.js`** (only if server-side behavior cares) — handle the field on the relevant WS message (`set_discord_prefs`, etc.).

If a user reports "this new toggle doesn't save," the cause is almost always missing step 2.

> Preferences are now **DB-only** (no JSON) — load via `/admin/preferences`, save via `/data-sync`. ChatMon channel settings and mip_conditions both live in the prefs blob. See `memory/bug_channel_name_space_stripped.md`.

---

## IMPORTANT: Maintaining Documentation

**After solving any significant bug or discovering important technical details, update the appropriate file:**
- General bugs/fixes → `docs/claude-reference/troubleshooting.md`
- TinTin++ commands/patterns → `docs/claude-reference/tintin-reference.md`
- Protocol details (MIP, TCP, ANSI) → `docs/claude-reference/protocols.md`
- Architecture changes → `docs/claude-reference/architecture.md`

These files are NOT auto-loaded to save context. Read them on-demand when working on related topics.

---

## Reference (read on demand — NOT auto-loaded)

Project reference detail lives in `docs/claude-reference/` to keep this file focused:

| File | Contents |
|------|----------|
| `project-reference.md` | Dev environments, deploy commands, architecture overview, key directories, TinTin++ support, storage limits, quick troubleshooting |
| `tintin-reference.md` | TinTin++ patterns, wildcards, all command references |
| `troubleshooting.md` | Common issues and solutions |
| `protocols.md` | MIP, TCP packet handling, ANSI colors, telnet |
| `architecture.md` | Session persistence, triggers, multi-server, mobile UI |

**Investigating anything a player saw:** start with `python tools/timeline.py <char> <startUTC> <endUTC>` —
one UTC-ordered view of the char's JSONL + wmt-server journal + IONOS auth.log.
