# Guidance audit — CLAUDE.md + memory (2026-12-15)

**Status: PROPOSAL for Nathan's review. Nothing in CLAUDE.md or memory has been changed.**

Scope read in full: `CLAUDE.md`; `memory/MEMORY.md` (138 lines); all 41 `feedback_*.md`
files (4 of them are not linked from the index at all). Sampled for staleness:
`project_state.md`, `wmt-feature-matrix.md`, `regression-checklist.md`, `packet_patch.md`,
`bug_double_name_send_on_relogin.md`, `bug_resume_name_prompt_autologin_suppressed.md`,
`job_resilience_tierb_deploy_resume.md`, `test-environment.md`, plus every line-number
reference found by grep across memory. Line references were checked against the current
`assets/js/app.js` (17,623 lines) and `glitch/server.js` (12,354 lines).

## Summary

The guidance mostly says sensible things, but it is no longer one voice. It was written
across many sessions, each in reaction to the last complaint, and the reactions now pull
against each other. The worst pattern: **the speed rules are short, absolute and
memorable ("Always Deploy … Do not wait", "one yes covers build→gate→deploy", "decide
and act", "no options menus"), while the step-back rules are long, conditional and sit in
files that are not auto-loaded.** Under pressure the short rule wins. That is roughly what
happened Dec 12–15: three deploys in a row on the login path, each one "approved" under
the standing yes, none of them preceded by reading 005.

Second pattern: the index has become a changelog. 138 lines, about 70% of it dated
bug/fix history with commit hashes and "⏳ confirm" tails. The always-loaded context
spends its budget telling each new session what was fixed months ago, and several of
those lines are now wrong.

Third: several notes present stale facts as current, including two that now point a
session the wrong way (the goldfish checklist tells you to obey a superseded JSON rule;
the index cites login line numbers that point at unrelated code).

---

## 1. Rules that conflict

### 1.1 "Deploy immediately" vs. "don't disrupt live players" vs. "bundle"

| Source | Quote |
|---|---|
| `CLAUDE.md` § Always Deploy | "After making ANY code changes, run `python deploy.py all` immediately. Do not wait for the user to ask." |
| `feedback_stop_asking_just_do_it.md` | "One yes covers the whole task. After it, build → gate → deploy → report." / "`deploy.py ionos` / `all` after a green gate is the expected finish, not a new decision." |
| `feedback_commit_means_make_it_live.md` | "'commit' / 'push' / 'deploy' / 'ship it' ⇒ commit + push + deploy" |
| `feedback_bundle_deploys.md` | "i dont feel like we need to deploy after every ask. lets bundle." … "DON'T commit/deploy each one. Hold until he explicitly says to ship" |
| `feedback_session_continuity_and_regression.md` | "Before deploying to PROD while the user is actively playing/botting, ASK about timing … gate the prod restart on the user's go and ideally a low-activity window." |
| `feedback_no_hold_for_active_players.md` (not in index) | "NEVER say 'you're active, want me to hold this?' or 'deploy when nobody's on.'" |
| `docs/connection-issues/005` line 183 | "Restarting wmt-server is NOT truly zero-downtime while G1–G7 stand. Do not deploy server.js during a user's active session without their go" |
| `CLAUDE.md` § Session Resilience | "Do NOT restart `wmt-server` during a user's active session without their OK" |

**The timing question is not a conflict; it's a dead rule still on the books.** The 05-28
`session_continuity` note says to "ASK about timing … ideally a low-activity window." Nathan
then spent 06-02 and 06-11 telling sessions to stop asking exactly that, because the premise
(nobody is on) never happens. So the question always rests on a situation that doesn't exist.
`no_hold_for_active_players` records that, but the 05-28 text was never removed, and
005 line 183 and CLAUDE.md § Session Resilience still say it ("without their go/OK"). Any
session that reads those will keep asking. **Fix: delete the timing-question wording everywhere.
It is superseded, not a competing view.**

What's left once that's gone is a separate, real gap: "one yes covers deploy" has no carve-out
for *risk class*. That gap is about whether a change is proven, not about who's online, and it's
what let the Dec 12–15 login deploys through.

The real gap is that "one yes covers deploy" has no carve-out for **risk class**. A CSS
tweak and a change to who types the password are both "his own stuff" under the current
wording.

**Proposal — reword, one rule in one place (CLAUDE.md), and the memory notes point at it:**

> ## Deploying
> - **Client-only changes (PHP/JS/CSS, no server.js):** once the task is approved, finish it —
>   gate → `deploy.py auto` → report. Don't re-ask. When Nathan is working through a list
>   of tweaks, bundle them and ship once on "ship it".
> - **server.js changes outside the churn-prone subsystems:** same, after a green gate.
>   Don't ask about timing; there is no quiet window. A deploy that boots someone is a
>   resume bug to fix, not a reason to wait.
> - **Changes to login / reconnect / resume / bridge / session identity** (the 005/006 area):
>   the yes to *build* is not a yes to *ship*. Before deploying, show Nathan: which governing
>   doc you read, the sandbox scenario(s) that prove it (006 § Scenarios), and the rollback.
>   Ship on his go. If a deploy in this area misfires, revert to known-good first; never
>   ship a fix-of-the-fix the same day.
> - Never restart `wmt-bridge`.

Then:

| File | Action |
|---|---|
| `CLAUDE.md` § Always Deploy | **Reword** → the block above (keep the bridge, git-add and `--reuse-gate` lines). Delete "Do not wait for the user to ask." |
| `feedback_stop_asking_just_do_it.md` | **Reword** the deploy bullet → "Deploys follow CLAUDE.md § Deploying. For client-only and routine server work, one yes covers ship. Login/reconnect/resume is the exception." |
| `feedback_commit_means_make_it_live.md` | **Keep**, add: "…except changes in the login/resume area, which ship per CLAUDE.md § Deploying." |
| `feedback_session_continuity_and_regression.md` | **Delete** the whole "Deploy timing" paragraph. Its "ASK about timing … ideally a low-activity window" is the exact question Nathan told sessions to stop asking (06-02, 06-11): it always depends on a quiet window that never exists. Keep the three priorities. |
| `feedback_no_hold_for_active_players.md` | **Merge** into `session_continuity` (one paragraph) and delete the file. It's an orphan today. |
| `feedback_bundle_deploys.md` | **Merge** into the CLAUDE.md deploy block (one line, above) and delete. It also says "run the gate (`python deploy.py test`)" as you go, which contradicts CLAUDE.md "Gate once. Don't pre-run `deploy.py test`." |
| `005` line 183 "Operational rule reaffirmed" and CLAUDE.md § Session Resilience "Do NOT restart `wmt-server` during a user's active session without their OK" | **Delete** the "during a user's active session without their go/OK" wording: someone is always active, so it's the timing question again. Point at CLAUDE.md § Deploying, and fix "while G1–G7 stand" (see 3.4). |

### 1.2 "Decide and act / no options" vs. "surface the trade-off / let Nathan steer"

| Source | Quote |
|---|---|
| `feedback_no_options_menus.md` | "Stop offering menus. When I see two paths and one is clearly better, just take it." / "Only present a real choice when the trade-off depends on info I don't have AND can't quickly fetch." |
| `feedback_avoid_nested_lists.md` | "Offering 'two paths' with one of them recommended is the same anti-pattern in disguise" |
| `CLAUDE.md` cardinal rule 2 | "When there's a real trade-off, surface it — don't barrel into the first fix." |
| `feedback_read_full_model_no_tunnel.md` #4 | "Don't barrel into a fix on the riskiest code — surface the model + options + tradeoffs and let Nathan steer." |
| `feedback_read_full_model_no_tunnel.md` #6 | "If the fix is 'one more guard/window/debounce', stop and propose an ownership/structural fix instead" |

On a login bug the session sees a cheap local guard and an expensive structural fix. Under
"no options menus" the guard is the "clearly better" one (smaller, faster, testable), so the
session takes it without a word. That is how guards #2 through #10 got in. The menu rule was
written about the "invoke prime" diagnostic session (05-27), where the options really were
trivial. It was never meant for design decisions on the crown-jewel subsystem, but nothing
in its wording stops it applying there.

**Proposal:**

| File | Action / new wording |
|---|---|
| `feedback_no_options_menus.md` | **Reword** the "How to apply" opening to: "For fixes, diagnostics, file paths, command shapes: decide and act, mention the alternative in one sentence at most. **Exception, and it overrides this note:** in the churn-prone subsystems (login/reconnect/resume/bridge, DB migration, command pipeline), a choice between a local patch and a structural fix *is* a genuine fork. State both in two lines, recommend one, and wait. Choosing the patch silently is the failure this project keeps repeating." |
| `feedback_avoid_nested_lists.md` | **Keep** the formatting rule (flat lists, prose). **Delete** the "Offering two paths … is the same anti-pattern" bullet. It duplicates the menu note and has the same missing exception. |
| `CLAUDE.md` rule 2 | **Keep**, add "(this overrides the 'no options menus' note for those subsystems)". |

### 1.3 "Stop asking" vs. "ask 1–2 grounding questions" / "make assumptions without asking"

`feedback_stop_asking_just_do_it.md`: "If I catch myself typing 'want me to…', 'should I go
ahead' … delete it and just do the thing."
`feedback_dont_jump_to_conclusions.md`: "Prefer asking 1-2 grounding questions (which char?
before/after the change? fresh load or resume?) over asserting a cause."
`feedback_read_full_model_no_tunnel.md`: "you … constantly make assumptions without asking"

These don't really conflict (one is about permission, the other about facts), but the
"stop asking" note is written so broadly ("delete it") that it suppresses factual questions
too. **Reword** `stop_asking` to make the line explicit: "This is about *permission* questions.
*Factual* questions (which char, which device, what did you see) are still wanted when the
answer changes the diagnosis."

### 1.4 Admin-endpoint rules point opposite ways

`feedback_use_admin_endpoints_for_user_data.md`: "**Triggers / classes / tickers /
preferences:** only GET endpoints exist … Build the POST endpoint … Then do the fix via the
new endpoint."
`feedback_admin_edits_clobber_trust.md`: "do NOT default to admin-API patching" … "Default to
giving them the exact value to paste/edit in the WMT UI" and it references a working
`/admin/trigger` POST.
`feedback_db_is_source_of_truth.md`: "`/admin/trigger` POST for single edits", "`/admin/ticker`
POST for single edits".

So one note says "the endpoint doesn't exist, build it, then use it". Another says it exists,
don't use it, give the UI values. Since 2026-07-21 `mergeDevicePush` / `entity_guard` changed
the clobber picture again (index lines 15, 92). **Merge** the three into one note,
`feedback_editing_user_config.md`: "Give Nathan the values to enter in the UI. Only use the
admin endpoints when the UI genuinely can't do it, say so, and treat the hard refresh as part
of the fix. Never raw-SQL user config." Strip the endpoint inventory from it and point at
`admin_alias_endpoint.md`, re-verified, as the one place the inventory lives.

### 1.5 Small tooling conflicts (low stakes, fix while there)

`feedback_ssh_python.md`: "ALWAYS use this pattern [heredoc to /dev/stdin] … Never use … `cat >
/tmp/script.py`" vs. `feedback_use_powershell_python.md`: "Prefer writing a small `.py` file and
running `python file.py` over heredocs" vs. `feedback_avoid_expandable_shell_commands.md`
(prefer "scp'ing a script file then running it"). Three notes, three styles. **Merge** into one
`reference_shell_recipes.md` (not feedback): PowerShell `python file.py` locally; remote Python
via heredoc; remote Node via scp-then-run; literal paths, no `$var`, no `cd` prefix. Delete
`feedback_bash_prompts.md`, `feedback_no_cd_prefix.md`, `feedback_ssh_python.md`,
`feedback_sandbox_node_tests.md`, `feedback_use_powershell_python.md`,
`feedback_avoid_expandable_shell_commands.md`, and
`feedback_no_local_node_syntax_check_on_sandbox.md` after merging. (The pasted-command note
`feedback_paste_command_formatting.md`, also an orphan, has a section on the same theme and
belongs there too.) Also note `feedback_lint_tin_files_via_ttrun.md` tells you to look up IPs in
`memory/hosts.md`, which does not exist.

---

## 2. Rules that bias toward quick local fixes on churn-prone subsystems

These are the items most directly tied to the Dec 12–15 failure.

**2.1 Speed rules are auto-loaded; step-back rules are not.** CLAUDE.md (auto-loaded) and the
index's "START HERE" block (auto-loaded) lead with: "Stop asking once he's said yes", "No options
menus … decide and act", "Investigation speed / be faster on named files", "commit = commit + push
+ make it live". The step-back rules (`read_full_model_no_tunnel`, 005, 006) are links you have to
choose to open. The index also gives the speed rules the top three slots of START HERE.
**Move:** put the churn-prone-subsystem rule *first* in START HERE, and put its full text inline
(it's short), not just a link. Proposed first line:

> - ⛔ **Login / reconnect / resume / bridge:** read 005 + 006 first and name them in your reply.
>   If your fix adds a guard, window, debounce, or flag, stop: that is the failure mode. Propose
>   ownership/structure instead. A misfire = revert to known-good, then step back; never fix the
>   fix. Nothing in this area ships without Nathan seeing the sandbox proof.

**2.2 `feedback_investigation_speed.md` and `feedback_be_faster.md`** say: "go straight to the
data … Don't exhaustively trace every code path", "One round-trip beats five." Correct for
"look at my hp.tin". Applied to a resume bug, it reads as "skip the model doc". **Reword** both
(and merge them; they say the same thing): add "This is for lookups and single-user data
questions. It does not apply to the churn-prone subsystems, where reading the governing doc
first is the fast path."

**2.3 The index frames every bug as one line = one fix.** Index lines like "[LOGIN GATE —
nothing but a name reaches the MUD name prompt](…) — … Gate LoginGate", "[3klient into Password:
prompt … — FIX 12b3e24] — gate MipNamePromptGuard", "[MIP 3klient fired into name prompt — fixed
5db7672]", "[REKEY cleared _bridgeModeInit — fixed ca3a931]", "[multi-device password leak —
fixed ea4b9c2]", "[Health-check false reconnect fixed c73c9fd] — 12s resume grace". Read together
these are the same family (who types at the name/password prompt) patched seven-plus times, each
recorded as "FIXED". The index format teaches "bug → guard → FIXED → next". **Move** all of these
under one heading that says what they are:

> ### Login prompt family — one root, many patches (see 006)
> Every one of these was a separate guard on "who types at the name/password prompt." They are
> history, not a pattern to repeat. → `docs/connection-issues/006-single-login-owner.md`

with the individual notes listed in a history file (see § 4), not the index.

**2.4 The CLAUDE.md "Protected Functionality" closer.** "When in doubt, deploy and test `secon`
on Beowulf. If the bot steps through rooms correctly, the core pipeline is intact." This tells a
doubtful session to *deploy* as a test, and `secon` exercises the command pipeline, not login or
resume, so it can't catch the class of bug that has been shipping. **Reword:** "When in doubt,
run the gate. `secon` on Beowulf (after a deploy) is a smoke test for the command pipeline only.
It says nothing about login/resume."

**2.5 `feedback_porting_commands.md` #3:** "Always use `python deploy.py all` … The escape hatch
is `--force` — use it only when you've manually verified the failure is unrelated." The `--force`
mention is a standing invitation, written before the gate was trusted. **Reword:** "Never use
`--force` without Nathan's go, and say which suite failed and why it's unrelated."

**2.6 What works and should stay.** `feedback_read_full_model_no_tunnel.md` points 5–7 (added
2026-12-15) are the right rules: name the doc in the reply, count the guards, revert don't
fix-the-fix. `feedback_invariants_hold_across_all_paths.md` and
`feedback_build_the_complete_feature.md` are the best "step back" notes in the set, and **neither
is linked from the index**. **Keep all three; link the last two from START HERE** (one line each).

---

## 3. Stale or superseded content presented as current fact

| # | Where | What it says | What's true now | Action |
|---|---|---|---|---|
| 3.1 | `feedback_dont_be_a_goldfish.md` check 5 | "Read `feedback_keep_json_writes.md` — the user has explicitly chosen to keep JSON dual-writes. Do NOT propose stripping them." | That note is marked SUPERSEDED; JSON dual-store retired 2026-07-10 (0ca7670). The goldfish checklist, a mandatory pre-diagnosis read, sends sessions to the opposite of current policy. | **Reword** check 5 → "JSON is retired for the 5 config tables; DB only (see `feedback_keep_json_writes.md` history)." Also remove check 1's "JSON vs DB count diffs" framing. |
| 3.2 | `MEMORY.md` line 36; `bug_double_name_send_on_relogin.md` lines 46–54 | "app.js:883 + :1100 race" ; "`assets/js/app.js:883`, inside `onConnect()`" ; "`app.js:835`" ; "app.js:1132", "app.js:4174" | Checked today: app.js:883 is a comment about `secwalk`; :1100 is "Save any pending alias migration"; the `pendingReconnect = false` lines are now at 860, 1141, 5000. The index's headline open bug points at unrelated code. | **Reword** the index line to drop line numbers: "double name-send — see 006 inventory (verified 2026-12-15)". In the bug note, replace line numbers with function names + "(line numbers as of <commit>)". |
| 3.3 | Many notes (grep found 61 lines with line refs) | e.g. `job_resilience_tierb_deploy_resume.md` "PRECISE ROOT CONFIRMED (2026-06-08, server.js:6590)"; `packet_patch.md` "three identical `mudSocket.on('data', …)` handlers at server.js:1086, 1313, 3585"; `bug_rekey_clears_bridgemodeinit.md` server.js:6478/6591/6240; `bug_alias_definition_substitution.md` server.js:5380/6410 | `_autoReconnect && !mudLoggedIn` is now at 7794 (and has a third condition); `mudSocket.on('data'` is at 2781/2836/3214/7881 (four, not three); server.js has grown to 12,354 lines. Every bare line number older than a few weeks is wrong. | **Rule (add to CLAUDE.md maintaining-docs section):** "Never record a bare line number. Use `file:function` and, if a line helps, `(line N @ <short-hash>)`." Sweep existing notes when they're next touched; not worth a dedicated pass. `packet_patch.md` is flagged "READ FIRST" in the index, so fix that one now. |
| 3.4 | `docs/connection-issues/005` line 160 vs index line 85 and CLAUDE.md | 005: "Tier B — server.js hardening … [OPEN]" (G2, G3, G7) and "NOT truly zero-downtime while G1–G7 stand". Index: "[Tier B deploy-resume SHIPPED ee24a25] — 8/8 live players resumed". CLAUDE.md: "Still-open defense-in-depth … bridge orphan-reaper + char-dedup (needs a wmt-bridge restart)". | 005 says the reaper (G4) SHIPPED 06-03 and char-dedup (G5) was DROPPED, so CLAUDE.md's "still-open" list is wrong on both items. "Tier B" means two different things (005's G2/G3/G7 vs. the job note's deploy-resume). I did not verify G2/G3/G7 in code. | **Needs Nathan/a session to verify** G2/G3/G7 status, then: rewrite CLAUDE.md's STATUS paragraph from 005, rename the job note's "Tier B" so it doesn't collide, update 005 line 183. |
| 3.5 | `CLAUDE.md` § Session Resilience | "STATUS (2026-06-03): The core defect is FIXED in prod" | Six months and the Dec 12–15 revert later, this paragraph reads as "resilience is solved", which is exactly the confidence that let three login deploys through. 006 now describes an open structural defect in the same subsystem. | **Reword** STATUS to: "Bridge identity (stable bridgeToken) fixed 2026-06-03. **Login ownership is OPEN** — see 006. Treat this whole subsystem as live risk." |
| 3.6 | `CLAUDE.md` § Protected Functionality | "Stable baseline tag: `stable-secbot-v1`" | Tag is from 2026-02-18, ten months old, and predates the DB migration, bridge mode and the variable model. The Dec 15 revert used 76624b2, not this tag. | **Delete** the line, or re-tag a current known-good (76624b2 / d32c5e1) and say what it's known-good *for*. |
| 3.7 | `CLAUDE.md` § Always Deploy; index; `test-environment.md`; `project_state.md` | "the same 44 suites" ; "gate = 33 suites" ; "the 17 sandbox suites" ; "156 tests / 17 suites" | Four different counts. | **Reword** all to "the gate suites" with no number; the count lives in `deploy.py`. |
| 3.8 | `feedback_db_is_source_of_truth.md` | Tables dated 2026-04-27/05-25: characters "DB is mirror, not primary"; mip_conditions "STILL `loadJsonFile`"; "only GET endpoints" for triggers etc.; links `[[characters-table-on-lightsail-not-synced-from-ionos]]`, which doesn't exist | CLAUDE.md: "mip_conditions both live in the prefs blob"; index: "characters DB-first" (07-10); prefs DB-only since 5d1ad5f. CLAUDE.md's mandatory-reads table sends every DB-claim session here. | **Rewrite** from current code (one session, read-only) or **demote** to history and point CLAUDE.md at `admin_alias_endpoint.md` + `project_database_migration.md`. Fix the dead link (`bug_characters_not_synced_to_lightsail_db`). |
| 3.9 | `project_state.md` | "READ THIS FIRST when starting a new conversation." "Last updated: 2026-06-03." "The deploy-lockout saga is fully closed." | Six months stale, self-describes as the entry point, contradicts 006. | **Move** to history, or delete; BACKLOG.md is the declared canonical status. Remove "READ THIS FIRST". |
| 3.10 | `wmt-feature-matrix.md` (index: "CHECK FIRST for tt++ support questions") | "Last updated: 2026-02-21" | Ten months; predates server-side `#event`, `#delay` rework, block triggers, etc. | **Keep the pointer, add the date** in the index line ("as of 2026-02; verify in `COMMAND_REGISTRY`"), until someone refreshes it. |
| 3.11 | `bug_resume_name_prompt_autologin_suppressed.md` (not in index) | Description: "FIX BUILT + GATED 2026-06-13 … NOT YET DEPLOYED"; body: "CLOSED 2026-06-12, commit 0963dfa" | Self-contradictory, and `feedback_read_full_model_no_tunnel` links it as "a KNOWN OPEN family". Squarely in the 006 area. | **Reword** description to "history — superseded by 006", move to history. |
| 3.12 | `feedback_session_continuity_and_regression.md` | "This directly elevates … review finding M1 — currently session-memory only, lost on restart" | Continuous persist and the variable-model phases shipped (index lines 21, 87). | **Delete** that bullet. |
| 3.13 | `feedback_admin_edits_clobber_trust.md` | "Durable solution still pending: build `trigger_guard`" | `entity_guard` (index line 105) covers triggers/tickers/classes. | **Reword** (folded into 1.4's merge). |
| 3.14 | `feedback_paste_command_formatting.md` | "Related cause of wasted time: stale cached assets … made a 'deployed' CSS change invisible" | Contradicts `feedback_nathan_always_hard_refreshes.md` ("never diagnose stale cache"). | **Delete** the sentence. |
| 3.15 | `MEMORY.md` lines 30–32 "NOW / ACTIVE (2026-07/08)" | "Variable-model overhaul Phase 3 code-complete 2026-07-11 … next F6-F13"; "⚠️ Deploy hangs 2026-07-08" | Five months old, labelled NOW. | **Move** to history; BACKLOG.md owns status. |

Also found: four `feedback_*` files exist but are **not linked from the index**
(`build_the_complete_feature`, `invariants_hold_across_all_paths`, `no_hold_for_active_players`,
`paste_command_formatting`), and eleven other memory files are unindexed (`bridge-deploy.md`,
`bug_characters_not_synced_to_lightsail_db.md`, `bug_mobile_bot_freezes_on_app_switch.md`,
`bug_resume_name_prompt_autologin_suppressed.md`, `known-flaky-tests.md`, `packages-pivot.md`,
`pipeline-fix-plan.md`, `project_3k_paren_skills.md`, `reference_config_driven_allowed_servers.md`,
`stealth-domain-plan.md`, `stuck-session-investigation.md`). Unindexed files are dead weight that
can still be grepped up as "evidence". Each should either be linked from the history file or
deleted.

---

## 4. Index bloat

Line count by kind in the current 138-line `MEMORY.md`:

| Block | Lines | Nature | Proposal |
|---|---|---|---|
| Lines 1–17: dated ⭐ headlines (2026-12-15 back to 2026-09-26) | ~17 | Changelog: commit hashes, gate names, "⏳ live confirm" | **Move** to `memory/history.md`. Keep only the 006 line (open) and the revert pointer. |
| "NOW / ACTIVE (2026-07/08)" | 17 | Mostly shipped-and-done, five months old | **Move**. BACKLOG.md already owns active work. |
| START HERE work-style scars | 18 | The behavioural core | **Keep, reorder, merge** (see outline). 18 → ~10 lines. |
| Shell/tooling norms | 9 | Seven notes on one topic | **Merge** to one reference line. |
| Rules for code changes | 6 | Useful | **Keep**. |
| User / project context | 17 | Mixed: stable facts + shipped-feature logs | **Keep** facts (user, char, botcontrol, parent repo, pseudonymity); **move** shipped-feature notes (FTP editor, ESP, CM editor, IFTTT) to history. |
| DB / storage | 10 | Partly stale (3.8) | **Keep** 3–4 lines after the 3.8 rewrite. |
| Resilience / connection | 13 | 10 of 13 are "FIXED <hash>" | **Collapse** to: 005, 006, recovery recipe, the bridge-restart rule. Fixed items → history under "login prompt family" (2.3). |
| Fixed bugs (history) | 7 | Explicitly history | **Move**. |
| Testing / debugging | 9 | Mostly reference pointers | **Keep** pointers; drop counts. |

Net: ~138 → ~45 lines always-loaded, with nothing deleted outright (history keeps it greppable).

---

## 5. Proposed slimmed index outline

```markdown
# WMT Client - Memory Index
Status/work queue = docs/BACKLOG.md. History of fixes = history.md (grep it, don't load it).

## ⛔ Before anything on login / reconnect / resume / bridge
- Read 005 + 006 first and name them in your reply. Login ownership is OPEN (006).
- Adding a guard/window/debounce/flag = the failure mode. Propose structure instead.
- Misfire → revert to known-good, step back. Never fix the fix.
- Nothing here ships without Nathan seeing the sandbox proof (CLAUDE.md § Deploying).
→ [read_full_model_no_tunnel] [invariants_hold_across_all_paths]

## How Nathan wants me to work
- Evidence before claims; say "unverified" out loud → [no_speculation] [dont_jump_to_conclusions] [dont_be_a_goldfish]
- Build the complete thing (persist, reload, real use) → [build_the_complete_feature]
- Once he says yes, finish (permission questions only; factual questions are fine) → [stop_asking_just_do_it] [commit_means_make_it_live]
- Decide small things; surface patch-vs-structure forks on churn-prone code → [no_options_menus]
- No timing questions; no schedule projection; he always hard-refreshes → [no_schedule_projection] [nathan_always_hard_refreshes]
- Trust his recall; record only confirmed facts → [trust_user_recall] [confirm_before_recording]
- Privacy in logs; flat prose, no nested lists → [log_privacy] [avoid_nested_lists]

## Rules for code changes
- Grep all callers / new names first → [check_callers_first]
- Preferences = three files → [preferences_whitelist_breadcrumb]
- tt++ verbs: port the client impl, audit prod usage, add a test → [porting_commands] [porting-checklist]
- Fixtures from real prod shape → [seed_fixtures_from_prod_shape]
- Guard destructive writes at build time → [guard_destructive_file_writes]
- Edit user config via the UI; admin endpoints only when the UI can't → [editing_user_config]
- Lint .tin via ttrun → [lint_tin_files_via_ttrun]
- Never record bare line numbers.

## Environment & tooling
- Shell recipes (PowerShell python, remote heredoc/scp, literal paths, no cd prefix, paste one-liners) → [reference_shell_recipes]
- Deploy: deploy.py auto; gate once; --reuse-gate → [deploy_auto_smart]
- Git accounts per repo; client = 3kbusinessservices.com; re-derive targets on task switch → [reference_git_accounts_per_repo] [rederive_targets_on_task_switch]
- Sandbox, mock MUD, test library → [test-environment] [reference_pipeline_and_test_notes]
- Logs: per-char JSONL rotates; grep *.jsonl* → [logging]

## Project facts
- Nathan is always online; every deploy is live-fire → [user_always_online]
- elminster charId …; botcontrol.tin → [user_primary_character] [project_elminster_botcontrol]
- Parent site = separate repo → [project_wemudtogether_parent_site]
- DB is the sole store for config tables; endpoints + guards → [admin_alias_endpoint] [project_database_migration]
- Recovery for a stuck char: /sessions + ss -K → [bug_bridge_resume_miss_orphan_lockout]
- tt++ support (as of 2026-02, verify) → [wmt-feature-matrix]; map → [reference_map_system]; packets → [packet_patch]
```

---

## What I did NOT cover

- I did not verify 005's G2/G3/G7 status in code (3.4). That decides how the CLAUDE.md STATUS
  paragraph should read.
- I did not read every `bug_*`/`project_*`/`job_*` note in full. I sampled the oldest and the
  login-area ones, plus a grep for line references across all of them. Large notes
  (`project_ftp_wizard_editor.md` 41 KB, `reference_map_system.md` 35 KB,
  `job_single_owner_variable_model.md` 29 KB) were not read.
- I did not audit `docs/claude-reference/*`, `regression-checklist.md` in full, or `docs/BACKLOG.md`.
- I did not check the `memory/` folder's non-markdown file (`capture_2026-09-28_clean_stale_phone_join.txt`,
  27 KB). The index flags "⚠ prod /tmp captures not cleaned" against it.
