/**
 * WMT Client - Main Application
 */

// ==========================================
// TinTin++ Command Registry — single source of truth
// Drives dispatch, argument parsing (GET_ALL_AFTER), and documentation.
// If a command isn't here, it doesn't exist.
// ==========================================
const COMMAND_REGISTRY = [
    // --- Aliases ---
    { name: 'alias',        abbrevs: ['ali'],              handler: 'cmdAlias',        async: true,  getAllAfter: 1,
      category: 'Aliases', syntax: '#alias {pattern} {replacement} [priority]', description: 'Create alias pattern -> replacement' },
    { name: 'unalias',      abbrevs: ['unali'],            handler: 'cmdUnalias',      async: true,  getAllAfter: 0,
      category: 'Aliases', syntax: '#unalias {pattern}', description: 'Remove alias by pattern' },
    // --- Actions/Triggers ---
    { name: 'action',       abbrevs: ['act'],              handler: 'cmdAction',       async: true,  getAllAfter: 1,
      category: 'Triggers', syntax: '#action {pattern} {commands} [priority]', description: 'Create trigger on MUD output' },
    { name: 'unaction',     abbrevs: ['unact'],            handler: 'cmdUnaction',     async: true,  getAllAfter: 0,
      category: 'Triggers', syntax: '#unaction {pattern}', description: 'Remove trigger' },
    // --- Tickers/Delays ---
    { name: 'ticker',       abbrevs: ['tick'],             handler: 'cmdTicker',       async: true,  getAllAfter: 1,
      category: 'Timing', syntax: '#ticker {name} {commands} {seconds}', description: 'Create repeating timer' },
    { name: 'unticker',     abbrevs: ['untick'],           handler: 'cmdUnticker',     async: true,
      category: 'Timing', syntax: '#unticker {name}', description: 'Remove ticker' },
    { name: 'delay',        abbrevs: ['del'],              handler: 'cmdDelay',        async: false, getAllAfter: 1,
      category: 'Timing', syntax: '#delay {seconds|name} {commands}', description: 'One-shot delayed command' },
    { name: 'undelay',      abbrevs: ['undel'],            handler: 'cmdUndelay',      async: false,
      category: 'Timing', syntax: '#undelay {name}', description: 'Cancel delay' },
    // --- Info/Class ---
    { name: 'info',         abbrevs: [],                   handler: 'cmdInfo',         async: false,
      category: 'Info', syntax: '#info [type]', description: 'Show system info' },
    { name: 'class',        abbrevs: ['cls'],              handler: 'cmdClass',        async: true,  getAllAfter: 2,
      category: 'Info', syntax: '#class {name} [open|close|kill|read|write]', description: 'Manage script classes' },
    // --- File commands ---
    { name: 'read',         abbrevs: [],                   handler: 'cmdRead',         async: true,
      category: 'Files', syntax: '#read {filename}', description: 'Load script file' },
    { name: 'write',        abbrevs: [],                   handler: 'cmdWrite',        async: true,
      category: 'Files', syntax: '#write {filename} {class}', description: 'Save script file' },
    { name: 'scripts',      abbrevs: ['script', 'files'],  handler: 'cmdScripts',      async: true,
      category: 'Files', syntax: '#scripts', description: 'List script files' },
    // --- Gag/Highlight/Substitute ---
    { name: 'gag',          abbrevs: [],                   handler: 'cmdGag',          async: true,  getAllAfter: 0,
      category: 'Filters', syntax: '#gag {pattern} [priority]', description: 'Suppress matching lines' },
    { name: 'ungag',        abbrevs: [],                   handler: 'cmdUngag',        async: true,  getAllAfter: 0,
      category: 'Filters', syntax: '#ungag {pattern}', description: 'Remove gag' },
    { name: 'highlight',    abbrevs: ['high', 'hi'],       handler: 'cmdHighlight',    async: true,  getAllAfter: 1,
      category: 'Filters', syntax: '#highlight {color} {pattern} [priority]', description: 'Color matching text' },
    { name: 'unhighlight',  abbrevs: ['unhigh'],           handler: 'cmdUnhighlight',  async: true,
      category: 'Filters', syntax: '#unhighlight {pattern}', description: 'Remove highlight' },
    { name: 'substitute',   abbrevs: ['sub'],              handler: 'cmdSubstitute',   async: true,  getAllAfter: 1,
      category: 'Filters', syntax: '#substitute {pattern} {replacement} [priority]', description: 'Replace matching text' },
    { name: 'unsubstitute', abbrevs: ['unsub'],            handler: 'cmdUnsubstitute', async: true,
      category: 'Filters', syntax: '#unsubstitute {pattern}', description: 'Remove substitute' },
    // --- Variables ---
    { name: 'variable',     abbrevs: ['var'],              handler: 'cmdVar',          async: false, getAllAfter: 1, serverInline: true,
      category: 'Variables', syntax: '#variable {name} {value}', description: 'Set variable' },
    { name: 'unvariable',   abbrevs: ['unvar'],            handler: 'cmdUnvar',        async: false,                 serverInline: true,
      category: 'Variables', syntax: '#unvariable {name}', description: 'Remove variable' },
    { name: 'local',        abbrevs: [],                   handler: 'cmdLocal',        async: false, getAllAfter: 1,
      category: 'Variables', syntax: '#local {name} {value}', description: 'Set local variable' },
    { name: 'unlocal',      abbrevs: [],                   handler: 'cmdUnlocal',      async: false,
      category: 'Variables', syntax: '#unlocal {name}', description: 'Remove local variable' },
    { name: 'math',         abbrevs: [],                   handler: 'cmdMath',         async: false, getAllAfter: 1, serverInline: true,
      category: 'Variables', syntax: '#math {variable} {expression}', description: 'Evaluate math expression' },
    // --- Control flow ---
    { name: 'if',           abbrevs: [],                   handler: 'cmdIf',           async: true,                  serverInline: true,
      category: 'Control Flow', syntax: '#if {condition} {true} [#elseif {cond} {cmd}] [#else {false}]', description: 'Conditional execution' },
    { name: 'switch',       abbrevs: [],                   handler: 'cmdSwitch',       async: false,
      category: 'Control Flow', syntax: '#switch {value} {#case {val} {cmd};#default {cmd}}', description: 'Multi-branch conditional' },
    { name: 'loop',         abbrevs: [],                   handler: 'cmdLoop',         async: false,
      category: 'Control Flow', syntax: '#loop {start} {end} {variable} {commands}', description: 'Numeric loop' },
    { name: 'foreach',      abbrevs: [],                   handler: 'cmdForeach',      async: false,
      category: 'Control Flow', syntax: '#foreach {list} {variable} {commands}', description: 'Iterate over list' },
    { name: 'break',        abbrevs: [],                   handler: null,              async: false, special: 'break',
      category: 'Control Flow', syntax: '#break', description: 'Exit loop early' },
    { name: 'continue',     abbrevs: [],                   handler: null,              async: false, special: 'continue',
      category: 'Control Flow', syntax: '#continue', description: 'Skip to next iteration' },
    { name: 'return',       abbrevs: [],                   handler: 'cmdReturn',       async: false,
      category: 'Functions', syntax: '#return {value}', description: 'Return from function' },
    // --- Regexp ---
    { name: 'regexp',       abbrevs: ['regex'],            handler: 'cmdRegexp',       async: true,
      category: 'Regexp', syntax: '#regexp {text} {pattern} {true} [#else {false}]', description: 'Regex match and execute' },
    // --- Display ---
    { name: 'showme',       abbrevs: ['show'],             handler: 'cmdShowme',       async: false, getAllAfter: 0,
      category: 'Display', syntax: '#showme {message} [row]', description: 'Display text locally' },
    { name: 'echo',         abbrevs: [],                   handler: 'cmdEcho',         async: false, getAllAfter: 0,
      category: 'Display', syntax: '#echo {message}', description: 'Display text with formatting' },
    { name: 'bell',         abbrevs: [],                   handler: 'cmdBell',         async: false,
      category: 'Display', syntax: '#bell', description: 'Play alert sound' },
    // --- Send ---
    { name: 'send',         abbrevs: [],                   handler: 'cmdSend',         async: false, getAllAfter: 0,
      category: 'Send', syntax: '#send {text}', description: 'Send raw text to MUD' },
    { name: 'ifttt',        abbrevs: [],                   handler: 'cmdIfttt',        async: false, getAllAfter: 0,
      category: 'Send', syntax: '#ifttt {message}', description: 'Send a notification to IFTTT (wakes phone)' },
    // --- Prompt ---
    { name: 'prompt',       abbrevs: [],                   handler: 'cmdPrompt',       async: false,
      category: 'Prompt', syntax: '#prompt {pattern} {text} [row]', description: 'Capture to status bar' },
    { name: 'unprompt',     abbrevs: [],                   handler: 'cmdUnprompt',     async: false,
      category: 'Prompt', syntax: '#unprompt {pattern}', description: 'Remove prompt capture' },
    // --- Pathdir ---
    { name: 'pathdir',      abbrevs: [],                   handler: 'cmdPathdir',      async: false,
      category: 'Speedwalk', syntax: '#pathdir {dir} {reverse} {coord}', description: 'Set speedwalk direction' },
    { name: 'unpathdir',    abbrevs: [],                   handler: 'cmdUnpathdir',    async: false,
      category: 'Speedwalk', syntax: '#unpathdir {dir}', description: 'Remove speedwalk direction' },
    // --- Config ---
    { name: 'config',       abbrevs: [],                   handler: 'cmdConfig',       async: false,
      category: 'Config', syntax: '#config {option} {value}', description: 'Toggle settings' },
    { name: 'verbatim',     abbrevs: [],                   handler: 'cmdVerbatim',     async: false,
      category: 'Settings', syntax: '#verbatim', description: 'Toggle verbatim mode (send raw input to MUD)' },
    // --- Format/String ---
    { name: 'format',       abbrevs: [],                   handler: 'cmdFormat',       async: false, getAllAfter: 1, serverInline: true,
      category: 'Strings', syntax: '#format {variable} {format} [args]', description: 'Format string into variable' },
    { name: 'replace',      abbrevs: [],                   handler: 'cmdReplace',      async: false, getAllAfter: 2, serverInline: true,
      category: 'Strings', syntax: '#replace {variable} {old} {new}', description: 'Replace text in variable' },
    { name: 'cat',          abbrevs: [],                   handler: 'cmdCat',          async: false, getAllAfter: 1, serverInline: true,
      category: 'Strings', syntax: '#cat {variable} {text}', description: 'Append to variable' },
    // --- Split screen ---
    { name: 'split',        abbrevs: [],                   handler: 'cmdSplit',        async: false,
      category: 'Split Screen', syntax: '#split {top} [bottom]', description: 'Enable split screen' },
    { name: 'unsplit',      abbrevs: [],                   handler: 'cmdUnsplit',      async: false,
      category: 'Split Screen', syntax: '#unsplit', description: 'Disable split screen' },
    // --- Line modifiers ---
    { name: 'line',         abbrevs: [],                   handler: 'cmdLine',         async: true,                  serverInline: true,
      category: 'Line Modifiers', syntax: '#line {modifier} {commands}', description: 'Line modifier subcommands' },
    // --- List ---
    { name: 'list',         abbrevs: [],                   handler: 'cmdList',         async: false,
      category: 'Lists', syntax: '#list {variable} {subcommand} [args]', description: 'List manipulation' },
    // --- Misc ---
    { name: 'nop',          abbrevs: [],                   handler: null,              async: false, special: 'nop',
      category: 'Misc', syntax: '#nop {comment}', description: 'No operation (comment)' },
    { name: 'map',          abbrevs: [],                   handler: null,              async: false, special: 'nop',
      category: 'Misc', syntax: '#map', description: 'Map (not supported — silently ignored)' },
    { name: 'screen',       abbrevs: [],                   handler: null,              async: false, special: 'nop',
      category: 'Misc', syntax: '#screen', description: 'Screen (not supported — silently ignored)' },
    { name: 'draw',         abbrevs: [],                   handler: null,              async: false, special: 'nop',
      category: 'Misc', syntax: '#draw', description: 'Draw (not supported — silently ignored)' },
    { name: 'script',       abbrevs: [],                   handler: null,              async: false, special: 'nop',
      category: 'Misc', syntax: '#script', description: 'Script (not supported — silently ignored)' },
    { name: 'system',       abbrevs: [],                   handler: null,              async: false, special: 'nop',
      category: 'Misc', syntax: '#system', description: 'System (not supported — silently ignored)' },
    { name: 'macro',        abbrevs: [],                   handler: null,              async: false, special: 'nop',
      category: 'Misc', syntax: '#macro', description: 'Macro (not supported — silently ignored)' },
    { name: 'unmacro',      abbrevs: [],                   handler: null,              async: false, special: 'nop',
      category: 'Misc', syntax: '#unmacro', description: 'Unmacro (not supported — silently ignored)' },
    { name: 'unsplit',      abbrevs: [],                   handler: null,              async: false, special: 'nop',
      category: 'Misc', syntax: '#unsplit', description: 'Unsplit (not supported — silently ignored)' },
    { name: 'mip',          abbrevs: [],                   handler: 'cmdMip',          async: false,
      category: 'Misc', syntax: '#mip [reload|on|off]', description: 'MIP protocol control' },
    { name: 'grep',         abbrevs: ['buffer'],           handler: 'cmdGrep',         async: false,
      category: 'Misc', syntax: '#grep [page] {pattern}', description: 'Search scrollback buffer' },
    { name: 'help',         abbrevs: [],                   handler: 'cmdHelp',         async: false, getAllAfter: 0,
      category: 'Misc', syntax: '#help [command]', description: 'Show command help' },
    { name: 'commands',     abbrevs: ['cmds'],             handler: 'cmdCommands',     async: false, getAllAfter: 0,
      category: 'Misc', syntax: '#commands [filter]', description: 'List all commands' },
    // --- Functions ---
    { name: 'function',     abbrevs: ['func'],             handler: 'cmdFunction',     async: false,
      category: 'Functions', syntax: '#function {name} {body}', description: 'Define @function' },
    { name: 'unfunction',   abbrevs: ['unfunc'],           handler: 'cmdUnfunction',   async: false,
      category: 'Functions', syntax: '#unfunction {name}', description: 'Remove @function' },
    // --- Events ---
    { name: 'event',        abbrevs: [],                   handler: 'cmdEvent',        async: false,
      category: 'Events', syntax: '#event {name} {commands}', description: 'Bind event handler' },
    { name: 'unevent',      abbrevs: [],                   handler: 'cmdUnevent',      async: false,
      category: 'Events', syntax: '#unevent {name}', description: 'Remove event handler' },
    // --- Session ---
    { name: 'end',          abbrevs: [],                   handler: 'cmdEnd',          async: false,
      category: 'Session', syntax: '#end', description: 'End session' },
    { name: 'zap',          abbrevs: [],                   handler: 'cmdZap',          async: false,
      category: 'Session', syntax: '#zap', description: 'Disconnect from MUD' },
    // --- Files (wizard) ---
    { name: 'editfile',     abbrevs: ['ef'],               handler: 'cmdEditfile',     async: false,
      category: 'Files', syntax: '#editfile {name}', description: 'Edit a guild file (wizard)' },
    { name: 'ftpedit',      abbrevs: [],                   handler: 'cmdFtpEdit',      async: false,
      category: 'Files', syntax: '#ftpedit', description: 'Wizard FTP file editor (trial)' },
];

// Build dispatch and GET_ALL_AFTER maps from registry
const CMD_DISPATCH = {};
const CMD_GET_ALL_AFTER = {};
for (const entry of COMMAND_REGISTRY) {
    CMD_DISPATCH[entry.name] = entry;
    if (entry.getAllAfter !== undefined) CMD_GET_ALL_AFTER[entry.name] = entry.getAllAfter;
    for (const abbr of entry.abbrevs) {
        CMD_DISPATCH[abbr] = entry;
        if (entry.getAllAfter !== undefined) CMD_GET_ALL_AFTER[abbr] = entry.getAllAfter;
    }
}

class WMTClient {
    constructor() {
        this.connection = null;
        this.commandHistory = [];
        this.historyIndex = -1;
        this.maxHistorySize = 500;  // Default, can be changed in settings
        this.historySearchPrefix = '';  // For filtered history search
        this.historySearchMatches = [];  // Filtered matches
        this.historySearchIndex = -1;  // Index within filtered matches
        this.pendingScroll = false;  // For throttled scroll updates
        this.triggers = [];
        this.aliases = [];
        this.classes = [];
        this.preferences = {};
        this.currentPanel = null;
        this.editingItem = null;
        this.characterPassword = '';
        this.passwordSent = false;
        // Set true when the MUD refuses login because the character is already
        // connected and ACTIVE elsewhere. Stops the auto-login loop — re-sending
        // name/password just spawns more duplicate-login attempts (the 2026-06-02
        // lockout symptom). Cleared on a user-initiated reconnect.
        // See docs/connection-issues/005-resilience-identity-model-and-lockout.md.
        this.loginBlocked = false;

        // Tickers (server-side, persistent) and delays (client-side only)
        this.tickers = [];  // Array of ticker objects: {id, name, command, interval, enabled, class}
        this.delays = {};   // {name: {command, timerId}} - still client-side
        this.delayCounter = 0;  // Counter for auto-generated delay names

        // Variables for #var/#unvar (TinTin++ style)
        this.variables = {};
        // Class membership for variables created during a #class {read}. TinTin++
        // semantics: a var defined while a class is open belongs to that class and is
        // removed by #class {name} kill. name -> classId. Set in cmdVar when
        // currentScriptClass is active; runtime updates preserve the existing tag.
        this.variableClasses = {};

        // Functions for #function (TinTin++ style) - called with @name{args}
        this.functions = {};  // {name: {body: string}}

        // Local variable scope stack for #local
        // Each scope is an object of {varName: value}
        // Push on function/alias entry, pop on exit
        this.localScopes = [];

        // Event handlers for #event (TinTin++ style)
        // {eventName: [{body: string, class: string}]}
        this.eventHandlers = {};

        // Loop control flags for #break and #continue
        this.loopBreak = false;
        this.loopContinue = false;

        // Prompts for #prompt command (like triggers but display to split area)
        this.prompts = [];

        // Speedwalk configuration
        this.speedwalkEnabled = false;
        this.pathdirs = {
            // Default TinTin++ pathdirs: {dir: {reverse, coord}}
            'n': { reverse: 's', coord: 1 },
            'e': { reverse: 'w', coord: 2 },
            'ne': { reverse: 'sw', coord: 3 },
            's': { reverse: 'n', coord: 4 },
            'se': { reverse: 'nw', coord: 6 },
            'w': { reverse: 'e', coord: 8 },
            'nw': { reverse: 'se', coord: 9 },
            'sw': { reverse: 'ne', coord: 12 },
            'u': { reverse: 'd', coord: 16 },
            'd': { reverse: 'u', coord: 32 }
        };

        // MIP (MUD Interface Protocol) state
        this.mipEnabled = false;
        this.mipStarted = false;  // Tracks if MIP has been started this session
        this.mipId = null;
        this.mipVersion = '1.0.0';
        this.mipDebug = false;

        // Smart auto-scroll state
        this.userScrolledUp = false;  // Tracks if user manually scrolled up
        this.lastScrollTop = 0;  // Track scroll position to detect user scrolling UP vs content growing
        this.ignoreScrollEvents = false;  // Temporarily ignore scroll events (for mobile keyboard)

        // MIP Variables - auto-populated from MIP data
        this.mipVars = {
            hp: 0, hp_max: 0, hp_pct: 0,
            sp: 0, sp_max: 0, sp_pct: 0,
            gp1: 0, gp1_max: 0, gp1_pct: 0, gp1_name: 'GP1',
            gp2: 0, gp2_max: 0, gp2_pct: 0, gp2_name: 'GP2',
            enemy: 0, round: 0,
            room: '', exits: ''
        };
        this.mipReady = false;  // Only true after receiving first valid MIP stats

        // MIP Conditions - user-defined triggers based on MIP values
        // Each condition: {id, variable, operator, value, command, enabled, lastTriggered, subConditions: [{logic, variable, operator, value}]}
        this.mipConditions = [];
        this.mipConditionCooldown = 5000;  // Minimum ms between same condition firing
        this.pendingSubConditions = [];  // Sub-conditions being added in the modal

        // Bot engine state (mirrors server-side state via bot_status messages)
        this.botState = {
            active: false, paused: false, step: 0, totalSteps: 0,
            inCombat: false, stats: { mobs: 0, startTime: null },
            foundMob: null, name: ''
        };
        this.botAreas = [];      // Pre-built area definitions
        this.customBots = [];    // User-created bot definitions
        this.botFavorites = [];  // Favorite bot names (from preferences)
        this.botAreasLoaded = false;

        // Wake Lock API - keeps screen awake
        this.wakeLockSentinel = null;
        this.wakeLockVisibilityHandlerAdded = false;

        // Split screen configuration (TinTin++ #split)
        this.splitConfig = { top: 0, bottom: 0 };
        this.splitRows = { top: [], bottom: [] };

        // Health check for detecting zombie WebSocket connections
        this.healthCheckTimeout = null;
        this.healthCheckPending = false;
        this.healthCheckInterval = null;

        // Brief reconnect suppression - hides noise from WiFi blips
        this.lastDisconnectTime = null;   // When browser WS last disconnected (null on fresh page load)
        this.reconnectingSince = null;    // When auto-reconnect cycle started (for status bar suppression)

        // Idle disconnect (deadman switch) - disconnects if user hasn't typed in X minutes
        this.lastUserInput = Date.now();
        this.idleCheckInterval = null;

        // Chat window state
        this.chatWindowOpen = false;
        this.chatWindowMode = 'floating'; // 'docked', 'floating', 'popout'
        this.chatPopoutWindow = null;
        this.chatDragOffset = { x: 0, y: 0 };
        this.chatIsDragging = false;

        // Map window state
        this.mapWindowOpen = false;
        this.lastMapContext = null;
        this.mapDragOffset = { x: 0, y: 0 };
        this.mapIsDragging = false;

        // Channel preferences for ChatMon
        // Format: { channelName: { sound: bool, hidden: bool, discord: bool, webhookUrl: string } }
        this.channelPrefs = {};

        // Active chat filter (empty string = show all, otherwise only that channel)
        this.chatFilterChannel = '';

        // Current class being filled when reading scripts
        this.currentScriptClass = null;
        // Stack of previously open classes (for TinTin++ push/pop behavior)
        this.classStack = [];
        // In-memory class snapshots for #class save/load
        this.classSnapshots = {};

        this.init();
    }

    async init() {
        try {
            // Ensure PHP session points to the correct character before any API calls.
            // Prevents stale session after switching characters on the characters page.
            await this.syncCharacterSession();
            await this.loadSettings();
            this.applyPreferences();
            this.setupConnection();
            this.bindEvents();
            this.initPanels();
        } catch (e) {
            console.error('Init failed:', e);
        }
    }

    apiUrl(url) {
        const charId = window.WMT_CONFIG?.characterId;
        if (!charId) return url;
        const sep = url.includes('?') ? '&' : '?';
        return url + sep + 'character_id=' + encodeURIComponent(charId);
    }

    async syncCharacterSession() {
        const charId = window.WMT_CONFIG?.characterId;
        const csrfToken = window.WMT_CONFIG?.csrfToken;
        if (!charId || !csrfToken) return;
        try {
            await fetch(this.apiUrl('api/characters.php?action=select'), {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ character_id: charId, csrf_token: csrfToken })
            });
        } catch (e) {
            // Non-fatal — session may already be correct
        }
    }

    // Resilient GET for the web API (2026-12-12). Nathan's red "Failed to read
    // script" lines at work: the web host's auth.log shows those requests arriving
    // WITHOUT the login cookie (tagged `_sm_byp=` by something on the network) while
    // his session was fine a second before and after. So a 401 is NOT proof the login
    // is dead: ask auth.php?action=check (which also logs a CLIENT_REPORT line so
    // these show up server-side) and retry if the session is alive. Network errors,
    // 429/5xx and non-JSON replies are retried too. Never logs the user out itself.
    // Returns { data } on success, or { data: null, why, authDead }.
    async apiGetJson(path, what) {
        const url = this.apiUrl(path);
        let why = '', authDead = false, synced = false;
        for (let attempt = 1; attempt <= 3; attempt++) {
            why = '';
            try {
                const res = await fetch(url);
                if (res.status === 401) {
                    if (!synced) { synced = true; await this.syncCharacterSession(); }
                    const alive = await this._checkWebSession('http_401', what);
                    if (alive === false) { authDead = true; why = 'your web login has expired'; break; }
                    why = 'the request reached the web server without your login cookie (your login is fine)';
                } else if (res.status === 429 || res.status >= 500) {
                    why = `the web server is busy (HTTP ${res.status})`;
                } else {
                    try { return { data: await res.json() }; }
                    catch (e) { why = `unexpected response (HTTP ${res.status})`; }
                }
            } catch (e) {
                why = 'network error — the web server did not respond';
            }
            if (attempt < 3) await new Promise(r => setTimeout(r, attempt === 1 ? 1500 : 4000));
        }
        if (!authDead) this._checkWebSession('gave_up: ' + why.slice(0, 40), what);
        return { data: null, why, authDead };
    }

    // true / false = the web login is alive / dead; null = couldn't tell.
    // The check request doubles as a server-side report (auth.php logs CLIENT_REPORT).
    async _checkWebSession(reason, what) {
        try {
            const q = `api/auth.php?action=check&client_report=${encodeURIComponent(String(reason).slice(0, 60))}&what=${encodeURIComponent(String(what || '').slice(0, 60))}`;
            const r = await fetch(this.apiUrl(q));
            const d = await r.json();
            return d && d.success ? !!d.logged_in : null;
        } catch (e) { return null; }
    }

    // One-click recovery buttons for a failed load. Reload = what a hard refresh does;
    // the game connection and running bots survive it (the page resumes the session),
    // and if the web login really is gone the reload lands on the login screen.
    _loadFailureActions(retryLabel, retryFn) {
        const acts = [];
        if (retryFn) acts.push({ label: retryLabel, run: retryFn });
        acts.push({ label: 'Reload page', run: () => window.location.reload() });
        return acts;
    }

    async loadSettings() {
        try {
            // Load triggers
            const loadFailed = [];
            const getList = async (path, what) => {
                const r = await this.apiGetJson(path, what);
                if (!r.data) { loadFailed.push({ what, why: r.why }); return { success: false }; }
                return r.data;
            };
            const triggersData = await getList('api/triggers.php?action=list', 'triggers');
            if (triggersData.success) {
                this.triggers = triggersData.triggers || [];
            }

            // Load aliases
            const aliasesData = await getList('api/aliases.php?action=list', 'aliases');
            if (aliasesData.success) {
                this.aliases = aliasesData.aliases || [];
                // Migrate: fix matchType for aliases with TinTin++ wildcards
                // saved before auto-detection was added
                const ttWildcard = /%[*+?.dDwWsSaAcCpPuU0-9!]/;
                let migrated = false;
                for (const a of this.aliases) {
                    if (a.matchType === 'exact' && a.pattern && ttWildcard.test(a.pattern)) {
                        a.matchType = 'tintin';
                        migrated = true;
                    }
                }
                if (migrated) this._pendingAliasMigration = true;
            }

            // Load tickers
            const tickersData = await getList('api/tickers.php?action=list', 'tickers');
            if (tickersData.success) {
                this.tickers = tickersData.tickers || [];
            }

            // Load classes
            const classesData = await getList('api/classes.php?action=list', 'classes');
            if (classesData.success) {
                this.classes = classesData.classes || [];
            }
            // Was silent: a failed list left the bots with no triggers and no message.
            if (loadFailed.length) {
                const whats = loadFailed.map(f => f.what).join(', ');
                this.appendOutput(`Couldn't load your ${whats}: ${loadFailed[0].why}. Tried 3 times.`, 'error',
                    { actions: this._loadFailureActions(null, null) });
            }

            // Load preferences
            const prefsRes = await fetch(this.apiUrl('api/preferences.php?action=get'));
            const prefsData = await prefsRes.json();
            const prefsCacheKey = 'wmt_prefs_' + ((window.WMT_CONFIG && window.WMT_CONFIG.characterId) || 'default');
            if (prefsData.success) {
                this.preferences = prefsData.preferences || {};
                // Cache last-known prefs so a brief DB outage doesn't reset everything.
                try { localStorage.setItem(prefsCacheKey, JSON.stringify(this.preferences)); } catch (e) {}
            } else {
                // DB-only store briefly unavailable — fall back to our OWN last-known
                // cache (not a server-side JSON) so prefs/channels aren't wiped to defaults.
                try { const cached = localStorage.getItem(prefsCacheKey); if (cached) this.preferences = JSON.parse(cached) || {}; } catch (e) {}
            }
            // Load channel preferences (each channel can have its own webhook)
            this.channelPrefs = this.preferences.channelPrefs || {};
            // Load bot favorites
            this.botFavorites = this.preferences.botFavorites || [];

            // Load character password for auto-login
            const pwRes = await fetch(this.apiUrl('api/characters.php?action=get_password'));
            const pwData = await pwRes.json();
            if (pwData.success && pwData.password) {
                this.characterPassword = pwData.password;
            }

            // Load MIP conditions
            await this.loadMipConditions();

            // Load prompts from localStorage
            this.loadPrompts();
        } catch (e) {
            console.error('Failed to load settings:', e);
        }
    }

    applyPreferences() {
        const output = document.getElementById('mud-output');
        const mipBar = document.getElementById('mip-status-bar');
        if (!output) return;

        const prefs = this.preferences;

        const splitTop = document.getElementById('split-top');
        const splitBottom = document.getElementById('split-bottom');

        // Push font vars to documentElement (root) too. CSS custom properties
        // only cascade DOWN the DOM, so setting them on #mud-output alone
        // leaves siblings like #chat-window without access. Anything that
        // references var(--mud-font*) — chat panel, popouts, future widgets —
        // now inherits from :root. Confirmed bug 2026-05-05: chatmon font was
        // falling back to browser default (~16px) while terminal honored prefs.
        const root = document.documentElement;
        if (prefs.fontFamily) {
            root.style.setProperty('--mud-font', prefs.fontFamily);
            root.style.setProperty('--mud-font-family', prefs.fontFamily);
            output.style.setProperty('--mud-font', prefs.fontFamily);
            if (mipBar) mipBar.style.setProperty('--mud-font', prefs.fontFamily);
            splitTop?.style.setProperty('--mud-font', prefs.fontFamily);
            splitBottom?.style.setProperty('--mud-font', prefs.fontFamily);
        }
        const isMobileDevice = window.innerWidth <= 768;
        const effectiveFontSize = isMobileDevice
            ? (prefs.fontSizeMobile || prefs.fontSize || 14)
            : (prefs.fontSize || 14);
        if (effectiveFontSize) {
            root.style.setProperty('--mud-font-size', effectiveFontSize + 'px');
            output.style.setProperty('--mud-font-size', effectiveFontSize + 'px');
            if (mipBar) mipBar.style.setProperty('--mud-font-size', effectiveFontSize + 'px');
            splitTop?.style.setProperty('--mud-font-size', effectiveFontSize + 'px');
            splitBottom?.style.setProperty('--mud-font-size', effectiveFontSize + 'px');
        }
        if (prefs.textColor) {
            output.style.setProperty('--mud-text-color', prefs.textColor);
            splitTop?.style.setProperty('--mud-text-color', prefs.textColor);
            splitBottom?.style.setProperty('--mud-text-color', prefs.textColor);
        }
        if (prefs.backgroundColor) {
            output.style.setProperty('--mud-bg-color', prefs.backgroundColor);
        }

        // Apply MIP debug setting
        if (prefs.mipDebug !== undefined) {
            this.mipDebug = prefs.mipDebug;
            // Update server if MIP is enabled
            if (this.mipEnabled) {
                this.connection?.setMip(true, this.mipId, this.mipDebug);
            }
        }

        // Restore ChatMon state (desktop only)
        const isMobile = window.innerWidth <= 768;
        if (!isMobile) {
            // Restore anchor position
            if (prefs.chatWindowMode) {
                this.chatWindowMode = prefs.chatWindowMode;
            }
            // Restore open state - actually open the window if it was open
            if (prefs.chatWindowOpen && !this.chatWindowOpen) {
                // Defer to ensure DOM is ready, use openChatWindow to avoid re-saving
                setTimeout(() => this.openChatWindow(), 0);
            }
        }

        // Update MIP-dependent UI (HP bar, ChatMon button)
        this.updateMipDependentUI(prefs.mipEnabled !== false);

        // Apply individual MIP element visibility (room name, exits, guild, etc.)
        this.updateMipElementVisibility();

        // Handle wake lock preference
        if (prefs.wakeLock) {
            this.requestWakeLock();
        } else {
            this.releaseWakeLock();
        }

        // Apply history size
        if (prefs.historySize) {
            this.maxHistorySize = prefs.historySize;
            // Trim history if it exceeds new size
            while (this.commandHistory.length > this.maxHistorySize) {
                this.commandHistory.pop();
            }
        }

        // Restart idle checker if setting changed (deadman switch)
        if (this.connection && this.connection.connected) {
            this.startIdleChecker();
        }
    }

    // Wake Lock API - prevents screen from sleeping
    async requestWakeLock() {
        if (!('wakeLock' in navigator)) {
            console.log('Wake Lock API not supported');
            return;
        }

        // Set up visibility handler only once
        if (!this.wakeLockVisibilityHandlerAdded) {
            this.wakeLockVisibilityHandlerAdded = true;
            document.addEventListener('visibilitychange', () => {
                if (document.visibilityState === 'visible' && this.preferences.wakeLock) {
                    // Delay wake lock request slightly to avoid conflicts on PWA resume
                    setTimeout(() => this.requestWakeLock(), 100);
                }
            });
        }

        try {
            this.wakeLockSentinel = await navigator.wakeLock.request('screen');
            console.log('Wake lock acquired');
        } catch (err) {
            console.log('Wake lock request failed:', err.message);
        }
    }

    releaseWakeLock() {
        if (this.wakeLockSentinel) {
            this.wakeLockSentinel.release();
            this.wakeLockSentinel = null;
            console.log('Wake lock released manually');
        }
    }

    // Health check to detect zombie WebSocket connections
    // Sends a ping, expects a response within timeout
    // If no response, connection is dead - force reconnect
    verifyConnectionHealth(timeoutMs = 5000) {
        // Don't stack health checks
        if (this.healthCheckPending) {
            console.log('Health check already pending, skipping');
            return;
        }

        // Only check if fully connected and authenticated
        if (!this.connection || !this.connection.socket ||
            this.connection.socket.readyState !== WebSocket.OPEN ||
            !this.connection.authenticated) {
            console.log('Not fully connected, skipping health check');
            return;
        }

        console.log('Starting health check...');
        this.healthCheckPending = true;

        const sent = this.connection.send('health_check');
        if (!sent) {
            console.log('Failed to send health check');
            this.healthCheckPending = false;
            return;
        }

        // If no response within 5 seconds, connection is zombie
        this.healthCheckTimeout = setTimeout(() => {
            console.log('Health check timeout - connection is zombie, reconnecting...');
            this.healthCheckPending = false;
            this.healthCheckTimeout = null;

            // Force close zombie socket and reconnect cleanly
            // Use reconnect() which nulls out onclose/onerror/onmessage
            // handlers before closing, preventing a duplicate auto-reconnect race
            if (this.connection) {
                this.connection.reconnect();
            }
        }, timeoutMs);
    }

    // Called when server responds to health check
    onHealthCheckResponse() {
        if (this.healthCheckTimeout) {
            clearTimeout(this.healthCheckTimeout);
            this.healthCheckTimeout = null;
        }
        this.healthCheckPending = false;
    }

    // Start periodic health checks (every 30 seconds)
    startPeriodicHealthCheck() {
        this.stopPeriodicHealthCheck();
        this.healthCheckInterval = setInterval(() => {
            this.verifyConnectionHealth();
        }, 30000);
    }

    // Stop periodic health checks
    stopPeriodicHealthCheck() {
        if (this.healthCheckInterval) {
            clearInterval(this.healthCheckInterval);
            this.healthCheckInterval = null;
        }
        // Also clear any pending health check
        if (this.healthCheckTimeout) {
            clearTimeout(this.healthCheckTimeout);
            this.healthCheckTimeout = null;
        }
        this.healthCheckPending = false;
    }

    // Start idle disconnect checker (deadman switch)
    // Disconnects if user hasn't manually typed a command in X minutes
    startIdleChecker() {
        this.stopIdleChecker();

        const idleMinutes = this.preferences.idleDisconnectMinutes;
        if (!idleMinutes || idleMinutes <= 0) {
            return; // Disabled
        }

        const idleTimeoutMs = idleMinutes * 60 * 1000;

        // Check every 30 seconds
        this.idleCheckInterval = setInterval(() => {
            const idleMs = Date.now() - this.lastUserInput;
            const idleMinutesElapsed = Math.floor(idleMs / 60000);

            // Warn at 1 minute before disconnect
            if (idleMs >= idleTimeoutMs - 60000 && idleMs < idleTimeoutMs - 55000) {
                this.appendOutput(`Warning: You will be disconnected in 1 minute due to inactivity. Type any command to stay connected.`, 'system');
                this.playNotificationSound();
            }

            // Disconnect when timeout reached
            if (idleMs >= idleTimeoutMs) {
                this.appendOutput(`Disconnecting after ${idleMinutes} minutes of inactivity.`, 'system');
                this.stopIdleChecker();
                if (this.connection) {
                    this.connection.disconnect(true);  // idle deadman → real close
                }
            }
        }, 30000);

        // Reset last input time when starting
        this.lastUserInput = Date.now();
    }

    // Stop idle disconnect checker
    stopIdleChecker() {
        if (this.idleCheckInterval) {
            clearInterval(this.idleCheckInterval);
            this.idleCheckInterval = null;
        }
    }

    // Get set of enabled class IDs
    getEnabledClassIds() {
        return new Set(
            this.classes
                .filter(c => c.enabled !== false)
                .map(c => c.id)
        );
    }

    // Filter triggers/aliases by enabled classes
    getFilteredTriggers() {
        const enabledClasses = this.getEnabledClassIds();
        const allClassIds = new Set(this.classes.map(c => c.id));
        return this.triggers.filter(t => {
            // If no class assigned or orphaned (class was deleted), always include
            if (!t.class || !allClassIds.has(t.class)) return true;
            // If class assigned, check if class is enabled
            return enabledClasses.has(t.class);
        });
    }

    getFilteredAliases() {
        const enabledClasses = this.getEnabledClassIds();
        const allClassIds = new Set(this.classes.map(c => c.id));
        return this.aliases.filter(a => {
            // If no class assigned or orphaned (class was deleted), always include
            if (!a.class || !allClassIds.has(a.class)) return true;
            // If class assigned, check if class is enabled
            return enabledClasses.has(a.class);
        });
    }

    getFilteredTickers() {
        const enabledClasses = this.getEnabledClassIds();
        const allClassIds = new Set(this.classes.map(c => c.id));
        return this.tickers.filter(t => {
            // If ticker is disabled, exclude
            if (!t.enabled) return false;
            // If no class assigned or orphaned (class was deleted), always include
            if (!t.class || !allClassIds.has(t.class)) return true;
            // If class assigned, check if class is enabled
            return enabledClasses.has(t.class);
        });
    }

    // Send filtered triggers and aliases to server
    sendFilteredTriggersAndAliases() {
        // Deliberate deletes ride along as `removed` ids (see _noteRemoved); kept
        // queued if the socket is down so they land on the next successful push.
        if (this.connection.setTriggers(this.getFilteredTriggers(), this._takeRemoved('triggers'))) this._clearRemoved('triggers');
        if (this.connection.setAliases(this.getFilteredAliases(), this._takeRemoved('aliases'))) this._clearRemoved('aliases');
        if (this.connection.setTickers(this.getFilteredTickers(), this._takeRemoved('tickers'))) this._clearRemoved('tickers');
        this.sendDiscordPrefsToServer();
        // Phase 3 step 2 (2026-07-11): NO variable push at connect — resume is
        // pull-only (session_resumed delivers the server store). Legit ops queued
        // during a brief blip still flush via the before-every-command flush; a
        // suspended tab's stale queue is dropped by the age guard in _sendVarOps.
        // Functions: same empty-guard as events below — a fresh page load pushing
        // {} here (before the startup #read defines them) wiped server functions.
        if (Object.keys(this.functions || {}).length > 0) this.syncFunctionsToServer();
        // set_events is a full replace with no server-side protection: a fresh
        // page load pushing {} here (before the startup-script #read registers
        // handlers) wiped the server's handlers (review F2 / audit window 3).
        // Only push when we actually have handlers; deliberate deletions sync
        // immediately via cmdUnevent instead.
        if (Object.keys(this.eventHandlers || {}).length > 0) this.syncEventsToServer();
        // Send packet_patch preference to server
        const ppVal = this.preferences.packetPatch ?? 1.0;
        this.connection.send('set_packet_patch', { value: ppVal });
    }

    // Send Discord preferences to server for server-side notifications (works when browser closed)
    // Also carries the IFTTT maker key so server-side IFTTT notifications work when the browser is closed.
    sendDiscordPrefsToServer() {
        const charName = window.WMT_CONFIG?.characterName || 'WMT Client';
        const iftttKey = (window.WMT_CONFIG?.isAdmin && this.preferences?.iftttKey) || '';
        const suppressSelfAlerts = !!this.preferences?.suppressSelfAlerts;
        const suppressAfkAlerts = !!this.preferences?.suppressAfkAlerts;
        this.connection.setDiscordPrefs(this.channelPrefs, charName, iftttKey, suppressSelfAlerts, suppressAfkAlerts);
    }

    setupConnection() {
        // Use configured WebSocket URL or fall back to default
        const wsUrl = window.WMT_CONFIG?.wsUrl || `ws://${window.location.hostname}:8080`;
        const wsToken = window.WMT_CONFIG?.wsToken || null;
        const userId = window.WMT_CONFIG?.userId || null;
        const characterId = window.WMT_CONFIG?.characterId || null;
        const characterName = window.WMT_CONFIG?.characterName || null;
        const isWizard = window.WMT_CONFIG?.isWizard || false;

        this.connection = new MudConnection({
            wsUrl: wsUrl,
            wsToken: wsToken,
            userId: userId,
            characterId: characterId,
            characterName: characterName,
            isWizard: isWizard,
            packetPatch: this.preferences.packetPatch ?? 1.0,
            onConnect: (bridgeMode) => this.onConnect(bridgeMode),
            onDisconnect: () => this.onDisconnect(),
            onMessage: (data) => this.onMessage(data),
            onError: (error) => this.onError(error),
            onStatusChange: (status) => this.updateConnectionStatus(status),
            onSessionResumed: (mudConnected, variables) => this.onSessionResumed(mudConnected, variables),
            onSessionInit: () => this.onSessionInit()
        });

        // Reset ANSI carry-over on every outbound command. Color persists
        // across MUD lines (so multi-line room descriptions render correctly)
        // but a new command starts a fresh action — its response shouldn't
        // inherit color from whatever the previous output left dangling.
        // Wraps both user-typed commands and bot/script-dispatched ones.
        const _origSendCommand = this.connection.sendCommand.bind(this.connection);
        this.connection.sendCommand = (command, raw) => {
            this._ansiCarry = '';
            // Flush any pending (debounced) variable sync BEFORE the command goes out,
            // so the server has the latest vars before it expands/substitutes this
            // command. Fixes the recurring bot-start race where a client-set var
            // (e.g. secon's `#var secstepnumber 1`) arrived on the 100ms debounce
            // AFTER the dependent command (secwalk), so the server substituted
            // `secstep$secstepnumber` against a missing var. See memory:
            // project_var_sync_flush_before_command.
            this._flushPendingVarSync();
            const r = _origSendCommand(command, raw);
            // Map dead-reckoning: when YOU send a single bare direction, step the marker
            // on the cached graph instantly (we know the exact direction — no ambiguity,
            // no round-trip). MIP/server reckon then confirms or corrects it.
            if (!raw) this._mapOptimisticStep(command);
            return r;
        };

        this.connection.connect();
    }

    onConnect(bridgeMode = false) {
        // bridgeMode: server restart with bridge — stay silent, just send triggers.
        // The real session type (session_resumed or session_new) will follow
        // after the bridge responds.
        if (!bridgeMode) {
            this.appendOutput('Connected to WebSocket server.', 'system');
        }
        this.passwordSent = false; // Reset for new connection
        this.mipStarted = false; // Reset MIP flag
        this._ansiCarry = ''; // Reset cross-line ANSI color state
        this.pendingReconnect = false; // Clear so duplicate name-send in onMessage doesn't fire

        // Start periodic health checks to detect zombie connections
        this.startPeriodicHealthCheck();

        // Start idle disconnect checker (deadman switch)
        this.startIdleChecker();

        // Fire SESSION_CONNECTED event (skip in bridgeMode — fires after session type resolves)
        if (!bridgeMode) {
            this.fireEvent('SESSION_CONNECTED');
        }

        // Run startup script if configured (skip in bridgeMode — will run after session type resolves)
        if (!bridgeMode && this.preferences.startupScript) {
            this.cmdRead([this.preferences.startupScript]);
        }

        // Tell the proxy which server to connect to
        const mudHost = window.WMT_CONFIG.mudHost || '3k.org';
        const mudPort = window.WMT_CONFIG.mudPort || 3000;
        this.connection.setServer(mudHost, mudPort);

        // Save any pending alias migration (matchType fix from load)
        if (this._pendingAliasMigration) {
            this._pendingAliasMigration = false;
            this.saveAliases();
        }

        // Send triggers and aliases to server (filtered by enabled classes)
        this.sendFilteredTriggersAndAliases();

        // MIP is now enabled after successful login (see onMessage password handling)

        // Send character name to MUD after connection (skip in bridgeMode —
        // if bridge resume succeeds, MUD is already logged in;
        // if it fails, server will send a non-bridgeMode session_new for login)
        if (!bridgeMode && !this.loginBlocked) {
            const charName = window.WMT_CONFIG.newMudChar || window.WMT_CONFIG.characterName;
            const serverName = mudHost.includes('3scapes') ? '3Scapes' : '3K';
            if (charName) {
                setTimeout(() => {
                    // Single name-send guard (2026-06-13). On a fresh login BOTH this
                    // (onConnect, 1500ms) and the pendingReconnect "Connected to" handler
                    // (500ms) fire ~1s apart and send the char name twice → the 2nd lands
                    // on the password prompt → "Incorrect password" on the first login
                    // (mimic/elminster). Debounce: ignore a 2nd name send within 4s of the
                    // first. Real re-logins are always many seconds apart (you're in-game
                    // between them), so this only blocks the buggy rapid double-send — and
                    // it needs no reset state, so it can never get stuck at the name prompt.
                    if (Date.now() - (this._lastNameSentAt || 0) < 4000) return;
                    this._lastNameSentAt = Date.now();
                    const nameLower = charName.toLowerCase();
                    if (window.WMT_CONFIG.newMudChar) {
                        this.appendOutput(`Sending character name to ${serverName} for registration...`, 'system');
                    } else {
                        this.appendOutput(`Sending character name to ${serverName}...`, 'system');
                    }
                    // loginName: the server's login gate lets an auto-login name through
                    // even when it isn't the slot name (new-character registration).
                    this.connection.send('command', { command: nameLower, raw: false, loginName: true });
                    // Clear the newMudChar flag so it doesn't resend on reconnect
                    window.WMT_CONFIG.newMudChar = '';
                    // Remove the query parameter from URL without reload
                    if (window.location.search.includes('newchar')) {
                        window.history.replaceState({}, document.title, 'app.php');
                    }
                }, 1500);
            }
        }
    }

    onSessionInit() {
        // Bridge mode: server needs triggers before it can resume/init the bridge connection.
        // Send triggers and aliases now. The real session_new or session_resumed will follow.
        this.sendFilteredTriggersAndAliases();
    }

    onSessionResumed(mudConnected, serverVariables) {
        // Precise MUD-liveness signal: a resumed session reflects whether the MUD link
        // is actually up, correcting the WS-level 'connected' status. Keeps a resumed-
        // but-MUD-down session from being treated as live for auto-reconnect.
        if (this.connection) this.connection.mudLinkDead = !mudConnected;
        // Called when reconnecting to an existing session (e.g., after app switch)
        // Restore server-side variables (bot state like $secstepnumber survives refresh)
        if (serverVariables && Object.keys(serverVariables).length > 0) {
            Object.assign(this.variables, serverVariables);
        }

        // Restart periodic health checks
        this.startPeriodicHealthCheck();

        // Restart idle checker and reset last input time
        this.lastUserInput = Date.now();
        this.startIdleChecker();

        // Fire SESSION_RESUMED event
        this.fireEvent('SESSION_RESUMED');

        // Detect brief reconnects (WiFi blips) vs. page refresh or long disconnects
        // lastDisconnectTime is null on fresh page load, so refreshes always show messages
        const briefReconnect = this.lastDisconnectTime &&
            (Date.now() - this.lastDisconnectTime < 5000);
        this.lastDisconnectTime = null;
        this.reconnectingSince = null;

        // Reload triggers/aliases/tickers from the API (source of truth),
        // THEN sync to server, THEN run the startup script. This MUST be
        // sequential — loadSettings replaces this.triggers with the disk
        // version, and cmdRead adds to it. If they run concurrently,
        // loadSettings' .then() overwrites cmdRead's additions with the
        // stale disk copy. The race was hidden when the disk set matched
        // the startup-loaded set (no net change), but surfaced when a
        // persist failure reduced the disk set below what the scripts
        // produce. Fixed 2026-04-12.
        this.loadSettings().then(() => {
            this.sendFilteredTriggersAndAliases();

            // Run the startup script AFTER loadSettings completes so
            // cmdRead's trigger additions aren't overwritten by the
            // disk-loaded set.
            // _resumeInitRead: on a RESUME the startup #var block is
            // init-if-absent (see cmdVar) — the server's live variable store
            // (just adopted above) is authoritative, and force-resetting it
            // killed running bots on multi-device hops.
            const runStartup = () => {
                this._resumeInitRead = true;
                Promise.resolve(this.cmdRead([this.preferences.startupScript]))
                    .catch(() => {})
                    .finally(() => { this._resumeInitRead = false; });
            };
            if (mudConnected) {
                if (!briefReconnect && this.preferences.startupScript) {
                    runStartup();
                }
            } else if (this.preferences.startupScript) {
                runStartup();
            }
        });

        if (mudConnected) {
            if (!briefReconnect) {
                this.appendOutput('Session resumed - MUD connection active.', 'system');
            }
            // Re-send triggers and aliases in case they changed
            this.sendFilteredTriggersAndAliases();
            // Re-enable MIP if it was enabled - proxy lost settings on WebSocket reconnect
            if (this.preferences.mipEnabled !== false) {
                if (briefReconnect) this._silentMipEnable = true;
                this.enableMip();
            }
        } else {
            // MUD disconnected while we were away — reconnect without full onConnect().
            // onConnect() blindly sends character name on a 1500ms timer which causes
            // double-send issues. Instead, use pendingReconnect which waits for the
            // "Connected to" message (meaning MUD TCP is actually ready).
            this.appendOutput('Session resumed - MUD was disconnected.', 'system');
            this.appendOutput('Reconnecting to MUD...', 'system');
            this.passwordSent = false;
            this.mipStarted = false;
            this.pendingReconnect = true;
            this.connection.setServer(
                window.WMT_CONFIG.mudHost || '3k.org',
                window.WMT_CONFIG.mudPort || 3000
            );
            this.sendFilteredTriggersAndAliases();
        }
    }

    onDisconnect() {
        this.mipReady = false;  // Reset so conditions don't fire on stale data after reconnect
        // Stop health checks when disconnected
        this.stopPeriodicHealthCheck();
        // Stop idle checker when disconnected
        this.stopIdleChecker();

        // Track disconnect time for brief reconnect suppression
        // On fresh page load this is null, so page-refresh reconnects always show messages
        this.lastDisconnectTime = Date.now();

        // Fire SESSION_DISCONNECTED event
        this.fireEvent('SESSION_DISCONNECTED');

        // Only show disconnect message if it was intentional or we've given up reconnecting
        // Otherwise, stay quiet and let the reconnect happen - session resume will confirm success
        if (this.connection && (this.connection.intentionalDisconnect ||
            this.connection.reconnectAttempts >= this.connection.maxReconnectAttempts)) {
            this.appendOutput('Disconnected from server.', 'system');
        }
    }

    onMessage(data) {
        switch (data.type) {
            case 'mud':
                // Check for password prompt and auto-send password.
                // Strip ANSI color codes BEFORE the substring match — a runaway
                // substitute trigger like Sub: sword can wrap the "sword" inside
                // "Password:" with color codes, breaking the literal includes()
                // check and stalling auto-login (observed 2026-05-01).
                if (!this.passwordSent && !this.loginBlocked && this.characterPassword && data.line) {
                    const stripped = data.line.replace(/\x1b\[[0-9;]*m/g, '');
                    if (stripped.includes('Password:') || stripped.match(/password\s*:/i)) {
                        this.passwordSent = true;
                        // Send synchronously — the previous 500ms setTimeout
                        // opened a race window where ANY other browser code
                        // (tickers firing, startup-script commands, MIP
                        // handshake) could fire a sendCommand in between
                        // detecting the password prompt and sending the
                        // password. Those interleaved commands would arrive
                        // at the MUD as the password attempt, producing
                        // bogus "Incorrect password." rejections — which
                        // left -1 Logon zombies on the MUD as users got
                        // kicked + auto-retried. Sending in the same tick
                        // as the prompt detection means nothing else can
                        // race ahead of it. (Reported by Nathan 2026-05-06,
                        // confirmed via session log analysis.)
                        this.appendOutput('Sending password...', 'system');
                        this.connection.sendCommand(this.characterPassword);
                    }
                }

                // The MUD refuses a login when the character is already connected
                // and ACTIVE (not linkdead). Re-sending name/password just loops and
                // spawns more duplicate-login attempts (the 2026-06-02 lockout
                // symptom). Detect it, stop auto-login, tell the user how to recover.
                // (Linkdead is the reconnectable case — 3K relinks you — leave it.)
                //
                // BUT (2026-12-14): 3K prints that same line and then TAKES THE CHARACTER
                // OVER ("welcomes you back from linkdeath") — every logged occurrence since
                // June (3/3) ended in relink_complete within a second. Declaring the
                // conflict on the line itself told Nathan "auto-login stopped" while he was
                // in fact logged in, and left auto-reconnect switched off. So wait: only
                // declare it if no takeover follows; a takeover clears it.
                if (!this.loginBlocked && data.line) {
                    const lc = data.line.replace(/\x1b\[[0-9;]*m/g, '');
                    if (/currently logged in and active/i.test(lc)) {
                        this.passwordSent = true;   // never auto-send the password into it meanwhile
                        if (this._activeConflictTimer) clearTimeout(this._activeConflictTimer);
                        this._activeConflictTimer = setTimeout(() => {
                            this._activeConflictTimer = null;
                            this.handleActiveLoginConflict();
                        }, 6000);
                    }
                }
                if (data.line && data.line.includes('welcomes you back from linkdeath')) {
                    if (this._activeConflictTimer) { clearTimeout(this._activeConflictTimer); this._activeConflictTimer = null; }
                    if (this.loginBlocked) {    // declared already (late takeover): we are in — undo the block
                        this.loginBlocked = false;
                        if (this.connection) this.connection.mudLinkDead = false;
                    }
                }

                // For guest logins or manual logins - detect login success messages
                // Use fixed delays instead of trying to detect "jump" room (wizards skip it)
                if (!this.mipStarted && this.preferences.mipEnabled !== false && data.line) {
                    // Linkdeath recovery - character is already in world, use shorter delay
                    if (data.line.includes('welcomes you back from linkdeath')) {
                        this.mipStarted = true;
                        setTimeout(() => {
                            this.enableMip();
                        }, 4000);  // 4 seconds for linkdeath
                    }
                    // Fresh login - use fixed delay to ensure player is fully in-world
                    // This works for both normal players (who jump) and wizards (who skip stasis)
                    // Support both 3Kingdoms and 3Scapes
                    else if (!data.line.includes('linkdeath') &&
                             (data.line.includes('3Kingdoms welcomes you') ||
                              data.line.includes('entering 3Kingdoms') ||
                              data.line.includes('3Scapes welcomes you') ||
                              data.line.includes('entering 3Scapes'))) {
                        this.mipStarted = true;
                        setTimeout(() => {
                            this.enableMip();
                        }, 10000);  // 10 seconds for fresh login
                    }
                }

                this.appendOutput(data.line, 'mud', {
                    highlight: data.highlight,
                    sound: data.sound
                });
                break;

            case 'system':
                if (data.subtype === 'status_only') {
                    // Brief status update (e.g., server restart in bridge mode) — don't clutter output
                    this.updateConnectionStatus('reconnecting');
                    break;
                }
                this.appendOutput(data.message, 'system');
                // Detect MUD connection closed
                if (data.message && data.message.includes('Connection to MUD closed')) {
                    this.updateConnectionStatus('mud_disconnected');
                }
                // Detect successful MUD connection
                if (data.message && data.message.includes('Connected to') && data.message.includes('!')) {
                    this.updateConnectionStatus('connected');
                }
                // Handle reconnect - send credentials when MUD connection is restored
                if (this.pendingReconnect && data.message && data.message.includes('Connected to')) {
                    this.pendingReconnect = false;
                    // Send character name after short delay (guarded — see onConnect:
                    // only one path sends per connection, preventing the double-send).
                    setTimeout(() => {
                        if (Date.now() - (this._lastNameSentAt || 0) < 4000) return;  // debounce double-send (see onConnect)
                        const charName = window.WMT_CONFIG.characterName;
                        if (charName) {
                            this._lastNameSentAt = Date.now();
                            this.appendOutput('Sending character name...', 'system');
                            this.connection.send('command', { command: charName.toLowerCase(), raw: false, loginName: true });
                        }
                    }, 500);
                }
                break;

            case 'error':
                this.appendOutput(data.message, 'error');
                break;

            case 'session_taken':
                // Another device took over this session
                this.appendOutput('Session taken over by another device. Refresh to reconnect.', 'system');
                this.updateConnectionStatus('disconnected');
                break;

            case 'quit_detected':
                // User typed 'quit' in MUD — suppress auto-reconnect
                if (this.connection) {
                    this.connection.intentionalDisconnect = true;
                    this.connection.reconnectAttempts = this.connection.maxReconnectAttempts;
                }
                break;

            case 'mud_reconnect':
                // A known active-login conflict is in effect — do NOT auto-retry the
                // login (it would just re-loop). The user must click Reconnect.
                if (this.loginBlocked) break;
                // Bridge came back after restart — re-establish MUD connection
                this.appendOutput('Reconnecting to MUD...', 'system');
                this.passwordSent = false;
                this.mipStarted = false;
                this.pendingReconnect = true; // Sends character name when "Connected to" arrives
                this.connection.setServer(
                    window.WMT_CONFIG.mudHost || '3k.org',
                    window.WMT_CONFIG.mudPort || 3000
                );
                this.sendFilteredTriggersAndAliases();
                break;

            case 'broadcast':
                // Admin broadcast message - display prominently in terminal
                this.appendOutput('', 'system');
                this.appendOutput('============== WMT Client Broadcast ===============', 'system');
                this.appendOutput(data.message, 'system');
                this.appendOutput('===================================================', 'system');
                this.appendOutput('', 'system');
                // Also add to ChatMon so user doesn't miss it
                this.appendChatMessage(`[WMT Client Broadcast] ${data.message}`, 'system', 'broadcast');
                // Play notification sound if available
                this.playSound('beep');
                break;

            case 'keepalive_ack':
                // Keepalive acknowledged
                break;

            case 'health_ok':
                // Health check response - connection is alive
                this.onHealthCheckResponse();
                break;

            case 'client_command':
                // Execute client-side command(s) from trigger/alias (silent - no confirmation output).
                // May contain semicolons for bundled commands (e.g., after #class {read}).
                // Queue commands sequentially to prevent race conditions — e.g., #class {kill}
                // followed by #class {read} must complete in order, not overlap.
                if (data.command) {
                    const cmd = data.command;
                    this._clientCmdQueue = (this._clientCmdQueue || Promise.resolve()).then(() => {
                        this._silent = true;
                        return this.executeCommandString(cmd).finally(() => {
                            this._silent = false;
                        });
                    }).catch((e) => {
                        console.error('CLIENT_CMD_ERR:', e);
                    });
                }
                break;

            case 'var_update':
                // Server-side variable change (from #math/#var/#format/#cat/#replace in alias/trigger
                // expansion — and, since Phase 3 Step 3, typed #var/#math/#unvar routed to the server).
                this._applyVarUpdate(data);
                break;

            case 'delay_list':
                // Phase 3 Step 5a: server's answer to a typed #delay list / #undelay.
                this._onDelayList(data);
                break;

            case 'authoritative_state':
                // Server is telling us the canonical DB state of aliases/triggers/tickers.
                // Replace our in-memory copies so subsequent bulk_replace messages are
                // idempotent — eliminates the "stale browser clobbers admin edit on
                // reconnect after a deploy" race.
                //
                // Defensive check: only replace when the incoming list is non-empty.
                // The server skips empty fields, but if one slips through (or an old
                // server build sends []), we DON'T want to wipe a populated in-memory
                // copy that came from the JSON safety-net fallback for a character
                // whose DB hasn't been backfilled yet.
                {
                    let panelsToRefresh = [];
                    if (Array.isArray(data.aliases) && data.aliases.length > 0) {
                        this.aliases = data.aliases;
                        panelsToRefresh.push('aliases');
                    }
                    if (Array.isArray(data.triggers) && data.triggers.length > 0) {
                        this.triggers = data.triggers;
                        panelsToRefresh.push('triggers');
                    }
                    if (Array.isArray(data.tickers) && data.tickers.length > 0) {
                        this.tickers = data.tickers;
                        panelsToRefresh.push('tickers');
                    }
                    for (const p of panelsToRefresh) {
                        if (this.currentPanel === p) this.loadPanelContent(p);
                    }
                    if (panelsToRefresh.length > 0 && document.getElementById('scripts-sidebar')?.classList.contains('open')) {
                        this.renderScriptsSidebar();
                    }
                }
                break;

            case 'disable_trigger':
                // Server detected a trigger loop - disable the offending trigger
                if (data.triggerId) {
                    const trigger = this.triggers.find(t => t.id === data.triggerId);
                    if (trigger && trigger.enabled) {
                        trigger.enabled = false;
                        this.saveTriggers();
                        this.renderScriptsSidebar();
                    }
                }
                break;

            case 'remove_trigger':
                // Server removed a trigger (e.g., oneshot that fired)
                if (data.triggerId) {
                    const idx = this.triggers.findIndex(t => t.id === data.triggerId);
                    if (idx !== -1) {
                        this.triggers.splice(idx, 1);
                        this.saveTriggers();
                    }
                }
                break;

            case 'trigger_chatmon':
                // Trigger sent a message to ChatMon
                if (data.message) {
                    this.appendChatMessage(data.message, 'trigger', data.channel || 'trigger', '', { timestamp: data.ts });
                }
                break;

            case 'mip_stats':
                // Update MIP status bar with stats from server
                if (data.stats) {
                    this.updateMipStatusBar(data.stats);
                    // Update server info (uptime/reboot)
                    this.updateServerInfo(data.stats);
                    // When debug is on, also log parsed guild lines
                    if (this.mipDebug && (data.stats.gline1Raw || data.stats.gline2Raw)) {
                        if (data.stats.gline1Raw) {
                            this.appendOutput(`[MIP I (gline1)] ${data.stats.gline1Raw}`, 'system');
                        }
                        if (data.stats.gline2Raw) {
                            this.appendOutput(`[MIP J (gline2)] ${data.stats.gline2Raw}`, 'system');
                        }
                    }
                }
                break;

            case 'chat_clear':
                // Server is about to replay chat history — clear existing to avoid duplicates
                {
                    const chatOutput = document.getElementById('chat-output');
                    if (chatOutput) chatOutput.innerHTML = '';
                    if (this.chatPopoutWindow && !this.chatPopoutWindow.closed) {
                        const popout = this.chatPopoutWindow.document.getElementById('chat-output');
                        if (popout) popout.innerHTML = '';
                    }
                    // Reset "↓ N new" pill on both surfaces — the count from the
                    // previous session shouldn't carry over into the replay.
                    this.resetChatNewPill('main');
                    this.resetChatNewPill('popout');
                    // A replay burst (chat history) arrives immediately after this.
                    // Suppress alert dings for it so a refresh doesn't stack a dozen
                    // sounds into a loud distorted blast. Cleared ~900ms after the last
                    // replayed message; live messages after that ding normally.
                    this._chatReplaying = true;
                    clearTimeout(this._chatReplayTimer);
                    this._chatReplayTimer = setTimeout(() => { this._chatReplaying = false; }, 900);
                }
                break;

            case 'mip_chat':
                // Handle MIP chat/tell messages
                if (data.message) {
                    // suppressAlert: server already evaluated the "no alerts from self"
                    // preference + sender match. Outbound tells fall back to noSound too.
                    // _chatReplaying: during the post-reconnect replay burst, don't ding.
                    this.appendChatMessage(data.message, data.chatType, data.channel, data.rawText, { noSound: data.outbound || data.suppressAlert || this._chatReplaying, timestamp: data.ts });
                    if (this._chatReplaying) {
                        clearTimeout(this._chatReplayTimer);
                        this._chatReplayTimer = setTimeout(() => { this._chatReplaying = false; }, 900);
                    }
                }
                break;

            case 'map_context':
                // Map room data from server (vnum-based lookup in map DB)
                if (data.room) {
                    this.lastMapContext = data;
                    this.renderMap(data);
                }
                break;

            case 'mip_debug':
                // Show raw MIP data when debug mode is on
                if (this.mipDebug) {
                    this.appendOutput(`[MIP ${data.msgType}] ${data.msgData}`, 'system');
                }
                break;

            case 'mud_file':
                // Guild-file download assembled by the server (CDF/CCF/CEF).
                this._onMudFile(data);
                break;

            case 'mud_file_uploaded':
                // Server finished streaming our edited file back to the MUD.
                this._onFileUploaded(data.filename);
                break;

            // --- Wizard FTP file editor (project_ftp_wizard_editor) ---
            // Any successful FTP reply clears a lingering transient foot error
            // (errors otherwise stuck for the whole connection — mimic 2026-08-07).
            case 'ftp_connected': this._ftpFootErrorClear(); this._onFtpConnected(data); break;
            case 'ftp_error':     this._onFtpError(data); break;
            case 'ftp_list':      this._ftpFootErrorClear(); this._onFtpList(data); break;
            case 'ftp_file':      this._ftpFootErrorClear(); this._onFtpFile(data); break;
            case 'ftp_saved':     this._ftpFootErrorClear(); this._onFtpSaved(data); break;
            case 'ftp_mkdir_ok':  this._ftpFootErrorClear(); this._onFtpMkdirOk(data); break;
            case 'ftp_deleted':   this._ftpFootErrorClear(); this._onFtpDeleted(data); break;
            case 'ftp_renamed':   this._ftpFootErrorClear(); this._onFtpRenamed(data); break;
            case 'ftp_rmdir_ok':  this._ftpFootErrorClear(); this._onFtpRmdirOk(data); break;
            case 'var_query_result': this._onVarQueryResult(data); break;

            case 'bot_status': {
                const prevActive = this.botState.active;
                const prevPaused = this.botState.paused;
                this.botState = {
                    active: data.active,
                    paused: data.paused,
                    step: data.step,
                    totalSteps: data.totalSteps,
                    inCombat: data.inCombat,
                    stats: data.stats || { mobs: 0, startTime: null },
                    foundMob: data.foundMob,
                    name: data.name || ''
                };
                // Only re-render on state transitions (active/paused changed).
                // When active, the 1s stats timer handles incremental display updates.
                if (data.active !== prevActive || data.paused !== prevPaused) {
                    this.updateBotPanel();
                } else if (data.active && this.currentPanel === 'botcontrol') {
                    // Update just the stats display without full re-render
                    this.updateBotStatsDisplay();
                }
                break;
            }

            case 'bot_complete':
                this.botState.active = false;
                this.updateBotPanel();
                if (data.stats) {
                    const elapsed = data.stats.elapsed ? Math.round(data.stats.elapsed / 1000) : 0;
                    const mins = Math.floor(elapsed / 60);
                    const secs = elapsed % 60;
                    this.appendOutput(`Bot complete: ${data.stats.mobs} mobs killed in ${mins}m ${secs}s`, 'system');
                }
                break;

            case 'bot_error':
                this.appendOutput(`Bot error: ${data.message}`, 'error');
                break;
        }
    }

    // Update the MIP status bar with stats from server
    updateMipStatusBar(stats) {
        // Update MIP variables for conditions
        this.updateMipVars(stats);

        // HP (always show)
        this.updateStatBlock('hp', stats.hp.current, stats.hp.max, stats.hp.label, true);

        // SP (only show if max > 0)
        this.updateStatBlock('sp', stats.sp.current, stats.sp.max, stats.sp.label, stats.sp.max > 0);

        // GP1 (only show if max > 0)
        this.updateStatBlock('gp1', stats.gp1.current, stats.gp1.max, stats.gp1.label, stats.gp1.max > 0);

        // GP2 (only show if max > 0)
        this.updateStatBlock('gp2', stats.gp2.current, stats.gp2.max, stats.gp2.label, stats.gp2.max > 0);

        // Enemy health (always show bar, but value is 0 when not in combat)
        const enemyFill = document.getElementById('enemy-fill');
        const enemyValue = document.getElementById('enemy-value');
        const enemyName = document.getElementById('enemy-name');
        if (enemyFill) enemyFill.style.width = `${stats.enemy || 0}%`;
        if (enemyValue) enemyValue.textContent = `${stats.enemy || 0}%`;
        if (enemyName) {
            // Display enemy name, truncated if longer than 12 characters
            const name = stats.enemyName || '';
            if (name.length > 12) {
                enemyName.textContent = name.substring(0, 11) + '…';
                enemyName.title = name;  // Full name on hover
            } else {
                enemyName.textContent = name;
                enemyName.title = '';
            }
        }

        // Guild lines - wrap each stat item for smart flexbox wrapping
        const gline1 = document.getElementById('mip-gline1');
        const gline2 = document.getElementById('mip-gline2');
        if (gline1) gline1.innerHTML = this.wrapGuildStats(stats.gline1 || '');
        if (gline2) gline2.innerHTML = this.wrapGuildStats(stats.gline2 || '');

        // Room name
        const room = document.getElementById('mip-room');
        if (room && stats.room) {
            room.textContent = stats.room;
            room.title = stats.room;
        }

        // Exits
        const exits = document.getElementById('mip-exits');
        if (exits) {
            exits.textContent = stats.exits || '';
        }

        // Check MIP conditions after updating
        this.checkMipConditions();
    }

    // Wrap guild stats in spans for smart flexbox wrapping on mobile
    // Parses patterns like "Ammo:[0]", "Gxp: 53.4464%", "[....|.]"
    wrapGuildStats(html) {
        if (!html) return '';

        // First, protect any existing HTML spans (color formatting)
        // by replacing them with placeholders
        const spans = [];
        let safeHtml = html.replace(/<span[^>]*>.*?<\/span>/gi, (match) => {
            spans.push(match);
            return `\x00SPAN${spans.length - 1}\x00`;
        });

        // Pattern to match stat items:
        // - Word:[value] or Word: [value]
        // - Word: value (including %, /, decimals)
        // - Standalone [brackets] like [....|.]
        const items = [];

        // Match patterns and split into items
        // Regex: captures "Label:[val]", "Label: val", or standalone "[...]"
        const pattern = /(\w+:\s*\[[^\]]+\]|\w+:\s*[\w.%\/;]+(?:\s+\w+)?|\[[^\]]+\])/g;

        let lastIndex = 0;
        let match;
        while ((match = pattern.exec(safeHtml)) !== null) {
            // Add any text before this match
            if (match.index > lastIndex) {
                const before = safeHtml.slice(lastIndex, match.index).trim();
                if (before) items.push(before);
            }
            items.push(match[1]);
            lastIndex = pattern.lastIndex;
        }
        // Add remaining text
        if (lastIndex < safeHtml.length) {
            const remaining = safeHtml.slice(lastIndex).trim();
            if (remaining) items.push(remaining);
        }

        // Wrap each item in a span and restore protected spans
        const wrapped = items.map(item => {
            // Restore any protected spans in this item
            let restored = item.replace(/\x00SPAN(\d+)\x00/g, (_, idx) => spans[parseInt(idx)]);
            return `<span class="guild-stat-item">${restored}</span>`;
        }).join('');

        return wrapped || html;
    }

    // Update server info display (uptime/reboot)
    updateServerInfo(stats) {
        const uptimeEl = document.getElementById('server-uptime');
        const rebootEl = document.getElementById('server-reboot');

        if (uptimeEl && stats.uptime !== undefined) {
            uptimeEl.textContent = stats.uptime || '';
        }
        if (rebootEl && stats.reboot !== undefined) {
            rebootEl.textContent = stats.reboot || '';
        }
    }

    // Update MIP variables from stats
    updateMipVars(stats) {
        // HP
        this.mipVars.hp = stats.hp.current;
        this.mipVars.hp_max = stats.hp.max;
        this.mipVars.hp_pct = stats.hp.max > 0 ? Math.round((stats.hp.current / stats.hp.max) * 100) : 0;

        // SP
        this.mipVars.sp = stats.sp.current;
        this.mipVars.sp_max = stats.sp.max;
        this.mipVars.sp_pct = stats.sp.max > 0 ? Math.round((stats.sp.current / stats.sp.max) * 100) : 0;

        // GP1
        this.mipVars.gp1 = stats.gp1.current;
        this.mipVars.gp1_max = stats.gp1.max;
        this.mipVars.gp1_pct = stats.gp1.max > 0 ? Math.round((stats.gp1.current / stats.gp1.max) * 100) : 0;
        this.mipVars.gp1_name = stats.gp1.label || 'GP1';

        // GP2
        this.mipVars.gp2 = stats.gp2.current;
        this.mipVars.gp2_max = stats.gp2.max;
        this.mipVars.gp2_pct = stats.gp2.max > 0 ? Math.round((stats.gp2.current / stats.gp2.max) * 100) : 0;
        this.mipVars.gp2_name = stats.gp2.label || 'GP2';

        // Enemy & Combat
        this.mipVars.enemy = stats.enemy || 0;
        this.mipVars.round = stats.round || 0;

        // Location
        this.mipVars.room = stats.room || '';
        this.mipVars.exits = stats.exits || '';

        // Guild variables (parsed from guild lines)
        if (stats.guildVars) {
            // Clear old guild vars first
            for (const key of Object.keys(this.mipVars)) {
                if (key.startsWith('guild_')) {
                    delete this.mipVars[key];
                }
            }
            // Copy new guild vars with 'guild_' prefix to avoid collisions
            for (const [key, value] of Object.entries(stats.guildVars)) {
                this.mipVars['guild_' + key] = value;
            }
        }

        // Mark MIP as ready once we receive valid stats (hp_max > 0 indicates real data)
        if (stats.hp.max > 0 && !this.mipReady) {
            this.mipReady = true;
            if (this.mipDebug) {
                this.appendOutput('[MIP] Stats received, conditions now active', 'system');
            }
        }
    }

    // Evaluate a single MIP condition expression
    evaluateMipCondition(variable, operator, value) {
        const currentValue = this.mipVars[variable];
        if (currentValue === undefined) return false;

        const compareValue = parseFloat(value);

        switch (operator) {
            case '<': return currentValue < compareValue;
            case '<=': return currentValue <= compareValue;
            case '>': return currentValue > compareValue;
            case '>=': return currentValue >= compareValue;
            case '==': return currentValue == compareValue;
            case '!=': return currentValue != compareValue;
            default: return false;
        }
    }

    // Check all MIP conditions and execute commands
    checkMipConditions() {
        // Phase 3 Step 5b: the SERVER evaluates MIP conditions (it parses the same
        // stat stream into session.mipStats and fires through the command pipeline
        // — so heal-gating works with the browser closed/suspended, against the
        // authoritative variable store). This client declared that capability at
        // auth (mipCond:1), so evaluating here too would double-fire every
        // condition. When disconnected there is no MIP data flow and no way to
        // send the command, so there is no meaningful local fallback either.
        // Condition CONFIG (the editor UI + prefs save) remains client-side.
        return;
        // eslint-disable-next-line no-unreachable — retired local evaluator below,
        // kept briefly for reference; delete on the next cleanup pass.
        // Don't evaluate conditions until we've received valid MIP stats
        if (!this.mipReady) return;

        const now = Date.now();

        for (const cond of this.mipConditions) {
            if (!cond.enabled) continue;

            // Skip combat-only conditions when not in combat (round > 0 = active combat)
            if (cond.combatOnly && !this.mipVars.round) continue;

            // Check cooldown
            if (cond.lastTriggered && (now - cond.lastTriggered) < this.mipConditionCooldown) {
                continue;
            }

            // Evaluate primary condition
            let triggered = this.evaluateMipCondition(cond.variable, cond.operator, cond.value);

            // Evaluate sub-conditions if any
            if (cond.subConditions && cond.subConditions.length > 0) {
                for (const sub of cond.subConditions) {
                    const subResult = this.evaluateMipCondition(sub.variable, sub.operator, sub.value);

                    if (sub.logic === 'AND') {
                        triggered = triggered && subResult;
                    } else if (sub.logic === 'OR') {
                        triggered = triggered || subResult;
                    }
                }
            }

            if (triggered) {
                cond.lastTriggered = now;
                // Execute command (silent - no confirmation output)
                if (cond.command.startsWith('#')) {
                    this._silent = true;
                    this.processClientCommand(cond.command).finally(() => { this._silent = false; });
                } else {
                    this.connection.sendCommand(cond.command);
                }
                if (this.mipDebug) {
                    let condDesc = `${cond.variable} ${cond.operator} ${cond.value}`;
                    if (cond.subConditions && cond.subConditions.length > 0) {
                        condDesc += ' ' + cond.subConditions.map(s => `${s.logic} ${s.variable} ${s.operator} ${s.value}`).join(' ');
                    }
                    this.appendOutput(`[MIP Condition] ${condDesc} -> ${cond.command}`, 'system');
                }
            }
        }
    }

    // Open MIP conditions modal for a specific stat
    openMipConditionsModal(statType) {
        this.currentConditionStat = statType;

        // Map stat type to default variable
        const varMap = {
            'hp': 'hp_pct',
            'sp': 'sp_pct',
            'gp1': 'gp1_pct',
            'gp2': 'gp2_pct',
            'enemy': 'enemy'
        };

        const defaultVar = varMap[statType] || 'hp_pct';

        // Set title based on stat type
        const titles = {
            'hp': 'HP Conditions',
            'sp': 'SP Conditions',
            'gp1': this.mipVars.gp1_name + ' Conditions',
            'gp2': this.mipVars.gp2_name + ' Conditions',
            'enemy': 'Enemy Conditions'
        };

        document.getElementById('mip-conditions-title').textContent = titles[statType] || 'Conditions';

        // Build variable options dynamically based on available stats
        const varSelect = document.getElementById('mip-cond-variable');
        varSelect.innerHTML = '';

        // Always available: HP, SP, Enemy, Round
        const baseOptions = [
            { value: 'hp_pct', label: 'HP %' },
            { value: 'hp', label: 'HP Current' },
            { value: 'sp_pct', label: 'SP %' },
            { value: 'sp', label: 'SP Current' }
        ];

        // Add GP1 options only if character has GP1
        if (this.mipVars.gp1_max > 0) {
            const gp1Name = this.mipVars.gp1_name || 'GP1';
            baseOptions.push(
                { value: 'gp1_pct', label: gp1Name + ' %' },
                { value: 'gp1', label: gp1Name + ' Current' }
            );
        }

        // Add GP2 options only if character has GP2
        if (this.mipVars.gp2_max > 0) {
            const gp2Name = this.mipVars.gp2_name || 'GP2';
            baseOptions.push(
                { value: 'gp2_pct', label: gp2Name + ' %' },
                { value: 'gp2', label: gp2Name + ' Current' }
            );
        }

        // Always add enemy and round
        baseOptions.push(
            { value: 'enemy', label: 'Enemy %' },
            { value: 'round', label: 'Combat Round' }
        );

        // Add guild variables dynamically
        const guildVars = [];
        for (const key of Object.keys(this.mipVars)) {
            if (key.startsWith('guild_')) {
                guildVars.push(key);
            }
        }
        // Sort guild vars and add to options
        guildVars.sort();
        for (const key of guildVars) {
            // Create readable label from key: guild_nukes_current -> Nukes Current
            const labelParts = key.replace('guild_', '').split('_');
            const label = labelParts.map(p => p.charAt(0).toUpperCase() + p.slice(1)).join(' ');
            baseOptions.push({ value: key, label: label });
        }

        // Populate dropdown
        baseOptions.forEach(opt => {
            const option = document.createElement('option');
            option.value = opt.value;
            option.textContent = opt.label;
            varSelect.appendChild(option);
        });

        // Set default variable selection
        varSelect.value = defaultVar;

        // Clear any pending sub-conditions and reset editing state
        this.pendingSubConditions = [];
        this.editingConditionId = null;
        this.renderSubConditions();

        // Reset form UI
        document.getElementById('mip-cond-command').value = '';
        document.getElementById('mip-cond-value').value = '50';
        document.getElementById('mip-cond-combat-only').checked = false;
        document.getElementById('mip-form-title').textContent = 'Add Condition';
        document.getElementById('mip-save-btn').textContent = 'Add';
        document.getElementById('mip-cancel-btn').textContent = 'Close';

        // Update current value display
        this.updateConditionValueDisplay();

        // Render existing conditions for this stat type
        this.renderMipConditions(statType);

        // Show modal
        document.getElementById('mip-conditions-modal').classList.add('open');
    }

    closeMipConditionsModal() {
        document.getElementById('mip-conditions-modal').classList.remove('open');
        this.currentConditionStat = null;
        this.editingConditionId = null;
    }

    // Get variable options HTML based on available stats
    getVariableOptionsHtml() {
        const options = [
            { value: 'hp_pct', label: 'HP %' },
            { value: 'hp', label: 'HP Current' },
            { value: 'sp_pct', label: 'SP %' },
            { value: 'sp', label: 'SP Current' }
        ];

        if (this.mipVars.gp1_max > 0) {
            const gp1Name = this.mipVars.gp1_name || 'GP1';
            options.push(
                { value: 'gp1_pct', label: gp1Name + ' %' },
                { value: 'gp1', label: gp1Name + ' Current' }
            );
        }

        if (this.mipVars.gp2_max > 0) {
            const gp2Name = this.mipVars.gp2_name || 'GP2';
            options.push(
                { value: 'gp2_pct', label: gp2Name + ' %' },
                { value: 'gp2', label: gp2Name + ' Current' }
            );
        }

        options.push(
            { value: 'enemy', label: 'Enemy %' },
            { value: 'round', label: 'Combat Round' }
        );

        // Add guild variables dynamically
        const guildVars = [];
        for (const key of Object.keys(this.mipVars)) {
            if (key.startsWith('guild_')) {
                guildVars.push(key);
            }
        }
        guildVars.sort();
        for (const key of guildVars) {
            const labelParts = key.replace('guild_', '').split('_');
            const label = labelParts.map(p => p.charAt(0).toUpperCase() + p.slice(1)).join(' ');
            options.push({ value: key, label: label });
        }

        return options.map(o => `<option value="${o.value}">${o.label}</option>`).join('');
    }

    // Add a sub-condition row
    addSubCondition(logic) {
        this.pendingSubConditions.push({
            logic: logic,
            variable: 'hp_pct',
            operator: '<',
            value: 50
        });
        this.renderSubConditions();
    }

    // Remove a sub-condition
    removeSubCondition(index) {
        this.pendingSubConditions.splice(index, 1);
        this.renderSubConditions();
    }

    // Render pending sub-conditions in the modal
    renderSubConditions() {
        const container = document.getElementById('mip-sub-conditions');
        if (!container) return;

        if (this.pendingSubConditions.length === 0) {
            container.innerHTML = '';
            return;
        }

        const varOptions = this.getVariableOptionsHtml();
        const opOptions = `
            <option value="<">&lt;</option>
            <option value="<=">&lt;=</option>
            <option value=">">&gt;</option>
            <option value=">=">&gt;=</option>
            <option value="==">==</option>
            <option value="!=">!=</option>
        `;

        container.innerHTML = this.pendingSubConditions.map((sub, idx) => `
            <div class="mip-sub-condition-row" data-index="${idx}">
                <span class="logic-label">${sub.logic}</span>
                <select class="sub-variable" onchange="wmtClient.updateSubCondition(${idx}, 'variable', this.value)">
                    ${varOptions}
                </select>
                <select class="sub-operator" onchange="wmtClient.updateSubCondition(${idx}, 'operator', this.value)">
                    ${opOptions}
                </select>
                <input type="number" class="sub-value" value="${sub.value}" style="width:70px"
                    onchange="wmtClient.updateSubCondition(${idx}, 'value', this.value)">
                <button class="remove-sub" onclick="wmtClient.removeSubCondition(${idx})">X</button>
            </div>
        `).join('');

        // Set selected values
        this.pendingSubConditions.forEach((sub, idx) => {
            const row = container.querySelector(`[data-index="${idx}"]`);
            if (row) {
                row.querySelector('.sub-variable').value = sub.variable;
                row.querySelector('.sub-operator').value = sub.operator;
            }
        });
    }

    // Update a pending sub-condition
    updateSubCondition(index, field, value) {
        if (this.pendingSubConditions[index]) {
            this.pendingSubConditions[index][field] = field === 'value' ? parseFloat(value) : value;
        }
    }

    updateConditionValueDisplay() {
        const varSelect = document.getElementById('mip-cond-variable');
        const variable = varSelect.value;
        const value = this.mipVars[variable];

        const label = varSelect.options[varSelect.selectedIndex].text;
        document.getElementById('mip-cond-var-label').textContent = label + ':';
        document.getElementById('mip-cond-var-value').textContent = value !== undefined ? value : '?';
    }

    renderMipConditions(statType) {
        const list = document.getElementById('mip-conditions-list');

        // Filter conditions relevant to this stat type
        const relevantVars = {
            'hp': ['hp', 'hp_max', 'hp_pct'],
            'sp': ['sp', 'sp_max', 'sp_pct'],
            'gp1': ['gp1', 'gp1_max', 'gp1_pct'],
            'gp2': ['gp2', 'gp2_max', 'gp2_pct'],
            'enemy': ['enemy', 'round']
        };

        const vars = relevantVars[statType] || [];
        const conditions = this.mipConditions.filter(c => vars.includes(c.variable));

        if (conditions.length === 0) {
            list.innerHTML = '<div class="empty-state" style="padding:20px;"><p>No conditions set</p></div>';
            return;
        }

        list.innerHTML = conditions.map(c => {
            // Build expression with sub-conditions
            let expr = `${c.variable} ${c.operator} ${c.value}`;
            const combatBadge = c.combatOnly ? ' <span class="combat-badge" title="In combat only">&#9876;</span>' : '';
            let subsHtml = '';
            if (c.subConditions && c.subConditions.length > 0) {
                subsHtml = '<div class="mip-condition-subs">' +
                    c.subConditions.map(s => `${s.logic} ${s.variable} ${s.operator} ${s.value}`).join('<br>') +
                    '</div>';
            }
            return `
                <div class="mip-condition-item ${c.enabled ? '' : 'disabled'}" data-id="${c.id}">
                    <div class="mip-condition-expr">${expr}${combatBadge}${subsHtml}</div>
                    <div class="mip-condition-cmd" title="${this.escapeHtml(c.command)}">${this.escapeHtml(c.command)}</div>
                    <div class="mip-condition-actions">
                        <button onclick="wmtClient.editMipCondition('${c.id}')">Edit</button>
                        <button onclick="wmtClient.toggleMipCondition('${c.id}')">${c.enabled ? 'On' : 'Off'}</button>
                        <button class="delete" onclick="wmtClient.deleteMipCondition('${c.id}')">X</button>
                    </div>
                </div>
            `;
        }).join('');
    }

    editMipCondition(id) {
        const cond = this.mipConditions.find(c => c.id === id);
        if (!cond) return;

        this.editingConditionId = id;

        // Populate form with condition values
        document.getElementById('mip-cond-variable').value = cond.variable;
        document.getElementById('mip-cond-operator').value = cond.operator;
        document.getElementById('mip-cond-value').value = cond.value;
        document.getElementById('mip-cond-command').value = cond.command;
        document.getElementById('mip-cond-combat-only').checked = !!cond.combatOnly;

        // Load sub-conditions
        this.pendingSubConditions = cond.subConditions ? [...cond.subConditions] : [];
        this.renderSubConditions();

        // Update UI to show edit mode
        document.getElementById('mip-form-title').textContent = 'Edit Condition';
        document.getElementById('mip-save-btn').textContent = 'Update';
        document.getElementById('mip-cancel-btn').textContent = 'Cancel';

        // Update current value display
        this.updateConditionValueDisplay();
    }

    cancelMipConditionEdit() {
        if (this.editingConditionId) {
            // Cancel edit - reset form
            this.editingConditionId = null;
            document.getElementById('mip-cond-command').value = '';
            document.getElementById('mip-cond-value').value = '50';
            document.getElementById('mip-cond-combat-only').checked = false;
            this.pendingSubConditions = [];
            this.renderSubConditions();

            // Reset UI
            document.getElementById('mip-form-title').textContent = 'Add Condition';
            document.getElementById('mip-save-btn').textContent = 'Add';
            document.getElementById('mip-cancel-btn').textContent = 'Close';
        } else {
            // Just close the modal
            this.closeMipConditionsModal();
        }
    }

    saveMipCondition() {
        const variable = document.getElementById('mip-cond-variable').value;
        const operator = document.getElementById('mip-cond-operator').value;
        const value = document.getElementById('mip-cond-value').value;
        const command = document.getElementById('mip-cond-command').value.trim();

        if (!command) {
            this.appendOutput('Please enter a command to execute.', 'error');
            return;
        }

        const combatOnly = document.getElementById('mip-cond-combat-only').checked;

        if (this.editingConditionId) {
            // Update existing condition
            const cond = this.mipConditions.find(c => c.id === this.editingConditionId);
            if (cond) {
                cond.variable = variable;
                cond.operator = operator;
                cond.value = parseFloat(value);
                cond.command = command;
                cond.combatOnly = combatOnly;
                cond.subConditions = this.pendingSubConditions.length > 0 ? [...this.pendingSubConditions] : [];
                this.appendOutput(`Updated condition: ${variable} ${operator} ${value} -> ${command}`, 'system');
            }
            this.editingConditionId = null;
        } else {
            // Add new condition
            const condition = {
                id: Date.now().toString(),
                variable,
                operator,
                value: parseFloat(value),
                command,
                combatOnly,
                enabled: true,
                lastTriggered: null,
                subConditions: this.pendingSubConditions.length > 0 ? [...this.pendingSubConditions] : []
            };
            this.mipConditions.push(condition);

            // Build condition description for output
            let condDesc = `${variable} ${operator} ${value}`;
            if (condition.subConditions.length > 0) {
                condDesc += ' ' + condition.subConditions.map(s => `${s.logic} ${s.variable} ${s.operator} ${s.value}`).join(' ');
            }
            this.appendOutput(`Added condition: ${condDesc} -> ${command}`, 'system');
        }

        this.saveMipConditions();

        // Clear inputs and reset UI
        document.getElementById('mip-cond-command').value = '';
        document.getElementById('mip-cond-value').value = '50';
        document.getElementById('mip-cond-combat-only').checked = false;
        this.pendingSubConditions = [];
        this.renderSubConditions();

        document.getElementById('mip-form-title').textContent = 'Add Condition';
        document.getElementById('mip-save-btn').textContent = 'Add';
        document.getElementById('mip-cancel-btn').textContent = 'Close';

        // Re-render
        if (this.currentConditionStat) {
            this.renderMipConditions(this.currentConditionStat);
        }
    }

    toggleMipCondition(id) {
        const cond = this.mipConditions.find(c => c.id === id);
        if (cond) {
            cond.enabled = !cond.enabled;
            this.saveMipConditions();
            if (this.currentConditionStat) {
                this.renderMipConditions(this.currentConditionStat);
            }
        }
    }

    deleteMipCondition(id) {
        this.mipConditions = this.mipConditions.filter(c => c.id !== id);
        this.saveMipConditions();
        if (this.currentConditionStat) {
            this.renderMipConditions(this.currentConditionStat);
        }
    }

    async saveMipConditions() {
        try {
            await fetch(this.apiUrl('api/preferences.php?action=save_mip_conditions'), {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ conditions: this.mipConditions })
            });
        } catch (e) {
            console.error('Failed to save MIP conditions:', e);
        }
    }

    async loadMipConditions() {
        try {
            const res = await fetch(this.apiUrl('api/preferences.php?action=get_mip_conditions'));
            const data = await res.json();
            if (data.success && data.conditions) {
                this.mipConditions = data.conditions;
            }
        } catch (e) {
            console.error('Failed to load MIP conditions:', e);
        }
    }

    // ==========================================
    // Chat Window Functions
    // ==========================================

    toggleChatWindow() {
        const chatWindow = document.getElementById('chat-window');
        if (!chatWindow) return;

        this.chatWindowOpen = !this.chatWindowOpen;

        if (this.chatWindowOpen) {
            chatWindow.classList.remove('hidden');
            // On mobile, always use docked mode
            const isMobile = window.innerWidth <= 768;
            const mode = isMobile ? 'docked' : this.chatWindowMode;
            this.setChatMode(mode, true); // skipSave=true, we save below
            document.getElementById('chat-toggle-btn')?.classList.add('active');
            this.clearChatNotification();
        } else {
            chatWindow.classList.add('hidden');
            const terminalArea = document.querySelector('.terminal-area');
            terminalArea?.classList.remove('chat-docked', 'chat-docked-left', 'chat-docked-right');
            document.getElementById('chat-toggle-btn')?.classList.remove('active');
        }

        // Save open state (desktop only)
        const isMobile = window.innerWidth <= 768;
        if (!isMobile) {
            fetch(this.apiUrl('api/preferences.php?action=save'), {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ preferences: { chatWindowOpen: this.chatWindowOpen } })
            }).catch(e => console.error('Failed to save chatWindowOpen:', e));
        }
    }

    // Open ChatMon without saving (used when restoring from preferences)
    openChatWindow() {
        if (this.chatWindowOpen) return; // Already open

        const chatWindow = document.getElementById('chat-window');
        if (!chatWindow) return;

        this.chatWindowOpen = true;
        chatWindow.classList.remove('hidden');

        const isMobile = window.innerWidth <= 768;
        const mode = isMobile ? 'docked' : this.chatWindowMode;
        this.setChatMode(mode, true); // skipSave=true
        document.getElementById('chat-toggle-btn')?.classList.add('active');
        this.clearChatNotification();
    }

    setChatMode(mode, skipSave = false) {
        const chatWindow = document.getElementById('chat-window');
        const terminalArea = document.querySelector('.terminal-area');
        if (!chatWindow) return;

        // Remove all mode classes
        chatWindow.classList.remove('docked', 'docked-left', 'docked-right', 'floating');
        terminalArea?.classList.remove('chat-docked', 'chat-docked-left', 'chat-docked-right');

        this.chatWindowMode = mode;

        // One resize handle, positioned by CSS per dock class (see initChatResize).
        this._ensureChatResizeHandle();

        if (mode === 'docked') {
            // Top-dock chat and a side-docked FTP editor can't share this flat flexbox
            // (one wants a column, the other a row). They're mutually exclusive: choosing
            // chat-top floats the FTP so the layout never breaks (2026-06-13).
            const fw = document.getElementById('ftp-win');
            if (fw && fw.classList.contains('ftp-dock')) this._ftpSetDock('float');
            chatWindow.classList.add('docked');
            terminalArea?.classList.add('chat-docked');
            chatWindow.style.top = '';
            chatWindow.style.left = '';
            chatWindow.style.width = '';
            const h = parseInt(localStorage.getItem('wmt_chat_dock_h') || '', 10);  // top-dock: restore saved height
            chatWindow.style.height = (h > 0) ? h + 'px' : '';
        } else if (mode === 'docked-left' || mode === 'docked-right') {
            chatWindow.classList.add(mode);
            terminalArea?.classList.add(mode === 'docked-left' ? 'chat-docked-left' : 'chat-docked-right');
            chatWindow.style.top = '';
            chatWindow.style.left = '';
            chatWindow.style.height = '';
            const w = parseInt(localStorage.getItem('wmt_chat_dock_w') || '', 10);   // side-dock: restore saved width
            chatWindow.style.width = (w > 0) ? w + 'px' : '';
        } else if (mode === 'floating') {
            chatWindow.classList.add('floating');
            chatWindow.style.width = '';    // drop dock sizes; CSS + native resize:both take over
            chatWindow.style.height = '';
        }

        // Highlight the active position in the overflow menu's position picker
        document.querySelectorAll('.chat-pos-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.mode === mode);
        });

        // Save preference for persistence (desktop only)
        const isMobile = window.innerWidth <= 768;
        if (!isMobile && !skipSave) {
            fetch(this.apiUrl('api/preferences.php?action=save'), {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ preferences: { chatWindowMode: mode } })
            }).catch(e => console.error('Failed to save chatWindowMode:', e));
        }
    }

    // Open/close the chat overflow menu popover
    toggleChatOverflowMenu(force) {
        const menu = document.getElementById('chat-overflow-menu');
        if (!menu) return;
        const willShow = force !== undefined ? force : menu.classList.contains('hidden');
        menu.classList.toggle('hidden', !willShow);
        if (willShow) {
            // Bind a one-shot outside-click handler to close the menu.
            // Defer to next tick so the click that opened the menu doesn't immediately close it.
            setTimeout(() => {
                const onOutside = (e) => {
                    if (!menu.contains(e.target) && e.target.id !== 'chat-overflow-btn'
                        && !document.getElementById('chat-overflow-btn')?.contains(e.target)) {
                        this.toggleChatOverflowMenu(false);
                        document.removeEventListener('click', onOutside);
                        document.removeEventListener('keydown', onEsc);
                    }
                };
                const onEsc = (e) => {
                    if (e.key === 'Escape') {
                        this.toggleChatOverflowMenu(false);
                        document.removeEventListener('click', onOutside);
                        document.removeEventListener('keydown', onEsc);
                    }
                };
                document.addEventListener('click', onOutside);
                document.addEventListener('keydown', onEsc);
            }, 0);
        }
    }

    appendChatMessage(message, chatType = 'channel', channel = '', rawText = '', options = {}) {
        // Get channel preferences
        const channelKey = channel.toLowerCase();
        // Self-heal stranded settings: an old save (or a stale-JSON fallback during a
        // server blip) can leave a spaced channel's settings under the space-stripped
        // key (e.g. "bchat bard" → "bchatbard"). When the REAL spaced channel arrives,
        // move the stranded settings onto it and persist to BOTH stores, so it can't
        // stay broken regardless of which copy went stale. See bug_channel_name_space_stripped.
        if (channel) {
            const stripped = channelKey.replace(/[^a-z0-9_-]/g, '');
            if (stripped !== channelKey && this.channelPrefs[stripped]) {
                const cur = this.channelPrefs[channelKey];
                const curHasSettings = cur && (cur.discord || cur.sound || cur.hidden || cur.headerColor || cur.bgColor || cur.ifttt);
                if (!curHasSettings) {
                    this.channelPrefs[channelKey] = this.channelPrefs[stripped];
                    delete this.channelPrefs[stripped];
                    this.saveChannelPrefs();
                }
            }
        }
        const prefs = this.channelPrefs[channelKey] || {};

        // Check if channel is hidden
        if (prefs.hidden) {
            return; // Don't display hidden channels
        }

        // Play sound if enabled for this channel (skip for outbound messages)
        if (prefs.sound && !options.noSound) {
            this.playBell();
        }

        // Discord is handled server-side (works even when browser is closed)

        // Track this channel for the settings UI
        if (channel && !this.channelPrefs[channelKey]) {
            this.channelPrefs[channelKey] = { sound: false, hidden: false, discord: false, webhookUrl: '', headerColor: '', bgColor: '' };
        }

        // Helper to apply custom channel colors to a chat line element
        const applyChannelColors = (line) => {
            if (prefs.headerColor) {
                const firstSpan = line.querySelector('span');
                if (firstSpan) firstSpan.style.color = prefs.headerColor;
            }
            if (prefs.bgColor) {
                const r = parseInt(prefs.bgColor.slice(1, 3), 16);
                const g = parseInt(prefs.bgColor.slice(3, 5), 16);
                const b = parseInt(prefs.bgColor.slice(5, 7), 16);
                line.style.background = `rgba(${r}, ${g}, ${b}, 0.15)`;
                line.style.borderLeft = `2px solid ${prefs.bgColor}`;
                line.style.paddingLeft = '8px';
            }
        };

        // Hover shows when the message was actually received. options.timestamp
        // (epoch ms) is set for live messages and survives DB replay on resume;
        // fall back to now only when the server didn't supply one.
        const hoverTimestamp = (options.timestamp ? new Date(options.timestamp) : new Date()).toLocaleString();

        // Append to chat window
        const chatOutput = document.getElementById('chat-output');
        if (chatOutput) {
            // Sticky scroll: only auto-scroll if user was already near the bottom.
            // If they scrolled up to read history, don't yank them back down.
            // Threshold of 50px tolerates typical line-height drift.
            const wasNearBottom = (chatOutput.scrollHeight - chatOutput.scrollTop - chatOutput.clientHeight) < 50;

            const line = document.createElement('div');
            line.className = `chat-line ${chatType}`;
            line.dataset.channel = channelKey;
            line.title = hoverTimestamp;
            line.innerHTML = message;
            applyChannelColors(line);
            // Apply active channel filter so new messages obey it
            if (this.chatFilterChannel && channelKey !== this.chatFilterChannel) {
                line.classList.add('chat-filtered-hidden');
            }
            chatOutput.appendChild(line);

            // Auto-scroll to bottom (only if the line is visible AND user was following)
            if (wasNearBottom && !line.classList.contains('chat-filtered-hidden')) {
                chatOutput.scrollTop = chatOutput.scrollHeight;
            } else if (!line.classList.contains('chat-filtered-hidden')) {
                // User is reading history — don't yank them, just count + show pill
                this.bumpChatNewPill('main');
            }
        }

        // Also send to pop-out window if open
        if (this.chatPopoutWindow && !this.chatPopoutWindow.closed) {
            const popoutOutput = this.chatPopoutWindow.document.getElementById('chat-output');
            if (popoutOutput) {
                const wasNearBottom = (popoutOutput.scrollHeight - popoutOutput.scrollTop - popoutOutput.clientHeight) < 50;

                const line = this.chatPopoutWindow.document.createElement('div');
                line.className = `chat-line ${chatType}`;
                line.dataset.channel = channelKey;
                line.title = hoverTimestamp;
                line.innerHTML = message;
                applyChannelColors(line);
                if (this.chatFilterChannel && channelKey !== this.chatFilterChannel) {
                    line.classList.add('chat-filtered-hidden');
                }
                popoutOutput.appendChild(line);
                if (wasNearBottom && !line.classList.contains('chat-filtered-hidden')) {
                    popoutOutput.scrollTop = popoutOutput.scrollHeight;
                } else if (!line.classList.contains('chat-filtered-hidden')) {
                    this.bumpChatNewPill('popout');
                }
            }
        }

        // Show notification if chat window is closed or not focused
        const chatWindow = document.getElementById('chat-window');
        const chatInput = document.getElementById('chat-input');
        const isChatFocused = chatWindow && (
            document.activeElement === chatInput ||
            chatWindow.contains(document.activeElement)
        );

        // _chatReplaying: skip the unread dot during the post-refresh/reconnect history
        // replay burst — replayed messages aren't "new", so a refresh shouldn't relight it.
        if ((!this.chatWindowOpen || !isChatFocused) && !this._chatReplaying) {
            // Add indicator to chat button (stays until chat is focused)
            const chatBtn = document.getElementById('chat-toggle-btn');
            if (chatBtn) {
                chatBtn.classList.add('has-new');
            }
            // Also highlight the chat window header if it's open but not focused
            if (this.chatWindowOpen && chatWindow) {
                chatWindow.classList.add('has-new');
            }
        }
    }

    // "↓ N new" pill helpers — shown when the user has scrolled up to read
    // history and a new chat message arrives. Click to jump to bottom; auto-
    // hides when the user scrolls back near the bottom on their own.
    //
    // Two surfaces share the logic:
    //   target='main'   → main app's #chat-window in document
    //   target='popout' → window.open()'d chatPopoutWindow's document
    bumpChatNewPill(target) {
        const ctx = this._chatPillCtx(target);
        if (!ctx) return;
        ctx.count = (ctx.count || 0) + 1;
        if (ctx.countEl) ctx.countEl.textContent = String(ctx.count);
        if (ctx.pillEl) ctx.pillEl.classList.remove('hidden');
    }
    resetChatNewPill(target) {
        const ctx = this._chatPillCtx(target);
        if (!ctx) return;
        ctx.count = 0;
        if (ctx.countEl) ctx.countEl.textContent = '0';
        if (ctx.pillEl) ctx.pillEl.classList.add('hidden');
    }
    _chatPillCtx(target) {
        if (target === 'popout') {
            if (!this.chatPopoutWindow || this.chatPopoutWindow.closed) return null;
            const doc = this.chatPopoutWindow.document;
            if (!this._popoutPill) this._popoutPill = { count: 0 };
            this._popoutPill.outputEl = doc.getElementById('chat-output');
            this._popoutPill.pillEl = doc.getElementById('chat-new-pill');
            this._popoutPill.countEl = doc.getElementById('chat-new-count');
            // Self-heal: if the cached popout HTML didn't include the pill
            // markup (e.g. user installed as PWA before this feature shipped),
            // build it on the fly. The popout's <style> already has rules.
            if (!this._popoutPill.pillEl && this._popoutPill.outputEl) {
                this._popoutPill.pillEl = this._buildChatPill(doc, this._popoutPill.outputEl.parentElement || this._popoutPill.outputEl);
                this._popoutPill.countEl = this._popoutPill.pillEl.querySelector('#chat-new-count');
            }
            return this._popoutPill;
        }
        if (!this._mainPill) this._mainPill = { count: 0 };
        this._mainPill.outputEl = document.getElementById('chat-output');
        this._mainPill.pillEl = document.getElementById('chat-new-pill');
        this._mainPill.countEl = document.getElementById('chat-new-count');
        // Self-heal for the main app: if cached app.php is older than the
        // pill feature, create the element dynamically inside #chat-window.
        if (!this._mainPill.pillEl && this._mainPill.outputEl) {
            const host = document.getElementById('chat-window') || this._mainPill.outputEl.parentElement;
            this._mainPill.pillEl = this._buildChatPill(document, host);
            this._mainPill.countEl = this._mainPill.pillEl.querySelector('#chat-new-count');
        }
        return this._mainPill;
    }
    _buildChatPill(doc, host) {
        if (!host) return null;
        const btn = doc.createElement('button');
        btn.type = 'button';
        btn.id = 'chat-new-pill';
        btn.className = 'chat-new-pill hidden';
        btn.title = 'Jump to latest';
        const arrow = doc.createTextNode('↓ ');
        const span = doc.createElement('span');
        span.id = 'chat-new-count';
        span.textContent = '0';
        const tail = doc.createTextNode(' new');
        btn.appendChild(arrow);
        btn.appendChild(span);
        btn.appendChild(tail);
        host.appendChild(btn);
        return btn;
    }
    initChatNewPill(target) {
        const ctx = this._chatPillCtx(target);
        if (!ctx || !ctx.outputEl || !ctx.pillEl) return;
        // Avoid double-binding on re-init (popout reopens, etc.)
        if (ctx._wired) return;
        ctx._wired = true;

        // Hide the pill when the user scrolls back near the bottom on their own.
        ctx.outputEl.addEventListener('scroll', () => {
            const nearBottom = (ctx.outputEl.scrollHeight - ctx.outputEl.scrollTop - ctx.outputEl.clientHeight) < 50;
            if (nearBottom && ctx.count > 0) this.resetChatNewPill(target);
        });

        // Click to jump to bottom + clear counter.
        ctx.pillEl.addEventListener('click', () => {
            ctx.outputEl.scrollTop = ctx.outputEl.scrollHeight;
            this.resetChatNewPill(target);
        });
    }

    // Rebuild the channel filter dropdown options from the current channelPrefs.
    // Called on focus so newly-seen channels show up without a page reload.
    // Updates BOTH the main window's select and the popout's select if open.
    populateChatFilterOptions() {
        const current = this.chatFilterChannel || '';
        const channels = Object.keys(this.channelPrefs).sort();
        const html = '<option value="">All channels</option>' +
            channels.map(ch => {
                const selected = ch === current ? ' selected' : '';
                const label = ch.charAt(0).toUpperCase() + ch.slice(1);
                return `<option value="${ch}"${selected}>${label}</option>`;
            }).join('');
        const mainSelect = document.getElementById('chat-filter-select');
        if (mainSelect) mainSelect.innerHTML = html;
        if (this.chatPopoutWindow && !this.chatPopoutWindow.closed) {
            const popoutSelect = this.chatPopoutWindow.document.getElementById('chat-filter-select');
            if (popoutSelect) popoutSelect.innerHTML = html;
        }
    }

    // Apply the chat filter to existing chat lines. Empty channel = show all.
    // Updates both the main window and the popout window if open — they stay in sync.
    setChatFilter(channel) {
        this.chatFilterChannel = channel || '';
        const filtering = !!this.chatFilterChannel;

        const syncSelect = (sel) => {
            if (!sel) return;
            sel.value = this.chatFilterChannel;
            sel.classList.toggle('filtering', filtering);
        };
        const applyToOutput = (output) => {
            if (!output) return;
            output.querySelectorAll('.chat-line').forEach(line => {
                if (!filtering || line.dataset.channel === this.chatFilterChannel) {
                    line.classList.remove('chat-filtered-hidden');
                } else {
                    line.classList.add('chat-filtered-hidden');
                }
            });
            output.scrollTop = output.scrollHeight;
        };

        // Main window
        syncSelect(document.getElementById('chat-filter-select'));
        applyToOutput(document.getElementById('chat-output'));

        // Popout window (if open)
        if (this.chatPopoutWindow && !this.chatPopoutWindow.closed) {
            syncSelect(this.chatPopoutWindow.document.getElementById('chat-filter-select'));
            applyToOutput(this.chatPopoutWindow.document.getElementById('chat-output'));
        }
    }


    // Save channel preferences (each channel can have its own webhook URL)
    async saveChannelPrefs() {
        try {
            this.preferences.channelPrefs = this.channelPrefs;
            const payload = { channelPrefs: this.channelPrefs };
            // Only persist iftttKey if admin set one — non-admin users never touch this field.
            if (window.WMT_CONFIG?.isAdmin && typeof this.preferences.iftttKey === 'string') {
                payload.iftttKey = this.preferences.iftttKey;
            }
            const res = await fetch(this.apiUrl('api/preferences.php?action=save'), {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ preferences: payload })
            });
            if (!res.ok) {
                this.appendOutput(`Failed to save channel preferences (${res.status}) — your session may have expired. Please log in again.`, 'error');
                return;
            }
            // The validator may have REFUSED a webhook URL (kept the stored one) —
            // warn loudly and resync memory BEFORE pushing prefs to the live server.
            let result = null;
            try { result = await res.json(); } catch (e) { /* non-JSON body: treat as no rejections */ }
            this._applyWebhookRejections(result);
            // Also send to server for server-side notifications (works when browser closed)
            this.sendDiscordPrefsToServer();
        } catch (e) {
            console.error('Failed to save channel preferences:', e);
            this.appendOutput('Failed to save channel preferences — network error.', 'error');
        }
    }

    // api/preferences.php refuses webhook URLs that aren't
    //   https://discord.com/api/webhooks/<id>/<token>[?thread_id=<forum post id>]
    // and keeps the previously stored URL instead of blanking it. Before 2026-10-13 a
    // refusal was SILENT and stored '' — the user's in-memory copy (and the live
    // wmt-server, which only checks the prefix) kept the bad URL, so Discord "worked"
    // until the next reload wiped it. Now: tell the user, and overwrite the in-memory
    // value + the open modal row with what the DB actually kept, so every copy agrees.
    _applyWebhookRejections(result) {
        const rejected = result?.rejected?.webhooks;
        const rejectedGlobal = !!result?.rejected?.discordWebhookUrl;
        if ((!Array.isArray(rejected) || rejected.length === 0) && !rejectedGlobal) return;
        const saved = result?.preferences?.channelPrefs || {};
        const list = Array.isArray(rejected) ? rejected : [];
        for (const ch of list) {
            const kept = (saved[ch] && typeof saved[ch].webhookUrl === 'string') ? saved[ch].webhookUrl : '';
            if (this.channelPrefs[ch]) this.channelPrefs[ch].webhookUrl = kept;
            const sel = (window.CSS && CSS.escape) ? CSS.escape(ch) : ch;
            const input = document.querySelector(`#channel-list .channel-row[data-channel="${sel}"] .channel-webhook`);
            if (input) input.value = kept;
        }
        const what = list.length ? `channel${list.length > 1 ? 's' : ''} ${list.join(', ')}` : 'the global Discord webhook';
        this.appendOutput(
            `Webhook URL REJECTED for ${what} — NOT saved; the previous URL (if any) was kept. ` +
            `Accepted form: https://discord.com/api/webhooks/<id>/<token> — for a forum channel add ?thread_id=<post id>. ` +
            `No spaces or anything else after the token.`, 'error');
    }

    // Open channel settings modal
    openChannelSettingsModal() {
        const modal = document.getElementById('channel-settings-modal');
        if (!modal) return;

        const isAdmin = !!window.WMT_CONFIG?.isAdmin;

        // Populate the IFTTT key field for admin
        const keyInput = document.getElementById('ifttt-key-input');
        if (keyInput) keyInput.value = this.preferences?.iftttKey || '';

        // Render the channel list
        const channelList = document.getElementById('channel-list');
        if (channelList) {
            const channels = Object.keys(this.channelPrefs);
            if (channels.length === 0) {
                channelList.innerHTML = '<p class="no-channels">No channels detected yet. Chat messages will appear here as they arrive.</p>';
            } else {
                channelList.innerHTML = channels.sort().map(channel => {
                    const prefs = this.channelPrefs[channel] || {};
                    const webhookUrl = prefs.webhookUrl || '';
                    const hasColors = !!(prefs.headerColor || prefs.bgColor);
                    const headerColor = prefs.headerColor || '#44dddd';
                    const bgColor = prefs.bgColor || '#64c8ff';
                    const iftttEvent = prefs.iftttEvent || '';
                    const iftttToggle = isAdmin ? `
                                <label class="channel-option" title="Send to IFTTT">
                                    <input type="checkbox" class="channel-ifttt" ${prefs.ifttt ? 'checked' : ''}>
                                    <span class="channel-icon">📱</span>
                                </label>` : '';
                    const iftttRow = isAdmin ? `
                            <div class="channel-ifttt-row" style="display: ${prefs.ifttt ? 'flex' : 'none'};">
                                <input type="text" class="channel-ifttt-event"
                                    placeholder="IFTTT event name (default: 3K)"
                                    value="${iftttEvent}">
                            </div>` : '';
                    return `
                        <div class="channel-row" data-channel="${channel}">
                            <div class="channel-row-main">
                                <span class="channel-name">${channel}</span>
                                <label class="channel-option" title="Play sound on message">
                                    <input type="checkbox" class="channel-sound" ${prefs.sound ? 'checked' : ''}>
                                    <span class="channel-icon">🔔</span>
                                </label>
                                <label class="channel-option" title="Hide this channel">
                                    <input type="checkbox" class="channel-hidden" ${prefs.hidden ? 'checked' : ''}>
                                    <span class="channel-icon">👁️</span>
                                </label>
                                <label class="channel-option" title="Send to Discord">
                                    <input type="checkbox" class="channel-discord" ${prefs.discord ? 'checked' : ''}>
                                    <span class="channel-icon">📤</span>
                                </label>${iftttToggle}
                                <label class="channel-option" title="Custom colors">
                                    <input type="checkbox" class="channel-colors-toggle" ${hasColors ? 'checked' : ''}>
                                    <span class="channel-icon">🎨</span>
                                </label>
                            </div>
                            <div class="channel-webhook-row" style="display: ${prefs.discord ? 'flex' : 'none'};">
                                <input type="text" class="channel-webhook"
                                    placeholder="Discord webhook URL for ${channel}..."
                                    value="${webhookUrl}">
                            </div>${iftttRow}
                            <div class="channel-color-row" style="display: ${hasColors ? 'flex' : 'none'};">
                                <label>Header <input type="color" class="channel-header-color" value="${headerColor}"></label>
                                <label>Background <input type="color" class="channel-bg-color" value="${bgColor}"></label>
                                <button class="btn-reset-colors" title="Reset to defaults">Reset</button>
                                <button class="btn-copy-colors" title="Copy these colors to other channels you choose">Copy to…</button>
                            </div>
                        </div>
                    `;
                }).join('');

                // Add event listeners to toggle webhook input visibility
                channelList.querySelectorAll('.channel-discord').forEach(checkbox => {
                    checkbox.addEventListener('change', (e) => {
                        const row = e.target.closest('.channel-row');
                        const webhookRow = row.querySelector('.channel-webhook-row');
                        if (webhookRow) {
                            webhookRow.style.display = e.target.checked ? 'flex' : 'none';
                        }
                    });
                });

                // Toggle IFTTT event-name row visibility (admin only — no-op for others)
                channelList.querySelectorAll('.channel-ifttt').forEach(checkbox => {
                    checkbox.addEventListener('change', (e) => {
                        const row = e.target.closest('.channel-row');
                        const iftttRow = row.querySelector('.channel-ifttt-row');
                        if (iftttRow) {
                            iftttRow.style.display = e.target.checked ? 'flex' : 'none';
                        }
                    });
                });

                // Add event listeners to toggle color row visibility
                channelList.querySelectorAll('.channel-colors-toggle').forEach(checkbox => {
                    checkbox.addEventListener('change', (e) => {
                        const row = e.target.closest('.channel-row');
                        const colorRow = row.querySelector('.channel-color-row');
                        if (colorRow) {
                            colorRow.style.display = e.target.checked ? 'flex' : 'none';
                        }
                    });
                });

                // Add event listeners for reset buttons
                channelList.querySelectorAll('.btn-reset-colors').forEach(btn => {
                    btn.addEventListener('click', (e) => {
                        const row = e.target.closest('.channel-row');
                        row.querySelector('.channel-header-color').value = '#44dddd';
                        row.querySelector('.channel-bg-color').value = '#64c8ff';
                        row.querySelector('.channel-colors-toggle').checked = false;
                        row.querySelector('.channel-color-row').style.display = 'none';
                    });
                });

                // "Copy to…" — copy this row's colors to a SET of channels you pick.
                channelList.querySelectorAll('.btn-copy-colors').forEach(btn => {
                    btn.addEventListener('click', (e) => this._chanOpenCopyPanel(e.target.closest('.channel-row')));
                });
            }
        }

        modal.classList.add('open');
    }

    // Close channel settings modal
    closeChannelSettingsModal() {
        const modal = document.getElementById('channel-settings-modal');
        if (modal) {
            modal.classList.remove('open');
        }
    }

    // Save channel settings from modal
    saveChannelSettings() {
        const isAdmin = !!window.WMT_CONFIG?.isAdmin;
        // Capture admin-only IFTTT key first so it lands in preferences before saveChannelPrefs() POSTs.
        if (isAdmin) {
            const keyInput = document.getElementById('ifttt-key-input');
            if (keyInput) {
                this.preferences = this.preferences || {};
                this.preferences.iftttKey = keyInput.value.trim();
            }
        }
        const channelRows = document.querySelectorAll('#channel-list .channel-row');
        channelRows.forEach(row => {
            const channel = row.dataset.channel;
            const sound = row.querySelector('.channel-sound')?.checked || false;
            const hidden = row.querySelector('.channel-hidden')?.checked || false;
            const discord = row.querySelector('.channel-discord')?.checked || false;
            const webhookUrl = row.querySelector('.channel-webhook')?.value?.trim() || '';
            const colorsEnabled = row.querySelector('.channel-colors-toggle')?.checked || false;
            const headerColor = colorsEnabled ? (row.querySelector('.channel-header-color')?.value || '') : '';
            const bgColor = colorsEnabled ? (row.querySelector('.channel-bg-color')?.value || '') : '';
            // Preserve any prior IFTTT settings on the channel for non-admin users so we
            // don't accidentally clear admin-set state if a non-admin opens the modal.
            const prior = this.channelPrefs[channel] || {};
            const ifttt = isAdmin ? (row.querySelector('.channel-ifttt')?.checked || false) : (prior.ifttt || false);
            const iftttEvent = isAdmin ? (row.querySelector('.channel-ifttt-event')?.value?.trim() || '') : (prior.iftttEvent || '');
            this.channelPrefs[channel] = { sound, hidden, discord, webhookUrl, headerColor, bgColor, ifttt, iftttEvent };
        });
        this.saveChannelPrefs();
        // Keep the popup OPEN on save (so you can keep tweaking colors); flash a confirmation.
        const flash = document.getElementById('channel-settings-saved');
        if (flash) { flash.style.opacity = '1'; clearTimeout(this._chanSavedTimer); this._chanSavedTimer = setTimeout(() => { flash.style.opacity = '0'; }, 1800); }
        this.appendOutput('Channel settings saved.', 'system');
    }

    // "Copy to…" — apply one channel's colors to a CHOSEN set of other channels
    // (e.g. give all 5 mage lines the same color without re-picking each). Inline
    // checklist; changes land in the DOM only — Save still persists them.
    _chanOpenCopyPanel(srcRow) {
        if (!srcRow) return;
        const existing = srcRow.querySelector('.channel-copy-panel');
        if (existing) { existing.remove(); return; }   // toggle off if already open
        const srcChannel = srcRow.dataset.channel;
        const hdr = srcRow.querySelector('.channel-header-color')?.value || '#44dddd';
        const bg = srcRow.querySelector('.channel-bg-color')?.value || '#64c8ff';
        const targets = Array.from(document.querySelectorAll('#channel-list .channel-row'))
            .map(r => r.dataset.channel).filter(c => c && c !== srcChannel).sort();
        const panel = document.createElement('div');
        panel.className = 'channel-copy-panel';
        panel.style.cssText = 'margin-top:8px;padding:8px;border:1px solid var(--border-color,#444);border-radius:4px;background:rgba(0,0,0,.25);';
        const sw = (c) => `<span style="display:inline-block;width:12px;height:12px;background:${c};border:1px solid #000;vertical-align:middle;border-radius:2px"></span>`;
        panel.innerHTML =
            `<div style="font-size:.85em;margin-bottom:6px">Copy ${sw(hdr)} header / ${sw(bg)} background from <b>${srcChannel}</b> to:</div>` +
            `<div style="margin-bottom:6px;display:flex;gap:6px"><button type="button" class="ccp-all btn btn-secondary" style="padding:2px 8px;font-size:.8em">All</button><button type="button" class="ccp-none btn btn-secondary" style="padding:2px 8px;font-size:.8em">None</button></div>` +
            `<div class="ccp-list" style="display:flex;flex-wrap:wrap;gap:4px 14px;max-height:160px;overflow:auto;margin-bottom:8px">` +
            (targets.length ? targets.map(c => `<label style="font-size:.85em;display:flex;align-items:center;gap:4px"><input type="checkbox" value="${c}"> ${c}</label>`).join('') : '<span style="opacity:.6">No other channels yet.</span>') +
            `</div>` +
            `<div style="display:flex;gap:8px;justify-content:flex-end"><button type="button" class="ccp-cancel btn btn-secondary">Cancel</button><button type="button" class="ccp-apply btn btn-primary">Apply to selected</button></div>`;
        srcRow.appendChild(panel);
        panel.querySelector('.ccp-all').addEventListener('click', () => panel.querySelectorAll('.ccp-list input').forEach(cb => cb.checked = true));
        panel.querySelector('.ccp-none').addEventListener('click', () => panel.querySelectorAll('.ccp-list input').forEach(cb => cb.checked = false));
        panel.querySelector('.ccp-cancel').addEventListener('click', () => panel.remove());
        panel.querySelector('.ccp-apply').addEventListener('click', () => {
            const picked = Array.from(panel.querySelectorAll('.ccp-list input:checked')).map(cb => cb.value);
            let n = 0;
            picked.forEach(ch => {
                const row = document.querySelector(`#channel-list .channel-row[data-channel="${(window.CSS && CSS.escape) ? CSS.escape(ch) : ch}"]`);
                if (!row) return;
                const h = row.querySelector('.channel-header-color'); if (h) h.value = hdr;
                const b = row.querySelector('.channel-bg-color'); if (b) b.value = bg;
                const tog = row.querySelector('.channel-colors-toggle'); if (tog) tog.checked = true;
                const cr = row.querySelector('.channel-color-row'); if (cr) cr.style.display = 'flex';
                n++;
            });
            panel.remove();
            this.appendOutput(`Copied colors to ${n} channel(s) — click Save to keep.`, 'system');
        });
    }

    // Clear chat notification when chat is focused
    clearChatNotification() {
        document.getElementById('chat-toggle-btn')?.classList.remove('has-new');
        document.getElementById('chat-window')?.classList.remove('has-new');
    }

    sendChatCommand() {
        const chatInput = document.getElementById('chat-input');
        if (!chatInput) return;

        const command = chatInput.value.trim();
        if (!command) return;

        // Send to MUD
        this.connection.sendCommand(command);

        // Clear input
        chatInput.value = '';
    }

    popOutChatWindow() {
        // Close existing pop-out if any
        if (this.chatPopoutWindow && !this.chatPopoutWindow.closed) {
            this.chatPopoutWindow.close();
        }

        // Get current chat content
        const chatOutput = document.getElementById('chat-output');
        const chatContent = chatOutput ? chatOutput.innerHTML : '';

        // Create pop-out window
        const width = 500;
        const height = 400;
        const left = (screen.width - width) / 2;
        const top = (screen.height - height) / 2;

        this.chatPopoutWindow = window.open('', 'WMT_Chat',
            `width=${width},height=${height},left=${left},top=${top},resizable=yes,scrollbars=yes`);

        if (!this.chatPopoutWindow) {
            this.appendOutput('Failed to open pop-out window. Please allow pop-ups.', 'error');
            return;
        }

        // Write content to pop-out window
        const doc = this.chatPopoutWindow.document;
        doc.write(`
            <!DOCTYPE html>
            <html>
            <head>
                <title>WMT Chat</title>
                <style>
                    * { box-sizing: border-box; margin: 0; padding: 0; }
                    body {
                        font-family: Consolas, Monaco, monospace;
                        background: #1a1a2e;
                        color: #e0e0e0;
                        height: 100vh;
                        display: flex;
                        flex-direction: column;
                    }
                    .chat-header {
                        display: flex;
                        align-items: center;
                        padding: 8px 12px;
                        background: #2a2a3e;
                        border-bottom: 1px solid #3a3a4e;
                        flex-shrink: 0;
                    }
                    .chat-title-group { display: flex; align-items: center; gap: 8px; }
                    .chat-title { font-weight: bold; color: #00ff00; font-size: 0.95em; }
                    #chat-filter-select {
                        background: #1a1a2e;
                        color: #e0e0e0;
                        border: 1px solid #3a3a4e;
                        border-radius: 4px;
                        padding: 2px 4px;
                        font-size: 0.85em;
                        font-family: inherit;
                        cursor: pointer;
                        max-width: 140px;
                    }
                    #chat-filter-select:hover { border-color: #00ff00; }
                    #chat-filter-select.filtering { border-color: #00ff00; color: #00ff00; }
                    #chat-output {
                        flex: 1;
                        overflow-y: auto;
                        padding: 10px;
                        font-size: 14px;
                        line-height: 1.4;
                    }
                    .chat-output-wrap { position: relative; flex: 1; display: flex; flex-direction: column; min-height: 0; }
                    .chat-new-pill {
                        position: absolute;
                        bottom: 14px;
                        left: 50%;
                        transform: translateX(-50%);
                        background: #00ff00;
                        color: #000;
                        border: none;
                        padding: 6px 14px;
                        border-radius: 16px;
                        font-size: 0.85em;
                        font-weight: bold;
                        font-family: inherit;
                        cursor: pointer;
                        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.5);
                        z-index: 60;
                        user-select: none;
                        opacity: 0.95;
                    }
                    .chat-new-pill:hover { opacity: 1; }
                    .chat-new-pill.hidden { display: none !important; }
                    .chat-line { margin-bottom: 4px; padding: 2px 4px; border-radius: 2px; }
                    .chat-line.chat-filtered-hidden { display: none; }
                    .chat-line.tell { background: rgba(255, 100, 100, 0.1); border-left: 2px solid #ff6464; padding-left: 8px; }
                    .chat-line.channel { background: rgba(100, 200, 255, 0.1); border-left: 2px solid #64c8ff; padding-left: 8px; }
                    .input-container {
                        display: flex;
                        gap: 8px;
                        padding: 10px;
                        background: #2a2a3e;
                        border-top: 1px solid #3a3a4e;
                    }
                    #chat-input {
                        flex: 1;
                        padding: 8px 12px;
                        background: #1a1a2e;
                        border: 1px solid #3a3a4e;
                        border-radius: 4px;
                        color: #e0e0e0;
                        font-family: inherit;
                        font-size: 14px;
                    }
                    #chat-input:focus { outline: none; border-color: #00ff00; }
                    #send-btn {
                        padding: 8px 16px;
                        background: #00ff00;
                        color: #000;
                        border: none;
                        border-radius: 4px;
                        cursor: pointer;
                        font-weight: bold;
                    }
                    #send-btn:hover { background: #00cc00; }
                </style>
            </head>
            <body>
                <div class="chat-header">
                    <div class="chat-title-group">
                        <span class="chat-title">Chat</span>
                        <select id="chat-filter-select" title="Filter by channel">
                            <option value="">All channels</option>
                        </select>
                    </div>
                </div>
                <div class="chat-output-wrap">
                    <div id="chat-output">${chatContent}</div>
                    <button type="button" class="chat-new-pill hidden" id="chat-new-pill" title="Jump to latest">↓ <span id="chat-new-count">0</span> new</button>
                </div>
                <div class="input-container">
                    <input type="text" id="chat-input" placeholder="Type chat command...">
                    <button id="send-btn">Send</button>
                </div>
                <script>
                    const input = document.getElementById('chat-input');
                    const sendBtn = document.getElementById('send-btn');
                    const filterSelect = document.getElementById('chat-filter-select');

                    function sendCommand() {
                        const cmd = input.value.trim();
                        if (cmd && window.opener && window.opener.wmtClient) {
                            window.opener.wmtClient.connection.sendCommand(cmd);
                            input.value = '';
                        }
                    }

                    input.addEventListener('keydown', (e) => {
                        if (e.key === 'Enter') sendCommand();
                    });
                    sendBtn.addEventListener('click', sendCommand);

                    // Channel filter — delegates to opener's setChatFilter so both windows stay in sync
                    if (filterSelect) {
                        filterSelect.addEventListener('focus', () => {
                            if (window.opener && window.opener.wmtClient) {
                                window.opener.wmtClient.populateChatFilterOptions();
                            }
                        });
                        filterSelect.addEventListener('change', (e) => {
                            if (window.opener && window.opener.wmtClient) {
                                window.opener.wmtClient.setChatFilter(e.target.value);
                            }
                        });
                    }

                    input.focus();
                </script>
            </body>
            </html>
        `);
        doc.close();

        // Populate the popout's filter dropdown with known channels + current state
        this.populateChatFilterOptions();

        // Wire the "↓ N new" pill scroll-listener + click handler in popout.
        // Reset _wired flag if the popout was previously opened (re-open after close).
        if (this._popoutPill) this._popoutPill._wired = false;
        this.initChatNewPill('popout');

        // Hide main chat window
        this.chatWindowOpen = false;
        document.getElementById('chat-window')?.classList.add('hidden');
        document.querySelector('.terminal-area')?.classList.remove('chat-docked', 'chat-docked-left', 'chat-docked-right');
        document.getElementById('chat-toggle-btn')?.classList.remove('active');
    }

    initChatDragging() {
        const chatWindow = document.getElementById('chat-window');
        const chatHeader = chatWindow?.querySelector('.chat-header');
        if (!chatWindow || !chatHeader) return;

        chatHeader.addEventListener('mousedown', (e) => {
            if (this.chatWindowMode !== 'floating') return;
            if (e.target.closest('.chat-controls')) return;

            this.chatIsDragging = true;
            const rect = chatWindow.getBoundingClientRect();
            this.chatDragOffset = {
                x: e.clientX - rect.left,
                y: e.clientY - rect.top
            };
            chatWindow.style.transition = 'none';
        });

        document.addEventListener('mousemove', (e) => {
            if (!this.chatIsDragging) return;

            const x = e.clientX - this.chatDragOffset.x;
            const y = e.clientY - this.chatDragOffset.y;

            chatWindow.style.left = `${Math.max(0, x)}px`;
            chatWindow.style.top = `${Math.max(0, y)}px`;
        });

        document.addEventListener('mouseup', () => {
            this.chatIsDragging = false;
            if (chatWindow) {
                chatWindow.style.transition = '';
            }
        });
    }

    // ── Map Window ────────────────────────────────────────────────

    toggleMapWindow() {
        const mapWindow = document.getElementById('map-window');
        if (!mapWindow) return;
        this.mapWindowOpen = !this.mapWindowOpen;
        if (this.mapWindowOpen) {
            mapWindow.classList.remove('hidden');
            document.getElementById('map-toggle-btn')?.classList.add('active');
            if (this.lastMapContext) this.renderMap(this.lastMapContext);
            // Ask the server for the current location so the map fills in immediately
            // (it otherwise only updates on a room change — blank after a refresh / standing still).
            if (this.connection && this.connection.connected) this.connection.send('request_map', {});
        } else {
            mapWindow.classList.add('hidden');
            document.getElementById('map-toggle-btn')?.classList.remove('active');
        }
    }

    initMapDragging() {
        const mapWindow = document.getElementById('map-window');
        const mapHeader = mapWindow?.querySelector('.map-header');
        if (!mapWindow || !mapHeader) return;

        mapHeader.addEventListener('mousedown', (e) => {
            if (e.target.closest('.map-controls')) return;
            this.mapIsDragging = true;
            const rect = mapWindow.getBoundingClientRect();
            this.mapDragOffset = { x: e.clientX - rect.left, y: e.clientY - rect.top };
            mapWindow.style.transition = 'none';
        });
        document.addEventListener('mousemove', (e) => {
            if (!this.mapIsDragging) return;
            mapWindow.style.left = `${Math.max(0, e.clientX - this.mapDragOffset.x)}px`;
            mapWindow.style.top = `${Math.max(0, e.clientY - this.mapDragOffset.y)}px`;
        });
        document.addEventListener('mouseup', () => {
            this.mapIsDragging = false;
            const mw = document.getElementById('map-window');
            if (mw) mw.style.transition = '';
        });
    }

    // Mouse zoom (wheel) + pan (drag) for the map SVG. Operates on the effective viewBox
    // (this._mapVB) set during render; stores the result as a per-area user override
    // (this._mapUserVB) so it survives re-renders, and resets on area change or double-click.
    initMapZoomPan() {
        const svg = document.getElementById('map-svg');
        if (!svg || this._mapZoomPanInit) return;
        this._mapZoomPanInit = true;
        const rectOf = () => svg.getBoundingClientRect();
        // Read the viewBox straight off the SVG (works for ANY rendered view — area map,
        // compass, place-mode — and never depends on render-time state being set).
        const getVB = () => {
            const a = (svg.getAttribute('viewBox') || '0 0 400 400').split(/[\s,]+/).map(Number);
            return { x: a[0] || 0, y: a[1] || 0, w: a[2] || 400, h: a[3] || 400 };
        };
        const applyVB = (vb) => {
            svg.setAttribute('viewBox', `${vb.x} ${vb.y} ${vb.w} ${vb.h}`);   // instant visual zoom/pan
            if (this._mapVBArea) { this._mapUserVB = vb; this._mapUserVBArea = this._mapVBArea; }   // persist across re-renders
            clearTimeout(this._mapReTO);   // refresh culling shortly after interaction stops (for big floors)
            this._mapReTO = setTimeout(() => { if (this._mapRerender) this._mapRerender(); }, 150);
        };

        svg.addEventListener('wheel', (e) => {
            e.preventDefault();
            const r = rectOf(), vb = getVB();
            const fracX = (e.clientX - r.left) / r.width, fracY = (e.clientY - r.top) / r.height;
            const px = vb.x + fracX * vb.w, py = vb.y + fracY * vb.h;     // svg point under cursor
            const f = e.deltaY < 0 ? 0.85 : 1.18;                         // wheel up = zoom in
            const nw = Math.max(40, Math.min(vb.w * f, 12000)), nh = nw * (vb.h / vb.w || 1);
            applyVB({ x: px - fracX * nw, y: py - fracY * nh, w: nw, h: nh });
        }, { passive: false });

        let dragging = false, lastX = 0, lastY = 0;
        svg.addEventListener('mousedown', (e) => {
            if (e.button !== 0) return;
            dragging = true; this._mapDidDrag = false; lastX = e.clientX; lastY = e.clientY;
            svg.style.cursor = 'grabbing';
        });
        window.addEventListener('mousemove', (e) => {
            if (!dragging) return;
            const dx = e.clientX - lastX, dy = e.clientY - lastY;
            if (Math.abs(dx) + Math.abs(dy) > 3) this._mapDidDrag = true;
            const r = rectOf(), vb = getVB();
            lastX = e.clientX; lastY = e.clientY;
            applyVB({ x: vb.x - dx / r.width * vb.w, y: vb.y - dy / r.height * vb.h, w: vb.w, h: vb.h });
        });
        window.addEventListener('mouseup', () => { if (dragging) { dragging = false; svg.style.cursor = ''; setTimeout(() => { this._mapDidDrag = false; }, 0); } });
        svg.addEventListener('dblclick', (e) => { e.preventDefault(); this._mapUserVB = null; if (this._mapRerender) this._mapRerender(); });   // reset to auto-fit
    }

    renderMap(ctx) {
        if (!this.mapWindowOpen) return;
        const svg = document.getElementById('map-svg');
        if (!svg) return;

        // Cache the area graph whenever the server includes it (area change OR an
        // unmapped-but-area-known context that lets us draw the level for click-to-place).
        if (ctx.area) {
            const rooms = new Map();
            for (const r of (ctx.area.rooms || [])) rooms.set(r.vnum, r);
            this.mapAreaGraph = { name: ctx.area.name, rooms, exits: ctx.area.exits || [], locations: ctx.area.locations || [] };
            if (this._mapUserVBArea && this._mapUserVBArea !== ctx.area.name) this._mapUserVB = null;   // reset zoom/pan on a new area
        }
        this.lastMapContext = ctx;

        // Unplaced: the MUD can't identify our room. If we have the area graph, draw it
        // greyed and let the player click their current room ("I am here"); otherwise an
        // honest message. We do NOT guess a position.
        if (ctx.unmapped) {
            this.mapCurrentVnum = null;
            this._mapOptimistic = false;
            this.mapUncertain = false;
            const t = document.getElementById('map-title');
            if (t) t.textContent = (ctx.room && ctx.room.area) ? ctx.room.area : 'Map';
            this._mapCandidates = (ctx.candidates && ctx.candidates.length) ? new Set(ctx.candidates) : null;
            if (ctx.placeable && this.mapAreaGraph && this.mapAreaGraph.rooms.size) {
                this.mapPlaceMode = true;
                this._renderAreaMap(svg, this.mapAreaGraph, null, ctx);
                const f = document.getElementById('map-footer');
                if (f) f.textContent = this._mapCandidates
                    ? `Narrowing — ${this._mapCandidates.size} possible room${this._mapCandidates.size === 1 ? '' : 's'} (highlighted). Walk once more, or click yours.`
                    : "Can't pinpoint you here — click your current room to place yourself.";
            } else {
                this.mapPlaceMode = false;
                svg.innerHTML = ''; svg.setAttribute('viewBox', '0 0 400 400');
                const f = document.getElementById('map-footer');
                if (f) f.textContent = "This area doesn't report room IDs — can't pinpoint your position here.";
            }
            return;
        }

        const cur = (ctx.currentVnum != null) ? ctx.currentVnum : (ctx.room && ctx.room.vnum);
        if (window && window.MAP_DEBUG) console.log('[MAP-CTX] cur=', cur, 'mapCur=', this.mapCurrentVnum,
            'opt=', this._mapOptimistic, 'uncertain=', !!ctx.uncertain, 'seen=', this._mapOptimisticSeen ? [...this._mapOptimisticSeen] : null);

        // STALE-BEHIND suppression: ignore a server update pointing at a room we JUST optimistically
        // left (a pre-move MIP refresh arriving behind our prediction). Applying it snaps the marker
        // back then forward (the W→E→W bounce). Bounded grace (2.5s) so a genuinely blocked move
        // (we predicted forward but never actually left) still snaps back instead of sticking.
        if (this._mapOptimisticSeen && this._mapOptimisticSeen.has(cur)
            && cur !== this.mapCurrentVnum && (Date.now() - (this._mapOptimisticAt || 0)) < 2500) {
            if (window && window.MAP_DEBUG) console.log('[MAP-CTX] suppress stale-behind ->', cur);
            return;
        }

        // If the server is only DEAD-RECKONING (uncertain) and we already hold a confident
        // optimistic position from a direction you typed, keep ours — a guess must never
        // yank the marker off a known-exact step. Otherwise the server's position wins.
        const keepOptimistic = ctx.uncertain && this._mapOptimistic && this.mapCurrentVnum != null
            && this.mapAreaGraph && this.mapAreaGraph.rooms.has(this.mapCurrentVnum);
        if (!keepOptimistic) {
            this.mapCurrentVnum = cur;
            this._mapOptimistic = false;   // server caught up/corrected; _mapOptimisticSeen lingers for the
                                           // grace window (resets at the next optimistic burst) so a stray
                                           // out-of-order stale update can't re-trigger the bounce.
            this.mapUncertain = !!ctx.uncertain;
            this.mapPlaceMode = false;
            this._mapCandidates = null;   // placed → no longer narrowing
        }

        const title = document.getElementById('map-title');
        if (title) title.textContent = `${ctx.room.area} — ${ctx.room.name}`;

        // FOLLOW THE PLAYER: when the current room changes (you moved), drop any zoom/pan override
        // so the view re-centers on you. (A persisted override otherwise locks the viewport on the
        // old spot — the map re-renders but looks "stuck" as you walk.) Zoom/pan persists only while
        // you stay put (looking around).
        if (this.mapCurrentVnum !== this._mapLastCur) { this._mapUserVB = null; this._mapLastCur = this.mapCurrentVnum; }

        // Real area map when we have the graph and know where we are.
        if (this.mapAreaGraph && this.mapAreaGraph.rooms.has(this.mapCurrentVnum)) {
            this._mapLastAreaReq = null;
            this._renderAreaMap(svg, this.mapAreaGraph, this.mapCurrentVnum, ctx); return;
        }
        // We have a position but no area graph to place it in — the cache was lost (hard
        // refresh / reconnect) while the server still thinks we have it, so normal same-area
        // moves don't resend the 774-room graph. Ask once for a forced full context (which
        // re-includes the area graph); show the compass only until that reply lands.
        if (this.mapCurrentVnum != null && this._mapLastAreaReq !== this.mapCurrentVnum
            && this.connection && this.connection.connected) {
            this._mapLastAreaReq = this.mapCurrentVnum;
            this.connection.send('request_map', {});
        }
        const footer = document.getElementById('map-footer');
        if (footer) footer.textContent = 'Exits: ' + (ctx.exits || []).map(e => e.direction).join(', ');
        this._renderCompass(svg, ctx);
    }

    // Normalize a direction token (full word or abbreviation) to its short form, or null.
    _normDir(d) {
        if (!d) return null;
        d = String(d).trim().toLowerCase();
        const long = { north: 'n', south: 's', east: 'e', west: 'w', northeast: 'ne', northwest: 'nw', southeast: 'se', southwest: 'sw', up: 'u', down: 'd' };
        if (long[d]) return long[d];
        return ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw', 'u', 'd'].includes(d) ? d : null;
    }

    // Optimistic dead-reckoning step (see the sendCommand hook). Fires for a bare direction OR a
    // NAMED exit (e.g. `light`, `enter`) whose exit exists in the cached graph from where we are.
    // Named exits used to NOT step optimistically (only compass dirs did), so a named move waited a
    // full server reckon round-trip ("light is slow") AND a fast `light;e` showed `e` from the OLD
    // room first, then snapped — because `e` stepped optimistically while `light` hadn't. Matching
    // named exits here makes named moves instant and keeps multi-command order correct.
    _mapOptimisticStep(rawCmd) {
        if (!this.mapWindowOpen || !this.mapAreaGraph || this.mapCurrentVnum == null) return;
        const dir = this._normDir(rawCmd);
        const raw = String(rawCmd || '').trim().toLowerCase();
        const exits = this.mapAreaGraph.exits || [];
        let ex = dir ? exits.find(e =>
            e.from === this.mapCurrentVnum && this._normDir(e.dir) === dir && this.mapAreaGraph.rooms.has(e.to)) : null;
        // Named exit: match the typed command against the exit's command (or recorded direction name).
        if (!ex && raw) ex = exits.find(e => e.from === this.mapCurrentVnum && this.mapAreaGraph.rooms.has(e.to) &&
            ((e.cmd && String(e.cmd).trim().toLowerCase() === raw) || (e.dir && String(e.dir).trim().toLowerCase() === raw)));
        if (!ex) return;
        // Remember the room(s) we optimistically LEAVE this burst. A MIP refresh for the room we
        // just left can land AFTER our prediction (the server reckons the old room while its move
        // queue is still draining); applying it would snap the marker backward then forward again
        // — the W→E→W bounce. We suppress those briefly in renderMap (bounded, so a truly blocked
        // move still recovers).
        if (!this._mapOptimistic) this._mapOptimisticSeen = new Set();
        this._mapOptimisticSeen.add(this.mapCurrentVnum);
        this._mapOptimisticAt = Date.now();
        this.mapCurrentVnum = ex.to;
        this._mapOptimistic = true;
        this.mapUncertain = false;
        this.mapPlaceMode = false;
        if (window && window.MAP_DEBUG) console.log('[MAP-OPT]', raw || dir, 'step ->', ex.to, 'left', [...this._mapOptimisticSeen]);
        const svg = document.getElementById('map-svg');
        if (svg) this._renderAreaMap(svg, this.mapAreaGraph, this.mapCurrentVnum, this.lastMapContext || {});
    }

    // "I am here": tell the server our confident position (manual anchor for un-id'd areas).
    _mapSetPosition(vnum) {
        if (this.connection && this.connection.connected) this.connection.send('set_map_position', { vnum });
    }

    _renderCompass(svg, ctx) {
        // Clear SVG
        svg.innerHTML = '';
        svg.setAttribute('viewBox', '0 0 400 400');
        const W = 400, H = 400;
        const CX = W / 2, CY = H / 2;

        try { // Debug: catch rendering errors

        // Cardinal/diagonal directions get compass positions
        const compassPos = {
            n:  { x: 0, y: -1 },   s:  { x: 0, y: 1 },
            e:  { x: 1, y: 0 },    w:  { x: -1, y: 0 },
            ne: { x: 0.71, y: -0.71 }, nw: { x: -0.71, y: -0.71 },
            se: { x: 0.71, y: 0.71 },  sw: { x: -0.71, y: 0.71 },
        };
        // u/d get dedicated positions (offset from N/S to avoid overlap)
        const verticalPos = {
            u: { x: 0.4, y: -0.9 },
            d: { x: -0.4, y: 0.9 }
        };
        const allPos = { ...compassPos, ...verticalPos };

        const R = 10; // room circle radius
        const SPREAD = 130;
        // Special exits (enter, jump, climb, etc.) go in a ring further out
        let specialSlot = 0;
        const specialAngles = [0.35, -0.35, 0.85, -0.85, 1.2, -1.2]; // radians from top

        function getPos(direction) {
            if (allPos[direction]) return allPos[direction];
            // Special exit — assign a slot position
            const angle = specialAngles[specialSlot % specialAngles.length] + Math.PI / 2;
            specialSlot++;
            return { x: Math.cos(angle) * 0.6, y: Math.sin(angle) * 0.6 };
        }

        // Collect all exit positions
        const exitPositions = new Map(); // direction → {x, y screen coords}
        const allExits = [...ctx.neighbors.map(n => n.direction), ...ctx.exits.map(e => e.direction)];
        const uniqueDirs = [...new Set(allExits)];
        for (const dir of uniqueDirs) {
            const p = getPos(dir);
            exitPositions.set(dir, { x: CX + p.x * SPREAD, y: CY + p.y * SPREAD });
        }

        // Draw exit lines
        for (const [dir, pos] of exitPositions) {
            const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
            line.setAttribute('x1', CX); line.setAttribute('y1', CY);
            line.setAttribute('x2', pos.x); line.setAttribute('y2', pos.y);
            line.setAttribute('class', 'map-exit-line');
            const hasNeighbor = ctx.neighbors.some(n => n.direction === dir);
            if (!hasNeighbor) {
                line.setAttribute('stroke-dasharray', '4,4');
                line.setAttribute('stroke', '#333');
            }
            svg.appendChild(line);
        }

        // Draw direction labels offset from lines
        for (const [dir, pos] of exitPositions) {
            // Position label at 30% along the line, offset perpendicular
            const dx = pos.x - CX, dy = pos.y - CY;
            const len = Math.sqrt(dx * dx + dy * dy) || 1;
            const mx = CX + dx * 0.32;
            const my = CY + dy * 0.32;
            // Perpendicular offset (rotate 90 degrees)
            const ox = (-dy / len) * 12;
            const oy = (dx / len) * 12;

            // Background pill
            const bg = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
            const tw = dir.length * 6 + 6;
            bg.setAttribute('x', mx + ox - tw / 2);
            bg.setAttribute('y', my + oy - 7);
            bg.setAttribute('width', tw);
            bg.setAttribute('height', 14);
            bg.setAttribute('rx', 3);
            bg.setAttribute('fill', '#1a1a2e');
            bg.setAttribute('fill-opacity', '0.9');
            svg.appendChild(bg);

            const lbl = document.createElementNS('http://www.w3.org/2000/svg', 'text');
            lbl.setAttribute('x', mx + ox);
            lbl.setAttribute('y', my + oy);
            lbl.setAttribute('class', 'map-direction-label');
            lbl.textContent = dir;
            svg.appendChild(lbl);
        }

        // Draw unmapped exit nodes (exits with no neighbor in DB)
        for (const ex of ctx.exits) {
            const hasNeighbor = ctx.neighbors.some(n => n.direction === ex.direction);
            if (hasNeighbor) continue;
            const pos = exitPositions.get(ex.direction);
            if (!pos) continue;
            this._addMapNode(svg, pos.x, pos.y, R - 2, `? (${ex.direction})`, 'unknown', ex.command);
        }

        // Draw neighbor rooms
        for (const nb of ctx.neighbors) {
            const pos = exitPositions.get(nb.direction);
            if (!pos) continue;
            const tooltip = nb.area !== ctx.room.area ? `${nb.name} [${nb.area}]` : nb.name;
            this._addMapNode(svg, pos.x, pos.y, R, tooltip, 'neighbor', nb.command);
        }

        // Draw current room (on top, slightly larger)
        this._addMapNode(svg, CX, CY, R + 4, ctx.room.name, 'current', null);
        } catch (err) { console.error('[MAP render error]', err); }
    }

    _addMapNode(svg, cx, cy, r, tooltip, type, command) {
        const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        g.setAttribute('class', `map-room ${type}`);
        if (command) {
            g.style.cursor = 'pointer';
            g.addEventListener('click', () => {
                this.connection.sendCommand(command);
            });
        }

        const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        circle.setAttribute('cx', cx);
        circle.setAttribute('cy', cy);
        circle.setAttribute('r', r);
        g.appendChild(circle);

        // Tooltip on hover
        const titleEl = document.createElementNS('http://www.w3.org/2000/svg', 'title');
        titleEl.textContent = tooltip;
        g.appendChild(titleEl);

        svg.appendChild(g);
    }

    // Real area map: lay the whole area out as a grid by walking exit directions from the
    // current room, draw rooms + connecting edges, glow "you are here", click a room to walk.
    _renderAreaMap(svg, graph, curVnum, ctx = {}) {
        const NS = 'http://www.w3.org/2000/svg';
        svg.innerHTML = '';
        const DIR = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0], ne: [1, -1], nw: [-1, -1], se: [1, 1], sw: [-1, 1] };

        // adjacency (in-area only) — TWO graphs, on purpose:
        //  • dadj (DIRECTED, exits as stored) defines floor IDENTITY via compOf(). Keeping it
        //    directed means a small entry vestibule stays its OWN small map and you TRANSITION to
        //    the big floor when you cross the seam — they are NOT glued into one blob. (Celestial:
        //    from "Threshold of Destiny" you see the 3-room vestibule; go `light` → the 38-room floor.)
        //  • adj (UNDIRECTED for compass exits: A --sw--> B also lets the layout step B --ne--> A) is
        //    used ONLY to POSITION a floor's rooms. A floor is weakly-connected, so undirected
        //    placement can always reach every room from the anchor — fixing asymmetric seams (enter
        //    via the NAMED exit `light`, return via compass `sw`) where a purely directional walk
        //    from the anchor stranded most of the floor and the view collapsed onto the entry room.
        //    Reverse edges are for SPATIAL placement only, never navigation.
        const OPP = { n: 's', s: 'n', e: 'w', w: 'e', ne: 'sw', sw: 'ne', nw: 'se', se: 'nw' };
        const dadj = new Map(), adj = new Map();
        for (const v of graph.rooms.keys()) { dadj.set(v, []); adj.set(v, []); }
        for (const e of graph.exits) {
            if (!dadj.has(e.from) || !graph.rooms.has(e.to)) continue;
            const d = (e.dir || '').toLowerCase();
            dadj.get(e.from).push({ to: e.to, dir: d, cmd: e.cmd });
            adj.get(e.from).push({ to: e.to, dir: d, cmd: e.cmd });
            if (OPP[d] && adj.has(e.to)) adj.get(e.to).push({ to: e.from, dir: OPP[d], cmd: null });   // reverse, layout-only
        }

        // Place-mode (curVnum == null): we don't know where we are yet. Anchor layout on a
        // room whose NAME matches our current room (e.g. "Aegis Global - Level 2") so we draw
        // the floor/level the player is ACTUALLY on — not some other plane of a big multi-level
        // area (Aegis is one 525-room DB area spanning many levels). Then click to place.
        // A "floor" is the cardinal component, but we must NOT cross a LEVEL boundary. A level
        // boundary is a THIN bridge (≤3 cardinal exits) between two LARGE (≥30-room) same-name
        // blocks — e.g. Aegis "Hidden Level"↔"Level 5" is a single secret-door exit. We DO cross
        // dense links (Pinnacle's musty/stale/damp mine shafts share 30–78 exits = one space) and
        // any boundary involving a small block (Pinnacle streets, gates). So Pinnacle stays whole
        // and Aegis splits per level. Thresholds from real data.
        const LEVEL_MIN = 30, BRIDGE_MAX = 3;
        const nameCounts = new Map();
        for (const r of graph.rooms.values()) nameCounts.set(r.name, (nameCounts.get(r.name) || 0) + 1);
        const interBlock = new Map();   // "nameAnameB" (sorted) -> # cardinal exits between the blocks
        for (const e of graph.exits) {
            if (!DIR[(e.dir || '').toLowerCase()]) continue;
            const a = (graph.rooms.get(e.from) || {}).name, b = (graph.rooms.get(e.to) || {}).name;
            if (a == null || b == null || a === b) continue;
            const k = a < b ? a + '' + b : b + '' + a;
            interBlock.set(k, (interBlock.get(k) || 0) + 1);
        }
        const isLevelBoundary = (an, bn) => {
            if (an === bn) return false;
            if ((nameCounts.get(an) || 0) < LEVEL_MIN || (nameCounts.get(bn) || 0) < LEVEL_MIN) return false;
            const k = an < bn ? an + '' + bn : bn + '' + an;
            return (interBlock.get(k) || 0) <= BRIDGE_MAX;
        };
        const compOf = (start) => {
            const set = new Set([start]); const q = [start];
            while (q.length) {
                const v = q.shift(); const vn = (graph.rooms.get(v) || {}).name;
                for (const ex of (dadj.get(v) || [])) {   // DIRECTED: floor identity, so seams stay separate maps
                    if (!DIR[ex.dir] || set.has(ex.to)) continue;
                    if (isLevelBoundary(vn, (graph.rooms.get(ex.to) || {}).name)) continue;   // thin level bridge — don't cross
                    set.add(ex.to); q.push(ex.to);
                }
            }
            return set;
        };

        let layoutAnchor = (curVnum != null && graph.rooms.has(curVnum)) ? curVnum : null;
        if (layoutAnchor == null) {
            const myName = this.lastMapContext && this.lastMapContext.room && this.lastMapContext.room.name;
            let pool = [];
            if (myName) for (const [v, r] of graph.rooms) if (r.name === myName) pool.push(v);
            if (!pool.length) pool = [...graph.rooms.keys()];
            // Anchor on the room whose (same-floor) component is LARGEST — the actual walkable
            // floor — not the lowest vnum (which may be an isolated vestibule / vertical shaft).
            const seen = new Set(); let best = null, bestSize = -1;
            for (const c of pool) {
                if (seen.has(c)) continue;
                const cc = compOf(c);
                for (const x of cc) seen.add(x);
                if (cc.size > bestSize) { bestSize = cc.size; best = c; }
            }
            layoutAnchor = best != null ? best : pool[0];
        }
        const placing = (curVnum == null) || this.mapPlaceMode;

        // The plane you're on = the same-floor cardinal component of the anchor.
        const comp = compOf(layoutAnchor);

        // STABLE layout: anchor at the LOWEST vnum in the component (deterministic), so moving
        // around the plane keeps every room fixed — only the highlight + viewport move (no reshuffle).
        let anchor = layoutAnchor; for (const v of comp) if (v < anchor) anchor = v;
        const pos = new Map(), taken = new Set();
        const key = (a, b) => a + ',' + b;
        const place = (v, x, y) => {
            if (!taken.has(key(x, y))) { pos.set(v, { x, y }); taken.add(key(x, y)); return; }
            for (let r = 1; r < 80; r++) for (let dx = -r; dx <= r; dx++) for (let dy = -r; dy <= r; dy++) {
                if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
                if (!taken.has(key(x + dx, y + dy))) { pos.set(v, { x: x + dx, y: y + dy }); taken.add(key(x + dx, y + dy)); return; }
            }
            pos.set(v, { x, y });   // give up — allow overlap (rare, non-planar)
        };
        place(anchor, 0, 0);
        const q = [anchor], seen = new Set([anchor]);
        while (q.length) {
            const v = q.shift(), p = pos.get(v);
            for (const ex of (adj.get(v) || [])) {
                if (seen.has(ex.to) || !DIR[ex.dir] || !comp.has(ex.to)) continue;
                seen.add(ex.to); place(ex.to, p.x + DIR[ex.dir][0], p.y + DIR[ex.dir][1]); q.push(ex.to);
            }
        }

        // up/down presence per room → ▲▼ glyphs (they don't get a 2D position)
        const vert = new Map();
        for (const e of graph.exits) {
            const d = (e.dir || '').toLowerCase(); if (!pos.has(e.from)) continue;
            if (d === 'u' || d === 'up' || d === 'd' || d === 'down') {
                const o = vert.get(e.from) || {};
                if (d[0] === 'u') { o.up = true; o.upCmd = e.cmd || 'u'; } else { o.down = true; o.downCmd = e.cmd || 'd'; }
                vert.set(e.from, o);
            }
        }

        // Absolute coords.
        const GAP = 34, BOX = 20;
        const sx = (x) => x * GAP, sy = (y) => y * GAP;

        // Bounding box of everything laid out on this level.
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        for (const p of pos.values()) {
            minX = Math.min(minX, sx(p.x)); minY = Math.min(minY, sy(p.y));
            maxX = Math.max(maxX, sx(p.x) + BOX); maxY = Math.max(maxY, sy(p.y) + BOX);
        }
        if (!isFinite(minX)) { minX = 0; minY = 0; maxX = BOX; maxY = BOX; }
        const PAD = GAP; minX -= PAD; minY -= PAD; maxX += PAD; maxY += PAD;
        const contentW = maxX - minX, contentH = maxY - minY;

        // Viewport: when the whole level fits, frame the LEVEL (centered, fills the window —
        // no dead space dumped below you); when it's too big, follow the player but clamp to
        // the content edges so we never scroll into emptiness. preserveAspectRatio centers it.
        const cp = pos.get(curVnum) || pos.get(layoutAnchor) || { x: 0, y: 0 };
        const pcx = sx(cp.x) + BOX / 2, pcy = sy(cp.y) + BOX / 2;
        const MAXSPAN = 16 * GAP;
        let vbX, vbY, vbW, vbH;
        if (contentW <= MAXSPAN && contentH <= MAXSPAN) {
            vbX = minX; vbY = minY; vbW = contentW; vbH = contentH;
        } else {
            vbW = Math.min(contentW, MAXSPAN); vbH = Math.min(contentH, MAXSPAN);
            vbX = Math.max(minX, Math.min(pcx - vbW / 2, maxX - vbW));
            vbY = Math.max(minY, Math.min(pcy - vbH / 2, maxY - vbH));
        }
        // User zoom/pan override (mouse wheel / drag) takes over the viewport for this area
        // until reset (double-click) or area change; otherwise use the auto-fit/follow box.
        let vb = { x: vbX, y: vbY, w: vbW, h: vbH };
        if (this._mapUserVB && this._mapUserVBArea === graph.name) vb = this._mapUserVB;
        this._mapVB = vb;                                   // current effective box (handlers mutate via this)
        this._mapVBArea = graph.name;
        this._mapRerender = () => this._renderAreaMap(svg, graph, curVnum, ctx);   // wheel/drag re-render hook
        svg.setAttribute('viewBox', `${vb.x} ${vb.y} ${vb.w} ${vb.h}`);
        const inView = (p) => (sx(p.x) + BOX) >= vb.x - GAP && sx(p.x) <= vb.x + vb.w + GAP && (sy(p.y) + BOX) >= vb.y - GAP && sy(p.y) <= vb.y + vb.h + GAP;

        const defs = document.createElementNS(NS, 'defs');
        defs.innerHTML = '<filter id="map-glow" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="2.5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>';
        svg.appendChild(defs);

        // edges first (under rooms), cardinal only, de-duped so A↔B is one line
        const cx = (v) => sx(pos.get(v).x) + BOX / 2, cy = (v) => sy(pos.get(v).y) + BOX / 2;
        const drawn = new Set();
        for (const e of graph.exits) {
            if (!pos.has(e.from) || !pos.has(e.to) || !DIR[(e.dir || '').toLowerCase()]) continue;
            if (!inView(pos.get(e.from)) && !inView(pos.get(e.to))) continue;
            const k = e.from < e.to ? e.from + '-' + e.to : e.to + '-' + e.from;
            if (drawn.has(k)) continue; drawn.add(k);
            const ln = document.createElementNS(NS, 'line');
            ln.setAttribute('x1', cx(e.from)); ln.setAttribute('y1', cy(e.from));
            ln.setAttribute('x2', cx(e.to)); ln.setAttribute('y2', cy(e.to));
            ln.setAttribute('class', 'map-area-edge');
            svg.appendChild(ln);
            // Door / flagged exit → a short perpendicular bar at the edge midpoint (tt++-style).
            if (e.fl) {
                const mx = (cx(e.from) + cx(e.to)) / 2, my = (cy(e.from) + cy(e.to)) / 2;
                const dx = cx(e.to) - cx(e.from), dy = cy(e.to) - cy(e.from);
                const len = Math.hypot(dx, dy) || 1, px = -dy / len * 3, py = dx / len * 3;
                const door = document.createElementNS(NS, 'line');
                door.setAttribute('x1', mx + px); door.setAttribute('y1', my + py);
                door.setAttribute('x2', mx - px); door.setAttribute('y2', my - py);
                door.setAttribute('class', 'map-door');
                svg.appendChild(door);
            }
        }

        // Named (non-compass, non-vertical) exits: portal/out/enter/leave/in/door/climb/etc.
        // In-area (both rooms on this grid) → a dashed labeled LINK (e.g. the Mahjongg portal);
        // off-grid / off-area → a clickable labeled STUB on the room ("→ out"). u/d are drawn
        // separately as ▲▼ glyphs. Clicking a link/stub sends that exit's command.
        const VERT = new Set(['u', 'd', 'up', 'down']);
        const namedDrawn = new Set();
        const stubs = new Map();   // from-vnum -> Map(label -> command)
        const sendExit = (cmd) => { if (cmd && this.connection) this.connection.sendCommand(cmd); };
        // Count each named exit across the floor: a near-universal one (Section Z "pause game"
        // is on every room) is an area-wide escape, not a meaningful map link — hide it as clutter.
        const namedRooms = new Map();
        for (const e of graph.exits) {
            const d = (e.dir || '').toLowerCase();
            if (DIR[d] || VERT.has(d) || !comp.has(e.from)) continue;
            const lb = (e.dir || e.cmd || '?').toLowerCase();
            if (!namedRooms.has(lb)) namedRooms.set(lb, new Set());
            namedRooms.get(lb).add(e.from);
        }
        const universalCut = Math.max(4, comp.size * 0.5);
        const isUniversalExit = (lb) => (namedRooms.get(lb) ? namedRooms.get(lb).size : 0) >= universalCut;
        for (const e of graph.exits) {
            const d = (e.dir || '').toLowerCase();
            if (DIR[d] || VERT.has(d)) continue;
            // Hide per-player exits that aren't real for everyone: personal/shared homes
            // ("home", "home 134", ".goHome") clutter Pinnacle but aren't universal exits.
            if (/^home\b/.test(d) || /^home\b/.test((e.cmd || '').toLowerCase()) || (e.cmd || '').toLowerCase() === '.gohome') continue;
            if (!pos.has(e.from) || !inView(pos.get(e.from))) continue;
            const label = (e.dir || e.cmd || '?').toLowerCase();
            if (isUniversalExit(label)) continue;   // area-wide escape (e.g. "pause game") — clutter
            const cmd = e.cmd || e.dir;
            if (pos.has(e.to)) {
                const k = e.from < e.to ? 'L' + e.from + '-' + e.to : 'L' + e.to + '-' + e.from;
                if (namedDrawn.has(k)) continue; namedDrawn.add(k);
                if (!inView(pos.get(e.to))) continue;
                const ln = document.createElementNS(NS, 'line');
                ln.setAttribute('x1', cx(e.from)); ln.setAttribute('y1', cy(e.from));
                ln.setAttribute('x2', cx(e.to)); ln.setAttribute('y2', cy(e.to));
                ln.setAttribute('class', 'map-area-special');
                svg.appendChild(ln);
                const tx = document.createElementNS(NS, 'text');
                tx.setAttribute('x', (cx(e.from) + cx(e.to)) / 2); tx.setAttribute('y', (cy(e.from) + cy(e.to)) / 2 - 2);
                tx.setAttribute('class', 'map-special-label'); tx.textContent = label;
                tx.style.cursor = 'pointer'; tx.addEventListener('click', (ev) => { ev.stopPropagation(); sendExit(cmd); });
                const tt = document.createElementNS(NS, 'title'); tt.textContent = `${label} → (in-area)`; tx.appendChild(tt);
                svg.appendChild(tx);
            } else {
                if (!stubs.has(e.from)) stubs.set(e.from, new Map());
                stubs.get(e.from).set(label, cmd);
            }
        }
        // off-grid stub labels (capped to keep it readable; full list in the room tooltip)
        for (const [fromV, labels] of stubs) {
            const p = pos.get(fromV); if (!p || !inView(p)) continue;
            let i = 0;
            for (const [label, cmd] of labels) {
                if (i >= 2) break;
                const tx = document.createElementNS(NS, 'text');
                tx.setAttribute('x', sx(p.x) + BOX / 2); tx.setAttribute('y', sy(p.y) + BOX + 7 + i * 7);
                tx.setAttribute('class', 'map-stub-label'); tx.textContent = '→' + label;
                tx.style.cursor = 'pointer'; tx.addEventListener('click', (ev) => { ev.stopPropagation(); sendExit(cmd); });
                const tt = document.createElementNS(NS, 'title'); tt.textContent = `exit: ${label}`; tx.appendChild(tt);
                svg.appendChild(tx);
                i++;
            }
        }

        // POI overlay: curated locations (shops/mobs/crafting/clans/eq/area entrances) keyed
        // by room vnum, color-coded by category. From the map DB `locations` table.
        const POI_COLOR = { shop: '#3fb950', crafting: '#d29922', mob: '#f85149', clan: '#a371f7', eq: '#e3b341', item: '#39c5cf', area: '#58a6ff', misc: '#8b949e' };
        const poiByVnum = new Map();
        for (const l of (graph.locations || [])) { if (!poiByVnum.has(l.vnum)) poiByVnum.set(l.vnum, []); poiByVnum.get(l.vnum).push(l); }

        // rooms
        for (const [v, p] of pos) {
            if (!inView(p)) continue;
            const room = graph.rooms.get(v) || {};
            const g = document.createElementNS(NS, 'g');
            g.setAttribute('class', 'map-area-room' + (v === curVnum ? ' current' : '') + (v === curVnum && this.mapUncertain ? ' uncertain' : '') + (placing ? ' placing' : '') + (placing && this._mapCandidates && this._mapCandidates.has(v) ? ' candidate' : ''));
            const rect = document.createElementNS(NS, 'rect');
            rect.setAttribute('x', sx(p.x)); rect.setAttribute('y', sy(p.y));
            rect.setAttribute('width', BOX); rect.setAttribute('height', BOX); rect.setAttribute('rx', 4);
            if (v === curVnum) rect.setAttribute('filter', 'url(#map-glow)');
            g.appendChild(rect);
            const ttl = document.createElementNS(NS, 'title');
            let tip = room.name || ('#' + v);
            if (room.desc) tip += '\n' + room.desc;        // hover shows the room description
            ttl.textContent = tip; g.appendChild(ttl);

            // POI marker (colored dot) + label for this room, if it's a point of interest.
            const pois = poiByVnum.get(v);
            if (pois && pois.length) {
                const pri = pois[0];
                const color = POI_COLOR[pri.category] || POI_COLOR.misc;
                ttl.textContent += '\n★ ' + pois.map(pp => `${pp.label} [${pp.category}]`).join('; ');
                const dot = document.createElementNS(NS, 'circle');
                dot.setAttribute('cx', sx(p.x) + BOX - 3); dot.setAttribute('cy', sy(p.y) + 3); dot.setAttribute('r', 3);
                dot.setAttribute('fill', color); dot.setAttribute('class', 'map-poi-dot');
                g.appendChild(dot);
                // Text label for real POIs (shop/mob/crafting/…). Skip 'area' POIs — those just
                // name the area you're in (redundant with the title) and crowd the top; the dot stays.
                if (pri.category !== 'area') {
                    const pl = document.createElementNS(NS, 'text');
                    pl.setAttribute('x', sx(p.x) + BOX / 2); pl.setAttribute('y', sy(p.y) - 2);
                    pl.setAttribute('class', 'map-poi-label'); pl.setAttribute('fill', color);
                    pl.textContent = this._truncate(String(pri.label).replace(/^[^:]+:\s*/, ''), 16);
                    g.appendChild(pl);
                }
            }
            const vd = vert.get(v);
            const addGlyph = (txt, yy, cmd, tip) => {
                const t = document.createElementNS(NS, 'text');
                t.setAttribute('x', sx(p.x) + BOX / 2); t.setAttribute('y', yy);
                t.setAttribute('class', 'map-vglyph'); t.textContent = txt;
                t.style.pointerEvents = 'auto'; t.style.cursor = 'pointer';
                t.addEventListener('click', (ev) => { ev.stopPropagation(); this._mapWalkTo(v, cmd); });
                const tt = document.createElementNS(NS, 'title'); tt.textContent = tip; t.appendChild(tt);
                g.appendChild(t);
            };
            if (vd && vd.up) addGlyph('▲', sy(p.y) + 7, vd.upCmd, 'Go up from here');
            if (vd && vd.down) addGlyph('▼', sy(p.y) + BOX - 2, vd.downCmd, 'Go down from here (e.g. to the sewers)');
            if (placing) {
                g.style.cursor = 'pointer'; g.addEventListener('click', () => { if (!this._mapDidDrag) this._mapSetPosition(v); });   // "I am here"
            } else if (v !== curVnum) {
                g.style.cursor = 'pointer'; g.addEventListener('click', () => { if (!this._mapDidDrag) this._mapWalkTo(v); });         // walk there
            }
            // Right-click ANY room → set it as your location. Always available, so a WRONG
            // placement (confidently mis-tracked) can be corrected without entering place-mode.
            g.addEventListener('contextmenu', (ev) => { ev.preventDefault(); ev.stopPropagation(); this._mapSetPosition(v); });
            svg.appendChild(g);
        }
        const footer = document.getElementById('map-footer');
        if (footer && !placing) footer.textContent = `${graph.name}: ${comp.size} rooms on this level` + (this.mapUncertain ? ' · approximate position' : '');
    }

    // Click-to-walk: WEIGHTED shortest path (Dijkstra) over in-area exits — respects each
    // exit's cost so it routes AROUND high-weight "avoid" exits (weight 100/1000) — then
    // sends each step's command.
    _mapWalkTo(target, thenCmd) {
        const graph = this.mapAreaGraph, cur = this.mapCurrentVnum;
        if (!graph || cur == null) return;
        let steps = [];
        if (target !== cur) {
            const adj = new Map();
            for (const v of graph.rooms.keys()) adj.set(v, []);
            for (const e of graph.exits) if (adj.has(e.from)) adj.get(e.from).push({ to: e.to, cmd: e.cmd || e.dir, w: e.w || 1 });
            const dist = new Map([[cur, 0]]), prev = new Map();
            const pq = [{ v: cur, d: 0 }];
            while (pq.length) {
                let mi = 0; for (let i = 1; i < pq.length; i++) if (pq[i].d < pq[mi].d) mi = i;
                const { v, d } = pq.splice(mi, 1)[0];
                if (v === target) break;
                if (d > (dist.has(v) ? dist.get(v) : Infinity)) continue;
                for (const ex of (adj.get(v) || [])) {
                    const nd = d + (ex.w || 1);
                    if (nd < (dist.has(ex.to) ? dist.get(ex.to) : Infinity)) {
                        dist.set(ex.to, nd); prev.set(ex.to, { from: v, cmd: ex.cmd }); pq.push({ v: ex.to, d: nd });
                    }
                }
            }
            if (!prev.has(target)) { const f = document.getElementById('map-footer'); if (f) f.textContent = 'No known path to that room.'; return; }
            let v = target; while (v !== cur) { const p = prev.get(v); if (!p) break; steps.unshift(p.cmd); v = p.from; }
        }
        for (const cmd of steps) if (cmd) this.connection.sendCommand(cmd);
        if (thenCmd) this.connection.sendCommand(thenCmd);   // e.g. after walking to a manhole room, go down
    }

    _truncate(str, max) {
        return str && str.length > max ? str.substring(0, max - 1) + '\u2026' : str || '';
    }

    // Helper to update a single stat block (with conditional display)
    updateStatBlock(statId, current, max, label, show) {
        const block = document.getElementById(`${statId}-block`);
        const fill = document.getElementById(`${statId}-fill`);
        const value = document.getElementById(`${statId}-value`);
        const labelEl = document.getElementById(`${statId}-label`);

        // Show/hide block based on whether it has data
        if (block) {
            if (show) {
                block.classList.remove('hidden');
            } else {
                block.classList.add('hidden');
                return; // Don't update hidden blocks
            }
        }

        if (fill && max > 0) {
            const percent = Math.min(100, Math.max(0, (current / max) * 100));
            fill.style.width = `${percent}%`;

            // Add color classes for HP based on percentage
            if (statId === 'hp') {
                fill.classList.remove('low', 'medium');
                if (percent <= 25) {
                    fill.classList.add('low');
                } else if (percent <= 50) {
                    fill.classList.add('medium');
                }
            }
        }

        if (value) {
            value.textContent = `${current}/${max}`;
        }

        if (labelEl && label) {
            // Set tooltip instead of replacing icon with text
            labelEl.title = label;
        }
    }

    onError(error) {
        console.error('=== CONNECTION ERROR ===', error);
        // Don't show alarming error messages if we're going to auto-reconnect
        // The session resume message will confirm everything is fine
        if (this.connection && this.connection.intentionalDisconnect) {
            this.appendOutput('Error: ' + error, 'error');
        }
        // Otherwise stay quiet - reconnect will either succeed (session resumed) or fail (then show error)
    }

    updateConnectionStatus(status) {
        // Track MUD link liveness for the connection's auto-reconnect gate. A character
        // the user let go linkdead (#end / disconnect / MUD close) must NOT be auto-
        // resurrected by a wmt-server restart — only a manual reconnect brings it back.
        // 'reconnecting'/transient states intentionally leave the last known value.
        if (this.connection) {
            if (status === 'mud_disconnected') this.connection.mudLinkDead = true;
            else if (status === 'connected') this.connection.mudLinkDead = false;
        }

        // Suppress status bar flicker during brief reconnects (WiFi blips)
        if (status === 'reconnecting') {
            if (!this.reconnectingSince) {
                this.reconnectingSince = Date.now();
            }
            return; // Don't update status bar - keep showing "Connected"
        }

        if (this.reconnectingSince) {
            const elapsed = Date.now() - this.reconnectingSince;
            if (elapsed < 5000) {
                if (status === 'connected') {
                    // Reconnected quickly - clear suppression and fall through
                    // to update UI (safe even if already showing "Connected")
                    this.reconnectingSince = null;
                } else {
                    // Suppress intermediate states (connecting, authenticating)
                    return;
                }
            } else {
                // Been reconnecting too long (>5s) - start showing real status
                this.reconnectingSince = null;
            }
        }

        const indicator = document.querySelector('.status-indicator');
        const text = document.querySelector('.status-text');

        if (indicator) {
            indicator.className = 'status-indicator ' + (status === 'reconnecting' ? 'connecting' : status);
        }

        if (text) {
            const mudHost = window.WMT_CONFIG?.mudHost || '3k.org';
            const statusMap = {
                'connected': `Connected to ${mudHost}`,
                'connecting': 'Connecting...',
                'authenticating': 'Authenticating...',
                'reconnecting': 'Reconnecting...',
                'disconnected': 'Disconnected',
                'mud_disconnected': `Disconnected from ${mudHost}`
            };
            text.textContent = statusMap[status] || status;
        }
    }

    appendOutput(text, type = 'mud', options = {}) {
        // During #read, suppress system confirmation messages (TinTin++ behavior)
        if (this.readingSilent && type === 'system') return;

        // Queue for next animation frame — batches rapid lines into a single DOM update
        if (!this._renderQueue) this._renderQueue = [];
        this._renderQueue.push({ text, type, options });

        if (!this._renderPending) {
            this._renderPending = true;
            requestAnimationFrame(() => this._flushRenderQueue());
        }
    }

    // Flush all queued lines to DOM in a single batch (one reflow per frame)
    _flushRenderQueue() {
        this._renderPending = false;
        const queue = this._renderQueue;
        this._renderQueue = [];

        const output = document.getElementById('mud-output');
        if (!output || queue.length === 0) return;

        const fragment = document.createDocumentFragment();
        let lastSound = null;

        for (const item of queue) {
            const line = document.createElement('div');
            line.className = 'line ' + item.type;

            // ANSI carry-over: re-enabled with a reset on every outbound command.
            // Pure-on caused 14+ line color bleeds when the MUD forgot a reset.
            // Pure-off broke multi-line content like room descriptions where the
            // MUD legitimately sends color once and expects subsequent lines to
            // inherit. The middle ground: carry color across MUD lines (so room
            // text renders consistently), but clear `_ansiCarry` whenever a
            // command is dispatched (see connection wrap in setupConnection).
            // Result: legitimate continuations work; rapid-fire bot loops reset
            // frequently enough that bleeds are bounded to a single output block.
            let rawText = item.text;
            if (item.type === 'mud' && this._ansiCarry) {
                rawText = this._ansiCarry + rawText;
            }

            // Convert ANSI codes to HTML
            let html = this.ansiToHtml(rawText);

            // Track ANSI state at end of this line for carry-over (MUD lines only)
            if (item.type === 'mud') {
                this._ansiCarry = this._extractAnsiState(rawText);
            }

            // Convert <hl style="...">text</hl> tags to styled spans (from server-side highlights)
            html = html.replace(/&lt;hl style="([^"]*)"&gt;(.*?)&lt;\/hl&gt;/gi, '<span style="$1">$2</span>');

            line.innerHTML = html || '&nbsp;';
            // Optional one-click recovery action on a line (e.g. Retry a failed #read).
            const acts = item.options.actions || (item.options.action ? [item.options.action] : []);
            for (const a of acts) {
                if (!a || typeof a.run !== 'function') continue;
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'output-action';
                btn.textContent = a.label || 'Retry';
                btn.addEventListener('click', () => { btn.disabled = true; a.run(); });
                line.appendChild(document.createTextNode(' '));
                line.appendChild(btn);
            }
            fragment.appendChild(line);

            if (item.options.sound) lastSound = item.options.sound;
        }

        output.appendChild(fragment);

        // Scrollback limit - remove old lines to prevent memory issues
        // Use efficient batch removal to minimize layout thrashing (which can reset mobile zoom)
        const maxLines = this.preferences.scrollbackLimit || 5000;
        const trimAmount = 500; // Remove in batches for efficiency
        if (output.children.length > maxLines + trimAmount) {
            // Use Range API for efficient batch removal (single reflow)
            const range = document.createRange();
            range.setStartBefore(output.firstChild);
            range.setEndAfter(output.children[trimAmount - 1]);
            range.deleteContents();
        }

        // Smart auto-scroll: scroll to bottom if enabled AND user hasn't scrolled up
        if (this.preferences.scrollOnOutput !== false && !this.userScrolledUp) {
            output.scrollTop = output.scrollHeight;
            this.lastScrollTop = output.scrollTop;
        }

        // Play sound (last one wins if multiple in batch)
        if (lastSound) this.playSound(lastSound);
    }

    ansiToHtml(text) {
        // Handle backspace characters (MUD uses \b to overwrite previous char for formatting)
        text = text.replace(/.\x08/g, '');

        // Escape HTML first
        text = text.replace(/&/g, '&amp;')
                   .replace(/</g, '&lt;')
                   .replace(/>/g, '&gt;');

        const ansiSpans = {
            '1': '<span style="font-weight:bold">',
            '2': '<span style="opacity:0.7">',           // dim
            '3': '<span style="font-style:italic">',     // italic
            '4': '<span style="text-decoration:underline">',
            '5': '<span style="animation:blink 1s step-end infinite">', // blink
            '7': '<span style="color:var(--mud-bg-color, #000000);background-color:var(--mud-text-color, #00ff00)">',  // reverse
            '30': '<span style="color:#555555">',  // dark gray (visible on black)
            '31': '<span style="color:#cc4444">',  // dim red
            '32': '<span style="color:#44cc44">',  // dim green
            '33': '<span style="color:#cccc44">',  // dim yellow
            '34': '<span style="color:#4444cc">',  // dim blue
            '35': '<span style="color:#cc44cc">',  // dim magenta
            '36': '<span style="color:#44cccc">',  // dim cyan
            '37': '<span style="color:#cccccc">',  // dim white/gray
            '40': '<span style="background-color:#000000">', // bg black
            '41': '<span style="background-color:#cc4444">', // bg red
            '42': '<span style="background-color:#44cc44">', // bg green
            '43': '<span style="background-color:#cccc44">', // bg yellow
            '44': '<span style="background-color:#4444cc">', // bg blue
            '45': '<span style="background-color:#cc44cc">', // bg magenta
            '46': '<span style="background-color:#44cccc">', // bg cyan
            '47': '<span style="background-color:#cccccc">', // bg white
            '90': '<span style="color:#888888">',  // bright black (gray)
            '91': '<span style="color:#ff5555">',  // bright red
            '92': '<span style="color:#55ff55">',  // bright green
            '93': '<span style="color:#ffff55">',  // bright yellow
            '94': '<span style="color:#5555ff">',  // bright blue
            '95': '<span style="color:#ff55ff">',  // bright magenta
            '96': '<span style="color:#55ffff">',  // bright cyan
            '97': '<span style="color:#ffffff">'   // bright white
        };

        // Track open spans so we can close them all on reset
        let openSpans = 0;
        // Track which attribute spans are currently open so we don't nest duplicates.
        // Without this, repeated \x1b[2m sequences stack opacity:0.7 spans → multiplicative
        // dimming that visually reads as a gradient fading to black.
        const attrOpen = { '1': false, '2': false, '3': false, '4': false, '5': false, '7': false };

        return text.replace(/\x1b\[([0-9;]+)m/g, (match, codes) => {
            const codeList = codes.split(';');
            let result = '';

            for (let i = 0; i < codeList.length; i++) {
                const code = codeList[i];

                if (code === '0' || code === '') {
                    // Reset: close ALL open spans
                    result += '</span>'.repeat(openSpans);
                    openSpans = 0;
                    for (const k in attrOpen) attrOpen[k] = false;
                } else if (code === '38' && codeList[i + 1] === '5' && i + 2 < codeList.length) {
                    // 256-color foreground: 38;5;N
                    result += `<span style="color:${this.xterm256ToRgb(parseInt(codeList[i + 2]))}">`;
                    openSpans++;
                    i += 2;
                } else if (code === '48' && codeList[i + 1] === '5' && i + 2 < codeList.length) {
                    // 256-color background: 48;5;N
                    result += `<span style="background-color:${this.xterm256ToRgb(parseInt(codeList[i + 2]))}">`;
                    openSpans++;
                    i += 2;
                } else if (code === '38' && codeList[i + 1] === '2' && i + 4 < codeList.length) {
                    // Truecolor foreground: 38;2;R;G;B
                    result += `<span style="color:rgb(${codeList[i + 2]},${codeList[i + 3]},${codeList[i + 4]})">`;
                    openSpans++;
                    i += 4;
                } else if (code === '48' && codeList[i + 1] === '2' && i + 4 < codeList.length) {
                    // Truecolor background: 48;2;R;G;B
                    result += `<span style="background-color:rgb(${codeList[i + 2]},${codeList[i + 3]},${codeList[i + 4]})">`;
                    openSpans++;
                    i += 4;
                } else if (code === '39') {
                    // Default foreground - close spans and let parent color through
                    result += '</span>'.repeat(openSpans);
                    openSpans = 0;
                } else if (code === '49') {
                    // Default background - no action needed in most cases
                } else if (ansiSpans[code]) {
                    // For attribute codes (1=bold, 2=dim, 3=italic, 4=underline, 5=blink, 7=reverse),
                    // skip if already open. Repeated identical attribute spans nest CSS effects
                    // (opacity multiplies, etc.) which produces visual artifacts like gradient fades.
                    if (attrOpen.hasOwnProperty(code)) {
                        if (attrOpen[code]) continue;
                        attrOpen[code] = true;
                    }
                    result += ansiSpans[code];
                    openSpans++;
                }
            }

            return result;
        });
    }

    // Extract the active ANSI state at the end of a text string.
    // Returns an ANSI escape sequence (e.g. "\x1b[1;32m") representing
    // the cumulative color/attribute state, or '' if reset/default.
    // Used to carry color state across MUD output lines — real terminals
    // persist color across newlines but WMT processes lines independently.
    _extractAnsiState(text) {
        let fg = null, bg = null, bold = false, dim = false, italic = false;
        let underline = false, blink = false, reverse = false;

        const regex = /\x1b\[([0-9;]+)m/g;
        let match;
        while ((match = regex.exec(text)) !== null) {
            const codes = match[1].split(';');
            for (let i = 0; i < codes.length; i++) {
                const n = parseInt(codes[i]);
                if (n === 0 || isNaN(n)) {
                    fg = null; bg = null; bold = false; dim = false;
                    italic = false; underline = false; blink = false; reverse = false;
                } else if (n === 1) bold = true;
                else if (n === 2) dim = true;
                else if (n === 3) italic = true;
                else if (n === 4) underline = true;
                else if (n === 5) blink = true;
                else if (n === 7) reverse = true;
                else if (n === 22) { bold = false; dim = false; }
                else if (n === 23) italic = false;
                else if (n === 24) underline = false;
                else if (n === 25) blink = false;
                else if (n === 27) reverse = false;
                else if (n === 39) fg = null;
                else if (n === 49) bg = null;
                else if (n >= 30 && n <= 37) fg = String(n);
                else if (n >= 90 && n <= 97) fg = String(n);
                else if (n >= 40 && n <= 47) bg = String(n);
                else if (n >= 100 && n <= 107) bg = String(n);
                else if ((n === 38 || n === 48) && codes[i + 1] === '5' && i + 2 < codes.length) {
                    if (n === 38) fg = `38;5;${codes[i + 2]}`;
                    else bg = `48;5;${codes[i + 2]}`;
                    i += 2;
                } else if ((n === 38 || n === 48) && codes[i + 1] === '2' && i + 4 < codes.length) {
                    if (n === 38) fg = `38;2;${codes[i + 2]};${codes[i + 3]};${codes[i + 4]}`;
                    else bg = `48;2;${codes[i + 2]};${codes[i + 3]};${codes[i + 4]}`;
                    i += 4;
                }
            }
        }

        const parts = [];
        if (bold) parts.push('1');
        if (dim) parts.push('2');
        if (italic) parts.push('3');
        if (underline) parts.push('4');
        if (blink) parts.push('5');
        if (reverse) parts.push('7');
        if (fg) parts.push(fg);
        if (bg) parts.push(bg);

        return parts.length > 0 ? '\x1b[' + parts.join(';') + 'm' : '';
    }

    // Convert xterm 256-color index to CSS rgb() string
    xterm256ToRgb(idx) {
        const standard = ['#000000','#aa0000','#00aa00','#aa5500','#0000aa','#aa00aa','#00aaaa','#aaaaaa'];
        const bright = ['#555555','#ff5555','#55ff55','#ffff55','#5555ff','#ff55ff','#55ffff','#ffffff'];
        if (idx < 8) return standard[idx];
        if (idx < 16) return bright[idx - 8];
        if (idx < 232) {
            // 6x6x6 color cube (indices 16-231)
            const ci = idx - 16;
            const levels = [0, 95, 135, 175, 215, 255];
            return `rgb(${levels[Math.floor(ci / 36)]},${levels[Math.floor((ci % 36) / 6)]},${levels[ci % 6]})`;
        }
        // Grayscale (indices 232-255)
        const g = 8 + (idx - 232) * 10;
        return `rgb(${g},${g},${g})`;
    }

    playSound(sound) {
        // Use the same notification sound settings as playBell
        this.playBell();
    }

    // Pinch-to-zoom font size on mobile
    setupPinchZoom(element) {
        let initialDistance = null;
        let initialFontSize = null;

        const getDistance = (touches) => {
            const dx = touches[0].clientX - touches[1].clientX;
            const dy = touches[0].clientY - touches[1].clientY;
            return Math.sqrt(dx * dx + dy * dy);
        };

        element.addEventListener('touchstart', (e) => {
            if (e.touches.length === 2) {
                initialDistance = getDistance(e.touches);
                initialFontSize = this.preferences.fontSizeMobile || this.preferences.fontSize || 14;
                e.preventDefault(); // Prevent browser zoom
            }
        }, { passive: false });

        element.addEventListener('touchmove', (e) => {
            if (e.touches.length === 2 && initialDistance !== null) {
                e.preventDefault(); // Prevent browser zoom

                const currentDistance = getDistance(e.touches);
                const scale = currentDistance / initialDistance;

                // Calculate new font size with some dampening
                let newSize = Math.round(initialFontSize * scale);

                // Clamp to valid range (matches settings slider)
                newSize = Math.max(6, Math.min(24, newSize));

                // Only update if changed
                if (newSize !== (this.preferences.fontSizeMobile || this.preferences.fontSize)) {
                    this.preferences.fontSizeMobile = newSize;

                    // Apply to output and MIP bar
                    const output = document.getElementById('mud-output');
                    const mipBar = document.querySelector('.mip-status-bar');
                    if (output) output.style.setProperty('--mud-font-size', newSize + 'px');
                    if (mipBar) mipBar.style.setProperty('--mud-font-size', newSize + 'px');

                    // Show indicator
                    this.showFontSizeIndicator(newSize);
                }
            }
        }, { passive: false });

        element.addEventListener('touchend', (e) => {
            if (initialDistance !== null && e.touches.length < 2) {
                // Gesture ended - save the preference immediately without reading from DOM
                this.saveCurrentPreferences();
                initialDistance = null;
                initialFontSize = null;
            }
        });
    }

    // Show brief font size indicator during pinch zoom
    showFontSizeIndicator(size) {
        let indicator = document.getElementById('font-size-indicator');

        if (!indicator) {
            indicator = document.createElement('div');
            indicator.id = 'font-size-indicator';
            indicator.style.cssText = `
                position: fixed;
                top: 50%;
                left: 50%;
                transform: translate(-50%, -50%);
                background: rgba(0, 0, 0, 0.8);
                color: #00ff00;
                padding: 15px 25px;
                border-radius: 8px;
                font-size: 24px;
                font-weight: bold;
                z-index: 10000;
                pointer-events: none;
                transition: opacity 0.3s;
            `;
            document.body.appendChild(indicator);
        }

        indicator.textContent = size + 'px';
        indicator.style.opacity = '1';

        // Clear existing timeout
        if (this.fontSizeIndicatorTimeout) {
            clearTimeout(this.fontSizeIndicatorTimeout);
        }

        // Hide after delay
        this.fontSizeIndicatorTimeout = setTimeout(() => {
            indicator.style.opacity = '0';
        }, 800);
    }

    bindEvents() {
        // "+ New class…" in the entity modals' class dropdowns (delegated: the
        // selects are re-rendered on every modal open). focusin records the
        // pre-change value so the sentinel can snap back to it.
        document.addEventListener('focusin', (e) => {
            const s = e.target;
            if (s instanceof HTMLSelectElement && /-class$/.test(s.id) && s.value !== '__new__') s.dataset.prevValue = s.value;
        });
        document.addEventListener('change', (e) => this._onClassSelectChange(e));

        // Command input
        const input = document.getElementById('command-input');
        const sendBtn = document.getElementById('send-btn');
        const output = document.getElementById('mud-output');

        if (input) {
            input.addEventListener('keydown', (e) => this.handleInputKeydown(e));
            // Reset history search when user types/modifies input
            // This ensures up arrow starts fresh after any text change
            input.addEventListener('input', () => {
                this.resetHistorySearch();
                this.autoResizeInput();
            });
            // Auto-resize after paste (deferred so value is updated)
            input.addEventListener('paste', () => {
                setTimeout(() => this.autoResizeInput(), 0);
            });
        }

        if (sendBtn) {
            sendBtn.addEventListener('click', () => this.sendCommand());
        }

        // Numpad movement (opt-in pref): capture-phase + document-level so it works
        // while the game input is focused and is handled before history-nav/typing.
        document.addEventListener('keydown', (e) => this._handleNumpadKey(e), true);

        // Smart auto-scroll: detect when user scrolls up manually
        if (output) {
            output.addEventListener('scroll', () => {
                // Ignore scroll events briefly after sending command (mobile keyboard causes false triggers)
                if (this.ignoreScrollEvents) return;

                const currentScrollTop = output.scrollTop;
                const atBottom = output.scrollHeight - currentScrollTop - output.clientHeight < 50;

                // Only set userScrolledUp=true if user actually scrolled UP (scrollTop decreased)
                // This prevents false triggers when new content increases scrollHeight
                if (currentScrollTop < this.lastScrollTop - 10) {
                    // User scrolled up - stop auto-scroll
                    this.userScrolledUp = true;
                } else if (atBottom) {
                    // User scrolled to bottom - resume auto-scroll
                    this.userScrolledUp = false;
                }
                // If scrollTop increased or stayed same, don't change the flag
                // (content was added, or user scrolled down)

                this.lastScrollTop = currentScrollTop;
            });

            // Click anywhere on output to focus command input
            output.addEventListener('click', (e) => {
                // Don't focus if user is selecting text
                const selection = window.getSelection();
                if (selection && selection.toString().length > 0) return;

                // Focus the command input
                document.getElementById('command-input')?.focus();
            });

            // Pinch-to-zoom for font size on mobile
            this.setupPinchZoom(output);
        }

        // Also allow clicking on the output container (outside the output itself)
        const outputContainer = document.querySelector('.output-container');
        if (outputContainer) {
            outputContainer.addEventListener('click', (e) => {
                // Only if clicking on the container itself, not its children that have their own handlers
                if (e.target === outputContainer || e.target.classList.contains('split-area')) {
                    document.getElementById('command-input')?.focus();
                }
            });
        }

        // MIP stat bar click handlers - open conditions modal
        document.querySelector('.mip-stat-block.hp')?.addEventListener('click', () => this.openMipConditionsModal('hp'));
        document.querySelector('.mip-stat-block.sp')?.addEventListener('click', () => this.openMipConditionsModal('sp'));
        document.querySelector('.mip-stat-block.gp1')?.addEventListener('click', () => this.openMipConditionsModal('gp1'));
        document.querySelector('.mip-stat-block.gp2')?.addEventListener('click', () => this.openMipConditionsModal('gp2'));
        document.querySelector('.mip-stat-block.enemy')?.addEventListener('click', () => this.openMipConditionsModal('enemy'));

        // MIP condition variable dropdown change handler
        document.getElementById('mip-cond-variable')?.addEventListener('change', () => this.updateConditionValueDisplay());

        // Header buttons
        document.getElementById('scripts-btn')?.addEventListener('click', () => this.toggleScriptsSidebar());

        // Chat window buttons
        document.getElementById('chat-toggle-btn')?.addEventListener('click', () => this.toggleChatWindow());
        document.getElementById('chat-close-btn')?.addEventListener('click', () => this.toggleChatWindow());

        // Map window
        document.getElementById('map-toggle-btn')?.addEventListener('click', () => this.toggleMapWindow());
        document.getElementById('map-close-btn')?.addEventListener('click', () => this.toggleMapWindow());
        this.initMapDragging();
        this.initMapZoomPan();

        // Overflow menu: single entry point for settings, dock position, float, popout
        document.getElementById('chat-overflow-btn')?.addEventListener('click', (e) => {
            e.stopPropagation();
            this.toggleChatOverflowMenu();
        });
        document.querySelectorAll('.chat-pos-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                this.setChatMode(btn.dataset.mode);
                this.toggleChatOverflowMenu(false);
            });
        });
        document.getElementById('chat-menu-popout')?.addEventListener('click', () => {
            this.popOutChatWindow();
            this.toggleChatOverflowMenu(false);
        });
        document.getElementById('chat-menu-settings')?.addEventListener('click', () => {
            this.openChannelSettingsModal();
            this.toggleChatOverflowMenu(false);
        });

        // Channel filter dropdown — rebuild options on focus (catches newly-seen channels), apply on change
        const chatFilterSelect = document.getElementById('chat-filter-select');
        if (chatFilterSelect) {
            chatFilterSelect.addEventListener('focus', () => this.populateChatFilterOptions());
            chatFilterSelect.addEventListener('change', (e) => this.setChatFilter(e.target.value));
        }

        // Clear notification when clicking on chat window
        document.getElementById('chat-window')?.addEventListener('click', () => {
            this.clearChatNotification();
        });

        // Initialize chat window dragging
        this.initChatDragging();

        // Wire the "↓ N new" pill scroll-listener + click handler in main window.
        // Popout gets its own wiring at openChatPopout time.
        this.initChatNewPill('main');

        // New dropdown menu
        const newBtn = document.getElementById('new-btn');
        const newMenu = document.getElementById('new-menu');
        if (newBtn && newMenu) {
            newBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                newMenu.classList.toggle('open');
            });
            // Close dropdown when clicking elsewhere
            document.addEventListener('click', () => {
                newMenu.classList.remove('open');
            });
            // Close dropdown when clicking menu items
            newMenu.querySelectorAll('button').forEach(btn => {
                btn.addEventListener('click', () => {
                    newMenu.classList.remove('open');
                });
            });
        }

        // Hamburger menu for small screens
        const hamburgerBtn = document.getElementById('hamburger-btn');
        const hamburgerMenu = document.getElementById('hamburger-menu');
        if (hamburgerBtn && hamburgerMenu) {
            hamburgerBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                hamburgerMenu.classList.toggle('open');
                // Close character menu if open
                document.getElementById('character-menu')?.classList.remove('open');
            });
            // Close menu when clicking elsewhere
            document.addEventListener('click', () => {
                hamburgerMenu.classList.remove('open');
            });
            // Close menu when clicking menu items
            hamburgerMenu.querySelectorAll('button').forEach(btn => {
                btn.addEventListener('click', () => {
                    hamburgerMenu.classList.remove('open');
                });
            });
        }

        // Character dropdown menu
        const characterBtn = document.getElementById('character-btn');
        const characterMenu = document.getElementById('character-menu');
        if (characterBtn && characterMenu) {
            characterBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                characterMenu.classList.toggle('open');
                // Close hamburger menu if open
                hamburgerMenu?.classList.remove('open');
            });
            // Close menu when clicking elsewhere
            document.addEventListener('click', () => {
                characterMenu.classList.remove('open');
            });
        }

        document.getElementById('settings-btn')?.addEventListener('click', () => this.openPanel('settings'));
        document.getElementById('bot-btn')?.addEventListener('click', () => this.openPanel('botcontrol'));
        document.getElementById('reconnect-btn')?.addEventListener('click', () => this.reconnect());
        document.getElementById('disconnect-btn')?.addEventListener('click', () => this.disconnect());
        document.getElementById('logout-btn')?.addEventListener('click', () => this.logout());

        // Handle app returning from background (mobile app switching)
        document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'visible') {
                // Don't auto-reconnect if user explicitly disconnected
                if (this.connection && this.connection.intentionalDisconnect) return;

                // PWA on iOS needs a moment to stabilize after unfreeze
                const isPWA = window.navigator.standalone === true;
                const delay = isPWA ? 500 : 50;

                setTimeout(() => {
                    // App came back to foreground - check if WebSocket is still alive
                    if (this.connection && this.connection.socket) {
                        const state = this.connection.socket.readyState;
                        if (state === WebSocket.CLOSED || state === WebSocket.CLOSING) {
                            // Obviously dead - reconnect immediately
                            if (!this.connection.socket || this.connection.socket.readyState !== WebSocket.CONNECTING) {
                                console.log('WebSocket dead after app resume, reconnecting...');
                                this.connection.reconnectAttempts = 0;
                                this.connection.connect();
                            }
                        } else if (state === WebSocket.OPEN) {
                            // Connection looks alive — verify, but with a GENEROUS timeout.
                            // A tab that just unfroze has throttled timers/network for a
                            // moment; the old 5s window tripped constantly on app-switch and
                            // forced needless reconnects. 12s only fires on a truly dead socket.
                            this.verifyConnectionHealth(12000);
                        }
                    }
                }, delay);
            }
        });

        // MIP is now controlled via Settings panel, auto-enabled on connect

        // Scripts sidebar
        document.getElementById('scripts-sidebar-close')?.addEventListener('click', () => this.closeScriptsSidebar());
        document.getElementById('close-scripts-btn')?.addEventListener('click', () => this.closeScriptsSidebar());
        document.getElementById('add-class-btn')?.addEventListener('click', () => this.promptAddClass());
        // Sidebar search (2026-10-14): lives OUTSIDE scripts-sidebar-content so every
        // re-render (each save re-renders) keeps the typed text; state in _scriptsFilter.
        const scriptsSearch = document.getElementById('scripts-search');
        if (scriptsSearch) {
            let searchTimer = null;
            scriptsSearch.addEventListener('input', () => {
                clearTimeout(searchTimer);
                searchTimer = setTimeout(() => {
                    this._scriptsFilter = scriptsSearch.value.trim();
                    this.renderScriptsSidebar();
                }, 120);
            });
            scriptsSearch.addEventListener('keydown', (e) => {
                if (e.key === 'Escape') {
                    scriptsSearch.value = '';
                    this._scriptsFilter = '';
                    this.renderScriptsSidebar();
                }
                e.stopPropagation();
            });
        }
        document.getElementById('upload-script-btn')?.addEventListener('click', () => {
            document.getElementById('script-file-input')?.click();
        });
        document.getElementById('script-file-input')?.addEventListener('change', (e) => this.handleScriptUpload(e));
        this.initSidebarResize();

        // Panel close buttons
        document.querySelectorAll('.panel-close').forEach(btn => {
            btn.addEventListener('click', () => this.closePanel());
        });

        // Modal close - only close if mousedown AND mouseup both on overlay
        // (prevents closing when drag-selecting text overshoots the modal border)
        document.querySelectorAll('.modal-overlay').forEach(overlay => {
            let mouseDownOnOverlay = false;
            overlay.addEventListener('mousedown', (e) => {
                mouseDownOnOverlay = (e.target === overlay);
            });
            overlay.addEventListener('click', (e) => {
                if (e.target === overlay && mouseDownOnOverlay) {
                    this.closeModal();
                }
                mouseDownOnOverlay = false;
            });
        });

        // Window focus - prevent multiple connections
        window.addEventListener('focus', () => {
            if (!this.connection.isConnected() && !this.connection.intentionalDisconnect) {
                this.connection.connect();
            }
        });

        this.installViewportGuard();
    }

    // The page itself must never stay scrolled: only the output pane scrolls.
    // Mobile browsers scroll the DOCUMENT to keep a focused input above the
    // keyboard (or because the page was briefly taller than the screen while the
    // address bar showed); with body overflow:hidden the player can't scroll back,
    // so the top menu bar stays hidden ("header disappeared" on phones). Reset the
    // document scroll whenever the on-screen keyboard is NOT open — never while it
    // is, because on iOS that scroll is what keeps the input above the keyboard.
    // "Keyboard open" is measured (visible viewport much shorter than the window),
    // not inferred from focus: Android's Back button hides the keyboard but leaves
    // focus in the command box, which is exactly the stuck-header state.
    installViewportGuard() {
        // Size the app to the VISIBLE viewport (2026-12-12). iOS Safari doesn't
        // resize the layout when the keyboard opens (it ignores interactive-widget),
        // so a 100dvh app kept its command line UNDER the keyboard, and with the
        // document scroll locked the player could only rubber-band. visualViewport.
        // height is the area above the keyboard on every browser; with the app that
        // tall and the document at scrollTop 0, the input sits right above the keys
        // and the header stays on screen. Skipped while pinch-zoomed (scale > 1),
        // where the visual viewport is a zoom window, not the screen.
        const root = document.documentElement;
        const fit = () => {
            const vv = window.visualViewport;
            if (vv && vv.scale > 1.05) return;
            const h = Math.round(vv ? vv.height : window.innerHeight);
            if (h > 0) root.style.setProperty('--app-height', h + 'px');
            const se = document.scrollingElement || root;
            if (window.scrollY || se.scrollTop) {
                window.scrollTo(0, 0);
                se.scrollTop = 0;
            }
        };
        // Browsers also scroll the document to reveal a focused input; the app now
        // always fits the visible area, so any document scroll is unwanted.
        window.addEventListener('scroll', fit, { passive: true });
        if (window.visualViewport) {
            window.visualViewport.addEventListener('resize', fit);
            window.visualViewport.addEventListener('scroll', fit);
        }
        // Keyboard open/close animates; settle once it's done.
        document.addEventListener('focusin', () => { setTimeout(fit, 50); setTimeout(fit, 350); });
        document.addEventListener('focusout', () => { setTimeout(fit, 50); setTimeout(fit, 350); });
        window.addEventListener('orientationchange', () => setTimeout(fit, 300));
        window.addEventListener('resize', fit);
        window.addEventListener('pageshow', fit);
        fit();
    }

    handleInputKeydown(e) {
        const input = e.target;

        switch (e.key) {
            case 'Enter':
                if (e.shiftKey) {
                    // Shift+Enter inserts newline (default textarea behavior)
                    setTimeout(() => this.autoResizeInput(), 0);
                    return;
                }
                // If the input has unbalanced opening braces (e.g. user typed
                // "#alias {mfill}" and is mid-definition), treat plain Enter
                // like Shift+Enter so they can keep typing the body. Submit
                // only when braces balance. parseMultiLineInput later groups
                // the brace block into a single command.
                if (this.hasUnclosedBraces(input.value)) {
                    setTimeout(() => this.autoResizeInput(), 0);
                    return;
                }
                e.preventDefault();
                this.sendCommand();
                break;

            case 'ArrowUp':
                // Only navigate history when content is single-line
                if (!input.value.includes('\n')) {
                    e.preventDefault();
                    this.navigateHistory(1);  // Go to older commands (higher index)
                }
                break;

            case 'ArrowDown':
                if (!input.value.includes('\n')) {
                    e.preventDefault();
                    this.navigateHistory(-1);  // Go to newer commands (lower index)
                }
                break;

            case 'Tab':
                e.preventDefault();
                // TODO: Tab completion
                break;
        }
    }

    async sendCommand() {
        const input = document.getElementById('command-input');
        if (!input) return;

        const rawInput = input.value;

        // Track last user input for idle disconnect (deadman switch)
        this.lastUserInput = Date.now();
        // Phase 3 Step 4: RECEIVED INPUT fires ONLY on the server (per 'command'
        // message, server.js dispatchServerEvent — it owns $idle and every other
        // input-reset variable). The local fire here made every handler run TWICE
        // (client + server): idempotent bodies (#var idle 0) converged, cumulative
        // ones (#math c $c+1) double-counted, and a handler that sent a MUD command
        // re-entered the server dispatch for a third fire. Local-only typed lines
        // (# queries etc.) no longer count as "input" — matching lastInputAt, which
        // only ever stamped on commands that actually went to the game.

        // Check if this is the #verbatim toggle command itself (always allow it)
        const trimmed = rawInput.trim().toLowerCase();
        if (trimmed === '#verbatim' || trimmed === '#verb') {
            if (this.preferences.echoCommands !== false) {
                this.appendOutput('> ' + rawInput, 'command');
            }
            this.cmdVerbatim([]);
            if (this.preferences.retainLastCommand) {
                input.value = rawInput;
            } else {
                input.value = '';
            }
            this.historyIndex = -1;
            return;
        }

        // Verbatim mode: send raw input directly to MUD, no parsing
        if (this.preferences.verbatimMode) {
            // Add to history (skip consecutive duplicates)
            if (rawInput.trim() && this.commandHistory[0] !== rawInput) {
                this.commandHistory.unshift(rawInput);
                if (this.commandHistory.length > this.maxHistorySize) {
                    this.commandHistory.pop();
                }
            }
            // Echo if enabled
            if (this.preferences.echoCommands !== false) {
                this.appendOutput('> ' + rawInput, 'command');
            }
            // Split on newlines only (for multi-line paste), send each line raw
            const lines = rawInput.split('\n');
            for (const line of lines) {
                this.connection.sendCommand(line, true);
            }
            this.resetHistorySearch();
            input.value = '';
            if (this.preferences.retainLastCommand) input.value = rawInput;
            this.userScrolledUp = false;
            this.ignoreScrollEvents = true;
            const output = document.getElementById('mud-output');
            if (output) {
                output.scrollTop = output.scrollHeight;
                this.lastScrollTop = output.scrollTop;
            }
            setTimeout(() => { this.ignoreScrollEvents = false; }, 500);
            return;
        }

        // Parse multi-line input into individual commands
        const commands = this.parseMultiLineInput(rawInput);

        // Process each command sequentially (await async commands like #class)
        for (const command of commands) {
            // Add to history (skip consecutive duplicates)
            if (command.trim() && this.commandHistory[0] !== command) {
                this.commandHistory.unshift(command);
                if (this.commandHistory.length > this.maxHistorySize) {
                    this.commandHistory.pop();
                }
            }

            // Echo command if enabled (show empty as just ">")
            if (this.preferences.echoCommands !== false) {
                this.appendOutput('> ' + command, 'command');
            }

            // Check for client-side # commands
            if (command.startsWith('#')) {
                // Phase 3 Step 3: typed variable mutations execute on the SERVER
                // (single owner). Falls through to local execution for queries,
                // #list, mixed chains, bulk reads, and disconnected sessions.
                // commands.length === 1: multi-line PASTES stay fully local —
                // a routed line 1 would return asynchronously, so a pasted
                // line 2 using $x would substitute against a not-yet-updated
                // view (a stale-$x race that local synchronous execution
                // doesn't have). Single typed lines (the normal case) route.
                if (commands.length === 1 && this._tryRouteTypedDelayQuery(command)) {
                    // handled: typed #delay list / #undelay answered by delay_list
                } else if (commands.length === 1 && this._shouldRouteTypedVarLine(command)) {
                    this._routeTypedVarLine(command);
                } else {
                    await this.executeCommandString(command);
                }
            } else {
                // Substitute variables before sending (allows alias names with $vars like celstep$num)
                let expandedCommand = this.substituteVariables(command);

                // Check for speedwalk expansion (e.g., "3n2e" -> "n;n;n;e;e")
                const speedwalkExpanded = this.expandSpeedwalk(expandedCommand);
                if (speedwalkExpanded) {
                    expandedCommand = speedwalkExpanded;
                }

                // Send to server (empty commands are allowed - e.g., "press enter to continue")
                this.connection.sendCommand(expandedCommand);
            }
        }

        this.resetHistorySearch();

        // Scroll to bottom and resume auto-scroll when sending a command
        this.userScrolledUp = false;
        this.ignoreScrollEvents = true;  // Ignore scroll events from keyboard hide
        const output = document.getElementById('mud-output');
        if (output) {
            output.scrollTop = output.scrollHeight;
            this.lastScrollTop = output.scrollTop;
        }
        // Re-enable scroll detection after keyboard animation completes
        setTimeout(() => {
            this.ignoreScrollEvents = false;
            // Scroll to bottom again in case content came in during the delay
            if (output && !this.userScrolledUp) {
                output.scrollTop = output.scrollHeight;
                this.lastScrollTop = output.scrollTop;
            }
        }, 500);

        // Clear input unless retainLastCommand is enabled
        if (!this.preferences.retainLastCommand) {
            input.value = '';
        } else {
            // Select all text so next typing replaces it
            input.select();
        }
        this.autoResizeInput();
    }

    // Numpad walking: map numpad keys → movement. e.code is NumLock-independent.
    _handleNumpadKey(e) {
        if (!this.preferences || !this.preferences.numpadMove) return;
        if (e.ctrlKey || e.altKey || e.metaKey) return;
        const dir = {
            Numpad8: 'n', Numpad2: 's', Numpad4: 'w', Numpad6: 'e',
            Numpad7: 'nw', Numpad9: 'ne', Numpad1: 'sw', Numpad3: 'se',
            Numpad5: 'look', NumpadSubtract: 'up', NumpadAdd: 'down'
        }[e.code];
        if (!dir) return;
        // Move when focus is the game input or a non-editable area; leave OTHER text
        // boxes (chat, FTP editor, settings) alone so the numpad types numbers there.
        const t = document.activeElement;
        const otherEditable = t && t.id !== 'command-input' &&
            (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable || (t.closest && t.closest('.CodeMirror')));
        if (otherEditable) return;
        e.preventDefault();
        e.stopPropagation();   // capture phase: stop the game input seeing it (no digit typed / no history nav)
        this._numpadMove(dir);
    }
    _numpadMove(dir) {
        if (!this.connection || !this.connection.connected) return;
        if (this.preferences.echoCommands !== false) this.appendOutput('> ' + dir, 'command');
        this.connection.sendCommand(dir);
    }

    navigateHistory(direction) {
        const input = document.getElementById('command-input');
        if (!input || this.commandHistory.length === 0) return;

        // If starting a new search (index is -1 and going up)
        if (this.historyIndex === -1 && direction === 1) {
            const currentInput = input.value;
            this.historySearchPrefix = currentInput;

            // Build filtered matches list (deduplicated)
            if (currentInput) {
                // Filter history to commands starting with the prefix
                this.historySearchMatches = this.commandHistory.filter((cmd, i, arr) =>
                    cmd.toLowerCase().startsWith(currentInput.toLowerCase()) && arr.indexOf(cmd) === i
                );
            } else {
                // No prefix - use full history, deduplicated
                this.historySearchMatches = this.commandHistory.filter((cmd, i, arr) => arr.indexOf(cmd) === i);
            }
            this.historySearchIndex = -1;
        }

        // Navigate within filtered matches
        const newIndex = this.historySearchIndex + direction;

        if (newIndex < -1) return;
        if (newIndex >= this.historySearchMatches.length) return;

        this.historySearchIndex = newIndex;
        this.historyIndex = newIndex;  // Keep in sync for reset

        if (this.historySearchIndex === -1) {
            // Back to original input
            input.value = this.historySearchPrefix;
        } else {
            input.value = this.historySearchMatches[this.historySearchIndex];
        }

        // Move cursor to end
        input.setSelectionRange(input.value.length, input.value.length);
        this.autoResizeInput();
    }

    // Reset history search state (called when input changes or command is sent)
    resetHistorySearch() {
        this.historyIndex = -1;
        this.historySearchIndex = -1;
        this.historySearchPrefix = '';
        this.historySearchMatches = [];
    }

    // Auto-resize textarea to fit content, capped at max-height
    autoResizeInput() {
        const input = document.getElementById('command-input');
        if (!input) return;
        input.style.height = 'auto';
        const maxHeight = 150;
        if (input.scrollHeight > maxHeight) {
            input.style.height = maxHeight + 'px';
            input.style.overflowY = 'auto';
        } else {
            input.style.height = input.scrollHeight + 'px';
            input.style.overflowY = 'hidden';
        }
    }

    // True if `s` has more '{' than '}' (i.e. an open brace block waiting
    // to be closed). Used to decide whether plain Enter should submit or
    // insert a newline (mid-multi-line definition like #alias body).
    hasUnclosedBraces(s) {
        if (!s || s.indexOf('{') === -1) return false;
        let depth = 0;
        for (let i = 0; i < s.length; i++) {
            const ch = s[i];
            if (ch === '{') depth++;
            else if (ch === '}') depth = Math.max(0, depth - 1);
        }
        return depth > 0;
    }

    // Parse multi-line pasted input into individual commands,
    // grouping lines that belong to the same brace-delimited block
    parseMultiLineInput(content) {
        // No newlines → return as single command (preserves empty string for "press enter")
        if (!content.includes('\n')) {
            return [content];
        }

        const lines = content.split('\n');
        const commands = [];
        let buffer = '';
        let braceDepth = 0;

        for (const line of lines) {
            // Count braces in this line (outside of string literals would be ideal,
            // but TinTin++ syntax uses braces as delimiters, not strings)
            for (const ch of line) {
                if (ch === '{') braceDepth++;
                else if (ch === '}') braceDepth = Math.max(0, braceDepth - 1);
            }

            if (buffer) {
                buffer += '\n' + line;
            } else {
                buffer = line;
            }

            // Emit command when braces are balanced
            if (braceDepth === 0) {
                commands.push(buffer);
                buffer = '';
            }
        }

        // Flush any remaining buffer (unbalanced braces)
        if (buffer) {
            commands.push(buffer);
        }

        return commands;
    }

    handleActiveLoginConflict() {
        this.loginBlocked = true;
        this.passwordSent = true;       // don't auto-send the password into the conflict
        this.pendingReconnect = false;  // don't re-send the character name
        // Stop the auto-reconnect loop: mudLinkDead gates connection auto-reconnect,
        // and a user-initiated Reconnect clears it (see connection.reconnect()).
        if (this.connection) this.connection.mudLinkDead = true;
        this.appendOutput(
            'Your character is already connected and active elsewhere — auto-login ' +
            'stopped to avoid logging in twice. When that session ends or goes ' +
            'linkdead, click Reconnect to take over.',
            'system');
        this.updateConnectionStatus('mud_disconnected');
    }

    reconnect() {
        this.appendOutput('Reconnecting...', 'system');
        // Reset flags so credentials will be sent again
        this.loginBlocked = false;  // user explicitly wants back in — clear the conflict block
        this.passwordSent = false;
        this.mipStarted = false;
        this.mipEnabled = false;
        this.mipReady = false;
        this.pendingReconnect = true;  // Flag to trigger credential send on reconnect

        // Always do a full teardown and fresh connection
        // Don't try to reuse the WebSocket - it may be a zombie connection
        this.connection.reconnect();
    }

    disconnect() {
        this.appendOutput('Disconnecting from MUD...', 'system');
        this.connection.disconnect(true);  // user tapped Disconnect → real close
        this.mipEnabled = false;
        this.mipStarted = false;
        this.updateMipBarVisibility();
    }

    // #end {message} - Disconnect from MUD and close the client
    // TinTin++ behavior: closes all sessions (TCP shutdown, no "quit" sent to MUD).
    // Character goes linkdead. Optional message displayed before closing.
    cmdEnd(args) {
        const message = args.length > 0 ? args.join(' ') : null;

        // Display message if provided (unless silent marker \\)
        if (message && message !== '\\') {
            this.appendOutput(message, 'system');
        }

        if (message !== '\\') {
            this.appendOutput('Goodbye from WMT Client.', 'system');
        }

        // Disconnect from MUD (goes linkdead - no "quit" sent, matching TinTin++)
        this.connection.disconnect(true);  // #end → real close
        this.mipEnabled = false;
        this.mipStarted = false;
        this.updateMipBarVisibility();
    }

    // #zap {message} - Kill the current MUD connection (go linkdead)
    // TinTin++ behavior: closes one session but stays in the client.
    // Character goes linkdead. Can reconnect with the connect button.
    cmdZap(args) {
        const message = args.length > 0 ? args.join(' ') : null;

        if (message) {
            this.appendOutput(message, 'system');
        }

        this.appendOutput('Connection zapped.', 'system');

        // Disconnect from MUD (goes linkdead)
        this.connection.disconnect(true);  // #zap → real close
        this.mipEnabled = false;
        this.mipStarted = false;
        this.updateMipBarVisibility();
    }

    // ─── Guild-file editor (Portal-style wizard file editing over MIP) ───────
    // #editfile <name> fetches the file (the server assembles CDF/CCF/CEF into a
    // `mud_file` message); you edit it in-browser with point-and-click @color@
    // tooling; Save streams it back RAW via `mud_send_file` (3ksendfile…EOF).
    // See memory reference_mip_file_transfer.md. Wizard-gated.
    cmdEditfile(args) {
        if (!(window.WMT_CONFIG && window.WMT_CONFIG.isWizard)) {
            this.appendOutput('#editfile is available to wizards only.', 'error');
            return;
        }
        const name = (args[0] || '').trim();
        if (!name) { this.appendOutput('Usage: #editfile {name}   e.g.  #editfile defense', 'error'); return; }
        if (!this.connection || !this.connection.connected) { this.appendOutput('#editfile: not connected to the MUD.', 'error'); return; }
        // Mark that the NEXT file download is a user-requested open (so incidental
        // downloads — e.g. insthelp echoing the installed file — don't pop the editor).
        this._editfileExpectOpen = name;
        this._editfileVerify = null;
        this.appendOutput(`Fetching guild file "${name}"…`, 'system');
        this.connection.sendCommand(`info -c -r ${name}`);
    }

    _onMudFile(data) {
        const content = typeof data.content === 'string' ? data.content : '';
        // Verifying a just-saved file: compare, never reopen.
        if (this._editfileVerify) {
            const expect = this._editfileVerify; this._editfileVerify = null;
            const got = content;
            if (got === expect.content) {
                this.appendOutput(`✓ "${data.filename}" verified — saved copy matches exactly.`, 'system');
            } else {
                // The MUD trims trailing whitespace / trailing blank lines on store,
                // so an exact byte-compare can flag a benign trim. Re-compare with that
                // normalized away; only warn if the meaningful content actually differs.
                const norm = (s) => s.split('\n').map(l => l.replace(/\s+$/, '')).join('\n').replace(/\n+$/, '');
                if (norm(got) === norm(expect.content)) {
                    this.appendOutput(`✓ "${data.filename}" installed — content matches (the MUD trimmed some trailing spaces).`, 'system');
                } else {
                    const a = expect.content.split('\n'), b = got.split('\n');
                    let i = 0; while (i < Math.min(a.length, b.length) && a[i] === b[i]) i++;
                    this.appendOutput(`⚠ "${data.filename}" saved but the reloaded copy DIFFERS at line ${i + 1}:`, 'error');
                    this.appendOutput(`   sent: ${JSON.stringify((a[i] ?? '(missing)').slice(0, 90))}`, 'error');
                    this.appendOutput(`   got:  ${JSON.stringify((b[i] ?? '(missing)').slice(0, 90))}`, 'error');
                }
            }
            return;
        }
        // Open the editor ONLY for a user-requested #editfile. Any other file
        // download (e.g. insthelp echoing the installed file back) is ignored, so
        // it can't spuriously re-open the editor. (Bug 2026-06-10.)
        if (this._editfileExpectOpen) {
            this._editfileExpectOpen = null;
            this.openFileEditor(data.filename || 'file.txt', content);
        }
    }

    _onFileUploaded(filename) {
        const shortName = String(filename).replace(/\.txt$/i, '');
        this.appendOutput(`Saved "${filename}". Verifying + installing (insthelp ${shortName})…`, 'system');
        // IMPORTANT: wait before `info`/`insthelp`. The mud_file_uploaded ack fires
        // when WE finish streaming (after EOF), but the MUD needs a beat to actually
        // commit the received file. Running insthelp too soon installs the OLD copy —
        // observed 2026-06-10: `insthelp` ran 11ms BEFORE the MUD's "File received",
        // so the edit silently didn't take. Verify FIRST (re-download → compared in
        // _onMudFile against the committed file), THEN install; insthelp's echoed
        // download is ignored (no reopen).
        setTimeout(() => {
            if (!this.connection || !this.connection.connected) return;
            this.connection.sendCommand(`info -c -r ${shortName}`);
            this.connection.sendCommand(`insthelp ${shortName}`);
        }, 1500);
    }

    // 3K @color:text@ markup → CSS color (close enough for an editing preview;
    // adjust hexes if a color reads wrong in-game).
    // 3K's actual @color@ palette (from the MUD's `colours` table). Hexes mirror
    // the client's own ANSI rendering so the preview matches in-game.
    //   foreground (@name:text@), background (@bk*:text@), and style names.
    // NOTE: `yellow` is BRIGHT ([33;1m); `brown` is the dim one ([33m). `white` is
    // BRIGHT ([37;1m); `grey` is the dim one ([37m).
    _fileColors() {
        return {
            fg: {
                black: '#555555', red: '#cc4444', green: '#44cc44', brown: '#cccc44',
                blue: '#4466dd', magenta: '#cc44cc', cyan: '#44cccc', grey: '#cccccc',
                hiblack: '#888888', hired: '#ff5555', higreen: '#55ff55', yellow: '#ffff55',
                hiblue: '#5577ff', himagenta: '#ff55ff', hicyan: '#55ffff', white: '#ffffff'
            },
            bg: {
                bkblack: '#000000', bkred: '#cc4444', bkgreen: '#44cc44', bkbrown: '#cccc44',
                bkblue: '#4466dd', bkmagenta: '#cc44cc', bkcyan: '#44cccc', bkgrey: '#cccccc'
            },
            style: {
                hilite: 'font-weight:bold', italics: 'font-style:italic',
                underline: 'text-decoration:underline', flash: 'animation:blink 1s step-end infinite',
                inverse: 'filter:invert(1)', reset: ''
            }
        };
    }

    _renderColorMarkup(text) {
        const cm = this._fileColors();
        const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        return esc(text).replace(/@(\w+):([^@]*)@/g, (m, name, body) => {
            const n = name.toLowerCase();
            if (cm.fg[n]) return `<span style="color:${cm.fg[n]}">${body}</span>`;
            if (cm.bg[n]) return `<span style="background-color:${cm.bg[n]}">${body}</span>`;
            if (n in cm.style) return `<span style="${cm.style[n]}">${body}</span>`;
            return `<span style="color:#ff4444;text-decoration:underline" title="unknown color: ${name}">@${name}:${body}@</span>`;
        });
    }

    _validateFileMarkup(text) {
        const stray = (text.replace(/@(\w+):([^@]*)@/g, '').match(/@/g) || []).length;
        return stray ? `${stray} stray '@' — check your @color:…@ tags` : null;
    }

    openFileEditor(filename, content) {
        this._ensureFileEditor();
        this._editfileState = { filename, original: content };
        this._efTitle.textContent = `Edit guild file: ${filename}`;
        if (this._efInstallHint) this._efInstallHint.textContent = `Save uploads + installs:  insthelp ${String(filename).replace(/\.txt$/i, '')}`;
        this._efTextarea.value = content;
        this._efRefresh();
        document.getElementById('editfile-modal').classList.add('open');
        this._efTextarea.focus();
    }

    _closeFileEditor() {
        const m = document.getElementById('editfile-modal');
        if (m) m.classList.remove('open');
    }

    _efRefresh() {
        if (this._efPreview) this._efPreview.innerHTML = this._renderColorMarkup(this._efTextarea.value);
        const err = this._validateFileMarkup(this._efTextarea.value);
        if (this._efStatus) {
            this._efStatus.textContent = err ? '⚠ ' + err : '✓ markup OK';
            this._efStatus.style.color = err ? '#ffaa00' : '#44cc44';
        }
    }

    _efWrapColor(name) {
        const ta = this._efTextarea;
        const s = ta.selectionStart, e = ta.selectionEnd, sel = ta.value.slice(s, e);
        const ins = `@${name}:${sel}@`;
        ta.value = ta.value.slice(0, s) + ins + ta.value.slice(e);
        const caret = sel ? s + ins.length : s + name.length + 2; // inside if no selection
        ta.focus(); ta.setSelectionRange(caret, caret);
        this._efRefresh();
    }

    _efStripColor() {
        const ta = this._efTextarea;
        let s = ta.selectionStart, e = ta.selectionEnd;
        if (s === e) { s = 0; e = ta.value.length; } // whole doc if nothing selected
        const seg = ta.value.slice(s, e).replace(/@(\w+):([^@]*)@/g, '$2');
        ta.value = ta.value.slice(0, s) + seg + ta.value.slice(e);
        ta.focus(); this._efRefresh();
    }

    _efSave() {
        const st = this._editfileState; if (!st) return;
        const content = this._efTextarea.value;   // exact bytes — never trimmed
        const err = this._validateFileMarkup(content);
        if (err && !window.confirm(`Markup warning: ${err}\n\nSave anyway?`)) return;
        const before = st.original.split('\n'), after = content.split('\n');
        let changed = Math.abs(before.length - after.length);
        for (let i = 0; i < Math.min(before.length, after.length); i++) if (before[i] !== after[i]) changed++;
        this._editfileVerify = { filename: st.filename, content };
        this.connection.send('mud_send_file', { filename: st.filename, content });
        this.appendOutput(`Uploading "${st.filename}" (${changed} line${changed === 1 ? '' : 's'} changed)…`, 'system');
        this._closeFileEditor();
    }

    _ensureFileEditor() {
        if (document.getElementById('editfile-modal')) return;
        const style = document.createElement('style');
        style.textContent = `
        .editfile-modal .modal { max-width: 940px; width: 94vw; }
        .ef-tip { font-size:.76em; color:var(--text-muted); display:block; margin-bottom:5px; }
        /* Labeled colour grid: 8 paired columns, top row normal / bottom row bright. */
        .ef-colors { display:grid; grid-template-columns: repeat(8, minmax(0,1fr)); gap:4px; margin-bottom:8px; }
        .ef-chip { display:flex; align-items:center; gap:5px; min-width:0; padding:3px 6px; background:var(--bg-darker); color:var(--text-color); border:1px solid var(--border-color); border-radius:4px; font-size:.72em; cursor:pointer; }
        .ef-chip:hover { border-color:var(--primary-color); }
        .ef-chip i { width:12px; height:12px; border-radius:2px; flex:0 0 auto; }
        .ef-chip span { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
        .ef-tools { display:flex; flex-wrap:wrap; align-items:center; gap:6px; margin-bottom:10px; }
        .ef-btn { background:var(--bg-darker); color:var(--text-color); border:1px solid var(--border-color); border-radius:4px; padding:4px 8px; cursor:pointer; font-size:.85em; }
        .ef-btn:hover { border-color:var(--primary-color); }
        .ef-status { margin-left:auto; font-size:.85em; }
        .ef-grid { display:grid; grid-template-columns:1fr 1fr; gap:10px; height:56vh; }
        .ef-textarea, .ef-preview { height:100%; box-sizing:border-box; font-family:var(--font-mono); font-size:13px; line-height:1.35; background:#0b0b14; color:var(--text-color); border:1px solid var(--border-color); border-radius:6px; padding:8px; white-space:pre; overflow:auto; tab-size:4; }
        .ef-textarea { resize:none; }
        .ef-preview { margin:0; }
        @media (max-width:760px) {
          .editfile-modal .modal { width:98vw; max-height:94vh; }
          .ef-colors { grid-template-columns: repeat(4, minmax(0,1fr)); }
          .ef-grid { grid-template-columns:1fr; height:auto; }
          .ef-textarea, .ef-preview { height:36vh; }
          .ef-status { margin-left:0; }
        }`;
        document.head.appendChild(style);

        const cm = this._fileColors();
        // Paired layout: each base colour over its bright (hi) partner.
        //   row 1 (normal): black red green brown blue magenta cyan grey
        //   row 2 (bright): hiblack hired higreen yellow hiblue himagenta hicyan white
        const order = ['black', 'red', 'green', 'brown', 'blue', 'magenta', 'cyan', 'grey',
            'hiblack', 'hired', 'higreen', 'yellow', 'hiblue', 'himagenta', 'hicyan', 'white'];
        const chips = order.map(n => `<button class="ef-chip" data-color="${n}" title="@${n}:…@"><i style="background:${cm.fg[n]}"></i><span>${n}</span></button>`).join('');
        const styleBtns = ['hilite', 'italics', 'underline'].map(n => `<button class="ef-btn" data-color="${n}" title="@${n}:…@">${n}</button>`).join('');

        const overlay = document.createElement('div');
        overlay.id = 'editfile-modal';
        overlay.className = 'modal-overlay editfile-modal';
        overlay.innerHTML = `
          <div class="modal">
            <div class="modal-header">
              <h3 id="ef-title">Edit guild file</h3>
              <button class="panel-close" id="ef-close">&times;</button>
            </div>
            <div class="modal-body">
              <span class="ef-tip">Select text, then click a colour — top row normal, bottom row bright (hi):</span>
              <div class="ef-colors">${chips}</div>
              <div class="ef-tools">
                ${styleBtns}
                <button class="ef-btn" id="ef-strip">Strip colour</button>
                <span class="ef-status" id="ef-status">✓ markup OK</span>
              </div>
              <div class="ef-grid">
                <textarea class="ef-textarea" id="ef-textarea" spellcheck="false" wrap="off"></textarea>
                <pre class="ef-preview" id="ef-preview"></pre>
              </div>
            </div>
            <div class="modal-footer">
              <span class="ef-hint" id="ef-install-hint" style="margin-right:auto;font-size:.78em;color:var(--text-muted)"></span>
              <button class="btn" id="ef-cancel">Cancel</button>
              <button class="btn btn-primary" id="ef-save">Save &amp; install</button>
            </div>
          </div>`;
        document.body.appendChild(overlay);

        this._efTitle = overlay.querySelector('#ef-title');
        this._efTextarea = overlay.querySelector('#ef-textarea');
        this._efPreview = overlay.querySelector('#ef-preview');
        this._efStatus = overlay.querySelector('#ef-status');
        this._efInstallHint = overlay.querySelector('#ef-install-hint');

        this._efTextarea.addEventListener('input', () => this._efRefresh());
        this._efTextarea.addEventListener('scroll', () => { this._efPreview.scrollTop = this._efTextarea.scrollTop; this._efPreview.scrollLeft = this._efTextarea.scrollLeft; });
        overlay.querySelectorAll('[data-color]').forEach(b => b.addEventListener('click', () => this._efWrapColor(b.dataset.color)));
        overlay.querySelector('#ef-strip').addEventListener('click', () => this._efStripColor());
        overlay.querySelector('#ef-close').addEventListener('click', () => this._closeFileEditor());
        overlay.querySelector('#ef-cancel').addEventListener('click', () => this._closeFileEditor());
        overlay.querySelector('#ef-save').addEventListener('click', () => this._efSave());
    }

    // ═══ Wizard FTP file editor (project_ftp_wizard_editor; trial: mimic only) ═══
    // Server-side proxy does the FTP (basic-ftp → 3k.org:3001). This is the UI:
    // account form → file pane (lazy ftp_list) → line-numbered editor (find/replace)
    // → Save (ftp_put). Password is session-only (never stored); username is opt-in
    // "Remember name" in localStorage. Gated to wizards.
    cmdFtpEdit() {
        const cfg = window.WMT_CONFIG || {};
        if (!cfg.isWizard) {
            this.appendOutput('#ftpedit is available to wizards only.', 'error');
            return;
        }
        if (!this.connection || !this.connection.connected) {
            this.appendOutput('#ftpedit: not connected to the server.', 'error');
            return;
        }
        this._ensureFtpModal();
        // Already connected this browser session? Go straight back to the files.
        if (this._ftp && this._ftp.connected) { this._ftpShowWorkspace(); this._ftpRefresh(); }   // re-list on reopen → surfaces a dropped connection (and reconnects on demand if creds still held)
        else this._ftpShowAccount();
        document.getElementById('ftp-modal').classList.add('open');
        // Restore docked mode (desktop) if the wizard previously docked the editor.
        if (this._ftp && this._ftp.connected && window.matchMedia('(min-width:761px)').matches
            && localStorage.getItem('wmt_ftp_dock') === 'docked-right') {
            this._ftpSetDock('docked-right');
        }
    }

    _ftpJoin(base, name) { return (base === '.' || base === '') ? name : base.replace(/\/+$/, '') + '/' + name; }

    // File size for the quiet right-hand column. Always KB, rounded; anything
    // under 1 KB just shows "1 KB" (mimic's preference — uniform, easy to scan).
    _ftpFmtSize(n) {
        return Math.max(1, Math.round((Number(n) || 0) / 1024)) + ' KB';
    }

    // FTP last-modified (ISO from the server, in UTC) → compact local "YYYY-MM-DD HH:MM".
    _ftpFmtDate(iso) {
        if (!iso) return '';
        const d = new Date(iso);
        if (isNaN(d.getTime())) return '';
        const p = (n) => String(n).padStart(2, '0');
        return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
    }

    _ftpShowAccount() {
        document.getElementById('ftp-modal').classList.remove('ftp-wide');
        const m = document.querySelector('#ftp-modal .modal'); if (m) { m.style.left = m.style.top = m.style.width = m.style.height = ''; }   // drop floating geometry for the centered login form
        document.getElementById('ftp-account').style.display = '';
        document.getElementById('ftp-workspace').style.display = 'none';
        document.getElementById('ftp-save').style.display = 'none';
        const dc = document.getElementById('ftp-disconnect'); if (dc) dc.style.display = 'none';
        const et = document.getElementById('ftp-edit-tools'); if (et) et.style.display = 'none';   // editor tools are workspace-only
        const remembered = localStorage.getItem('wmt_ftp_user') || '';
        document.getElementById('ftp-user').value = remembered;
        document.getElementById('ftp-remember').checked = !!remembered;
        document.getElementById('ftp-pass').value = '';
        document.getElementById('ftp-acct-status').textContent = '';
        setTimeout(() => { const el = remembered ? document.getElementById('ftp-pass') : document.getElementById('ftp-user'); if (el) el.focus(); }, 50);
    }

    _ftpShowWorkspace() {
        document.getElementById('ftp-modal').classList.add('ftp-wide');
        document.getElementById('ftp-account').style.display = 'none';
        document.getElementById('ftp-workspace').style.display = '';
        document.getElementById('ftp-save').style.display = '';
        const dc = document.getElementById('ftp-disconnect'); if (dc) dc.style.display = '';
        const et = document.getElementById('ftp-edit-tools'); if (et) et.style.display = '';
        if (document.getElementById('ftp-modal').classList.contains('ftp-floating')) this._ftpApplyGeom();   // position the floating window now that it's wide
        // Init/refresh CodeMirror now that the editor pane is laid out (CM needs a visible host).
        if (this._ftpCMReady) this._ftpCMReady.then(() => { this._ftpInitCM(); if (this._ftpCM) this._ftpCM.refresh(); });
    }

    _ftpDoConnect() {
        const user = document.getElementById('ftp-user').value.trim();
        const pass = document.getElementById('ftp-pass').value;
        const remember = document.getElementById('ftp-remember').checked;
        if (!user || !pass) { document.getElementById('ftp-acct-status').textContent = 'Username and password required.'; return; }
        if (remember) localStorage.setItem('wmt_ftp_user', user); else localStorage.removeItem('wmt_ftp_user');
        document.getElementById('ftp-acct-status').textContent = 'Connecting…';
        // RE-connect (idle drop → Reconnect) keeps the browsing/editing context — cwd,
        // open file, dirty flag — so Save still knows its target after re-login. Only a
        // fresh connect (no prior state, e.g. after explicit Disconnect) starts clean.
        if (this._ftp) this._ftp.connected = false;
        else this._ftp = { connected: false, cwd: '.', curFile: null, dirty: false };
        this.connection.send('ftp_connect', { user, pass });   // password used once; never stored
    }

    _onFtpConnected(data) {
        if (!this._ftp) this._ftp = { cwd: '.', curFile: null, dirty: false };
        this._ftp.connected = true;
        const dc = document.getElementById('ftp-disconnect'); if (dc) { dc.classList.remove('ftp-reconnect'); dc.textContent = 'Disconnect'; }
        const foot = document.getElementById('ftp-foot'); if (foot) { foot.textContent = ''; foot.style.color = ''; }   // clear any "connection lost" banner
        this._ftpShowWorkspace();
        this.appendOutput(`FTP connected as ${data.user}.`, 'system');
        this.connection.send('ftp_list', { path: this._ftp.cwd || '.' });   // return to where the wizard was (preserved across a reconnect)
    }

    _onFtpError(data) {
        if (this._ftpUlQueue || this._ftpDelQueue || this._ftpDlQueue) {   // a failed op closes the FTP connection server-side — stop the batch
            this._ftpUlQueue = null; this._ftpDelQueue = null; this._ftpDlQueue = null;
        }
        this._ftpXfer = null;   // disarm any pending to-local intercept — a stale one would misroute the next open of that file into a silent disk write
        const raw = String(data.message || 'unknown');
        // Humanize the worst raw library messages; the rest pass through as-is.
        const human = /launched a task|client is closed/i.test(raw) ? 'FTP was busy — please try again'
            : /not connected/i.test(raw) ? 'FTP connection lost'
            : raw.replace(/^5\d\d\s+/, '');   // drop the bare numeric FTP code prefix (e.g. "550 ")
        const msg = `FTP ${data.op || ''} error: ${human}`;
        if (data.op === 'connect') { const s = document.getElementById('ftp-acct-status'); if (s) s.textContent = msg; }
        this._ftpFootError(msg);   // transient: clears on next successful op or 15s
        if (data.op === 'put') this._ftpUpdateSaveBtn(this._ftp && this._ftp.dirty ? 'dirty' : 'clean');  // un-stick the button on a failed save
        this.appendOutput(msg, 'error');
        // Connection genuinely gone (idle drop / closed) — surface state + offer reconnect.
        // Operational errors (550 not found, permission, dir exists) do NOT match.
        if (data.op !== 'connect' && /not connected|client is closed|closed because|econnreset|epipe|timed out|timeout|socket hang|not logged in/i.test(String(data.message || ''))) {
            this._ftpMarkDisconnected();
        }
    }

    _onFtpList(data) {
        if (!this._ftp) return;
        this._ftp.cwd = data.path;
        if (!this._ftp.mtimes) this._ftp.mtimes = {};
        this._ftpRenderBreadcrumb();
        const ul = document.getElementById('ftp-filelist'); ul.innerHTML = ''; this._ftpRows = [];
        const parent = this._ftpParentPath(data.path);
        if (parent !== null) {   // up-row, parity with the local pane
            const up = document.createElement('li'); up.className = 'ftp-item ftp-dir';
            up.appendChild(this._paneSpacer());
            const n = document.createElement('span'); n.className = 'ftp-name'; n.textContent = '📁 ..'; up.appendChild(n);
            up.addEventListener('click', () => this._ftpOpenDir(parent));
            ul.appendChild(up);
        }
        const entries = (data.entries || []).slice().sort((a, b) => {
            if ((a.type === 'dir') !== (b.type === 'dir')) return a.type === 'dir' ? -1 : 1;
            return a.name.localeCompare(b.name);
        });
        for (const e of entries) {
            const li = document.createElement('li');
            li.className = 'ftp-item ' + (e.type === 'dir' ? 'ftp-dir' : 'ftp-file');
            const full = this._ftpJoin(data.path, e.name);
            if (e.type === 'file' || e.type === 'dir') {   // dirs are checkable too — for rename + empty-folder delete (transfers stay files-only)
                const cb = document.createElement('input'); cb.type = 'checkbox'; cb.className = 'ftp-check';
                cb.addEventListener('click', (ev) => ev.stopPropagation());
                cb.addEventListener('change', () => this._ftpUpdateXfer());
                li.appendChild(cb);
                this._ftpRows.push({ name: e.name, path: full, cb, type: e.type });
            } else { li.appendChild(this._paneSpacer()); }
            const nm = document.createElement('span'); nm.className = 'ftp-name';
            nm.textContent = (e.type === 'dir' ? '📁 ' : '📄 ') + e.name;
            li.appendChild(nm);
            if (e.type === 'file') {
                const ds = this._ftpFmtDate(e.modifiedAt);
                if (ds) { const dt = document.createElement('span'); dt.className = 'ftp-date'; dt.textContent = ds; dt.title = ds; li.appendChild(dt); }
                const sz = document.createElement('span'); sz.className = 'ftp-size'; sz.textContent = this._ftpFmtSize(e.size); li.appendChild(sz);
                this._ftp.mtimes[full] = e.modifiedAt || null;   // remember the FTP last-modified for the editor header
            }
            li.addEventListener('click', () => { e.type === 'dir' ? this._ftpOpenDir(full) : this._ftpOpenFile(full); });
            ul.appendChild(li);
        }
        this._ftpUpdateXfer();
    }

    _ftpRenderBreadcrumb() {
        const bc = document.getElementById('ftp-breadcrumb'); bc.innerHTML = '';
        const cwd = this._ftp.cwd || '.';
        if (cwd.charAt(0) === '/') {
            // Absolute path (navigated from Root): crumbs anchored at /.
            const root = document.createElement('span'); root.className = 'ftp-crumb'; root.textContent = '/';
            root.addEventListener('click', () => this._ftpOpenDir('/')); bc.appendChild(root);
            let acc = '';
            cwd.split('/').filter(Boolean).forEach((p, i) => {
                if (i > 0) bc.appendChild(document.createTextNode(' / '));
                acc += '/' + p; const path = acc;
                const s = document.createElement('span'); s.className = 'ftp-crumb'; s.textContent = p;
                s.addEventListener('click', () => this._ftpOpenDir(path)); bc.appendChild(s);
            });
            return;
        }
        // Home-relative path (default).
        const home = document.createElement('span'); home.className = 'ftp-crumb'; home.textContent = '~';
        home.addEventListener('click', () => this._ftpOpenDir('.')); bc.appendChild(home);
        const parts = (cwd === '.' || !cwd) ? [] : cwd.split('/');
        let acc = '';
        parts.forEach((p) => {
            bc.appendChild(document.createTextNode(' / '));
            acc = acc ? acc + '/' + p : p; const path = acc;
            const s = document.createElement('span'); s.className = 'ftp-crumb'; s.textContent = p;
            s.addEventListener('click', () => this._ftpOpenDir(path)); bc.appendChild(s);
        });
    }

    _ftpParentPath(cwd) {
        if (!cwd || cwd === '.' || cwd === '/') return null;            // already at the top
        if (cwd.charAt(0) === '/') { const p = cwd.replace(/\/[^/]+$/, ''); return p || '/'; }
        return cwd.includes('/') ? cwd.replace(/\/[^/]+$/, '') : '.';   // home-relative → '.' is home
    }

    // Re-list the current directory (FTP views can go stale — explicit refresh matters).
    _ftpRefresh() {
        if (this._ftp && this.connection && this.connection.connected) this.connection.send('ftp_list', { path: this._ftp.cwd || '.' });
    }

    // ── Go to a path (for dirs you can reach but can't drill to from a higher folder).
    // Keeps a recent-paths list (localStorage) shown as a dropdown via <datalist>. ──
    _ftpLoadRecent() { try { const a = JSON.parse(localStorage.getItem('wmt_ftp_recent') || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
    _ftpPopulateRecent() {
        const dl = document.getElementById('ftp-goto-recent'); if (!dl) return;
        dl.innerHTML = '';
        for (const p of this._ftpLoadRecent()) { const o = document.createElement('option'); o.value = p; dl.appendChild(o); }
    }
    _ftpAddRecent(path) {
        let a = this._ftpLoadRecent().filter(p => p !== path); a.unshift(path); a = a.slice(0, 10);
        try { localStorage.setItem('wmt_ftp_recent', JSON.stringify(a)); } catch (e) {}
        this._ftpPopulateRecent();
    }
    _ftpShowGoto() {
        const pop = document.getElementById('ftp-goto-pop'); if (!pop) return;
        this._ftpPopulateRecent();
        this._ftpRenderFavorites();
        pop.style.display = '';
        const inp = document.getElementById('ftp-goto-input'); if (inp) { inp.value = ''; setTimeout(() => inp.focus(), 30); }
    }

    // Favorite folders — one-click bookmarks in the Go-to popover, per browser.
    _ftpLoadFavorites() { try { const a = JSON.parse(localStorage.getItem('wmt_ftp_favorites') || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
    _ftpSaveFavorites(a) { try { localStorage.setItem('wmt_ftp_favorites', JSON.stringify(a)); } catch (e) {} }
    _ftpAddFavorite() {
        // Favorite the path typed in the box if there is one (what the user is looking
        // at), else fall back to the folder they're currently in.
        const inp = document.getElementById('ftp-goto-input');
        const typed = inp ? inp.value.trim() : '';
        const p = typed || ((this._ftp && this._ftp.cwd) || '.');
        const favs = this._ftpLoadFavorites();
        if (!favs.includes(p)) { favs.unshift(p); this._ftpSaveFavorites(favs.slice(0, 20)); }
        this._ftpRenderFavorites();
    }
    _ftpRenderFavorites() {
        const ul = document.getElementById('ftp-fav-list'); if (!ul) return;
        ul.innerHTML = '';
        const favs = this._ftpLoadFavorites();
        if (!favs.length) {
            const li = document.createElement('li'); li.className = 'ftp-fav-empty';
            li.textContent = 'No favorites yet — open a folder and click ☆ Add current.';
            ul.appendChild(li); return;
        }
        favs.forEach((p, idx) => {
            const li = document.createElement('li'); li.className = 'ftp-fav-item';
            li.draggable = true; li.style.cursor = 'grab'; li.title = 'Drag to reorder';
            const name = document.createElement('span'); name.className = 'ftp-fav-path';
            name.textContent = (p === '.' || p === '') ? '~ (home)' : p; name.title = 'Go to ' + name.textContent;
            name.addEventListener('click', () => { document.getElementById('ftp-goto-pop').style.display = 'none'; this._ftpAddRecent(p); this._ftpOpenDir(p); });
            const rm = document.createElement('button'); rm.className = 'ftp-fav-rm'; rm.textContent = '×'; rm.title = 'Remove favorite';
            rm.addEventListener('click', (e) => { e.stopPropagation(); this._ftpSaveFavorites(this._ftpLoadFavorites().filter(x => x !== p)); this._ftpRenderFavorites(); });
            // Drag to reorder — move the dragged item to the drop target's slot, persist the new order.
            li.addEventListener('dragstart', (e) => { this._ftpFavDrag = idx; li.style.opacity = '0.5'; if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move'; });
            li.addEventListener('dragend', () => { li.style.opacity = ''; });
            li.addEventListener('dragover', (e) => { e.preventDefault(); if (e.dataTransfer) e.dataTransfer.dropEffect = 'move'; li.style.borderTop = '2px solid var(--primary-color)'; });
            li.addEventListener('dragleave', () => { li.style.borderTop = ''; });
            li.addEventListener('drop', (e) => {
                e.preventDefault(); li.style.borderTop = '';
                const from = this._ftpFavDrag; this._ftpFavDrag = null;
                if (from == null || from === idx) return;
                const arr = this._ftpLoadFavorites();
                const [moved] = arr.splice(from, 1);
                arr.splice(idx, 0, moved);
                this._ftpSaveFavorites(arr);
                this._ftpRenderFavorites();
            });
            li.appendChild(name); li.appendChild(rm); ul.appendChild(li);
        });
    }
    _ftpGotoSubmit() {
        const pop = document.getElementById('ftp-goto-pop'); if (pop) pop.style.display = 'none';   // always close on Go
        const inp = document.getElementById('ftp-goto-input'); if (!inp) return;
        const path = inp.value.trim(); if (!path) return;   // nothing typed — just close, no-op
        this._ftpAddRecent(path);
        this._ftpOpenDir(path);   // navigates even if it's the same folder (harmless re-list)
    }

    _ftpNewFolder() {
        if (!this._ftp || !this._ftp.connected) return;
        const name = (window.prompt('New folder name:') || '').trim();
        if (!name) return;
        if (/[\/\\]/.test(name)) { this._ftpFootError('Folder name cannot contain slashes.'); return; }
        this.connection.send('ftp_mkdir', { path: this._ftpJoin(this._ftp.cwd || '.', name) });
    }

    _onFtpMkdirOk(data) {
        this.appendOutput(`FTP created folder ${data.path}.`, 'system');
        this._ftpRefresh();
    }

    // New file: open a blank buffer with the chosen name; the first Save (ftp_put) creates it.
    _ftpNewFile() {
        if (!this._ftp || !this._ftp.connected) return;
        if (!this._ftpConfirmDiscard()) return;
        const name = (window.prompt('New file name:') || '').trim();
        if (!name) return;
        if (/[\/\\]/.test(name)) { this._ftpFootError('File name cannot contain slashes.'); return; }
        const path = this._ftpJoin(this._ftp.cwd || '.', name);
        this._ftp.curFile = path;
        document.getElementById('ftp-filename').textContent = path;
        const meta = document.getElementById('ftp-filemeta'); if (meta) meta.textContent = '(new — Save to create)';
        if (this._ftpCM) { this._ftpCM.setValue(''); this._ftpCM.focus(); } else { const ta = document.getElementById('ftp-textarea'); if (ta) ta.value = ''; }
        this._ftpSetDirty(true);            // mark unsaved so Save is clearly the next step
        this._ftpMarkLongLines();
        document.getElementById('ftp-edit-status').textContent = '';
    }

    _ftpConfirmDiscard() { return !(this._ftp && this._ftp.dirty) || window.confirm('You have unsaved changes. Discard them?'); }
    _ftpOpenDir(path) { this.connection.send('ftp_list', { path }); }   // browsing a folder only re-lists the tree; it never touches the open editor → no discard prompt
    _ftpOpenFile(path) { if (!this._ftpConfirmDiscard()) return; document.getElementById('ftp-edit-status').textContent = 'Loading…'; this.connection.send('ftp_get', { path }); }

    _onFtpFile(data) {
        if (this._ftpXfer && this._ftpXfer.toLocal && (!this._ftpXfer.path || !data.path || data.path === this._ftpXfer.path)) {   // transfer-to-local AND the response matches the requested file (guard against a misrouted concurrent get)
            const x = this._ftpXfer; this._ftpXfer = null;
            this._localWriteFile(x.dir, x.name, typeof data.content === 'string' ? data.content : '')
                .then(() => { if (this._ftpDlQueue) { this._ftpDlQueue.shift(); this._ftpDlNext(); } });
            return;
        }
        if (!this._ftp) return;
        if (this._ftpCmp) {   // compare armed → render the diff instead of loading into the editor
            const c = typeof data.content === 'string' ? data.content : '';
            // NOTE: do NOT touch this._ftp.curFile here — the main editor still holds the
            // pre-compare file; keeping curFile in sync with it avoids a Save-to-wrong-path.
            this._ftpShowMerge({ label: this._ftpBaseName(data.path), text: c, src: 'ftp', path: data.path });
            document.getElementById('ftp-edit-status').textContent = '';
            return;
        }
        this._editSrc = 'ftp';   // the open file is now an FTP file (Save → ftp_put)
        this._ftp.curFile = data.path;
        document.getElementById('ftp-filename').textContent = data.path;
        const meta = document.getElementById('ftp-filemeta');
        if (meta) { const ts = this._ftpFmtDate((this._ftp.mtimes || {})[data.path]); meta.textContent = ts ? 'modified ' + ts : ''; }
        const content = typeof data.content === 'string' ? data.content : '';
        const ta = document.getElementById('ftp-textarea');
        if (this._ftpCM) {
            this._ftpCM.setValue(content);          // fires 'change' (sets dirty) — cleared below
            this._ftpCM.scrollTo(0, 0);
            this._ftpSetDirty(false);
            this._ftpMarkLongLines();
            this._ftpCM.refresh();
        } else {
            ta.value = content;
            this._ftpSetDirty(false);
            this._ftpUpdateGutter(); ta.scrollTop = 0;
        }
        if (this._ftpFindMarks) { this._ftpFindMarks.clear(); this._ftpFindMarks = null; }
        this._ftpBuildOutline();
        document.getElementById('ftp-edit-status').textContent = '';
    }

    // ── Local-folder pane (Chrome/Edge File System Access API). Slice 1: open a
    // folder, browse it, open a file into the shared editor, edit, save back to disk.
    // Additive — the only FTP-side hooks are _editSrc tagging + the _ftpSave route. ──
    async _ftpToggleLocalPane() {
        const pane = document.getElementById('ftp-local');
        const grid = document.querySelector('#ftp-win .ftp-grid');
        if (!pane || !grid) return;
        const ld = document.getElementById('ftp-local-divider');
        if (pane.style.display !== 'none') { pane.style.display = 'none'; if (ld) ld.style.display = 'none'; grid.classList.remove('local-on'); this._ftpSetActivePane('ftp'); document.querySelectorAll('#ftp-win .ftp-pane-foot').forEach(f => f.style.display = 'none'); }
        else {
            pane.style.display = ''; if (ld) ld.style.display = ''; grid.classList.add('local-on'); this._ftpSetActivePane('local');
            document.querySelectorAll('#ftp-win .ftp-pane-foot').forEach(f => f.style.display = 'flex');   // transfer bars need both panes
            if (!this._local || !this._local.dir) await this._localOpenLast();
            else this._localRender();
            this._ftpUpdateXfer();
        }
        if (this._ftpCM) this._ftpCM.refresh();
    }
    // The highlighted pane is what the shared toolbar (Home, Refresh, …) acts on.
    _ftpSetActivePane(which) {
        this._activePane = which;
        const tree = document.querySelector('#ftp-win .ftp-tree');
        const local = document.getElementById('ftp-local');
        if (tree) tree.classList.toggle('pane-active', which === 'ftp');
        if (local) local.classList.toggle('pane-active', which === 'local');
    }
    _localGoRoot() { if (this._local && this._local.root) { this._local.dir = this._local.root; this._local.stack = []; this._localRender(); } }
    async _localOpenFolder() {
        if (!('showDirectoryPicker' in window)) return;
        let dir; try { dir = await window.showDirectoryPicker({ mode: 'readwrite', startIn: 'documents' }); } catch (e) { return; }   // user cancelled the picker
        this._local = { root: dir, dir, stack: [], curHandle: null, curName: null };
        try { await this._localSaveHandle(dir); } catch (e) {}   // remember it for next time
        this._ftpSetActivePane('local');
        this._localRender();
    }
    // Reopen the last-used local folder across sessions; the handle lives in IndexedDB.
    async _localOpenLast() {
        let handle = null;
        try { handle = await this._localRestoreHandle(); } catch (e) {}
        if (handle) {
            try {
                if (await this._localVerifyPermission(handle)) {
                    this._local = { root: handle, dir: handle, stack: [], curHandle: null, curName: null };
                    this._ftpSetActivePane('local');
                    this._localRender();
                    return;
                }
            } catch (e) {}
        }
        await this._localOpenFolder();   // first time, or permission/folder gone → show the picker
    }
    async _localVerifyPermission(handle) {
        const opts = { mode: 'readwrite' };
        if ((await handle.queryPermission(opts)) === 'granted') return true;   // often silent in current Chrome
        return (await handle.requestPermission(opts)) === 'granted';            // else one "allow" click
    }
    _idbHandle(op, value) {
        return new Promise((resolve, reject) => {
            const req = indexedDB.open('wmt-ftp', 1);
            req.onupgradeneeded = () => req.result.createObjectStore('handles');
            req.onerror = () => reject(req.error);
            req.onsuccess = () => {
                const tx = req.result.transaction('handles', op === 'get' ? 'readonly' : 'readwrite');
                const store = tx.objectStore('handles');
                const r = op === 'get' ? store.get('localDir') : store.put(value, 'localDir');
                r.onsuccess = () => resolve(r.result);
                r.onerror = () => reject(r.error);
            };
        });
    }
    _localSaveHandle(handle) { return this._idbHandle('put', handle); }
    _localRestoreHandle() { return this._idbHandle('get'); }
    async _localRender() {
        const ul = document.getElementById('ftp-local-list');
        if (!ul || !this._local || !this._local.dir) return;
        const pathEl = document.getElementById('ftp-local-path');
        if (pathEl) { const p = [...this._local.stack, this._local.dir].filter(Boolean).map(d => d.name).join(' / '); pathEl.textContent = p; pathEl.title = p; }
        ul.innerHTML = '<li class="ftp-item"><span class="ftp-name">Reading…</span></li>';
        const dirs = [], files = [];
        try { for await (const [name, h] of this._local.dir.entries()) (h.kind === 'directory' ? dirs : files).push([name, h]); }
        catch (e) { ul.innerHTML = '<li class="ftp-item"><span class="ftp-name">Could not read folder.</span></li>'; return; }
        dirs.sort((a, b) => a[0].localeCompare(b[0])); files.sort((a, b) => a[0].localeCompare(b[0]));
        ul.innerHTML = ''; this._localRows = [];
        if (this._local.stack.length) {   // up-row, like a file manager — keeps the toolbar uncluttered
            const li = document.createElement('li'); li.className = 'ftp-item ftp-dir';
            li.appendChild(this._paneSpacer());
            const n = document.createElement('span'); n.className = 'ftp-name'; n.textContent = '📁 ..'; li.appendChild(n);
            li.addEventListener('click', () => { this._local.dir = this._local.stack.pop(); this._localRender(); });
            ul.appendChild(li);
        }
        for (const [name, h] of dirs) {
            const li = document.createElement('li'); li.className = 'ftp-item ftp-dir';
            li.appendChild(this._paneSpacer());
            const n = document.createElement('span'); n.className = 'ftp-name'; n.textContent = '📁 ' + name; li.appendChild(n);
            li.addEventListener('click', () => { this._local.stack.push(this._local.dir); this._local.dir = h; this._localRender(); });
            ul.appendChild(li);
        }
        // Stat all files at once — a serial await per file made big folders list slowly.
        const metas = await Promise.all(files.map(async ([, h]) => {
            try { const f = await h.getFile(); return { size: f.size, lastMod: f.lastModified }; } catch (e) { return { size: 0, lastMod: 0 }; }
        }));
        for (let fi = 0; fi < files.length; fi++) {
            const [name, h] = files[fi];
            const li = document.createElement('li'); li.className = 'ftp-item ftp-file';
            const cb = document.createElement('input'); cb.type = 'checkbox'; cb.className = 'ftp-check';
            cb.addEventListener('click', (e) => e.stopPropagation());
            cb.addEventListener('change', () => this._localUpdateXfer());
            li.appendChild(cb);
            const n = document.createElement('span'); n.className = 'ftp-name'; n.textContent = '📄 ' + name; li.appendChild(n);
            const { size, lastMod } = metas[fi];
            const ds = this._ftpFmtDate(lastMod);
            if (ds) { const dt = document.createElement('span'); dt.className = 'ftp-date'; dt.textContent = ds; dt.title = ds; li.appendChild(dt); }
            const sz = document.createElement('span'); sz.className = 'ftp-size'; sz.textContent = this._ftpFmtSize(size); li.appendChild(sz);
            li.addEventListener('click', () => this._localOpenFile(h));
            ul.appendChild(li);
            this._localRows.push({ name, handle: h, cb });
        }
        if (!dirs.length && !files.length) ul.innerHTML = '<li class="ftp-item"><span class="ftp-name" style="color:var(--text-muted)">(empty)</span></li>';
        this._localUpdateXfer();
    }
    async _localOpenFile(handle) {
        if (!this._ftpConfirmDiscard()) return;
        let text = '', lastMod = null;
        try { const f = await handle.getFile(); text = await f.text(); lastMod = f.lastModified; }
        catch (e) { document.getElementById('ftp-edit-status').textContent = 'open failed'; return; }
        if (this._ftpCmp) { this._ftpShowMerge({ label: '[local] ' + handle.name, text, src: 'local', handle }); return; }
        this._editSrc = 'local';
        this._ftpSetActivePane('local');
        if (!this._local) this._local = { stack: [] };
        this._local.curHandle = handle; this._local.curName = handle.name; this._local.curParent = this._local.dir;
        const folder = [...(this._local.stack || []), this._local.dir].filter(Boolean).map(d => d.name).join('/');
        document.getElementById('ftp-filename').textContent = '[local] ' + (folder ? folder + '/' : '') + handle.name;
        const meta = document.getElementById('ftp-filemeta'); if (meta) meta.textContent = lastMod ? 'modified ' + this._ftpFmtDate(lastMod) : '';
        if (this._ftpCM) { this._ftpCM.setValue(text); this._ftpCM.scrollTo(0, 0); this._ftpSetDirty(false); this._ftpMarkLongLines(); this._ftpCM.refresh(); }
        else { const ta = document.getElementById('ftp-textarea'); if (ta) { ta.value = text; this._ftpSetDirty(false); } }
        if (this._ftpFindMarks) { this._ftpFindMarks.clear(); this._ftpFindMarks = null; }
        this._ftpBuildOutline();
        document.getElementById('ftp-edit-status').textContent = '';
    }
    async _localSave() {
        if (!this._local || !this._local.curHandle) { document.getElementById('ftp-edit-status').textContent = 'no local file'; return; }
        const val = this._ftpEditorValue();
        if (!this._ftpGuardEmpty(val, this._local.curName)) return;
        try {
            const w = await this._local.curHandle.createWritable();
            await w.write(val); await w.close();
            this._ftpSetDirty(false);
            document.getElementById('ftp-edit-status').textContent = 'Saved (local)';
        } catch (e) { document.getElementById('ftp-edit-status').textContent = 'local save failed: ' + (e.message || e); }
    }
    _ftpFootMsg(msg, color) { const f = document.getElementById('ftp-foot'); if (f) { f.textContent = msg; f.style.color = color || ''; } }

    // Transient foot error: shown in red, cleared by the NEXT successful FTP
    // reply (dispatch hook) or after 15s — errors used to persist for the whole
    // connection. The "connection lost — Reconnect" banner is exempt: the clear
    // only wipes the foot while it still shows THIS message.
    _ftpFootError(msg) {
        this._ftpFootErrMsg = msg;
        this._ftpFootMsg(msg, '#ff6666');
        clearTimeout(this._ftpFootErrTimer);
        this._ftpFootErrTimer = setTimeout(() => this._ftpFootErrorClear(), 15000);
    }

    _ftpFootErrorClear() {
        clearTimeout(this._ftpFootErrTimer);
        const f = document.getElementById('ftp-foot');
        if (f && this._ftpFootErrMsg && f.textContent === this._ftpFootErrMsg) {
            f.textContent = ''; f.style.color = '';
        }
        this._ftpFootErrMsg = null;
    }
    async _localNewFolder() {
        if (!this._local || !this._local.dir) { this._ftpFootMsg('Open a local folder first.', '#caa300'); return; }
        const name = (window.prompt('New local folder name:') || '').trim();
        if (!name) return;
        if (/[\/\\]/.test(name)) { this._ftpFootMsg('Folder name cannot contain slashes.', '#ff6666'); return; }
        try { await this._local.dir.getDirectoryHandle(name, { create: true }); this._localRender(); this._ftpFootMsg('Created folder ' + name + '.'); }
        catch (e) { this._ftpFootMsg('Could not create folder: ' + (e.message || e), '#ff6666'); }
    }
    async _localNewFile() {
        if (!this._local || !this._local.dir) { this._ftpFootMsg('Open a local folder first.', '#caa300'); return; }
        if (!this._ftpConfirmDiscard()) return;
        const name = (window.prompt('New local file name:') || '').trim();
        if (!name) return;
        if (/[\/\\]/.test(name)) { this._ftpFootMsg('File name cannot contain slashes.', '#ff6666'); return; }
        let handle;
        try { handle = await this._local.dir.getFileHandle(name, { create: true }); }
        catch (e) { this._ftpFootMsg('Could not create file: ' + (e.message || e), '#ff6666'); return; }
        this._editSrc = 'local'; this._ftpSetActivePane('local');
        this._local.curHandle = handle; this._local.curName = name; this._local.curParent = this._local.dir;
        document.getElementById('ftp-filename').textContent = '[local] ' + name;
        const meta = document.getElementById('ftp-filemeta'); if (meta) meta.textContent = '(new)';
        if (this._ftpCM) { this._ftpCM.setValue(''); this._ftpCM.focus(); } else { const ta = document.getElementById('ftp-textarea'); if (ta) ta.value = ''; }
        this._ftpSetDirty(true); this._ftpMarkLongLines();
        this._localRender();
    }
    async _localDelete() {
        if (!this._local || !this._local.dir) { this._ftpFootMsg('Open a local folder first.', '#caa300'); return; }
        const checked = (this._localRows || []).filter(r => r.cb.checked);
        const names = checked.length ? checked.map(r => r.name) : (this._local.curName ? [this._local.curName] : []);
        if (!names.length) { this._ftpFootMsg('Check files, or open one, to delete.', '#caa300'); return; }
        const word = names.length > 1 ? names.length + ' local files' : 'local file ' + names[0];
        if (!window.confirm(`Delete ${word}?\n\nThis permanently removes ${names.length > 1 ? 'them' : 'it'} from your disk and cannot be undone.`)) return;
        // checked files live in the current dir; a lone open file may live in its own parent
        const dirFor = (nm) => (checked.length ? this._local.dir : (this._local.curParent || this._local.dir));
        let ok = 0;
        for (const nm of names) {
            try { await dirFor(nm).removeEntry(nm); ok++; }
            catch (e) { this._ftpFootMsg('Delete failed: ' + nm, '#ff6666'); }
        }
        if (this._local.curName && names.includes(this._local.curName)) {   // clear the editor if its file was deleted
            this._local.curHandle = null; this._local.curName = null;
            document.getElementById('ftp-filename').textContent = '(no file open)';
            const meta = document.getElementById('ftp-filemeta'); if (meta) meta.textContent = '';
            if (this._ftpCM) this._ftpCM.setValue(''); else { const ta = document.getElementById('ftp-textarea'); if (ta) ta.value = ''; }
            this._ftpSetDirty(false);
        }
        this._localRender();
        if (ok) this._ftpFootMsg('Deleted ' + ok + ' file(s).');
    }
    // Local go-to: walk down the handle tree relative to the opened root (no absolute paths — the browser can't).
    async _localGoto() {
        if (!this._local || !this._local.root) { this._localOpenFolder(); return; }
        const rel = (window.prompt('Go to a subfolder relative to "' + this._local.root.name + '" (e.g. workroom/obj):') || '').trim();
        if (!rel) return;
        let dir = this._local.root; const stack = [];
        for (const seg of rel.split('/').filter(Boolean)) {
            if (seg === '..') { if (stack.length) dir = stack.pop(); continue; }
            try { stack.push(dir); dir = await dir.getDirectoryHandle(seg); }
            catch (e) { this._ftpFootMsg('No such local folder: ' + rel, '#ff6666'); return; }
        }
        this._local.dir = dir; this._local.stack = stack;
        this._ftpSetActivePane('local'); this._localRender();
    }
    // ── Transfer: checked files cross to the other pane's current folder ──
    _paneSpacer() { const s = document.createElement('span'); s.className = 'ftp-check-spacer'; return s; }
    _localUpdateXfer() {
        const n = (this._localRows || []).filter(r => r.cb.checked).length;
        const lbl = document.getElementById('ftp-local-selcount'); if (lbl) lbl.textContent = n + ' selected';
        const btn = document.getElementById('ftp-local-xfer');
        if (btn) { btn.disabled = !n || !(this._ftp && this._ftp.connected); btn.textContent = n ? `Copy ${n} → FTP` : 'Check a box, then copy → FTP'; }
    }
    _ftpUpdateXfer() {
        const n = (this._ftpRows || []).filter(r => r.cb.checked && r.type !== 'dir').length;   // only FILES transfer; checked dirs are for rename/delete
        const lbl = document.getElementById('ftp-tree-selcount'); if (lbl) lbl.textContent = n + ' selected';
        const btn = document.getElementById('ftp-tree-xfer');
        if (btn) { btn.disabled = !n || !(this._local && this._local.dir); btn.textContent = n ? `Copy ${n} ← Local` : 'Check a box, then copy ← Local'; }   // FTP is on the right, Local on the left → arrow points left
    }
    // One confirm per transfer, and it NAMES any files that already exist on the other
    // side — a stale-version clobber is as destructive as the empty-write the guards
    // catch, just quieter (feedback_guard_destructive_file_writes).
    _xferConfirm(count, destDesc, clobber) {
        let msg = 'Copy ' + count + ' file(s) to ' + destDesc + '?';
        if (clobber.length) msg += '\n\n⚠ OVERWRITES ' + clobber.length + ' existing file(s): ' + clobber.join(', ');
        return window.confirm(msg);
    }
    async _xferLocalToFtp() {
        if (!this._ftp || !this._ftp.connected) { this._ftpFootMsg('Connect FTP first.', '#caa300'); return; }
        const sel = (this._localRows || []).filter(r => r.cb.checked);
        if (!sel.length) return;
        const ftpNames = new Set((this._ftpRows || []).filter(r => r.type !== 'dir').map(r => r.name));   // current FTP listing = what a copy would overwrite
        const clobber = sel.filter(r => ftpNames.has(r.name)).map(r => r.name);
        if (!this._xferConfirm(sel.length, 'the FTP folder ' + (this._ftp.cwd || '.'), clobber)) return;
        const items = [];
        for (const r of sel) {   // local reads are fine to do up front; the FTP uploads must be one-at-a-time
            try {
                const content = await (await r.handle.getFile()).text();
                if (!content || content.length === 0) { this._ftpFootMsg('Skipped empty ' + r.name + ' — refusing to upload 0 bytes over FTP', '#caa300'); continue; }
                items.push({ name: r.name, content });
            }
            catch (e) { this._ftpFootMsg('Read failed: ' + r.name, '#ff6666'); }
        }
        if (!items.length) return;
        this._ftpUlQueue = items; this._ftpUlDone = 0;
        this._ftpUlNext();
    }
    _ftpUlNext() {   // upload ONE file at a time — basic-ftp allows only one operation per connection
        if (!this._ftpUlQueue || !this._ftpUlQueue.length) {
            const n = this._ftpUlDone || 0; this._ftpUlQueue = null;
            if (n) { this._ftpFootMsg('Copied ' + n + ' file(s) to FTP.'); this._ftpRefresh(); }
            return;
        }
        const it = this._ftpUlQueue[0];
        this._ftpFootMsg('Uploading ' + it.name + ' …');
        this.connection.send('ftp_put', { path: this._ftpJoin(this._ftp.cwd || '.', it.name), content: it.content });
    }
    _xferFtpToLocal() {
        if (!this._local || !this._local.dir) { this._ftpFootMsg('Open a local folder first.', '#caa300'); return; }
        const sel = (this._ftpRows || []).filter(r => r.cb.checked && r.type !== 'dir');
        if (!sel.length) return;
        const localNames = new Set((this._localRows || []).map(r => r.name));
        const clobber = sel.filter(r => localNames.has(r.name)).map(r => r.name);
        if (!this._xferConfirm(sel.length, 'your local folder', clobber)) return;
        this._ftpDlQueue = sel.map(r => ({ path: r.path, name: r.name }));
        this._ftpDlDir = this._local.dir;
        this._ftpDlTotal = this._ftpDlQueue.length;
        this._ftpDlNext();
    }
    _ftpDlNext() {   // download FTP files one at a time over the WS, writing each to disk
        if (!this._ftpDlQueue || !this._ftpDlQueue.length) { this._ftpFootMsg('Copied ' + (this._ftpDlTotal || '') + ' file(s) to local.'); this._localRender(); return; }
        const item = this._ftpDlQueue[0];
        this._ftpXfer = { toLocal: true, name: item.name, dir: this._ftpDlDir, path: item.path };
        this._ftpFootMsg('Downloading ' + item.name + ' …');
        this.connection.send('ftp_get', { path: item.path });
    }
    async _localWriteFile(dir, name, content) {
        try {
            if (!content || content.length === 0) {   // refuse to silently zero an existing local file
                let existing = 0;
                try { const eh = await dir.getFileHandle(name); existing = (await eh.getFile()).size; } catch (e) {}
                if (existing > 0 && !window.confirm('⚠ Copying EMPTY content over "' + name + '" (currently ' + existing + ' bytes) would erase it — almost always a glitch. Overwrite anyway?')) {
                    this._ftpFootMsg('Skipped empty overwrite of ' + name, '#caa300'); return;
                }
            }
            const h = await dir.getFileHandle(name, { create: true }); const w = await h.createWritable(); await w.write(content); await w.close();
        } catch (e) { this._ftpFootMsg('Local write failed: ' + name + ' (' + (e.message || e) + ')', '#ff6666'); }
    }

    _ftpUpdateGutter() {
        const ta = document.getElementById('ftp-textarea'), g = document.getElementById('ftp-gutter');
        if (!ta || !g) return;
        const lines = ta.value.split('\n');
        const n = lines.length;
        let s = '', longCount = 0;
        for (let i = 0; i < n; i++) { s += (i + 1) + '\n'; if (lines[i].length > 80) longCount++; }
        g.textContent = s; g.scrollTop = ta.scrollTop;
        const w = document.getElementById('ftp-longwarn');
        if (w) w.textContent = longCount ? `⚠ ${longCount} line${longCount > 1 ? 's' : ''} > 80` : '';
    }

    // Jump the cursor to col 80 of the next line over 80 chars (wraps to top).
    _ftpJumpLongLine() {
        if (this._ftpCM) {
            const cm = this._ftpCM, start = cm.getCursor().line;
            const find = (after) => { for (let i = 0; i < cm.lineCount(); i++) { if (i > after && cm.getLine(i).length > 80) return i; } return -1; };
            let ln = find(start); if (ln < 0) ln = find(-1); if (ln < 0) return;
            cm.setCursor({ line: ln, ch: 80 }); cm.scrollIntoView({ line: ln, ch: 80 }, 80); cm.focus();
            return;
        }
        const ta = document.getElementById('ftp-textarea'); if (!ta) return;
        const lines = ta.value.split('\n');
        const curLine = ta.value.slice(0, ta.selectionEnd || 0).split('\n').length; // 1-based
        const findFrom = (after) => {
            let pos = 0;
            for (let i = 0; i < lines.length; i++) {
                if (i + 1 > after && lines[i].length > 80) return pos + 80;
                pos += lines[i].length + 1;
            }
            return -1;
        };
        let at = findFrom(curLine);
        if (at < 0) at = findFrom(0);   // wrap to top
        if (at < 0) return;
        ta.focus(); ta.setSelectionRange(at, at); this._ftpScrollToSel();
    }

    _ftpFindNext() {
        if (this._ftpCM) return this._ftpCMFind();
        const ta = document.getElementById('ftp-textarea'), term = document.getElementById('ftp-find').value;
        if (!term) return;
        let idx = ta.value.indexOf(term, ta.selectionEnd || 0);
        if (idx < 0) idx = ta.value.indexOf(term, 0);   // wrap to top
        if (idx >= 0) { ta.focus(); ta.setSelectionRange(idx, idx + term.length); this._ftpScrollToSel(); }
        else document.getElementById('ftp-edit-status').textContent = 'no matches';
    }

    _ftpCMFind() {
        const cm = this._ftpCM, term = document.getElementById('ftp-find').value;
        const status = document.getElementById('ftp-edit-status');
        if (this._ftpFindMarks) { this._ftpFindMarks.clear(); this._ftpFindMarks = null; }
        if (!term) { this._cmMarkFinds(cm, '', null); if (status) status.textContent = ''; return; }
        // Mark every match on the scrollbar + count them.
        if (cm.showMatchesOnScrollbar) this._ftpFindMarks = cm.showMatchesOnScrollbar(term, false, { className: 'CodeMirror-search-match' });
        let count = 0; const all = cm.getSearchCursor(term, { line: 0, ch: 0 }); while (all.findNext()) count++;
        // Advance from the current cursor (wrap to top).
        let cur = cm.getSearchCursor(term, cm.getCursor('to'));
        if (!cur.findNext()) { cur = cm.getSearchCursor(term, { line: 0, ch: 0 }); if (!cur.findNext()) { this._cmMarkFinds(cm, '', null); if (status) status.textContent = 'no matches'; return; } }
        cm.setSelection(cur.from(), cur.to());
        this._cmMarkFinds(cm, term, cur.from());
        cm.scrollIntoView({ from: cur.from(), to: cur.to() }, 60);
        if (status) status.textContent = count + (count === 1 ? ' match' : ' matches');
        // Do NOT cm.focus() here — focusing CodeMirror mid-keydown made the Enter that
        // triggered the search land in the editor as a newline. Keeping focus in the
        // Find box also lets Enter repeat the search; Esc jumps into the editor.
    }

    _ftpReplaceOne() {
        if (this._ftpCM) {
            const cm = this._ftpCM, term = document.getElementById('ftp-find').value, rep = document.getElementById('ftp-replace').value;
            if (!term) return;
            if (cm.getSelection() === term) cm.replaceSelection(rep);
            return this._ftpCMFind();
        }
        const ta = document.getElementById('ftp-textarea'), term = document.getElementById('ftp-find').value, rep = document.getElementById('ftp-replace').value;
        if (!term) return;
        if (ta.value.slice(ta.selectionStart, ta.selectionEnd) === term) {
            ta.setRangeText(rep, ta.selectionStart, ta.selectionEnd, 'end');
            this._ftpSetDirty(true); this._ftpUpdateGutter();
        }
        this._ftpFindNext();
    }

    _ftpReplaceAll() {
        if (this._ftpCM) {
            const cm = this._ftpCM, term = document.getElementById('ftp-find').value, rep = document.getElementById('ftp-replace').value;
            if (!term) return;
            let cur = cm.getSearchCursor(term, { line: 0, ch: 0 }), count = 0;
            cm.operation(() => { while (cur.findNext()) { cur.replace(rep); count++; } });
            document.getElementById('ftp-edit-status').textContent = count ? `replaced ${count}` : 'no matches';
            return;
        }
        const ta = document.getElementById('ftp-textarea'), term = document.getElementById('ftp-find').value, rep = document.getElementById('ftp-replace').value;
        if (!term) return;
        const count = ta.value.split(term).length - 1;
        if (!count) { document.getElementById('ftp-edit-status').textContent = 'no matches'; return; }
        ta.value = ta.value.split(term).join(rep);
        this._ftpSetDirty(true); this._ftpUpdateGutter();
        document.getElementById('ftp-edit-status').textContent = `replaced ${count}`;
    }

    _ftpScrollToSel() {
        const ta = document.getElementById('ftp-textarea');
        const line = ta.value.slice(0, ta.selectionStart).split('\n').length;
        ta.scrollTop = Math.max(0, (line - 6) * 1.4 * 13);
        this._ftpUpdateGutter();
    }

    // Save-button state mirrors the settings panel: default "Save" (routes to MUD or disk),
    // amber "● Unsaved" while dirty, "Saving…" in flight, green "✓ Saved" on
    // success (then back). Replaces the easy-to-miss tiny status text up top.
    _ftpSetDirty(v) {
        if (this._ftp) this._ftp.dirty = v;
        this._ftpUpdateSaveBtn(v ? 'dirty' : 'clean');
    }

    _ftpUpdateSaveBtn(state) {
        const btn = document.getElementById('ftp-save'); if (!btn) return;
        clearTimeout(this._ftpSavedTimer);
        if (state === 'saving') { btn.textContent = 'Saving…'; btn.disabled = true; btn.classList.remove('ftp-dirty', 'ftp-saved'); return; }
        btn.disabled = false;
        if (state === 'saved') {
            btn.textContent = '✓ Saved'; btn.classList.add('ftp-saved'); btn.classList.remove('ftp-dirty');
            this._ftpSavedTimer = setTimeout(() => this._ftpUpdateSaveBtn(this._ftp && this._ftp.dirty ? 'dirty' : 'clean'), 2200);
            return;
        }
        if (state === 'dirty') { btn.textContent = '● Unsaved'; btn.classList.add('ftp-dirty'); btn.classList.remove('ftp-saved'); return; }
        btn.textContent = 'Save'; btn.classList.remove('ftp-dirty', 'ftp-saved');
    }

    // Guard against silently writing an EMPTY file over existing content (the workroom.c
    // zeroing). EVERY file-overwrite path routes through this — saving 0 bytes over a real
    // file is virtually always a glitch, so make the human confirm it explicitly.
    _ftpGuardEmpty(content, label) {
        if (content && content.length > 0) return true;
        return window.confirm('⚠ "' + (label || 'this file') + '" would be saved EMPTY (0 bytes), erasing its contents.\n\nThis is almost always a glitch, not what you meant. Save the empty file anyway?');
    }

    _ftpSave() {
        if (this._ftpCmp && this._ftpMergeView) {   // comparing → save the editable (left) working file
            const cmp = this._ftpCmp, val = this._ftpMergeView.editor().getValue();
            if (!this._ftpGuardEmpty(val, cmp.rightLabel)) { this._ftpUpdateSaveBtn('dirty'); return; }
            if (cmp.rightSrc === 'local' && cmp.rightHandle) return this._ftpWriteLocalHandle(cmp.rightHandle, val);
            if (cmp.rightSrc === 'ftp' && cmp.rightPath) {
                this._ftpUpdateSaveBtn('saving');
                this.connection.send('ftp_put', { path: cmp.rightPath, content: val, allowEmpty: !val });   // user already confirmed via _ftpGuardEmpty
                return;
            }
            document.getElementById('ftp-edit-status').textContent = 'nothing to save'; return;
        }
        if (this._editSrc === 'local') return this._localSave();   // route Save to local disk when editing a local file
        if (!this._ftp || !this._ftp.curFile) { document.getElementById('ftp-edit-status').textContent = 'no file open'; return; }
        const val = this._ftpEditorValue();
        if (!this._ftpGuardEmpty(val, this._ftp.curFile)) return;
        this._ftpUpdateSaveBtn('saving');
        this.connection.send('ftp_put', { path: this._ftp.curFile, content: val, allowEmpty: !val });   // user already confirmed via _ftpGuardEmpty
    }

    // NOTE: the caller (_ftpSave compare branch) already ran _ftpGuardEmpty — no second confirm here.
    async _ftpWriteLocalHandle(handle, text) {
        try {
            const w = await handle.createWritable(); await w.write(text); await w.close();
            this._ftpCmpDirty = false; this._ftpUpdateSaveBtn('saved');
            document.getElementById('ftp-edit-status').textContent = 'Saved (local)';
        } catch (e) { document.getElementById('ftp-edit-status').textContent = 'local save failed: ' + (e.message || e); }
    }

    _onFtpSaved(data) {
        if (this._ftp) this._ftp.dirty = false;
        this._ftpCmpDirty = false;   // compare-mode FTP save also clears the working-pane dirty flag
        if (this._ftpUlQueue) { this._ftpUlQueue.shift(); this._ftpUlDone = (this._ftpUlDone || 0) + 1; this._ftpUlNext(); return; }   // transfer batch: next file, refresh only at the end
        this._ftpUpdateSaveBtn('saved');
        this.appendOutput(`FTP saved ${data.path}.`, 'system');
        this._ftpRefresh();   // so a newly-created file shows up without a manual refresh
    }

    // Delete the checked items (or the open file, with confirm). Files via DELE;
    // folders via RMD, which only removes EMPTY folders — the server refuses otherwise.
    _ftpDelete() {
        if (!this._ftp || !this._ftp.connected) return;
        const checked = (this._ftpRows || []).filter(r => r.cb.checked);
        if (checked.length) {   // delete all checked items, ONE at a time (see _ftpDelNext)
            const nf = checked.filter(r => r.type !== 'dir').length, nd = checked.length - nf;
            const what = [nf ? nf + ' file(s)' : '', nd ? nd + ' folder(s) (must be empty)' : ''].filter(Boolean).join(' and ');
            if (!window.confirm(`Delete ${what} from the MUD?\n\nThis permanently removes them and cannot be undone.`)) return;
            this._ftpDelQueue = checked.map(r => ({ path: r.path, isDir: r.type === 'dir' })); this._ftpDelDone = 0;
            this._ftpDelNext();
            return;
        }
        const path = this._ftp.curFile;
        if (!path) { this._ftpFootMsg('Check items, or open a file, to delete.', '#caa300'); return; }
        if (!window.confirm(`Delete ${path}?\n\nThis permanently removes the file from the MUD and cannot be undone.`)) return;
        this.connection.send('ftp_delete', { path });
    }
    _ftpDelNext() {   // one DELE/RMD at a time — basic-ftp serializes per connection
        if (!this._ftpDelQueue || !this._ftpDelQueue.length) {
            const n = this._ftpDelDone || 0; this._ftpDelQueue = null;
            if (n) { this._ftpFootMsg('Deleted ' + n + ' item(s).'); this._ftpRefresh(); }
            return;
        }
        const it = this._ftpDelQueue[0];
        this.connection.send(it.isDir ? 'ftp_rmdir' : 'ftp_delete', { path: it.path });
    }
    _onFtpRmdirOk(data) {
        if (this._ftpDelQueue) { this._ftpDelQueue.shift(); this._ftpDelDone = (this._ftpDelDone || 0) + 1; this._ftpDelNext(); return; }
        this.appendOutput(`FTP removed folder ${data.path}.`, 'system');
        this._ftpRefresh();
    }

    // ── Rename / move (✏️ toolbar button, routed by active pane) ──
    _ftpRename() {
        if (this._activePane === 'local') return this._localRename();
        if (!this._ftp || !this._ftp.connected) return;
        const checked = (this._ftpRows || []).filter(r => r.cb.checked);
        if (checked.length > 1) { this._ftpFootMsg('Check exactly ONE item to rename.', '#caa300'); return; }
        const from = checked.length ? checked[0].path : this._ftp.curFile;
        if (!from) { this._ftpFootMsg('Check an item, or open a file, to rename.', '#caa300'); return; }
        const input = (window.prompt('Rename/move "' + from + '" to (a bare name stays in this folder; a path moves it):', from) || '').trim();
        if (!input || input === from) return;
        // Bare name → same folder as the source; anything with a slash is used as-is.
        const to = input.includes('/') ? input : (from.includes('/') ? from.replace(/[^/]+$/, '') + input : input);
        this.connection.send('ftp_rename', { from, to });
    }
    _onFtpRenamed(data) {
        if (this._ftp && this._ftp.curFile === data.from) {   // keep the open editor pointed at the new path
            this._ftp.curFile = data.to;
            const fn = document.getElementById('ftp-filename'); if (fn) fn.textContent = data.to;
            if (this._ftp.mtimes && this._ftp.mtimes[data.from] !== undefined) { this._ftp.mtimes[data.to] = this._ftp.mtimes[data.from]; delete this._ftp.mtimes[data.from]; }
        }
        this._ftpFootMsg('Renamed to ' + data.to + '.');
        this._ftpRefresh();
    }
    async _localRename() {
        if (!this._local || !this._local.dir) { this._ftpFootMsg('Open a local folder first.', '#caa300'); return; }
        const checked = (this._localRows || []).filter(r => r.cb.checked);
        if (checked.length > 1) { this._ftpFootMsg('Check exactly ONE file to rename.', '#caa300'); return; }
        const handle = checked.length ? checked[0].handle : this._local.curHandle;
        if (!handle) { this._ftpFootMsg('Check a file, or open one, to rename.', '#caa300'); return; }
        if (typeof handle.move !== 'function') { this._ftpFootMsg('Local rename is not supported by this browser.', '#caa300'); return; }
        const name = (window.prompt('Rename "' + handle.name + '" to:', handle.name) || '').trim();
        if (!name || name === handle.name) return;
        if (/[\/\\]/.test(name)) { this._ftpFootMsg('File name cannot contain slashes.', '#ff6666'); return; }
        try { await handle.move(name); } catch (e) { this._ftpFootMsg('Rename failed: ' + (e.message || e), '#ff6666'); return; }
        if (this._local.curHandle === handle) {   // renamed the open file — update the header
            this._local.curName = name;
            const fn = document.getElementById('ftp-filename'); if (fn) fn.textContent = '[local] ' + name;
        }
        this._ftpFootMsg('Renamed to ' + name + '.');
        this._localRender();
    }

    _onFtpDeleted(data) {
        if (this._ftp && this._ftp.curFile === data.path) {
            this._ftp.curFile = null;
            document.getElementById('ftp-filename').textContent = '(no file open)';
            const meta = document.getElementById('ftp-filemeta'); if (meta) meta.textContent = '';
            if (this._ftpCM) this._ftpCM.setValue(''); else { const ta = document.getElementById('ftp-textarea'); if (ta) ta.value = ''; }
            this._ftpSetDirty(false);
        }
        if (this._ftpDelQueue) { this._ftpDelQueue.shift(); this._ftpDelDone = (this._ftpDelDone || 0) + 1; this._ftpDelNext(); return; }   // delete batch: next, refresh at the end
        this.appendOutput(`FTP deleted ${data.path}.`, 'system');
        this._ftpRefresh();
    }

    _ftpCloseModal() {
        // Just hide — keep the FTP connection + creds alive for the browser session,
        // so reopening goes straight back to the files (no re-login). The editor
        // content is preserved (modal stays in the DOM). Use Disconnect to drop it.
        const overlay = document.getElementById('ftp-modal');
        const win = document.getElementById('ftp-win');
        const ta = document.querySelector('.terminal-area');
        // If docked, return the window to the overlay first so hiding actually hides it.
        // Keep the saved dock preference (wmt_ftp_dock) so reopening re-docks.
        if (win && win.classList.contains('ftp-dock')) {
            win.classList.remove('ftp-dock', 'dock-right');
            win.classList.add('modal');
            win.style.width = '';
            ta && ta.classList.remove('ftp-docked-right');
            overlay && overlay.appendChild(win);
        }
        if (overlay) overlay.classList.remove('open');
    }

    _ftpDisconnect() {
        const dc = document.getElementById('ftp-disconnect');
        // When the connection has dropped, this button is in "Reconnect" mode:
        // re-show the account form so the (session-only) password can be re-entered.
        if (dc && dc.classList.contains('ftp-reconnect')) {
            dc.classList.remove('ftp-reconnect'); dc.textContent = 'Disconnect';
            // Keep this._ftp — the cwd/open-file/dirty context survives the re-login
            // (see _ftpDoConnect); only an explicit Disconnect resets it.
            this._ftpShowAccount();
            return;
        }
        if (!this._ftpConfirmDiscard()) return;
        if (this.connection && this.connection.connected) this.connection.send('ftp_disconnect');
        this._ftp = null;
        this._ftpShowAccount();
    }

    // The server lets an idle FTP connection drop (no keepalive). When an op comes
    // back "not connected"/closed, reflect that state and turn Disconnect into
    // Reconnect — the model just needs awareness + a way back, not a kept-warm link.
    _ftpMarkDisconnected() {
        if (this._ftp) this._ftp.connected = false;
        const foot = document.getElementById('ftp-foot');
        if (foot) { foot.textContent = '⚠ FTP connection lost — click Reconnect'; foot.style.color = '#caa300'; }
        const dc = document.getElementById('ftp-disconnect');
        if (dc) { dc.textContent = '↻ Reconnect'; dc.classList.add('ftp-reconnect'); dc.style.display = ''; }
    }

    // ── CodeMirror (self-hosted) — lazy-loaded only for the FTP editor ──
    // Loaded from assets/vendor/codemirror/. If it fails to load, the plain
    // textarea + gutter stay functional (every CM path has a textarea fallback).
    _ftpLoadCM() {
        if (this._ftpCMReady) return this._ftpCMReady;
        if (window.CodeMirror) { this._ftpDefineLpcMode(); this._ftpCMReady = Promise.resolve(); return this._ftpCMReady; }
        const dir = 'assets/vendor/codemirror/';
        ['codemirror.css', 'foldgutter.css', 'matchesonscrollbar.css', 'dialog.css'].forEach(css => {
            const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = dir + css; document.head.appendChild(l);
        });
        // async=false so dynamically-inserted addon scripts execute in INSERTION order —
        // several addons depend on earlier ones (foldgutter→foldcode, matchesonscrollbar→
        // annotatescrollbar, match-highlighter→matchesonscrollbar, jump-to-line→dialog).
        const loadScript = (src) => new Promise((res, rej) => {
            const s = document.createElement('script'); s.src = src; s.async = false; s.onload = res; s.onerror = () => rej(new Error('load ' + src)); document.head.appendChild(s);
        });
        const addons = [
            'clike.js', 'matchbrackets.js', 'closebrackets.js', 'comment.js', 'searchcursor.js', 'rulers.js', 'active-line.js',
            'dialog.js', 'jump-to-line.js', 'search.js',   // search needs searchcursor+dialog (loaded above)
            'annotatescrollbar.js', 'matchesonscrollbar.js', 'match-highlighter.js',
            'foldcode.js', 'foldgutter.js', 'brace-fold.js', 'comment-fold.js', 'indent-fold.js',
            'trailingspace.js',   // (hardwrap.js stays vendored but unloaded — the ↦ 80 button was removed)
        ];
        this._ftpCMReady = loadScript(dir + 'codemirror.js')
            .then(() => Promise.all(addons.map(f => loadScript(dir + f))))
            .then(() => { this._ftpDefineLpcMode(); })
            .catch((e) => { console.warn('CodeMirror load failed; using plain editor:', e); this._ftpCMReady = null; });
        return this._ftpCMReady;
    }

    _ftpDefineLpcMode() {
        if (!window.CodeMirror || this._ftpLpcDefined) return;
        const set = (str) => { const o = {}; str.split(/\s+/).forEach(w => { if (w) o[w] = true; }); return o; };
        window.CodeMirror.defineMIME('text/x-lpc', {
            name: 'clike',
            keywords: set('break case catch continue default do else for foreach if return switch while inherit nomask varargs private protected public static nosave virtual new'),
            types: set('int float string object mapping mixed status closure function void buffer array'),
            blockKeywords: set('case do else for foreach if switch while catch'),
            defKeywords: set('inherit'),
            atoms: set('null true false'),
            // LPC-specific tokens. clike calls these only in code context (not inside
            // strings/comments), and the leading char is already consumed when the hook runs.
            hooks: {
                // #'func closure reference; otherwise a preprocessor directive (#include/#define/#pragma)
                '#': function (stream) {
                    if (stream.eat("'")) { stream.eatWhile(/[\w$]/); return 'lpc-closure'; }
                    stream.eatWhile(/[A-Za-z]/); return 'meta';
                },
                // LPC literal openers: ({  ([  (:    (a plain ( falls through to normal handling)
                '(': function (stream) { return (stream.eat('{') || stream.eat('[') || stream.eat(':')) ? 'lpc-literal' : false; },
                // LPC literal closers: })  ])  :)
                '}': function (stream) { return stream.eat(')') ? 'lpc-literal' : false; },
                ']': function (stream) { return stream.eat(')') ? 'lpc-literal' : false; },
                ':': function (stream) { return stream.eat(')') ? 'lpc-literal' : false; },
            },
        });
        this._ftpLpcDefined = true;
    }

    // Init the CM instance over the existing textarea once the workspace is visible
    // (CM needs a laid-out element to size itself). Safe to call repeatedly.
    _ftpInitCM() {
        if (this._ftpCM || !window.CodeMirror) return;
        const ta = document.getElementById('ftp-textarea'); if (!ta) return;
        const cmSave = () => this._ftpSave();
        const focusFind = () => { const f = document.getElementById('ftp-find'); if (f) { f.focus(); f.select(); } };
        this._ftpCM = window.CodeMirror.fromTextArea(ta, {
            lineNumbers: true, mode: 'text/x-lpc', matchBrackets: true, autoCloseBrackets: true, styleActiveLine: true,
            indentUnit: 2, tabSize: 4, indentWithTabs: false, lineWrapping: false,
            rulers: [{ column: 80, color: '#34345a', lineStyle: 'solid' }],
            foldGutter: true, gutters: ['CodeMirror-linenumbers', 'CodeMirror-foldgutter'],
            showTrailingSpace: true,
            highlightSelectionMatches: { showToken: /\w/, annotateScrollbar: true, minChars: 2 },
            extraKeys: {
                'Ctrl-S': cmSave, 'Cmd-S': cmSave,                 // save without reaching for the mouse
                'Ctrl-F': focusFind, 'Cmd-F': focusFind,           // jump to the find box
                'Ctrl-/': 'toggleComment', 'Cmd-/': 'toggleComment', // toggle // line comments
                'Ctrl-G': 'jumpToLine',                            // go to line N (dialog)
                'Ctrl-Q': (cm) => cm.foldCode(cm.getCursor()),     // fold/unfold the block at the cursor
                // Tab inserts 2 spaces, never a tab char (3K's no-tabs rule); Shift-Tab dedents.
                'Tab': (cm) => { cm.somethingSelected() ? cm.indentSelection('add') : cm.replaceSelection('  ', 'end'); },
                'Shift-Tab': (cm) => cm.indentSelection('subtract'),
            },
        });
        this._ftpCM.setSize('100%', '100%');
        // Dirty flag flips immediately; the long-line scan (touches line classes on
        // every line) and the preview re-render are debounced so big files stay smooth.
        this._ftpCM.on('change', () => {
            this._ftpSetDirty(true);
            clearTimeout(this._ftpChangeTimer);
            this._ftpChangeTimer = setTimeout(() => { this._ftpMarkLongLines(); if (this._ftpPreviewOn) this._ftpRenderPreview(); }, 300);
        });
        const gut = document.getElementById('ftp-gutter'); if (gut) gut.style.display = 'none';   // CM draws its own line numbers
        // If a file was already loaded into the textarea before CM came up, carry it over.
        if (this._ftp && this._ftp.curFile && ta.value) { this._ftpCM.setValue(ta.value); this._ftpSetDirty(false); }
        this._ftpMarkLongLines();
        this._ftpApplyEditorPrefs();   // font size + word wrap from saved prefs
    }

    // ── File compare (phase 1: read-only side-by-side diff via CodeMirror MergeView) ──
    // Pin the open file as the base, then open another file (FTP or local) to see a
    // highlighted side-by-side diff. Lazy-loads the merge addon + diff_match_patch
    // only the first time compare is used; both panes are read-only for now.
    _ftpLoadMerge() {
        if (this._ftpMergeReady) return this._ftpMergeReady;
        const dir = 'assets/vendor/codemirror/';
        const loadScript = (src) => new Promise((res, rej) => {
            const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('load ' + src)); document.head.appendChild(s);
        });
        this._ftpMergeReady = Promise.resolve(this._ftpLoadCM())
            .then(() => {
                if (!window.CodeMirror) throw new Error('CodeMirror unavailable');
                if (window.CodeMirror.MergeView) return;   // already present
                const link = document.createElement('link'); link.rel = 'stylesheet'; link.href = dir + 'merge.css'; document.head.appendChild(link);
                return loadScript(dir + 'diff_match_patch.js').then(() => loadScript(dir + 'merge.js'));
            })
            .then(() => { if (!window.CodeMirror.MergeView) throw new Error('MergeView unavailable'); })
            .catch((e) => { console.warn('FTP compare: diff view failed to load:', e); this._ftpMergeReady = null; throw e; });
        return this._ftpMergeReady;
    }

    _ftpBaseName(p) { return String(p || '').replace(/\/+$/, '').split('/').pop() || String(p || ''); }

    // Toolbar ⇄ Compare: pin the currently-open file, or exit if already comparing.
    _ftpToggleCompare() {
        if (this._ftpCmp) { this._ftpExitCompare(); return; }
        if (!window.CodeMirror) { document.getElementById('ftp-edit-status').textContent = 'Compare needs the code editor (still loading) — try again in a moment.'; return; }
        const isLocal = this._editSrc === 'local' && this._local && this._local.curHandle;
        const path = this._ftp && this._ftp.curFile;
        if (!isLocal && !path) { document.getElementById('ftp-edit-status').textContent = 'Open a file first, then click Compare to pin it as the base.'; return; }
        const label = isLocal ? this._local.curName : this._ftpBaseName(path);
        this._ftpCmp = { baseLabel: label, baseText: this._ftpEditorValue(), baseSrc: isLocal ? 'local' : 'ftp', basePath: isLocal ? (this._local.curName || label) : path };
        this._ftpUpdateCompareUI();
        document.getElementById('ftp-edit-status').textContent = 'Pinned “' + label + '” — open another file to compare.';
    }

    // Called from _onFtpFile / _localOpenFile when compare is armed.
    _ftpShowMerge(opts) {
        if (!this._ftpCmp) return;
        if (this._ftpPreviewOn) this._ftpSetPreview(false);   // compare + preview are mutually exclusive
        Object.assign(this._ftpCmp, { rightLabel: opts.label, rightText: opts.text, rightSrc: opts.src, rightPath: opts.path || null, rightHandle: opts.handle || null });
        document.getElementById('ftp-edit-status').textContent = 'Comparing…';
        this._ftpLoadMerge().then(() => this._ftpRenderMerge())
            .catch(() => { document.getElementById('ftp-edit-status').textContent = 'Compare unavailable (diff view failed to load).'; this._ftpExitCompare(); });
    }

    _ftpRenderMerge() {
        const cmp = this._ftpCmp; if (!cmp || !window.CodeMirror || !window.CodeMirror.MergeView) return;
        const host = document.getElementById('ftp-merge'); if (!host) return;
        host.innerHTML = '';   // rebuild fresh each open — avoids stale-diff state
        const wrap = document.querySelector('#ftp-win .ftp-edit-wrap'); if (wrap) wrap.style.display = 'none';
        host.style.display = ''; host.classList.toggle('ftp-light', !!this._ftpLight);
        document.getElementById('ftp-cmp-bar').style.display = '';
        // Left pane = the file you opened (EDITABLE); right pane = the pinned base (read-only reference).
        // Show SOURCE (FTP/Local) + full path on each side so the two are never confused.
        const sideDesc = (src, path, label) => (src === 'local' ? '🖥 Local' : '☁ FTP') + ': ' + (path || label || '(file)');
        document.getElementById('ftp-cmp-left').textContent = '✎ EDITING  ' + sideDesc(cmp.rightSrc, cmp.rightPath, cmp.rightLabel);
        document.getElementById('ftp-cmp-right').textContent = '🔒 REFERENCE (read-only)  ' + sideDesc(cmp.baseSrc, cmp.basePath, cmp.baseLabel);
        // Snapshot the pre-compare header + dirty state ONCE so exit can restore it verbatim.
        if (!cmp._snap) cmp._snap = {
            fn: (document.getElementById('ftp-filename') || {}).textContent || '',
            meta: (document.getElementById('ftp-filemeta') || {}).textContent || '',
            dirty: !!(this._ftp && this._ftp.dirty),
        };
        const fn = document.getElementById('ftp-filename'); if (fn) fn.textContent = '⇄ Compare — editing ' + (cmp.rightLabel || '');
        const meta = document.getElementById('ftp-filemeta'); if (meta) meta.textContent = '';
        const cmSave = () => this._ftpSave();
        this._ftpMergeView = window.CodeMirror.MergeView(host, {
            value: cmp.rightText || '',     // left pane = the file you opened (editable)
            orig: cmp.baseText || '',       // right pane = the pinned base (read-only)
            mode: 'text/x-lpc', lineNumbers: true,
            revertButtons: true,            // ◀ arrows copy a diff chunk from the reference into your file
            highlightDifferences: true, connect: 'align', collapseIdentical: false,
            extraKeys: { 'Ctrl-S': cmSave, 'Cmd-S': cmSave },
        });
        this._ftpCmpDirty = false;
        // Edits to the working (left) pane → dirty. (Initial value set at construction does NOT fire 'change'.)
        this._ftpMergeView.editor().on('change', () => { this._ftpCmpDirty = true; this._ftpUpdateSaveBtn('dirty'); });
        const sz = (cm) => { if (cm) { cm.setSize('100%', '100%'); cm.refresh(); } };
        sz(this._ftpMergeView.editor());
        if (this._ftpMergeView.rightOriginal) {
            const ro = this._ftpMergeView.rightOriginal();
            if (ro) ro.setOption('readOnly', 'nocursor');   // reference pane: read-only AND no caret (only the editable side blinks)
            sz(ro);
        }
        this._ftpMergeView.editor().focus();   // land focus in the editable pane so the caret shows immediately
        this._ftpUpdateSaveBtn('clean');
        document.getElementById('ftp-edit-status').textContent = '';
    }

    _ftpExitCompare() {
        if (this._ftpCmpDirty && !window.confirm('You have unsaved changes in the file you were editing. Discard them?')) return;
        this._ftpCmpDirty = false;
        const cmp = this._ftpCmp; this._ftpCmp = null; this._ftpMergeView = null;
        const host = document.getElementById('ftp-merge'); if (host) { host.innerHTML = ''; host.style.display = 'none'; }
        const bar = document.getElementById('ftp-cmp-bar'); if (bar) bar.style.display = 'none';
        const wrap = document.querySelector('#ftp-win .ftp-edit-wrap'); if (wrap) wrap.style.display = '';
        this._ftpUpdateCompareUI();
        // Compare is a READ-ONLY overlay — the main editor was never touched, so just
        // reveal it again exactly as it was. Do NOT reopen via _ftpOpenFile (that's the
        // switch-to-a-different-file path, which prompts "discard unsaved changes"). Restore
        // the header + dirty flag snapshotted in _ftpRenderMerge so compare is fully
        // transparent to your editing state.
        if (cmp && cmp._snap) {
            const fn = document.getElementById('ftp-filename'); if (fn) fn.textContent = cmp._snap.fn;
            const meta = document.getElementById('ftp-filemeta'); if (meta) meta.textContent = cmp._snap.meta;
            this._ftpSetDirty(cmp._snap.dirty);
        }
        if (this._ftpCM) setTimeout(() => this._ftpCM.refresh(), 0);
    }

    _ftpUpdateCompareUI() {
        const btn = document.getElementById('ftp-compare');
        if (btn) { const on = !!this._ftpCmp; btn.classList.toggle('active', on); btn.textContent = on ? '⇄ Comparing' : '⇄ Compare'; }
    }

    // Maximize / restore the whole FTP window (fills the viewport — great on big monitors;
    // keeps tree + toolbar, unlike CodeMirror's editor-only fullscreen).
    _ftpToggleMax() {
        const win = document.getElementById('ftp-win'); if (!win) return;
        const on = win.classList.toggle('ftp-max');
        const btn = document.getElementById('ftp-max'); if (btn) { btn.classList.toggle('active', on); btn.textContent = on ? '⛶ Restore' : '⛶ Max'; }
        if (this._ftpCM) setTimeout(() => this._ftpCM.refresh(), 0);
        if (this._ftpMergeView) setTimeout(() => { this._ftpMergeView.editor().refresh(); if (this._ftpMergeView.rightOriginal) this._ftpMergeView.rightOriginal().refresh(); }, 0);
    }

    // Populate the "Functions…" dropdown by scanning the buffer for LPC function defs.
    _ftpBuildOutline() {
        const sel = document.getElementById('ftp-outline'); if (!sel) return;
        const lines = (this._ftpEditorValue() || '').split('\n');
        const re = /^\s*(?:(?:private|protected|public|static|nomask|varargs|nosave|virtual)\s+)*(?:int|float|string|object|mapping|mixed|status|closure|function|void|buffer|array)\s*\*?\s+([A-Za-z_]\w*)\s*\(/;
        const fns = [];
        for (let i = 0; i < lines.length; i++) { const m = lines[i].match(re); if (m) fns.push({ name: m[1], line: i }); }
        // function names are word-chars only (regex), so no HTML-escaping needed
        sel.innerHTML = '<option value="">' + (fns.length ? 'Functions (' + fns.length + ')…' : 'No functions') + '</option>'
            + fns.map(f => '<option value="' + f.line + '">' + f.name + '</option>').join('');
    }

    _ftpOutlineJump() {
        const sel = document.getElementById('ftp-outline'); if (!sel || sel.value === '') return;
        const line = parseInt(sel.value, 10); sel.value = '';
        if (this._ftpCM) { this._ftpCM.setCursor({ line, ch: 0 }); this._ftpCM.scrollIntoView({ line, ch: 0 }, 80); this._ftpCM.focus(); }
    }

    // ── Live colour preview (reuses the help-editor's _renderColorMarkup) ──
    // Renders the @color:…@ markup beside the editor, updating as you type. Mutually
    // exclusive with Compare (both occupy the editor area).
    _ftpTogglePreview() {
        if (!this._ftpPreviewOn && this._ftpCmp) this._ftpExitCompare();   // leave compare first
        this._ftpSetPreview(!this._ftpPreviewOn);
    }
    _ftpSetPreview(on) {
        this._ftpPreviewOn = !!on;
        const p = document.getElementById('ftp-preview'); if (p) p.style.display = on ? '' : 'none';
        const btn = document.getElementById('ftp-preview-btn');
        if (btn) { btn.classList.toggle('active', !!on); btn.textContent = on ? '👁 Preview ✓' : '👁 Preview'; }
        if (on) this._ftpRenderPreview();
        if (this._ftpCM) setTimeout(() => this._ftpCM.refresh(), 0);   // editor now shares the width
    }
    _ftpRenderPreview() {
        const p = document.getElementById('ftp-preview'); if (!p) return;
        p.innerHTML = this._renderColorMarkup(this._ftpEditorValue() || '');
    }

    _ftpEditorValue() { return this._ftpCM ? this._ftpCM.getValue() : (document.getElementById('ftp-textarea') || {}).value || ''; }

    // Light/dark editor theme, remembered per browser (localStorage). Applies a
    // class to the editor wrap; the CSS retunes CM background + token colors.
    _ftpApplyTheme() {
        const wrap = document.querySelector('#ftp-win .ftp-edit-wrap');
        if (wrap) wrap.classList.toggle('ftp-light', !!this._ftpLight);
        const b = document.getElementById('ftp-theme');
        if (b) b.textContent = this._ftpLight ? '🌙 Dark' : '☀ Light';
        if (this._ftpCM) this._ftpCM.refresh();
    }

    _ftpToggleTheme() {
        this._ftpLight = !this._ftpLight;
        try { localStorage.setItem('wmt_ftp_light', this._ftpLight ? '1' : '0'); } catch (e) {}
        this._ftpApplyTheme();
    }

    // Editor preferences (font size + word wrap), remembered per browser.
    _ftpApplyEditorPrefs() {
        const size = this._ftpFontSize || 13;
        if (this._ftpCM) {
            this._ftpCM.getWrapperElement().style.fontSize = size + 'px';
            this._ftpCM.setOption('lineWrapping', !!this._ftpWrap);
            this._ftpCM.refresh();
        } else {
            const ta = document.getElementById('ftp-textarea'), g = document.getElementById('ftp-gutter');
            if (ta) { ta.style.fontSize = size + 'px'; ta.style.whiteSpace = this._ftpWrap ? 'pre-wrap' : 'pre'; ta.setAttribute('wrap', this._ftpWrap ? 'soft' : 'off'); }
            if (g) g.style.fontSize = size + 'px';
        }
        const lbl = document.getElementById('ftp-fontsize-val'); if (lbl) lbl.textContent = size + 'px';
        const sl = document.getElementById('ftp-fontsize'); if (sl) sl.value = String(size);
        const wrapCb = document.getElementById('ftp-wrap'); if (wrapCb) wrapCb.checked = !!this._ftpWrap;
        const wrapBtn = document.getElementById('ftp-wrap-btn'); if (wrapBtn) wrapBtn.classList.toggle('active', !!this._ftpWrap);
    }

    // Set + persist immediately (bulletproof persistence); the Save button just confirms.
    _ftpSetFont(px) {
        this._ftpFontSize = Math.max(9, Math.min(24, parseInt(px, 10) || 13));
        try { localStorage.setItem('wmt_ftp_fontsize', String(this._ftpFontSize)); } catch (e) {}
        this._ftpApplyEditorPrefs();
    }

    _ftpSetWrap(on) {
        this._ftpWrap = !!on;
        try { localStorage.setItem('wmt_ftp_wrap', this._ftpWrap ? '1' : '0'); } catch (e) {}
        this._ftpApplyEditorPrefs();
    }

    // ── Floating / hover window (desktop): always a draggable, resizable, non-blocking
    // window so you can edit and watch the MUD at once. Geometry remembered per browser. ──
    _ftpApplyGeom() {
        const overlay = document.getElementById('ftp-modal');
        if (!overlay || !overlay.classList.contains('ftp-wide')) return;   // geometry only applies to the wide editor, not the login form
        const m = overlay.querySelector('.modal'); if (!m) return;
        let g = null; try { g = JSON.parse(localStorage.getItem('wmt_ftp_geom3') || 'null'); } catch (e) {}
        const W = Math.min(1000, Math.round(window.innerWidth * 0.92)), H = Math.round(window.innerHeight * 0.85);
        if (!g) g = { x: Math.round((window.innerWidth - W) / 2), y: Math.round((window.innerHeight - H) / 2), w: W, h: H };   // default: large + centered (matches the old docked size)
        g.x = Math.max(0, Math.min(window.innerWidth - 120, g.x));
        g.y = Math.max(0, Math.min(window.innerHeight - 60, g.y));
        g.w = Math.max(480, Math.min(window.innerWidth, g.w || W));
        g.h = Math.max(360, Math.min(window.innerHeight, g.h || H));
        m.style.left = g.x + 'px'; m.style.top = g.y + 'px'; m.style.width = g.w + 'px'; m.style.height = g.h + 'px';
    }

    _ftpSaveGeom() {
        const overlay = document.getElementById('ftp-modal');
        // Only persist the WIDE editor's geometry — never the compact login box. A
        // mouseup anywhere in the modal (e.g. clicking Connect) reaches the resize-save
        // handler; without this guard that saved the tiny login-box size, which then got
        // applied to the workspace (the "opened squished small" bug).
        if (!overlay || !overlay.classList.contains('ftp-wide')) return;
        const m = overlay.querySelector('.modal'); if (!m) return;
        const r = m.getBoundingClientRect();
        if (r.width < 200 || r.height < 150) return;   // ignore degenerate sizes
        try { localStorage.setItem('wmt_ftp_geom3', JSON.stringify({ x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) })); } catch (e) {}
    }

    // Dock the FTP editor into the terminal flexbox (in-flow panel, like docked
    // chat) or float it. Relocates the SAME window element (id=ftp-win) between the
    // overlay and .terminal-area; CodeMirror survives via .refresh(). The float-only
    // geometry/drag code is gated on the floating state, so it no-ops when docked.
    // dock-right slice (2026-06-13); left/top to follow once verified.
    _ftpSetDock(mode) {
        const overlay = document.getElementById('ftp-modal');
        const win = document.getElementById('ftp-win');
        const ta = document.querySelector('.terminal-area');
        if (!overlay || !win || !ta) return;
        this._ftpDockMode = mode;
        try { localStorage.setItem('wmt_ftp_dock', mode); } catch (e) {}

        if (mode === 'docked-right') {
            // Mirror guard: FTP-side and chat-top conflict. Choosing FTP-dock here
            // floats ChatMon if it was top-docked, so the layout never breaks.
            if (this.chatWindowMode === 'docked') this.setChatMode('floating');
            win.style.left = win.style.top = win.style.height = '';   // drop floating geometry
            win.classList.remove('modal');                            // shed base .modal styling
            win.classList.add('ftp-dock', 'dock-right');
            const w = parseInt(localStorage.getItem('wmt_ftp_dock_w') || '', 10);
            win.style.width = (w >= 360) ? w + 'px' : '';
            ta.classList.add('ftp-docked-right');
            ta.appendChild(win);                                      // relocate into the terminal flexbox
            overlay.classList.remove('ftp-floating', 'open');         // overlay no longer hosts the window
            this._ftpEnsureDockResize();
        } else { // float
            win.classList.remove('ftp-dock', 'dock-right');
            win.classList.add('modal');
            win.style.width = '';
            ta.classList.remove('ftp-docked-right');
            overlay.appendChild(win);                                 // move back into the overlay
            if (window.matchMedia('(min-width:761px)').matches) overlay.classList.add('ftp-floating');
            overlay.classList.add('open');
            this._ftpApplyGeom();
        }
        const tgl = document.getElementById('ftp-dock-toggle');
        if (tgl) {
            const docked = (mode === 'docked-right');
            tgl.innerHTML = docked ? '&#10697;' : '&#8594;';   // docked → "float" panes icon; floating → "dock right" arrow
            tgl.title = docked ? 'Float the editor' : 'Dock to the right';
        }
        if (this._ftpCM) setTimeout(() => this._ftpCM.refresh(), 0);  // re-render after the relayout
    }

    // Width-resize handle on the docked panel's inner edge. Persisted per browser.
    _ftpEnsureDockResize() {
        const win = document.getElementById('ftp-win');
        if (!win || win.querySelector('.ftp-dock-resize')) return;
        const h = document.createElement('div');
        h.className = 'ftp-dock-resize';
        win.appendChild(h);
        let on = false, sx = 0, sw = 0;
        h.addEventListener('mousedown', (e) => { on = true; sx = e.clientX; sw = win.offsetWidth; h.classList.add('dragging'); document.body.style.userSelect = 'none'; e.preventDefault(); });
        document.addEventListener('mousemove', (e) => {
            if (!on) return;
            const w = Math.min(Math.max(sw + (sx - e.clientX), 360), Math.round(window.innerWidth * 0.75));  // dock-right: drag left to widen
            win.style.width = w + 'px';
        });
        document.addEventListener('mouseup', () => {
            if (!on) return;
            on = false; h.classList.remove('dragging'); document.body.style.userSelect = '';
            try { localStorage.setItem('wmt_ftp_dock_w', String(win.offsetWidth)); } catch (e) {}
            if (this._ftpCM) this._ftpCM.refresh();
        });
    }

    // Draggable divider between the file pane and the editor; width persisted.
    _ftpInitDivider(overlay) {
        const divider = overlay.querySelector('#ftp-divider');
        const grid = overlay.querySelector('.ftp-grid');
        if (!divider || !grid) return;
        let saved; try { saved = parseInt(localStorage.getItem('wmt_ftp_treew'), 10); } catch (e) {}
        if (saved && saved >= 140) grid.style.setProperty('--ftp-tree-w', saved + 'px');
        let dragging = false;
        divider.addEventListener('mousedown', (e) => { dragging = true; e.preventDefault(); });
        window.addEventListener('mousemove', (e) => {
            if (!dragging) return;
            const rect = grid.getBoundingClientRect();
            const off = grid.classList.contains('local-on') ? (document.getElementById('ftp-local')?.offsetWidth || 0) : 0;   // tree starts after the local pane
            const w = Math.max(140, Math.min(rect.width - 320 - off, e.clientX - rect.left - off));
            grid.style.setProperty('--ftp-tree-w', w + 'px');
        });
        window.addEventListener('mouseup', () => {
            if (!dragging) return;
            dragging = false;
            const w = parseInt(grid.style.getPropertyValue('--ftp-tree-w'), 10);
            if (w) { try { localStorage.setItem('wmt_ftp_treew', String(w)); } catch (e) {} }
            if (this._ftpCM) this._ftpCM.refresh();
        });

        // Local-pane divider (only present/visible when the local pane is open).
        const ldiv = overlay.querySelector('#ftp-local-divider');
        if (ldiv) {
            let lsaved; try { lsaved = parseInt(localStorage.getItem('wmt_ftp_localw'), 10); } catch (e) {}
            if (lsaved && lsaved >= 140) grid.style.setProperty('--ftp-local-w', lsaved + 'px');
            let ldragging = false;
            ldiv.addEventListener('mousedown', (e) => { ldragging = true; e.preventDefault(); });
            window.addEventListener('mousemove', (e) => {
                if (!ldragging) return;
                const rect = grid.getBoundingClientRect();
                const w = Math.max(140, Math.min(rect.width - 480, e.clientX - rect.left));   // leave room for tree + editor
                grid.style.setProperty('--ftp-local-w', w + 'px');
            });
            window.addEventListener('mouseup', () => {
                if (!ldragging) return;
                ldragging = false;
                const w = parseInt(grid.style.getPropertyValue('--ftp-local-w'), 10);
                if (w) { try { localStorage.setItem('wmt_ftp_localw', String(w)); } catch (e) {} }
                if (this._ftpCM) this._ftpCM.refresh();
                if (this._ftpMergeView) { this._ftpMergeView.editor().refresh(); if (this._ftpMergeView.rightOriginal) this._ftpMergeView.rightOriginal().refresh(); }
            });
        }
    }

    _ftpInitFloatDrag(overlay) {
        const modal = overlay.querySelector('.modal'), header = overlay.querySelector('.modal-header');
        if (!modal || !header) return;
        let dragging = false, sx = 0, sy = 0, ox = 0, oy = 0;
        const floating = () => overlay.classList.contains('ftp-floating');
        header.addEventListener('mousedown', (e) => {
            if (!floating() || e.target.closest('button')) return;
            dragging = true; sx = e.clientX; sy = e.clientY;
            const r = modal.getBoundingClientRect(); ox = r.left; oy = r.top; e.preventDefault();
        });
        window.addEventListener('mousemove', (e) => {
            if (!dragging) return;
            let nx = Math.max(0, Math.min(window.innerWidth - 100, ox + e.clientX - sx));
            let ny = Math.max(0, Math.min(window.innerHeight - 40, oy + e.clientY - sy));
            modal.style.left = nx + 'px'; modal.style.top = ny + 'px';
        });
        window.addEventListener('mouseup', () => { if (dragging) { dragging = false; this._ftpSaveGeom(); } });
        header.addEventListener('dblclick', (e) => {   // reset to default position/size
            if (!floating() || e.target.closest('button')) return;
            try { localStorage.removeItem('wmt_ftp_geom3'); } catch (e2) {}   // the LIVE geometry key (geom/geom2 are dead generations) — removing the wrong one made this reset a no-op
            this._ftpApplyGeom(); if (this._ftpCM) this._ftpCM.refresh();
        });
        modal.addEventListener('mouseup', () => { if (floating()) { this._ftpSaveGeom(); if (this._ftpCM) this._ftpCM.refresh(); } });   // catches resize-grip end
        // Top-left resize handle (mirror of the native bottom-right grip; useful if a corner is off-screen).
        const tl = overlay.querySelector('.ftp-resize-tl');
        if (tl) {
            let rz = false, rRight = 0, rBottom = 0;
            tl.addEventListener('mousedown', (e) => {
                if (!floating()) return;
                rz = true; const r = modal.getBoundingClientRect(); rRight = r.right; rBottom = r.bottom; e.preventDefault(); e.stopPropagation();
            });
            window.addEventListener('mousemove', (e) => {
                if (!rz) return;
                const nx = Math.max(0, Math.min(rRight - 320, e.clientX));
                const ny = Math.max(0, Math.min(rBottom - 220, e.clientY));
                modal.style.left = nx + 'px'; modal.style.top = ny + 'px';
                modal.style.width = (rRight - nx) + 'px'; modal.style.height = (rBottom - ny) + 'px';
            });
            window.addEventListener('mouseup', () => { if (rz) { rz = false; this._ftpSaveGeom(); if (this._ftpCM) this._ftpCM.refresh(); } });
        }
    }

    // Flag lines over 80 chars: a faint background per line (skipped on huge files
    // for performance — the 80-col ruler still shows) + a clickable count up top.
    _ftpMarkLongLines() {
        const cm = this._ftpCM;
        if (!cm) { this._ftpUpdateGutter(); return; }
        const big = cm.lineCount() > 4000;
        let longCount = 0;
        cm.operation(() => {
            for (let i = 0; i < cm.lineCount(); i++) {
                const over = cm.getLine(i).length > 80;
                if (over) longCount++;
                if (!big) { if (over) cm.addLineClass(i, 'background', 'ftp-overlong'); else cm.removeLineClass(i, 'background', 'ftp-overlong'); }
            }
        });
        const w = document.getElementById('ftp-longwarn');
        if (w) w.textContent = longCount ? `⚠ ${longCount} line${longCount > 1 ? 's' : ''} > 80` : '';
    }

    _ensureFtpModal() {
        if (document.getElementById('ftp-modal')) return;
        const style = document.createElement('style');
        style.textContent = `
        .ftp-modal .modal { max-width: 460px; width: 92vw; }            /* compact: login form */
        .ftp-modal.ftp-wide .modal { max-width: 1000px; width: 95vw; } /* wide: editor workspace */
        /* flex column so the footer (Close/Save) stays pinned at the bottom and never scrolls with the file */
        .ftp-modal.ftp-wide .modal { display:flex; flex-direction:column; max-height:92vh; }
        .ftp-modal.ftp-wide .modal-body { flex:1 1 auto; min-height:0; overflow:hidden; display:flex; flex-direction:column; }
        .ftp-modal.ftp-wide #ftp-workspace { flex:1 1 auto; min-height:0; display:flex; flex-direction:column; }
        .ftp-modal.ftp-wide .modal-footer { flex:0 0 auto; }
        /* Floating / hover mode (desktop): non-blocking overlay + draggable, resizable window so you can edit and watch the MUD at once. */
        .ftp-modal.ftp-floating.ftp-wide { background:transparent; pointer-events:none; }
        .ftp-modal.ftp-floating.ftp-wide.open { display:block; }
        .ftp-modal.ftp-floating.ftp-wide .modal { pointer-events:auto; position:fixed; margin:0; max-width:none; max-height:none; width:min(1000px,92vw); height:85vh; min-width:480px; min-height:360px; resize:both; overflow:hidden; box-shadow:0 10px 40px rgba(0,0,0,.6); }
        .ftp-modal.ftp-floating.ftp-wide .modal-header { cursor:move; user-select:none; }
        .ftp-resize-tl { display:none; }
        .ftp-modal.ftp-floating.ftp-wide .ftp-resize-tl { display:block; position:absolute; top:0; left:0; width:16px; height:16px; cursor:nwse-resize; z-index:30; border-left:2px solid var(--border-color); border-top:2px solid var(--border-color); border-top-left-radius:8px; }
        #ftp-save.ftp-dirty { background:#caa300; border-color:#caa300; color:#161616; }
        #ftp-save.ftp-saved { background:#2ecc71; border-color:#2ecc71; color:#161616; }
        .ftp-treebar { display:flex; align-items:center; gap:4px; padding:6px 6px 0; }
        .ftp-iconbtn { flex:0 0 auto; font-size:1.05em; line-height:1; padding:5px 8px; }
        .ftp-plus { font-size:.72em; margin-left:-2px; vertical-align:1px; }
        #ftp-account { font-size:15px; }
        #ftp-account > p { font-size:14px !important; line-height:1.45; }
        .ftp-account-form { max-width: 430px; font-size:15px; }
        .ftp-field { display:flex; align-items:center; gap:12px; margin-bottom:12px; }
        .ftp-lbl { width:84px; flex:0 0 auto; color:var(--text-muted); font-size:15px; }
        #ftp-user, #ftp-pass { flex:1; min-width:0; background:var(--bg-darker); color:var(--text-color); border:1px solid var(--border-color); border-radius:4px; padding:8px 10px; font-size:15px; }
        .ftp-remember { font-size:13px; color:var(--text-muted); white-space:nowrap; }
        /* Top action toolbar — uniform icon buttons in the header strip; the file pane is just the list. */
        .ftp-toolbar { display:flex; align-items:center; gap:6px; padding:0 0 8px; flex-wrap:wrap; }
        .ftp-tbtn { flex:0 0 auto; width:36px; height:30px; display:inline-flex; align-items:center; justify-content:center; font-size:1.05em; line-height:1; padding:0; background:var(--bg-darker); color:var(--text-color); border:1px solid var(--border-color); border-radius:4px; cursor:pointer; }
        .ftp-tbtn:hover { border-color:var(--primary-color); }
        .ftp-tb-sep { flex:0 0 auto; width:1px; height:22px; background:var(--border-color); margin:0 4px; }
        .ftp-toolbar .ftp-breadcrumb { flex:1; min-width:0; margin-left:10px; font-size:.85em; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
        /* tree | drag-divider | editor — divider drag updates --ftp-tree-w (persisted). */
        .ftp-grid { display:grid; grid-template-columns: var(--ftp-tree-w, 260px) 6px minmax(0,1fr); grid-template-rows: minmax(0, 1fr); gap:0; flex:1 1 auto; min-height:0; position:relative; }
        .ftp-divider { background:var(--border-color); cursor:col-resize; border-radius:3px; }
        .ftp-divider:hover { background:var(--primary-color); }
        .ftp-grid.local-on { grid-template-columns: var(--ftp-local-w,240px) 6px var(--ftp-tree-w,260px) 6px minmax(0,1fr); }   /* local | divider | tree | divider | editor */
        .ftp-tree, .ftp-local { display:flex; flex-direction:column; min-width:0; min-height:0; overflow:hidden; background:#0b0b14; border:1px solid var(--border-color); border-radius:6px; }
        .ftp-tree .ftp-list, .ftp-local .ftp-list { flex:1 1 auto; min-height:0; overflow:auto; }   /* header stays fixed; only the list scrolls */
        .ftp-pane-head { display:flex; align-items:center; gap:6px; font-size:.74em; font-weight:600; letter-spacing:.03em; padding:5px 8px; cursor:pointer; border-bottom:1px solid var(--border-color); color:var(--text-muted); white-space:nowrap; }
        .ftp-pane-head:hover { background:rgba(255,255,255,.04); }
        .pane-active > .ftp-pane-head { color:var(--primary-color); }
        .ftp-pane-path { flex:1; min-width:0; font-weight:400; overflow:hidden; text-overflow:ellipsis; }
        .ftp-pick-btn { flex:0 0 auto; background:none; border:none; cursor:pointer; font-size:1em; padding:0 2px; }
        .ftp-tree.pane-active, .ftp-local.pane-active { box-shadow: inset 0 0 0 2px var(--primary-color); }
        #ftp-goto-pop { top:6px; left:6px; right:auto; width:320px; }
        #ftp-goto-input { width:100%; background:var(--bg-darker); color:var(--text-color); border:1px solid var(--border-color); border-radius:4px; padding:6px 8px; font-size:.9em; }
        .ftp-fav-head { display:flex; align-items:center; justify-content:space-between; margin:12px 0 6px; font-size:.85em; color:var(--text-muted); }
        .ftp-fav-head .ef-btn { font-size:.78em; padding:3px 9px; }
        .ftp-fav-list { list-style:none; margin:0 0 8px; padding:0; max-height:170px; overflow:auto; }
        .ftp-fav-item { display:flex; align-items:center; gap:8px; padding:5px 7px; border-radius:4px; cursor:pointer; font-size:.85em; }
        .ftp-fav-item:hover { background:rgba(255,255,255,.06); }
        .ftp-fav-path { flex:1; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; color:var(--primary-color); }
        .ftp-fav-rm { flex:0 0 auto; background:none; border:none; color:var(--text-muted); cursor:pointer; font-size:1.15em; line-height:1; padding:0 4px; }
        .ftp-fav-rm:hover { color:#ff6666; }
        .ftp-fav-empty { list-style:none; font-size:.8em; color:var(--text-muted); padding:4px 6px; }
        .ftp-crumb { color:var(--primary-color); cursor:pointer; } .ftp-crumb:hover { text-decoration:underline; }
        .ftp-list { list-style:none; margin:0; padding:4px; }
        .ftp-item { display:flex; align-items:center; gap:8px; padding:3px 6px; border-radius:4px; cursor:pointer; font-size:.85em; }
        .ftp-check { flex:0 0 auto; margin:0; cursor:pointer; }
        .ftp-check-spacer { flex:0 0 auto; width:13px; }
        .ftp-pane-foot { display:flex; align-items:center; gap:8px; padding:4px 8px; border-top:1px solid var(--border-color); font-size:.72em; color:var(--text-muted); }
        .ftp-xfer-btn { background:var(--bg-darker); border:1px solid var(--border-color); border-radius:4px; cursor:pointer; padding:5px 12px; font-size:12px; font-weight:600; line-height:1.3; color:var(--primary-color); white-space:nowrap; }
        .ftp-xfer-btn:disabled { opacity:.6; cursor:default; }   /* still readable so the instruction shows */
        .ftp-xfer-btn:not(:disabled):hover { border-color:var(--primary-color); background:rgba(0,255,0,.08); }
        .ftp-check { transform:scale(1.25); margin:0 3px; }      /* a touch bigger — the box you must tick to transfer */
        .ftp-item:hover { background:rgba(255,255,255,.06); } .ftp-dir { color:var(--primary-color); }
        .ftp-name { flex:1 1 auto; min-width:5em; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
        .ftp-date { flex:0 1000 auto; min-width:0; overflow:hidden; white-space:nowrap; text-align:right; color:var(--text-muted); font-size:.8em; font-variant-numeric:tabular-nums; }
        .ftp-size { flex:0 0 auto; color:var(--text-muted); font-size:.82em; font-variant-numeric:tabular-nums; }
        .ftp-editor { display:flex; flex-direction:column; min-width:0; min-height:0; }
        .ftp-editor-head { display:flex; align-items:center; gap:8px; margin-bottom:6px; position:relative; }
        .ftp-editor-head .ef-btn { padding:5px 12px; font-size:.85em; white-space:nowrap; border-radius:4px; line-height:1.2; min-width:96px; display:inline-flex; align-items:center; justify-content:center; gap:5px; }
        .ftp-editor-head .ef-btn.active { background:var(--primary-color); color:#0b0b14; border-color:var(--primary-color); }
        .ftp-edit-tools { display:inline-flex; gap:8px; align-items:center; }
        .ftp-foot-settings { position:relative; display:inline-flex; }
        .ftp-foot-settings .ftp-pop { top:auto; bottom:42px; right:auto; left:0; }   /* settings opens upward from the footer */
        #ftp-win .modal-footer { position:relative; overflow:visible; gap:8px; flex-wrap:wrap; }
        #ftp-win .modal-footer .ef-btn { padding:6px 12px; font-size:.85em; border-radius:4px; line-height:1.2; display:inline-flex; align-items:center; gap:5px; }
        #ftp-win .modal-footer .ef-btn.active { background:var(--primary-color); color:#0b0b14; border-color:var(--primary-color); }
        #ftp-disconnect.ftp-reconnect { background:#caa300; border-color:#caa300; color:#161616; }
        .ftp-pop { position:absolute; top:34px; right:0; z-index:20; width:290px; background:var(--bg-dark,#0e0e18); border:1px solid var(--border-color); border-radius:8px; padding:16px; box-shadow:0 12px 34px rgba(0,0,0,.55); }
        .ftp-pop h4 { margin:0 0 14px; font-size:1.05em; }
        .ftp-pop .form-group { margin-bottom:16px; }
        .ftp-pop .form-group > label { display:block; margin-bottom:7px; font-size:.85em; color:var(--text-muted); }
        .ftp-pop input[type=range] { width:100%; }
        .ftp-pop .settings-toggle { margin-bottom:14px; }
        .ftp-pop-foot { display:flex; align-items:center; justify-content:flex-end; gap:8px; margin-top:4px; }
        .ftp-pop-saved { margin-right:auto; color:#2ecc71; font-size:.85em; opacity:0; transition:opacity .15s; }
        .ftp-pop-saved.show { opacity:1; }
        #ftp-filename { font-family:var(--font-mono); font-size:.85em; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
        .ftp-findbar { display:flex; gap:6px; margin-bottom:6px; align-items:center; }
        .ftp-findbar input { flex:1; min-width:0; background:var(--bg-darker); color:var(--text-color); border:1px solid var(--border-color); border-radius:4px; padding:5px 8px; font-size:.85em; }
        .ftp-findbar .ef-btn { flex:0 0 auto; padding:5px 14px; font-size:.85em; white-space:nowrap; border-radius:4px; line-height:1.2; }
        .ftp-edit-wrap { display:flex; flex:1; min-height:0; border:1px solid var(--border-color); border-radius:6px; overflow:hidden; }
        .ftp-gutter { width:46px; padding:8px 6px; text-align:right; color:var(--text-muted); background:#0b0b14; font-family:var(--font-mono); font-size:13px; line-height:1.4; overflow:hidden; user-select:none; white-space:pre; }
        /* 80-col ruler drawn as a background line; background-attachment:local makes it track horizontal scroll so it always marks column 80 (3K's max line length). */
        #ftp-textarea { flex:1; padding:8px; border:none; resize:none; background-color:#0b0b14; background-image:linear-gradient(to right, transparent calc(80ch + 8px), #34345a calc(80ch + 8px), #34345a calc(80ch + 9px), transparent calc(80ch + 9px)); background-attachment:local; background-repeat:no-repeat; color:var(--text-color); font-family:var(--font-mono); font-size:13px; line-height:1.4; white-space:pre; overflow:auto; tab-size:4; outline:none; }
        #ftp-longwarn { color:#caa300; cursor:pointer; } #ftp-longwarn:hover { text-decoration:underline; }
        /* CodeMirror (self-hosted) dark theme + LPC token colors. Only loads for the FTP editor. */
        .ftp-edit-wrap .CodeMirror { flex:1; min-width:0; height:100%; background:#0b0b14; color:#d6d6e0; font-family:var(--font-mono); font-size:13px; line-height:1.4; }
        .ftp-edit-wrap .CodeMirror-gutters { background:#0b0b14; border-right:1px solid var(--border-color); }
        .ftp-edit-wrap .CodeMirror-linenumber { color:#5a5a78; }
        .ftp-edit-wrap .CodeMirror-cursor { border-left:2px solid #ffd24a; }
        .ftp-edit-wrap .CodeMirror-selected { background:#2a2a44 !important; }
        .ftp-edit-wrap .CodeMirror-activeline-background { background:rgba(255,255,255,.03); }
        .ftp-edit-wrap .CodeMirror-matchingbracket { color:#fff !important; background:#3a3a66; border-bottom:1px solid #89ddff; }
        .ftp-edit-wrap .CodeMirror-nonmatchingbracket { color:#ff5370 !important; }
        .ftp-edit-wrap:not(.ftp-light) .CodeMirror .cm-lpc-closure { color:#ffcb6b; }                  /* #'func closure refs */
        .ftp-edit-wrap:not(.ftp-light) .CodeMirror .cm-lpc-literal { color:#7fdbff; font-weight:600; } /* ({ }) ([ ]) (: :) literals */
        /* Light theme (toggle) — opt-in white background with token colors retuned for readability on white. */
        .ftp-edit-wrap.ftp-light .CodeMirror { background:#ffffff; color:#1a1a2e; }
        .ftp-edit-wrap.ftp-light .CodeMirror-gutters { background:#f3f3f7; border-right:1px solid #d7d7e0; }
        .ftp-edit-wrap.ftp-light .CodeMirror-linenumber { color:#9a9ab0; }
        .ftp-edit-wrap.ftp-light .CodeMirror-cursor { border-left:2px solid #0040ff; }
        .ftp-edit-wrap.ftp-light .CodeMirror-selected { background:#cfe2ff !important; }
        .ftp-edit-wrap.ftp-light .CodeMirror-activeline-background { background:rgba(0,0,0,.04); }
        .ftp-edit-wrap.ftp-light .CodeMirror-matchingbracket { color:#000 !important; background:#cfe2ff; border-bottom:1px solid #0b7285; }
        .ftp-edit-wrap.ftp-light .CodeMirror-ruler { border-left:1px solid #d0d0e0; }
        .ftp-edit-wrap.ftp-light .ftp-overlong, .ftp-edit-wrap.ftp-light .CodeMirror-linebackground.ftp-overlong { background:rgba(202,163,0,.18); }
        .ftp-edit-wrap.ftp-light .cm-keyword { color:#7c3aed; } .ftp-edit-wrap.ftp-light .cm-type, .ftp-edit-wrap.ftp-light .cm-variable-3, .ftp-edit-wrap.ftp-light .cm-def { color:#0550ae; }
        .ftp-edit-wrap.ftp-light .cm-string, .ftp-edit-wrap.ftp-light .cm-string-2 { color:#0a7d28; } .ftp-edit-wrap.ftp-light .cm-comment { color:#6a737d; }
        .ftp-edit-wrap.ftp-light .cm-number, .ftp-edit-wrap.ftp-light .cm-atom { color:#b35900; } .ftp-edit-wrap.ftp-light .cm-operator, .ftp-edit-wrap.ftp-light .cm-bracket { color:#0b7285; }
        .ftp-edit-wrap.ftp-light .cm-meta, .ftp-edit-wrap.ftp-light .cm-lpc-closure { color:#9a6700; } .ftp-edit-wrap.ftp-light .cm-lpc-literal { color:#0b7285; font-weight:600; }
        .ftp-edit-wrap .CodeMirror-ruler { border-left:1px solid #34345a; }
        .ftp-overlong { background:rgba(202,163,0,.10); }
        /* Dark token palette — :not(.ftp-light) .CodeMirror raises specificity above CM's default theme (which loads after us) and keeps light mode separate. Brightened for contrast on #0b0b14. */
        .ftp-edit-wrap:not(.ftp-light) .CodeMirror .cm-keyword { color:#c792ea; }
        .ftp-edit-wrap:not(.ftp-light) .CodeMirror .cm-type, .ftp-edit-wrap:not(.ftp-light) .CodeMirror .cm-variable-3 { color:#82aaff; }
        .ftp-edit-wrap:not(.ftp-light) .CodeMirror .cm-string, .ftp-edit-wrap:not(.ftp-light) .CodeMirror .cm-string-2 { color:#addb67; }
        .ftp-edit-wrap:not(.ftp-light) .CodeMirror .cm-comment { color:#9aa4ba; font-style:italic; }
        .ftp-edit-wrap:not(.ftp-light) .CodeMirror .cm-number, .ftp-edit-wrap:not(.ftp-light) .CodeMirror .cm-atom { color:#ffab70; }
        .ftp-edit-wrap:not(.ftp-light) .CodeMirror .cm-def { color:#8ad6ff; }
        .ftp-edit-wrap:not(.ftp-light) .CodeMirror .cm-operator, .ftp-edit-wrap:not(.ftp-light) .CodeMirror .cm-bracket { color:#89ddff; }
        .ftp-edit-wrap:not(.ftp-light) .CodeMirror .cm-meta { color:#ffcb6b; }
        .ftp-edit-wrap:not(.ftp-light) .CodeMirror .cm-variable-2 { color:#80cbc4; }
        /* ── File-compare (MergeView) ── */
        .ftp-cmp-bar { display:flex; align-items:center; gap:8px; margin:4px 0; font-size:.78em; }
        .ftp-cmp-side { flex:1 1 0; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; color:var(--primary-color); }
        .ftp-cmp-side.ftp-cmp-base { text-align:right; }
        .ftp-cmp-vs { flex:0 0 auto; color:var(--text-muted); }
        #ftp-cmp-exit { flex:0 0 auto; padding:2px 10px; }
        .ftp-merge { flex:1; min-height:0; border:1px solid var(--border-color); border-radius:6px; overflow:hidden; }
        .ftp-preview { flex:1; min-width:0; height:100%; overflow:auto; margin:0; padding:8px; background:#0b0b14; color:#d6d6e0; font-family:var(--font-mono); font-size:13px; line-height:1.4; white-space:pre; border-left:1px solid var(--border-color); }
        .ftp-edit-wrap.ftp-light .ftp-preview { background:#ffffff; color:#1a1a2e; }
        .ftp-merge .CodeMirror-merge, .ftp-merge .CodeMirror-merge-pane, .ftp-merge .CodeMirror { height:100%; }
        .ftp-merge .CodeMirror-merge { border:none; }
        .ftp-merge .CodeMirror { background:#0b0b14; color:#d6d6e0; font-family:var(--font-mono); font-size:13px; line-height:1.4; }
        .ftp-merge .CodeMirror-gutters { background:#0b0b14; border-right:1px solid var(--border-color); }
        .ftp-merge .CodeMirror-linenumber { color:#5a5a78; }
        .ftp-merge .CodeMirror-merge-gap { background:#0b0b14; border-color:var(--border-color); }
        .ftp-merge:not(.ftp-light) .CodeMirror-merge-r-chunk, .ftp-merge:not(.ftp-light) .CodeMirror-merge-l-chunk { background:rgba(255,203,107,.12); }
        .ftp-merge:not(.ftp-light) .CodeMirror-merge-r-chunk-start, .ftp-merge:not(.ftp-light) .CodeMirror-merge-l-chunk-start { border-top:1px solid rgba(255,203,107,.45); }
        .ftp-merge:not(.ftp-light) .CodeMirror-merge-r-chunk-end, .ftp-merge:not(.ftp-light) .CodeMirror-merge-l-chunk-end { border-bottom:1px solid rgba(255,203,107,.45); }
        .ftp-merge:not(.ftp-light) .CodeMirror-merge-r-connect, .ftp-merge:not(.ftp-light) .CodeMirror-merge-l-connect { fill:rgba(255,203,107,.12); stroke:rgba(255,203,107,.45); }
        .ftp-merge.ftp-light .CodeMirror { background:#ffffff; color:#1a1a2e; }
        .ftp-merge.ftp-light .CodeMirror-gutters { background:#f3f3f7; border-right:1px solid #d7d7e0; }
        .ftp-merge.ftp-light .CodeMirror-linenumber { color:#9a9ab0; }
        /* Compare panes inherit CM's default (black, invisible-on-dark) caret — give the editable
           pane a bright, blinking 2px caret so it's obvious you can type. The read-only pane has none. */
        .ftp-merge .CodeMirror-cursor { border-left:2px solid #ffd24a !important; }
        .ftp-merge.ftp-light .CodeMirror-cursor { border-left:2px solid #0040ff !important; }
        .ftp-merge .CodeMirror-cursors { visibility:hidden; }
        .ftp-merge .CodeMirror-focused .CodeMirror-cursors { visibility:visible; }
        /* ── Editor power-addons (fold / search markers / trailing-space / outline / maximize) ── */
        .ftp-outline { background:var(--bg-darker); color:var(--text-color); border:1px solid var(--border-color); border-radius:4px; font-size:.8em; max-width:190px; padding:2px 4px; cursor:pointer; }
        .ftp-edit-wrap .cm-trailingspace { background:rgba(255,90,90,.22); border-radius:2px; }
        .ftp-edit-wrap .cm-matchhighlight { background:rgba(130,170,255,.20); border-radius:2px; }
        .ftp-edit-wrap .CodeMirror-search-match { background:rgba(255,203,107,.55); border:1px solid rgba(255,203,107,.85); }
        .ftp-edit-wrap .CodeMirror-foldgutter { width:1.1em; }
        .ftp-edit-wrap .CodeMirror-foldgutter-open:after, .ftp-edit-wrap .CodeMirror-foldgutter-folded:after { color:#7a7aa0; }
        .ftp-edit-wrap .CodeMirror-foldmarker { color:#ffcb6b; background:#2a2a44; border-radius:3px; padding:0 4px; font-family:var(--font-mono); text-shadow:none; }
        .ftp-edit-wrap .CodeMirror-dialog { background:#11111a; color:#d6d6e0; border-color:var(--border-color); font-family:var(--font-mono); font-size:.85em; }
        .ftp-edit-wrap .CodeMirror-dialog input { background:#0b0b14; color:#d6d6e0; border:1px solid var(--border-color); }
        #ftp-win.ftp-max { position:fixed !important; inset:0 !important; left:0 !important; top:0 !important; width:auto !important; height:auto !important; max-width:none !important; max-height:none !important; border-radius:0; z-index:100000; }
        .ftp-status { font-size:.8em; color:var(--text-muted); }
        @media (max-width:760px) {
          .ftp-modal .modal { width:98vw; }
          .ftp-grid { grid-template-columns:1fr; grid-template-rows:auto auto; height:auto; }
          .ftp-tree { height:22vh; } .ftp-edit-wrap { height:40vh; }
          /* keep the title clear of the phone status bar / notch */
          .ftp-modal .modal-header { padding-top:calc(10px + env(safe-area-inset-top,0px)); }
          /* ICON-ONLY, compact bottom buttons — text is zeroed, the data-icon shows via ::before */
          .ftp-modal .modal-footer { gap:6px; padding:6px 8px; flex-wrap:wrap; }
          .ftp-modal #ftp-edit-tools { flex-wrap:wrap; gap:6px; }
          .ftp-modal .modal-footer .ef-btn, .ftp-modal .modal-footer .btn { font-size:0; min-width:0; padding:8px 10px; line-height:1; }
          .ftp-modal .modal-footer .ef-btn::before, .ftp-modal .modal-footer .btn::before { content:attr(data-icon); font-size:18px; line-height:1; }
        }`;
        document.head.appendChild(style);

        const overlay = document.createElement('div');
        overlay.id = 'ftp-modal'; overlay.className = 'modal-overlay ftp-modal';
        overlay.innerHTML = `
          <div class="modal" id="ftp-win">
            <div class="ftp-resize-tl" title="Resize"></div>
            <div class="modal-header">
              <h3>Wizard File Editor (FTP)</h3>
              <div class="ftp-dock-btns">
                <button class="ftp-tbtn" id="ftp-dock-toggle" title="Dock to the right">&#8594;</button>
              </div>
              <button class="panel-close" id="ftp-close">&times;</button>
            </div>
            <div class="modal-body">
              <div id="ftp-account">
                <p style="font-size:.82em;color:var(--text-muted);margin:0 0 14px">Connect to your wizard file account (3k.org or 3scapes.org — it follows the realm you're playing on). The password is used for this session only and is never stored.</p>
                <div class="ftp-account-form">
                  <div class="ftp-field"><span class="ftp-lbl">Username</span><input id="ftp-user" type="text" autocomplete="off" spellcheck="false"></div>
                  <div class="ftp-field"><span class="ftp-lbl">Password</span><input id="ftp-pass" type="password" autocomplete="off"></div>
                  <div class="ftp-field"><span class="ftp-lbl"></span><label class="ftp-remember"><input type="checkbox" id="ftp-remember"> Remember name</label><button class="btn btn-primary" id="ftp-connect-btn" style="margin-left:auto">Connect</button></div>
                  <div class="ftp-status" id="ftp-acct-status"></div>
                </div>
              </div>
              <div id="ftp-workspace" style="display:none">
                <div class="ftp-toolbar">
                  <button class="ftp-tbtn" id="ftp-home" title="Home folder">🏠</button>
                  <button class="ftp-tbtn" id="ftp-root" title="Filesystem root (/)">/</button>
                  <button class="ftp-tbtn" id="ftp-refresh" title="Refresh this directory">⟳</button>
                  <span class="ftp-tb-sep"></span>
                  <button class="ftp-tbtn" id="ftp-newfolder" title="New folder">📁</button>
                  <button class="ftp-tbtn" id="ftp-newfile" title="New file">📝</button>
                  <button class="ftp-tbtn" id="ftp-rename" title="Rename/move the checked item (or the open file)">✏️</button>
                  <button class="ftp-tbtn" id="ftp-delete" title="Delete checked items (or the open file) — folders must be empty — Del key">🗑️</button>
                  <span class="ftp-tb-sep"></span>
                  <button class="ftp-tbtn" id="ftp-local-toggle" title="Toggle a local-drive pane (Chrome/Edge)" style="display:none">🖥️</button>
                  <button class="ftp-tbtn" id="ftp-goto" title="Go to a path (e.g. one you can't reach by clicking)">📍</button>
                  <div class="ftp-breadcrumb" id="ftp-breadcrumb"></div>
                </div>
                <div class="ftp-grid">
                  <div class="ftp-local" id="ftp-local" style="display:none">
                    <div class="ftp-pane-head" id="ftp-local-head" title="Local files — click to make this pane active">🖥️ <span id="ftp-local-path" class="ftp-pane-path">Open a local folder…</span><button class="ftp-pick-btn" id="ftp-local-pick" title="Choose a different folder">📂</button></div>
                    <ul class="ftp-list" id="ftp-local-list"></ul>
                    <div class="ftp-pane-foot" style="display:none"><button class="ftp-xfer-btn" id="ftp-local-xfer" title="Tick the checkbox on each local file you want, then click to copy them to the current FTP folder" disabled>Check a box, then copy → FTP</button></div>
                  </div>
                  <div class="ftp-divider" id="ftp-local-divider" style="display:none" title="Drag to resize the local pane"></div>
                  <div class="ftp-tree">
                    <div class="ftp-pane-head" id="ftp-tree-head" title="FTP files — click to make this pane active">☁ FTP</div>
                    <ul class="ftp-list" id="ftp-filelist"></ul>
                    <div class="ftp-pane-foot" style="display:none"><button class="ftp-xfer-btn" id="ftp-tree-xfer" title="Tick the checkbox on each FTP file you want, then click to copy them to your current local folder" disabled>Check a box, then copy ← Local</button></div>
                  </div>
                  <div class="ftp-divider" id="ftp-divider" title="Drag to resize the file pane"></div>
                  <div id="ftp-goto-pop" class="ftp-pop" style="display:none">
                    <h4>Go to path</h4>
                    <div class="form-group">
                      <input id="ftp-goto-input" list="ftp-goto-recent" placeholder="/players/mimic/areas" autocomplete="off" spellcheck="false">
                      <datalist id="ftp-goto-recent"></datalist>
                    </div>
                    <div class="ftp-fav-head">
                      <span>★ Favorites</span>
                      <button class="ef-btn" id="ftp-fav-add" title="Add the path typed above — or your current folder if the box is empty — to favorites">☆ Add</button>
                    </div>
                    <ul class="ftp-fav-list" id="ftp-fav-list"></ul>
                    <div class="ftp-pop-foot">
                      <button class="btn" id="ftp-goto-cancel">Cancel</button>
                      <button class="btn btn-primary" id="ftp-goto-go">Go</button>
                    </div>
                  </div>
                  <div class="ftp-editor">
                    <div class="ftp-editor-head">
                      <span id="ftp-filename">(no file open)</span>
                      <span class="ftp-status" id="ftp-filemeta"></span>
                      <span class="ftp-status" id="ftp-edit-status" style="margin-left:8px"></span>
                      <select id="ftp-outline" class="ftp-outline" style="margin-left:auto" title="Jump to a function"><option value="">Functions…</option></select>
                      <span class="ftp-status" id="ftp-longwarn" style="margin-left:8px" title="jump to next line over 80 chars"></span>
                    </div>
                    <div class="ftp-findbar">
                      <input id="ftp-find" placeholder="find" spellcheck="false">
                      <button class="ef-btn" id="ftp-find-next" title="Find next (Enter)">Find Next</button>
                      <input id="ftp-replace" placeholder="replace with" spellcheck="false">
                      <button class="ef-btn" id="ftp-replace-one" title="Replace the current match">Replace</button>
                      <button class="ef-btn" id="ftp-replace-all" title="Replace every match">Replace All</button>
                    </div>
                    <div class="ftp-edit-wrap">
                      <div class="ftp-gutter" id="ftp-gutter">1</div>
                      <textarea id="ftp-textarea" spellcheck="false" wrap="off"></textarea>
                      <pre class="ftp-preview" id="ftp-preview" style="display:none"></pre>
                    </div>
                    <div class="ftp-cmp-bar" id="ftp-cmp-bar" style="display:none">
                      <span class="ftp-cmp-side" id="ftp-cmp-left"></span>
                      <span class="ftp-cmp-vs">⟷</span>
                      <span class="ftp-cmp-side ftp-cmp-base" id="ftp-cmp-right"></span>
                      <button class="ef-btn" id="ftp-cmp-exit" title="Exit compare">✕ Exit</button>
                    </div>
                    <div class="ftp-merge" id="ftp-merge" style="display:none"></div>
                  </div>
                </div>
              </div>
            </div>
            <div class="modal-footer">
              <div id="ftp-edit-tools" class="ftp-edit-tools" style="display:none">
              <button class="ef-btn" id="ftp-compare" data-icon="⇄" title="Pin the open file, then open another to compare side by side">⇄ Compare</button>
              <button class="ef-btn" id="ftp-preview-btn" data-icon="👁" title="Live preview of the @color:…@ formatting, as it renders in-game">👁 Preview</button>
              <button class="ef-btn" id="ftp-wrap-btn" data-icon="⮐" title="Toggle word wrap">⮐ Wrap</button>
              <button class="ef-btn" id="ftp-max" data-icon="⛶" title="Maximize / restore the window">⛶ Max</button>
              <button class="ef-btn" id="ftp-theme" data-icon="🌓" title="Toggle light/dark editor">☀ Light</button>
              <div class="ftp-foot-settings">
                <button class="ef-btn" id="ftp-settings-btn" data-icon="⚙" title="Editor settings">⚙ Settings</button>
                <div id="ftp-settings-pop" class="ftp-pop" style="display:none">
                  <h4>Editor Settings</h4>
                  <div class="form-group">
                    <label>Font size: <span id="ftp-fontsize-val">13px</span></label>
                    <input type="range" id="ftp-fontsize" min="9" max="24" value="13">
                  </div>
                  <div class="settings-toggle">
                    <span class="settings-toggle-label">Word wrap</span>
                    <label class="settings-toggle-switch"><input type="checkbox" id="ftp-wrap"><span class="settings-toggle-slider"></span></label>
                  </div>
                  <div class="ftp-pop-foot">
                    <span class="ftp-pop-saved" id="ftp-pop-saved">Saved ✓</span>
                    <button class="btn" id="ftp-settings-close">Close</button>
                    <button class="btn btn-primary" id="ftp-settings-save">Save</button>
                  </div>
                </div>
              </div>
              </div>
              <span class="ftp-status" id="ftp-foot" style="margin-right:auto"></span>
              <button class="btn" id="ftp-disconnect" data-icon="🔌" style="display:none">Disconnect</button>
              <button class="btn" id="ftp-cancel" data-icon="✕">Close</button>
              <button class="btn btn-primary" id="ftp-save" data-icon="💾" style="display:none">Save</button>
            </div>
          </div>`;
        document.body.appendChild(overlay);

        overlay.querySelector('#ftp-connect-btn').addEventListener('click', () => this._ftpDoConnect());
        overlay.querySelector('#ftp-pass').addEventListener('keydown', (e) => { if (e.key === 'Enter') this._ftpDoConnect(); });
        overlay.querySelector('#ftp-close').addEventListener('click', () => this._ftpCloseModal());
        overlay.querySelector('#ftp-dock-toggle').addEventListener('click', () => {
            const w = document.getElementById('ftp-win');
            this._ftpSetDock(w && w.classList.contains('ftp-dock') ? 'float' : 'docked-right');
        });
        overlay.querySelector('#ftp-cancel').addEventListener('click', () => this._ftpCloseModal());
        overlay.querySelector('#ftp-disconnect').addEventListener('click', () => this._ftpDisconnect());
        overlay.querySelector('#ftp-save').addEventListener('click', () => this._ftpSave());
        if ('showDirectoryPicker' in window) { const lt = overlay.querySelector('#ftp-local-toggle'); if (lt) lt.style.display = ''; }  // Chrome/Edge only
        overlay.querySelector('#ftp-local-toggle').addEventListener('click', () => this._ftpToggleLocalPane());
        overlay.querySelector('#ftp-local-pick').addEventListener('click', (e) => { e.stopPropagation(); this._localOpenFolder(); });
        overlay.querySelector('#ftp-local-xfer').addEventListener('click', () => this._xferLocalToFtp());
        overlay.querySelector('#ftp-tree-xfer').addEventListener('click', () => this._xferFtpToLocal());
        document.addEventListener('keydown', (e) => {   // Delete / F5 shortcuts, only while the editor is open and not typing
            const ov = document.getElementById('ftp-modal'), win = document.getElementById('ftp-win');
            if (!((ov && ov.classList.contains('open')) || (win && win.classList.contains('ftp-dock')))) return;   // float OR docked
            const t = e.target;
            const typing = t && ((t.closest && t.closest('.CodeMirror')) || t.tagName === 'TEXTAREA' || t.isContentEditable || (t.tagName === 'INPUT' && !['checkbox', 'radio', 'button', 'submit'].includes(t.type)));
            if (typing) return;
            if (e.key === 'F5') { e.preventDefault(); this._activePane === 'local' ? this._localRender() : this._ftpRefresh(); }
            else if (e.key === 'Delete') { e.preventDefault(); this._activePane === 'local' ? this._localDelete() : this._ftpDelete(); }
        });
        overlay.querySelector('.ftp-tree').addEventListener('mousedown', () => this._ftpSetActivePane('ftp'));
        overlay.querySelector('#ftp-local').addEventListener('mousedown', () => this._ftpSetActivePane('local'));
        overlay.querySelector('#ftp-home').addEventListener('click', () => { if (this._activePane === 'local') this._localGoRoot(); else this._ftpOpenDir('.'); });
        overlay.querySelector('#ftp-root').addEventListener('click', () => this._ftpOpenDir('/'));
        overlay.querySelector('#ftp-refresh').addEventListener('click', () => { if (this._activePane === 'local') this._localRender(); else this._ftpRefresh(); });
        overlay.querySelector('#ftp-newfolder').addEventListener('click', () => this._activePane === 'local' ? this._localNewFolder() : this._ftpNewFolder());
        overlay.querySelector('#ftp-newfile').addEventListener('click', () => this._activePane === 'local' ? this._localNewFile() : this._ftpNewFile());
        overlay.querySelector('#ftp-rename').addEventListener('click', () => this._ftpRename());   // routes by active pane internally
        overlay.querySelector('#ftp-delete').addEventListener('click', () => this._activePane === 'local' ? this._localDelete() : this._ftpDelete());
        const gotoBtn = overlay.querySelector('#ftp-goto'), gotoPop = overlay.querySelector('#ftp-goto-pop');
        gotoBtn.addEventListener('click', (e) => { e.stopPropagation(); this._activePane === 'local' ? this._localGoto() : this._ftpShowGoto(); });
        overlay.querySelector('#ftp-goto-go').addEventListener('click', () => this._ftpGotoSubmit());
        overlay.querySelector('#ftp-fav-add').addEventListener('click', () => this._ftpAddFavorite());
        overlay.querySelector('#ftp-goto-cancel').addEventListener('click', () => { gotoPop.style.display = 'none'; });
        overlay.querySelector('#ftp-goto-input').addEventListener('keydown', (e) => { if (e.key === 'Enter') this._ftpGotoSubmit(); else if (e.key === 'Escape') gotoPop.style.display = 'none'; });
        document.addEventListener('mousedown', (e) => { if (gotoPop.style.display !== 'none' && !gotoPop.contains(e.target) && e.target !== gotoBtn) gotoPop.style.display = 'none'; });
        overlay.querySelector('#ftp-wrap-btn').addEventListener('click', () => this._ftpSetWrap(!this._ftpWrap));
        overlay.querySelector('#ftp-longwarn').addEventListener('click', () => this._ftpJumpLongLine());
        overlay.querySelector('#ftp-theme').addEventListener('click', () => this._ftpToggleTheme());
        overlay.querySelector('#ftp-compare').addEventListener('click', () => this._ftpToggleCompare());
        overlay.querySelector('#ftp-cmp-exit').addEventListener('click', () => this._ftpExitCompare());
        overlay.querySelector('#ftp-preview-btn').addEventListener('click', () => this._ftpTogglePreview());
        overlay.querySelector('#ftp-max').addEventListener('click', () => this._ftpToggleMax());
        const outline = overlay.querySelector('#ftp-outline');
        outline.addEventListener('mousedown', () => this._ftpBuildOutline());   // rebuild from current text just before it opens
        outline.addEventListener('change', () => this._ftpOutlineJump());
        const gear = overlay.querySelector('#ftp-settings-btn'), pop = overlay.querySelector('#ftp-settings-pop');
        gear.addEventListener('click', (e) => { e.stopPropagation(); pop.style.display = (pop.style.display === 'none') ? '' : 'none'; });
        document.addEventListener('mousedown', (e) => { if (pop.style.display !== 'none' && !pop.contains(e.target) && e.target !== gear) pop.style.display = 'none'; });
        overlay.querySelector('#ftp-fontsize').addEventListener('input', (e) => this._ftpSetFont(e.target.value));
        overlay.querySelector('#ftp-wrap').addEventListener('change', (e) => this._ftpSetWrap(e.target.checked));
        overlay.querySelector('#ftp-settings-close').addEventListener('click', () => { pop.style.display = 'none'; });
        overlay.querySelector('#ftp-settings-save').addEventListener('click', () => {
            // Settings already persist live; this just confirms (matches the client's Save feel) and closes.
            const s = document.getElementById('ftp-pop-saved'); if (s) { s.classList.add('show'); setTimeout(() => s.classList.remove('show'), 1200); }
            setTimeout(() => { pop.style.display = 'none'; }, 600);
        });
        this._ftpInitFloatDrag(overlay);
        this._ftpInitDivider(overlay);
        try { this._ftpLight = localStorage.getItem('wmt_ftp_light') === '1'; } catch (e) { this._ftpLight = false; }
        try { this._ftpFontSize = Math.max(9, Math.min(24, parseInt(localStorage.getItem('wmt_ftp_fontsize'), 10) || 13)); } catch (e) { this._ftpFontSize = 13; }
        try { this._ftpWrap = localStorage.getItem('wmt_ftp_wrap') === '1'; } catch (e) { this._ftpWrap = false; }
        // Always a floating, movable, resizable window on desktop; full-screen modal on narrow/mobile.
        if (window.matchMedia('(min-width:761px)').matches) overlay.classList.add('ftp-floating');
        this._ftpApplyTheme();
        this._ftpApplyEditorPrefs();
        const ta = overlay.querySelector('#ftp-textarea');
        ta.addEventListener('input', () => { this._ftpSetDirty(true); this._ftpUpdateGutter(); if (this._ftpPreviewOn) this._ftpRenderPreview(); });
        ta.addEventListener('scroll', () => { overlay.querySelector('#ftp-gutter').scrollTop = ta.scrollTop; });
        overlay.querySelector('#ftp-find-next').addEventListener('click', () => this._ftpFindNext());
        overlay.querySelector('#ftp-find').addEventListener('keydown', (e) => {
            if (e.key === 'Enter') { e.preventDefault(); this._ftpFindNext(); }       // find (repeatable); preventDefault stops a stray newline
            else if (e.key === 'Escape') { e.preventDefault(); if (this._ftpCM) this._ftpCM.focus(); }   // jump into the editor at the match
        });
        overlay.querySelector('#ftp-replace-one').addEventListener('click', () => this._ftpReplaceOne());
        overlay.querySelector('#ftp-replace-all').addEventListener('click', () => this._ftpReplaceAll());
        this._ftpLoadCM();   // begin loading CodeMirror in the background; editor upgrades when ready
    }

    // MIP (MUD Interface Protocol) functions
    toggleMip(enabled) {
        if (enabled) {
            this.enableMip();
        } else {
            this.disableMip();
        }
    }

    enableMip() {
        // Generate random 5-digit ID (like TinTin++ 1d10-1 loop)
        this.mipId = '';
        for (let i = 0; i < 5; i++) {
            this.mipId += Math.floor(Math.random() * 10);
        }

        this.mipEnabled = true;

        // Update UI - show status bar if HP bar preference is enabled
        this.updateMipBarVisibility();

        // Tell server to gag MIP lines and parse stats
        this.connection.setMip(true, this.mipId, this.mipDebug);

        // Send MIP registration commands after short delay
        setTimeout(() => {
            this.connection.sendCommand(`3klient ${this.mipId}~~PortalWMT${this.mipVersion}`);
            this.connection.sendCommand('3klient LINEFEED on');
            this.connection.sendCommand('3klient HAA off');
        }, 500);

        if (!this._silentMipEnable) {
            this.appendOutput(`MIP enabled (ID: ${this.mipId}, Client: PortalWMT${this.mipVersion})`, 'system');
        }
        this._silentMipEnable = false;
    }

    disableMip() {
        if (this.mipEnabled) {
            // Send MIP disable command
            this.connection.sendCommand('3klient off');
        }

        // Tell server to stop gagging MIP lines
        this.connection.setMip(false, null);

        this.mipEnabled = false;
        this.mipId = null;
        this.mipReady = false;  // Reset so conditions don't fire on stale data

        // Hide status bar
        document.getElementById('mip-status-bar')?.classList.add('hidden');

        this.appendOutput('MIP disabled', 'system');
    }

    // #mip command - reload/control MIP
    cmdMip(args) {
        const action = (args[0] || 'reload').toLowerCase();

        switch (action) {
            case 'on':
            case 'enable':
                this.enableMip();
                break;
            case 'off':
            case 'disable':
                this.disableMip();
                break;
            case 'reload':
            case 'restart':
            default:
                // Just re-enable - new registration replaces old one
                this.mipEnabled = false;
                this.mipId = null;
                this.enableMip();
                break;
        }
    }

    // Update MIP status bar visibility based on preference
    updateMipBarVisibility() {
        const mipBar = document.getElementById('mip-status-bar');
        if (!mipBar) return;

        // Show bar only if MIP is enabled AND HP bar preference is enabled
        if (this.mipEnabled && this.preferences.mipHpBar !== false) {
            mipBar.classList.remove('hidden');
        } else {
            mipBar.classList.add('hidden');
        }

        // Also update individual element visibility
        this.updateMipElementVisibility();
    }

    // Update visibility of individual MIP elements based on preferences
    updateMipElementVisibility() {
        // Stat bars row (HP/SP/GP bars)
        const statBarsRow = document.querySelector('.mip-row-primary');
        if (statBarsRow) {
            statBarsRow.style.display = this.preferences.mipShowStatBars !== false ? '' : 'none';
        }

        // Guild data lines
        const guildLines = document.querySelectorAll('.mip-guild-line');
        guildLines.forEach(el => {
            el.style.display = this.preferences.mipShowGuild !== false ? '' : 'none';
        });

        // Room name
        const roomEl = document.getElementById('mip-room');
        if (roomEl) {
            roomEl.style.display = this.preferences.mipShowRoom !== false ? '' : 'none';
        }

        // Exits
        const exitsEl = document.getElementById('mip-exits');
        if (exitsEl) {
            exitsEl.style.display = this.preferences.mipShowExits !== false ? '' : 'none';
        }
    }

    // Update UI elements that depend on MIP being enabled
    updateMipDependentUI(mipEnabled) {
        // Hide/show MIP status bar
        const mipBar = document.getElementById('mip-status-bar');
        if (mipBar) {
            if (mipEnabled && this.preferences.mipHpBar !== false) {
                mipBar.classList.remove('hidden');
            } else {
                mipBar.classList.add('hidden');
            }
        }

        // Hide/show ChatMon button and close ChatMon if open
        const chatBtn = document.getElementById('chat-toggle-btn');
        const chatWindow = document.getElementById('chat-window');
        if (chatBtn) {
            chatBtn.style.display = mipEnabled ? '' : 'none';
        }
        if (!mipEnabled && chatWindow && this.chatWindowOpen) {
            this.toggleChatWindow();  // Close ChatMon
        }
    }

    // Toggle MIP debug mode (shows raw MIP data in output)
    toggleMipDebug(enabled) {
        this.mipDebug = enabled;
        this.preferences.mipDebug = enabled;

        // Update server if MIP is currently enabled
        if (this.mipEnabled) {
            this.connection.setMip(true, this.mipId, this.mipDebug);
        }

        // Save preference
        fetch(this.apiUrl('api/preferences.php?action=save'), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ preferences: { mipDebug: enabled } })
        }).catch(e => console.error('Failed to save mipDebug preference:', e));

        this.appendOutput(`MIP debug ${enabled ? 'enabled' : 'disabled'}`, 'system');
    }

    async logout() {
        try {
            await fetch(this.apiUrl('api/auth.php?action=logout'));
            window.location.href = 'index.php';
        } catch (e) {
            console.error('Logout failed:', e);
        }
    }

    async switchCharacter(characterId) {
        if (characterId === window.WMT_CONFIG.characterId) {
            return; // Same character, no switch needed
        }

        try {
            const res = await fetch(this.apiUrl('api/characters.php?action=select'), {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    character_id: characterId,
                    csrf_token: window.WMT_CONFIG.csrfToken
                })
            });
            const data = await res.json();

            if (data.success) {
                // Reload page to load new character's settings
                window.location.reload();
            } else {
                this.appendOutput('Failed to switch character: ' + (data.error || 'Unknown error'), 'error');
                // Reset dropdown to current character
                document.getElementById('character-select').value = window.WMT_CONFIG.characterId;
            }
        } catch (e) {
            console.error('Character switch failed:', e);
            this.appendOutput('Failed to switch character', 'error');
            document.getElementById('character-select').value = window.WMT_CONFIG.characterId;
        }
    }

    // Panel Management
    initPanels() {
        // Initialize panel content based on type
    }

    openPanel(panelType) {
        const panel = document.getElementById('side-panel');
        if (!panel) return;

        // If same panel is already open, close it (toggle behavior)
        if (this.currentPanel === panelType && panel.classList.contains('open')) {
            this.closePanel();
            return;
        }

        this.closePanel();
        panel.classList.add('open');
        this.currentPanel = panelType;

        // Update panel header
        const header = panel.querySelector('.panel-header h3');
        if (header) {
            const titles = {
                'triggers': 'Triggers',
                'aliases': 'Aliases',
                'settings': 'Settings',
                'botcontrol': 'Bot Control'
            };
            header.textContent = titles[panelType] || panelType;
        }

        // Load panel content
        this.loadPanelContent(panelType);
    }

    closePanel() {
        const panel = document.getElementById('side-panel');
        if (panel) {
            panel.classList.remove('open');
        }
        this.currentPanel = null;
    }

    // ==========================================
    // Scripts Sidebar
    // ==========================================

    toggleScriptsSidebar() {
        const sidebar = document.getElementById('scripts-sidebar');
        if (sidebar?.classList.contains('open')) {
            this.closeScriptsSidebar();
        } else {
            this.openScriptsSidebar();
        }
    }

    openScriptsSidebar() {
        const sidebar = document.getElementById('scripts-sidebar');
        if (sidebar) {
            sidebar.classList.add('open');
            this.renderScriptsSidebar();
        }
    }

    closeScriptsSidebar() {
        const sidebar = document.getElementById('scripts-sidebar');
        if (sidebar) {
            sidebar.classList.remove('open');
        }
    }

    initSidebarResize() {
        const sidebar = document.getElementById('scripts-sidebar');
        const handle = sidebar?.querySelector('.scripts-resize-handle');
        if (!handle) return;

        let isResizing = false;
        let startX, startWidth;

        handle.addEventListener('mousedown', (e) => {
            isResizing = true;
            startX = e.clientX;
            startWidth = sidebar.offsetWidth;
            handle.classList.add('dragging');
            document.body.style.cursor = 'ew-resize';
            document.body.style.userSelect = 'none';
            e.preventDefault();
        });

        document.addEventListener('mousemove', (e) => {
            if (!isResizing) return;
            const diff = startX - e.clientX;
            const newWidth = Math.min(Math.max(startWidth + diff, 200), 600);
            sidebar.style.width = newWidth + 'px';
        });

        document.addEventListener('mouseup', () => {
            if (isResizing) {
                isResizing = false;
                handle.classList.remove('dragging');
                document.body.style.cursor = '';
                document.body.style.userSelect = '';
            }
        });
    }

    // Real, visible resize divider for docked ChatMon (replaces the invisible
    // native resize grip). One handle; CSS positions it on the inner edge per
    // dock class. Width for side-dock, height for top-dock; persisted in
    // localStorage (per-browser, like the FTP editor geometry). 2026-06-13.
    _ensureChatResizeHandle() {
        const chatWindow = document.getElementById('chat-window');
        if (!chatWindow || chatWindow.querySelector('.chat-dock-resize')) return;
        const handle = document.createElement('div');
        handle.className = 'chat-dock-resize';
        chatWindow.appendChild(handle);

        let resizing = false, axis = 'x', start = 0, startW = 0, startH = 0;
        handle.addEventListener('mousedown', (e) => {
            axis = (this.chatWindowMode === 'docked') ? 'y' : 'x';   // top-dock=height, side-dock=width
            resizing = true;
            start = (axis === 'x') ? e.clientX : e.clientY;
            startW = chatWindow.offsetWidth;
            startH = chatWindow.offsetHeight;
            handle.classList.add('dragging');
            document.body.style.cursor = (axis === 'x') ? 'ew-resize' : 'ns-resize';
            document.body.style.userSelect = 'none';
            e.preventDefault();
        });
        document.addEventListener('mousemove', (e) => {
            if (!resizing) return;
            if (axis === 'x') {
                // docked-right: handle on LEFT edge → drag left widens (dir -1).
                // docked-left: handle on RIGHT edge → drag right widens (dir +1).
                const dir = (this.chatWindowMode === 'docked-right') ? -1 : 1;
                const w = Math.min(Math.max(startW + dir * (e.clientX - start), 250), Math.round(window.innerWidth * 0.7));
                chatWindow.style.width = w + 'px';
            } else {
                const h = Math.min(Math.max(startH + (e.clientY - start), 100), Math.round(window.innerHeight * 0.7));
                chatWindow.style.height = h + 'px';
            }
        });
        document.addEventListener('mouseup', () => {
            if (!resizing) return;
            resizing = false;
            handle.classList.remove('dragging');
            document.body.style.cursor = '';
            document.body.style.userSelect = '';
            if (axis === 'x') localStorage.setItem('wmt_chat_dock_w', String(chatWindow.offsetWidth));
            else localStorage.setItem('wmt_chat_dock_h', String(chatWindow.offsetHeight));
        });
    }

    renderScriptsSidebar() {
        const content = document.getElementById('scripts-sidebar-content');
        if (!content) return;

        let html = '';

        // Add buttons at top (paired: Trigger/Alias, Gag/Highlight, Substitute/Ticker)
        html += `
            <div class="sidebar-add-buttons">
                <button class="btn btn-sm btn-secondary" onclick="wmtClient.openTriggerModal()">+ Trigger</button>
                <button class="btn btn-sm btn-secondary" onclick="wmtClient.openAliasModal()">+ Alias</button>
                <button class="btn btn-sm btn-secondary" onclick="wmtClient.openGagModal()">+ Gag</button>
                <button class="btn btn-sm btn-secondary" onclick="wmtClient.openHighlightModal()">+ Highlight</button>
                <button class="btn btn-sm btn-secondary" onclick="wmtClient.openSubstituteModal()">+ Substitute</button>
                <button class="btn btn-sm btn-secondary" onclick="wmtClient.openTickerModal()">+ Ticker</button>
            </div>
        `;

        // Search filter: substring, case-insensitive, over name/pattern/command text.
        // A class whose NAME matches shows all its items; otherwise only matching
        // items are shown, matching classes auto-expand, empty ones are hidden.
        const filter = (this._scriptsFilter || '').toLowerCase();
        const filtering = filter.length > 0;
        let matchTotal = 0;

        // Render each class
        this.classes.forEach(cls => {
            let classTrigs = this.triggers.filter(t => t.class === cls.id);
            let classAliases = this.aliases.filter(a => a.class === cls.id);
            let classTickers = this.tickers.filter(t => t.class === cls.id);
            const classNameHit = filtering && (cls.name || '').toLowerCase().includes(filter);
            if (filtering && !classNameHit) {
                classTrigs = classTrigs.filter(t => this._scriptItemMatches('trigger', t, filter));
                classAliases = classAliases.filter(a => this._scriptItemMatches('alias', a, filter));
                classTickers = classTickers.filter(t => this._scriptItemMatches('ticker', t, filter));
            }
            const itemCount = classTrigs.length + classAliases.length + classTickers.length;
            if (filtering && itemCount === 0 && !classNameHit) return;
            if (filtering) matchTotal += itemCount;
            const isEnabled = cls.enabled !== false;
            const isExpanded = filtering ? true : cls._expanded === true; // Default to collapsed

            html += `
                <div class="class-section ${isEnabled ? '' : 'disabled'} ${isExpanded ? 'expanded' : ''}" data-class-id="${cls.id}">
                    <div class="class-header" onclick="wmtClient.toggleClassExpand('${cls.id}')">
                        <span class="class-expand">▶</span>
                        <span class="class-name">${this.escapeHtml(cls.name)}</span>
                        <span class="class-count">${itemCount}</span>
                        <div class="class-toggle ${isEnabled ? 'enabled' : ''}" onclick="event.stopPropagation(); wmtClient.toggleClassEnabled('${cls.id}')"></div>
                        <div class="class-actions">
                            <button onclick="event.stopPropagation(); wmtClient.editClass('${cls.id}')" title="Rename">✎</button>
                            <button onclick="event.stopPropagation(); wmtClient.confirmDeleteClass('${cls.id}')" title="Delete">×</button>
                        </div>
                    </div>
                    <div class="class-items">
                        ${this.renderClassItems(classTrigs, classAliases, classTickers)}
                    </div>
                </div>
            `;
        });

        // Render unassigned items (including orphans whose class was deleted)
        const classIds = new Set(this.classes.map(c => c.id));
        const isUnassigned = item => !item.class || !classIds.has(item.class);
        let unassignedTrigs = this.triggers.filter(isUnassigned);
        let unassignedAliases = this.aliases.filter(isUnassigned);
        let unassignedTickers = this.tickers.filter(isUnassigned);
        if (filtering) {
            unassignedTrigs = unassignedTrigs.filter(t => this._scriptItemMatches('trigger', t, filter));
            unassignedAliases = unassignedAliases.filter(a => this._scriptItemMatches('alias', a, filter));
            unassignedTickers = unassignedTickers.filter(t => this._scriptItemMatches('ticker', t, filter));
            matchTotal += unassignedTrigs.length + unassignedAliases.length + unassignedTickers.length;
        }

        if (unassignedTrigs.length > 0 || unassignedAliases.length > 0 || unassignedTickers.length > 0) {
            html += `
                <div class="unassigned-section" data-drop-class="">
                    <div class="unassigned-header">Unassigned (${unassignedTrigs.length + unassignedAliases.length + unassignedTickers.length})</div>
                    ${this.renderClassItems(unassignedTrigs, unassignedAliases, unassignedTickers)}
                </div>
            `;
        } else if (this.classes.length > 0 && !filtering) {
            // Always show unassigned as a drop target when classes exist
            html += `
                <div class="unassigned-section" data-drop-class="">
                    <div class="unassigned-header">Unassigned</div>
                </div>
            `;
        }

        // Search result count / no-match state
        const countEl = document.getElementById('scripts-search-count');
        if (countEl) countEl.textContent = filtering ? `${matchTotal} match${matchTotal === 1 ? '' : 'es'}` : '';
        if (filtering && matchTotal === 0) {
            html += `
                <div class="empty-state" style="padding: 20px;">
                    <p>No matches for “${this.escapeHtml(this._scriptsFilter)}”.</p>
                </div>
            `;
        }

        // Empty state
        if (!filtering && this.classes.length === 0 && unassignedTrigs.length === 0 && unassignedAliases.length === 0 && unassignedTickers.length === 0) {
            html += `
                <div class="empty-state" style="padding: 20px;">
                    <p>No scripts yet.</p>
                    <p style="font-size: 0.85em;">Create triggers and aliases to automate your MUD experience.</p>
                </div>
            `;
        }

        content.innerHTML = html;
        this.setupSidebarDragDrop(content);
    }

    // Items grouped by type (Triggers, Gags, Highlights, Substitutes, Aliases,
    // Tickers) and sorted alphabetically within each group (2026-10-14 — locrian:
    // "if i expand a class it has loads of things in there"). Sidebar order is
    // display only; trigger execution order is priority, unaffected.
    renderClassItems(triggers, aliases, tickers = []) {
        const byName = (a, b) => String(a).localeCompare(String(b), undefined, { sensitivity: 'base', numeric: true });
        const groups = { trigger: [], gag: [], highlight: [], substitute: [] };
        triggers.forEach(t => (groups[this.getTriggerType(t)] || groups.trigger).push(t));
        const trigName = t => t.name || t.pattern || '';
        const order = [
            ['Triggers',    groups.trigger,    trigName,                   t => this.renderTriggerItem(t)],
            ['Gags',        groups.gag,        trigName,                   t => this.renderTriggerItem(t)],
            ['Highlights',  groups.highlight,  trigName,                   t => this.renderTriggerItem(t)],
            ['Substitutes', groups.substitute, trigName,                   t => this.renderTriggerItem(t)],
            ['Aliases',     aliases,           a => a.pattern || '',       a => this.renderAliasItem(a)],
            ['Tickers',     tickers,           t => t.name || t.command || '', t => this.renderTickerItem(t)],
        ];
        let html = '';
        for (const [label, list, keyOf, render] of order) {
            if (!list || list.length === 0) continue;
            const sorted = list.slice().sort((x, y) => byName(keyOf(x), keyOf(y)));
            html += `<div class="script-group-label">${label} <span>${sorted.length}</span></div>`;
            html += sorted.map(render).join('');
        }
        return html;
    }

    renderTriggerItem(t) {
        const isEnabled = t.enabled !== false;
        const triggerType = this.getTriggerType(t);
        const iconMap = { gag: 'G', highlight: 'H', substitute: 'S', trigger: 'T' };
        const icon = iconMap[triggerType] || 'T';
        return `
                <div class="script-item ${isEnabled ? '' : 'disabled'}" draggable="true" data-type="trigger" data-id="${t.id}">
                    <span class="script-item-icon ${triggerType}">${icon}</span>
                    <span class="script-item-name" onclick="wmtClient.editTriggerById('${t.id}')" title="${this.escapeHtml(t.pattern)}">${this._highlightMatch(t.name || t.pattern)}</span>
                    <div class="script-item-toggle ${isEnabled ? 'enabled' : ''}" onclick="wmtClient.toggleTriggerById('${t.id}')"></div>
                    <div class="script-item-actions">
                        <button onclick="wmtClient.deleteTriggerById('${t.id}')" title="Delete">×</button>
                    </div>
                </div>
            `;
    }

    renderAliasItem(a) {
        const isEnabled = a.enabled !== false;
        return `
                <div class="script-item ${isEnabled ? '' : 'disabled'}" draggable="true" data-type="alias" data-id="${a.id}">
                    <span class="script-item-icon alias">A</span>
                    <span class="script-item-name" onclick="wmtClient.editAliasById('${a.id}')" title="${this.escapeHtml(a.replacement)}">${this._highlightMatch(a.pattern)}</span>
                    <div class="script-item-toggle ${isEnabled ? 'enabled' : ''}" onclick="wmtClient.toggleAliasById('${a.id}')"></div>
                    <div class="script-item-actions">
                        <button onclick="wmtClient.deleteAliasById('${a.id}')" title="Delete">×</button>
                    </div>
                </div>
            `;
    }

    renderTickerItem(t) {
        const isEnabled = t.enabled !== false;
        return `
                <div class="script-item ${isEnabled ? '' : 'disabled'}" draggable="true" data-type="ticker" data-id="${t.id}">
                    <span class="script-item-icon ticker">K</span>
                    <span class="script-item-name" onclick="wmtClient.editTickerById('${t.id}')" title="${this.escapeHtml(t.command)} (${t.interval}s)">${this._highlightMatch(t.name || t.command)}</span>
                    <div class="script-item-toggle ${isEnabled ? 'enabled' : ''}" onclick="wmtClient.toggleTickerEnabled('${t.id}')"></div>
                    <div class="script-item-actions">
                        <button onclick="wmtClient.deleteTickerById('${t.id}')" title="Delete">×</button>
                    </div>
                </div>
            `;
    }

    // Text the sidebar search looks through for one item.
    _scriptItemText(kind, item) {
        if (kind === 'alias') return [item.name, item.pattern, item.replacement];
        if (kind === 'ticker') return [item.name, item.command];
        const acts = (item.actions || []).map(a => a.command || a.replacement || a.message || a.text || '');
        return [item.name, item.pattern, ...acts];
    }

    _scriptItemMatches(kind, item, filterLower) {
        return this._scriptItemText(kind, item).some(s => s && String(s).toLowerCase().includes(filterLower));
    }

    // Escaped display text with the current search term wrapped in <mark>.
    _highlightMatch(text) {
        const s = String(text ?? '');
        const f = this._scriptsFilter || '';
        if (!f) return this.escapeHtml(s);
        const lower = s.toLowerCase(), fl = f.toLowerCase();
        let out = '', i = 0, j;
        while ((j = lower.indexOf(fl, i)) !== -1) {
            out += this.escapeHtml(s.slice(i, j)) + '<mark>' + this.escapeHtml(s.slice(j, j + f.length)) + '</mark>';
            i = j + f.length;
        }
        return out + this.escapeHtml(s.slice(i));
    }

    // Determine the type of trigger for icon display
    getTriggerType(trigger) {
        if (!trigger.actions || trigger.actions.length === 0) return 'trigger';

        // Check what actions the trigger has
        const hasGag = trigger.actions.some(a => a.type === 'gag');
        const hasHighlight = trigger.actions.some(a => a.type === 'highlight');
        const hasSubstitute = trigger.actions.some(a => a.type === 'substitute');
        // "Complex" actions that make this a full trigger (not a simple gag/highlight/substitute)
        const hasComplexAction = trigger.actions.some(a =>
            a.type === 'command' || a.type === 'discord' || a.type === 'chatmon' || a.type === 'sound'
        );

        // If only gag action, it's a gag
        if (hasGag && !hasHighlight && !hasSubstitute && !hasComplexAction) return 'gag';
        // If only highlight action, it's a highlight
        if (hasHighlight && !hasGag && !hasSubstitute && !hasComplexAction) return 'highlight';
        // If only substitute action, it's a substitute
        if (hasSubstitute && !hasGag && !hasHighlight && !hasComplexAction) return 'substitute';
        // Otherwise it's a regular trigger
        return 'trigger';
    }

    // Set up drag-and-drop for script items → classes (event delegation, attached once)
    setupSidebarDragDrop(content) {
        if (content._dragDropSetup) return;
        content._dragDropSetup = true;

        content.addEventListener('dragstart', (e) => {
            const item = e.target.closest('.script-item');
            if (!item) return;
            const type = item.dataset.type;
            const id = item.dataset.id;
            if (!type || !id) return;
            e.dataTransfer.setData('application/x-script-item', JSON.stringify({ type, id }));
            e.dataTransfer.effectAllowed = 'move';
            item.classList.add('dragging');
        });

        content.addEventListener('dragend', (e) => {
            const item = e.target.closest('.script-item');
            if (item) item.classList.remove('dragging');
            content.querySelectorAll('.drag-over').forEach(el => el.classList.remove('drag-over'));
        });

        content.addEventListener('dragover', (e) => {
            // Only accept script-item drags (not file drags from the settings panel)
            if (!e.dataTransfer.types.includes('application/x-script-item')) return;
            e.preventDefault();
            e.dataTransfer.dropEffect = 'move';

            // Clear previous highlights
            content.querySelectorAll('.drag-over').forEach(el => el.classList.remove('drag-over'));

            // Highlight class header or unassigned section
            const classHeader = e.target.closest('.class-header');
            const classItems = e.target.closest('.class-items');
            const unassigned = e.target.closest('.unassigned-section');

            if (classHeader) {
                classHeader.classList.add('drag-over');
            } else if (classItems) {
                // Highlight the parent class-header when hovering over items area
                const classSection = classItems.closest('.class-section');
                const header = classSection?.querySelector('.class-header');
                if (header) header.classList.add('drag-over');
            } else if (unassigned) {
                unassigned.classList.add('drag-over');
            }
        });

        content.addEventListener('dragleave', (e) => {
            if (!content.contains(e.relatedTarget)) {
                content.querySelectorAll('.drag-over').forEach(el => el.classList.remove('drag-over'));
            }
        });

        content.addEventListener('drop', async (e) => {
            e.preventDefault();
            content.querySelectorAll('.drag-over').forEach(el => el.classList.remove('drag-over'));

            const raw = e.dataTransfer.getData('application/x-script-item');
            if (!raw) return;

            let type, id;
            try { ({ type, id } = JSON.parse(raw)); } catch { return; }

            // Determine target class
            const classHeader = e.target.closest('.class-header');
            const classItems = e.target.closest('.class-items');
            const classSection = classHeader?.closest('.class-section') || classItems?.closest('.class-section');
            const unassigned = e.target.closest('.unassigned-section');

            let targetClassId = null;
            if (classSection) {
                targetClassId = classSection.dataset.classId || null;
            } else if (unassigned) {
                targetClassId = null; // Move to unassigned
            } else {
                return; // Dropped on empty space, do nothing
            }

            await this.moveItemToClass(type, id, targetClassId);
        });
    }

    // Move a trigger/alias/ticker to a different class (or unassigned)
    async moveItemToClass(type, id, classId) {
        let item, saveMethod;
        if (type === 'trigger') {
            item = this.triggers.find(t => t.id === id);
            saveMethod = () => this.saveTriggers();
        } else if (type === 'alias') {
            item = this.aliases.find(a => a.id === id);
            saveMethod = () => this.saveAliases();
        } else if (type === 'ticker') {
            item = this.tickers.find(t => t.id === id);
            saveMethod = () => this.saveTickers();
        }

        if (!item) return;

        // Don't save if already in the target class
        const currentClass = item.class || null;
        if (currentClass === classId) return;

        item.class = classId;
        await saveMethod();
        this.sendFilteredTriggersAndAliases();

        const className = classId ? (this.classes.find(c => c.id === classId)?.name || 'Unknown') : 'Unassigned';
        const itemName = item.name || item.pattern || item.command || id;
        this.appendOutput(`Moved ${type} "${itemName}" → ${className}`, 'system');
        this.renderScriptsSidebar();
    }

    toggleClassExpand(classId) {
        const cls = this.classes.find(c => c.id === classId);
        if (cls) {
            cls._expanded = cls._expanded === false ? true : false;
            this.renderScriptsSidebar();
        }
    }

    async toggleClassEnabled(classId) {
        const cls = this.classes.find(c => c.id === classId);
        if (cls) {
            const newState = cls.enabled === false ? true : false;
            await this.setClassEnabled(classId, newState);
            this.renderScriptsSidebar();
        }
    }

    promptAddClass() {
        const name = prompt('Enter class name:');
        if (name && name.trim()) {
            this.createClass(name.trim());
        }
    }

    editClass(classId) {
        const cls = this.classes.find(c => c.id === classId);
        if (!cls) return;

        const newName = prompt('Rename class:', cls.name);
        if (newName && newName.trim() && newName.trim() !== cls.name) {
            this.renameClass(classId, newName.trim());
        }
    }

    async renameClass(classId, newName) {
        try {
            const res = await fetch(this.apiUrl('api/classes.php?action=update'), {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ class_id: classId, name: newName })
            });
            const data = await res.json();
            if (data.success) {
                const cls = this.classes.find(c => c.id === classId);
                if (cls) cls.name = newName;
                this.renderScriptsSidebar();
                this.appendOutput(`Class renamed to: ${newName}`, 'system');
            } else {
                alert(data.error || 'Failed to rename class');
            }
        } catch (e) {
            alert('Failed to rename class');
        }
    }

    async confirmDeleteClass(classId) {
        const cls = this.classes.find(c => c.id === classId);
        if (!cls) return;

        if (confirm(`Delete class "${cls.name}"? Items in this class will become unassigned.`)) {
            await this.deleteClass(classId, false);
        }
    }

    // Edit/toggle/delete by ID (for sidebar)
    editTriggerById(id) {
        const index = this.triggers.findIndex(t => t.id === id);
        if (index >= 0) {
            const trigger = this.triggers[index];
            const type = this.getTriggerType(trigger);

            // Route to appropriate modal based on type
            if (type === 'gag') {
                this.openGagModal(index);
            } else if (type === 'highlight') {
                this.openHighlightModal(index);
            } else if (type === 'substitute') {
                this.openSubstituteModal(index);
            } else {
                this.openTriggerModal(index);
            }
        }
    }

    async toggleTriggerById(id) {
        const index = this.triggers.findIndex(t => t.id === id);
        if (index >= 0) {
            this.triggers[index].enabled = !this.triggers[index].enabled;
            await this.saveTriggers();
            this.renderScriptsSidebar();
        }
    }

    async deleteTriggerById(id) {
        if (!confirm('Delete this trigger?')) return;
        const index = this.triggers.findIndex(t => t.id === id);
        if (index >= 0) {
            this._noteRemoved('triggers', [this.triggers[index]]);
            this.triggers.splice(index, 1);
            await this.saveTriggers();
            this.renderScriptsSidebar();
        }
    }

    editAliasById(id) {
        const index = this.aliases.findIndex(a => a.id === id);
        if (index >= 0) {
            this.openAliasModal(index);
        }
    }

    async toggleAliasById(id) {
        const index = this.aliases.findIndex(a => a.id === id);
        if (index >= 0) {
            this.aliases[index].enabled = !this.aliases[index].enabled;
            await this.saveAliases();
            this.renderScriptsSidebar();
        }
    }

    async deleteAliasById(id) {
        if (!confirm('Delete this alias?')) return;
        const index = this.aliases.findIndex(a => a.id === id);
        if (index >= 0) {
            this._noteRemoved('aliases', [this.aliases[index]]);
            this.aliases.splice(index, 1);
            await this.saveAliases();
            this.renderScriptsSidebar();
        }
    }

    loadPanelContent(panelType) {
        const content = document.getElementById('panel-content');
        if (!content) return;

        switch (panelType) {
            case 'triggers':
                content.innerHTML = this.renderTriggersPanel();
                this.bindTriggersEvents();
                break;

            case 'aliases':
                content.innerHTML = this.renderAliasesPanel();
                this.bindAliasesEvents();
                break;

            case 'settings':
                content.innerHTML = this.renderSettingsPanel();
                this.bindSettingsEvents();
                break;

            case 'botcontrol':
                content.innerHTML = this.renderBotPanel();
                this.bindBotEvents();
                break;
        }
    }

    // Triggers Panel
    renderTriggersPanel() {
        let html = `
            <button class="btn btn-primary" id="add-trigger-btn" style="width:100%;margin-bottom:15px;">
                + Add Trigger
            </button>
        `;

        if (this.triggers.length === 0) {
            html += `
                <div class="empty-state">
                    <p>No triggers configured.</p>
                    <p>Triggers automatically respond to text from the MUD.</p>
                </div>
            `;
        } else {
            html += '<ul class="item-list">';
            this.triggers.forEach((trigger, index) => {
                const matchLabels = {
                    'regex': '<span style="color:#ffaa00;font-size:0.8em;">[regex]</span>',
                    'tintin': '<span style="color:#ff88ff;font-size:0.8em;">[tt++]</span>',
                    'exact': '<span style="color:#6699ff;font-size:0.8em;">[exact]</span>',
                    'startsWith': '<span style="color:#6699ff;font-size:0.8em;">[starts]</span>',
                    'endsWith': '<span style="color:#6699ff;font-size:0.8em;">[ends]</span>'
                };
                const matchLabel = matchLabels[trigger.matchType] || '';
                const className = this.getClassName(trigger.class);
                const classLabel = className ? `<span style="color:#88cc88;font-size:0.8em;">[${this.escapeHtml(className)}]</span>` : '';
                const classDisabled = trigger.class && !this.isClassEnabled(trigger.class);
                const disabledClass = (trigger.enabled === false || classDisabled) ? 'disabled' : '';
                html += `
                    <li class="${disabledClass}" data-index="${index}">
                        <div class="item-info">
                            <div class="item-name">${this.escapeHtml(trigger.name || 'Unnamed Trigger')} ${matchLabel} ${classLabel}</div>
                            <div class="item-pattern">${this.escapeHtml(trigger.pattern)}</div>
                        </div>
                        <div class="item-actions">
                            <button class="edit-trigger" data-index="${index}">Edit</button>
                            <button class="toggle-trigger" data-index="${index}">
                                ${trigger.enabled === false ? 'Enable' : 'Disable'}
                            </button>
                            <button class="delete delete-trigger" data-index="${index}">Delete</button>
                        </div>
                    </li>
                `;
            });
            html += '</ul>';
        }

        return html;
    }

    bindTriggersEvents() {
        document.getElementById('add-trigger-btn')?.addEventListener('click', () => this.openTriggerModal());

        document.querySelectorAll('.edit-trigger').forEach(btn => {
            btn.addEventListener('click', () => {
                const index = parseInt(btn.dataset.index);
                this.openTriggerModal(index);
            });
        });

        document.querySelectorAll('.toggle-trigger').forEach(btn => {
            btn.addEventListener('click', () => {
                const index = parseInt(btn.dataset.index);
                this.toggleTrigger(index);
            });
        });

        document.querySelectorAll('.delete-trigger').forEach(btn => {
            btn.addEventListener('click', () => {
                const index = parseInt(btn.dataset.index);
                this.deleteTrigger(index);
            });
        });
    }

    // Helper to render class options for dropdowns
    renderClassOptions(selectedClassId = null) {
        let options = '<option value="">No Class</option>';
        this.classes.forEach(cls => {
            const selected = cls.id === selectedClassId ? 'selected' : '';
            const disabled = cls.enabled === false ? ' (disabled)' : '';
            options += `<option value="${cls.id}" ${selected}>${this.escapeHtml(cls.name)}${disabled}</option>`;
        });
        // Sentinel handled by _onClassSelectChange (bound once in bindEvents): opens
        // an inline "name + Create" row and creates the class without leaving the
        // modal. The select never KEEPS this value — see _onClassSelectChange.
        options += '<option value="__new__">+ New class…</option>';
        return options;
    }

    // "+ New class…" chosen in any entity modal's class dropdown (trigger / alias /
    // ticker / gag / highlight / substitute all render via renderClassOptions).
    // The select is snapped straight back to its previous choice so a modal save
    // during the flow can never persist "__new__" as a class id; the real class is
    // selected once createClass() has persisted it.
    _onClassSelectChange(e) {
        const select = e.target;
        if (!(select instanceof HTMLSelectElement) || !/-class$/.test(select.id)) return;
        if (select.value !== '__new__') { select.dataset.prevValue = select.value; return; }
        const previous = select.dataset.prevValue ?? '';
        select.value = previous;
        this._openInlineNewClass(select, previous);
    }

    _openInlineNewClass(select, previousValue) {
        const group = select.parentElement;
        if (!group) return;
        group.querySelectorAll('.new-class-row').forEach(r => r.remove());   // stale row from an earlier open
        const row = document.createElement('div');
        row.className = 'new-class-row';
        row.style.cssText = 'display:flex;gap:6px;margin-top:6px;align-items:center';
        row.innerHTML =
            '<input type="text" maxlength="50" placeholder="New class name" style="flex:1;margin:0">' +
            '<button type="button" class="btn btn-primary ncr-create" style="padding:4px 10px">Create</button>' +
            '<button type="button" class="btn btn-secondary ncr-cancel" style="padding:4px 10px">Cancel</button>';
        select.insertAdjacentElement('afterend', row);
        const input = row.querySelector('input');
        const createBtn = row.querySelector('.ncr-create');
        const cancel = () => { select.value = previousValue; row.remove(); };
        const create = async () => {
            const name = input.value.trim();
            if (!name) { input.focus(); return; }
            // Same rules as api/classes.php create: non-empty, ≤50, unique (case-insensitive).
            let cls = this.classes.find(c => c.name.toLowerCase() === name.toLowerCase());
            if (cls) {
                this.appendOutput(`Class "${cls.name}" already exists — selected it.`, 'system');
            } else {
                createBtn.disabled = true;
                cls = await this.createClass(name);          // persists + pushes to this.classes
                createBtn.disabled = false;
                if (!cls) { input.focus(); return; }          // createClass already printed the error
            }
            select.innerHTML = this.renderClassOptions(cls.id);
            select.dataset.prevValue = cls.id;
            row.remove();
        };
        createBtn.addEventListener('click', create);
        row.querySelector('.ncr-cancel').addEventListener('click', cancel);
        input.addEventListener('keydown', (ev) => {
            if (ev.key === 'Enter') { ev.preventDefault(); ev.stopPropagation(); create(); }
            else if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); cancel(); }
        });
        input.focus();
    }

    // Get class name by ID
    getClassName(classId) {
        if (!classId) return null;
        const cls = this.classes.find(c => c.id === classId);
        return cls ? cls.name : null;
    }

    // Check if a class is enabled
    isClassEnabled(classId) {
        if (!classId) return true; // No class = always enabled
        const cls = this.classes.find(c => c.id === classId);
        return cls ? cls.enabled !== false : true;
    }

    openTriggerModal(index = null) {
        const trigger = index !== null ? this.triggers[index] : null;
        this.editingItem = index;

        const modal = document.getElementById('trigger-modal');
        if (!modal) return;

        // Populate form
        document.getElementById('trigger-name').value = trigger?.name || '';
        document.getElementById('trigger-pattern').value = trigger?.pattern || '';
        // "Capture following lines" = server-side indent-continuation block
        // (blockStart set, no blockEnd). See processBlockTriggers in server.js.
        const captureBox = document.getElementById('trigger-capture-block');
        if (captureBox) captureBox.checked = !!(trigger?.blockStart && !trigger?.blockEnd);

        // Populate class dropdown
        const classSelect = document.getElementById('trigger-class');
        if (classSelect) {
            classSelect.innerHTML = this.renderClassOptions(trigger?.class);
        }

        // Populate actions
        const actionsContainer = document.getElementById('trigger-actions');
        actionsContainer.innerHTML = '';

        if (trigger?.actions?.length) {
            trigger.actions.forEach(action => {
                this.addTriggerAction(action);
            });
        } else {
            this.addTriggerAction();
        }

        // Show duplicate button only when editing an existing trigger
        const dupBtn = document.getElementById('trigger-duplicate-btn');
        if (dupBtn) dupBtn.style.display = index !== null ? '' : 'none';
        this._setModalDeleteVisible('trigger', index !== null);

        modal.classList.add('open');
    }

    duplicateTrigger() {
        // Read current trigger being edited
        const source = this.editingItem !== null ? this.triggers[this.editingItem] : null;
        if (!source) return;

        // Deep clone and give new ID
        const clone = JSON.parse(JSON.stringify(source));
        clone.id = this.generateId();
        clone.name = (clone.name || clone.pattern) + ' (copy)';

        // Add to triggers list
        this.triggers.push(clone);
        this.saveTriggers();
        this.renderScriptsSidebar();

        // Open the clone for editing
        const newIndex = this.triggers.length - 1;
        this.closeModal();
        this.openTriggerModal(newIndex);
        this.appendOutput(`Trigger duplicated: ${clone.name}`, 'system');
    }

    addTriggerAction(action = null) {
        const container = document.getElementById('trigger-actions');
        const div = document.createElement('div');
        div.className = 'action-item';
        const actionType = action?.type || 'command';
        const value = this.escapeHtml(action?.command || action?.replacement || '');
        const webhookUrl = this.escapeHtml(action?.webhookUrl || '');
        const discordMessage = this.escapeHtml(action?.type === 'discord' ? (action?.message || '') : '');
        const chatmonMessage = this.escapeHtml(action?.type === 'chatmon' ? (action?.message || '') : '');
        const soundType = action?.sound || 'classic';
        const fgColor = action?.fgColor || action?.color || '#ffff00';
        const bgColor = action?.bgColor || '';

        // Build the input fields HTML based on action type
        const buildInputFields = (type, val, webhook, discMsg, chatMsg, fg, bg, sound) => {
            if (type === 'command') {
                return `<textarea class="action-value" placeholder="Command(s) - use semicolons or newlines to separate" rows="2">${val}</textarea>`;
            } else if (type === 'discord') {
                return `
                    <div class="discord-fields">
                        <input type="text" class="action-webhook" placeholder="Discord Webhook URL" value="${webhook}">
                        <input type="text" class="action-message" placeholder="Message (use %1, %2, $var)" value="${discMsg}">
                    </div>
                `;
            } else if (type === 'chatmon') {
                return `<input type="text" class="action-chatmon-msg" placeholder="Message (use %1, %2, $var)" value="${chatMsg}">`;
            } else if (type === 'highlight') {
                return `
                    <div class="highlight-fields">
                        <div class="highlight-colors">
                            <label>Text: <input type="color" class="action-fg-color" value="${fg || '#ffff00'}"></label>
                            <label class="bg-color-label">
                                <input type="checkbox" class="action-bg-enabled">
                                BG: <input type="color" class="action-bg-color" value="${bg || '#000000'}">
                            </label>
                        </div>
                        <div class="highlight-styles">
                            <label><input type="checkbox" class="action-hl-blink"> Blink</label>
                            <label><input type="checkbox" class="action-hl-underline"> Underline</label>
                        </div>
                    </div>
                `;
            } else if (type === 'gag') {
                return `<span class="gag-note">Line will be hidden</span>`;
            } else if (type === 'sound') {
                return `
                    <select class="action-sound">
                        <option value="classic" ${sound === 'classic' ? 'selected' : ''}>Classic Beep</option>
                        <option value="ping" ${sound === 'ping' ? 'selected' : ''}>Ping</option>
                        <option value="double" ${sound === 'double' ? 'selected' : ''}>Double Beep</option>
                        <option value="chime" ${sound === 'chime' ? 'selected' : ''}>Chime</option>
                        <option value="alert" ${sound === 'alert' ? 'selected' : ''}>Alert</option>
                        <option value="gentle" ${sound === 'gentle' ? 'selected' : ''}>Gentle</option>
                    </select>
                `;
            } else {
                return `<input type="text" class="action-value" placeholder="Value" value="${val}">`;
            }
        };

        div.innerHTML = `
            <select class="action-type">
                <option value="command" ${actionType === 'command' ? 'selected' : ''}>Send Command</option>
                <option value="chatmon" ${actionType === 'chatmon' ? 'selected' : ''}>Send to ChatMon</option>
                <option value="discord" ${actionType === 'discord' ? 'selected' : ''}>Send to Discord</option>
                <option value="highlight" ${actionType === 'highlight' ? 'selected' : ''}>Highlight</option>
                <option value="gag" ${actionType === 'gag' ? 'selected' : ''}>Gag (Hide)</option>
                <option value="substitute" ${actionType === 'substitute' ? 'selected' : ''}>Substitute</option>
                <option value="sound" ${actionType === 'sound' ? 'selected' : ''}>Play Sound</option>
            </select>
            <div class="action-fields">
                ${buildInputFields(actionType, value, webhookUrl, discordMessage, chatmonMessage, fgColor, bgColor, soundType)}
            </div>
            <button type="button" class="btn btn-sm btn-danger remove-action" title="Remove">X</button>
        `;

        // Switch between input types based on action type
        const typeSelect = div.querySelector('.action-type');
        const fieldsContainer = div.querySelector('.action-fields');

        // Helper to set up highlight field behaviors
        const setupHighlightFields = (container, actionData) => {
            const bgCheckbox = container.querySelector('.action-bg-enabled');
            const bgColorInput = container.querySelector('.action-bg-color');
            const blinkCheckbox = container.querySelector('.action-hl-blink');
            const underlineCheckbox = container.querySelector('.action-hl-underline');

            if (bgCheckbox && bgColorInput) {
                // Set initial state from action data
                const hasBg = actionData?.bgColor ? true : false;
                bgCheckbox.checked = hasBg;
                bgColorInput.disabled = !hasBg;
                if (!hasBg) bgColorInput.style.opacity = '0.4';

                // Toggle BG color picker on checkbox change
                bgCheckbox.addEventListener('change', () => {
                    bgColorInput.disabled = !bgCheckbox.checked;
                    bgColorInput.style.opacity = bgCheckbox.checked ? '1' : '0.4';
                });
            }

            // Set blink/underline from action data
            if (blinkCheckbox && actionData?.blink) blinkCheckbox.checked = true;
            if (underlineCheckbox && actionData?.underline) underlineCheckbox.checked = true;
        };

        // Set up highlight fields if this is a highlight action
        if (actionType === 'highlight') {
            setupHighlightFields(fieldsContainer, action);
        }

        typeSelect.addEventListener('change', () => {
            const newType = typeSelect.value;
            fieldsContainer.innerHTML = buildInputFields(newType, '', '', '', '', '#ffff00', '', 'classic');
            if (newType === 'highlight') {
                setupHighlightFields(fieldsContainer, null);
            }
        });

        div.querySelector('.remove-action').addEventListener('click', () => div.remove());
        container.appendChild(div);
    }

    /**
     * Detect if a pattern uses TinTin++ syntax
     * Returns 'tintin' if pattern contains % wildcards, anchors, or { } braces
     * Returns 'contains' for simple text patterns
     */
    detectPatternType(pattern) {
        // Check for % followed by wildcard chars or digits
        if (/%[*+?.dDwWsSaAcCpPuU0-9!]/.test(pattern)) return 'tintin';
        // Check for ^ anchor at start
        if (pattern.startsWith('^')) return 'tintin';
        // Check for $ anchor at end
        if (pattern.endsWith('$')) return 'tintin';
        // Check for { } PCRE embedding
        if (/\{.*\}/.test(pattern)) return 'tintin';
        return 'contains';
    }

    async saveTrigger() {
        const name = document.getElementById('trigger-name').value.trim();
        const pattern = document.getElementById('trigger-pattern').value.trim();
        const classId = document.getElementById('trigger-class')?.value || null;

        if (!pattern) {
            alert('Pattern is required');
            return;
        }

        // Auto-detect pattern type
        const matchType = this.detectPatternType(pattern);

        const actions = [];
        document.querySelectorAll('#trigger-actions .action-item').forEach(item => {
            const type = item.querySelector('.action-type').value;

            const action = { type };
            if (type === 'command') {
                action.command = item.querySelector('.action-value')?.value || '';
            } else if (type === 'discord') {
                action.webhookUrl = item.querySelector('.action-webhook')?.value || '';
                action.message = item.querySelector('.action-message')?.value || '';
            } else if (type === 'chatmon') {
                action.message = item.querySelector('.action-chatmon-msg')?.value || '';
            } else if (type === 'highlight') {
                action.fgColor = item.querySelector('.action-fg-color')?.value || '#ffff00';
                const bgEnabled = item.querySelector('.action-bg-enabled')?.checked;
                if (bgEnabled) {
                    action.bgColor = item.querySelector('.action-bg-color')?.value || '#000000';
                }
                if (item.querySelector('.action-hl-blink')?.checked) {
                    action.blink = true;
                }
                if (item.querySelector('.action-hl-underline')?.checked) {
                    action.underline = true;
                }
            } else if (type === 'substitute') {
                action.replacement = item.querySelector('.action-value')?.value || '';
            } else if (type === 'sound') {
                action.sound = item.querySelector('.action-sound')?.value || 'classic';
            }

            actions.push(action);
        });

        // Start from the existing trigger so fields this form doesn't edit
        // (priority, oneshot, blockStart/blockEnd, ...) survive an edit — they
        // used to be silently dropped, turning a block trigger back into a
        // per-line one the first time it was opened and saved.
        const prev = this.editingItem !== null ? this.triggers[this.editingItem] : null;
        const trigger = {
            ...(prev || {}),
            id: prev ? prev.id : this.generateId(),
            name: name || pattern,
            pattern,
            matchType,
            actions,
            enabled: true,
            class: classId || null
        };

        const capture = !!document.getElementById('trigger-capture-block')?.checked;
        if (capture) {
            // Block start follows the pattern, so editing the pattern keeps them in step.
            trigger.blockStart = pattern;
            trigger.blockEnd = null;
        } else if (prev?.blockStart && !prev?.blockEnd) {
            // Unchecked on a capture trigger → back to a normal per-line trigger.
            // (Explicit start/end blocks, which have blockEnd, are left as they were.)
            trigger.blockStart = null;
        }

        if (this.editingItem !== null) {
            trigger.enabled = prev.enabled;
            this.triggers[this.editingItem] = trigger;
        } else {
            this.triggers.push(trigger);
        }

        await this.saveTriggers();
        this.closeModal();
        if (this.currentPanel === 'triggers') this.loadPanelContent('triggers');
        this.renderScriptsSidebar();
    }

    async toggleTrigger(index) {
        this.triggers[index].enabled = !this.triggers[index].enabled;
        await this.saveTriggers();
        if (this.currentPanel === 'triggers') this.loadPanelContent('triggers');
        this.renderScriptsSidebar();
    }

    async deleteTrigger(index, confirmed = false) {
        if (!confirmed && !confirm('Delete this trigger?')) return;
        this._noteRemoved('triggers', [this.triggers[index]]);
        this.triggers.splice(index, 1);
        await this.saveTriggers();
        if (this.currentPanel === 'triggers') this.loadPanelContent('triggers');
        this.renderScriptsSidebar();
    }

    // Explicit entity deletes (2026-10-14). The server's device-merge only lets a
    // browser delete-by-omission what it pushed itself on this connection, and a
    // resumed/reloaded browser is credited with nothing (echo guard) — so a UI
    // delete or a typed #un* right after a reload was silently restored by the next
    // push ("I deleted it and it came back"). Deliberate removals are recorded here
    // and sent as `removed` ids with the next set_* push; the server honours them
    // regardless of authorship. Script-driven removals (inside #read / silent) are
    // NOT recorded: a bare device's startup re-#read must never delete another
    // device's bot entities (bug_mobile_bot_multidevice_trigger_clobber).
    _noteRemoved(table, items) {
        if (this._bulkLoading || this.readingSilent) return;
        if (!this._removedIds) this._removedIds = { triggers: new Set(), aliases: new Set(), tickers: new Set() };
        const set = this._removedIds[table];
        if (!set) return;
        for (const it of (items || [])) { if (it && it.id) set.add(String(it.id)); }
    }
    _takeRemoved(table) {
        const set = this._removedIds && this._removedIds[table];
        return (set && set.size) ? Array.from(set) : [];
    }
    _clearRemoved(table) {
        if (this._removedIds && this._removedIds[table]) this._removedIds[table].clear();
    }

    _setModalDeleteVisible(kind, visible) {
        const btn = document.getElementById(`${kind}-delete-btn`);
        if (btn) btn.style.display = visible ? '' : 'none';
    }

    // Delete button inside an entity edit modal. Asks ONCE, closes the modal, then runs the
    // same deleter the list's "x" uses (so persistence + panel/sidebar refresh stay identical).
    // Gags, highlights and substitutes are triggers underneath, so they share deleteTrigger.
    async deleteFromModal(kind) {
        const labels = { trigger: 'trigger', alias: 'alias', gag: 'gag', highlight: 'highlight',
                         substitute: 'substitute', ticker: 'ticker' };
        const label = labels[kind];
        if (!label) return;

        let index = null, tickerId = null, name = '';
        switch (kind) {
            case 'trigger':    index = this.editingItem; break;
            case 'alias':      index = this.editingItem; break;
            case 'gag':        index = this.editingGagIndex; break;
            case 'highlight':  index = this.editingHighlightIndex; break;
            case 'substitute': index = this.editingSubstituteIndex; break;
            case 'ticker':     tickerId = this.editingTickerId; break;
        }
        if (kind === 'ticker') {
            const t = tickerId ? this.tickers.find(x => x.id === tickerId) : null;
            if (!t) return;
            name = t.name || t.command || '';
        } else {
            const list = kind === 'alias' ? this.aliases : this.triggers;
            const item = (index !== null && index !== undefined) ? list[index] : null;
            if (!item) return;
            name = item.name || item.pattern || '';
        }

        const shown = name.length > 60 ? name.slice(0, 57) + '...' : name;
        if (!confirm(`Delete this ${label}${shown ? `: "${shown}"` : ''}?\nThis cannot be undone.`)) return;

        this.closeModal();
        if (kind === 'ticker') {
            this.editingTickerId = null;
            await this.deleteTickerById(tickerId, true);
            if (this.currentPanel === 'tickers') this.loadPanelContent('tickers');
            this.renderScriptsSidebar();
        } else if (kind === 'alias') {
            await this.deleteAlias(index, true);
        } else {
            if (kind === 'gag') this.editingGagIndex = null;
            if (kind === 'highlight') this.editingHighlightIndex = null;
            if (kind === 'substitute') this.editingSubstituteIndex = null;
            await this.deleteTrigger(index, true);
        }
        this.appendOutput(`${label.charAt(0).toUpperCase() + label.slice(1)} deleted${shown ? ': ' + shown : ''}`, 'system');
    }

    showSaveError(msg, authExpired = false) {
        // Saving triggers/aliases/tickers fires several requests at once, so one expired
        // session produces a BURST of 401s. Dedupe the auth-expired banner within a short
        // window so the user sees ONE message + ONE recovery action, not seven.
        if (authExpired) {
            const now = Date.now();
            if (this._lastAuthExpiredAt && (now - this._lastAuthExpiredAt) < 3000) return;
            this._lastAuthExpiredAt = now;
        }
        // Show persistent banner at top of output so save failures can't be missed
        let banner = document.getElementById('save-error-banner');
        if (!banner) {
            banner = document.createElement('div');
            banner.id = 'save-error-banner';
            banner.style.cssText = 'background:#8b0000;color:#fff;padding:8px 12px;font-size:13px;' +
                'position:sticky;top:0;z-index:100;display:flex;align-items:center;justify-content:space-between;';
            const outputEl = document.getElementById('output') || document.getElementById('chat-output');
            if (outputEl) {
                outputEl.parentNode.insertBefore(banner, outputEl);
            } else {
                document.body.prepend(banner);
            }
        }
        banner.textContent = '';
        const text = document.createElement('span');
        text.textContent = msg;
        banner.appendChild(text);
        const btnWrap = document.createElement('span');
        btnWrap.style.cssText = 'white-space:nowrap;';
        const btnCss = 'background:none;border:1px solid rgba(255,255,255,0.5);color:#fff;cursor:pointer;' +
            'padding:2px 8px;border-radius:3px;margin-left:8px;font-size:12px;';
        if (authExpired) {
            // Clean recovery: logout() clears the (httponly, JS-unreadable) server session +
            // cookie, then navigates to index.php — so the next login starts with NO dead
            // cookie to fight. That dead cookie was the "click login, nothing happens, click
            // again, works" trap. One button, reliable first-try re-login.
            const login = document.createElement('button');
            login.textContent = 'Log in again';
            login.style.cssText = btnCss;
            login.addEventListener('click', () => this.logout());
            btnWrap.appendChild(login);
        }
        const dismiss = document.createElement('button');
        dismiss.textContent = 'Dismiss';
        dismiss.style.cssText = btnCss;
        dismiss.addEventListener('click', () => banner.remove());
        btnWrap.appendChild(dismiss);
        banner.appendChild(btnWrap);
    }

    // A PHP save (api/*.php) is authed by the PHP SESSION, which expires (7-day
    // absolute; also dies when bouncing between machines). The WebSocket is authed
    // by the 30-day TOKEN, independent of that session, and its set_triggers/
    // set_aliases/set_tickers handlers persist to the SAME DB. So when the PHP
    // save fails we persist over the live connection instead of dropping the edit
    // (mimic's "saved it, reloaded, it was gone" — 2026-09-18), and queue a retry
    // of the PHP save in case the session is cookie-recoverable.
    _handleSaveFailure(kind, status, isAuthExpired) {
        const label = kind.charAt(0).toUpperCase() + kind.slice(1);
        const wsOk = !!(this.connection && this.connection.isConnected());
        if (wsOk) {
            this.sendFilteredTriggersAndAliases();
        }
        this._pendingSaveRetry = this._pendingSaveRetry || new Set();
        this._pendingSaveRetry.add(kind);
        this._scheduleSaveRetry();
        if (wsOk && !isAuthExpired) {
            console.warn(`[save] ${label} PHP save failed (HTTP ${status || 'network'}), data saved over WS — retrying`);
            return;
        }
        if (wsOk) {
            this.showSaveError(
                `Your web login expired, but your ${kind} change was saved over the live game connection ` +
                `(it will persist). Log in again to re-sync the web session.`, isAuthExpired);
        } else {
            this.showSaveError(
                `${label} NOT saved (${status || 'offline'}) — the live connection is also down, so this ` +
                `change exists only in memory. Reconnect or log in again to avoid losing it.`, isAuthExpired);
        }
    }

    _scheduleSaveRetry() {
        if (this._saveRetryTimer) return;
        this._saveRetryAttempts = (this._saveRetryAttempts || 0);
        if (this._saveRetryAttempts >= 5) {
            console.warn('[save] PHP save retries exhausted, data safe over WS');
            return;
        }
        this._saveRetryTimer = setTimeout(async () => {
            this._saveRetryTimer = null;
            this._saveRetryAttempts++;
            await this._flushSaveRetries();
        }, 8000);
    }

    async _flushSaveRetries() {
        if (!this._pendingSaveRetry || this._pendingSaveRetry.size === 0) return;
        for (const kind of Array.from(this._pendingSaveRetry)) {
            if (kind === 'triggers') await this.saveTriggers();
            else if (kind === 'aliases') await this.saveAliases();
            else if (kind === 'tickers') await this.saveTickers();
        }
    }

    // Called on a successful PHP save: the session is healthy again for this kind.
    _clearSaveRetry(kind) {
        if (this._pendingSaveRetry) this._pendingSaveRetry.delete(kind);
        if (!this._pendingSaveRetry || this._pendingSaveRetry.size === 0) {
            this._saveRetryAttempts = 0;
            if (this._saveRetryTimer) { clearTimeout(this._saveRetryTimer); this._saveRetryTimer = null; }
            document.getElementById('save-error-banner')?.remove();
        }
    }

    async saveTriggers() {
        if (this._bulkLoading) return; // Deferred — cmdRead does one save at the end
        try {
            const payload = JSON.stringify({ triggers: this.triggers });
            const res = await fetch(this.apiUrl('api/triggers.php?action=save'), {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: payload
            });
            if (!res.ok) {
                console.warn(`[save] triggers HTTP ${res.status} (${payload.length} bytes)`, res.headers.get('server'));
                this._handleSaveFailure('triggers', res.status, res.status === 401);
                return;
            }
            this._clearSaveRetry('triggers');
            this.sendFilteredTriggersAndAliases();
            // Refresh sidebar if open
            if (document.getElementById('scripts-sidebar')?.classList.contains('open')) {
                this.renderScriptsSidebar();
            }
        } catch (e) {
            console.warn('[save] triggers network error:', e.message);
            this._handleSaveFailure('triggers', 0, false);
        }
    }

    // Aliases Panel
    renderAliasesPanel() {
        let html = `
            <button class="btn btn-primary" id="add-alias-btn" style="width:100%;margin-bottom:15px;">
                + Add Alias
            </button>
        `;

        if (this.aliases.length === 0) {
            html += `
                <div class="empty-state">
                    <p>No aliases configured.</p>
                    <p>Aliases are shortcuts for longer commands.</p>
                </div>
            `;
        } else {
            html += '<ul class="item-list">';
            this.aliases.forEach((alias, index) => {
                const matchLabel = alias.matchType === 'regex' ? ' <span style="color:#ffaa00;font-size:0.8em;">[regex]</span>' :
                                   alias.matchType === 'tintin' ? ' <span style="color:#ff88ff;font-size:0.8em;">[tt++]</span>' :
                                   alias.matchType === 'startsWith' ? ' <span style="color:#6699ff;font-size:0.8em;">[starts]</span>' : '';
                const className = this.getClassName(alias.class);
                const classLabel = className ? ` <span style="color:#88cc88;font-size:0.8em;">[${this.escapeHtml(className)}]</span>` : '';
                const classDisabled = alias.class && !this.isClassEnabled(alias.class);
                const disabledClass = (alias.enabled === false || classDisabled) ? 'disabled' : '';
                html += `
                    <li class="${disabledClass}" data-index="${index}">
                        <div class="item-info">
                            <div class="item-name">${this.escapeHtml(alias.pattern)}${matchLabel}${classLabel}</div>
                            <div class="item-pattern">${this.escapeHtml(alias.replacement)}</div>
                        </div>
                        <div class="item-actions">
                            <button class="edit-alias" data-index="${index}">Edit</button>
                            <button class="toggle-alias" data-index="${index}">
                                ${alias.enabled === false ? 'Enable' : 'Disable'}
                            </button>
                            <button class="delete delete-alias" data-index="${index}">Delete</button>
                        </div>
                    </li>
                `;
            });
            html += '</ul>';
        }

        return html;
    }

    bindAliasesEvents() {
        document.getElementById('add-alias-btn')?.addEventListener('click', () => this.openAliasModal());

        document.querySelectorAll('.edit-alias').forEach(btn => {
            btn.addEventListener('click', () => {
                const index = parseInt(btn.dataset.index);
                this.openAliasModal(index);
            });
        });

        document.querySelectorAll('.toggle-alias').forEach(btn => {
            btn.addEventListener('click', () => {
                const index = parseInt(btn.dataset.index);
                this.toggleAlias(index);
            });
        });

        document.querySelectorAll('.delete-alias').forEach(btn => {
            btn.addEventListener('click', () => {
                const index = parseInt(btn.dataset.index);
                this.deleteAlias(index);
            });
        });
    }

    openAliasModal(index = null) {
        const alias = index !== null ? this.aliases[index] : null;
        this.editingItem = index;

        const modal = document.getElementById('alias-modal');
        if (!modal) return;

        document.getElementById('alias-pattern').value = alias?.pattern || '';
        document.getElementById('alias-replacement').value = alias?.replacement || '';

        // Populate class dropdown
        const classSelect = document.getElementById('alias-class');
        if (classSelect) {
            classSelect.innerHTML = this.renderClassOptions(alias?.class);
        }

        this._setModalDeleteVisible('alias', index !== null);
        modal.classList.add('open');
    }

    // Open gag modal
    openGagModal(editIndex = null) {
        const modal = document.getElementById('gag-modal');
        if (!modal) return;

        this.editingGagIndex = editIndex;
        const existing = editIndex !== null ? this.triggers[editIndex] : null;

        // Populate form
        // For name, strip auto-generated "Gag: " prefix if present
        let displayName = existing?.name || '';
        if (displayName.startsWith('Gag: ')) {
            displayName = '';  // Don't show auto-generated names
        }
        document.getElementById('gag-name').value = displayName;
        document.getElementById('gag-pattern').value = existing?.pattern || '';

        // Populate class dropdown
        const classSelect = document.getElementById('gag-class');
        if (classSelect) {
            classSelect.innerHTML = this.renderClassOptions(existing?.class || null);
        }

        // Update modal title
        const title = modal.querySelector('.modal-header h3');
        if (title) title.textContent = existing ? 'Edit Gag' : 'New Gag';

        this._setModalDeleteVisible('gag', editIndex !== null);
        modal.classList.add('open');
    }

    // Save gag from modal
    async saveGag() {
        const name = document.getElementById('gag-name').value.trim();
        const pattern = document.getElementById('gag-pattern').value.trim();
        const classId = document.getElementById('gag-class')?.value || null;

        if (!pattern) {
            alert('Pattern is required');
            return;
        }

        // Auto-detect pattern type
        const matchType = this.detectPatternType(pattern);

        // Use provided name or auto-generate from pattern
        const displayName = name || `Gag: ${pattern.substring(0, 20)}`;

        if (this.editingGagIndex !== null) {
            // Update existing
            const trigger = this.triggers[this.editingGagIndex];
            trigger.pattern = pattern;
            trigger.matchType = matchType;
            trigger.name = displayName;
            trigger.class = classId || null;
            this.appendOutput(`Gag updated: ${pattern}`, 'system');
        } else {
            // Create new gag trigger
            const trigger = {
                id: this.generateId(),
                name: displayName,
                pattern: pattern,
                matchType: matchType,
                actions: [{ type: 'gag' }],
                enabled: true,
                class: classId || null
            };
            this.triggers.push(trigger);
            this.appendOutput(`Gag created: ${pattern}`, 'system');
        }

        await this.saveTriggers();
        this.closeModal();
        if (this.currentPanel === 'triggers') this.loadPanelContent('triggers');
        this.renderScriptsSidebar();
        this.editingGagIndex = null;
    }

    // Open highlight modal
    openHighlightModal(editIndex = null) {
        const modal = document.getElementById('highlight-modal');
        if (!modal) return;

        this.editingHighlightIndex = editIndex;
        const existing = editIndex !== null ? this.triggers[editIndex] : null;
        const existingAction = existing?.actions?.find(a => a.type === 'highlight') || {};

        // Populate form
        document.getElementById('highlight-pattern').value = existing?.pattern || '';

        // Handle colors - check for old 'color' field as well as new fgColor/bgColor
        const hasFgColor = existingAction.fgColor || existingAction.color;
        const hasBgColor = existingAction.bgColor;

        document.getElementById('highlight-fg-color').value = existingAction.fgColor || existingAction.color || '#ff0000';
        document.getElementById('highlight-fg-enabled').checked = existing ? !!hasFgColor : true;
        document.getElementById('highlight-bg-color').value = existingAction.bgColor || '#333300';
        document.getElementById('highlight-bg-enabled').checked = !!hasBgColor;

        // Set blink/underline
        document.getElementById('highlight-blink').checked = !!existingAction.blink;
        document.getElementById('highlight-underline').checked = !!existingAction.underline;

        this.updateHighlightPreview();

        // Clear selected presets
        modal.querySelectorAll('.color-preset').forEach(btn => btn.classList.remove('selected'));

        // Populate class dropdown
        const classSelect = document.getElementById('highlight-class');
        if (classSelect) {
            classSelect.innerHTML = this.renderClassOptions(existing?.class || null);
        }

        // Update modal title
        const title = modal.querySelector('.modal-header h3');
        if (title) title.textContent = existing ? 'Edit Highlight' : 'New Highlight';

        // Setup color preset click handlers (only once)
        if (!modal.dataset.colorHandlersSet) {
            // Foreground color presets
            modal.querySelectorAll('.fg-preset').forEach(btn => {
                btn.addEventListener('click', () => {
                    const color = btn.dataset.color;
                    if (color) {
                        document.getElementById('highlight-fg-color').value = color;
                        document.getElementById('highlight-fg-enabled').checked = true;
                    } else {
                        document.getElementById('highlight-fg-enabled').checked = false;
                    }
                    modal.querySelectorAll('.fg-preset').forEach(b => b.classList.remove('selected'));
                    btn.classList.add('selected');
                    this.updateHighlightPreview();
                });
            });

            // Background color presets
            modal.querySelectorAll('.bg-preset').forEach(btn => {
                btn.addEventListener('click', () => {
                    const color = btn.dataset.color;
                    if (color) {
                        document.getElementById('highlight-bg-color').value = color;
                        document.getElementById('highlight-bg-enabled').checked = true;
                    } else {
                        document.getElementById('highlight-bg-enabled').checked = false;
                    }
                    modal.querySelectorAll('.bg-preset').forEach(b => b.classList.remove('selected'));
                    btn.classList.add('selected');
                    this.updateHighlightPreview();
                });
            });

            // Custom color inputs
            document.getElementById('highlight-fg-color')?.addEventListener('input', () => {
                document.getElementById('highlight-fg-enabled').checked = true;
                modal.querySelectorAll('.fg-preset').forEach(b => b.classList.remove('selected'));
                this.updateHighlightPreview();
            });

            document.getElementById('highlight-bg-color')?.addEventListener('input', () => {
                document.getElementById('highlight-bg-enabled').checked = true;
                modal.querySelectorAll('.bg-preset').forEach(b => b.classList.remove('selected'));
                this.updateHighlightPreview();
            });

            // Enable checkboxes
            document.getElementById('highlight-fg-enabled')?.addEventListener('change', () => this.updateHighlightPreview());
            document.getElementById('highlight-bg-enabled')?.addEventListener('change', () => this.updateHighlightPreview());

            // Blink/underline checkboxes
            document.getElementById('highlight-blink')?.addEventListener('change', () => this.updateHighlightPreview());
            document.getElementById('highlight-underline')?.addEventListener('change', () => this.updateHighlightPreview());

            modal.dataset.colorHandlersSet = 'true';
        }

        this._setModalDeleteVisible('highlight', editIndex !== null);
        modal.classList.add('open');
    }

    // Update highlight color preview
    updateHighlightPreview() {
        const previewText = document.getElementById('highlight-preview-text');
        if (!previewText) return;

        const fgEnabled = document.getElementById('highlight-fg-enabled')?.checked;
        const bgEnabled = document.getElementById('highlight-bg-enabled')?.checked;
        const fgColor = document.getElementById('highlight-fg-color')?.value || '#ff0000';
        const bgColor = document.getElementById('highlight-bg-color')?.value || '#333300';
        const blink = document.getElementById('highlight-blink')?.checked;
        const underline = document.getElementById('highlight-underline')?.checked;

        // Apply foreground color
        previewText.style.color = fgEnabled ? fgColor : '#cccccc';

        // Apply background color
        previewText.style.backgroundColor = bgEnabled ? bgColor : 'transparent';
        previewText.style.padding = bgEnabled ? '2px 4px' : '0';
        previewText.style.borderRadius = bgEnabled ? '2px' : '0';

        // Apply text decoration
        previewText.style.textDecoration = underline ? 'underline' : 'none';

        // Apply blink animation
        previewText.style.animation = blink ? 'blink 1s step-end infinite' : 'none';
    }

    // Save highlight from modal
    async saveHighlight() {
        const pattern = document.getElementById('highlight-pattern').value.trim();
        const fgEnabled = document.getElementById('highlight-fg-enabled')?.checked;
        const bgEnabled = document.getElementById('highlight-bg-enabled')?.checked;
        const fgColor = document.getElementById('highlight-fg-color')?.value;
        const bgColor = document.getElementById('highlight-bg-color')?.value;
        const blink = document.getElementById('highlight-blink')?.checked;
        const underline = document.getElementById('highlight-underline')?.checked;
        const classId = document.getElementById('highlight-class')?.value || null;

        if (!pattern) {
            alert('Pattern is required');
            return;
        }

        if (!fgEnabled && !bgEnabled && !blink && !underline) {
            alert('Please enable at least one style option');
            return;
        }

        // Auto-detect pattern type
        const matchType = this.detectPatternType(pattern);

        // Build action with fg/bg colors and styles
        const action = { type: 'highlight' };
        if (fgEnabled && fgColor) {
            action.fgColor = fgColor;
        }
        if (bgEnabled && bgColor) {
            action.bgColor = bgColor;
        }
        if (blink) {
            action.blink = true;
        }
        if (underline) {
            action.underline = true;
        }

        const colorDesc = [];
        if (fgEnabled) colorDesc.push(`fg:${fgColor}`);
        if (bgEnabled) colorDesc.push(`bg:${bgColor}`);

        if (this.editingHighlightIndex !== null) {
            // Update existing
            const trigger = this.triggers[this.editingHighlightIndex];
            trigger.pattern = pattern;
            trigger.matchType = matchType;
            trigger.name = `Highlight: ${pattern.substring(0, 20)}`;
            trigger.actions = [action];
            trigger.class = classId || null;
            this.appendOutput(`Highlight updated: ${pattern} [${colorDesc.join(', ')}]`, 'system');
        } else {
            // Create new highlight trigger
            const trigger = {
                id: this.generateId(),
                name: `Highlight: ${pattern.substring(0, 20)}`,
                pattern: pattern,
                matchType: matchType,
                actions: [action],
                enabled: true,
                class: classId || null
            };
            this.triggers.push(trigger);
            this.appendOutput(`Highlight created: ${pattern} [${colorDesc.join(', ')}]`, 'system');
        }

        await this.saveTriggers();
        this.closeModal();
        if (this.currentPanel === 'triggers') this.loadPanelContent('triggers');
        this.renderScriptsSidebar();
        this.editingHighlightIndex = null;
    }

    // Open ticker modal (editIndex is the ticker id to edit, or null for new)
    openTickerModal(editId = null) {
        const modal = document.getElementById('ticker-modal');
        if (!modal) return;

        this.editingTickerId = editId;
        const ticker = editId ? this.tickers.find(t => t.id === editId) : null;

        // Set form values
        document.getElementById('ticker-name').value = ticker?.name || '';
        document.getElementById('ticker-command').value = ticker?.command || '';
        document.getElementById('ticker-interval').value = ticker?.interval || '60';

        // Update class dropdown
        const classSelect = document.getElementById('ticker-class');
        if (classSelect) {
            classSelect.innerHTML = this.renderClassOptions(ticker?.class);
        }

        // Update modal title
        const title = modal.querySelector('h3');
        if (title) {
            title.textContent = editId ? 'Edit Ticker' : 'New Ticker';
        }
        this._setModalDeleteVisible('ticker', !!editId);

        modal.classList.add('open');
    }

    // Save ticker from modal
    async saveTicker() {
        const name = document.getElementById('ticker-name').value.trim();
        const command = document.getElementById('ticker-command').value.trim();
        const interval = parseFloat(document.getElementById('ticker-interval').value);
        const tickerClass = document.getElementById('ticker-class')?.value || null;

        if (!name) {
            alert('Name is required');
            return;
        }
        if (!command) {
            alert('Command is required');
            return;
        }
        if (isNaN(interval) || interval < 1) {
            alert('Interval must be at least 1 second');
            return;
        }

        if (this.editingTickerId) {
            // Update existing ticker
            const ticker = this.tickers.find(t => t.id === this.editingTickerId);
            if (ticker) {
                ticker.name = name;
                ticker.command = command;
                ticker.interval = interval;
                ticker.class = tickerClass || null;
            }
        } else {
            // Create new ticker
            const ticker = {
                id: 'ticker_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9),
                name: name,
                command: command,
                interval: interval,
                enabled: true,
                class: tickerClass || null
            };
            this.tickers.push(ticker);
        }

        await this.saveTickers();
        this.closeModal();
        this.editingTickerId = null;
    }

    // Edit ticker by id
    editTickerById(id) {
        this.openTickerModal(id);
    }

    // Delete ticker by id
    async deleteTickerById(id, confirmed = false) {
        if (!confirmed && !confirm('Delete this ticker?')) return;
        this._noteRemoved('tickers', this.tickers.filter(t => t.id === id));
        this.tickers = this.tickers.filter(t => t.id !== id);
        await this.saveTickers();
    }

    // Toggle ticker enabled/disabled
    async toggleTickerEnabled(id) {
        const ticker = this.tickers.find(t => t.id === id);
        if (ticker) {
            ticker.enabled = !ticker.enabled;
            await this.saveTickers();
        }
    }

    async saveAlias() {
        const pattern = document.getElementById('alias-pattern').value.trim();
        const replacement = document.getElementById('alias-replacement').value.trim();
        const classId = document.getElementById('alias-class')?.value || null;

        if (!pattern || !replacement) {
            alert('Pattern and replacement are required');
            return;
        }

        // Auto-detect match type: if pattern has TinTin++ wildcards, use tintin mode
        // Otherwise use exact first-word matching
        const hasTinTinWildcards = /%[*+?.dDwWsSaAcCpPuU0-9!]/.test(pattern) ||
                                   pattern.startsWith('^') || pattern.endsWith('$');
        const matchType = hasTinTinWildcards ? 'tintin' : 'exact';

        const alias = {
            id: this.editingItem !== null ? this.aliases[this.editingItem].id : this.generateId(),
            pattern,
            matchType,
            replacement,
            enabled: true,
            class: classId || null
        };

        if (this.editingItem !== null) {
            alias.enabled = this.aliases[this.editingItem].enabled;
            this.aliases[this.editingItem] = alias;
        } else {
            this.aliases.push(alias);
        }

        await this.saveAliases();
        this.closeModal();
        if (this.currentPanel === 'aliases') this.loadPanelContent('aliases');
        this.renderScriptsSidebar();
    }

    async toggleAlias(index) {
        this.aliases[index].enabled = !this.aliases[index].enabled;
        await this.saveAliases();
        if (this.currentPanel === 'aliases') this.loadPanelContent('aliases');
        this.renderScriptsSidebar();
    }

    async deleteAlias(index, confirmed = false) {
        if (!confirmed && !confirm('Delete this alias?')) return;
        this._noteRemoved('aliases', [this.aliases[index]]);
        this.aliases.splice(index, 1);
        await this.saveAliases();
        if (this.currentPanel === 'aliases') this.loadPanelContent('aliases');
        this.renderScriptsSidebar();
    }

    async saveAliases() {
        if (this._bulkLoading) return; // Deferred — cmdRead does one save at the end
        try {
            const payload = JSON.stringify({ aliases: this.aliases });
            const res = await fetch(this.apiUrl('api/aliases.php?action=save'), {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: payload
            });
            if (!res.ok) {
                console.warn(`[save] aliases HTTP ${res.status} (${payload.length} bytes)`, res.headers.get('server'));
                this._handleSaveFailure('aliases', res.status, res.status === 401);
                return;
            }
            this._clearSaveRetry('aliases');
            this.sendFilteredTriggersAndAliases();
            // Refresh sidebar if open
            if (document.getElementById('scripts-sidebar')?.classList.contains('open')) {
                this.renderScriptsSidebar();
            }
        } catch (e) {
            console.warn('[save] aliases network error:', e.message);
            this._handleSaveFailure('aliases', 0, false);
        }
    }

    async saveTickers() {
        if (this._bulkLoading) return; // Deferred — cmdRead does one save at the end
        try {
            const payload = JSON.stringify({ tickers: this.tickers });
            const res = await fetch(this.apiUrl('api/tickers.php?action=save'), {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: payload
            });
            if (!res.ok) {
                console.warn(`[save] tickers HTTP ${res.status} (${payload.length} bytes)`, res.headers.get('server'));
                this._handleSaveFailure('tickers', res.status, res.status === 401);
                return;
            }
            this._clearSaveRetry('tickers');
            this.sendFilteredTriggersAndAliases();
            if (document.getElementById('scripts-sidebar')?.classList.contains('open')) {
                this.renderScriptsSidebar();
            }
        } catch (e) {
            console.warn('[save] tickers network error:', e.message);
            this._handleSaveFailure('tickers', 0, false);
        }
    }

    // Settings Panel
    renderSettingsPanel() {
        const prefs = this.preferences;

        return `
            <div class="settings-scroll-content">
            <div class="settings-section">
                <h4>Display</h4>
                <div class="form-group">
                    <label>Font Family</label>
                    <select id="pref-font-family">
                        <option value="Consolas, Monaco, monospace" ${prefs.fontFamily?.includes('Consolas') ? 'selected' : ''}>Consolas</option>
                        <option value="'Courier New', Courier, monospace" ${prefs.fontFamily?.includes('Courier') ? 'selected' : ''}>Courier New</option>
                        <option value="'Lucida Console', Monaco, monospace" ${prefs.fontFamily?.includes('Lucida') ? 'selected' : ''}>Lucida Console</option>
                        <option value="monospace" ${prefs.fontFamily === 'monospace' ? 'selected' : ''}>System Monospace</option>
                    </select>
                </div>
                <div class="form-group">
                    <label>Font Size (Desktop): <span id="font-size-value">${prefs.fontSize || 14}px</span></label>
                    <input type="range" id="pref-font-size" min="6" max="24" value="${prefs.fontSize || 14}">
                </div>
                <div class="form-group">
                    <label>Font Size (Mobile): <span id="font-size-mobile-value">${prefs.fontSizeMobile || prefs.fontSize || 14}px</span></label>
                    <input type="range" id="pref-font-size-mobile" min="6" max="24" value="${prefs.fontSizeMobile || prefs.fontSize || 14}">
                </div>
                <div class="form-row">
                    <div class="form-group">
                        <label>Text Color</label>
                        <input type="color" id="pref-text-color" value="${prefs.textColor || '#00ff00'}">
                    </div>
                    <div class="form-group">
                        <label>Background</label>
                        <input type="color" id="pref-bg-color" value="${prefs.backgroundColor || '#000000'}">
                    </div>
                </div>
            </div>

            <div class="settings-section">
                <h4>Behavior</h4>
                <div class="settings-toggle">
                    <span class="settings-toggle-label">Echo Commands</span>
                    <label class="settings-toggle-switch">
                        <input type="checkbox" id="pref-echo" ${prefs.echoCommands !== false ? 'checked' : ''}>
                        <span class="settings-toggle-slider"></span>
                    </label>
                </div>
                <div class="settings-toggle">
                    <span class="settings-toggle-label">Verbatim Mode</span>
                    <label class="settings-toggle-switch">
                        <input type="checkbox" id="pref-verbatim" ${prefs.verbatimMode ? 'checked' : ''}>
                        <span class="settings-toggle-slider"></span>
                    </label>
                </div>
                <p class="settings-hint" style="font-size: 11px; color: #666; margin-top: -5px;">Send raw input to MUD (no aliases, semicolons, or variables)</p>
                <div class="settings-toggle">
                    <span class="settings-toggle-label">Auto-scroll Output</span>
                    <label class="settings-toggle-switch">
                        <input type="checkbox" id="pref-scroll" ${prefs.scrollOnOutput !== false ? 'checked' : ''}>
                        <span class="settings-toggle-slider"></span>
                    </label>
                </div>
                <div class="form-group" style="margin-bottom: 15px;">
                    <label style="display: block; margin-bottom: 5px; color: #ccc;">Scrollback Limit (lines)</label>
                    <select id="pref-scrollback" style="width: 100%; padding: 8px; background: #1a1a1a; border: 1px solid #333; color: #fff; border-radius: 4px;">
                        <option value="2000" ${(prefs.scrollbackLimit || 5000) == 2000 ? 'selected' : ''}>2,000</option>
                        <option value="5000" ${(prefs.scrollbackLimit || 5000) == 5000 ? 'selected' : ''}>5,000</option>
                        <option value="10000" ${(prefs.scrollbackLimit || 5000) == 10000 ? 'selected' : ''}>10,000</option>
                        <option value="20000" ${(prefs.scrollbackLimit || 5000) == 20000 ? 'selected' : ''}>20,000</option>
                    </select>
                    <p class="settings-hint" style="font-size: 11px; color: #666; margin-top: 5px;">Older lines are removed to prevent slowdown</p>
                </div>
                <div class="settings-toggle">
                    <span class="settings-toggle-label">Retain Last Command</span>
                    <label class="settings-toggle-switch">
                        <input type="checkbox" id="pref-retain" ${prefs.retainLastCommand ? 'checked' : ''}>
                        <span class="settings-toggle-slider"></span>
                    </label>
                </div>
                <div class="form-group" style="margin-bottom: 15px;">
                    <label style="display: block; margin-bottom: 5px; color: #ccc;">Command History Size</label>
                    <select id="pref-history-size" style="width: 100%; padding: 8px; background: #1a1a1a; border: 1px solid #333; color: #fff; border-radius: 4px;">
                        <option value="100" ${(prefs.historySize || 500) == 100 ? 'selected' : ''}>100</option>
                        <option value="250" ${(prefs.historySize || 500) == 250 ? 'selected' : ''}>250</option>
                        <option value="500" ${(prefs.historySize || 500) == 500 ? 'selected' : ''}>500</option>
                        <option value="1000" ${(prefs.historySize || 500) == 1000 ? 'selected' : ''}>1,000</option>
                        <option value="2000" ${(prefs.historySize || 500) == 2000 ? 'selected' : ''}>2,000</option>
                    </select>
                    <p class="settings-hint" style="font-size: 11px; color: #666; margin-top: 5px;">Type a prefix and press Up to search history</p>
                </div>
                <div class="settings-toggle">
                    <span class="settings-toggle-label">Keep Screen Awake</span>
                    <label class="settings-toggle-switch">
                        <input type="checkbox" id="pref-wake-lock" ${prefs.wakeLock ? 'checked' : ''}>
                        <span class="settings-toggle-slider"></span>
                    </label>
                </div>
                <p class="settings-hint" style="font-size: 11px; color: #666; margin-top: -5px;">Prevents phone from sleeping while connected</p>
                <div class="settings-toggle">
                    <span class="settings-toggle-label">Numpad Movement</span>
                    <label class="settings-toggle-switch">
                        <input type="checkbox" id="pref-numpad-move" ${prefs.numpadMove ? 'checked' : ''}>
                        <span class="settings-toggle-slider"></span>
                    </label>
                </div>
                <p class="settings-hint" style="font-size: 11px; color: #666; margin-top: -5px;">Walk with the number pad — 8 N, 2 S, 4 W, 6 E, 7/9/1/3 diagonals, &minus; up, + down, 5 look. Works in the game input; other text boxes still type numbers.</p>
                <div class="form-group" style="margin-top: 15px; margin-bottom: 15px;">
                    <label style="display: block; margin-bottom: 5px; color: #ccc;">Auto-disconnect after inactivity</label>
                    <select id="pref-idle-disconnect" style="width: 100%; padding: 8px; background: #1a1a1a; border: 1px solid #333; color: #fff; border-radius: 4px;">
                        <option value="0" ${!prefs.idleDisconnectMinutes ? 'selected' : ''}>Disabled</option>
                        <option value="15" ${prefs.idleDisconnectMinutes == 15 ? 'selected' : ''}>15 minutes</option>
                        <option value="30" ${prefs.idleDisconnectMinutes == 30 ? 'selected' : ''}>30 minutes</option>
                        <option value="60" ${prefs.idleDisconnectMinutes == 60 ? 'selected' : ''}>1 hour</option>
                        <option value="120" ${prefs.idleDisconnectMinutes == 120 ? 'selected' : ''}>2 hours</option>
                    </select>
                    <p class="settings-hint" style="font-size: 11px; color: #666; margin-top: 5px;">Disconnects if YOU haven't typed anything (triggers still run)</p>
                </div>
            </div>

            <div class="settings-section">
                <h4>Notifications</h4>
                <div class="form-group" style="margin-bottom: 15px;">
                    <label style="display: block; margin-bottom: 5px; color: #ccc;">Alert Sound</label>
                    <div style="display: flex; gap: 8px; align-items: center;">
                        <select id="pref-notification-sound" style="flex: 1; padding: 8px; background: #1a1a1a; border: 1px solid #333; color: #fff; border-radius: 4px;">
                            <option value="classic" ${(prefs.notificationSound || 'classic') == 'classic' ? 'selected' : ''}>Classic Beep</option>
                            <option value="ping" ${prefs.notificationSound == 'ping' ? 'selected' : ''}>Soft Ping</option>
                            <option value="double" ${prefs.notificationSound == 'double' ? 'selected' : ''}>Double Beep</option>
                            <option value="chime" ${prefs.notificationSound == 'chime' ? 'selected' : ''}>Chime</option>
                            <option value="alert" ${prefs.notificationSound == 'alert' ? 'selected' : ''}>Alert</option>
                            <option value="gentle" ${prefs.notificationSound == 'gentle' ? 'selected' : ''}>Gentle</option>
                        </select>
                        <button id="test-sound-btn" class="settings-btn" style="padding: 8px 12px; white-space: nowrap;">Test</button>
                    </div>
                    <p class="settings-hint" style="font-size: 11px; color: #666; margin-top: 5px;">Used for #bell command and channel alerts</p>
                </div>
                <div class="form-group" style="margin-bottom: 15px;">
                    <label style="display: block; margin-bottom: 5px; color: #ccc;">Alert Volume: <span id="volume-display">${Number.isFinite(prefs.notificationVolume) ? prefs.notificationVolume : 30}%</span></label>
                    <input type="range" id="pref-notification-volume" min="0" max="100" value="${Number.isFinite(prefs.notificationVolume) ? prefs.notificationVolume : 30}"
                        style="width: 100%; cursor: pointer;">
                </div>
                <div class="settings-toggle">
                    <span class="settings-toggle-label">No alerts from messages I send myself</span>
                    <label class="settings-toggle-switch">
                        <input type="checkbox" id="pref-suppress-self-alerts" ${prefs.suppressSelfAlerts ? 'checked' : ''}>
                        <span class="settings-toggle-slider"></span>
                    </label>
                </div>
                <p class="settings-hint" style="font-size: 11px; color: #666; margin-top: 5px;">When on, ChatMon won't ding or send a Discord/IFTTT notification for chat messages where you are the speaker. The messages still appear in the chat panel.</p>
                <div class="settings-toggle">
                    <span class="settings-toggle-label">No alerts from AFK auto-replies</span>
                    <label class="settings-toggle-switch">
                        <input type="checkbox" id="pref-suppress-afk-alerts" ${prefs.suppressAfkAlerts ? 'checked' : ''}>
                        <span class="settings-toggle-slider"></span>
                    </label>
                </div>
                <p class="settings-hint" style="font-size: 11px; color: #666; margin-top: 5px;">When on, ChatMon won't ding or notify when the MUD auto-replies "[Someone]: is afk: ..." after you soul or tell an AFK player. The reply still appears in the chat panel.</p>
            </div>

            <div class="settings-section">
                <h4>MIP (MUD Interface Protocol)</h4>
                <div class="settings-toggle">
                    <span class="settings-toggle-label">Enable MIP</span>
                    <label class="settings-toggle-switch">
                        <input type="checkbox" id="pref-mip-enabled" ${this.preferences.mipEnabled !== false ? 'checked' : ''}>
                        <span class="settings-toggle-slider"></span>
                    </label>
                </div>
                <p class="settings-hint" id="mip-reconnect-hint" style="display:none; color: var(--warning-color);">You must reconnect for this change to take effect.</p>
                <div id="mip-sub-options" class="${this.preferences.mipEnabled !== false ? '' : 'mip-disabled'}">
                    <div class="settings-toggle">
                        <span class="settings-toggle-label">Show MIP Status Bar</span>
                        <label class="settings-toggle-switch">
                            <input type="checkbox" id="pref-mip-hpbar" ${this.preferences.mipHpBar !== false ? 'checked' : ''}>
                            <span class="settings-toggle-slider"></span>
                        </label>
                    </div>
                    <p class="settings-hint" style="margin: 5px 0 10px 0; font-size: 12px; color: #888;">Individual elements (when bar is enabled):</p>
                    <div class="settings-toggle">
                        <span class="settings-toggle-label">Show Stat Bars (HP/SP/GP)</span>
                        <label class="settings-toggle-switch">
                            <input type="checkbox" id="pref-mip-statbars" ${this.preferences.mipShowStatBars !== false ? 'checked' : ''}>
                            <span class="settings-toggle-slider"></span>
                        </label>
                    </div>
                    <div class="settings-toggle">
                        <span class="settings-toggle-label">Show Guild Data</span>
                        <label class="settings-toggle-switch">
                            <input type="checkbox" id="pref-mip-guild" ${this.preferences.mipShowGuild !== false ? 'checked' : ''}>
                            <span class="settings-toggle-slider"></span>
                        </label>
                    </div>
                    <div class="settings-toggle">
                        <span class="settings-toggle-label">Show Room Name</span>
                        <label class="settings-toggle-switch">
                            <input type="checkbox" id="pref-mip-room" ${this.preferences.mipShowRoom !== false ? 'checked' : ''}>
                            <span class="settings-toggle-slider"></span>
                        </label>
                    </div>
                    <div class="settings-toggle">
                        <span class="settings-toggle-label">Show Exits</span>
                        <label class="settings-toggle-switch">
                            <input type="checkbox" id="pref-mip-exits" ${this.preferences.mipShowExits !== false ? 'checked' : ''}>
                            <span class="settings-toggle-slider"></span>
                        </label>
                    </div>
                    <div class="settings-toggle">
                        <span class="settings-toggle-label">Debug Mode (show raw MIP data)</span>
                        <label class="settings-toggle-switch">
                            <input type="checkbox" id="pref-mip-debug" ${this.mipDebug ? 'checked' : ''}>
                            <span class="settings-toggle-slider"></span>
                        </label>
                    </div>
                    <div class="settings-toggle">
                        <span class="settings-toggle-label">Debug #if (trace condition evaluation)</span>
                        <label class="settings-toggle-switch">
                            <input type="checkbox" id="pref-debug-if" ${this.preferences?.debugIf ? 'checked' : ''}>
                            <span class="settings-toggle-slider"></span>
                        </label>
                    </div>
                    <button class="settings-btn" id="mip-reload-btn" style="margin-top: 10px;">Reload MIP</button>
                </div>
            </div>

            <div class="settings-section">
                <h4>ChatMon</h4>
                <p class="settings-hint" style="font-size: 12px; color: #888; margin-bottom: 10px;">
                    Configure sounds, visibility, and Discord webhooks for each channel.
                    Each channel can have its own Discord webhook URL.
                </p>
                <button class="settings-btn" id="channel-settings-btn">Channel Settings</button>
            </div>

            <div class="settings-section">
                <h4>Export Settings</h4>
                <div class="export-options">
                    <label class="checkbox-label"><input type="checkbox" id="export-triggers" checked> Triggers</label>
                    <label class="checkbox-label"><input type="checkbox" id="export-aliases" checked> Aliases</label>
                    <label class="checkbox-label"><input type="checkbox" id="export-highlights" checked> Highlights</label>
                    <label class="checkbox-label"><input type="checkbox" id="export-gags" checked> Gags</label>
                    <label class="checkbox-label"><input type="checkbox" id="export-prefs" checked> Preferences</label>
                </div>
                <div class="form-row" style="margin-top:10px;">
                    <button class="btn btn-secondary" id="export-btn" style="flex:1">Export Selected</button>
                    <button class="btn btn-secondary" id="export-all-btn" style="flex:1">Export All</button>
                </div>
            </div>

            <div class="settings-section">
                <h4>Import Settings</h4>
                <div class="form-row">
                    <button class="btn btn-secondary" id="import-btn" style="flex:1">Import from File</button>
                </div>
                <input type="file" id="import-file" accept=".json" style="display:none">
            </div>

            <div class="settings-section">
                <h4>Copy from Character</h4>
                <p style="color:#999;font-size:12px;margin:0 0 8px">
                    Copy triggers, aliases, or tickers from another character. Classes are matched by name or auto-created.
                </p>
                <button class="btn btn-secondary" id="copy-from-char-btn" style="width:100%">
                    Copy from Another Character
                </button>
            </div>

            <div class="settings-section">
                <h4>Script Files</h4>
                <div class="form-group" style="margin-bottom: 15px;">
                    <label style="display: block; margin-bottom: 5px; color: #ccc;">Startup Script (runs on connect)</label>
                    <select id="pref-startup-script" style="width: 100%; padding: 8px; background: #1a1a1a; border: 1px solid #333; color: #fff; border-radius: 4px;">
                        <option value="">None</option>
                        <!-- Populated dynamically -->
                    </select>
                    <p class="settings-hint" style="font-size: 11px; color: #666; margin-top: 5px;">Auto-runs #read on this file every time you connect. Use it for #var defaults, #event handlers, etc.</p>
                </div>
                <div id="script-files-list" class="script-files-list">
                    <em>Loading...</em>
                </div>
                <div class="form-row" style="margin-top: 10px;">
                    <input type="file" id="settings-script-upload" accept=".txt,.tin" style="display:none">
                    <button class="btn btn-secondary" id="settings-upload-script-btn" style="flex:1">Upload Script</button>
                    <button class="btn btn-secondary" id="new-script-btn" style="flex:1">New Script</button>
                </div>
            </div>

            <div class="settings-support-link">
                <a href="https://buymeacoffee.com/wemudtogether" target="_blank" rel="noopener">Support this project</a>
            </div>
            </div>

            <div class="settings-sticky-footer">
                <button class="btn btn-primary" id="save-settings-btn">Save</button>
                <button class="btn btn-danger" id="close-settings-btn">Close</button>
            </div>
        `;
    }

    bindSettingsEvents() {
        // Font size preview (desktop)
        document.getElementById('pref-font-size')?.addEventListener('input', (e) => {
            document.getElementById('font-size-value').textContent = e.target.value + 'px';
        });

        // Font size preview (mobile)
        document.getElementById('pref-font-size-mobile')?.addEventListener('input', (e) => {
            document.getElementById('font-size-mobile-value').textContent = e.target.value + 'px';
        });

        // MIP enabled toggle - show warning about reconnect when turning off
        document.getElementById('pref-mip-enabled')?.addEventListener('change', (e) => {
            const hint = document.getElementById('mip-reconnect-hint');
            const subOptions = document.getElementById('mip-sub-options');

            if (hint) {
                // Show reconnect hint when toggling (either direction requires reconnect to take effect)
                if (e.target.checked !== (this.preferences.mipEnabled !== false)) {
                    hint.style.display = 'block';
                } else {
                    hint.style.display = 'none';
                }
            }

            // Grey out sub-options when MIP is disabled
            if (subOptions) {
                subOptions.classList.toggle('mip-disabled', !e.target.checked);
            }

            // Update MIP-dependent UI immediately
            this.updateMipDependentUI(e.target.checked);
        });

        // MIP status bar visibility toggle - takes effect immediately
        document.getElementById('pref-mip-hpbar')?.addEventListener('change', (e) => {
            this.preferences.mipHpBar = e.target.checked;
            this.updateMipBarVisibility();
        });

        // Individual MIP element toggles
        document.getElementById('pref-mip-statbars')?.addEventListener('change', (e) => {
            this.preferences.mipShowStatBars = e.target.checked;
            this.updateMipElementVisibility();
        });

        document.getElementById('pref-mip-guild')?.addEventListener('change', (e) => {
            this.preferences.mipShowGuild = e.target.checked;
            this.updateMipElementVisibility();
        });

        document.getElementById('pref-mip-room')?.addEventListener('change', (e) => {
            this.preferences.mipShowRoom = e.target.checked;
            this.updateMipElementVisibility();
        });

        document.getElementById('pref-mip-exits')?.addEventListener('change', (e) => {
            this.preferences.mipShowExits = e.target.checked;
            this.updateMipElementVisibility();
        });

        // MIP debug toggle
        document.getElementById('pref-mip-debug')?.addEventListener('change', (e) => {
            this.toggleMipDebug(e.target.checked);
        });

        // MIP reload button
        document.getElementById('mip-reload-btn')?.addEventListener('click', () => {
            this.cmdMip(['reload']);
        });

        // Notification sound dropdown
        document.getElementById('pref-notification-sound')?.addEventListener('change', (e) => {
            this.preferences.notificationSound = e.target.value;
        });

        // Notification volume slider
        document.getElementById('pref-notification-volume')?.addEventListener('input', (e) => {
            const raw = parseInt(e.target.value);
            const volume = Number.isFinite(raw) ? Math.max(0, Math.min(100, raw)) : 30;
            this.preferences.notificationVolume = volume;
            const display = document.getElementById('volume-display');
            if (display) display.textContent = volume + '%';
        });

        // Test sound button
        document.getElementById('test-sound-btn')?.addEventListener('click', () => {
            const soundType = document.getElementById('pref-notification-sound')?.value || 'classic';
            this.playBell(soundType);
        });

        // Channel settings button
        document.getElementById('channel-settings-btn')?.addEventListener('click', () => {
            this.openChannelSettingsModal();
        });

        // Save settings
        document.getElementById('save-settings-btn')?.addEventListener('click', () => this.savePreferences());

        // Close settings
        document.getElementById('close-settings-btn')?.addEventListener('click', () => this.closePanel());

        // Export selected
        document.getElementById('export-btn')?.addEventListener('click', () => this.exportSettings(false));

        // Export all
        document.getElementById('export-all-btn')?.addEventListener('click', () => this.exportSettings(true));

        // Import
        document.getElementById('import-btn')?.addEventListener('click', () => {
            document.getElementById('import-file').click();
        });

        document.getElementById('import-file')?.addEventListener('change', (e) => {
            if (e.target.files.length) {
                this.importSettings(e.target.files[0]);
            }
        });

        // Copy from character
        document.getElementById('copy-from-char-btn')?.addEventListener('click', () => {
            this.openCopyFromCharModal();
        });

        // Script file upload from settings panel
        document.getElementById('settings-upload-script-btn')?.addEventListener('click', () => {
            document.getElementById('settings-script-upload').click();
        });
        document.getElementById('settings-script-upload')?.addEventListener('change', async (e) => {
            await this.handleScriptUpload(e);
            this.loadScriptFilesList(); // Refresh the list and startup dropdown
        });

        // New script button
        document.getElementById('new-script-btn')?.addEventListener('click', () => {
            this.openScriptEditor(null);
        });

        // Load script files list
        this.loadScriptFilesList();
    }

    // Quick save of current preferences (used by pinch-zoom, etc.)
    // Does NOT read from DOM - just saves what's in this.preferences
    async saveCurrentPreferences() {
        try {
            const res = await fetch(this.apiUrl('api/preferences.php?action=save'), {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ preferences: this.preferences })
            });
            if (!res.ok) {
                this.appendOutput(`Failed to save preferences (${res.status}) — your session may have expired. Please log in again.`, 'error');
            }
        } catch (e) {
            console.error('Failed to save preferences:', e);
        }
    }

    // Full save from settings panel (reads all values from DOM)
    //
    // ⚠️ CROSS-FILE GOTCHA — when adding a NEW preference field here, you MUST
    // also add it to the whitelist in `api/preferences.php` (case 'save').
    // Fields not in that whitelist are silently dropped on save and never
    // persist. This bit suppressSelfAlerts on 2026-05-04 (one-line PHP fix).
    async savePreferences() {
        const saveBtn = document.getElementById('save-settings-btn');
        const originalText = saveBtn?.textContent;

        this.preferences = {
            fontFamily: document.getElementById('pref-font-family')?.value || this.preferences.fontFamily || 'Consolas',
            fontSize: parseInt(document.getElementById('pref-font-size')?.value) || this.preferences.fontSize || 14,
            fontSizeMobile: parseInt(document.getElementById('pref-font-size-mobile')?.value) || this.preferences.fontSizeMobile || this.preferences.fontSize || 14,
            textColor: document.getElementById('pref-text-color')?.value || this.preferences.textColor || '#00ff00',
            backgroundColor: document.getElementById('pref-bg-color')?.value || this.preferences.backgroundColor || '#000000',
            echoCommands: document.getElementById('pref-echo')?.checked ?? this.preferences.echoCommands ?? true,
            verbatimMode: document.getElementById('pref-verbatim')?.checked ?? this.preferences.verbatimMode ?? false,
            scrollOnOutput: document.getElementById('pref-scroll')?.checked ?? this.preferences.scrollOnOutput ?? true,
            scrollbackLimit: parseInt(document.getElementById('pref-scrollback')?.value) || this.preferences.scrollbackLimit || 5000,
            retainLastCommand: document.getElementById('pref-retain')?.checked ?? this.preferences.retainLastCommand ?? false,
            historySize: parseInt(document.getElementById('pref-history-size')?.value) || this.preferences.historySize || 500,
            wakeLock: document.getElementById('pref-wake-lock')?.checked ?? this.preferences.wakeLock ?? false,
            numpadMove: document.getElementById('pref-numpad-move')?.checked ?? this.preferences.numpadMove ?? false,
            idleDisconnectMinutes: parseInt(document.getElementById('pref-idle-disconnect')?.value) || 0,
            mipEnabled: document.getElementById('pref-mip-enabled')?.checked ?? this.preferences.mipEnabled ?? true,
            mipHpBar: document.getElementById('pref-mip-hpbar')?.checked ?? this.preferences.mipHpBar ?? true,
            mipShowStatBars: document.getElementById('pref-mip-statbars')?.checked ?? this.preferences.mipShowStatBars ?? true,
            mipShowGuild: document.getElementById('pref-mip-guild')?.checked ?? this.preferences.mipShowGuild ?? true,
            mipShowRoom: document.getElementById('pref-mip-room')?.checked ?? this.preferences.mipShowRoom ?? true,
            mipShowExits: document.getElementById('pref-mip-exits')?.checked ?? this.preferences.mipShowExits ?? true,
            mipDebug: document.getElementById('pref-mip-debug')?.checked ?? this.preferences.mipDebug ?? false,
            debugIf: document.getElementById('pref-debug-if')?.checked ?? this.preferences.debugIf ?? false,
            notificationSound: document.getElementById('pref-notification-sound')?.value || this.preferences.notificationSound || 'classic',
            notificationVolume: (() => {
                // parseInt('') / parseInt(undefined) → NaN. NaN ?? x DOESN'T fall back
                // (?? only catches null/undefined). Without this guard the slider's
                // missing/empty value poisons preferences with NaN and the volume
                // display shows "NaN%" + sounds silently no-op (NaN / 100 = NaN
                // sent to Web Audio gain). Fixed 2026-05-07.
                const raw = parseInt(document.getElementById('pref-notification-volume')?.value);
                if (Number.isFinite(raw)) return Math.max(0, Math.min(100, raw));
                const prev = this.preferences.notificationVolume;
                return Number.isFinite(prev) ? prev : 30;
            })(),
            suppressSelfAlerts: document.getElementById('pref-suppress-self-alerts')?.checked ?? this.preferences.suppressSelfAlerts ?? false,
            suppressAfkAlerts: document.getElementById('pref-suppress-afk-alerts')?.checked ?? this.preferences.suppressAfkAlerts ?? false,
            startupScript: document.getElementById('pref-startup-script')?.value || this.preferences.startupScript || '',
            packetPatch: this.preferences.packetPatch ?? 1.0
        };

        try {
            const res = await fetch(this.apiUrl('api/preferences.php?action=save'), {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ preferences: this.preferences })
            });

            if (!res.ok) {
                this.appendOutput(`Failed to save preferences (${res.status}) — your session may have expired. Please log in again.`, 'error');
                if (saveBtn) {
                    saveBtn.textContent = 'Error!';
                    setTimeout(() => { saveBtn.textContent = originalText; }, 1500);
                }
                return;
            }

            // This save carries channelPrefs too — surface any refused webhook URL and
            // resync memory before pushing prefs to the live server.
            let saveResult = null;
            try { saveResult = await res.json(); } catch (e) { /* non-JSON body */ }
            this._applyWebhookRejections(saveResult);

            this.applyPreferences();
            // Re-sync server-side notification prefs so the suppressSelfAlerts toggle
            // takes effect immediately without requiring a reconnect.
            this.sendDiscordPrefsToServer();

            // Visual feedback on button
            if (saveBtn) {
                saveBtn.textContent = 'Saved!';
                saveBtn.classList.add('saved');
                setTimeout(() => {
                    saveBtn.textContent = originalText;
                    saveBtn.classList.remove('saved');
                }, 1500);
            }
        } catch (e) {
            console.error('Failed to save preferences:', e);
            if (saveBtn) {
                saveBtn.textContent = 'Error!';
                setTimeout(() => {
                    saveBtn.textContent = originalText;
                }, 1500);
            }
        }
    }

    async exportSettings(exportAll = false) {
        const data = {
            version: 1,
            appName: 'WMT Client',
            exportDate: new Date().toISOString()
        };

        // Determine what to export
        const exportTriggers = exportAll || document.getElementById('export-triggers')?.checked;
        const exportAliases = exportAll || document.getElementById('export-aliases')?.checked;
        const exportHighlights = exportAll || document.getElementById('export-highlights')?.checked;
        const exportGags = exportAll || document.getElementById('export-gags')?.checked;
        const exportPrefs = exportAll || document.getElementById('export-prefs')?.checked;

        // Filter triggers by type
        if (exportTriggers || exportHighlights || exportGags) {
            let triggersToExport = [];

            this.triggers.forEach(t => {
                const type = this.getTriggerType(t);
                if (type === 'trigger' && exportTriggers) {
                    triggersToExport.push(t);
                } else if (type === 'highlight' && exportHighlights) {
                    triggersToExport.push(t);
                } else if (type === 'gag' && exportGags) {
                    triggersToExport.push(t);
                }
            });

            if (triggersToExport.length > 0) {
                data.triggers = triggersToExport;
            }
        }

        if (exportAliases && this.aliases.length > 0) {
            data.aliases = this.aliases;
        }

        if (exportPrefs) {
            data.preferences = this.preferences;
        }

        // Include classes when exporting triggers or aliases (for correct class mapping on import)
        if ((data.triggers || data.aliases) && this.classes.length > 0) {
            data.classes = this.classes;
        }

        // Check if anything to export
        if (!data.triggers && !data.aliases && !data.preferences) {
            alert('Nothing selected to export');
            return;
        }

        // Generate filename based on what's exported
        let filenameParts = [];
        if (data.triggers) {
            const types = [...new Set(data.triggers.map(t => this.getTriggerType(t)))];
            filenameParts.push(...types);
        }
        if (data.aliases) filenameParts.push('aliases');
        if (data.preferences) filenameParts.push('prefs');

        const filename = filenameParts.length > 2
            ? 'wmt-client-settings.json'
            : `wmt-${filenameParts.join('-')}.json`;

        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);

        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        a.click();

        URL.revokeObjectURL(url);

        const exportedItems = [];
        if (data.triggers) exportedItems.push(`${data.triggers.length} triggers`);
        if (data.aliases) exportedItems.push(`${data.aliases.length} aliases`);
        if (data.preferences) exportedItems.push('preferences');
        this.appendOutput(`Exported: ${exportedItems.join(', ')}`, 'system');
    }

    // ─── Bot Control Panel ────────────────────────────────────

    renderBotPanel() {
        const bot = this.botState;
        const elapsed = bot.stats.startTime ? Math.round((Date.now() - bot.stats.startTime) / 1000) : 0;
        const mins = Math.floor(elapsed / 60);
        const secs = elapsed % 60;
        const pct = bot.totalSteps > 0 ? Math.round((bot.step / bot.totalSteps) * 100) : 0;

        let statusText = 'Idle';
        let statusClass = 'bot-idle';
        if (bot.active) {
            if (bot.paused) {
                statusText = 'Paused';
                statusClass = 'bot-paused';
            } else if (bot.inCombat) {
                statusText = `Fighting${bot.foundMob ? ' (' + this.escapeHtml(bot.foundMob) + ')' : ''}`;
                statusClass = 'bot-combat';
            } else {
                statusText = 'Running';
                statusClass = 'bot-running';
            }
        }

        // Area dropdown options — favorites first, then all areas, then custom
        let areaOptions = '<option value="">-- Select Area --</option>';
        const favSet = new Set(this.botFavorites);
        const favAreas = this.botAreas.filter(a => favSet.has(a.name));
        const nonFavAreas = this.botAreas.filter(a => !favSet.has(a.name));
        if (favAreas.length > 0) {
            areaOptions += '<optgroup label="★ Favorites">';
            for (const area of favAreas) {
                const steps = area.path ? area.path.split(';').length : 0;
                areaOptions += `<option value="${this.escapeHtml(area.name)}">★ ${this.escapeHtml(area.name)} (${steps} steps)</option>`;
            }
            areaOptions += '</optgroup>';
        }
        if (nonFavAreas.length > 0) {
            areaOptions += favAreas.length > 0 ? '<optgroup label="All Areas">' : '';
            for (const area of nonFavAreas) {
                const steps = area.path ? area.path.split(';').length : 0;
                areaOptions += `<option value="${this.escapeHtml(area.name)}">${this.escapeHtml(area.name)} (${steps} steps)</option>`;
            }
            if (favAreas.length > 0) areaOptions += '</optgroup>';
        }
        // Custom bots
        if (this.customBots.length > 0) {
            areaOptions += '<optgroup label="Custom Bots">';
            for (const cbot of this.customBots) {
                areaOptions += `<option value="custom:${this.escapeHtml(cbot.name)}">${this.escapeHtml(cbot.name)}</option>`;
            }
            areaOptions += '</optgroup>';
        }

        return `
            <div class="bot-panel">
                <div class="bot-status-bar ${statusClass}">
                    <span class="bot-status-dot"></span>
                    <span class="bot-status-text">${statusText}</span>
                    ${bot.active ? `<span class="bot-name">${this.escapeHtml(bot.name)}</span>` : ''}
                </div>

                ${bot.active ? `
                    <div class="bot-progress-section">
                        <div class="bot-step-info">Step ${bot.step} / ${bot.totalSteps}</div>
                        <div class="bot-progress-bar">
                            <div class="bot-progress-fill" style="width:${pct}%"></div>
                        </div>
                    </div>

                    <div class="bot-controls">
                        ${bot.paused ?
                            '<button class="btn btn-primary bot-ctrl-btn" id="bot-resume-btn">Resume</button>' :
                            '<button class="btn btn-secondary bot-ctrl-btn" id="bot-pause-btn">Pause</button>'}
                        <button class="btn btn-danger bot-ctrl-btn" id="bot-stop-btn">Stop</button>
                    </div>

                    <div class="bot-stats-section">
                        <div class="bot-stat"><span>Mobs killed:</span> <strong>${bot.stats.mobs}</strong></div>
                        <div class="bot-stat"><span>Time:</span> <strong>${mins}m ${secs}s</strong></div>
                        <div class="bot-stat"><span>Status:</span> <strong>${statusText}</strong></div>
                    </div>
                ` : `
                    <div class="settings-section">
                        <h4>Area</h4>
                        <select id="bot-area-select" style="width:100%;padding:8px;background:#1a1a1a;border:1px solid #333;color:#fff;border-radius:4px;margin-bottom:10px">
                            ${areaOptions}
                        </select>
                        <div id="bot-area-info" style="color:#888;font-size:12px;margin-bottom:10px"></div>
                        <div id="bot-start-room" style="color:#e8a83c;font-size:12px;margin-bottom:10px;display:none"></div>
                    </div>

                    <div class="settings-section">
                        <h4>Settings</h4>
                        <div class="form-group" style="margin-bottom:10px">
                            <label style="display:block;color:#ccc;margin-bottom:4px;font-size:13px">Kill Delay (seconds)</label>
                            <input type="range" id="bot-kill-delay" min="0" max="100" value="5" style="width:100%">
                            <span id="bot-kill-delay-val" style="color:#aaa;font-size:12px">0.5s</span>
                        </div>
                        <label style="display:flex;align-items:center;gap:8px;color:#ccc;font-size:13px;margin-bottom:8px;cursor:pointer">
                            <input type="checkbox" id="bot-player-check" checked> Skip rooms with players
                        </label>
                        <label style="display:flex;align-items:center;gap:8px;color:#ccc;font-size:13px;margin-bottom:8px;cursor:pointer">
                            <input type="checkbox" id="bot-loop"> Loop when complete
                        </label>
                    </div>

                    <div class="settings-section" id="bot-mob-list-section" style="display:none">
                        <h4>Mobs (<span id="bot-mob-count">0</span>)</h4>
                        <div id="bot-mob-list" style="max-height:150px;overflow-y:auto;font-size:12px;color:#ccc"></div>
                    </div>

                    <button class="btn btn-primary" id="bot-start-btn" style="width:100%;margin-top:10px" disabled>
                        Start Bot
                    </button>

                    <div class="settings-section" style="margin-top:15px;border-top:1px solid #333;padding-top:15px">
                        <h4>Whitelist</h4>
                        <p style="color:#666;font-size:11px;margin:0 0 8px">Players to ignore (won't skip room)</p>
                        <div style="display:flex;gap:6px;margin-bottom:8px">
                            <input type="text" id="bot-whitelist-input" placeholder="Player name" style="flex:1;padding:6px;background:#1a1a1a;border:1px solid #333;color:#fff;border-radius:4px;font-size:12px">
                            <button class="btn btn-secondary" id="bot-whitelist-add" style="font-size:11px;padding:4px 10px">+</button>
                        </div>
                        <div id="bot-whitelist-list" style="font-size:12px"></div>
                    </div>

                    <div class="settings-section" style="margin-top:15px;border-top:1px solid #333;padding-top:15px">
                        <button class="btn btn-secondary" id="bot-custom-btn" style="width:100%">
                            Custom Bot...
                        </button>
                        <p style="color:#666;font-size:11px;margin:4px 0 0">Define your own path &amp; mobs</p>
                    </div>
                `}
            </div>
        `;
    }

    bindBotEvents(skipStatusRequest = false) {
        const bot = this.botState;

        // Load areas if not loaded
        if (!this.botAreasLoaded) {
            this.loadBotAreas();
        }
        // Load custom bots (only on first open, not on every status update)
        if (!skipStatusRequest) {
            this.loadCustomBots();
        }

        if (bot.active) {
            // Active bot controls
            document.getElementById('bot-pause-btn')?.addEventListener('click', () => {
                this.connection.send('bot_pause');
            });
            document.getElementById('bot-resume-btn')?.addEventListener('click', () => {
                this.connection.send('bot_resume');
            });
            document.getElementById('bot-stop-btn')?.addEventListener('click', () => {
                if (confirm('Stop the bot?')) {
                    this.connection.send('bot_stop');
                }
            });

            // Auto-refresh stats every second while active (lightweight, no re-render)
            if (this._botStatsTimer) clearInterval(this._botStatsTimer);
            this._botStatsTimer = setInterval(() => {
                if (this.currentPanel === 'botcontrol' && this.botState.active) {
                    this.updateBotStatsDisplay();
                } else {
                    clearInterval(this._botStatsTimer);
                    this._botStatsTimer = null;
                }
            }, 1000);
        } else {
            // Setup controls
            const areaSelect = document.getElementById('bot-area-select');
            const startBtn = document.getElementById('bot-start-btn');
            const killDelay = document.getElementById('bot-kill-delay');
            const killDelayVal = document.getElementById('bot-kill-delay-val');

            // Kill delay slider
            killDelay?.addEventListener('input', () => {
                const val = (parseInt(killDelay.value) / 10).toFixed(1);
                if (killDelayVal) killDelayVal.textContent = val + 's';
            });

            // Area selection
            areaSelect?.addEventListener('change', () => {
                this.onBotAreaSelected(areaSelect.value);
            });

            // Start button
            startBtn?.addEventListener('click', () => {
                this.startBot();
            });

            // Whitelist
            document.getElementById('bot-whitelist-add')?.addEventListener('click', () => {
                this.addBotWhitelist();
            });
            document.getElementById('bot-whitelist-input')?.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') this.addBotWhitelist();
            });

            // Custom bot button
            document.getElementById('bot-custom-btn')?.addEventListener('click', () => {
                this.openCustomBotModal();
            });
        }

        // Request current bot status from server (only on first open)
        if (!skipStatusRequest) {
            this.connection.send('bot_status_request');
        }
    }

    updateBotPanel() {
        if (this.currentPanel !== 'botcontrol') return;
        const content = document.getElementById('panel-content');
        if (!content) return;
        content.innerHTML = this.renderBotPanel();
        this.bindBotEvents(true); // true = skip status request (already have fresh data)
    }

    // Lightweight update: refresh stats/progress without re-rendering the whole panel
    updateBotStatsDisplay() {
        if (this.currentPanel !== 'botcontrol') return;
        const bot = this.botState;

        // Update progress
        const stepInfo = document.querySelector('.bot-step-info');
        if (stepInfo) stepInfo.textContent = `Step ${bot.step} / ${bot.totalSteps}`;

        const fill = document.querySelector('.bot-progress-fill');
        if (fill) {
            const pct = bot.totalSteps > 0 ? Math.round((bot.step / bot.totalSteps) * 100) : 0;
            fill.style.width = pct + '%';
        }

        // Update stats
        const statEls = document.querySelectorAll('.bot-stat strong');
        if (statEls.length >= 3) {
            statEls[0].textContent = bot.stats.mobs;
            const elapsed = bot.stats.startTime ? Math.round((Date.now() - bot.stats.startTime) / 1000) : 0;
            statEls[1].textContent = `${Math.floor(elapsed / 60)}m ${elapsed % 60}s`;
            let statusText = 'Running';
            if (bot.paused) statusText = 'Paused';
            else if (bot.inCombat) statusText = `Fighting${bot.foundMob ? ' (' + bot.foundMob + ')' : ''}`;
            statEls[2].textContent = statusText;
        }
    }

    async loadBotAreas() {
        try {
            const res = await fetch(this.apiUrl('api/bots.php?action=areas'));
            const data = await res.json();
            if (data.success && data.areas) {
                this.botAreas = data.areas;
                this.botAreasLoaded = true;
                // Refresh dropdown if panel is open
                if (this.currentPanel === 'botcontrol' && !this.botState.active) {
                    const select = document.getElementById('bot-area-select');
                    if (select && select.options.length <= 1) {
                        this.updateBotPanel();
                    }
                }
            }
        } catch (e) {
            console.error('Failed to load bot areas:', e);
        }
    }

    async loadCustomBots() {
        try {
            const res = await fetch(this.apiUrl('api/bots.php?action=list'));
            const data = await res.json();
            if (data.success) {
                this.customBots = data.bots || [];
            }
        } catch (e) {
            // Non-fatal
        }
    }

    onBotAreaSelected(value) {
        const infoDiv = document.getElementById('bot-area-info');
        const startRoomDiv = document.getElementById('bot-start-room');
        const mobSection = document.getElementById('bot-mob-list-section');
        const mobList = document.getElementById('bot-mob-list');
        const mobCount = document.getElementById('bot-mob-count');
        const startBtn = document.getElementById('bot-start-btn');

        if (!value) {
            if (infoDiv) infoDiv.innerHTML = '';
            if (startRoomDiv) startRoomDiv.style.display = 'none';
            if (mobSection) mobSection.style.display = 'none';
            if (startBtn) startBtn.disabled = true;
            this._selectedBotDef = null;
            return;
        }

        let def = null;
        let isCustom = false;
        if (value.startsWith('custom:')) {
            const name = value.substring(7);
            def = this.customBots.find(b => b.name === name);
            isCustom = true;
        } else {
            def = this.botAreas.find(a => a.name === value);
        }

        if (!def) {
            if (startBtn) startBtn.disabled = true;
            return;
        }

        this._selectedBotDef = def;
        if (startBtn) startBtn.disabled = false;

        // Show area info with favorite toggle
        const pathSteps = typeof def.path === 'string' ? def.path.split(/[;\s]+/).filter(d => d).length : (def.path || []).length;
        const isFav = this.botFavorites.includes(def.name);
        const favBtn = isCustom ? '' : `<button class="bot-fav-btn${isFav ? ' active' : ''}" id="bot-fav-toggle" title="${isFav ? 'Remove from favorites' : 'Add to favorites'}">${isFav ? '★' : '☆'}</button>`;
        if (infoDiv) {
            infoDiv.innerHTML = `${favBtn} ${pathSteps} steps${def.loop ? ' &middot; Loops' : ''}`;
            document.getElementById('bot-fav-toggle')?.addEventListener('click', () => {
                this.toggleBotFavorite(def.name);
            });
        }

        // Show start room info
        if (startRoomDiv) {
            if (def.startRoom) {
                startRoomDiv.textContent = 'Start in: ' + def.startRoom;
                startRoomDiv.style.display = 'block';
            } else {
                startRoomDiv.style.display = 'none';
            }
        }

        // Show mobs
        if (def.mobs && def.mobs.length > 0 && mobSection && mobList && mobCount) {
            mobSection.style.display = 'block';
            mobCount.textContent = def.mobs.length;
            mobList.innerHTML = def.mobs.map(m =>
                `<div style="padding:2px 0;border-bottom:1px solid #222">${this.escapeHtml(m.pattern)} <span style="color:#666">&rarr;</span> <span style="color:#8f8">${this.escapeHtml(m.target || m.pattern)}</span></div>`
            ).join('');
        } else if (mobSection) {
            mobSection.style.display = 'none';
        }

        // Apply default settings from definition
        if (def.defaultDelay !== undefined) {
            const slider = document.getElementById('bot-kill-delay');
            const valSpan = document.getElementById('bot-kill-delay-val');
            if (slider) {
                slider.value = Math.round(def.defaultDelay * 10);
                if (valSpan) valSpan.textContent = def.defaultDelay.toFixed(1) + 's';
            }
        }
        if (def.loop !== undefined) {
            const loopCb = document.getElementById('bot-loop');
            if (loopCb) loopCb.checked = def.loop;
        }
        if (def.playerCheck !== undefined) {
            const pcCb = document.getElementById('bot-player-check');
            if (pcCb) pcCb.checked = def.playerCheck;
        }
    }

    async toggleBotFavorite(name) {
        const idx = this.botFavorites.indexOf(name);
        if (idx >= 0) {
            this.botFavorites.splice(idx, 1);
        } else {
            this.botFavorites.push(name);
        }
        // Save to preferences
        try {
            await fetch(this.apiUrl('api/preferences.php?action=save'), {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ preferences: { botFavorites: this.botFavorites } })
            });
        } catch (e) { /* non-fatal */ }
        // Re-render dropdown to move item to/from favorites group
        this.updateBotPanel();
        // Re-select the area
        const select = document.getElementById('bot-area-select');
        if (select) {
            select.value = name;
            this.onBotAreaSelected(name);
        }
    }

    startBot() {
        const def = this._selectedBotDef;
        if (!def) return;

        const killDelay = (parseInt(document.getElementById('bot-kill-delay')?.value || '5') / 10);
        const playerCheck = document.getElementById('bot-player-check')?.checked !== false;
        const loop = document.getElementById('bot-loop')?.checked || false;

        // Collect whitelist
        const whitelist = [];
        document.querySelectorAll('.bot-wl-name').forEach(el => {
            whitelist.push(el.textContent.trim());
        });

        this.connection.send('bot_start', {
            path: def.path,
            mobs: def.mobs || [],
            loop: loop,
            playerCheck: playerCheck,
            killDelay: killDelay,
            name: def.name,
            whitelist: whitelist
        });
    }

    addBotWhitelist() {
        const input = document.getElementById('bot-whitelist-input');
        const list = document.getElementById('bot-whitelist-list');
        if (!input || !list) return;
        const name = input.value.trim();
        if (!name) return;
        input.value = '';

        const item = document.createElement('div');
        item.style.cssText = 'display:flex;align-items:center;gap:6px;padding:3px 0';
        item.innerHTML = `<span class="bot-wl-name" style="color:#ccc">${this.escapeHtml(name)}</span>
            <button class="btn btn-danger" style="font-size:10px;padding:1px 6px;line-height:1">&times;</button>`;
        item.querySelector('button').addEventListener('click', () => item.remove());
        list.appendChild(item);
    }

    openCustomBotModal() {
        // Create modal for custom bot definition
        let modal = document.getElementById('custom-bot-modal');
        if (modal) modal.remove();

        modal = document.createElement('div');
        modal.id = 'custom-bot-modal';
        modal.className = 'modal-overlay';
        modal.innerHTML = `
            <div class="modal-content" style="max-width:500px">
                <div class="modal-header">
                    <h3>Custom Bot</h3>
                    <button class="modal-close" id="close-custom-bot">&times;</button>
                </div>
                <div class="modal-body" style="padding:15px">
                    <div class="form-group" style="margin-bottom:12px">
                        <label style="color:#ccc;font-size:13px;display:block;margin-bottom:4px">Name</label>
                        <input type="text" id="custom-bot-name" placeholder="My Bot" style="width:100%;padding:8px;background:#1a1a1a;border:1px solid #333;color:#fff;border-radius:4px">
                    </div>
                    <div class="form-group" style="margin-bottom:12px">
                        <label style="color:#ccc;font-size:13px;display:block;margin-bottom:4px">Path (semicolon-separated directions)</label>
                        <textarea id="custom-bot-path" rows="3" placeholder="n;n;e;e;s;s;w;w" style="width:100%;padding:8px;background:#1a1a1a;border:1px solid #333;color:#fff;border-radius:4px;font-family:monospace;font-size:12px;resize:vertical"></textarea>
                    </div>
                    <div class="form-group" style="margin-bottom:12px">
                        <label style="color:#ccc;font-size:13px;display:block;margin-bottom:4px">Mobs (one per line: pattern &rarr; target keyword)</label>
                        <textarea id="custom-bot-mobs" rows="4" placeholder="Red Foot Soldier > human&#10;Angry War Elephant > elephant" style="width:100%;padding:8px;background:#1a1a1a;border:1px solid #333;color:#fff;border-radius:4px;font-family:monospace;font-size:12px;resize:vertical"></textarea>
                    </div>
                    <div style="display:flex;gap:10px;justify-content:flex-end">
                        <button class="btn btn-secondary" id="custom-bot-cancel">Cancel</button>
                        <button class="btn btn-primary" id="custom-bot-save">Save Bot</button>
                    </div>
                </div>
            </div>
        `;
        document.body.appendChild(modal);

        document.getElementById('close-custom-bot').addEventListener('click', () => modal.remove());
        document.getElementById('custom-bot-cancel').addEventListener('click', () => modal.remove());
        document.getElementById('custom-bot-save').addEventListener('click', () => this.saveCustomBot(modal));
        modal.addEventListener('click', (e) => { if (e.target === modal) modal.remove(); });
    }

    async saveCustomBot(modal) {
        const name = document.getElementById('custom-bot-name')?.value.trim();
        const pathStr = document.getElementById('custom-bot-path')?.value.trim();
        const mobsStr = document.getElementById('custom-bot-mobs')?.value.trim();

        if (!name || !pathStr) {
            this.appendOutput('Bot name and path are required.', 'error');
            return;
        }

        // Parse mobs: "pattern > target" or just "pattern"
        const mobs = [];
        if (mobsStr) {
            for (const line of mobsStr.split('\n')) {
                const trimmed = line.trim();
                if (!trimmed) continue;
                const parts = trimmed.split(/\s*[>→]\s*/);
                mobs.push({
                    pattern: parts[0].trim(),
                    target: (parts[1] || parts[0]).trim()
                });
            }
        }

        const botDef = {
            name: name,
            path: pathStr,
            mobs: mobs,
            loop: false,
            playerCheck: true,
            defaultDelay: 0.5
        };

        try {
            const res = await fetch(this.apiUrl('api/bots.php?action=save'), {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ bot: botDef })
            });
            const data = await res.json();
            if (data.success) {
                this.appendOutput(`Custom bot "${name}" saved.`, 'system');
                modal.remove();
                this.loadCustomBots().then(() => this.updateBotPanel());
            } else {
                this.appendOutput(`Save failed: ${data.error}`, 'error');
            }
        } catch (e) {
            this.appendOutput(`Save error: ${e.message}`, 'error');
        }
    }

    // ─── End Bot Control Panel ────────────────────────────────

    // Load list of uploaded script files (with folder support)
    async loadScriptFilesList() {
        const container = document.getElementById('script-files-list');
        if (!container) return;

        try {
            const res = await fetch(this.apiUrl('api/scripts.php?action=list'));
            const data = await res.json();

            if (!data.success || !data.scripts || data.scripts.length === 0) {
                container.innerHTML = '<div class="folder-actions-bar"><button class="btn btn-secondary" onclick="wmtClient.createScriptFolder()">+ Folder</button></div><em style="color:#888">No script files uploaded</em>';
                return;
            }

            // Populate startup script dropdown (files only)
            const startupSelect = document.getElementById('pref-startup-script');
            if (startupSelect) {
                const currentStartup = this.preferences.startupScript || '';
                startupSelect.innerHTML = '<option value="">None</option>';
                data.scripts.filter(s => s.type === 'file').forEach(script => {
                    const selected = script.name === currentStartup ? 'selected' : '';
                    startupSelect.innerHTML += `<option value="${this.escapeHtml(script.name)}" ${selected}>${this.escapeHtml(script.name)}</option>`;
                });
            }

            // Build folder tree structure
            const tree = { files: [], folders: {} };
            for (const item of data.scripts) {
                const parts = item.name.split('/');
                if (item.type === 'folder') {
                    // Ensure folder exists in tree
                    let node = tree;
                    for (const part of parts) {
                        if (!node.folders[part]) {
                            node.folders[part] = { files: [], folders: {} };
                        }
                        node = node.folders[part];
                    }
                } else {
                    // Place file in its parent folder
                    if (parts.length === 1) {
                        tree.files.push(item);
                    } else {
                        let node = tree;
                        for (let i = 0; i < parts.length - 1; i++) {
                            if (!node.folders[parts[i]]) {
                                node.folders[parts[i]] = { files: [], folders: {} };
                            }
                            node = node.folders[parts[i]];
                        }
                        node.files.push(item);
                    }
                }
            }

            // Render tree recursively
            const renderNode = (node, path = '') => {
                let html = '';
                // Render subfolders first
                const folderNames = Object.keys(node.folders).sort((a, b) => a.localeCompare(b, undefined, {sensitivity: 'base'}));
                for (const name of folderNames) {
                    const folderPath = path ? path + '/' + name : name;
                    const escapedPath = this.escapeHtml(folderPath);
                    const isExpanded = !this._collapsedScriptFolders?.has(folderPath);
                    html += `
                        <div class="script-folder-item" data-drop-folder="${escapedPath}" onclick="wmtClient.toggleScriptFolder('${escapedPath}')">
                            <span class="folder-icon">${isExpanded ? '▼' : '▶'}</span>
                            <span class="folder-name">${this.escapeHtml(name)}/</span>
                            <button class="btn btn-sm btn-danger" onclick="event.stopPropagation(); wmtClient.deleteScriptFolder('${escapedPath}')" title="Delete folder">×</button>
                        </div>
                        <div class="script-folder-contents ${isExpanded ? '' : 'collapsed'}" data-folder="${escapedPath}">
                            ${renderNode(node.folders[name], folderPath)}
                        </div>
                    `;
                }
                // Render files
                for (const file of node.files) {
                    const filename = file.name;
                    const displayName = filename.split('/').pop();
                    const size = this.formatFileSize(file.size);
                    const escapedFilename = this.escapeHtml(filename);
                    html += `
                        <div class="script-file-item" draggable="true" data-filename="${escapedFilename}">
                            <span class="script-file-name" title="${size}" onclick="wmtClient.openScriptEditor('${escapedFilename}')" style="cursor:pointer;text-decoration:underline">${this.escapeHtml(displayName)}</span>
                            <button class="btn btn-sm" onclick="wmtClient.downloadScriptFile('${escapedFilename}')" title="Download">↓</button>
                            <button class="btn btn-sm btn-danger" onclick="wmtClient.deleteScriptFile('${escapedFilename}')" title="Delete">×</button>
                        </div>
                    `;
                }
                return html;
            };

            let html = '<div class="folder-actions-bar"><button class="btn btn-secondary" onclick="wmtClient.createScriptFolder()">+ Folder</button></div>';
            html += renderNode(tree);

            container.innerHTML = html;
            this.setupScriptDragDrop(container);
        } catch (e) {
            container.innerHTML = '<em style="color:#f66">Failed to load files</em>';
        }
    }

    // Toggle script folder expanded/collapsed
    toggleScriptFolder(folderPath) {
        if (!this._collapsedScriptFolders) {
            this._collapsedScriptFolders = new Set();
        }
        const contentsEl = document.querySelector(`.script-folder-contents[data-folder="${folderPath}"]`);
        if (contentsEl) {
            const isCollapsed = contentsEl.classList.contains('collapsed');
            contentsEl.classList.toggle('collapsed');
            // Update arrow icon
            const folderItem = contentsEl.previousElementSibling;
            if (folderItem) {
                const icon = folderItem.querySelector('.folder-icon');
                if (icon) icon.textContent = isCollapsed ? '▼' : '▶';
            }
            if (isCollapsed) {
                this._collapsedScriptFolders.delete(folderPath);
            } else {
                this._collapsedScriptFolders.add(folderPath);
            }
        }
    }

    // Create a new script folder
    async createScriptFolder() {
        const name = prompt('Enter folder name (e.g. bots):');
        if (!name || !name.trim()) return;

        const folderName = name.trim();
        if (!/^[a-zA-Z0-9_\-\/]+$/.test(folderName)) {
            alert('Invalid folder name. Use only letters, numbers, dashes, and underscores.');
            return;
        }

        try {
            const res = await fetch(this.apiUrl('api/scripts.php?action=mkdir'), {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ folder: folderName })
            });
            const data = await res.json();
            if (data.success) {
                // Ensure new folder is expanded (remove from collapsed set if present)
                if (this._collapsedScriptFolders) this._collapsedScriptFolders.delete(data.folder);
                this.loadScriptFilesList();
                this.appendOutput(`Folder created: ${data.folder}`, 'system');
            } else {
                alert(data.error || 'Failed to create folder');
            }
        } catch (e) {
            alert('Failed to create folder');
        }
    }

    // Delete a script folder
    async deleteScriptFolder(folderPath) {
        if (!confirm(`Delete folder "${folderPath}"? It must be empty.`)) return;

        try {
            const res = await fetch(this.apiUrl('api/scripts.php?action=rmdir'), {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ folder: folderPath })
            });
            const data = await res.json();
            if (data.success) {
                this.loadScriptFilesList();
                this.appendOutput(`Folder deleted: ${folderPath}`, 'system');
            } else {
                alert(data.error || 'Failed to delete folder');
            }
        } catch (e) {
            alert('Failed to delete folder');
        }
    }

    // Set up drag-and-drop for script files (event delegation, attached once)
    setupScriptDragDrop(container) {
        if (container._dragDropSetup) return;
        container._dragDropSetup = true;

        container.addEventListener('dragstart', (e) => {
            const fileItem = e.target.closest('.script-file-item');
            if (!fileItem) return;
            const filename = fileItem.dataset.filename;
            if (!filename) return;
            e.dataTransfer.setData('text/plain', filename);
            e.dataTransfer.effectAllowed = 'move';
            fileItem.classList.add('dragging');
            container.classList.add('drag-active');
        });

        container.addEventListener('dragend', (e) => {
            const fileItem = e.target.closest('.script-file-item');
            if (fileItem) fileItem.classList.remove('dragging');
            container.classList.remove('drag-active');
            container.querySelectorAll('.drag-over').forEach(el => el.classList.remove('drag-over'));
        });

        container.addEventListener('dragover', (e) => {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'move';

            // Clear previous highlights
            container.querySelectorAll('.drag-over').forEach(el => el.classList.remove('drag-over'));

            // Highlight the folder being hovered
            const folderItem = e.target.closest('.script-folder-item');
            if (folderItem) {
                folderItem.classList.add('drag-over');
            }
        });

        container.addEventListener('dragleave', (e) => {
            // Only clear if leaving the container entirely
            if (!container.contains(e.relatedTarget)) {
                container.querySelectorAll('.drag-over').forEach(el => el.classList.remove('drag-over'));
            }
        });

        container.addEventListener('drop', async (e) => {
            e.preventDefault();
            container.querySelectorAll('.drag-over').forEach(el => el.classList.remove('drag-over'));
            container.classList.remove('drag-active');

            const filename = e.dataTransfer.getData('text/plain');
            if (!filename) return;

            // Determine target folder
            const folderItem = e.target.closest('.script-folder-item');
            const folderContents = e.target.closest('.script-folder-contents');

            let targetFolder = '';
            if (folderItem) {
                targetFolder = folderItem.dataset.dropFolder || '';
            } else if (folderContents) {
                targetFolder = folderContents.dataset.folder || '';
            }
            // else: root (empty string)

            await this.moveScriptFile(filename, targetFolder);
        });
    }

    // Move a script file to a different folder (or root)
    async moveScriptFile(oldPath, targetFolder) {
        const baseName = oldPath.split('/').pop();
        const newPath = targetFolder ? targetFolder + '/' + baseName : baseName;

        // Don't move if already in the right place
        if (oldPath === newPath) return;

        try {
            const res = await fetch(this.apiUrl('api/scripts.php?action=rename'), {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ oldName: oldPath, newName: newPath })
            });
            const data = await res.json();
            if (data.success) {
                this.appendOutput(`Moved: ${oldPath} → ${newPath}`, 'system');
                this.loadScriptFilesList();
            } else {
                this.appendOutput(`Move failed: ${data.error || 'Unknown error'}`, 'error');
            }
        } catch (e) {
            this.appendOutput('Failed to move file', 'error');
        }
    }

    // Format file size for display
    formatFileSize(bytes) {
        if (bytes < 1024) return bytes + ' B';
        if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
        return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
    }

    // Download a script file
    async downloadScriptFile(filename) {
        try {
            const res = await fetch(this.apiUrl(`api/scripts.php?action=get&filename=${encodeURIComponent(filename)}`));
            const data = await res.json();

            if (!data.success) {
                alert('Failed to download: ' + (data.error || 'Unknown error'));
                return;
            }

            const blob = new Blob([data.content], { type: 'text/plain' });
            const url = URL.createObjectURL(blob);

            const a = document.createElement('a');
            a.href = url;
            a.download = filename;
            a.click();

            URL.revokeObjectURL(url);
            this.appendOutput(`Downloaded: ${filename}`, 'system');
        } catch (e) {
            alert('Failed to download file');
        }
    }

    // Delete a script file (supports paths like bots/mybot.tin)
    async deleteScriptFile(filename) {
        const displayName = filename.includes('/') ? filename : filename;
        if (!confirm(`Delete script file "${displayName}"?`)) return;

        try {
            const res = await fetch(this.apiUrl('api/scripts.php?action=delete'), {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ filename })
            });
            const data = await res.json();

            if (data.success) {
                this.appendOutput(`Deleted: ${filename}`, 'system');
                this.loadScriptFilesList();
            } else {
                alert('Failed to delete: ' + (data.error || 'Unknown error'));
            }
        } catch (e) {
            alert('Failed to delete file');
        }
    }

    // Open the script editor modal
    async openScriptEditor(filename) {
        const titleEl = document.getElementById('script-editor-title');
        const contentEl = document.getElementById('script-editor-content');
        if (!titleEl || !contentEl) return;

        // Open the modal first so CodeMirror has a laid-out host to size itself,
        // then upgrade the textarea (lazy; falls back to the plain textarea if
        // the vendored CM fails to load).
        document.getElementById('script-editor-modal').classList.add('open');
        try { await this._loadScriptCM(); this._initScriptCM(); } catch (e) { /* textarea fallback */ }

        if (filename) {
            // Edit existing file
            titleEl.textContent = filename;
            this._setScriptEditorValue('Loading...');
            this.editingScriptFilename = filename;

            try {
                const res = await fetch(this.apiUrl(`api/scripts.php?action=get&filename=${encodeURIComponent(filename)}`));
                const data = await res.json();
                if (data.success) {
                    this._setScriptEditorValue(data.content);
                } else {
                    this._setScriptEditorValue('');
                    alert('Failed to load: ' + (data.error || 'Unknown error'));
                }
            } catch (e) {
                this._setScriptEditorValue('');
                alert('Failed to load file');
            }
        } else {
            // New file
            titleEl.textContent = 'New Script';
            this._setScriptEditorValue('');
            this.editingScriptFilename = null;
        }
        if (this._scriptCM) this._scriptCM.focus();
    }

    // Save from the script editor modal. stayOpen=true (Ctrl-S) keeps editing;
    // the Save button closes as before.
    async saveScriptFromEditor(stayOpen = false) {
        let filename = this.editingScriptFilename;
        if (!filename) {
            filename = prompt('Enter filename (e.g. myscript.tin or bots/mybot.tin):');
            if (!filename) return;
            // Ensure valid extension
            if (!filename.endsWith('.tin') && !filename.endsWith('.txt')) {
                filename += '.tin';
            }
        }

        const content = this._getScriptEditorValue();

        try {
            const res = await fetch(this.apiUrl('api/scripts.php?action=save'), {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ filename, content })
            });
            const data = await res.json();

            if (data.success) {
                this.appendOutput(`Saved: ${filename}`, 'system');
                this._scriptDirty = false;
                this._scriptSetSaveBtn('saved');
                this.editingScriptFilename = filename;   // a new file keeps its name for the next Ctrl-S
                const titleEl = document.getElementById('script-editor-title');
                if (titleEl) titleEl.textContent = filename;
                if (!stayOpen) this.closeScriptEditor();
                this.loadScriptFilesList();
            } else {
                alert('Failed to save: ' + (data.error || 'Unknown error'));
            }
        } catch (e) {
            alert('Failed to save file');
        }
    }

    // Close the script editor modal
    closeScriptEditor() {
        if (this._scriptDirty && !confirm('Discard unsaved changes?')) return;
        document.getElementById('script-editor-modal')?.classList.remove('open');
        this.editingScriptFilename = null;
        this._scriptDirty = false;
    }

    // ── Script editor CodeMirror upgrade (reuses the FTP editor's vendored CM) ──
    // TinTin++ mode: command-position #commands, {}-grouping with depth-based
    // indent, $/&/* variables, %N pattern tokens, @func calls, #nop comments
    // (swallow to the ; separator — tintin-reference/parsing.md Rules 1+2),
    // \-escapes, <abc> color tags. Tokens map onto the standard CM classes so
    // one palette serves both editors.
    _defineTinTinMode() {
        if (!window.CodeMirror || this._tinModeDefined) return;
        window.CodeMirror.defineMode('tintin', (config) => ({
            startState: () => ({ depth: 0, cmdPos: true, nop: false }),
            token: (stream, state) => {
                if (stream.sol() && state.depth === 0) { state.cmdPos = true; state.nop = false; }
                if (state.nop) {   // #nop argument: comment until the ; separator (crosses lines inside braces)
                    if (stream.skipTo(';')) state.nop = false; else stream.skipToEnd();
                    return 'comment';
                }
                if (stream.eatSpace()) return null;
                const ch = stream.peek();
                if (ch === '{') { stream.next(); state.depth++; state.cmdPos = true; return 'bracket'; }
                if (ch === '}') { stream.next(); if (state.depth > 0) state.depth--; state.cmdPos = false; return 'bracket'; }
                if (ch === ';') { stream.next(); state.cmdPos = true; return 'operator'; }
                if (ch === '\\') { stream.next(); stream.next(); return 'string-2'; }   // escape pair rides to the MUD verbatim
                if (state.cmdPos && ch === '#') {
                    stream.next(); stream.eatWhile(/\w/);
                    state.cmdPos = false;
                    if (stream.current().toLowerCase() === '#nop') { state.nop = true; return 'comment'; }
                    return 'keyword';
                }
                state.cmdPos = false;
                if (ch === '$' || ch === '&' || ch === '*') {
                    stream.next();
                    if (stream.peek() === ch) { stream.next(); return 'string-2'; }   // $$ && ** = escaped literal
                    if (stream.eat('{')) { if (stream.skipTo('}')) stream.next(); else stream.skipToEnd(); return 'variable-2'; }
                    if (/[A-Za-z0-9_]/.test(stream.peek() || '')) { stream.eatWhile(/[A-Za-z0-9_]/); return 'variable-2'; }
                    return null;   // bare $ & * in prose
                }
                if (ch === '%') {
                    stream.next();
                    if (/\d/.test(stream.peek() || '')) { stream.eatWhile(/\d/); return 'atom'; }   // %0-%99 args
                    if (/[wWdDsSaApP*+.?!%]/.test(stream.peek() || '')) { stream.next(); return 'atom'; }   // pattern classes
                    return null;
                }
                if (ch === '@') {
                    stream.next();
                    if (/[A-Za-z_]/.test(stream.peek() || '')) { stream.eatWhile(/[A-Za-z0-9_]/); return 'def'; }   // @func{...}
                    return null;
                }
                if (ch === '<' && stream.match(/^<[0-9a-fA-F]{3}>/)) return 'tin-color';   // tt++ color tag
                stream.next(); return null;
            },
            indent: (state, textAfter) => {
                const back = /^\s*\}/.test(textAfter || '') ? 1 : 0;
                return Math.max(0, state.depth - back) * (config.indentUnit || 4);
            },
            electricChars: '}',
        }));
        this._tinModeDefined = true;
    }

    _ensureScriptEditorStyle() {
        if (document.getElementById('script-cm-style')) return;
        const st = document.createElement('style');
        st.id = 'script-cm-style';
        // Same dark palette as the FTP editor, scoped to this modal (the FTP CSS
        // is injected only when the wizard-gated FTP editor opens).
        st.textContent = `
        /* Definite height chain (modal 92vh → body flex → CM flex:1) with overflow
           hidden — an indefinite chain makes CM size itself to its CONTENT, so it
           thinks nothing overflows: dead scrollbar + swallowed wheel events
           (Nathan 2026-08-10). Mirrors the working FTP editor layout. */
        #script-editor-modal .modal { display:flex; flex-direction:column; height:92vh; max-height:92vh; overflow:hidden; }
        #script-editor-modal .modal-body { flex:1 1 auto; min-height:0; overflow:hidden; display:flex; flex-direction:column; }
        #script-editor-modal .CodeMirror { flex:1 1 auto; min-height:0; background:#0b0b14; color:#d6d6e0; font-family:var(--font-mono); font-size:13px; line-height:1.4; border:1px solid var(--border-color); border-radius:4px; }
        #script-editor-modal .CodeMirror-gutters { background:#0b0b14; border-right:1px solid var(--border-color); }
        #script-editor-modal .CodeMirror-linenumber { color:#5a5a78; }
        #script-editor-modal .CodeMirror-cursor { border-left:2px solid #ffd24a; }
        #script-editor-modal .CodeMirror-selected { background:#2a2a44 !important; }
        #script-editor-modal .CodeMirror-activeline-background { background:rgba(255,255,255,.03); }
        #script-editor-modal .CodeMirror-matchingbracket { color:#fff !important; background:#3a3a66; border-bottom:1px solid #89ddff; }
        #script-editor-modal .CodeMirror-nonmatchingbracket { color:#ff5370 !important; }
        #script-editor-modal .CodeMirror .cm-keyword { color:#c792ea; font-weight:600; }      /* #commands */
        #script-editor-modal .CodeMirror .cm-comment { color:#9aa4ba; font-style:italic; }    /* #nop */
        #script-editor-modal .CodeMirror .cm-variable-2 { color:#80cbc4; }                    /* $vars &vars *vars */
        #script-editor-modal .CodeMirror .cm-atom { color:#ffab70; }                          /* %N + pattern classes */
        #script-editor-modal .CodeMirror .cm-def { color:#8ad6ff; }                           /* @functions */
        #script-editor-modal .CodeMirror .cm-operator { color:#89ddff; font-weight:600; }     /* ; separators */
        #script-editor-modal .CodeMirror .cm-bracket { color:#ffcb6b; }                       /* {} grouping */
        #script-editor-modal .CodeMirror .cm-string-2 { color:#addb67; }                      /* \\-escapes + $$ literals */
        #script-editor-modal .CodeMirror .cm-tin-color { color:#dd7bdd; }                     /* <abc> color tags */
        #script-editor-modal .CodeMirror-dialog { background:#14142a; color:#d6d6e0; border-bottom:1px solid var(--border-color); }
        #script-editor-modal .CodeMirror-dialog input { background:#0b0b14; color:#d6d6e0; border:1px solid var(--border-color); }
        #script-findbar { display:flex; gap:6px; align-items:center; flex-wrap:wrap; padding:0 0 8px; }
        #script-findbar input { flex:1 1 140px; min-width:0; background:var(--bg-darker); color:var(--text-color); border:1px solid var(--border-color); border-radius:4px; padding:6px 8px; font-size:12px; }
        #script-findbar .btn { padding:6px 10px; font-size:12px; }
        #script-find-status { color:var(--text-muted); font-size:11px; white-space:nowrap; }
        #script-outline { max-width:220px; background:var(--bg-darker); color:var(--text-color); border:1px solid var(--border-color); border-radius:4px; padding:5px 6px; font-size:12px; }
        #script-wrap-btn.script-wrap-on { background:#2ecc71; border-color:#2ecc71; color:#161616; }
        #script-key-hints { color:var(--text-muted); font-size:11px; white-space:nowrap; }
        #script-save-btn.script-dirty { background:#caa300; border-color:#caa300; color:#161616; }
        #script-save-btn.script-saved { background:#2ecc71; border-color:#2ecc71; color:#161616; }
        @media (max-width:760px) { #script-key-hints { display:none; } }
        `;
        document.head.appendChild(st);
    }

    _loadScriptCM() {
        return Promise.resolve(this._ftpLoadCM()).then(() => {
            if (!window.CodeMirror) throw new Error('CodeMirror unavailable');
            this._defineTinTinMode();
            this._ensureScriptEditorStyle();
        });
    }

    _initScriptCM() {
        if (this._scriptCM || !window.CodeMirror) return;
        const ta = document.getElementById('script-editor-content');
        if (!ta) return;
        const cmSave = () => this.saveScriptFromEditor(true);   // Ctrl-S saves WITHOUT closing
        this._scriptCM = window.CodeMirror.fromTextArea(ta, {
            lineNumbers: true, mode: 'tintin', matchBrackets: true, autoCloseBrackets: true, styleActiveLine: true,
            indentUnit: 4, tabSize: 4, indentWithTabs: false, lineWrapping: false,
            foldGutter: true, gutters: ['CodeMirror-linenumbers', 'CodeMirror-foldgutter'],
            showTrailingSpace: true,
            highlightSelectionMatches: { showToken: /\w/, annotateScrollbar: true, minChars: 2 },
            extraKeys: {
                'Ctrl-S': cmSave, 'Cmd-S': cmSave,
                // FTP-style find bar (Nathan preferred it over CM's two-step dialogs)
                'Ctrl-F': () => this._scriptFocusFind('script-find'), 'Cmd-F': () => this._scriptFocusFind('script-find'),
                'Ctrl-H': () => this._scriptFocusFind('script-replace'),
                'Ctrl-G': 'jumpToLine',
                'Ctrl-Q': (cm) => cm.foldCode(cm.getCursor()),
                'Tab': (cm) => { cm.somethingSelected() ? cm.indentSelection('add') : cm.replaceSelection('    ', 'end'); },
                'Shift-Tab': (cm) => cm.indentSelection('subtract'),
            },
        });
        this._scriptCM.setSize('100%', '100%');
        this._scriptCM.on('change', () => {
            if (this._scriptLoading) return;
            this._scriptDirty = true;
            this._scriptSetSaveBtn('dirty');
            clearTimeout(this._scriptOutlineTimer);
            this._scriptOutlineTimer = setTimeout(() => this._scriptBuildOutline(), 500);
        });
        // Saved word-wrap preference
        if (localStorage.getItem('wmt_script_wrap') === '1') this._scriptToggleWrap(true);
        const outline = document.getElementById('script-outline');
        if (outline && !outline._wired) {
            outline._wired = true;
            outline.addEventListener('change', () => this._scriptOutlineJump());
            outline.addEventListener('mousedown', () => this._scriptBuildOutline());   // fresh list on open
        }
        // Find bar: Enter repeats (focus STAYS in the box — focusing CM mid-keydown
        // lands the Enter in the editor as a newline, the 2026-06-18 FTP lesson);
        // Esc jumps to the editor.
        const findIn = document.getElementById('script-find');
        const repIn = document.getElementById('script-replace');
        if (findIn && !findIn._wired) {
            findIn._wired = true;
            findIn.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') { e.preventDefault(); this._scriptFindNext(); }
                if (e.key === 'Escape') { e.preventDefault(); this._scriptCM?.focus(); }
            });
            repIn.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') { e.preventDefault(); this._scriptReplaceOne(); }
                if (e.key === 'Escape') { e.preventDefault(); this._scriptCM?.focus(); }
            });
        }
    }

    _scriptFocusFind(id) {
        const f = document.getElementById(id);
        if (f) { f.focus(); f.select(); }
    }

    _scriptFindNext() {
        const cm = this._scriptCM, term = document.getElementById('script-find')?.value;
        const status = document.getElementById('script-find-status');
        if (!cm) return;
        if (this._scriptFindMarks) { this._scriptFindMarks.clear(); this._scriptFindMarks = null; }
        if (!term) { this._cmMarkFinds(cm, '', null); if (status) status.textContent = ''; return; }
        if (cm.showMatchesOnScrollbar) this._scriptFindMarks = cm.showMatchesOnScrollbar(term, false, { className: 'CodeMirror-search-match' });
        let count = 0; const all = cm.getSearchCursor(term, { line: 0, ch: 0 }); while (all.findNext()) count++;
        let cur = cm.getSearchCursor(term, cm.getCursor('to'));
        if (!cur.findNext()) { cur = cm.getSearchCursor(term, { line: 0, ch: 0 }); if (!cur.findNext()) { this._cmMarkFinds(cm, '', null); if (status) status.textContent = 'no matches'; return; } }
        cm.setSelection(cur.from(), cur.to());
        this._cmMarkFinds(cm, term, cur.from());
        cm.scrollIntoView({ from: cur.from(), to: cur.to() }, 60);
        if (status) status.textContent = count + (count === 1 ? ' match' : ' matches');
    }

    _scriptReplaceOne() {
        const cm = this._scriptCM, term = document.getElementById('script-find')?.value;
        if (!cm || !term) return;
        const rep = document.getElementById('script-replace')?.value ?? '';
        if (cm.getSelection() === term) cm.replaceSelection(rep);
        this._scriptFindNext();
    }

    _scriptReplaceAll() {
        const cm = this._scriptCM, term = document.getElementById('script-find')?.value;
        const status = document.getElementById('script-find-status');
        if (!cm || !term) return;
        const rep = document.getElementById('script-replace')?.value ?? '';
        let cur = cm.getSearchCursor(term, { line: 0, ch: 0 }), count = 0;
        cm.operation(() => { while (cur.findNext()) { cur.replace(rep); count++; } });
        this._cmMarkFinds(cm, '', null);
        if (status) status.textContent = count ? `replaced ${count}` : 'no matches';
    }

    // Visible find highlights (2026-10-14 — locrian: "the highlight color is almost
    // impossible to see"). Before this the current hit was only the theme's selection
    // colour and the other hits only showed as scrollbar ticks. Now every hit gets
    // .cm-find-match and the current one .cm-find-current (style.css); marks live on
    // the CodeMirror instance and are replaced on each search, cleared on an empty
    // term / no matches / replace-all. Shared by the script editor and the FTP editor.
    _cmMarkFinds(cm, term, current) {
        if (!cm) return;
        (cm._wmtFindMarks || []).forEach(m => { try { m.clear(); } catch (e) {} });
        cm._wmtFindMarks = [];
        if (!term) return;
        const cur = cm.getSearchCursor(term, { line: 0, ch: 0 });
        let n = 0;
        while (cur.findNext() && n++ < 5000) {
            const from = cur.from(), to = cur.to();
            const isCur = !!current && from.line === current.line && from.ch === current.ch;
            cm._wmtFindMarks.push(cm.markText(from, to, { className: isCur ? 'cm-find-current' : 'cm-find-match' }));
        }
    }

    _scriptSetSaveBtn(state) {
        const b = document.getElementById('script-save-btn');
        if (!b) return;
        clearTimeout(this._scriptSaveBtnTimer);
        b.classList.remove('script-dirty', 'script-saved');
        if (state === 'dirty') { b.classList.add('script-dirty'); b.textContent = '● Save'; }
        else if (state === 'saved') {
            b.classList.add('script-saved'); b.textContent = '✓ Saved';
            this._scriptSaveBtnTimer = setTimeout(() => this._scriptSetSaveBtn('clean'), 1500);
        }
        else b.textContent = 'Save';
    }

    _scriptToggleWrap(force) {
        if (!this._scriptCM) return;
        const on = force === true ? true : !this._scriptCM.getOption('lineWrapping');
        this._scriptCM.setOption('lineWrapping', on);
        localStorage.setItem('wmt_script_wrap', on ? '1' : '0');
        document.getElementById('script-wrap-btn')?.classList.toggle('script-wrap-on', on);
        this._scriptCM.refresh();
    }

    // Outline: top-level (column-0) definitions worth jumping to in a big bot
    // file. #var inits are deliberately excluded — they'd flood the list.
    _scriptBuildOutline() {
        const sel = document.getElementById('script-outline');
        if (!sel || !this._scriptCM) return;
        const re = /^#(alias|action|function|ticker|event|class|button)\s*\{?\s*([^{};]+?)\s*[}{;]/i;
        const items = [];
        const count = this._scriptCM.lineCount();
        for (let i = 0; i < count; i++) {
            const line = this._scriptCM.getLine(i);
            const m = line.match(re);
            if (!m) continue;
            let label = `#${m[1].toLowerCase()} ${m[2].trim()}`;
            // #class lines come in open/close (or read/kill) PAIRS with identical
            // first args — show the subcommand so the pair doesn't read as a
            // duplicate (Nathan's screenshot 2026-08-10: "#class Corpses" twice).
            if (m[1].toLowerCase() === 'class') {
                const sub = line.match(/^#class\s*\{?[^{};]+?\}?\s*\{?\s*(\w+)/i);
                if (sub) label += ` — ${sub[1].toLowerCase()}`;
            }
            items.push({ line: i, label: label.slice(0, 48) });
        }
        const cur = sel.value;
        sel.innerHTML = '';
        const head = document.createElement('option');
        head.value = ''; head.textContent = items.length ? `Outline (${items.length})…` : 'Outline…';
        sel.appendChild(head);
        for (const it of items) {
            const o = document.createElement('option');
            o.value = String(it.line); o.textContent = it.label;
            sel.appendChild(o);
        }
        sel.value = cur && sel.querySelector(`option[value="${cur}"]`) ? cur : '';
    }

    _scriptOutlineJump() {
        const sel = document.getElementById('script-outline');
        if (!sel || !this._scriptCM || sel.value === '') return;
        const line = parseInt(sel.value, 10);
        this._scriptCM.setCursor({ line, ch: 0 });
        this._scriptCM.scrollIntoView({ line, ch: 0 }, 80);
        this._scriptCM.focus();
        sel.value = '';
    }

    _setScriptEditorValue(text) {
        this._scriptLoading = true;
        if (this._scriptCM) {
            this._scriptCM.setValue(text);
            this._scriptCM.clearHistory();
            this._scriptCM.refresh();
        } else {
            const ta = document.getElementById('script-editor-content');
            if (ta) ta.value = text;
        }
        this._scriptLoading = false;
        this._scriptDirty = false;
        this._scriptSetSaveBtn('clean');
        this._scriptBuildOutline();
        // Stale search state from the previous file
        if (this._scriptFindMarks) { this._scriptFindMarks.clear(); this._scriptFindMarks = null; }
        const fs = document.getElementById('script-find-status');
        if (fs) fs.textContent = '';
    }

    _getScriptEditorValue() {
        if (this._scriptCM) return this._scriptCM.getValue();
        const ta = document.getElementById('script-editor-content');
        return ta ? ta.value : '';
    }

    async importSettings(file) {
        try {
            const text = await file.text();
            const data = JSON.parse(text);

            if (data.appName !== 'WMT Client') {
                throw new Error('Invalid settings file');
            }

            const confirmMsg = 'Import settings? This will replace your current triggers, aliases, and preferences.';
            if (!confirm(confirmMsg)) return;

            // Use server-side import which handles class mapping
            const formData = new FormData();
            formData.append('file', file);

            const res = await fetch(this.apiUrl('api/export.php?action=import&mode=replace'), {
                method: 'POST',
                body: formData
            });

            const result = await res.json();
            if (!result.success) {
                throw new Error(result.error || 'Import failed');
            }

            // Reload all data from server to pick up class-remapped items
            await this.loadSettings();
            this.applyPreferences();
            this.sendFilteredTriggersAndAliases();

            if (this.currentPanel === 'settings') this.loadPanelContent('settings');
            this.renderScriptsSidebar();

            const parts = result.imported || [];
            let msg = `Settings imported successfully (${parts.join(', ')})`;
            if (result.classesCreated > 0) msg += ` — ${result.classesCreated} classes created`;
            this.appendOutput(msg, 'system');
        } catch (e) {
            alert('Failed to import settings: ' + e.message);
        }
    }

    // ==========================================
    // Copy from Character
    // ==========================================

    async openCopyFromCharModal() {
        const modal = document.getElementById('copy-from-char-modal');
        if (!modal) return;

        modal.classList.add('open');

        // Reset to step 1
        document.getElementById('copy-step-1').style.display = '';
        document.getElementById('copy-step-2').style.display = 'none';
        document.getElementById('copy-from-char-execute-btn').style.display = 'none';
        this._copyPreviewData = null;

        // Fetch character list
        const select = document.getElementById('copy-source-char');
        select.innerHTML = '<option value="">Loading...</option>';

        try {
            const res = await fetch(this.apiUrl('api/characters.php?action=list'));
            const data = await res.json();

            if (!data.success || !data.characters) {
                select.innerHTML = '<option value="">Failed to load characters</option>';
                return;
            }

            // Filter out current character
            const currentId = window.WMT_CONFIG.characterId;
            const others = data.characters.filter(c => c.id !== currentId);

            if (others.length === 0) {
                select.innerHTML = '<option value="">No other characters</option>';
                return;
            }

            select.innerHTML = others.map(c => {
                const server = c.server === '3s' ? ' (3S)' : '';
                const label = c.label ? ` — ${c.label}` : '';
                return `<option value="${this.escapeHtml(c.id)}">${this.escapeHtml(c.name)}${this.escapeHtml(label)}${server}</option>`;
            }).join('');
        } catch (e) {
            select.innerHTML = '<option value="">Error loading characters</option>';
        }
    }

    async loadCopyPreview() {
        const select = document.getElementById('copy-source-char');
        const sourceId = select?.value;
        if (!sourceId) { alert('Please select a source character'); return; }

        const btn = document.getElementById('copy-load-preview-btn');
        if (btn) { btn.disabled = true; btn.textContent = 'Loading...'; }

        try {
            const res = await fetch(this.apiUrl(`api/export.php?action=preview_source&source_id=${encodeURIComponent(sourceId)}`));
            const data = await res.json();
            if (!data.success) throw new Error(data.error || 'Failed to load preview');

            this._copyPreviewData = data;
            const sourceName = select.selectedOptions[0]?.text || 'Unknown';
            document.getElementById('copy-source-name').textContent = sourceName;

            // Render classes
            const classList = document.getElementById('copy-classes-list');
            let classHtml = '';

            if (data.classes && data.classes.length > 0) {
                data.classes.forEach(cls => {
                    const parts = [];
                    if (cls.triggers > 0) parts.push(`${cls.triggers} trig`);
                    if (cls.aliases > 0) parts.push(`${cls.aliases} alias`);
                    if (cls.tickers > 0) parts.push(`${cls.tickers} tick`);
                    const desc = parts.length > 0 ? ` (${parts.join(', ')})` : ' (empty)';
                    classHtml += `<label style="display:flex;align-items:center;gap:6px;padding:2px 0;cursor:pointer;font-size:0.9em;"><input type="checkbox" class="copy-class-cb" value="${this.escapeHtml(cls.id)}" style="width:auto;flex-shrink:0;"> ${this.escapeHtml(cls.name)}${desc}</label>`;
                });
            }

            // Unassigned items
            const u = data.unassigned || {};
            const uTotal = (u.triggers || 0) + (u.aliases || 0) + (u.tickers || 0);
            if (uTotal > 0) {
                const uParts = [];
                if (u.triggers > 0) uParts.push(`${u.triggers} trig`);
                if (u.aliases > 0) uParts.push(`${u.aliases} alias`);
                if (u.tickers > 0) uParts.push(`${u.tickers} tick`);
                classHtml += `<label style="display:flex;align-items:center;gap:6px;padding:2px 0;cursor:pointer;font-size:0.9em;"><input type="checkbox" id="copy-unassigned-cb" style="width:auto;flex-shrink:0;"> <em>Unassigned</em> (${uParts.join(', ')})</label>`;
            }

            if (!classHtml) {
                classHtml = '<div style="color:#666;padding:4px;">(no triggers, aliases, or tickers)</div>';
            }
            classList.innerHTML = classHtml;

            // Render scripts
            const scriptList = document.getElementById('copy-scripts-list');
            let scriptHtml = '';
            if (data.scripts && data.scripts.length > 0) {
                data.scripts.forEach(s => {
                    const size = this.formatFileSize(s.size);
                    scriptHtml += `<label style="display:flex;align-items:center;gap:6px;padding:2px 0;cursor:pointer;font-size:0.9em;"><input type="checkbox" class="copy-script-cb" value="${this.escapeHtml(s.name)}" style="width:auto;flex-shrink:0;"> ${this.escapeHtml(s.name)} <span style="color:#666;">(${size})</span></label>`;
                });
            } else {
                scriptHtml = '<div style="color:#666;padding:4px;">(no scripts)</div>';
            }
            scriptList.innerHTML = scriptHtml;

            // Wire up segmented control toggle
            document.querySelectorAll('.copy-mode-opt').forEach(opt => {
                opt.addEventListener('click', () => {
                    document.querySelectorAll('.copy-mode-opt').forEach(o => o.classList.remove('selected'));
                    opt.classList.add('selected');
                    opt.querySelector('input').checked = true;
                });
            });

            // Show step 2, hide step 1
            document.getElementById('copy-step-1').style.display = 'none';
            document.getElementById('copy-step-2').style.display = '';
            document.getElementById('copy-from-char-execute-btn').style.display = '';
        } catch (e) {
            alert('Failed to load preview: ' + e.message);
        } finally {
            if (btn) { btn.disabled = false; btn.textContent = 'Load'; }
        }
    }

    copyStepBack() {
        document.getElementById('copy-step-1').style.display = '';
        document.getElementById('copy-step-2').style.display = 'none';
        document.getElementById('copy-from-char-execute-btn').style.display = 'none';
        this._copyPreviewData = null;
    }

    copyToggleAll(section, checked) {
        if (section === 'classes') {
            document.querySelectorAll('#copy-classes-list input[type="checkbox"]').forEach(cb => cb.checked = checked);
        } else {
            document.querySelectorAll('#copy-scripts-list input[type="checkbox"]').forEach(cb => cb.checked = checked);
        }
    }

    closeCopyFromCharModal() {
        const modal = document.getElementById('copy-from-char-modal');
        if (modal) modal.classList.remove('open');
        this._copyPreviewData = null;
    }

    async executeCopyFromCharacter() {
        const sourceId = document.getElementById('copy-source-char')?.value;
        if (!sourceId) { alert('Please select a source character'); return; }

        // Gather selected classes
        const selectedClasses = [];
        document.querySelectorAll('.copy-class-cb:checked').forEach(cb => selectedClasses.push(cb.value));
        const includeUnassigned = document.getElementById('copy-unassigned-cb')?.checked ?? true;

        // Gather selected scripts
        const selectedScripts = [];
        document.querySelectorAll('.copy-script-cb:checked').forEach(cb => selectedScripts.push(cb.value));

        // Determine what types to include based on what's available
        const preview = this._copyPreviewData;
        const include = [];
        if (preview) {
            // Include types if any selected class or unassigned has items of that type
            const hasType = (type) => {
                if (includeUnassigned && (preview.unassigned?.[type] || 0) > 0) return true;
                return (preview.classes || []).some(c => selectedClasses.includes(c.id) && (c[type] || 0) > 0);
            };
            if (hasType('triggers')) include.push('triggers');
            if (hasType('aliases')) include.push('aliases');
            if (hasType('tickers')) include.push('tickers');
        } else {
            include.push('triggers', 'aliases', 'tickers');
        }

        if (include.length === 0 && selectedScripts.length === 0) {
            alert('Nothing selected to copy');
            return;
        }

        // Map unified mode to trigger mode + script collision
        const copyMode = document.querySelector('input[name="copy-mode"]:checked')?.value || 'skip';
        const mode = copyMode === 'overwrite' ? 'replace' : 'merge';
        const scriptCollision = copyMode === 'keep_both' ? 'rename' : copyMode; // skip or overwrite

        if (mode === 'replace' && include.length > 0) {
            const sourceName = document.getElementById('copy-source-name')?.textContent || 'source';
            if (!confirm(`Overwrite mode will REPLACE your current ${include.join(', ')} for the selected classes with data from ${sourceName}. Continue?`)) {
                return;
            }
        }

        const btn = document.getElementById('copy-from-char-execute-btn');
        if (btn) { btn.disabled = true; btn.textContent = 'Copying...'; }

        try {
            const body = {
                source_character_id: sourceId,
                include: include,
                mode: mode,
                selected_classes: selectedClasses.length > 0 ? selectedClasses : null,
                include_unassigned: includeUnassigned
            };
            if (selectedScripts.length > 0) {
                body.selected_scripts = selectedScripts;
                body.script_collision = scriptCollision;
            }

            const res = await fetch(this.apiUrl('api/export.php?action=copy_from'), {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body)
            });

            const data = await res.json();

            if (!data.success) {
                throw new Error(data.error || 'Copy failed');
            }

            // Reload all data
            await this.loadSettings();
            this.sendFilteredTriggersAndAliases();
            this.renderScriptsSidebar();
            this.loadScriptFilesList();

            // Show summary
            const s = data.summary || {};
            const parts = [];
            if (s.triggers !== undefined) parts.push(`${s.triggers} triggers`);
            if (s.aliases !== undefined) parts.push(`${s.aliases} aliases`);
            if (s.tickers !== undefined) parts.push(`${s.tickers} tickers`);
            if (s.classesCreated > 0) parts.push(`${s.classesCreated} classes created`);
            if (s.scriptsCopied !== undefined) parts.push(`${s.scriptsCopied} scripts copied`);
            if (s.scriptsSkipped > 0) parts.push(`${s.scriptsSkipped} scripts skipped`);

            this.appendOutput(`Copy complete (${mode}): ${parts.join(', ')}`, 'system');
            this.closeCopyFromCharModal();
        } catch (e) {
            alert('Copy failed: ' + e.message);
        } finally {
            if (btn) { btn.disabled = false; btn.textContent = 'Copy'; }
        }
    }

    // ==========================================
    // Client-side # Command Processing (TinTin++ style)
    // ==========================================

    async processClientCommand(input) {
        const trimmed = input.trim();

        // #N command - repeat N times
        // Supports: #7 e, #30 {buy dagger;dismantle dagger}
        const repeatMatch = trimmed.match(/^#(\d+)\s+(.+)$/s);
        if (repeatMatch) {
            const count = parseInt(repeatMatch[1]);
            let cmd = repeatMatch[2];
            // Strip outer braces: #30 {buy dagger;dismantle dagger} → buy dagger;dismantle dagger
            if (cmd.startsWith('{') && cmd.endsWith('}')) {
                cmd = cmd.slice(1, -1);
            }
            this.appendOutput(`Repeating ${count} times: ${cmd}`, 'system');
            for (let i = 0; i < count; i++) {
                await this.executeCommandString(cmd);
            }
            return;
        }

        // Use unified parser with GET_ONE/GET_ALL command-aware arg splitting
        const parsed = this.parseTinTinCommand(trimmed);
        if (!parsed) {
            this.appendOutput('Invalid # command syntax', 'error');
            return;
        }

        const cmdName = parsed.command;
        const args = parsed.args;
        const rest = parsed.rest;

        // Registry-driven dispatch
        const entry = CMD_DISPATCH[cmdName];
        if (!entry) {
            this.appendOutput(`Unknown command: #${cmdName}`, 'error');
            return;
        }
        if (entry.special === 'nop') return;
        if (entry.special === 'break') { this.loopBreak = true; return; }
        if (entry.special === 'continue') { this.loopContinue = true; return; }
        if (entry.async) {
            await this[entry.handler](args, rest);
        } else {
            this[entry.handler](args, rest);
        }
    }

    // #alias {pattern} {replacement}
    // Supports: #alias {name} {command} or #alias name command with multiple words
    // #alias {pattern} {replacement} {priority}
    // Priority: 1-9 (default 5), lower fires first. TinTin++ convention.
    async cmdAlias(args) {
        if (args.length === 0) {
            // No args: list all aliases
            if (this.aliases.length === 0) {
                this.appendOutput('#ALIAS: no aliases defined.', 'system');
            } else {
                this.aliases.forEach(a => {
                    const pri = a.priority !== undefined ? a.priority : 5;
                    this.appendOutput(`#ALIAS {${a.pattern}} {${a.replacement}} {${pri}}`, 'system');
                });
            }
            return;
        }

        if (args.length === 1) {
            // One arg: show matching aliases (wildcard search)
            const matching = this.aliases.filter(a => this.matchWild(a.pattern, args[0]));
            if (matching.length === 0) {
                this.appendOutput(`#ALIAS: NO MATCHES FOUND FOR {${args[0]}}.`, 'system');
            } else {
                matching.forEach(a => {
                    const pri = a.priority !== undefined ? a.priority : 5;
                    this.appendOutput(`#ALIAS {${a.pattern}} {${a.replacement}} {${pri}}`, 'system');
                });
            }
            return;
        }

        const pattern = args[0];
        const replacement = args[1];
        const priority = args[2] !== undefined ? parseFloat(args[2]) : 5;

        // Auto-detect TinTin++ pattern syntax (% wildcards, ^ anchor, etc.)
        const isTinTin = /%[*+?.dDwWsSaAcCpPuU0-9!]/.test(pattern) ||
                         pattern.startsWith('^') ||
                         (pattern.endsWith('$') && pattern.length > 1);
        const matchType = isTinTin ? 'tintin' : 'exact';

        // Check if alias already exists
        const existing = this.aliases.findIndex(a => a.pattern === pattern);
        if (existing >= 0) {
            this.aliases[existing].replacement = replacement;
            this.aliases[existing].matchType = matchType;
            this.aliases[existing].priority = priority;
            // Reassign class when inside #class {read} context
            if (this.currentScriptClass) {
                this.aliases[existing].class = this.currentScriptClass;
            }
            if (!this._silent) this.appendOutput(`#OK: #ALIAS {${pattern}} {${replacement}} @ {${priority}}.`, 'system');
        } else {
            this.aliases.push({
                id: this.generateId(),
                pattern: pattern,
                matchType: matchType,
                replacement: replacement,
                priority: priority,
                enabled: true,
                class: this.currentScriptClass || null
            });
            if (!this._silent) this.appendOutput(`#OK: #ALIAS {${pattern}} {${replacement}} @ {${priority}}.`, 'system');
        }

        await this.saveAliases();
    }

    // #unalias {pattern} - Remove alias(es) with wildcard support
    async cmdUnalias(args) {
        if (args.length < 1) {
            this.appendOutput('Usage: #unalias {pattern}', 'error');
            return;
        }

        const pattern = args[0];
        let removed = 0;
        for (let i = this.aliases.length - 1; i >= 0; i--) {
            if (this.matchWild(this.aliases[i].pattern, pattern)) {
                this._noteRemoved('aliases', [this.aliases[i]]);
                this.aliases.splice(i, 1);
                removed++;
            }
        }
        if (removed > 0) {
            if (!this._silent) this.appendOutput(`#OK: ${removed} ALIAS${removed > 1 ? 'ES' : ''} REMOVED.`, 'system');
            await this.saveAliases();
        }
    }

    // #action {pattern} {command} {priority}
    // Priority: 1-9 (default 5), lower fires first. TinTin++ convention.
    async cmdAction(args) {
        const actions = this.triggers.filter(t => t.actions?.some(a => a.type === 'command'));

        if (args.length === 0) {
            // No args: list all actions
            if (actions.length === 0) {
                this.appendOutput('#ACTION: no actions defined.', 'system');
            } else {
                actions.forEach(t => {
                    const cmd = t.actions?.filter(a => a.type === 'command').map(a => a.command).join('; ') || '';
                    const pri = t.priority !== undefined ? t.priority : 5;
                    this.appendOutput(`#ACTION {${t.pattern}} {${cmd}} {${pri}}`, 'system');
                });
            }
            return;
        }

        if (args.length === 1) {
            // One arg: show matching actions (wildcard search)
            const matching = actions.filter(t => this.matchWild(t.pattern, args[0]));
            if (matching.length === 0) {
                this.appendOutput(`#ACTION: NO MATCHES FOUND FOR {${args[0]}}.`, 'system');
            } else {
                matching.forEach(t => {
                    const cmd = t.actions?.filter(a => a.type === 'command').map(a => a.command).join('; ') || '';
                    const pri = t.priority !== undefined ? t.priority : 5;
                    this.appendOutput(`#ACTION {${t.pattern}} {${cmd}} {${pri}}`, 'system');
                });
            }
            return;
        }

        const pattern = args[0];
        const command = args[1];
        const priority = args[2] !== undefined ? parseFloat(args[2]) : 5;

        // Store pattern and command as-is using TinTin++ matchType
        // The server will handle the TinTin++ pattern matching with %1, %*, etc.

        // Update an existing command-type trigger with this pattern IN PLACE
        // (same shape as cmdAlias/cmdGag/cmdHighlight/cmdSubstitute): keep its id
        // and name so a UI rename survives the script being #read again, and so
        // the server's device-merge sees the same id instead of a fresh one.
        // 2026-10-14: this path used to delete+recreate with a new id and the
        // default name — every connect re-#read bard.txt, locrian's renames
        // vanished, and the server kept her edited copy as a duplicate row.
        // Gags/highlights/substitutes sharing the pattern are left alone.
        const defaultName = pattern.substring(0, 30);
        const matches = [];
        for (let i = 0; i < this.triggers.length; i++) {
            if (this.triggers[i].pattern === pattern &&
                this.triggers[i].actions?.some(a => a.type === 'command')) {
                matches.push(i);
            }
        }
        if (matches.length > 0) {
            // Prefer the copy the user renamed; otherwise the first one.
            let keep = matches.find(i => this.triggers[i].name && this.triggers[i].name !== defaultName);
            if (keep === undefined) keep = matches[0];
            const t = this.triggers[keep];
            t.actions = [{ type: 'command', command: command }];
            t.matchType = 'tintin';
            t.priority = priority;
            // Reassign class when inside #class {read} context
            if (this.currentScriptClass) {
                t.class = this.currentScriptClass;
            }
            // Drop any other same-pattern action copies (highest index first)
            for (let k = matches.length - 1; k >= 0; k--) {
                if (matches[k] !== keep) {
                    this._noteRemoved('triggers', [this.triggers[matches[k]]]);
                    this.triggers.splice(matches[k], 1);
                }
            }
        } else {
            this.triggers.push({
                id: this.generateId(),
                name: defaultName,
                pattern: pattern,
                matchType: 'tintin',
                actions: [{ type: 'command', command: command }],
                priority: priority,
                enabled: true,
                class: this.currentScriptClass || null
            });
        }
        if (!this._silent) this.appendOutput(`#OK: #ACTION {${pattern}} {${command}} @ {${priority}}.`, 'system');

        await this.saveTriggers();
    }

    // #unaction {pattern} - Remove action(s) with wildcard support
    async cmdUnaction(args) {
        if (args.length < 1) {
            this.appendOutput('Usage: #unaction {pattern}', 'error');
            return;
        }

        const pattern = args[0];
        let removed = 0;
        for (let i = this.triggers.length - 1; i >= 0; i--) {
            if (this.triggers[i].actions?.some(a => a.type === 'command') &&
                this.matchWild(this.triggers[i].pattern, pattern)) {
                this._noteRemoved('triggers', [this.triggers[i]]);
                this.triggers.splice(i, 1);
                removed++;
            }
        }
        if (removed > 0) {
            if (!this._silent) this.appendOutput(`#OK: ${removed} ACTION${removed > 1 ? 'S' : ''} REMOVED.`, 'system');
            await this.saveTriggers();
        }
    }

    // #ticker {name} {command} {interval} - Create/update a ticker (server-side, persistent)
    async cmdTicker(args) {
        if (args.length === 0) {
            // No args: list all tickers
            if (this.tickers.length === 0) {
                this.appendOutput('#TICKER: no tickers defined.', 'system');
            } else {
                this.tickers.forEach(t => {
                    this.appendOutput(`#TICKER {${t.name}} {${t.command}} {${t.interval}}`, 'system');
                });
            }
            return;
        }

        if (args.length === 1) {
            // One arg: show matching tickers (wildcard search)
            const matching = this.tickers.filter(t => this.matchWild(t.name, args[0]));
            if (matching.length === 0) {
                this.appendOutput(`#TICKER: NO MATCHES FOUND FOR {${args[0]}}.`, 'system');
            } else {
                matching.forEach(t => {
                    this.appendOutput(`#TICKER {${t.name}} {${t.command}} {${t.interval}}`, 'system');
                });
            }
            return;
        }

        const name = args[0];
        const command = args[1];
        // TinTin++: default interval is 60 seconds when not specified
        const interval = args[2] !== undefined ? parseFloat(args[2]) : 60;

        if (isNaN(interval) || interval <= 0) {
            this.appendOutput('#TICKER: interval must be a positive number', 'error');
            return;
        }

        // Check if ticker with this name exists
        const existing = this.tickers.find(t => t.name.toLowerCase() === name.toLowerCase());
        if (existing) {
            const unchanged = existing.command === command &&
                              existing.interval === interval &&
                              existing.enabled === true;
            existing.command = command;
            existing.interval = interval;
            existing.enabled = true;
            if (this.currentScriptClass) {
                existing.class = this.currentScriptClass;
            }
            if (!this._silent && !unchanged) {
                if (!this._silent) this.appendOutput(`#OK: #TICKER {${name}} NOW EXECUTES {${command}} EVERY {${interval}} SECONDS.`, 'system');
            }
            if (unchanged) return;
        } else {
            const ticker = {
                id: 'ticker_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9),
                name: name,
                command: command,
                interval: interval,
                enabled: true,
                class: this.currentScriptClass || null
            };
            this.tickers.push(ticker);
            if (!this._silent) {
                if (!this._silent) this.appendOutput(`#OK: #TICKER {${name}} NOW EXECUTES {${command}} EVERY {${interval}} SECONDS.`, 'system');
            }
        }

        await this.saveTickers();
    }

    // #unticker {name} - Delete ticker(s) with wildcard support
    async cmdUnticker(args) {
        if (args.length < 1) {
            this.appendOutput('Usage: #unticker {name}', 'error');
            return;
        }

        const pattern = args[0];
        let removed = 0;
        for (let i = this.tickers.length - 1; i >= 0; i--) {
            if (this.matchWild(this.tickers[i].name, pattern)) {
                this._noteRemoved('tickers', [this.tickers[i]]);
                this.tickers.splice(i, 1);
                removed++;
            }
        }
        if (removed > 0) {
            if (!this._silent) {
                if (!this._silent) this.appendOutput(`#OK: ${removed} TICKER${removed > 1 ? 'S' : ''} REMOVED.`, 'system');
            }
            await this.saveTickers();
        }
        // Also send it to the server: tickers authored at RUNTIME by trigger/event
        // bodies live only server-side, so a typed `#unticker WORLDDROP` (as the
        // trigger itself instructs) previously matched nothing here and killed
        // nothing (review F3). The server handles it authoritatively (name match +
        // wildcards) and only echoes a client_command back when a synced ticker
        // was removed — a re-sent no-op is not echoed again, so this can't loop.
        // Skipped during #read bulk loads: the post-read set_tickers sync already
        // replaces server state, and runtime tickers aren't load-time targets.
        if (!this._bulkLoading && this.connection && this.connection.connected) {
            this.connection.sendCommand(`#unticker {${pattern}}`);
        }
    }

    // #delay {seconds} {command} OR #delay {name} {command} {seconds}
    // TinTin++: 2-arg = anonymous oneshot, 3-arg = named oneshot (can be cancelled)
    cmdDelay(args) {
        if (args.length === 0) {
            // No args: list all delays
            const names = Object.keys(this.delays);
            if (names.length === 0) {
                this.appendOutput('#DELAY: no delays defined.', 'system');
            } else {
                names.forEach(name => {
                    const d = this.delays[name];
                    this.appendOutput(`#DELAY {${name}} {${d.command}} {${d.seconds}}`, 'system');
                });
            }
            return;
        }

        if (args.length === 1) {
            // One arg: show matching delays (wildcard search)
            const pattern = args[0];
            const names = Object.keys(this.delays).filter(n => this.matchWild(n, pattern));
            if (names.length === 0) {
                this.appendOutput(`#DELAY: NO MATCHES FOUND FOR {${pattern}}.`, 'system');
            } else {
                names.forEach(name => {
                    const d = this.delays[name];
                    this.appendOutput(`#DELAY {${name}} {${d.command}} {${d.seconds}}`, 'system');
                });
            }
            return;
        }

        let name, command, seconds;

        if (args.length === 2) {
            // #delay {seconds} {command} — anonymous
            seconds = parseFloat(args[0]);
            command = args[1];
            name = 'delay_' + (++this.delayCounter);
        } else {
            // #delay {name} {command} {seconds} — named
            name = args[0];
            command = args[1];
            seconds = parseFloat(args[2]);
        }

        if (isNaN(seconds) || seconds < 0) {
            this.appendOutput('#DELAY: seconds must be a non-negative number', 'error');
            return;
        }

        // Cancel existing delay with same name
        if (this.delays[name]) {
            clearTimeout(this.delays[name].timerId);
        }

        const timerId = setTimeout(() => {
            // TinTin++: substitute variables at fire time (not creation time)
            let expandedCmd = this.substituteVariables(command);
            const commands = this.parseCommands(expandedCmd);
            this._silent = true;
            commands.forEach(cmd => {
                if (cmd.startsWith('#')) {
                    this.processClientCommand(cmd);
                } else {
                    this.connection.sendCommand(cmd);
                }
            });
            this._silent = false;
            delete this.delays[name];
        }, seconds * 1000);

        this.delays[name] = { command, seconds, timerId };
        // No confirmation message - silent operation like TinTin++
    }

    // #undelay {name} - Remove delay(s) with wildcard support
    cmdUndelay(args) {
        if (args.length < 1) {
            this.appendOutput('Usage: #undelay {name}', 'error');
            return;
        }

        const pattern = args[0];
        let removed = 0;
        const names = Object.keys(this.delays);
        for (const name of names) {
            if (this.matchWild(name, pattern)) {
                clearTimeout(this.delays[name].timerId);
                delete this.delays[name];
                removed++;
            }
        }
        if (removed > 0) {
            if (!this._silent) this.appendOutput(`#OK: ${removed} DELAY${removed > 1 ? 'S' : ''} REMOVED.`, 'system');
        }
    }

    // #class {name} {option} [arg]
    // TinTin++ compliant class management
    async cmdClass(args) {
        if (args.length === 0) {
            // List all classes
            if (this.classes.length === 0) {
                this.appendOutput('#CLASS: NO CLASSES DEFINED.', 'system');
            } else {
                this.classes.forEach(cls => {
                    const triggers = this.triggers.filter(t => t.class === cls.id).length;
                    const aliases = this.aliases.filter(a => a.class === cls.id).length;
                    const tickers = this.tickers.filter(t => t.class === cls.id).length;
                    const total = triggers + aliases + tickers;
                    const status = cls.enabled === false ? ' [disabled]' : '';
                    this.appendOutput(`#CLASS {${cls.name}} {${total} items}${status}`, 'system');
                });
            }
            return;
        }

        const className = args[0];
        const action = args[1]?.toLowerCase();

        // Helper: find or create a class, returning its id
        const getOrCreateClassId = async () => {
            let cls = this.classes.find(c => c.name.toLowerCase() === className.toLowerCase());
            if (!cls) {
                await this.createClass(className);
                cls = this.classes.find(c => c.name.toLowerCase() === className.toLowerCase());
            }
            return cls ? cls.id : null;
        };

        // Find existing class
        const existing = this.classes.find(c => c.name.toLowerCase() === className.toLowerCase()) || null;

        if (!action) {
            // Just class name - create if doesn't exist, or show info
            if (existing) {
                const triggers = this.triggers.filter(t => t.class === existing.id).length;
                const aliases = this.aliases.filter(a => a.class === existing.id).length;
                const tickers = this.tickers.filter(t => t.class === existing.id).length;
                const total = triggers + aliases + tickers;
                const status = existing.enabled === false ? 'disabled' : 'enabled';
                this.appendOutput(`#CLASS {${className}} {${total} items} [${status}]`, 'system');
            } else {
                await this.createClass(className);
            }
            return;
        }

        switch (action) {
            case 'open': {
                // Push current class onto stack, then open new one
                if (this.currentScriptClass) {
                    this.classStack.push(this.currentScriptClass);
                }
                const classId = await getOrCreateClassId();
                if (classId) {
                    this.currentScriptClass = classId;
                    // Enable class if disabled
                    const cls = this.classes.find(c => c.id === classId);
                    if (cls && cls.enabled === false) {
                        await this.setClassEnabled(classId, true);
                    }
                }
                if (!this._silent) this.appendOutput(`#CLASS {${className}} OPENED.`, 'system');
                break;
            }

            case 'close':
                // Pop back to previous class from stack
                this.currentScriptClass = this.classStack.pop() || null;
                if (!this._silent) this.appendOutput(`#CLASS {${className}} CLOSED.`, 'system');
                break;

            case 'assign': {
                // One-liner: open class, execute argument, close class
                if (args.length < 3) {
                    this.appendOutput('Usage: #class {name} {assign} {commands}', 'error');
                    return;
                }
                const classId = await getOrCreateClassId();
                if (classId) {
                    // Push current class onto stack
                    if (this.currentScriptClass) {
                        this.classStack.push(this.currentScriptClass);
                    }
                    this.currentScriptClass = classId;
                    // Execute the command(s)
                    const commands = args.slice(2).join(' ');
                    await this.executeCommandString(commands);
                    // Pop back
                    this.currentScriptClass = this.classStack.pop() || null;
                }
                break;
            }

            case 'clear': {
                // Special case: empty class name targets all unassigned items
                // Must match UI definition: no class OR orphaned class (class was killed/deleted)
                if (!className) {
                    const classIds = new Set(this.classes.map(c => c.id));
                    const isUnassigned = (item) => !item.class || !classIds.has(item.class);
                    const isAssigned = (item) => item.class && classIds.has(item.class);
                    const removedTriggers = this.triggers.filter(isUnassigned).length;
                    const removedAliases = this.aliases.filter(isUnassigned).length;
                    const removedTickers = this.tickers.filter(isUnassigned).length;
                    this._noteRemoved('triggers', this.triggers.filter(isUnassigned));
                    this._noteRemoved('aliases', this.aliases.filter(isUnassigned));
                    this._noteRemoved('tickers', this.tickers.filter(isUnassigned));
                    this.triggers = this.triggers.filter(isAssigned);
                    this.aliases = this.aliases.filter(isAssigned);
                    this.tickers = this.tickers.filter(isAssigned);
                    const total = removedTriggers + removedAliases + removedTickers;
                    await Promise.all([this.saveTriggers(), this.saveAliases(), this.saveTickers()]);
                    this.sendFilteredTriggersAndAliases();
                    this.appendOutput(`#CLASS: ${total} UNASSIGNED ITEM(S) REMOVED (${removedAliases} aliases, ${removedTriggers} triggers, ${removedTickers} tickers).`, 'system');
                    if (document.getElementById('scripts-sidebar')?.classList.contains('open')) {
                        this.renderScriptsSidebar();
                    }
                    break;
                }
                // Delete all items in the class, but keep the class itself
                if (!existing) {
                    this.appendOutput(`#CLASS {${className}} NOT FOUND.`, 'error');
                    return;
                }
                const classId = existing.id;
                const removedTriggers = this.triggers.filter(t => t.class === classId).length;
                const removedAliases = this.aliases.filter(a => a.class === classId).length;
                const removedTickers = this.tickers.filter(t => t.class === classId).length;
                this._noteRemoved('triggers', this.triggers.filter(t => t.class === classId));
                this._noteRemoved('aliases', this.aliases.filter(a => a.class === classId));
                this._noteRemoved('tickers', this.tickers.filter(t => t.class === classId));
                this.triggers = this.triggers.filter(t => t.class !== classId);
                this.aliases = this.aliases.filter(a => a.class !== classId);
                this.tickers = this.tickers.filter(t => t.class !== classId);
                const removedVars = this.removeVariablesForClass(classId);
                const total = removedTriggers + removedAliases + removedTickers;
                await Promise.all([this.saveTriggers(), this.saveAliases(), this.saveTickers()]);
                this.sendFilteredTriggersAndAliases();
                if (removedVars > 0) this.syncVariablesToServer();
                this.appendOutput(`#CLASS {${className}} CLEARED: ${total} ITEM(S) REMOVED${removedVars ? ' + ' + removedVars + ' VAR(S)' : ''}.`, 'system');
                if (document.getElementById('scripts-sidebar')?.classList.contains('open')) {
                    this.renderScriptsSidebar();
                }
                break;
            }

            case 'enable':
            case 'on':
                if (!existing) {
                    this.appendOutput(`#CLASS {${className}} NOT FOUND.`, 'error');
                    return;
                }
                await this.setClassEnabled(existing.id, true);
                this.appendOutput(`#CLASS {${className}} ENABLED.`, 'system');
                break;

            case 'disable':
            case 'off':
                if (!existing) {
                    this.appendOutput(`#CLASS {${className}} NOT FOUND.`, 'error');
                    return;
                }
                await this.setClassEnabled(existing.id, false);
                this.appendOutput(`#CLASS {${className}} DISABLED.`, 'system');
                break;

            case 'kill': {
                // TinTin++ semantics: kill removes ALL items in the class.
                // The class record itself is preserved so scripts can be read into it again.
                // Matters for bot-swap workflows where a shared class (e.g. "bots") gets
                // loaded/killed/reloaded with different content — disable-only semantics
                // leaked old content into new sessions. Items are re-persisted after any
                // subsequent #read, so "kill" is a reset, not destructive data loss.
                if (!existing) {
                    this.appendOutput(`#CLASS {${className}} NOT FOUND.`, 'error');
                    return;
                }
                // If this class is currently open, close it
                if (this.currentScriptClass === existing.id) {
                    this.currentScriptClass = this.classStack.pop() || null;
                }
                // Remove from stack if present
                this.classStack = this.classStack.filter(id => id !== existing.id);

                const classId = existing.id;
                const removedTriggers = this.triggers.filter(t => t.class === classId).length;
                const removedAliases = this.aliases.filter(a => a.class === classId).length;
                const removedTickers = this.tickers.filter(t => t.class === classId).length;
                this._noteRemoved('triggers', this.triggers.filter(t => t.class === classId));
                this._noteRemoved('aliases', this.aliases.filter(a => a.class === classId));
                this._noteRemoved('tickers', this.tickers.filter(t => t.class === classId));
                this.triggers = this.triggers.filter(t => t.class !== classId);
                this.aliases = this.aliases.filter(a => a.class !== classId);
                this.tickers = this.tickers.filter(t => t.class !== classId);
                // TinTin++: kill removes the class's variables too. Sync the deletion
                // so a killed bot's vars don't persist server-side.
                const removedVars = this.removeVariablesForClass(classId);
                const total = removedTriggers + removedAliases + removedTickers;
                await Promise.all([this.saveTriggers(), this.saveAliases(), this.saveTickers()]);
                this.sendFilteredTriggersAndAliases();
                if (removedVars > 0) this.syncVariablesToServer();
                this.appendOutput(`#CLASS {${className}} KILLED: ${total} ITEM(S) REMOVED${removedVars ? ' + ' + removedVars + ' VAR(S)' : ''}.`, 'system');
                if (document.getElementById('scripts-sidebar')?.classList.contains('open')) {
                    this.renderScriptsSidebar();
                }
                break;
            }

            case 'list':
            case 'show': {
                if (!existing) {
                    this.appendOutput(`#CLASS {${className}} NOT FOUND.`, 'error');
                    return;
                }
                const classTriggers = this.triggers.filter(t => t.class === existing.id);
                const classAliases = this.aliases.filter(a => a.class === existing.id);
                const classTickers = this.tickers.filter(t => t.class === existing.id);
                if (classTriggers.length === 0 && classAliases.length === 0 && classTickers.length === 0) {
                    this.appendOutput(`#CLASS {${className}} IS EMPTY.`, 'system');
                } else {
                    classTriggers.forEach(t => {
                        const cmd = t.actions?.find(a => a.type === 'command');
                        const hasGag = t.actions?.some(a => a.type === 'gag');
                        const highlight = t.actions?.find(a => a.type === 'highlight');
                        const sub = t.actions?.find(a => a.type === 'substitute');
                        if (hasGag) {
                            this.appendOutput(`  #GAG {${t.pattern}}`, 'system');
                        } else if (sub) {
                            this.appendOutput(`  #SUB {${t.pattern}} {${sub.replacement || ''}}`, 'system');
                        } else if (highlight && !cmd) {
                            this.appendOutput(`  #HIGHLIGHT {${highlight.color || 'yellow'}} {${t.pattern}}`, 'system');
                        } else if (cmd) {
                            this.appendOutput(`  #ACTION {${t.pattern}} {${cmd.command}}`, 'system');
                        }
                    });
                    classAliases.forEach(a => {
                        this.appendOutput(`  #ALIAS {${a.pattern}} {${a.replacement}}`, 'system');
                    });
                    classTickers.forEach(t => {
                        this.appendOutput(`  #TICKER {${t.name}} {${t.command}} {${t.interval}}`, 'system');
                    });
                }
                break;
            }

            case 'read': {
                // #class {name} {read} {filename} - Open class, read file, close class
                if (args.length < 3) {
                    this.appendOutput('Usage: #class {name} {read} {filename}', 'error');
                    return;
                }
                const classId = await getOrCreateClassId();
                if (classId) {
                    // Push current class onto stack
                    if (this.currentScriptClass) {
                        this.classStack.push(this.currentScriptClass);
                    }
                    this.currentScriptClass = classId;
                    // Auto-enable the class if it was disabled — otherwise the aliases
                    // we're about to load into it won't fire and the user will be confused.
                    // Matches the behavior of `#class {name} {open}`.
                    const cls = this.classes.find(c => c.id === classId);
                    if (cls && cls.enabled === false) {
                        await this.setClassEnabled(classId, true);
                    }
                    // Read the file
                    await this.cmdRead([args[2]]);
                    // Pop back
                    this.currentScriptClass = this.classStack.pop() || null;
                }
                break;
            }

            case 'save': {
                // Save class items to in-memory snapshot
                if (!existing) {
                    this.appendOutput(`#CLASS {${className}} NOT FOUND.`, 'error');
                    return;
                }
                const classId = existing.id;
                this.classSnapshots[className.toLowerCase()] = {
                    triggers: JSON.parse(JSON.stringify(this.triggers.filter(t => t.class === classId))),
                    aliases: JSON.parse(JSON.stringify(this.aliases.filter(a => a.class === classId))),
                    tickers: JSON.parse(JSON.stringify(this.tickers.filter(t => t.class === classId)))
                };
                const total = this.classSnapshots[className.toLowerCase()].triggers.length +
                    this.classSnapshots[className.toLowerCase()].aliases.length +
                    this.classSnapshots[className.toLowerCase()].tickers.length;
                this.appendOutput(`#CLASS {${className}} SAVED: ${total} ITEM(S).`, 'system');
                break;
            }

            case 'load': {
                // Restore class items from in-memory snapshot
                const snapshot = this.classSnapshots[className.toLowerCase()];
                if (!snapshot) {
                    this.appendOutput(`#CLASS {${className}} HAS NO SAVED SNAPSHOT.`, 'error');
                    return;
                }
                const classId = await getOrCreateClassId();
                if (!classId) return;
                // Clear existing items for this class
                this._noteRemoved('triggers', this.triggers.filter(t => t.class === classId));
                this._noteRemoved('aliases', this.aliases.filter(a => a.class === classId));
                this._noteRemoved('tickers', this.tickers.filter(t => t.class === classId));
                this.triggers = this.triggers.filter(t => t.class !== classId);
                this.aliases = this.aliases.filter(a => a.class !== classId);
                this.tickers = this.tickers.filter(t => t.class !== classId);
                // Restore from snapshot, updating class id to current
                const restoredTriggers = JSON.parse(JSON.stringify(snapshot.triggers));
                restoredTriggers.forEach(t => { t.class = classId; });
                const restoredAliases = JSON.parse(JSON.stringify(snapshot.aliases));
                restoredAliases.forEach(a => { a.class = classId; });
                const restoredTickers = JSON.parse(JSON.stringify(snapshot.tickers));
                restoredTickers.forEach(t => { t.class = classId; });
                this.triggers.push(...restoredTriggers);
                this.aliases.push(...restoredAliases);
                this.tickers.push(...restoredTickers);
                const total = restoredTriggers.length + restoredAliases.length + restoredTickers.length;
                await this.saveTriggers();
                this.sendFilteredTriggersAndAliases();
                this.appendOutput(`#CLASS {${className}} LOADED: ${total} ITEM(S) RESTORED.`, 'system');
                if (document.getElementById('scripts-sidebar')?.classList.contains('open')) {
                    this.renderScriptsSidebar();
                }
                break;
            }

            case 'size': {
                // Store item count in a variable
                if (args.length < 3) {
                    this.appendOutput('Usage: #class {name} {size} {variable}', 'error');
                    return;
                }
                if (!existing) {
                    this.appendOutput(`#CLASS {${className}} NOT FOUND.`, 'error');
                    return;
                }
                const classId = existing.id;
                const count = this.triggers.filter(t => t.class === classId).length +
                    this.aliases.filter(a => a.class === classId).length +
                    this.tickers.filter(t => t.class === classId).length;
                this.setVariable(args[2], count);
                break;
            }

            case 'write': {
                // Write class to file in TinTin++ format
                if (args.length < 3) {
                    this.appendOutput('Usage: #class {name} {write} {filename}', 'error');
                    return;
                }
                if (!existing) {
                    this.appendOutput(`#CLASS {${className}} NOT FOUND.`, 'error');
                    return;
                }
                let filename = args[2];
                // Strip path separators — WMT stores in flat scripts directory
                filename = filename.replace(/^.*[\/\\]/, '');
                if (!filename.match(/\.(txt|tin)$/i)) {
                    filename += '.tin';
                }
                const content = this.exportClassToTinTin(existing);
                try {
                    const res = await fetch(this.apiUrl('api/scripts.php?action=save'), {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ filename, content })
                    });
                    const data = await res.json();
                    if (data.success) {
                        this.appendOutput(`#CLASS {${className}} WRITTEN TO {${data.filename}}.`, 'system');
                    } else {
                        this.appendOutput(`Failed to write class: ${data.error}`, 'error');
                    }
                } catch (e) {
                    this.appendOutput('Failed to write class', 'error');
                }
                break;
            }

            default:
                this.appendOutput(`Unknown class action: ${action}`, 'error');
                this.appendOutput('Valid actions: assign, clear, close, enable, disable, kill, list, load, open, read, save, size, write', 'system');
        }
    }

    // Create a new class
    async createClass(name) {
        try {
            const res = await fetch(this.apiUrl('api/classes.php?action=create'), {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name })
            });
            const data = await res.json();
            if (data.success) {
                this.classes.push(data.class);
                this.appendOutput(`Class created: ${name}`, 'system');
                this.renderScriptsSidebar();
                return data.class;
            } else {
                this.appendOutput(`Failed to create class: ${data.error}`, 'error');
            }
        } catch (e) {
            this.appendOutput('Failed to create class', 'error');
        }
        return null;
    }

    // Enable/disable a class
    async setClassEnabled(classId, enabled) {
        try {
            const res = await fetch(this.apiUrl('api/classes.php?action=update'), {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ class_id: classId, enabled })
            });
            const data = await res.json();
            if (data.success) {
                const cls = this.classes.find(c => c.id === classId);
                if (cls) {
                    cls.enabled = enabled;
                    // Fire class activation/deactivation event
                    this.fireEvent(enabled ? 'CLASS_ACTIVATED' : 'CLASS_DEACTIVATED', cls.name);
                }
                // Re-send filtered triggers/aliases to server
                this.sendFilteredTriggersAndAliases();
                // Refresh panels if open
                if (this.currentPanel === 'triggers') this.loadPanelContent('triggers');
                if (this.currentPanel === 'aliases') this.loadPanelContent('aliases');
                // Refresh scripts sidebar if open
                if (document.getElementById('scripts-sidebar')?.classList.contains('open')) {
                    this.renderScriptsSidebar();
                }
            }
        } catch (e) {
            this.appendOutput('Failed to update class', 'error');
        }
    }

    // Delete a class
    async deleteClass(classId, deleteItems = false) {
        try {
            const res = await fetch(this.apiUrl('api/classes.php?action=delete'), {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ class_id: classId, delete_items: deleteItems })
            });
            const data = await res.json();
            if (data.success) {
                // Remove from local array
                this.classes = this.classes.filter(c => c.id !== classId);
                // Update local triggers/aliases to remove class reference
                if (!deleteItems) {
                    this.triggers.forEach(t => {
                        if (t.class === classId) t.class = null;
                    });
                    this.aliases.forEach(a => {
                        if (a.class === classId) a.class = null;
                    });
                    this.tickers.forEach(t => {
                        if (t.class === classId) t.class = null;
                    });
                } else {
                    // Remove items with this class
                    this._noteRemoved('triggers', this.triggers.filter(t => t.class === classId));
                    this._noteRemoved('aliases', this.aliases.filter(a => a.class === classId));
                    this._noteRemoved('tickers', this.tickers.filter(t => t.class === classId));
                    this.triggers = this.triggers.filter(t => t.class !== classId);
                    this.aliases = this.aliases.filter(a => a.class !== classId);
                    this.tickers = this.tickers.filter(t => t.class !== classId);
                }
                // Re-send to server
                this.sendFilteredTriggersAndAliases();
                // Refresh panels if open
                if (this.currentPanel === 'triggers') this.loadPanelContent('triggers');
                if (this.currentPanel === 'aliases') this.loadPanelContent('aliases');
                // Refresh scripts sidebar if open
                if (document.getElementById('scripts-sidebar')?.classList.contains('open')) {
                    this.renderScriptsSidebar();
                }
            }
        } catch (e) {
            this.appendOutput('Failed to delete class', 'error');
        }
    }

    // #info - show current state
    cmdInfo(args) {
        const type = args[0]?.toLowerCase() || 'all';

        if (type === 'all' || type === 'aliases') {
            this.appendOutput(`Aliases: ${this.aliases.length}`, 'system');
        }
        if (type === 'all' || type === 'triggers' || type === 'actions') {
            this.appendOutput(`Triggers/Actions: ${this.triggers.length}`, 'system');
        }
        if (type === 'all' || type === 'classes') {
            const enabled = this.classes.filter(c => c.enabled !== false).length;
            this.appendOutput(`Classes: ${this.classes.length} (${enabled} enabled)`, 'system');
        }
        if (type === 'all' || type === 'tickers') {
            this.appendOutput(`Tickers: ${Object.keys(this.tickers).length}`, 'system');
        }
        if (type === 'all' || type === 'delays') {
            this.appendOutput(`Delays: ${Object.keys(this.delays).length}`, 'system');
        }
    }

    // #grep [page] {pattern} - search scrollback buffer
    cmdGrep(args, rest) {
        // Parse arguments: optional page number followed by pattern in braces or bare
        let page = 1;
        let pattern = '';

        if (rest && rest.trim()) {
            const trimmed = rest.trim();
            // Check for page number as first arg: #grep 2 {pattern} or #grep 2 pattern
            const pageMatch = trimmed.match(/^(-?\d+)\s+(.+)$/);
            if (pageMatch) {
                page = parseInt(pageMatch[1], 10);
                pattern = pageMatch[2];
            } else {
                pattern = trimmed;
            }
            // Strip surrounding braces if present
            if (pattern.startsWith('{') && pattern.endsWith('}')) {
                pattern = pattern.slice(1, -1);
            }
        }

        if (!pattern) {
            this.appendOutput('Syntax: #grep [page] {pattern}', 'system');
            this.appendOutput('  Search scrollback buffer for matching lines.', 'system');
            this.appendOutput('  Supports TinTin++ patterns (%*) and regex.', 'system');
            this.appendOutput('  Example: #grep {You hit}', 'system');
            this.appendOutput('  Example: #grep 2 {You hit}  (page 2)', 'system');
            this.appendOutput('  Example: #grep {%* hits %*}  (TinTin++ wildcard)', 'system');
            return;
        }

        // Compile regex — auto-detect TinTin++ pattern vs pure regex
        let regex;
        try {
            const isTinTin = /%[*+?.dDwWsSaAcCpPuU0-9!]/.test(pattern) ||
                              pattern.startsWith('^') || pattern.endsWith('$');
            if (isTinTin) {
                regex = new RegExp(this.tinTinToRegex(pattern));
            } else {
                // Try as regex first; if invalid, treat as literal substring
                regex = new RegExp(pattern);
            }
        } catch (e) {
            // Fall back to literal substring match
            const escaped = pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            regex = new RegExp(escaped);
        }

        // Collect matching lines from MUD output (search all .line.mud elements)
        const output = document.getElementById('mud-output');
        if (!output) return;

        const lines = output.querySelectorAll('div.line.mud');
        const matches = [];

        // Search from end to start (most recent first)
        for (let i = lines.length - 1; i >= 0; i--) {
            const text = lines[i].textContent;
            if (regex.test(text)) {
                matches.push(text);
            }
        }

        if (matches.length === 0) {
            this.appendOutput(`#GREP: No matches found for {${pattern}}`, 'system');
            return;
        }

        // Pagination: 50 per page
        const perPage = 50;
        const totalPages = Math.ceil(matches.length / perPage);
        const reverse = page < 0;
        const absPage = Math.min(Math.abs(page) || 1, totalPages);

        // Get the slice for this page
        let pageMatches;
        if (reverse) {
            // Negative page: oldest first (reverse the matches array, then paginate)
            const reversed = matches.slice().reverse();
            const start = (absPage - 1) * perPage;
            pageMatches = reversed.slice(start, start + perPage);
        } else {
            const start = (absPage - 1) * perPage;
            pageMatches = matches.slice(start, start + perPage);
        }

        const showing = pageMatches.length;
        const pageLabel = reverse ? `-${absPage}` : `${absPage}`;

        // Build TinTin++-style header/footer
        const headerText = ` GREP PAGE ${pageLabel} OF ${totalPages}: ${pattern} `;
        const footerText = ` ${showing} OF ${matches.length} MATCHES `;
        const borderLen = 68;
        const headerPad = Math.max(0, borderLen - headerText.length);
        const footerPad = Math.max(0, borderLen - footerText.length);
        const headerLeft = Math.floor(headerPad / 2);
        const headerRight = headerPad - headerLeft;
        const footerLeft = Math.floor(footerPad / 2);
        const footerRight = footerPad - footerLeft;

        const header = '#'.repeat(headerLeft) + headerText + '#'.repeat(headerRight);
        const footer = '#'.repeat(footerLeft) + footerText + '#'.repeat(footerRight);

        this.appendOutput(header, 'system');
        for (const line of pageMatches) {
            this.appendOutput(line, 'system');
        }
        this.appendOutput(footer, 'system');
    }

    // #help - show available commands
    cmdHelp(args) {
        // Per-command help: #help {command}
        if (args && args.length > 0) {
            const lookup = args[0].replace(/^#/, '').toLowerCase();
            const entry = CMD_DISPATCH[lookup];
            if (!entry) {
                this.appendOutput(`#HELP: Unknown command '#${lookup}'. Type #commands to list all.`, 'system');
                return;
            }
            this.appendOutput(`#${entry.name.toUpperCase()}`, 'system');
            if (entry.syntax) this.appendOutput(`  Syntax: ${entry.syntax}`, 'system');
            this.appendOutput(`  ${entry.description}`, 'system');
            if (entry.abbrevs && entry.abbrevs.length > 0) {
                this.appendOutput(`  Abbreviations: ${entry.abbrevs.map(a => '#' + a).join(', ')}`, 'system');
            }
            if (entry.category) this.appendOutput(`  Category: ${entry.category}`, 'system');
            if (entry.serverInline) this.appendOutput(`  Runs server-side in trigger/alias chains`, 'system');
            return;
        }

        // No args: show curated help (unchanged)
        this.appendOutput('Available # commands:', 'system');
        this.appendOutput('  #N command          - Repeat command N times', 'system');
        this.appendOutput('', 'system');
        this.appendOutput('Aliases & Triggers:', 'system');
        this.appendOutput('  #alias {name} {cmd} - Create alias', 'system');
        this.appendOutput('  #unalias {name}     - Remove alias', 'system');
        this.appendOutput('  #action {pat} {cmd} - Create trigger (TinTin++ patterns)', 'system');
        this.appendOutput('  #unaction {pattern} - Remove trigger', 'system');
        this.appendOutput('  #gag {pattern}      - Gag lines matching pattern', 'system');
        this.appendOutput('  #ungag {pattern}    - Remove gag', 'system');
        this.appendOutput('  #highlight {pat} {color} - Highlight matching lines', 'system');
        this.appendOutput('  #unhighlight {pat}  - Remove highlight', 'system');
        this.appendOutput('', 'system');
        this.appendOutput('Variables & Math:', 'system');
        this.appendOutput('  #var {name} {value} - Set variable ($name to use)', 'system');
        this.appendOutput('  #var {n[key]} {val} - Set nested: $n[key], $n[k][k2]', 'system');
        this.appendOutput('  #unvar {name}       - Remove variable', 'system');
        this.appendOutput('  #math {var} {expr}  - Calculate and store result', 'system');
        this.appendOutput('  #format {var} {fmt} - Format string (like printf)', 'system');
        this.appendOutput('  #replace {var} {old} {new} - Replace text in variable', 'system');
        this.appendOutput('  (Use &var[] for size, $var[+1]/-1 for first/last)', 'system');
        this.appendOutput('', 'system');
        this.appendOutput('Control Flow:', 'system');
        this.appendOutput('  #if {cond} {cmds}   - Conditional execution', 'system');
        this.appendOutput('  #loop {s} {e} {v} {cmds} - Loop from start to end', 'system');
        this.appendOutput('  #foreach {list} {v} {cmds} - Iterate over list', 'system');
        this.appendOutput('  #break              - Exit current loop', 'system');
        this.appendOutput('  #continue           - Skip to next iteration', 'system');
        this.appendOutput('', 'system');
        this.appendOutput('Lists:', 'system');
        this.appendOutput('  #list {var} add {items} - Add items to list', 'system');
        this.appendOutput('  #list {var} create {items} - Create new list', 'system');
        this.appendOutput('  #list {var} get {idx} {result} - Get item', 'system');
        this.appendOutput('  #list {var} size {result} - Get list size', 'system');
        this.appendOutput('  #list {var} delete {idx} - Delete item', 'system');
        this.appendOutput('  #list {var} find {item} {result} - Find item index', 'system');
        this.appendOutput('', 'system');
        this.appendOutput('Display & Sound:', 'system');
        this.appendOutput('  #showme {msg} [row] - Display message (or in split row)', 'system');
        this.appendOutput('  #echo {msg}         - Same as #showme', 'system');
        this.appendOutput('  #bell               - Play alert sound', 'system');
        this.appendOutput('  #send {text}        - Send raw text to MUD', 'system');
        this.appendOutput('  #split {top} [bot]  - Create split status areas', 'system');
        this.appendOutput('  #unsplit            - Remove split screen', 'system');
        this.appendOutput('  #mip [reload|on|off] - Reload/enable/disable MIP', 'system');
        this.appendOutput('', 'system');
        this.appendOutput('Timing:', 'system');
        this.appendOutput('  #ticker {name} {cmd} {secs} - Repeat every N seconds', 'system');
        this.appendOutput('  #unticker {name}    - Stop ticker', 'system');
        this.appendOutput('  #delay {secs} {cmd} - Execute after N seconds', 'system');
        this.appendOutput('  #undelay {name}     - Cancel named delay', 'system');
        this.appendOutput('', 'system');
        this.appendOutput('Classes & Scripts:', 'system');
        this.appendOutput('  #class                     - List all classes', 'system');
        this.appendOutput('  #class {name}              - Create class or show info', 'system');
        this.appendOutput('  #class {name} on           - Enable class', 'system');
        this.appendOutput('  #class {name} off          - Disable class (items preserved)', 'system');
        this.appendOutput('  #class {name} kill         - Delete all items in class (class kept)', 'system');
        this.appendOutput('  #class {name} list         - List items in class', 'system');
        this.appendOutput('  #class {name} read {file}  - Read script file into class', 'system');
        this.appendOutput('  #class {name} write {file} - Save class to script file', 'system');
        this.appendOutput('  #read {filename}           - Load and execute script file', 'system');
        this.appendOutput('  #scripts                   - List available script files', 'system');
        this.appendOutput('', 'system');
        this.appendOutput('Speedwalk & Config:', 'system');
        this.appendOutput('  #config {opt} {val} - Set config (SPEEDWALK, DEADMAN)', 'system');
        this.appendOutput('  #pathdir {d} {r} {c} - Define direction mapping', 'system');
        this.appendOutput('  #unpathdir {dir}    - Remove direction mapping', 'system');
        this.appendOutput('', 'system');
        this.appendOutput('Prompts:', 'system');
        this.appendOutput('  #prompt {pat} {txt} [row] - Capture to status bar', 'system');
        this.appendOutput('  #unprompt {pattern} - Remove prompt', 'system');
        this.appendOutput('', 'system');
        this.appendOutput('Search:', 'system');
        this.appendOutput('  #grep [page] {pattern} - Search scrollback (regex)', 'system');
        this.appendOutput('', 'system');
        this.appendOutput('Other:', 'system');
        this.appendOutput('  #info [type]        - Show counts', 'system');
        this.appendOutput('  #nop {comment}      - Comment (ignored)', 'system');
        this.appendOutput('  #help               - Show this help', 'system');
        this.appendOutput('  #commands           - List all commands', 'system');
        this.appendOutput('', 'system');
        this.appendOutput('Functions:', 'system');
        this.appendOutput('  #function {name} {body} - Define function (call with @name{})', 'system');
        this.appendOutput('  #unfunction {name}  - Remove function', 'system');
        this.appendOutput('  #return {value}     - Return value from function', 'system');
        this.appendOutput('  #local {var} {val}  - Set local variable (scoped)', 'system');
        this.appendOutput('  #unlocal {var}      - Remove local variable', 'system');
        this.appendOutput('', 'system');
        this.appendOutput('Switch/Case:', 'system');
        this.appendOutput('  #switch {val} {#case {v1} {cmd};#default {cmd}}', 'system');
        this.appendOutput('', 'system');
        this.appendOutput('Events:', 'system');
        this.appendOutput('  #event {name} {cmd} - Hook into event', 'system');
        this.appendOutput('  #unevent {name}     - Remove event handler', 'system');
        this.appendOutput('  Events: SESSION_CONNECTED, SESSION_DISCONNECTED,', 'system');
        this.appendOutput('          VARIABLE_UPDATE, CLASS_ACTIVATED, CLASS_DEACTIVATED', 'system');
    }

    cmdCommands(args) {
        const filter = (args && args.length > 0) ? args[0].toLowerCase() : null;
        // Deduplicate: only show canonical entries (skip abbreviation aliases)
        const seen = new Set();
        const entries = [];
        for (const entry of COMMAND_REGISTRY) {
            if (seen.has(entry.name)) continue;
            seen.add(entry.name);
            if (filter) {
                const haystack = entry.name + ' ' + entry.abbrevs.join(' ') + ' ' + entry.description;
                if (!haystack.toLowerCase().includes(filter)) continue;
            }
            entries.push(entry);
        }
        entries.sort((a, b) => a.name.localeCompare(b.name));

        this.appendOutput(`#COMMANDS: Available commands (${entries.length}):`, 'system');

        // Build 4-column layout
        const cols = 4;
        const labels = entries.map(e => {
            const abbr = e.abbrevs.length > 0 ? ` (${e.abbrevs[0]})` : '';
            return `#${e.name}${abbr}`;
        });
        const maxLen = Math.max(...labels.map(l => l.length)) + 2;
        const padTo = Math.min(maxLen, 24);

        for (let i = 0; i < labels.length; i += cols) {
            const row = labels.slice(i, i + cols).map(l => ('  ' + l).padEnd(padTo + 2)).join('');
            this.appendOutput(row, 'system');
        }

        if (filter) {
            this.appendOutput(`  (filtered by '${filter}')`, 'system');
        }
        this.appendOutput('  Type #help {command} for details.', 'system');
    }

    // ==========================================
    // Function Commands (#function, #return, @name{})
    // ==========================================

    // #function {name} {body}
    // Creates a function that can be called with @name{args}
    cmdFunction(args) {
        if (args.length === 0) {
            // List all functions
            const names = Object.keys(this.functions);
            if (names.length === 0) {
                this.appendOutput('No functions defined.', 'system');
            } else {
                this.appendOutput('Functions:', 'system');
                names.forEach(name => {
                    this.appendOutput(`  @${name}{} = ${this.functions[name].body}`, 'system');
                });
            }
            return;
        }

        if (args.length < 2) {
            this.appendOutput('Usage: #function {name} {body}', 'error');
            return;
        }

        const name = args[0].toLowerCase();
        const body = args[1];

        this.functions[name] = { body };
        this.syncFunctionsToServer();
        this.appendOutput(`Function @${name}{} defined.`, 'system');
    }

    // #unfunction {name}
    cmdUnfunction(args) {
        if (args.length === 0) {
            this.appendOutput('Usage: #unfunction {name}', 'error');
            return;
        }

        const name = args[0].toLowerCase();
        if (this.functions[name]) {
            delete this.functions[name];
            this.syncFunctionsToServer();
            this.appendOutput(`Function @${name}{} removed.`, 'system');
        } else {
            this.appendOutput(`Function @${name}{} not found.`, 'error');
        }
    }

    // #return {value}
    // Sets the result for the current function call
    cmdReturn(args, rest) {
        // The return value is stored in a special variable that the function caller reads
        const value = args.length > 0 ? this.substituteVariables(args[0]) : '';
        this.setVariable('result', value);
    }

    // Call a function by name with arguments
    // Returns the result (from #return or $result variable)
    callFunction(name, argString) {
        const func = this.functions[name.toLowerCase()];
        if (!func) {
            return `@${name}{${argString}}`; // Return unchanged if function not found
        }

        // Push a new local scope
        this.localScopes.push({});

        // Parse arguments (semicolon-separated)
        const funcArgs = argString ? argString.split(';').map(a => a.trim()) : [];

        // Set %0 through %99 for arguments
        this.setLocalVariable('%0', argString || '');
        funcArgs.forEach((arg, i) => {
            this.setLocalVariable(`%${i + 1}`, arg);
        });

        // Clear result
        this.setLocalVariable('result', '');

        // Execute the function body
        this.executeCommandString(func.body);

        // Get the result
        const result = this.getVariable('result') || '';

        // Pop the local scope
        this.localScopes.pop();

        return result;
    }

    // ==========================================
    // Local Variable Commands (#local, #unlocal)
    // ==========================================

    // #local {name} {value}
    cmdLocal(args) {
        if (args.length < 1) {
            this.appendOutput('Usage: #local {name} {value}', 'error');
            return;
        }

        const name = args[0];
        const value = args.length > 1 ? this.substituteVariables(args[1]) : '';

        this.setLocalVariable(name, value);
    }

    // #unlocal {name}
    cmdUnlocal(args) {
        if (args.length < 1) {
            this.appendOutput('Usage: #unlocal {name}', 'error');
            return;
        }

        const name = args[0];
        // Remove from current scope if exists
        if (this.localScopes.length > 0) {
            delete this.localScopes[this.localScopes.length - 1][name];
        }
    }

    // Set a local variable in the current scope
    setLocalVariable(name, value) {
        if (this.localScopes.length === 0) {
            // No local scope, use global
            this.setVariable(name, value);
            return;
        }
        this.localScopes[this.localScopes.length - 1][name] = value;
    }

    // Get a variable, checking local scopes first (innermost to outermost), then global
    getVariableWithScope(name) {
        // Check local scopes from innermost to outermost
        for (let i = this.localScopes.length - 1; i >= 0; i--) {
            if (name in this.localScopes[i]) {
                return this.localScopes[i][name];
            }
        }
        // Fall back to global
        return this.getVariable(name);
    }

    // ==========================================
    // Switch/Case Commands (#switch, #case, #default)
    // ==========================================

    // #switch {value} {#case {v1} {cmd1};#case {v2} {cmd2};#default {cmd}}
    cmdSwitch(args, rest) {
        if (args.length < 2) {
            this.appendOutput('Usage: #switch {value} {cases}', 'error');
            return;
        }

        const switchValue = this.substituteVariables(args[0]);
        const casesBlock = args[1];

        // Parse the cases block to find #case and #default
        // Format: #case {value} {commands};#case {value2} {commands2};#default {commands}
        const caseRegex = /#(case|default)\s*(?:\{([^}]*)\})?\s*\{([^}]*(?:\{[^}]*\}[^}]*)*)\}/gi;
        let match;
        let matched = false;
        let defaultCmd = null;

        while ((match = caseRegex.exec(casesBlock)) !== null) {
            const type = match[1].toLowerCase();
            const caseValue = match[2];
            const commands = match[3];

            if (type === 'default') {
                defaultCmd = commands;
            } else if (type === 'case' && !matched) {
                // Check if this case matches
                const expandedCaseValue = this.substituteVariables(caseValue);
                if (switchValue === expandedCaseValue) {
                    this.executeCommandString(commands);
                    matched = true;
                }
            }
        }

        // Execute default if no case matched
        if (!matched && defaultCmd) {
            this.executeCommandString(defaultCmd);
        }
    }

    // ==========================================
    // Event Commands (#event, #unevent)
    // ==========================================

    // Supported events:
    // SESSION_CONNECTED - when WebSocket connects
    // SESSION_DISCONNECTED - when WebSocket disconnects
    // SESSION_RESUMED - when session is resumed after reconnect
    // VARIABLE_UPDATE {varname} - when a variable is changed
    // CLASS_ACTIVATED {classname} - when a class is enabled
    // CLASS_DEACTIVATED {classname} - when a class is disabled

    // #event {name} {commands}
    cmdEvent(args) {
        if (args.length === 0) {
            // List all events
            const eventNames = Object.keys(this.eventHandlers);
            if (eventNames.length === 0) {
                this.appendOutput('No event handlers defined.', 'system');
            } else {
                this.appendOutput('Event handlers:', 'system');
                eventNames.forEach(name => {
                    const handlers = this.eventHandlers[name];
                    handlers.forEach(h => {
                        this.appendOutput(`  ${name} = ${h.body}`, 'system');
                    });
                });
            }
            return;
        }

        if (args.length < 2) {
            this.appendOutput('Usage: #event {name} {commands}', 'error');
            return;
        }

        const eventName = args[0].toUpperCase();
        const body = args[1];

        if (!this.eventHandlers[eventName]) {
            this.eventHandlers[eventName] = [];
        }
        this.eventHandlers[eventName].push({ body });
        // Sync immediately so a runtime #event fires server-side right away —
        // previously it only reached the server on the next bulk push.
        this.syncEventsToServer();
        this.appendOutput(`Event handler for ${eventName} added.`, 'system');
    }

    // #unevent {name}
    cmdUnevent(args) {
        if (args.length === 0) {
            this.appendOutput('Usage: #unevent {name}', 'error');
            return;
        }

        const eventName = args[0].toUpperCase();
        if (this.eventHandlers[eventName]) {
            delete this.eventHandlers[eventName];
            // Sync immediately: deliberate deletions must reach the server even
            // though the connect-time bulk push skips an empty handler set.
            this.syncEventsToServer();
            this.appendOutput(`Event handlers for ${eventName} removed.`, 'system');
        } else {
            this.appendOutput(`No event handlers for ${eventName}.`, 'error');
        }
    }

    // Fire an event - executes all handlers for that event
    fireEvent(eventName, eventArg = '') {
        const handlers = this.eventHandlers[eventName.toUpperCase()];
        if (!handlers || handlers.length === 0) return;

        // Push a local scope for event arguments
        this.localScopes.push({});
        if (eventArg) {
            this.setLocalVariable('%0', eventArg);
            this.setLocalVariable('%1', eventArg);
        }

        // Suppress confirmations (#OK: #VARIABLE...) — events are programmatic, not interactive
        const wasSilent = this._silent;
        this._silent = true;

        handlers.forEach(handler => {
            try {
                this.executeCommandString(handler.body);
            } catch (e) {
                console.error(`Error in event handler for ${eventName}:`, e);
            }
        });

        this._silent = wasSilent;
        this.localScopes.pop();
    }

    // Preprocess a .tin script file matching TinTin++ read_file() from files.c.
    // Two key behaviors:
    //   1. Inside braces (depth > 0): newlines collapse into spaces, whitespace is normalized.
    //      This turns multi-line commands into single lines before execution.
    //   2. At depth 0: newlines are preserved as command boundaries.
    // Also strips /* */ block comments and // line comments.
    preprocessScript(content) {
        let out = '';
        let depth = 0;     // Brace nesting depth
        let inComment = false; // Inside /* */ block comment
        let i = 0;

        while (i < content.length) {
            const ch = content[i];
            const next = content[i + 1] || '';

            // Block comment start
            if (!inComment && ch === '/' && next === '*') {
                inComment = true;
                i += 2;
                continue;
            }

            // Block comment end
            if (inComment && ch === '*' && next === '/') {
                inComment = false;
                i += 2;
                continue;
            }

            // Skip everything inside block comments
            if (inComment) {
                i++;
                continue;
            }

            // Line comment: skip to end of line (only at depth 0)
            if (depth === 0 && ch === '/' && next === '/') {
                while (i < content.length && content[i] !== '\n') i++;
                continue;
            }

            // Track brace depth
            if (ch === '{') {
                depth++;
                out += ch;
                i++;
                continue;
            }

            if (ch === '}') {
                depth = Math.max(0, depth - 1);
                out += ch;
                i++;
                continue;
            }

            // Newline handling — matching read_file() from files.c
            if (ch === '\n' || ch === '\r') {
                if (ch === '\r' && next === '\n') i++; // Skip \r\n pair
                i++;

                // Strip trailing whitespace from output (both depth 0 and depth > 0)
                while (out.length > 0 && (out[out.length - 1] === ' ' || out[out.length - 1] === '\t')) {
                    out = out.slice(0, -1);
                }

                if (depth > 0) {
                    // Inside braces: skip leading whitespace on next line, insert single space.
                    // This collapses multi-line brace blocks into one line.
                    while (i < content.length && (content[i] === ' ' || content[i] === '\t')) {
                        i++;
                    }
                    // Don't add space right after { or right before }
                    const lastCh = out.length > 0 ? out[out.length - 1] : '';
                    const nextCh = i < content.length ? content[i] : '';
                    if (lastCh !== '{' && nextCh !== '}' && nextCh !== '\n' && nextCh !== '\r') {
                        out += ' ';
                    }
                } else {
                    // At depth 0: look ahead past whitespace (matching TinTin++ read_file).
                    // If the next non-whitespace char is '{', replace newline with space
                    // to join lines (e.g. #ALIAS {name}\n{ body } → single line).
                    // Otherwise keep the newline as a command boundary.
                    let peek = i;
                    while (peek < content.length && (content[peek] === ' ' || content[peek] === '\t' || content[peek] === '\r' || content[peek] === '\n')) {
                        peek++;
                    }
                    if (peek < content.length && content[peek] === '{') {
                        // Next meaningful char is '{' — join to previous line.
                        // Skip all whitespace up to the '{' so main loop sees it next.
                        i = peek;
                        out += ' ';
                    } else {
                        // Normal command boundary
                        out += '\n';
                    }
                }
                continue;
            }

            // Regular character
            out += ch;
            i++;
        }

        return out;
    }

    // #read {filename} - Load and execute TinTin++ script file
    async cmdRead(args) {
        if (args.length < 1) {
            this.appendOutput('Usage: #read {filename}', 'error');
            return;
        }

        let filename = args[0];
        // Strip leading slashes (paths are relative to scripts dir)
        filename = filename.replace(/^\/+/, '');
        // Add extension if not present
        if (!filename.match(/\.(txt|tin)$/i)) {
            filename += '.tin';
        }

        // Track read chain for debugging nested #read calls
        if (!this._readStack) this._readStack = [];
        const calledFrom = this._readStack.length ? this._readStack[this._readStack.length - 1] : null;

        // The top-level script of this read chain — what a Retry re-runs (a nested
        // file's triggers only make sense loaded from its parent, like a refresh does).
        const rootFile = this._readStack.length ? this._readStack[0] : filename;
        let pushed = false;
        try {
            const got = await this.apiGetJson(`api/scripts.php?action=get&filename=${encodeURIComponent(filename)}`, filename);
            const fromMsg = calledFrom ? ` (from ${calledFrom})` : '';
            if (!got.data) {
                // No automatic logout any more: a 401 here was usually a request that lost
                // its cookie on the way, and logging out destroyed a perfectly good login.
                this.appendOutput(`Failed to read script "${filename}"${fromMsg}: ${got.why}.` + (got.authDead ? '' : ' Tried 3 times.'), 'error',
                    { actions: this._loadFailureActions(got.authDead ? null : `Retry ${rootFile}`, got.authDead ? null : () => this.cmdRead([rootFile])) });
                return;
            }
            const data = got.data;

            if (!data.success) {
                this.appendOutput(`Failed to read script "${filename}"${fromMsg}: ${data.error}`, 'error');
                return;
            }

            // Suppress confirmation messages and defer saves during #read.
            // Individual cmdAlias/cmdAction calls would fire 450+ HTTP save requests
            // for a large script — instead, defer and do one save at the end.
            this.readingSilent = true;
            this._bulkLoading = true;
            this._readStack.push(filename);
            pushed = true;

            // Two-pass parsing matching TinTin++ read_file() in files.c:
            //   Pass 1: Preprocess — collapse newlines inside braces into spaces,
            //           strip comments, normalize whitespace. This converts multi-line
            //           commands into single lines (e.g. #ALIAS {name}\n{\n body\n} → one line).
            //   Pass 2: Execute — split on remaining newlines, run each command.
            const preprocessed = this.preprocessScript(data.content);
            const lines = preprocessed.split('\n');
            let lineCount = 0;
            let errorCount = 0;

            for (const line of lines) {
                // Strip trailing semicolons — they're command separators at line end,
                // not arguments (TinTin++ read_file treats them as separators)
                const cmd = line.trim().replace(/;+$/, '');
                if (!cmd || !cmd.startsWith('#')) continue;

                try {
                    await this.executeTinTinLine(cmd);
                    lineCount++;
                } catch (e) {
                    errorCount++;
                    console.error('Script line error:', cmd.substring(0, 100), e);
                }
            }

            this._readStack.pop();
            this.readingSilent = this._readStack.length > 0; // Stay silent if nested reads remain
            this._bulkLoading = this._readStack.length > 0; // Stay in bulk mode if nested reads remain

            // DIAGNOSTIC: log trigger/alias count after #read processing
            console.log(`[#read] ${filename}: ${lineCount} lines, ${errorCount} errors. Triggers: ${this.triggers.length}, Aliases: ${this.aliases.length}, Stack depth: ${this._readStack.length}`);

            // Save all changes in one batch (instead of 450+ individual saves)
            await Promise.all([this.saveTriggers(), this.saveAliases(), this.saveTickers()]);

            // Sync triggers/aliases/tickers to server for server-side alias expansion.
            this.sendFilteredTriggersAndAliases();

            // Refresh sidebar if open
            if (document.getElementById('scripts-sidebar')?.classList.contains('open')) {
                this.renderScriptsSidebar();
            }
        } catch (e) {
            // Only pop OUR entry. Popping unconditionally removed the PARENT's entry when
            // a nested read failed early, flipping the rest of the parent script out of
            // silent/bulk mode → hundreds of individual saves → web-host rate limit (429)
            // → more failed reads.
            if (pushed) this._readStack.pop();
            this.readingSilent = this._readStack.length > 0;
            this._bulkLoading = this._readStack.length > 0;
            const fromMsg = calledFrom ? ` (from ${calledFrom})` : '';
            this.appendOutput(`Failed to read script "${filename}"${fromMsg}: ${e && e.message ? e.message : 'unknown error'}`, 'error',
                { actions: this._loadFailureActions(`Retry ${rootFile}`, () => this.cmdRead([rootFile])) });
            console.error(e);
        }
    }

    // Execute a single TinTin++ format line (used by #read)
    async executeTinTinLine(line) {
        const parsed = this.parseTinTinCommand(line);
        if (!parsed) return;

        const { command, args, rest } = parsed;

        // Registry-driven dispatch (same as processClientCommand)
        const entry = CMD_DISPATCH[command.toLowerCase()];
        if (!entry) {
            this.appendOutput(`Unknown command: #${command}`, 'error');
            return;
        }
        if (entry.special === 'nop') return;
        if (entry.special === 'break') { this.loopBreak = true; return; }
        if (entry.special === 'continue') { this.loopContinue = true; return; }
        if (entry.async) {
            await this[entry.handler](args, rest);
        } else {
            this[entry.handler](args, rest);
        }
    }

    // Parse TinTin++ command format: #command {arg1} {arg2}
    parseTinTinCommand(line) {
        line = line.trim();
        if (!line.startsWith('#')) return null;

        // Remove the #
        line = line.substring(1);

        // Get command name (everything until first space or brace)
        const cmdMatch = line.match(/^(\w+)\s*/);
        if (!cmdMatch) return null;

        const command = cmdMatch[1].toLowerCase();
        let rest = line.substring(cmdMatch[0].length);

        // TinTin++ argument parsing modes (from tokenize.c/parse.c source):
        // GET_ONE: stop at whitespace (for unbraced args)
        // GET_ALL: take rest of line up to semicolon (for unbraced args)
        // If arg starts with {, both modes behave the same: read to matching }
        //
        // CMD_GET_ALL_AFTER is auto-generated from COMMAND_REGISTRY above.
        // Number of GET_ONE args before GET_ALL kicks in for the remaining text.
        // Commands not in the map: all args are GET_ONE (default behavior).
        const getAllAfter = CMD_GET_ALL_AFTER[command];

        // Parse arguments respecting braces and GET_ONE/GET_ALL modes
        const args = [];
        while (rest.length > 0) {
            rest = rest.trim();
            if (!rest) break;

            if (rest.startsWith('{')) {
                // Braced arg: read to matching }, strip outer braces
                // (same behavior for both GET_ONE and GET_ALL)
                let depth = 0;
                let end = -1;
                for (let i = 0; i < rest.length; i++) {
                    if (rest[i] === '{') depth++;
                    else if (rest[i] === '}') {
                        depth--;
                        if (depth === 0) {
                            end = i;
                            break;
                        }
                    }
                }
                if (end === -1) {
                    // Unclosed brace - take rest as argument
                    args.push(rest.substring(1));
                    break;
                }
                args.push(rest.substring(1, end));
                rest = rest.substring(end + 1);
            } else {
                // Unbraced arg: behavior depends on GET_ONE vs GET_ALL
                if (getAllAfter !== undefined && args.length >= getAllAfter) {
                    // GET_ALL: take entire remaining text as one argument
                    args.push(rest);
                    break;
                } else {
                    // GET_ONE: stop at whitespace
                    const spaceIdx = rest.indexOf(' ');
                    if (spaceIdx === -1) {
                        args.push(rest);
                        break;
                    } else {
                        args.push(rest.substring(0, spaceIdx));
                        rest = rest.substring(spaceIdx + 1);
                    }
                }
            }
        }

        // Also return raw rest for commands that need it (e.g. #if, #loop)
        const restMatch = line.match(/^\w+\s*(.*)/s);
        const rawRest = restMatch ? restMatch[1] : '';

        return { command, args, rest: rawRest };
    }

    // #write {filename} {classname} - Save class to TinTin++ format script
    async cmdWrite(args) {
        if (args.length < 1) {
            this.appendOutput('Usage: #write {filename} [classname]', 'error');
            return;
        }

        let filename = args[0];
        const className = args[1] || null;

        // Add extension if not present
        if (!filename.match(/\.(txt|tin)$/i)) {
            filename += '.tin';
        }

        let content = '';
        content += `#nop {Script exported from WMT Client}\n`;
        content += `#nop {Date: ${new Date().toISOString()}}\n\n`;

        if (className) {
            // Export specific class
            const cls = this.classes.find(c => c.name.toLowerCase() === className.toLowerCase());
            if (!cls) {
                this.appendOutput(`Class not found: ${className}`, 'error');
                return;
            }

            content += this.exportClassToTinTin(cls);
        } else {
            // Export all classes and unassigned items
            for (const cls of this.classes) {
                content += this.exportClassToTinTin(cls);
                content += '\n';
            }

            // Export unassigned items (including orphans whose class was deleted)
            const exportClassIds = new Set(this.classes.map(c => c.id));
            const unassignedTriggers = this.triggers.filter(t => !t.class || !exportClassIds.has(t.class));
            const unassignedAliases = this.aliases.filter(a => !a.class || !exportClassIds.has(a.class));

            if (unassignedTriggers.length > 0 || unassignedAliases.length > 0) {
                content += `#nop {Unassigned items}\n`;
                for (const t of unassignedTriggers) {
                    content += this.triggerToTinTin(t);
                }
                for (const a of unassignedAliases) {
                    content += this.aliasToTinTin(a);
                }
            }
        }

        // Save to server
        try {
            const res = await fetch(this.apiUrl('api/scripts.php?action=save'), {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ filename, content })
            });
            const data = await res.json();

            if (data.success) {
                this.appendOutput(`Script saved: ${data.filename} (${data.size} bytes)`, 'system');
            } else {
                this.appendOutput(`Failed to save script: ${data.error}`, 'error');
            }
        } catch (e) {
            this.appendOutput('Failed to save script', 'error');
        }
    }

    // Export a class to TinTin++ format
    exportClassToTinTin(cls) {
        let content = '';
        content += `#class {${cls.name}} {open}\n`;

        const classTriggers = this.triggers.filter(t => t.class === cls.id);
        const classAliases = this.aliases.filter(a => a.class === cls.id);
        const classTickers = this.tickers.filter(t => t.class === cls.id);

        for (const t of classTriggers) {
            content += this.triggerToTinTin(t);
        }
        for (const a of classAliases) {
            content += this.aliasToTinTin(a);
        }
        for (const t of classTickers) {
            content += `#ticker {${t.name}} {${t.command}} {${t.interval}}\n`;
        }

        content += `#class {${cls.name}} {close}\n`;
        return content;
    }

    // Convert trigger to TinTin++ format
    triggerToTinTin(trigger) {
        // Check for gag, highlight, or substitute actions
        const hasGag = trigger.actions?.some(a => a.type === 'gag');
        const highlight = trigger.actions?.find(a => a.type === 'highlight');
        const substitute = trigger.actions?.find(a => a.type === 'substitute');
        const command = trigger.actions?.find(a => a.type === 'command');

        if (hasGag && !command) {
            return `#gag {${trigger.pattern}}\n`;
        }
        if (substitute && !command && !hasGag) {
            return `#sub {${trigger.pattern}} {${substitute.replacement || ''}}\n`;
        }
        if (highlight && !command && !hasGag && !substitute) {
            return `#highlight {${highlight.color || 'yellow'}} {${trigger.pattern}}\n`;
        }
        if (command) {
            return `#action {${trigger.pattern}} {${command.command}}\n`;
        }
        // Default to action format
        return `#action {${trigger.pattern}} {}\n`;
    }

    // Convert alias to TinTin++ format
    aliasToTinTin(alias) {
        return `#alias {${alias.pattern}} {${alias.replacement}}\n`;
    }

    // Handle script file upload
    async handleScriptUpload(event) {
        const file = event.target.files?.[0];
        if (!file) return;

        // Reset input so same file can be selected again
        event.target.value = '';

        // Validate file type
        if (!file.name.match(/\.(txt|tin)$/i)) {
            this.appendOutput('Invalid file type. Only .txt and .tin files allowed.', 'error');
            return;
        }

        // Check size (256KB limit)
        if (file.size > 262144) {
            this.appendOutput('File too large. Maximum size is 256KB.', 'error');
            return;
        }

        this.appendOutput(`Uploading: ${file.name}...`, 'system');

        try {
            const formData = new FormData();
            formData.append('file', file);

            const res = await fetch(this.apiUrl('api/scripts.php?action=upload'), {
                method: 'POST',
                body: formData
            });
            const data = await res.json();

            if (data.success) {
                this.appendOutput(`Script uploaded: ${data.filename}`, 'system');

                // Refresh script list in sidebar
                if (document.getElementById('scripts-sidebar')?.classList.contains('open')) {
                    this.renderScriptsSidebar();
                }
                this.loadScriptFilesList();
            } else {
                this.appendOutput(`Upload failed: ${data.error}`, 'error');
            }
        } catch (e) {
            this.appendOutput('Failed to upload script', 'error');
            console.error(e);
        }
    }

    // #scripts - List available script files (with folder support)
    async cmdScripts(args) {
        try {
            const res = await fetch(this.apiUrl('api/scripts.php?action=list'));
            const data = await res.json();

            if (!data.success) {
                this.appendOutput('Failed to list scripts', 'error');
                return;
            }

            const files = data.scripts.filter(s => s.type === 'file');
            const folders = data.scripts.filter(s => s.type === 'folder');

            if (files.length === 0 && folders.length === 0) {
                this.appendOutput('No script files found.', 'system');
                this.appendOutput('Use #write {filename} to create one.', 'system');
            } else {
                this.appendOutput('Script files:', 'system');
                // Group files by directory
                const grouped = {};
                for (const file of files) {
                    const parts = file.name.split('/');
                    const dir = parts.length > 1 ? parts.slice(0, -1).join('/') : '';
                    if (!grouped[dir]) grouped[dir] = [];
                    grouped[dir].push(file);
                }
                // Show root files first
                if (grouped['']) {
                    for (const script of grouped['']) {
                        const size = script.size < 1024 ? `${script.size}B` : `${Math.round(script.size/1024)}KB`;
                        this.appendOutput(`  ${script.name} (${size})`, 'system');
                    }
                }
                // Show folder contents
                for (const folder of folders) {
                    const folderFiles = grouped[folder.name] || [];
                    this.appendOutput(`  ${folder.name}/ (${folderFiles.length} files)`, 'system');
                    for (const script of folderFiles) {
                        const size = script.size < 1024 ? `${script.size}B` : `${Math.round(script.size/1024)}KB`;
                        const displayName = script.name.split('/').pop();
                        this.appendOutput(`    ${displayName} (${size})`, 'system');
                    }
                }
            }
        } catch (e) {
            this.appendOutput('Failed to list scripts', 'error');
        }
    }

    // #gag {pattern} - Create a gag trigger (TinTin++ style)
    async cmdGag(args) {
        const gags = this.triggers.filter(t => t.actions?.some(a => a.type === 'gag'));

        if (args.length === 0) {
            // No args: list all gags
            if (gags.length === 0) {
                this.appendOutput('#GAG: no gags defined.', 'system');
            } else {
                gags.forEach(g => {
                    const pri = g.priority !== undefined ? g.priority : 5;
                    this.appendOutput(`#GAG {${g.pattern}} {${pri}}`, 'system');
                });
            }
            return;
        }

        // TinTin++: #gag {pattern} creates a gag (default priority 5).
        // #gag {pattern} {priority} creates with explicit priority.
        // With 0 args (handled above), list all gags.
        const pattern = args[0];
        const priority = args[1] !== undefined ? parseFloat(args[1]) : 5;

        // Check if gag already exists
        const existing = this.triggers.findIndex(t =>
            t.pattern === pattern &&
            t.actions?.some(a => a.type === 'gag')
        );

        if (existing >= 0) {
            this.triggers[existing].priority = priority;
            if (this.currentScriptClass) {
                this.triggers[existing].class = this.currentScriptClass;
            }
            if (!this._silent) this.appendOutput(`#OK: {${pattern}} NOW GAGS @ {${priority}}.`, 'system');
        } else {
            this.triggers.push({
                id: this.generateId(),
                name: `Gag: ${pattern.substring(0, 25)}`,
                pattern: pattern,
                matchType: 'tintin',
                actions: [{ type: 'gag' }],
                priority: priority,
                enabled: true,
                class: this.currentScriptClass || null
            });
            if (!this._silent) this.appendOutput(`#OK: {${pattern}} NOW GAGS @ {${priority}}.`, 'system');
        }
        await this.saveTriggers();
    }

    // #ungag {pattern} - Remove gag(s) with wildcard support
    async cmdUngag(args) {
        if (args.length < 1) {
            this.appendOutput('Usage: #ungag {pattern}', 'error');
            return;
        }

        const pattern = args[0];
        let removed = 0;
        for (let i = this.triggers.length - 1; i >= 0; i--) {
            if (this.triggers[i].actions?.some(a => a.type === 'gag') &&
                this.matchWild(this.triggers[i].pattern, pattern)) {
                this._noteRemoved('triggers', [this.triggers[i]]);
                this.triggers.splice(i, 1);
                removed++;
            }
        }
        if (removed > 0) {
            if (!this._silent) this.appendOutput(`#OK: ${removed} GAG${removed > 1 ? 'S' : ''} REMOVED.`, 'system');
            await this.saveTriggers();
        }
    }

    // Parse TinTin++ color string into {fgColor, bgColor, underline, blink, italic, reverse}
    parseHighlightColor(colorStr) {
        // TinTin++ color names mapped to ANSI-style hex values
        const baseColors = {
            'black': '#555555', 'red': '#ff5555', 'green': '#55ff55',
            'yellow': '#ffff55', 'blue': '#5555ff', 'magenta': '#ff55ff',
            'cyan': '#55ffff', 'white': '#ffffff', 'orange': '#ff8800',
            'pink': '#ff88ff', 'brown': '#aa5500', 'gray': '#aaaaaa',
            'dark gray': '#666666', 'dark red': '#aa0000', 'dark green': '#00aa00',
            'dark yellow': '#aa5500', 'dark blue': '#0000aa', 'dark magenta': '#aa00aa',
            'dark cyan': '#00aaaa', 'dark white': '#aaaaaa',
            'light black': '#666666', 'light red': '#ff5555', 'light green': '#55ff55',
            'light yellow': '#ffff55', 'light blue': '#5555ff', 'light magenta': '#ff55ff',
            'light cyan': '#55ffff', 'light white': '#ffffff'
        };

        const result = { fgColor: null, bgColor: null, underline: false, blink: false };
        const lower = colorStr.toLowerCase().trim();

        // If it's already a hex color or CSS color, use directly
        if (lower.startsWith('#') || lower.startsWith('rgb')) {
            result.fgColor = colorStr;
            return result;
        }

        // Parse modifiers and colors from the string
        const parts = lower.split(/\s+/);
        let isBold = false;
        let colorParts = [];

        for (const part of parts) {
            switch (part) {
                case 'bold': isBold = true; break;
                case 'underline': result.underline = true; break;
                case 'blink': result.blink = true; break;
                case 'reverse': result.fgColor = '#000000'; result.bgColor = '#ffffff'; break;
                default: colorParts.push(part);
            }
        }

        // Reconstruct color name from remaining parts
        let colorName = colorParts.join(' ');

        // "bold red" → look up "light red" first, then "red"
        if (isBold && colorName && !colorName.startsWith('light ') && !colorName.startsWith('dark ')) {
            const lightName = 'light ' + colorName;
            if (baseColors[lightName]) {
                result.fgColor = baseColors[lightName];
                return result;
            }
        }

        // Direct lookup
        if (colorName && baseColors[colorName]) {
            result.fgColor = baseColors[colorName];
        } else if (colorName) {
            // Not in map — use as-is (could be a hex or CSS color passed without #)
            result.fgColor = colorStr;
        } else if (isBold && !result.fgColor) {
            // Just "bold" with no color = bright white
            result.fgColor = '#ffffff';
        }

        return result;
    }

    // #highlight/#high {pattern} {color} - Create highlight trigger (TinTin++ style)
    async cmdHighlight(args) {
        const highlights = this.triggers.filter(t => t.actions?.some(a => a.type === 'highlight'));

        if (args.length === 0) {
            // No args: list all highlights
            if (highlights.length === 0) {
                this.appendOutput('#HIGHLIGHT: no highlights defined.', 'system');
            } else {
                highlights.forEach(h => {
                    const action = h.actions.find(a => a.type === 'highlight');
                    const color = action?.fgColor || action?.color || 'yellow';
                    const pri = h.priority !== undefined ? h.priority : 5;
                    this.appendOutput(`#HIGHLIGHT {${h.pattern}} {${color}} {${pri}}`, 'system');
                });
            }
            return;
        }

        if (args.length === 1) {
            // One arg: show matching highlights (wildcard search)
            const matching = highlights.filter(h => this.matchWild(h.pattern, args[0]));
            if (matching.length === 0) {
                this.appendOutput(`#HIGHLIGHT: NO MATCHES FOUND FOR {${args[0]}}.`, 'system');
            } else {
                matching.forEach(h => {
                    const action = h.actions.find(a => a.type === 'highlight');
                    const color = action?.fgColor || action?.color || 'yellow';
                    const pri = h.priority !== undefined ? h.priority : 5;
                    this.appendOutput(`#HIGHLIGHT {${h.pattern}} {${color}} {${pri}}`, 'system');
                });
            }
            return;
        }

        // Syntax: #highlight {pattern} {color} {priority}
        const pattern = args[0];
        const color = args[1];
        const priority = args[2] !== undefined ? parseFloat(args[2]) : 5;

        // Parse TinTin++ color string (supports modifiers: bold, underline, blink, reverse)
        const parsed = this.parseHighlightColor(color);

        // Build the action object (compatible with server-side processTriggers)
        const highlightAction = {
            type: 'highlight',
            color: parsed.fgColor || '#ffff00',
            fgColor: parsed.fgColor || '#ffff00'
        };
        if (parsed.bgColor) highlightAction.bgColor = parsed.bgColor;
        if (parsed.underline) highlightAction.underline = true;
        if (parsed.blink) highlightAction.blink = true;

        // Check if highlight already exists
        const existing = this.triggers.findIndex(t =>
            t.pattern === pattern &&
            t.actions?.some(a => a.type === 'highlight')
        );

        if (existing >= 0) {
            // Update existing — replace the highlight action
            const actionIdx = this.triggers[existing].actions.findIndex(a => a.type === 'highlight');
            if (actionIdx >= 0) this.triggers[existing].actions[actionIdx] = highlightAction;
            this.triggers[existing].matchType = 'tintin';
            this.triggers[existing].priority = priority;
            if (this.currentScriptClass) {
                this.triggers[existing].class = this.currentScriptClass;
            }
            if (!this._silent) this.appendOutput(`#OK: {${pattern}} NOW HIGHLIGHTS {${color}} @ {${priority}}.`, 'system');
        } else {
            // Create new with TinTin++ pattern matching
            this.triggers.push({
                id: this.generateId(),
                name: `Highlight: ${pattern.substring(0, 20)}`,
                pattern: pattern,
                matchType: 'tintin',
                actions: [highlightAction],
                priority: priority,
                enabled: true,
                class: this.currentScriptClass || null
            });
            if (!this._silent) this.appendOutput(`#OK: {${pattern}} NOW HIGHLIGHTS {${color}} @ {${priority}}.`, 'system');
        }

        await this.saveTriggers();
    }

    // #unhighlight {pattern} - Remove highlight(s) with wildcard support
    async cmdUnhighlight(args) {
        if (args.length < 1) {
            this.appendOutput('Usage: #unhighlight {pattern}', 'error');
            return;
        }

        const pattern = args[0];
        let removed = 0;
        for (let i = this.triggers.length - 1; i >= 0; i--) {
            if (this.triggers[i].actions?.some(a => a.type === 'highlight') &&
                this.matchWild(this.triggers[i].pattern, pattern)) {
                this._noteRemoved('triggers', [this.triggers[i]]);
                this.triggers.splice(i, 1);
                removed++;
            }
        }
        if (removed > 0) {
            if (!this._silent) this.appendOutput(`#OK: ${removed} HIGHLIGHT${removed > 1 ? 'S' : ''} REMOVED.`, 'system');
            await this.saveTriggers();
        }
    }

    // #substitute/#sub {pattern} {replacement} - Create substitute trigger (TinTin++ style)
    async cmdSubstitute(args) {
        const subs = this.triggers.filter(t => t.actions?.some(a => a.type === 'substitute'));

        if (args.length === 0) {
            // No args: list all substitutes
            if (subs.length === 0) {
                this.appendOutput('#SUBSTITUTE: no substitutes defined.', 'system');
            } else {
                subs.forEach(s => {
                    const replacement = s.actions.find(a => a.type === 'substitute')?.replacement || '';
                    const pri = s.priority !== undefined ? s.priority : 5;
                    this.appendOutput(`#SUBSTITUTE {${s.pattern}} {${replacement}} {${pri}}`, 'system');
                });
            }
            return;
        }

        if (args.length === 1) {
            // One arg: show matching substitutes (wildcard search)
            const matching = subs.filter(s => this.matchWild(s.pattern, args[0]));
            if (matching.length === 0) {
                this.appendOutput(`#SUBSTITUTE: NO MATCHES FOUND FOR {${args[0]}}.`, 'system');
            } else {
                matching.forEach(s => {
                    const replacement = s.actions.find(a => a.type === 'substitute')?.replacement || '';
                    const pri = s.priority !== undefined ? s.priority : 5;
                    this.appendOutput(`#SUBSTITUTE {${s.pattern}} {${replacement}} {${pri}}`, 'system');
                });
            }
            return;
        }

        // Syntax: #sub {pattern} {replacement} {priority}
        const pattern = args[0];
        const replacement = args[1];
        const priority = args[2] !== undefined ? parseFloat(args[2]) : 5;

        // Check if substitute already exists
        const existing = this.triggers.findIndex(t =>
            t.pattern === pattern &&
            t.actions?.some(a => a.type === 'substitute')
        );

        if (existing >= 0) {
            // Update existing
            const action = this.triggers[existing].actions.find(a => a.type === 'substitute');
            if (action) action.replacement = replacement;
            this.triggers[existing].matchType = 'tintin';
            this.triggers[existing].priority = priority;
            if (this.currentScriptClass) {
                this.triggers[existing].class = this.currentScriptClass;
            }
            if (!this._silent) this.appendOutput(`#OK: {${pattern}} IS NOW SUBSTITUTED AS {${replacement}} @ {${priority}}.`, 'system');
        } else {
            // Create new with TinTin++ pattern matching
            this.triggers.push({
                id: this.generateId(),
                name: `Sub: ${pattern.substring(0, 20)}`,
                pattern: pattern,
                matchType: 'tintin',
                actions: [{ type: 'substitute', replacement: replacement }],
                priority: priority,
                enabled: true,
                class: this.currentScriptClass || null
            });
            if (!this._silent) this.appendOutput(`#OK: {${pattern}} IS NOW SUBSTITUTED AS {${replacement}} @ {${priority}}.`, 'system');
        }

        await this.saveTriggers();
    }

    // #unsubstitute/#unsub {pattern} - Remove substitute(s) with wildcard support
    async cmdUnsubstitute(args) {
        if (args.length < 1) {
            this.appendOutput('Usage: #unsub {pattern}', 'error');
            return;
        }

        const pattern = args[0];
        let removed = 0;
        for (let i = this.triggers.length - 1; i >= 0; i--) {
            if (this.triggers[i].actions?.some(a => a.type === 'substitute') &&
                this.matchWild(this.triggers[i].pattern, pattern)) {
                this._noteRemoved('triggers', [this.triggers[i]]);
                this.triggers.splice(i, 1);
                removed++;
            }
        }
        if (removed > 0) {
            if (!this._silent) this.appendOutput(`#OK: ${removed} SUBSTITUTE${removed > 1 ? 'S' : ''} REMOVED.`, 'system');
            await this.saveTriggers();
        }
    }

    // Open substitute modal
    openSubstituteModal(editIndex = null) {
        const modal = document.getElementById('substitute-modal');
        if (!modal) return;
        this.editingSubstituteIndex = editIndex;

        const existing = editIndex !== null ? this.triggers[editIndex] : null;
        const action = existing?.actions?.find(a => a.type === 'substitute');

        document.getElementById('substitute-pattern').value = existing?.pattern || '';
        document.getElementById('substitute-replacement').value = action?.replacement || '';

        // Populate class dropdown
        const classSelect = document.getElementById('substitute-class');
        if (classSelect) {
            classSelect.innerHTML = this.renderClassOptions(existing?.class || null);
        }

        const title = modal.querySelector('.modal-header h3');
        if (title) title.textContent = existing ? 'Edit Substitute' : 'New Substitute';

        this._setModalDeleteVisible('substitute', editIndex !== null);
        modal.classList.add('open');
    }

    // Save substitute from modal
    async saveSubstitute() {
        const pattern = document.getElementById('substitute-pattern').value.trim();
        const replacement = document.getElementById('substitute-replacement').value;
        const classId = document.getElementById('substitute-class')?.value || null;

        if (!pattern) {
            this.appendOutput('Pattern is required', 'error');
            return;
        }

        if (this.editingSubstituteIndex !== null) {
            // Update existing
            const trigger = this.triggers[this.editingSubstituteIndex];
            trigger.pattern = pattern;
            trigger.name = `Sub: ${pattern.substring(0, 20)}`;
            trigger.class = classId || null;
            const action = trigger.actions?.find(a => a.type === 'substitute');
            if (action) action.replacement = replacement;
            this.appendOutput(`Substitute updated: ${pattern} → ${replacement}`, 'system');
        } else {
            // Create new
            this.triggers.push({
                id: this.generateId(),
                name: `Sub: ${pattern.substring(0, 20)}`,
                pattern: pattern,
                matchType: 'tintin',
                actions: [{ type: 'substitute', replacement: replacement }],
                enabled: true,
                class: classId || null
            });
            this.appendOutput(`Substitute created: ${pattern} → ${replacement}`, 'system');
        }

        await this.saveTriggers();
        this.closeModal();
        if (this.currentPanel === 'triggers') this.loadPanelContent('triggers');
        this.renderScriptsSidebar();
        this.editingSubstituteIndex = null;
    }

    // Parse brace-delimited list: "{a}{b}{c}" → ['a', 'b', 'c']
    // Used for table creation syntax in #var and other TinTin++ commands
    parseBraceList(str) {
        const items = [];
        let i = 0;
        while (i < str.length) {
            if (str[i] === '{') {
                let depth = 1;
                let start = i + 1;
                i++;
                while (i < str.length && depth > 0) {
                    if (str[i] === '{') depth++;
                    else if (str[i] === '}') depth--;
                    i++;
                }
                items.push(str.substring(start, i - 1));
            } else {
                i++;
            }
        }
        return items;
    }

    // #var {name} {value} - Set a variable
    // TinTin++ compliant: 0 args = list all, 1 arg = wildcard show, 2+ args = set
    // Table creation: #var {name} {{key1}{val1}{key2}{val2}}
    cmdVar(args) {
        if (args.length < 1) {
            // List all variables in TinTin++ format
            const vars = Object.keys(this.variables).sort();
            if (vars.length === 0) {
                this.appendOutput('#VARIABLE: NO VARIABLES DEFINED.', 'system');
            } else {
                vars.forEach(name => {
                    this.displayVariable(name, this.variables[name]);
                });
            }
            return;
        }

        if (args.length < 2) {
            // Wildcard show using matchWild
            const pattern = args[0];
            const { name, keys } = this.parseVariableName(pattern);

            if (keys.length > 0) {
                // Showing nested variable like hp[self]
                const val = this.getNestedVariable(name, keys);
                if (val !== undefined) {
                    this.displayVariable(pattern, val);
                } else {
                    this.appendOutput(`#VARIABLE: NO MATCHES FOUND FOR {${pattern}}.`, 'system');
                }
            } else {
                const matches = Object.keys(this.variables).filter(v => this.matchWild(v, pattern)).sort();
                if (matches.length > 0) {
                    matches.forEach(v => {
                        this.displayVariable(v, this.variables[v]);
                    });
                } else {
                    this.appendOutput(`#VARIABLE: NO MATCHES FOUND FOR {${pattern}}.`, 'system');
                }
            }
            // Cross-check the SERVER store for exact SCALAR-name queries (Phase 3
            // step-3 precursor): triggers/#if evaluate the server's copy, and the
            // two diverge across session boundaries — `#var ring` showed a stale
            // client "on" for two days while the server saw undefined. Silent on
            // match; warns on divergence.
            //   - FLUSH first (finding 4): our own #var writes are debounced 100ms
            //     and a client-handled #var never hits the sendCommand flush, so
            //     the query would overtake the write → false "SERVER has NO var".
            //   - Skip during a bulk #read / silent read (would spray false alarms
            //     mid-load) and for wildcards (spam).
            //   - Indexed (keys.length>0) NOT covered yet — deferred (see BACKLOG);
            //     a nested compare risks the very false-positives we're removing.
            if (!/[*?%]/.test(pattern) && keys.length === 0
                && !this.readingSilent && !this._bulkLoading
                && this.connection && this.connection.connected) {
                this._flushPendingVarSync();
                this.connection.send('var_query', { name });
            }
            return;
        }

        const { name, keys } = this.parseVariableName(args[0]);

        // INIT-IF-ABSENT during a startup-script run on session RESUME: the server
        // just handed this client the LIVE variable store (session_resumed →
        // Object.assign), and startup.tin's #var block is an INIT, not a reset.
        // Without this guard, every device hop that re-ran startup re-defaulted
        // the running bot's state vars and var_ops pushed the defaults over the
        // server's live values — elminster's dosec died 29 minutes after a phone
        // hop re-initialized 28 bot-state gates (2026-07-10, proven from logs:
        // the var_ops batch matched startup.tin's init block 28/28). Fresh logins
        // and page loads are unaffected: their vars don't exist yet, so inits apply.
        if (this._resumeInitRead && this.variables[name] !== undefined) {
            return;
        }

        // TinTin++ class scoping: a variable defined while a #class {read} is active
        // belongs to that class, so #class {name} kill removes it. Tag only the
        // top-level name; runtime updates (currentScriptClass null) keep the tag.
        if (this.currentScriptClass) {
            this.variableClasses[name] = this.currentScriptClass;
        }

        // Join all remaining args as the value
        let value = args.slice(1).join(' ');

        // Check for table creation syntax: {{key1}{val1}{key2}{val2}}
        const trimmed = value.trim();
        if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
            const inner = trimmed.substring(1, trimmed.length - 1);
            // Check if inner content has brace pairs
            if (inner.includes('{')) {
                const pairs = this.parseBraceList(inner);
                if (pairs.length >= 2 && pairs.length % 2 === 0) {
                    // Create table from key/value pairs
                    const table = {};
                    for (let i = 0; i < pairs.length; i += 2) {
                        table[pairs[i]] = pairs[i + 1];
                    }
                    this.setNestedVariable(name, keys, table);
                    if (!this._silent) {
                        const displayVal = this.formatVariableValue(table);
                        if (!this._silent) this.appendOutput(`#OK: #VARIABLE {${args[0]}} HAS BEEN SET TO ${displayVal}.`, 'system');
                    }
                    return;
                }
            }
        }

        // Set the variable (handles nested if keys present)
        this.setNestedVariable(name, keys, value);
        if (!this._silent) {
            if (!this._silent) this.appendOutput(`#OK: #VARIABLE {${args[0]}} HAS BEEN SET TO {${value}}.`, 'system');
        }
    }

    // Remove all variables scoped to a class (tagged during a #class {read}).
    // Returns the count removed. Used by #class {name} kill/clear so a killed bot's
    // variables (e.g. step counters set at top level of the bot file) don't linger.
    // Caller syncs the deletion to the server.
    removeVariablesForClass(classId) {
        let removed = 0;
        for (const name of Object.keys(this.variableClasses)) {
            if (this.variableClasses[name] === classId) {
                delete this.variables[name];
                delete this.variableClasses[name];
                this._queueVarOp('del', name);
                removed++;
            }
        }
        return removed;
    }

    // Format a variable value for TinTin++ display
    formatVariableValue(value) {
        if (typeof value === 'object' && value !== null) {
            const parts = Object.entries(value).map(([k, v]) => {
                return `{${k}}{${this.formatVariableValue(v)}}`;
            });
            return `{${parts.join('')}}`;
        }
        return `{${value}}`;
    }

    // Display a variable in TinTin++ format: #VARIABLE {name} {value}
    displayVariable(name, value) {
        const displayVal = this.formatVariableValue(value);
        this.appendOutput(`#VARIABLE {${name}} ${displayVal}`, 'system');
    }

    // #unvar {name} - Remove a variable
    // TinTin++ compliant: 0 args = list all, 1 arg = wildcard delete
    cmdUnvar(args) {
        if (args.length < 1) {
            // Same as #var with 0 args - list all
            this.cmdVar([]);
            return;
        }

        const pattern = args[0];
        const { name, keys } = this.parseVariableName(pattern);

        if (keys.length > 0) {
            // Nested variable deletion
            let current = this.variables[name];
            if (current === undefined) return;
            for (let i = 0; i < keys.length - 1; i++) {
                if (current === undefined || typeof current !== 'object') return;
                current = current[keys[i]];
            }
            const lastKey = keys[keys.length - 1];
            if (current && typeof current === 'object' && current[lastKey] !== undefined) {
                delete current[lastKey];
                this._queueVarOp('set', name);   // base object changed — sync its new shape
                if (!this._silent) this.appendOutput('#OK: 1 VARIABLE(S) REMOVED.', 'system');
            }
        } else {
            // Wildcard deletion using matchWild
            const matches = Object.keys(this.variables).filter(v => this.matchWild(v, pattern));
            if (matches.length > 0) {
                matches.forEach(v => { delete this.variables[v]; delete this.variableClasses[v]; this._queueVarOp('del', v); });
                if (!this._silent) this.appendOutput(`#OK: ${matches.length} VARIABLE(S) REMOVED.`, 'system');
            }
        }
    }

    // #math {variable} {expression} - Calculate and store result
    // Supports TinTin++ operators: arithmetic, bitwise, logical, comparison, dice, ternary
    // Supports nested variables: #math hp[current] {$hp[current] - 10}
    cmdMath(args) {
        if (args.length < 2) {
            this.appendOutput('Usage: #math {variable} {expression}', 'error');
            return;
        }

        const { name, keys } = this.parseVariableName(args[0]);
        // TinTin++ uses GET_ALL for expression arg — join remaining args
        // so "#math var $var +1" works the same as "#math {var} {$var +1}"
        let expression = args.slice(1).join(' ');

        // Substitute variables in expression
        expression = this.substituteVariables(expression);

        const result = this.mathexp(expression);
        const numResult = result.type === 'string' ? this.tintoi(result.str) : result.val;
        this.setNestedVariable(name, keys, numResult);
        if (!this._silent) {
            this.appendOutput(`#math: $${args[0]} = ${numResult}`, 'system');
        }
    }

    // =========================================================================
    // TinTin++ Math Expression Evaluator (ported from math.c)
    //
    // Tokenizer → linked-list → precedence-based evaluator.
    // Replaces all regex/eval-based condition and math evaluation.
    //
    // Operator precedence (lower = tighter binding):
    //  0  constants        7  & (bitwise AND)
    //  1  d (dice)         8  ^ (bitwise XOR)
    //  2  * / % ** //      9  | (bitwise OR)
    //  3  + -             10  && (logical AND)
    //  4  << >>           11  ^^ (logical XOR)
    //  5  < > <= >=       12  || (logical OR)
    //  6  == != === !==   13  ? : (ternary)
    //                     14  values
    // =========================================================================

    /**
     * tintoi - convert string to number (matches TinTin++ tintoi)
     * Supports time notation h:m:s and plain numbers.
     */
    tintoi(str) {
        if (typeof str === 'number') return str;
        if (!str || str.length === 0) return 0;
        // Time notation: h:m:s or m:s
        if (str.includes(':')) {
            const parts = str.split(':').map(Number);
            if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
            if (parts.length === 2) return parts[0] * 60 + parts[1];
        }
        const n = Number(str);
        return isNaN(n) ? 0 : n;
    }

    /**
     * tincmp - literal comparison (matches TinTin++ tincmp)
     * Strings: strcmp semantics (< 0, 0, > 0)
     * Numbers: subtraction
     * Type mismatch: returns 0
     */
    tincmp(left, right) {
        if (left.type === 'string' && right.type === 'string') {
            return left.str < right.str ? -1 : left.str > right.str ? 1 : 0;
        }
        if (left.type === 'number' && right.type === 'number') {
            return left.val - right.val;
        }
        // Type mismatch
        return 0;
    }

    /**
     * tineval - regex comparison for strings, numeric for numbers (matches TinTin++ tineval)
     * For == / !=: strings use wildcard matching, numbers use numeric equality
     * Type mismatch: returns 0
     */
    tineval(left, right) {
        if (left.type === 'string' && right.type === 'string') {
            // TinTin++ uses match() which wraps pattern in \A...\Z anchors
            // Convert TinTin++ wildcards: * → .*, ? → .
            try {
                const pattern = right.str
                    .replace(/([.+^${}()|[\]\\])/g, '\\$1')  // escape regex special chars (not * or ?)
                    .replace(/\*/g, '.*')     // * → .* (wildcard)
                    .replace(/\?/g, '.');     // ? → . (single char)
                const regex = new RegExp('^' + pattern + '$');
                return regex.test(left.str) ? 1 : 0;
            } catch (e) {
                return left.str === right.str ? 1 : 0;
            }
        }
        if (left.type === 'number' && right.type === 'number') {
            return left.val === right.val ? 1 : 0;
        }
        // Type mismatch
        return 0;
    }

    /**
     * mathexpTokenize - tokenize expression string into array of nodes
     * State machine alternating between expecting-value and expecting-operator.
     * Returns array of nodes, or false on tokenization failure.
     */
    mathexpTokenize(str) {
        const nodes = [];
        let i = 0;
        let level = 0;
        let expectValue = true;  // Start expecting a value
        let hasFloat = false;    // Track if any number has a decimal (TinTin++ precision)

        while (i < str.length) {
            // Skip whitespace
            if (str[i] === ' ' || str[i] === '\t') {
                i++;
                continue;
            }

            if (expectValue) {
                // --- EXPECTING VALUE ---

                // Number: digits and decimal point
                if ((str[i] >= '0' && str[i] <= '9') || (str[i] === '.' && i + 1 < str.length && str[i + 1] >= '0' && str[i + 1] <= '9')) {
                    let numStr = '';
                    let hasDot = false;
                    while (i < str.length && ((str[i] >= '0' && str[i] <= '9') || (str[i] === '.' && !hasDot))) {
                        if (str[i] === '.') { hasDot = true; hasFloat = true; }
                        numStr += str[i];
                        i++;
                    }
                    nodes.push({ type: 'number', level, priority: 14, val: Number(numStr), str: numStr });
                    expectValue = false;
                    continue;
                }

                // Quoted string: "..."
                if (str[i] === '"') {
                    i++; // skip opening quote
                    let s = '';
                    while (i < str.length && str[i] !== '"') {
                        if (str[i] === '\\' && i + 1 < str.length) {
                            s += str[i + 1];
                            i += 2;
                        } else {
                            s += str[i];
                            i++;
                        }
                    }
                    if (i < str.length) i++; // skip closing quote
                    nodes.push({ type: 'string', level, priority: 14, val: this.tintoi(s), str: s });
                    expectValue = false;
                    continue;
                }

                // Braced string: {...} (TinTin++ style)
                if (str[i] === '{') {
                    i++; // skip opening brace
                    let s = '';
                    let depth = 1;
                    while (i < str.length && depth > 0) {
                        if (str[i] === '{') depth++;
                        else if (str[i] === '}') { depth--; if (depth === 0) break; }
                        s += str[i];
                        i++;
                    }
                    if (i < str.length) i++; // skip closing brace
                    nodes.push({ type: 'string', level, priority: 14, val: this.tintoi(s), str: s });
                    expectValue = false;
                    continue;
                }

                // Open parenthesis
                if (str[i] === '(') {
                    level++;
                    nodes.push({ type: 'paren', level, priority: 0, val: 0, str: '(' });
                    i++;
                    continue; // still expecting value
                }

                // Unary ! (logical NOT): insert "0 ==" so !x becomes 0 == x
                if (str[i] === '!') {
                    nodes.push({ type: 'number', level, priority: 14, val: 0, str: '0' });
                    nodes.push({ type: 'operator', level, priority: 6, val: 0, str: '==' });
                    i++;
                    continue; // still expecting value
                }

                // Unary - (negate): insert "-1 *"
                if (str[i] === '-') {
                    nodes.push({ type: 'number', level, priority: 14, val: -1, str: '-1' });
                    nodes.push({ type: 'operator', level, priority: 2, val: 0, str: '*' });
                    i++;
                    continue; // still expecting value
                }

                // Unary ~ (bitwise NOT): insert "-1 -" so ~x becomes -1 - x
                if (str[i] === '~') {
                    nodes.push({ type: 'number', level, priority: 14, val: -1, str: '-1' });
                    nodes.push({ type: 'operator', level, priority: 3, val: 0, str: '-' });
                    i++;
                    continue; // still expecting value
                }

                // Unary + (no-op)
                if (str[i] === '+') {
                    i++;
                    continue; // still expecting value
                }

                // Unresolved $variable — tokenization failure
                if (str[i] === '$') {
                    return false;
                }

                // Unknown character in value position — skip
                i++;

            } else {
                // --- EXPECTING OPERATOR ---

                // Close parenthesis
                if (str[i] === ')') {
                    nodes.push({ type: 'paren', level, priority: 0, val: 0, str: ')' });
                    level--;
                    i++;
                    continue; // still expecting operator
                }

                // Two-character operators (check first)
                if (i + 1 < str.length) {
                    const two = str[i] + str[i + 1];
                    // Three-character operators
                    if (i + 2 < str.length) {
                        const three = str[i] + str[i + 1] + str[i + 2];
                        if (three === '===' || three === '!==') {
                            nodes.push({ type: 'operator', level, priority: 6, val: 0, str: three });
                            i += 3;
                            expectValue = true;
                            continue;
                        }
                    }
                    if (two === '**') {
                        nodes.push({ type: 'operator', level, priority: 2, val: 0, str: '**' });
                        i += 2; expectValue = true; continue;
                    }
                    if (two === '//') {
                        nodes.push({ type: 'operator', level, priority: 2, val: 0, str: '//' });
                        i += 2; expectValue = true; continue;
                    }
                    if (two === '<<') {
                        nodes.push({ type: 'operator', level, priority: 4, val: 0, str: '<<' });
                        i += 2; expectValue = true; continue;
                    }
                    if (two === '>>') {
                        nodes.push({ type: 'operator', level, priority: 4, val: 0, str: '>>' });
                        i += 2; expectValue = true; continue;
                    }
                    if (two === '<=') {
                        nodes.push({ type: 'operator', level, priority: 5, val: 0, str: '<=' });
                        i += 2; expectValue = true; continue;
                    }
                    if (two === '>=') {
                        nodes.push({ type: 'operator', level, priority: 5, val: 0, str: '>=' });
                        i += 2; expectValue = true; continue;
                    }
                    if (two === '==') {
                        nodes.push({ type: 'operator', level, priority: 6, val: 0, str: '==' });
                        i += 2; expectValue = true; continue;
                    }
                    if (two === '!=') {
                        nodes.push({ type: 'operator', level, priority: 6, val: 0, str: '!=' });
                        i += 2; expectValue = true; continue;
                    }
                    if (two === '&&') {
                        nodes.push({ type: 'operator', level, priority: 10, val: 0, str: '&&' });
                        i += 2; expectValue = true; continue;
                    }
                    if (two === '||') {
                        nodes.push({ type: 'operator', level, priority: 12, val: 0, str: '||' });
                        i += 2; expectValue = true; continue;
                    }
                    if (two === '^^') {
                        nodes.push({ type: 'operator', level, priority: 11, val: 0, str: '^^' });
                        i += 2; expectValue = true; continue;
                    }
                }

                // Single-character operators
                if (str[i] === '*') {
                    nodes.push({ type: 'operator', level, priority: 2, val: 0, str: '*' });
                    i++; expectValue = true; continue;
                }
                if (str[i] === '/') {
                    nodes.push({ type: 'operator', level, priority: 2, val: 0, str: '/' });
                    i++; expectValue = true; continue;
                }
                if (str[i] === '%') {
                    nodes.push({ type: 'operator', level, priority: 2, val: 0, str: '%' });
                    i++; expectValue = true; continue;
                }
                if (str[i] === '+') {
                    nodes.push({ type: 'operator', level, priority: 3, val: 0, str: '+' });
                    i++; expectValue = true; continue;
                }
                if (str[i] === '-') {
                    nodes.push({ type: 'operator', level, priority: 3, val: 0, str: '-' });
                    i++; expectValue = true; continue;
                }
                if (str[i] === '<') {
                    nodes.push({ type: 'operator', level, priority: 5, val: 0, str: '<' });
                    i++; expectValue = true; continue;
                }
                if (str[i] === '>') {
                    nodes.push({ type: 'operator', level, priority: 5, val: 0, str: '>' });
                    i++; expectValue = true; continue;
                }
                if (str[i] === '&') {
                    nodes.push({ type: 'operator', level, priority: 7, val: 0, str: '&' });
                    i++; expectValue = true; continue;
                }
                if (str[i] === '^') {
                    nodes.push({ type: 'operator', level, priority: 8, val: 0, str: '^' });
                    i++; expectValue = true; continue;
                }
                if (str[i] === '|') {
                    nodes.push({ type: 'operator', level, priority: 9, val: 0, str: '|' });
                    i++; expectValue = true; continue;
                }
                if (str[i] === '?') {
                    nodes.push({ type: 'operator', level, priority: 13, val: 0, str: '?' });
                    i++; expectValue = true; continue;
                }
                if (str[i] === ':') {
                    nodes.push({ type: 'operator', level, priority: 13, val: 0, str: ':' });
                    i++; expectValue = true; continue;
                }

                // Dice operator: d (only if followed by digit)
                if ((str[i] === 'd' || str[i] === 'D') && i + 1 < str.length && str[i + 1] >= '0' && str[i + 1] <= '9') {
                    nodes.push({ type: 'operator', level, priority: 1, val: 0, str: 'd' });
                    i++; expectValue = true; continue;
                }

                // SI suffixes: multiply previous number
                const siChar = str[i];
                if ('KMGTmunp'.includes(siChar) && nodes.length > 0 && nodes[nodes.length - 1].type === 'number') {
                    const prev = nodes[nodes.length - 1];
                    const siMap = { K: 1e3, M: 1e6, G: 1e9, T: 1e12, m: 1e-3, u: 1e-6, n: 1e-9, p: 1e-12 };
                    if (siMap[siChar]) {
                        prev.val *= siMap[siChar];
                        i++;
                        continue; // still expecting operator
                    }
                }

                // Unknown character — skip
                i++;
            }
        }

        if (nodes.length === 0) return false;
        nodes.hasFloat = hasFloat;  // TinTin++ precision: integer division when no decimals
        return nodes;
    }

    /**
     * mathexpCompute - evaluate one operator at nodes[idx], splice result in place
     * nodes[idx-1] = left, nodes[idx] = operator, nodes[idx+1] = right
     */
    mathexpCompute(nodes, idx) {
        const op = nodes[idx];
        const left = nodes[idx - 1];
        const right = nodes[idx + 1];

        if (!left || !right) return; // safety

        let result = { type: 'number', level: op.level, priority: 14, val: 0, str: '' };
        const lv = left.val;
        const rv = right.val;

        switch (op.str) {
            // Arithmetic
            case '+':
                if (left.type === 'string' || right.type === 'string') {
                    result.type = 'string';
                    result.str = (left.type === 'string' ? left.str : String(left.val)) +
                                 (right.type === 'string' ? right.str : String(right.val));
                    result.val = this.tintoi(result.str);
                } else {
                    result.val = lv + rv;
                }
                break;
            case '-':
                result.val = lv - rv;
                break;
            case '*':
                result.val = lv * rv;
                break;
            case '/':
                // TinTin++: integer division when no decimals in expression
                result.val = rv !== 0 ? (this._mathexpFloat ? lv / rv : Math.trunc(lv / rv)) : 0;
                break;
            case '%':
                result.val = rv !== 0 ? (this._mathexpFloat ? lv % rv : Math.trunc(lv) % Math.trunc(rv)) : 0;
                break;
            case '**':
                result.val = Math.pow(lv, rv);
                break;
            case '//':
                result.val = rv !== 0 ? Math.pow(lv, 1 / rv) : 0;
                break;

            // Bitwise shifts
            case '<<':
                result.val = Math.trunc(lv) << Math.trunc(rv);
                break;
            case '>>':
                result.val = Math.trunc(lv) >> Math.trunc(rv);
                break;

            // Comparison (literal via tincmp)
            case '<':
                result.val = this.tincmp(left, right) < 0 ? 1 : 0;
                break;
            case '>':
                result.val = this.tincmp(left, right) > 0 ? 1 : 0;
                break;
            case '<=':
                result.val = this.tincmp(left, right) <= 0 ? 1 : 0;
                break;
            case '>=':
                result.val = this.tincmp(left, right) >= 0 ? 1 : 0;
                break;

            // Equality (regex for strings via tineval)
            case '==':
                result.val = this.tineval(left, right) ? 1 : 0;
                break;
            case '!=':
                result.val = this.tineval(left, right) ? 0 : 1;
                break;

            // Strict equality (literal via tincmp)
            case '===':
                result.val = this.tincmp(left, right) === 0 ? 1 : 0;
                break;
            case '!==':
                result.val = this.tincmp(left, right) !== 0 ? 1 : 0;
                break;

            // Bitwise
            case '&':
                result.val = Math.trunc(lv) & Math.trunc(rv);
                break;
            case '^':
                result.val = Math.trunc(lv) ^ Math.trunc(rv);
                break;
            case '|':
                result.val = Math.trunc(lv) | Math.trunc(rv);
                break;

            // Logical
            case '&&':
                result.val = (lv !== 0 && rv !== 0) ? 1 : 0;
                break;
            case '||':
                result.val = (lv !== 0 || rv !== 0) ? 1 : 0;
                break;
            case '^^':
                result.val = ((lv !== 0) !== (rv !== 0)) ? 1 : 0;
                break;

            // Dice
            case 'd': {
                let total = 0;
                const count = Math.max(1, Math.trunc(lv));
                const sides = Math.max(1, Math.trunc(rv));
                for (let r = 0; r < count; r++) {
                    total += Math.floor(Math.random() * sides) + 1;
                }
                result.val = total;
                break;
            }

            // Ternary: ? finds the matching : and picks left or right
            case '?': {
                // Find the matching : node after idx+1
                let colonIdx = -1;
                for (let j = idx + 2; j < nodes.length; j++) {
                    if (nodes[j].type === 'operator' && nodes[j].str === ':' && nodes[j].level === op.level) {
                        colonIdx = j;
                        break;
                    }
                }
                if (colonIdx !== -1 && colonIdx + 1 < nodes.length) {
                    const falseNode = nodes[colonIdx + 1];
                    if (lv !== 0) {
                        result = { ...right, level: op.level, priority: 14 };
                    } else {
                        result = { ...falseNode, level: op.level, priority: 14 };
                    }
                    // Remove extra nodes: the : operator and false-branch value
                    nodes.splice(colonIdx, 2);
                } else {
                    // No : found, just return the true branch
                    result = lv !== 0 ? { ...right, level: op.level, priority: 14 } : { type: 'number', level: op.level, priority: 14, val: 0, str: '' };
                }
                break;
            }

            // : alone (shouldn't happen if ? handled it, but safety)
            case ':':
                result = { ...right, level: op.level, priority: 14 };
                break;
        }

        // Splice: replace [left, op, right] with result
        nodes.splice(idx - 1, 3, result);
    }

    /**
     * mathexpLevel - evaluate all operators within a parenthesis level
     * Walks by ascending priority (tightest binding first).
     */
    mathexpLevel(nodes, startIdx, endIdx) {
        // Evaluate operators by priority: 0 (tightest) to 13 (loosest)
        for (let pri = 0; pri <= 13; pri++) {
            let j = startIdx;
            while (j <= endIdx && j < nodes.length) {
                const node = nodes[j];
                if (node.type === 'operator' && node.priority === pri) {
                    this.mathexpCompute(nodes, j);
                    // After splice, the result is at j-1, and endIdx shrinks by 2
                    endIdx -= 2;
                    // Don't increment j — next operator might be at same position
                } else {
                    j++;
                }
            }
        }
    }

    /**
     * mathexp - main entry point for TinTin++ expression evaluation
     * Takes a pre-substituted expression string.
     * Returns { val, str, type } result node.
     */
    mathexp(str) {
        if (!str || typeof str !== 'string') {
            return { val: 0, str: '', type: 'number' };
        }

        const nodes = this.mathexpTokenize(str.trim());

        if (!nodes || nodes.length === 0) {
            return { val: 0, str: '', type: 'number' };
        }

        // TinTin++ precision: integer math when no decimals in expression
        this._mathexpFloat = nodes.hasFloat || false;

        // Process from deepest parenthesis level outward
        let maxLevel = 0;
        for (const n of nodes) {
            if (n.level > maxLevel) maxLevel = n.level;
        }

        for (let lev = maxLevel; lev >= 0; lev--) {
            // Find the range of nodes at this level
            let start = -1;
            for (let i = 0; i < nodes.length; i++) {
                if (nodes[i].type === 'paren' && nodes[i].str === '(' && nodes[i].level === lev) {
                    start = i;
                } else if (nodes[i].type === 'paren' && nodes[i].str === ')' && nodes[i].level === lev) {
                    // Evaluate operators between start paren and this close paren
                    if (start !== -1) {
                        this.mathexpLevel(nodes, start + 1, i - 1);
                        // After evaluation, remove the paren nodes
                        // Find updated positions
                        let openIdx = -1, closeIdx = -1;
                        for (let k = 0; k < nodes.length; k++) {
                            if (nodes[k].type === 'paren' && nodes[k].str === '(' && nodes[k].level === lev) {
                                openIdx = k;
                            }
                            if (nodes[k].type === 'paren' && nodes[k].str === ')' && nodes[k].level === lev) {
                                closeIdx = k;
                                break;
                            }
                        }
                        if (openIdx !== -1 && closeIdx !== -1) {
                            nodes.splice(closeIdx, 1);
                            nodes.splice(openIdx, 1);
                        }
                        start = -1;
                        // Restart scanning this level
                        i = -1;
                    }
                }
            }

            // Evaluate any remaining operators at this level (not inside parens)
            // Find range of nodes at this level
            let rangeStart = -1, rangeEnd = -1;
            for (let i = 0; i < nodes.length; i++) {
                if (nodes[i].level === lev) {
                    if (rangeStart === -1) rangeStart = i;
                    rangeEnd = i;
                }
            }
            if (rangeStart !== -1) {
                this.mathexpLevel(nodes, rangeStart, rangeEnd);
            }
        }

        // Should be one node left
        if (nodes.length > 0) {
            return nodes[0];
        }
        return { val: 0, str: '', type: 'number' };
    }

    /**
     * Convert TinTin++ pattern to JavaScript regex (client-side version)
     * This mirrors the server-side implementation for #regexp
     */
    tinTinToRegex(pattern) {
        let result = '';
        let i = 0;

        while (i < pattern.length) {
            const char = pattern[i];

            if (char === '\\' && i + 1 < pattern.length) {
                const next = pattern[i + 1];
                if (next === '%') {
                    result += '%';
                    i += 2;
                } else if (next === '{' || next === '}') {
                    result += '\\' + next;
                    i += 2;
                } else {
                    result += '\\' + next;
                    i += 2;
                }
            } else if (char === '{') {
                // PCRE embedding: { } becomes ( )
                let depth = 1;
                let j = i + 1;
                let pcreContent = '';
                while (j < pattern.length && depth > 0) {
                    if (pattern[j] === '{' && pattern[j-1] !== '\\') {
                        depth++;
                        pcreContent += pattern[j];
                    } else if (pattern[j] === '}' && pattern[j-1] !== '\\') {
                        depth--;
                        if (depth > 0) pcreContent += pattern[j];
                    } else {
                        pcreContent += pattern[j];
                    }
                    j++;
                }
                result += '(' + pcreContent + ')';
                i = j;
            } else if (char === '%') {
                if (i + 1 < pattern.length) {
                    let next = pattern[i + 1];
                    let nonCapturing = false;

                    if (next === '!' && i + 2 < pattern.length) {
                        nonCapturing = true;
                        next = pattern[i + 2];
                        i += 1;

                        if (next === '{') {
                            let depth = 1;
                            let j = i + 2;
                            let pcreContent = '';
                            while (j < pattern.length && depth > 0) {
                                if (pattern[j] === '{' && pattern[j-1] !== '\\') {
                                    depth++;
                                    pcreContent += pattern[j];
                                } else if (pattern[j] === '}' && pattern[j-1] !== '\\') {
                                    depth--;
                                    if (depth > 0) pcreContent += pattern[j];
                                } else {
                                    pcreContent += pattern[j];
                                }
                                j++;
                            }
                            result += '(?:' + pcreContent + ')';
                            i = j;
                            continue;
                        }
                    }

                    const groupStart = nonCapturing ? '(?:' : '(';
                    // TinTin++: wildcards are non-greedy when more pattern follows,
                    // greedy only at end of pattern (matches tintin_regexp in regex.c)
                    const advanceBy = nonCapturing ? 3 : 2;
                    const atEnd = (i + advanceBy >= pattern.length);
                    const lazy = atEnd ? '' : '?';

                    if (next === '*') {
                        result += groupStart + '.*' + lazy + ')';
                        i += 2;
                    } else if (next === '+') {
                        result += groupStart + '.+' + lazy + ')';
                        i += 2;
                    } else if (next === '?') {
                        result += groupStart + '.?)';
                        i += 2;
                    } else if (next === '.') {
                        result += groupStart + '.)';
                        i += 2;
                    } else if (next === 'd') {
                        result += groupStart + '[0-9]*' + lazy + ')';
                        i += 2;
                    } else if (next === 'D') {
                        result += groupStart + '[^0-9]*' + lazy + ')';
                        i += 2;
                    } else if (next === 'w') {
                        result += groupStart + '[A-Za-z0-9_]*' + lazy + ')';
                        i += 2;
                    } else if (next === 'W') {
                        result += groupStart + '[^A-Za-z0-9_]*' + lazy + ')';
                        i += 2;
                    } else if (next === 's') {
                        result += groupStart + '\\s*' + lazy + ')';
                        i += 2;
                    } else if (next === 'S') {
                        result += groupStart + '\\S*' + lazy + ')';
                        i += 2;
                    } else if (next === 'a') {
                        result += groupStart + '[\\s\\S]*' + lazy + ')';
                        i += 2;
                    } else if (next === 'A') {
                        result += groupStart + '[\\r\\n]*' + lazy + ')';
                        i += 2;
                    } else if (next === 'i' || next === 'I') {
                        i += 2;
                    } else if (next >= '0' && next <= '9') {
                        let j = i + 1;
                        while (j < pattern.length && pattern[j] >= '0' && pattern[j] <= '9') {
                            j++;
                        }
                        const numAtEnd = (j >= pattern.length);
                        result += '(.*' + (numAtEnd ? '' : '?') + ')';
                        i = j;
                    } else {
                        result += '%';
                        i += 1;
                    }
                } else {
                    result += '%';
                    i += 1;
                }
            } else if (char === '^' || char === '$') {
                result += char;
                i += 1;
            } else if ('[]())|+?*.\\'.includes(char)) {
                result += '\\' + char;
                i += 1;
            } else {
                result += char;
                i += 1;
            }
        }

        return result;
    }

    /**
     * Substitute &0-&99 variables in a command string
     */
    substituteRegexpVars(command, matches) {
        let result = command;
        if (matches && matches.length > 0) {
            for (let i = 0; i < matches.length && i < 100; i++) {
                const regex = new RegExp('&' + i + '(?![0-9])', 'g');
                result = result.replace(regex, matches[i] || '');
            }
        }
        // Clean up any unreplaced &N
        result = result.replace(/&\d+/g, '');
        return result;
    }

    // #regexp {string} {expression} {true_commands} {false_commands}
    // Also aliased as #regex
    async cmdRegexp(args) {
        if (args.length < 3) {
            this.appendOutput('Usage: #regexp {string} {expression} {true_cmds} {false_cmds}', 'error');
            return;
        }

        // Substitute variables in the string argument (e.g., $hpbar -> actual value)
        const string = this.substituteVariables(args[0]);
        const expression = args[1];
        const trueCmd = args[2];
        const falseCmd = args[3] || '';

        try {
            // Convert TinTin++ pattern to regex (case-sensitive)
            const regexPattern = this.tinTinToRegex(expression);
            const regex = new RegExp(regexPattern);
            const match = string.match(regex);

            if (match) {
                // Substitute &0, &1, etc. with captured groups
                const cmd = this.substituteRegexpVars(trueCmd, match);
                // Execute the command(s) - await to ensure variables are set before next command
                await this.executeCommandString(cmd);
            } else if (falseCmd) {
                await this.executeCommandString(falseCmd);
            }
        } catch (e) {
            this.appendOutput(`Regexp error: ${e.message}`, 'error');
        }
    }

    // #if {condition} {true_commands} [#elseif {cond} {cmds}] [#else {cmds}]
    async cmdIf(args, rest) {
        if (args.length < 2) {
            this.appendOutput('Usage: #if {condition} {commands}', 'error');
            return;
        }

        // Parse the full if/elseif/else chain
        const parseIfChain = (str) => {
            const parts = [];
            let current = { condition: null, commands: null };
            let depth = 0;
            let buffer = '';
            let state = 'condition'; // condition, commands, between

            for (let i = 0; i < str.length; i++) {
                const char = str[i];
                if (char === '{') {
                    if (depth === 0) {
                        // TinTin++ positional else: #if {cond} {true} {false}
                        // Third brace group without #else keyword = implicit else
                        if (state === 'between') {
                            current.condition = '1';
                            state = 'commands';
                        }
                        depth++;
                        continue;
                    }
                    depth++;
                    buffer += char;
                } else if (char === '}') {
                    depth--;
                    if (depth === 0) {
                        if (state === 'condition') {
                            current.condition = buffer.trim();
                            buffer = '';
                            state = 'commands';
                        } else if (state === 'commands') {
                            current.commands = buffer.trim();
                            parts.push(current);
                            current = { condition: null, commands: null };
                            buffer = '';
                            state = 'between';
                        }
                        continue;
                    }
                    buffer += char;
                } else if (depth > 0) {
                    buffer += char;
                } else if (state === 'between') {
                    // Look for #elseif or #else
                    const remaining = str.substring(i).trim();
                    if (remaining.startsWith('#elseif') || remaining.startsWith('#elif')) {
                        const match = remaining.match(/^#(?:elseif|elif)\s*/);
                        if (match) {
                            i += match[0].length - 1;
                            state = 'condition';
                        }
                    } else if (remaining.startsWith('#else')) {
                        const match = remaining.match(/^#else\s*/);
                        if (match) {
                            i += match[0].length - 1;
                            current.condition = '1'; // else always runs
                            state = 'commands';
                        }
                    }
                }
            }
            return parts;
        };

        const chain = parseIfChain(rest);
        if (chain.length === 0) {
            // Simple case - just use args
            chain.push({ condition: args[0], commands: args[1] });
            if (args.length >= 3) {
                chain.push({ condition: '1', commands: args[2] });
            }
        }

        // Evaluate each condition in order
        for (const part of chain) {
            if (this.evaluateCondition(part.condition)) {
                // Execute the commands
                await this.executeCommandString(part.commands);
                return;
            }
        }
    }

    /**
     * Evaluate a TinTin++ style condition using mathexp evaluator.
     * Takes condition string, returns boolean.
     */
    evaluateCondition(condition) {
        if (!condition) return false;

        // Substitute variables first
        let cond = this.substituteVariables(condition);

        // Debug trace for #if evaluation
        const debugIf = this.preferences?.debugIf;
        if (debugIf) {
            console.log(`[#if] raw: ${condition}`);
            console.log(`[#if] sub: ${cond}`);
            this.appendOutput(`[#if] ${cond}`, 'system');
        }

        // Replace word-based logical operators
        cond = cond.replace(/\band\b/gi, '&&');
        cond = cond.replace(/\bor\b/gi, '||');
        cond = cond.replace(/\bxor\b/gi, '^^');
        cond = cond.replace(/\bnot\b/gi, '!');

        const result = this.mathexp(cond);
        const boolResult = result.type === 'string' ? result.str.length > 0 : result.val !== 0;

        if (debugIf) {
            console.log(`[#if] mathexp → type=${result.type} val=${result.val} str="${result.str}" → ${boolResult}`);
            if (boolResult) this.appendOutput(`[#if] → TRUE`, 'system');
        }

        return boolResult;
    }

    // Process TinTin++ escape sequences in a string
    // \n → newline, \t → tab, \e → ESC, \a → bell, \r → CR, \\ → \, \; → ;, \x?? → hex
    processTinTinEscapes(str) {
        if (!str || !str.includes('\\')) return str;
        let result = '';
        for (let i = 0; i < str.length; i++) {
            if (str[i] === '\\' && i + 1 < str.length) {
                const next = str[i + 1];
                switch (next) {
                    case 'n': result += '\n'; i++; break;
                    case 't': result += '\t'; i++; break;
                    case 'r': result += '\r'; i++; break;
                    case 'e': result += '\x1B'; i++; break;
                    case 'a': result += '\x07'; i++; break;
                    case 'b': result += '\x08'; i++; break;
                    case '\\': result += '\\'; i++; break;
                    case ';': result += ';'; i++; break;
                    case ' ': result += ' '; i++; break;
                    case 'x':
                        if (i + 3 < str.length) {
                            const hex = str.substring(i + 2, i + 4);
                            const code = parseInt(hex, 16);
                            if (!isNaN(code)) {
                                result += String.fromCharCode(code);
                                i += 3;
                                break;
                            }
                        }
                        result += str[i];
                        break;
                    default:
                        result += str[i];
                        break;
                }
            } else {
                result += str[i];
            }
        }
        return result;
    }

    // Substitute $variables and @functions in a string
    // Supports: $var, $var[key], $var[key][subkey], $var[+1], $var[-1], &var[], *var[], @func{args}
    substituteVariables(str) {
        if (!str) return str;

        // Handle $$ escape → literal $ (TinTin++ behavior)
        const DOLLAR_PLACEHOLDER = '\x00DOLLAR\x00';
        str = str.replace(/\$\$/g, DOLLAR_PLACEHOLDER);

        // First handle @function{args} calls
        // Match @name{args} where args can contain nested braces
        let maxIterations = 10; // Prevent infinite loops from nested function calls
        while (maxIterations-- > 0) {
            const funcMatch = str.match(/@(\w+)\{([^{}]*(?:\{[^{}]*\}[^{}]*)*)\}/);
            if (!funcMatch) break;

            const funcName = funcMatch[1];
            const funcArgs = funcMatch[2];
            const result = this.callFunction(funcName, funcArgs);
            str = str.replace(funcMatch[0], result);
        }

        // First handle &variable[] for size (must come before $ handling)
        str = str.replace(/&(\w+)\[\]/g, (match, name) => {
            const val = this.variables[name];
            if (val === undefined) return '0';
            if (typeof val === 'object' && val !== null) {
                return Object.keys(val).length.toString();
            }
            // For simple variables, size is 1
            return '1';
        });

        // Handle *variable[] for listing all keys
        str = str.replace(/\*(\w+)\[\]/g, (match, name) => {
            const val = this.variables[name];
            if (val === undefined) return '';
            if (typeof val === 'object' && val !== null) {
                return Object.keys(val).join(';');
            }
            return name;
        });

        // Handle ${variable} and ${variable[key][subkey]} brace-delimited syntax
        // Resolve inside-out so ${bot[steps][${bot[step]}]} works:
        // inner ${bot[step]} resolves first, then outer ${bot[steps][1]} resolves
        {
            let maxNest = 10;
            while (maxNest-- > 0) {
                let changed = false;
                str = str.replace(/\$\{([^{}]*)\}/g, (match, content) => {
                    // Parse content as varname + optional [key][subkey]...
                    const m = content.match(/^(\w+)((?:\[[^\]]*\])*)$/);
                    if (!m) return match;
                    const name = m[1];
                    const brackets = m[2];

                    // Look up base value from local scopes first, then globals
                    let val;
                    for (let i = this.localScopes.length - 1; i >= 0; i--) {
                        if (name in this.localScopes[i]) {
                            val = this.localScopes[i][name];
                            break;
                        }
                    }
                    if (val === undefined && this.variables[name] !== undefined) {
                        val = this.variables[name];
                    }
                    if (val === undefined) return match;

                    // If brackets present, navigate nested keys
                    if (brackets) {
                        const keys = [];
                        const keyRegex = /\[([^\]]*)\]/g;
                        let keyMatch;
                        while ((keyMatch = keyRegex.exec(brackets)) !== null) {
                            keys.push(keyMatch[1]);
                        }
                        for (const key of keys) {
                            if (val === undefined || val === null || typeof val !== 'object') return '';
                            val = val[key];
                        }
                    }

                    if (val === undefined) return '';
                    changed = true;
                    if (typeof val === 'object') return JSON.stringify(val);
                    return String(val);
                });
                if (!changed) break;
            }
        }

        // Resolve any $var/${var} inside a bracket key before parsing it.
        // Without this, $list[+$idx] doesn't expand the inner $idx and the
        // index lookup fails. The brace form ${list[+${idx}]} already works
        // because the outer regex iterates inside-out, but matching upstream
        // TinTin++ behavior here means non-brace indexing also works.
        // Fixed 2026-05-08 (was breaking the {findtv} alias).
        const resolveBracketKey = (rawKey) => {
            let k = rawKey;
            let iter = 5;
            while (iter-- > 0) {
                const before = k;
                k = k.replace(/\$\{(\w+)\}/g, (m, n) => (this.variables[n] !== undefined ? String(this.variables[n]) : m));
                k = k.replace(/\$(\w+)/g, (m, n) => (this.variables[n] !== undefined ? String(this.variables[n]) : m));
                if (k === before) break;
            }
            return k;
        };

        // Handle $variable[key] and $variable[key][subkey] patterns
        // This regex matches $varname followed by one or more [key] brackets
        str = str.replace(/\$(\w+)((?:\[[^\]]*\])+)/g, (match, name, brackets) => {
            let val = this.variables[name];
            // MIP variables not resolved here (namespace collision prevention)
            if (val === undefined) return match;

            // Parse the bracket keys
            const keys = [];
            const keyRegex = /\[([^\]]*)\]/g;
            let keyMatch;
            while ((keyMatch = keyRegex.exec(brackets)) !== null) {
                keys.push(resolveBracketKey(keyMatch[1]));
            }

            // Navigate through the nested structure
            for (const key of keys) {
                if (val === undefined || val === null) return '';

                if (typeof val !== 'object') return '';

                // Handle special indices
                if (key === '') {
                    // $var[] returns all values
                    return Object.values(val).join(';');
                } else if (key.includes('..')) {
                    // Range: $var[+2..4] - values from index 2 to 4
                    // CHECKED BEFORE +N branch because "+2..4" startsWith('+')
                    // and would otherwise be parsed as a single-item index.
                    const [startStr, endStr] = key.split('..');
                    const start = parseInt(startStr.replace('+', '')) - 1;
                    const end = parseInt(endStr) - 1;
                    const values = Object.values(val);
                    if (start >= 0 && end >= start && end < values.length) {
                        return values.slice(start, end + 1).join(';');
                    }
                    return '';
                } else if (key.startsWith('+')) {
                    // Positive index from start (+1 = first)
                    const idx = parseInt(key.substring(1)) - 1;
                    const values = Object.values(val);
                    if (idx >= 0 && idx < values.length) {
                        val = values[idx];
                    } else {
                        return '';
                    }
                } else if (key.startsWith('-')) {
                    // Negative index from end (-1 = last)
                    const idx = parseInt(key);
                    const values = Object.values(val);
                    if (idx < 0 && Math.abs(idx) <= values.length) {
                        val = values[values.length + idx];
                    } else {
                        return '';
                    }
                } else {
                    // Regular key access
                    val = val[key];
                }
            }

            if (val === undefined) return '';
            if (typeof val === 'object') return JSON.stringify(val);
            return String(val);
        });

        // Handle simple $variable patterns (no brackets)
        str = str.replace(/\$(\w+)(?!\[)/g, (match, name) => {
            // Check local scopes first (innermost to outermost)
            for (let i = this.localScopes.length - 1; i >= 0; i--) {
                if (name in this.localScopes[i]) {
                    const val = this.localScopes[i][name];
                    if (typeof val === 'object') return JSON.stringify(val);
                    return String(val);
                }
            }
            // Then check global TinTin++ variables
            if (this.variables[name] !== undefined) {
                const val = this.variables[name];
                if (typeof val === 'object') return JSON.stringify(val);
                return String(val);  // Ensure string return for replace
            }
            // MIP variables are NOT resolved here to prevent namespace collision
            // (e.g., MIP's $enemy=0 overriding TinTin++ $enemy="none")
            // MIP conditions use their own evaluation path via mipVars directly
            return match;
        });

        // Restore $$ escapes → literal $
        str = str.replace(/\x00DOLLAR\x00/g, '$');

        return str;
    }

    // Server-store cross-check response for a `#var name` query. Silent when
    // the stores agree; loud when they diverge — the divergence is exactly the
    // failure mode that hid the $ring outage (client "on", server undefined).
    _onVarQueryResult(data) {
        const name = data.name;
        const clientHas = this.variables[name] !== undefined;
        const clientVal = this.variables[name];
        if (!data.defined && !clientHas) return;                      // both unset — nothing to say
        if (!data.defined && clientHas) {
            this.appendOutput(`⚠ SERVER has NO variable {${name}} — triggers/#if see it as undefined! (browser copy shown above is not what fires)`, 'error');
            return;
        }
        // Order-insensitive compare (finding 6): a table rebuilt in a different
        // key order (server restore vs client incremental writes) is equal in
        // content — comparing raw JSON.stringify would cry-wolf on identical data.
        const same = this._canonicalJson(clientVal) === this._canonicalJson(data.value);
        if (data.defined && !clientHas) {
            this.appendOutput(`⚠ SERVER has {${name}} = ${this.formatVariableValue(data.value)} (this browser has no copy)`, 'error');
        } else if (!same) {
            this.appendOutput(`⚠ SERVER value differs: {${name}} = ${this.formatVariableValue(data.value)} — the server copy is what triggers/#if evaluate`, 'error');
        }
    }

    // Deterministic JSON with recursively sorted object keys — for content
    // (not insertion-order) equality of variable values.
    _canonicalJson(v) {
        const norm = (x) => {
            if (Array.isArray(x)) return x.map(norm);
            if (x && typeof x === 'object') {
                const out = {};
                for (const k of Object.keys(x).sort()) out[k] = norm(x[k]);
                return out;
            }
            return x;
        };
        try { return JSON.stringify(norm(v)); } catch (e) { return String(v); }
    }

    // Set a simple variable (convenience method)
    setVariable(name, value) {
        this.variables[name] = value;
        // Fire VARIABLE_UPDATE event (but avoid infinite loops from event handlers)
        if (!this._firingVariableEvent) {
            this._firingVariableEvent = true;
            this.fireEvent('VARIABLE_UPDATE', name);
            this._firingVariableEvent = false;
        }
        this._queueVarOp('set', name);
    }

    // Get a simple variable
    getVariable(name) {
        return this.variables[name];
    }

    // Set a nested variable value using bracket notation
    // e.g., setNestedVariable('hp', ['self'], 34) sets variables.hp.self = 34
    setNestedVariable(name, keys, value) {
        if (keys.length === 0) {
            this.setVariable(name, value);
            return;
        }

        // Ensure base variable exists and is an object
        if (this.variables[name] === undefined || typeof this.variables[name] !== 'object') {
            this.variables[name] = {};
        }

        let current = this.variables[name];
        for (let i = 0; i < keys.length - 1; i++) {
            const key = keys[i];
            if (current[key] === undefined || typeof current[key] !== 'object') {
                current[key] = {};
            }
            current = current[key];
        }
        current[keys[keys.length - 1]] = value;

        // Fire VARIABLE_UPDATE event for the base variable
        if (!this._firingVariableEvent) {
            this._firingVariableEvent = true;
            this.fireEvent('VARIABLE_UPDATE', name);
            this._firingVariableEvent = false;
        }
        this._queueVarOp('set', name);
    }

    // Get a nested variable value
    getNestedVariable(name, keys) {
        let val = this.variables[name];
        if (val === undefined) return undefined;

        for (const key of keys) {
            if (val === undefined || val === null || typeof val !== 'object') {
                return undefined;
            }
            val = val[key];
        }
        return val;
    }

    // ── Incremental variable sync (Phase 3 step 1 — review F2) ──────────────
    // The client used to push its ENTIRE variable store (set_variables full
    // replace) on a 100ms debounce. Any server-authored variable older than the
    // server's 2s merge window was overwritten by that push, and keys the client
    // didn't know were DELETED — the divergence class behind the 2026-07-06
    // death. The client now sends per-key ops (var_ops {set, del}) for exactly
    // the keys IT wrote, so it can no longer assert state it didn't touch.
    // Values are read at SEND time (latest wins within the debounce window).
    // Ops queue while disconnected and flush after resume via the connect-time
    // syncVariablesToServer() call in sendFilteredTriggersAndAliases.
    _queueVarOp(kind, name) {
        if (!this._pendingVarOps) this._pendingVarOps = { set: new Set(), del: new Set() };
        if (kind === 'set') { this._pendingVarOps.set.add(name); this._pendingVarOps.del.delete(name); }
        else { this._pendingVarOps.del.add(name); this._pendingVarOps.set.delete(name); }
        this._pendingVarOpsTouchedAt = Date.now();   // staleness stamp — see _sendVarOps
        this.syncVariablesToServer();
    }

    // Queue a 'set' op and return `this` so it can wrap an assignment in place:
    //   this._touchVar(name).variables[name] = value;
    _touchVar(name) {
        this._queueVarOp('set', name);
        return this;
    }

    // Arm the debounced flush. The name predates the incremental protocol and is
    // kept for its many call sites — it no longer pushes the store; it flushes
    // whatever ops are queued (a no-op when none are).
    syncVariablesToServer() {
        if (this._varSyncTimer) clearTimeout(this._varSyncTimer);
        this._varSyncTimer = setTimeout(() => {
            this._varSyncTimer = null;
            this._sendVarOps();
        }, 100);
    }

    // Send the queued per-key ops. Keys deleted since queueing become deletes;
    // disconnected → ops stay queued for the post-resume flush.
    _sendVarOps() {
        if (!this._pendingVarOps) return;
        if (!this.connection || !this.connection.connected) return;
        // Stale-queue guard (Phase 3 step 2): a queue last touched over a minute
        // ago means this tab was SUSPENDED since (mobile background, laptop lid) —
        // its values are from a frozen world and must not overwrite the server's
        // live store. Drop it; the server state is the truth the tab just adopted.
        // A live tab can't hit this: the 100ms debounce or the before-every-command
        // flush sends ops within moments of queueing.
        if (this._pendingVarOpsTouchedAt && (Date.now() - this._pendingVarOpsTouchedAt) > 60000) {
            console.warn('[var-sync] dropped stale op queue (tab was suspended):', [...this._pendingVarOps.set], [...this._pendingVarOps.del]);
            this._pendingVarOps = null;
            return;
        }
        const del = new Set(this._pendingVarOps.del);
        const set = {};
        for (const n of this._pendingVarOps.set) {
            if (this.variables[n] === undefined) del.add(n);
            else set[n] = this.variables[n];
        }
        this._pendingVarOps = null;
        if (Object.keys(set).length === 0 && del.size === 0) return;
        this.connection.send('var_ops', { set, del: [...del] });
    }

    // Immediately push any pending variable ops. Called before sending a command
    // so variable state reaches the server BEFORE a command that may substitute
    // it — preventing the server from expanding e.g. `secstep$secstepnumber`
    // against a variable that hasn't synced yet. Root fix for the recurring
    // bot-start variable race. See memory: project_var_sync_flush_before_command.
    _flushPendingVarSync() {
        if (this._varSyncTimer) {
            clearTimeout(this._varSyncTimer);
            this._varSyncTimer = null;
        }
        this._sendVarOps();
    }

    // Sync functions to server for @func{} resolution in triggers/aliases/tickers
    syncFunctionsToServer() {
        if (this.connection) {
            this.connection.setFunctions(this.functions);
        }
    }

    // Sync #event handlers to the server so events fire on the AUTHORITATIVE side.
    // The server dispatches RECEIVED INPUT on genuine input, so input-reset variables
    // (e.g. $idle via `#EVENT {RECEIVED INPUT}{#var idle 0}`) reset server-side instead
    // of losing to the server's own ticker value. See job_single_owner_variable_model.
    syncEventsToServer() {
        if (this.connection) {
            this.connection.setEvents(this.eventHandlers || {});
        }
    }

    // Parse variable name with optional bracket keys
    // Returns { name: string, keys: string[] }
    parseVariableName(fullName) {
        const match = fullName.match(/^(\w+)((?:\[[^\]]*\])*)$/);
        if (!match) return { name: fullName, keys: [] };

        const name = match[1];
        const bracketStr = match[2] || '';
        const keys = [];
        const keyRegex = /\[([^\]]*)\]/g;
        let keyMatch;
        while ((keyMatch = keyRegex.exec(bracketStr)) !== null) {
            keys.push(keyMatch[1]);
        }
        return { name, keys };
    }

    // Convert TinTin++ color codes <xyz> to ANSI escape sequences
    // Reference: https://tintin.mudhalla.net/manual/colors.php
    parseTinTinColors(str) {
        if (!str) return str;

        // VT100 color mapping: 0=black, 1=red, 2=green, 3=yellow, 4=blue, 5=magenta, 6=cyan, 7=white, 9=default
        // 8=skip (don't change) - handled by not emitting a code
        const fgColors = { '0': 30, '1': 31, '2': 32, '3': 33, '4': 34, '5': 35, '6': 36, '7': 37, '9': 39 };
        const bgColors = { '0': 40, '1': 41, '2': 42, '3': 43, '4': 44, '5': 45, '6': 46, '7': 47, '9': 49 };
        // Attributes: 0=reset, 1=bold, 2=dim, 3=italic, 4=underline, 5=blink, 7=reverse
        // 8=skip (don't change) - handled by not emitting a code
        const attrs = { '0': 0, '1': 1, '2': 2, '3': 3, '4': 4, '5': 5, '7': 7 };

        return str.replace(/<([a-fA-F0-9gG]{3,8})>/g, (match, code) => {
            // Handle 3-digit VT100 codes like <179> (attr, fg, bg)
            if (/^[0-9]{3}$/.test(code)) {
                const attr = code[0];
                const fg = code[1];
                const bg = code[2];
                const parts = [];

                // 8 = skip (keep previous), don't emit anything for that parameter
                if (attr !== '8' && attrs[attr] !== undefined) parts.push(attrs[attr]);
                if (fg !== '8' && fgColors[fg] !== undefined) parts.push(fgColors[fg]);
                if (bg !== '8' && bgColors[bg] !== undefined) parts.push(bgColors[bg]);

                if (parts.length > 0) {
                    return '\x1b[' + parts.join(';') + 'm';
                }
                return '';
            }

            // Handle 256-color foreground: <aaa> to <fff> (lowercase = fg)
            if (/^[a-f]{3}$/.test(code)) {
                const r = code.charCodeAt(0) - 97; // a=0, f=5
                const g = code.charCodeAt(1) - 97;
                const b = code.charCodeAt(2) - 97;
                const colorIndex = 16 + 36 * r + 6 * g + b;
                return `\x1b[38;5;${colorIndex}m`;
            }

            // Handle 256-color background: <AAA> to <FFF> (uppercase = bg)
            if (/^[A-F]{3}$/.test(code)) {
                const r = code.charCodeAt(0) - 65; // A=0, F=5
                const g = code.charCodeAt(1) - 65;
                const b = code.charCodeAt(2) - 65;
                const colorIndex = 16 + 36 * r + 6 * g + b;
                return `\x1b[48;5;${colorIndex}m`;
            }

            // Handle grayscale foreground: <g00> to <g23>
            if (/^g[0-2][0-9]$/.test(code)) {
                const level = parseInt(code.substring(1));
                if (level >= 0 && level <= 23) {
                    return `\x1b[38;5;${232 + level}m`;
                }
            }

            // Handle grayscale background: <G00> to <G23>
            if (/^G[0-2][0-9]$/.test(code)) {
                const level = parseInt(code.substring(1));
                if (level >= 0 && level <= 23) {
                    return `\x1b[48;5;${232 + level}m`;
                }
            }

            // Handle truecolor foreground: <Fxxx> (12-bit) or <Fxxxxxx> (24-bit)
            if (/^F[0-9a-fA-F]{3}$/.test(code)) {
                // 12-bit: expand each nibble to full byte
                const r = parseInt(code[1], 16) * 17;
                const g = parseInt(code[2], 16) * 17;
                const b = parseInt(code[3], 16) * 17;
                return `\x1b[38;2;${r};${g};${b}m`;
            }
            if (/^F[0-9a-fA-F]{6}$/.test(code)) {
                // 24-bit RGB
                const r = parseInt(code.substring(1, 3), 16);
                const g = parseInt(code.substring(3, 5), 16);
                const b = parseInt(code.substring(5, 7), 16);
                return `\x1b[38;2;${r};${g};${b}m`;
            }

            // Handle truecolor background: <Bxxx> (12-bit) or <Bxxxxxx> (24-bit)
            if (/^B[0-9a-fA-F]{3}$/.test(code)) {
                const r = parseInt(code[1], 16) * 17;
                const g = parseInt(code[2], 16) * 17;
                const b = parseInt(code[3], 16) * 17;
                return `\x1b[48;2;${r};${g};${b}m`;
            }
            if (/^B[0-9a-fA-F]{6}$/.test(code)) {
                const r = parseInt(code.substring(1, 3), 16);
                const g = parseInt(code.substring(3, 5), 16);
                const b = parseInt(code.substring(5, 7), 16);
                return `\x1b[48;2;${r};${g};${b}m`;
            }

            // Unknown code - return as-is
            return match;
        });
    }

    // Execute a command string (may contain multiple commands separated by ;)
    // ── PHASE 3 STEP 3: single-owner routing for TYPED variable mutations ──
    // Typed #var/#math/#unvar lines are sent WHOLE and UNSUBSTITUTED to the
    // server, whose command pipeline (the same gate-covered executor every
    // alias/trigger chain uses) executes them sequentially against the
    // AUTHORITATIVE store and pushes var_update back to this view. This kills
    // the typed-write divergence class ($ring showed a stale client "on" for
    // two days while the server evaluated undefined). Plain-first chains
    // ("kill orc;#var engaged 1") already run server-side; this closes the
    // #-first half. Local execution remains for: queries/wildcards (display),
    // #list (server F10: #list add corrupts associative objects — route after
    // that's fixed), table-creation values (server stores them as strings),
    // any chain containing a non-routed # verb (#end/#ticker/#showme/... keep
    // their typed semantics), bulk #read contexts, and disconnected fallback.

    // Classify one semicolon-part. Returns {kind:'plain'} for non-# commands,
    // {kind:'var'|'math'|'unvar', base, keys, display} for a routable mutating
    // verb, or null — meaning the part forces the WHOLE line to stay local.
    _classifyRoutablePart(part) {
        const p = part.trim();
        if (!p) return { kind: 'plain' };
        if (!p.startsWith('#')) return { kind: 'plain' };
        // #var/#variable SET, scalar or indexed. Query forms (no value) do not
        // match — they stay local for display + the var_query cross-check.
        let m = p.match(/^#(?:var|variable)\s+\{?([A-Za-z_]\w*)((?:\[[^\]]*\])*)\}?\s+(\S[\s\S]*)$/i);
        if (m) {
            const value = m[3].trim();
            // Table-creation syntax {{k}{v}...}: the client builds a real object,
            // the server's #var would store a string — shape divergence, keep local.
            if (value.startsWith('{') && value.endsWith('}') && value.slice(1, -1).includes('{')) return null;
            const keys = (m[2].match(/\[([^\]]*)\]/g) || []).map(b => b.slice(1, -1));
            return { kind: 'var', base: m[1], keys, display: m[1] + (m[2] || '') };
        }
        // #math with a SCALAR target (server-handled; verified parity). Indexed
        // #math targets fall through on the server → keep those lines local.
        m = p.match(/^#math\s+\{?([A-Za-z_]\w*)\}?\s+\S/i);
        if (m) return { kind: 'math', base: m[1], keys: [], display: m[1] };
        // #unvar with EXACTLY one bare name (server-handled). Wildcards → local.
        m = p.match(/^#(?:unvar|unvariable)\s+\{?([A-Za-z_]\w*)\}?\s*$/i);
        if (m) return { kind: 'unvar', base: m[1], keys: [], display: m[1] };
        // Phase 3 Step 5a — #delay SCHEDULE forms route (server has full #delay:
        // fire-time substitution, restart persistence; a routed typed delay
        // survives phone sleep, a local one dies with the tab). Schedule is
        // silent on both sides (tt++ parity) so no echo entry. Seconds must be
        // numeric or a $var (server substitutes+clamps); a literal bad seconds
        // stays local so the client's error message still prints. List forms
        // (0-1 args) are handled by the delay_query path, not routed as commands.
        m = p.match(/^#delay\s+\{(\d+(?:\.\d+)?|\$\{?\w+\}?)\}\s+\{[\s\S]+\}\s*$/i)
         || p.match(/^#delay\s+(\d+(?:\.\d+)?)\s+(?!\{)\S[\s\S]*$/i)
         || p.match(/^#delay\s+\{([^{}]+)\}\s+\{[\s\S]+\}\s+\{(\d+(?:\.\d+)?|\$\{?\w+\}?)\}\s*$/i);
        if (m) return { kind: 'delay', base: null, keys: [], display: null };
        // #undelay in a CHAIN routes silently (server removes, wildcard-capable).
        // A single-part typed #undelay is handled by the delay_query path instead
        // (which reports the removed count).
        m = p.match(/^#undelay\s+\{?([^{}\s]+)\}?\s*$/i);
        if (m) return { kind: 'undelay', base: null, keys: [], display: null };
        return null;
    }

    // Phase 3 Step 5a: single-part typed `#delay` (list), `#delay {pat}` (filtered
    // list) and `#undelay {pat}` are answered by the SERVER's pending-delay set via
    // delay_query — server delays (including trigger-scheduled ones, previously
    // invisible) are the authoritative timers. Returns true when routed. Falls
    // back to the local implementation when disconnected / bulk-reading.
    _tryRouteTypedDelayQuery(line) {
        if (!this.connection || !this.connection.connected || this.connection.mudLinkDead) return false;
        if (this._bulkLoading || this.readingSilent || this._silent) return false;
        const p = line.trim();
        let m = p.match(/^#delay\s*$/i);
        if (m) { this.connection.send('delay_query', { pattern: '*' }); return true; }
        m = p.match(/^#delay\s+\{?([^{}\s]+)\}?\s*$/i);
        if (m && !/^\d+(?:\.\d+)?$/.test(m[1])) {
            // Single non-numeric arg = wildcard list filter. (A single NUMERIC
            // arg is a malformed schedule — leave local for the usage error.)
            this.connection.send('delay_query', { pattern: m[1] });
            return true;
        }
        m = p.match(/^#undelay\s+\{?([^{}\s]+)\}?\s*$/i);
        if (m) { this.connection.send('delay_query', { pattern: m[1], remove: true }); return true; }
        return false;
    }

    // Render the server's answer: removal feedback (typed #undelay) or the
    // pending-delay listing in the local cmdDelay format (remaining seconds).
    _onDelayList(data) {
        if (data.removed !== undefined && data.removed !== null) {
            if (data.removed > 0) {
                this.appendOutput(`#OK: ${data.removed} DELAY${data.removed > 1 ? 'S' : ''} REMOVED.`, 'system');
            }
            return;
        }
        const delays = data.delays || [];
        if (!delays.length) {
            this.appendOutput(
                data.pattern && data.pattern !== '*'
                    ? `#DELAY: NO MATCHES FOUND FOR {${data.pattern}}.`
                    : '#DELAY: no delays defined.', 'system');
            return;
        }
        for (const d of delays) {
            this.appendOutput(`#DELAY {${d.name}} {${d.command}} {${d.remaining}}`, 'system');
        }
    }

    // Route a typed #-first line to the server iff EVERY part is plain or a
    // routable mutating verb, at least one part mutates, and the server can
    // actually receive it (WS up, MUD link alive, not inside a #read).
    _shouldRouteTypedVarLine(line) {
        if (!this.connection || !this.connection.connected || this.connection.mudLinkDead) return false;
        if (this._bulkLoading || this.readingSilent || this._silent) return false;
        const parts = this.parseCommands(line);
        let hasRouted = false;
        for (const part of parts) {
            const c = this._classifyRoutablePart(part);
            if (!c) return false;
            if (c.kind !== 'plain') hasRouted = true;
        }
        return hasRouted;
    }

    _routeTypedVarLine(line) {
        // Queue the local feedback echoes FIRST (printed when the var_update
        // round-trips with the authoritative value), then send the line whole
        // and unsubstituted — the server substitutes each part AFTER executing
        // prior parts, so `#var x 1;dostep$x` sequences correctly by design.
        // (sendCommand's wrapper flushes pending var_ops first, so any local
        // writes still queued land on the server before this line executes.)
        for (const part of this.parseCommands(line)) {
            const c = this._classifyRoutablePart(part);
            // Only var/math/unvar have feedback echoes; #delay/#undelay are
            // silent by tt++ parity (base is null for those kinds).
            if (c && c.kind !== 'plain' && c.base) this._queueTypedVarEcho(c);
        }
        this.connection.sendCommand(line);
    }

    _queueTypedVarEcho(c) {
        if (!this._typedVarEcho) this._typedVarEcho = new Map();
        const q = this._typedVarEcho.get(c.base) || [];
        q.push({ kind: c.kind, keys: c.keys, display: c.display, expires: Date.now() + 4000 });
        this._typedVarEcho.set(c.base, q);
    }

    // Consume the oldest live pending echo for a base name (FIFO — the server
    // emits var_updates in execution order, so multi-writes to the same name
    // in one chain pair up correctly). Expired entries (e.g. a #math whose
    // expression the server evaluator returned null for) are dropped silently.
    _takeTypedVarEcho(base) {
        if (!this._typedVarEcho) return null;
        const q = this._typedVarEcho.get(base);
        if (!q || !q.length) return null;
        while (q.length && q[0].expires < Date.now()) q.shift();
        const e = q.shift() || null;
        if (!q.length) this._typedVarEcho.delete(base);
        return e;
    }

    // Print the same feedback the local verb would have printed, but with the
    // AUTHORITATIVE value that just arrived. (A trigger-driven update to the
    // same name racing in this window would print its value instead — the
    // printed value is still the real current store value, so never a lie.)
    _printTypedVarEcho(echo, baseVal) {
        if (echo.kind === 'math') {
            this.appendOutput(`#math: $${echo.display} = ${baseVal}`, 'system');
            return;
        }
        if (echo.kind === 'var') {
            let val = baseVal;
            if (echo.keys.length && baseVal && typeof baseVal === 'object') {
                let obj = baseVal;
                for (let k of echo.keys) {
                    k = this.substituteVariables(k);
                    if (obj && typeof obj === 'object' && obj[k] !== undefined) obj = obj[k];
                    else { obj = undefined; break; }
                }
                if (obj !== undefined) val = obj;
            }
            this.appendOutput(`#OK: #VARIABLE {${echo.display}} HAS BEEN SET TO ${this.formatVariableValue(val)}.`, 'system');
        }
    }

    // The ONE place a server var_update is applied to the client view.
    // Direct assignment (no _touchVar) is the echo-prevention: applying a
    // server push must never queue a var_op back at the server. Also prints
    // the typed-mutation feedback (#OK/#math lines) for routed typed verbs.
    _applyVarUpdate(data) {
        if (data.variables) {
            for (const [key, val] of Object.entries(data.variables)) {
                this.variables[key] = val;
                const echo = this._takeTypedVarEcho(key);
                if (echo) this._printTypedVarEcho(echo, val);
            }
        }
        if (data.deleted) {
            for (const key of data.deleted) {
                const existed = this.variables[key] !== undefined;
                delete this.variables[key];
                delete this.variableClasses[key];
                const echo = this._takeTypedVarEcho(key);
                if (echo && echo.kind === 'unvar') {
                    this.appendOutput(`#OK: ${existed ? 1 : 0} VARIABLE(S) REMOVED.`, 'system');
                }
            }
        }
    }

    async executeCommandString(cmdStr) {
        if (!cmdStr) return;

        // Substitute variables first
        cmdStr = this.substituteVariables(cmdStr);

        // Split by semicolons, respecting braces and \ escapes
        const commands = this.parseCommands(cmdStr);

        // Execute each command sequentially (await async commands like #class)
        for (const cmd of commands) {
            if (cmd.startsWith('#')) {
                await this.processClientCommand(cmd);
            } else {
                this.connection.sendCommand(this.processTinTinEscapes(cmd));
            }
        }
    }

    // #showme/#show {message} [row] - Display message and process through triggers
    cmdShowme(args, rest) {
        if (args.length < 1 && !rest) {
            this.appendOutput('Usage: #showme {message} [row]', 'error');
            return;
        }

        // Check if last arg is a row number (for split screen)
        let row = null;
        let messageArgs = [...args];
        if (args.length >= 2) {
            const lastArg = args[args.length - 1];
            const possibleRow = parseInt(lastArg);
            // If last arg is a number (positive or negative), treat as row
            if (!isNaN(possibleRow) && String(possibleRow) === lastArg) {
                row = possibleRow;
                messageArgs = args.slice(0, -1);
            }
        }

        // Join all message arguments (supports both braced and unbraced input)
        let message = messageArgs.join(' ') || rest;
        message = this.substituteVariables(message);
        message = this.processTinTinEscapes(message);
        message = this.parseTinTinColors(message);

        // Split on newlines from \n escapes - each line is a separate output
        const lines = message.split('\n');
        for (const line of lines) {
            if (row !== null && (this.splitConfig.top > 0 || this.splitConfig.bottom > 0)) {
                // Display in split area (local only, no trigger processing)
                this.updateSplitRow(row, line);
            } else {
                // Send to server for trigger processing, then display result
                // This allows testing triggers with #showme
                if (this.connection && this.connection.isConnected()) {
                    this.connection.send('test_line', { line: line });
                } else {
                    // Fallback to local display if not connected
                    this.appendOutput(line, 'system');
                }
            }
        }
    }

    // #echo {message} - Display message locally (no trigger processing)
    cmdEcho(args, rest) {
        if (args.length < 1 && !rest) {
            this.appendOutput('Usage: #echo {message}', 'error');
            return;
        }
        let message = args.join(' ') || rest;
        message = this.substituteVariables(message);
        message = this.processTinTinEscapes(message);
        message = this.parseTinTinColors(message);
        // Split on newlines from \n escapes - each line is a separate output
        const lines = message.split('\n');
        for (const line of lines) {
            this.appendOutput(line, 'system');
        }
    }

    // #line {subcommand} {args} - Line processing subcommands
    async cmdLine(args, rest) {
        if (args.length < 1) {
            this.appendOutput('Usage: #line {gag|oneshot|quiet|ignore} {command}', 'error');
            return;
        }

        const subcommand = args[0].toLowerCase();

        switch (subcommand) {
            case 'gag':
                // #line gag - suppress current line (only meaningful in trigger context, handled server-side)
                // Client-side this is a no-op since there's no "current line"
                break;

            case 'oneshot': {
                // #line oneshot #action {pattern} {commands} [priority]
                // Creates a one-shot trigger that auto-removes after first match
                if (args.length < 2) {
                    this.appendOutput('Usage: #line oneshot #action {pattern} {commands}', 'error');
                    return;
                }
                // Reassemble remaining args to get the trigger command
                const triggerCmd = args.slice(1).join(' ');
                const typeMatch = triggerCmd.match(/^#?(action|act|gag|highlight|high)\s*/i);
                if (!typeMatch) {
                    this.appendOutput('#line oneshot: expected #action, #gag, or #highlight', 'error');
                    return;
                }
                const triggerType = typeMatch[1].toLowerCase();
                const triggerRest = triggerCmd.slice(typeMatch[0].length);

                // Parse braced arguments inline
                const triggerArgs = [];
                let ti = 0;
                while (ti < triggerRest.length) {
                    while (ti < triggerRest.length && triggerRest[ti] === ' ') ti++;
                    if (ti >= triggerRest.length) break;
                    if (triggerRest[ti] === '{') {
                        let depth = 1; let start = ti + 1; ti++;
                        while (ti < triggerRest.length && depth > 0) {
                            if (triggerRest[ti] === '{') depth++;
                            else if (triggerRest[ti] === '}') depth--;
                            ti++;
                        }
                        triggerArgs.push(triggerRest.slice(start, ti - 1));
                    } else {
                        let start = ti;
                        while (ti < triggerRest.length && triggerRest[ti] !== ' ') ti++;
                        triggerArgs.push(triggerRest.slice(start, ti));
                    }
                }

                if (triggerType === 'action' || triggerType === 'act') {
                    if (triggerArgs.length < 2) {
                        this.appendOutput('Usage: #line oneshot #action {pattern} {commands} [priority]', 'error');
                        return;
                    }
                    const pattern = triggerArgs[0];
                    const command = triggerArgs[1];
                    const priority = triggerArgs[2] ? parseInt(triggerArgs[2]) || 5 : 5;
                    const isTinTin = /%[*+?.dDwWsSaAcCpPuU0-9!]/.test(pattern) ||
                                     pattern.startsWith('^') || pattern.endsWith('$');
                    const trigger = {
                        id: this.generateId(),
                        name: `[oneshot] ${pattern.substring(0, 30)}`,
                        pattern,
                        matchType: isTinTin ? 'tintin' : 'exact',
                        actions: [{ type: 'command', command }],
                        priority,
                        enabled: true,
                        oneshot: true,
                        class: null
                    };
                    this.triggers.push(trigger);
                    await this.saveTriggers();
                    if (!this._silent) this.appendOutput(`#OK: ONESHOT ACTION {${pattern}} CREATED.`, 'system');
                } else if (triggerType === 'gag') {
                    if (triggerArgs.length < 1) return;
                    const pattern = triggerArgs[0];
                    const priority = triggerArgs[1] ? parseInt(triggerArgs[1]) || 5 : 5;
                    const isTinTin = /%[*+?.dDwWsSaAcCpPuU0-9!]/.test(pattern) ||
                                     pattern.startsWith('^') || pattern.endsWith('$');
                    const trigger = {
                        id: this.generateId(),
                        name: `[oneshot] ${pattern.substring(0, 30)}`,
                        pattern,
                        matchType: isTinTin ? 'tintin' : 'exact',
                        actions: [{ type: 'gag' }],
                        priority,
                        enabled: true,
                        oneshot: true,
                        class: null
                    };
                    this.triggers.push(trigger);
                    await this.saveTriggers();
                    if (!this._silent) this.appendOutput(`#OK: ONESHOT GAG {${pattern}} CREATED.`, 'system');
                } else if (triggerType === 'highlight' || triggerType === 'high') {
                    if (triggerArgs.length < 2) return;
                    const pattern = triggerArgs[0];
                    const color = triggerArgs[1];
                    const priority = triggerArgs[2] ? parseInt(triggerArgs[2]) || 5 : 5;
                    const isTinTin = /%[*+?.dDwWsSaAcCpPuU0-9!]/.test(pattern) ||
                                     pattern.startsWith('^') || pattern.endsWith('$');
                    const trigger = {
                        id: this.generateId(),
                        name: `[oneshot] ${pattern.substring(0, 30)}`,
                        pattern,
                        matchType: isTinTin ? 'tintin' : 'exact',
                        actions: [{ type: 'highlight', fgColor: color }],
                        priority,
                        enabled: true,
                        oneshot: true,
                        class: null
                    };
                    this.triggers.push(trigger);
                    await this.saveTriggers();
                    if (!this._silent) this.appendOutput(`#OK: ONESHOT HIGHLIGHT {${pattern}} CREATED.`, 'system');
                }
                break;
            }

            case 'quiet':
                // #line quiet {command} - execute command without system messages
                if (args.length >= 2) {
                    const oldSilent = this._silent;
                    this._silent = true;
                    const cmd = args.slice(1).join(' ');
                    await this.executeCommandString(cmd);
                    this._silent = oldSilent;
                }
                break;

            case 'substitute': {
                // #line substitute {flags} {command} - force substitution before execution
                // Common usage: #line substitute variables {command}
                // Flags: variables, functions, colors, escapes, all
                if (args.length >= 3) {
                    const flags = args[1].toLowerCase();
                    let cmd = args.slice(2).join(' ');
                    // Strip outer braces if present
                    if (cmd.startsWith('{') && cmd.endsWith('}')) {
                        cmd = cmd.slice(1, -1);
                    }
                    // Apply requested substitutions
                    if (flags === 'variables' || flags === 'all') {
                        cmd = this.substituteVariables(cmd);
                    }
                    if (flags === 'functions' || flags === 'all') {
                        cmd = this.substituteVariables(cmd); // functions are resolved during var substitution
                    }
                    if (flags === 'colors' || flags === 'all') {
                        cmd = this.parseTinTinColors(cmd);
                    }
                    if (flags === 'escapes' || flags === 'all') {
                        cmd = this.processTinTinEscapes(cmd);
                    }
                    await this.executeCommandString(cmd);
                }
                break;
            }

            case 'ignore':
                // #line ignore {command} - execute command with triggers disabled
                // (client-side no-op since triggers run server-side)
                if (args.length >= 2) {
                    const cmd = args.slice(1).join(' ');
                    await this.executeCommandString(cmd);
                }
                break;

            default:
                // Unknown #line subcommand — pass through silently
                break;
        }
    }

    // #bell - Play alert sound
    cmdBell() {
        this.playBell();
        this.appendOutput('[BELL]', 'system');
    }

    // Play bell/alert sound
    playBell(soundType = null) {
        try {
            const sound = soundType || this.preferences.notificationSound || 'classic';
            // Guard against NaN/non-numeric values that may have been saved by
            // older versions of savePreferences (?? doesn't catch NaN, so a
            // bad parseInt result poisoned preferences and produced NaN volume
            // → silent Web Audio gain). 2026-05-07.
            const rawVol = this.preferences.notificationVolume;
            const volPct = Number.isFinite(rawVol) ? Math.max(0, Math.min(100, rawVol)) : 30;
            const volume = volPct / 100;

            const audioContext = new (window.AudioContext || window.webkitAudioContext)();

            switch (sound) {
                case 'classic':
                    this.playTone(audioContext, 800, 'sine', volume, 150);
                    break;

                case 'ping':
                    // Higher, softer ping
                    this.playTone(audioContext, 1200, 'sine', volume * 0.7, 100);
                    break;

                case 'double':
                    // Two quick beeps
                    this.playTone(audioContext, 800, 'sine', volume, 80);
                    setTimeout(() => {
                        this.playTone(audioContext, 800, 'sine', volume, 80);
                    }, 120);
                    break;

                case 'chime':
                    // Pleasant multi-tone chime
                    this.playTone(audioContext, 523, 'sine', volume * 0.6, 150); // C5
                    setTimeout(() => this.playTone(audioContext, 659, 'sine', volume * 0.5, 150), 100); // E5
                    setTimeout(() => this.playTone(audioContext, 784, 'sine', volume * 0.4, 200), 200); // G5
                    break;

                case 'alert':
                    // More urgent sound
                    this.playTone(audioContext, 880, 'square', volume * 0.4, 100);
                    setTimeout(() => this.playTone(audioContext, 988, 'square', volume * 0.4, 100), 120);
                    break;

                case 'gentle':
                    // Soft low tone
                    this.playTone(audioContext, 440, 'sine', volume * 0.5, 200);
                    break;

                default:
                    this.playTone(audioContext, 800, 'sine', volume, 150);
            }
        } catch (e) {
            console.error('Failed to play bell:', e);
        }
    }

    // Helper to play a single tone
    playTone(audioContext, frequency, type, volume, duration) {
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();

        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);

        oscillator.frequency.value = frequency;
        oscillator.type = type;
        gainNode.gain.setValueAtTime(volume, audioContext.currentTime);
        // Fade out to avoid click
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + duration / 1000);

        oscillator.start();
        setTimeout(() => {
            oscillator.stop();
        }, duration);
    }

    // #send {text} - Send raw text to MUD
    cmdSend(args) {
        if (args.length < 1) {
            this.appendOutput('Usage: #send {text}', 'error');
            return;
        }

        // Join all arguments (supports both #send {text} and #send text without braces)
        let text = args.join(' ');
        text = this.substituteVariables(text);
        text = this.processTinTinEscapes(text);
        // Use raw=true to bypass semicolon splitting (ANSI codes contain semicolons)
        this.connection.sendCommand(text, true);
    }

    // #ifttt {message} - Fire a notification to IFTTT (server-side Maker webhook).
    // The send happens server-side (the client never holds the key); we just forward
    // the variable-substituted message. Speaker label is "wmtclient"; the message rides
    // in value3 of the user's 3K event (handled in server.js).
    cmdIfttt(args, rest) {
        let message = args.join(' ') || rest;
        if (!message) {
            this.appendOutput('Usage: #ifttt {message}', 'error');
            return;
        }
        message = this.substituteVariables(message);
        message = this.processTinTinEscapes(message);
        if (this.connection && this.connection.isConnected()) {
            this.connection.send('ifttt', { text: message });
        } else {
            this.appendOutput('#ifttt: not connected to server', 'error');
        }
    }

    // #loop {start} {end} {variable} {commands}
    // Reference: https://tintin.mudhalla.net/manual/loop.php
    cmdLoop(args, rest) {
        if (args.length < 4) {
            this.appendOutput('Usage: #loop {start} {end} {variable} {commands}', 'error');
            return;
        }

        const start = parseInt(this.substituteVariables(args[0]));
        const end = parseInt(this.substituteVariables(args[1]));
        const varName = args[2];
        const commands = args[3];

        if (isNaN(start) || isNaN(end)) {
            this.appendOutput('Loop start and end must be numbers', 'error');
            return;
        }

        // Limit iterations to prevent infinite loops
        const maxIterations = 1000;
        const step = start <= end ? 1 : -1;
        let iterations = 0;

        // Reset loop control flags
        this.loopBreak = false;
        this.loopContinue = false;

        for (let i = start; step > 0 ? i <= end : i >= end; i += step) {
            if (++iterations > maxIterations) {
                this.appendOutput('Loop exceeded maximum iterations (1000)', 'error');
                break;
            }
            this._touchVar(varName).variables[varName] = String(i);
            this.executeCommandString(commands);

            // Check for #break
            if (this.loopBreak) {
                this.loopBreak = false;
                break;
            }
            // Check for #continue (just reset flag, loop continues normally)
            if (this.loopContinue) {
                this.loopContinue = false;
            }
        }
    }

    // #foreach {list} {variable} {commands}
    // Iterates over a list (semicolon-separated or brace-separated)
    // Reference: https://tintin.mudhalla.net/manual/foreach.php
    cmdForeach(args, rest) {
        if (args.length < 3) {
            // Silently do nothing for empty lists (TinTin++ behavior)
            // e.g., #foreach $emptylist[%*] var {cmds} → resolves to 2 args when list is empty
            return;
        }

        const varName = args[1];
        const commands = args[2];

        // Check for table iteration: $var[%*] — iterate over table/list values directly
        // This preserves nested objects so $varName[key] access works in the loop body
        const tableMatch = args[0].match(/^\$(\w+)\[%\*\]$/);
        let items = [];

        if (tableMatch) {
            const tableName = tableMatch[1];
            const tableVal = this.variables[tableName];
            if (typeof tableVal === 'object' && tableVal !== null) {
                // Get all values, preserving object structure
                const keys = Object.keys(tableVal).sort((a, b) => {
                    const na = parseInt(a), nb = parseInt(b);
                    if (!isNaN(na) && !isNaN(nb)) return na - nb;
                    return String(a).localeCompare(String(b));
                });
                items = keys.map(k => tableVal[k]);
            }
        }

        if (items.length === 0) {
            const listStr = this.substituteVariables(args[0]);

            if (listStr.includes('{') && listStr.includes('}')) {
                // Brace-separated: {{bob}{tim}{kim}}
                const braceRegex = /\{([^{}]*)\}/g;
                let match;
                while ((match = braceRegex.exec(listStr)) !== null) {
                    items.push(match[1]);
                }
            }

            // If no brace items found, try semicolon-separated
            if (items.length === 0) {
                items = listStr.split(';').map(s => s.trim()).filter(s => s.length > 0);
            }
        }

        if (items.length === 0) {
            // Empty list, nothing to iterate
            return;
        }

        // Limit iterations to prevent infinite loops
        const maxIterations = 1000;
        let iterations = 0;

        // Reset loop control flags
        this.loopBreak = false;
        this.loopContinue = false;

        for (const item of items) {
            if (++iterations > maxIterations) {
                this.appendOutput('Foreach exceeded maximum iterations (1000)', 'error');
                break;
            }
            // Preserve objects for nested table access ($var[key])
            this._touchVar(varName).variables[varName] = (typeof item === 'object' && item !== null) ? item : String(item);
            this.executeCommandString(commands);

            // Check for #break
            if (this.loopBreak) {
                this.loopBreak = false;
                break;
            }
            // Check for #continue (just reset flag, loop continues normally)
            if (this.loopContinue) {
                this.loopContinue = false;
            }
        }
    }

    // #list {variable} {option} [argument]
    // Manages list variables with TinTin++ compatible operations
    // Reference: https://tintin.mudhalla.net/manual/list.php
    cmdList(args, rest) {
        if (args.length < 2) {
            this.appendOutput('Usage: #list {variable} {option} [argument]', 'error');
            this.appendOutput('Options: add, clear, copy, create, delete, explode, filter, find, get, indexate, insert, numerate, order, reverse, set, shuffle, simplify, size, sort, swap, tokenize', 'system');
            return;
        }

        const varName = args[0];
        const option = args[1].toLowerCase();

        // Helper: ensure variable is an array (stored as object for TinTin++ compatibility)
        const ensureList = () => {
            if (this.variables[varName] === undefined) {
                this._touchVar(varName).variables[varName] = {};
            } else if (typeof this.variables[varName] !== 'object') {
                // Convert simple value to single-element list
                this._touchVar(varName).variables[varName] = { 1: this.variables[varName] };
            }
            return this.variables[varName];
        };

        // Helper: convert list object to array (values only)
        const toArray = (obj) => {
            if (typeof obj !== 'object' || obj === null) return [];
            // Get keys sorted numerically
            const keys = Object.keys(obj).map(k => parseInt(k)).filter(k => !isNaN(k)).sort((a, b) => a - b);
            return keys.map(k => obj[k]);
        };

        // Helper: convert array back to 1-indexed object
        const fromArray = (arr) => {
            const obj = {};
            arr.forEach((val, idx) => {
                obj[idx + 1] = val;
            });
            return obj;
        };

        // Helper: resolve index (1-based, negative from end)
        const resolveIndex = (idx, len) => {
            let i = parseInt(idx);
            if (isNaN(i)) return -1;
            if (i > 0) return i - 1;  // Convert 1-based to 0-based
            if (i < 0) return len + i;  // Negative from end
            return -1;
        };

        switch (option) {
            case 'add': {
                // #list {var} add {item1} {item2} ...
                const list = ensureList();
                const arr = toArray(list);
                for (let i = 2; i < args.length; i++) {
                    const item = this.substituteVariables(args[i]);
                    // Items can be semicolon-separated
                    item.split(';').forEach(subItem => {
                        if (subItem.trim()) arr.push(subItem.trim());
                    });
                }
                this._touchVar(varName).variables[varName] = fromArray(arr);
                break;
            }

            case 'clear': {
                // #list {var} clear
                this._touchVar(varName).variables[varName] = {};
                break;
            }

            case 'create': {
                // #list {var} create {item1} {item2} ...
                const arr = [];
                for (let i = 2; i < args.length; i++) {
                    const item = this.substituteVariables(args[i]);
                    // Items can be semicolon-separated
                    item.split(';').forEach(subItem => {
                        if (subItem.trim()) arr.push(subItem.trim());
                    });
                }
                this._touchVar(varName).variables[varName] = fromArray(arr);
                break;
            }

            case 'delete': {
                // #list {var} delete {index}
                if (args.length < 3) {
                    this.appendOutput('Usage: #list {var} delete {index}', 'error');
                    return;
                }
                const list = ensureList();
                const arr = toArray(list);
                const idx = resolveIndex(args[2], arr.length);
                if (idx >= 0 && idx < arr.length) {
                    arr.splice(idx, 1);
                    this._touchVar(varName).variables[varName] = fromArray(arr);
                }
                break;
            }

            case 'find': {
                // #list {var} find {item} {result_var}
                if (args.length < 4) {
                    this.appendOutput('Usage: #list {var} find {item} {result_var}', 'error');
                    return;
                }
                const list = ensureList();
                const arr = toArray(list);
                const searchItem = this.substituteVariables(args[2]);
                const resultVar = args[3];
                const foundIdx = arr.findIndex(item => item === searchItem);
                // Return 1-based index, or 0 if not found
                this._touchVar(resultVar).variables[resultVar] = foundIdx >= 0 ? foundIdx + 1 : 0;
                break;
            }

            case 'get': {
                // #list {var} get {index} {result_var}
                if (args.length < 4) {
                    this.appendOutput('Usage: #list {var} get {index} {result_var}', 'error');
                    return;
                }
                const list = ensureList();
                const arr = toArray(list);
                const idx = resolveIndex(args[2], arr.length);
                const resultVar = args[3];
                if (idx >= 0 && idx < arr.length) {
                    this._touchVar(resultVar).variables[resultVar] = arr[idx];
                } else {
                    this._touchVar(resultVar).variables[resultVar] = '';
                }
                break;
            }

            case 'insert': {
                // #list {var} insert {index} {item}
                if (args.length < 4) {
                    this.appendOutput('Usage: #list {var} insert {index} {item}', 'error');
                    return;
                }
                const list = ensureList();
                const arr = toArray(list);
                let idx = resolveIndex(args[2], arr.length + 1);  // +1 allows inserting at end
                const item = this.substituteVariables(args[3]);
                if (idx < 0) idx = 0;
                if (idx > arr.length) idx = arr.length;
                arr.splice(idx, 0, item);
                this._touchVar(varName).variables[varName] = fromArray(arr);
                break;
            }

            case 'set': {
                // #list {var} set {index} {item}
                if (args.length < 4) {
                    this.appendOutput('Usage: #list {var} set {index} {item}', 'error');
                    return;
                }
                const list = ensureList();
                const arr = toArray(list);
                const idx = resolveIndex(args[2], arr.length);
                const item = this.substituteVariables(args[3]);
                if (idx >= 0 && idx < arr.length) {
                    arr[idx] = item;
                    this._touchVar(varName).variables[varName] = fromArray(arr);
                }
                break;
            }

            case 'size': {
                // #list {var} size {result_var}
                if (args.length < 3) {
                    this.appendOutput('Usage: #list {var} size {result_var}', 'error');
                    return;
                }
                const list = this.variables[varName];
                const resultVar = args[2];
                if (typeof list === 'object' && list !== null) {
                    this._touchVar(resultVar).variables[resultVar] = Object.keys(list).length;
                } else if (list !== undefined) {
                    this._touchVar(resultVar).variables[resultVar] = 1;
                } else {
                    this._touchVar(resultVar).variables[resultVar] = 0;
                }
                break;
            }

            case 'sort': {
                // #list {var} sort - Sort alphabetically
                // If indexate set a sort field, sort nested objects by that field
                const list = ensureList();
                const arr = toArray(list);
                const sortField = this._listSortKeys?.[varName];
                if (sortField) {
                    arr.sort((a, b) => {
                        const va = (typeof a === 'object' && a !== null) ? String(a[sortField] || '') : String(a);
                        const vb = (typeof b === 'object' && b !== null) ? String(b[sortField] || '') : String(b);
                        return va.localeCompare(vb);
                    });
                    delete this._listSortKeys[varName];
                } else {
                    arr.sort((a, b) => String(a).localeCompare(String(b)));
                }
                this._touchVar(varName).variables[varName] = fromArray(arr);
                break;
            }

            case 'order': {
                // #list {var} order - Sort alphanumerically (numbers before letters)
                const list = ensureList();
                const arr = toArray(list);
                arr.sort((a, b) => {
                    const numA = parseFloat(a);
                    const numB = parseFloat(b);
                    if (!isNaN(numA) && !isNaN(numB)) return numA - numB;
                    if (!isNaN(numA)) return -1;
                    if (!isNaN(numB)) return 1;
                    return String(a).localeCompare(String(b));
                });
                this._touchVar(varName).variables[varName] = fromArray(arr);
                break;
            }

            case 'reverse': {
                // #list {var} reverse
                const list = ensureList();
                const arr = toArray(list);
                arr.reverse();
                this._touchVar(varName).variables[varName] = fromArray(arr);
                break;
            }

            case 'shuffle': {
                // #list {var} shuffle
                const list = ensureList();
                const arr = toArray(list);
                // Fisher-Yates shuffle
                for (let i = arr.length - 1; i > 0; i--) {
                    const j = Math.floor(Math.random() * (i + 1));
                    [arr[i], arr[j]] = [arr[j], arr[i]];
                }
                this._touchVar(varName).variables[varName] = fromArray(arr);
                break;
            }

            case 'collapse': {
                // #list {var} collapse {result_var} - Turn list into semicolon-separated string
                if (args.length < 3) {
                    this.appendOutput('Usage: #list {var} collapse {result_var}', 'error');
                    return;
                }
                const list = ensureList();
                const arr = toArray(list);
                const resultVar = args[2];
                this._touchVar(resultVar).variables[resultVar] = arr.join(';');
                break;
            }

            case 'explode': {
                // #list {var} explode {string_var} - Turn string into list
                if (args.length < 3) {
                    this.appendOutput('Usage: #list {var} explode {string_var}', 'error');
                    return;
                }
                const stringVal = this.substituteVariables('$' + args[2]);
                const arr = stringVal.split(';').map(s => s.trim()).filter(s => s.length > 0);
                this._touchVar(varName).variables[varName] = fromArray(arr);
                break;
            }

            case 'tokenize': {
                // #list {var} tokenize {string} - Turn string into character list
                if (args.length < 3) {
                    this.appendOutput('Usage: #list {var} tokenize {string}', 'error');
                    return;
                }
                const str = this.substituteVariables(args[2]);
                const arr = str.split('');
                this._touchVar(varName).variables[varName] = fromArray(arr);
                break;
            }

            case 'copy': {
                // #list {dst} copy {src} - Deep copy one list variable to another
                if (args.length < 3) {
                    this.appendOutput('Usage: #list {dst} copy {src}', 'error');
                    return;
                }
                const srcName = args[2];
                const srcVal = this.variables[srcName];
                if (srcVal === undefined) {
                    // Silently do nothing — TinTin++ doesn't error on missing list in scripts
                    return;
                }
                this._touchVar(varName).variables[varName] = JSON.parse(JSON.stringify(srcVal));
                break;
            }

            case 'filter': {
                // #list {var} filter {pattern} {result} - Find all matching items
                if (args.length < 4) {
                    this.appendOutput('Usage: #list {var} filter {pattern} {result_var}', 'error');
                    return;
                }
                const list = ensureList();
                const arr = toArray(list);
                const pattern = this.substituteVariables(args[2]);
                const resultVar = args[3];
                const indices = [];
                arr.forEach((item, idx) => {
                    if (this.matchWild(String(item), pattern)) {
                        indices.push(idx + 1); // 1-based
                    }
                });
                this._touchVar(resultVar).variables[resultVar] = fromArray(indices);
                break;
            }

            case 'swap': {
                // #list {var} swap {idx1} {idx2} - Swap two elements
                if (args.length < 4) {
                    this.appendOutput('Usage: #list {var} swap {idx1} {idx2}', 'error');
                    return;
                }
                const list = ensureList();
                const arr = toArray(list);
                const idx1 = resolveIndex(args[2], arr.length);
                const idx2 = resolveIndex(args[3], arr.length);
                if (idx1 >= 0 && idx1 < arr.length && idx2 >= 0 && idx2 < arr.length) {
                    [arr[idx1], arr[idx2]] = [arr[idx2], arr[idx1]];
                    this._touchVar(varName).variables[varName] = fromArray(arr);
                }
                break;
            }

            case 'index':
            case 'indexate': {
                // #list {var} indexate {field} - Set sort key for nested tables
                // #list {var} indexate         - Re-index to 1..N (repair key gaps)
                if (args.length >= 3) {
                    // Store sort field for next #list sort call
                    if (!this._listSortKeys) this._listSortKeys = {};
                    this._listSortKeys[varName] = args[2];
                } else {
                    const list = ensureList();
                    const arr = toArray(list);
                    this._touchVar(varName).variables[varName] = fromArray(arr);
                }
                break;
            }

            case 'numerate': {
                // #list {var} numerate - Convert string values that look like numbers
                const list = ensureList();
                const arr = toArray(list);
                const numerated = arr.map(item => {
                    const num = Number(item);
                    return (!isNaN(num) && String(item).trim() !== '') ? num : item;
                });
                this._touchVar(varName).variables[varName] = fromArray(numerated);
                break;
            }

            case 'simplify': {
                // #list {var} simplify {result} - If single element, store as scalar
                if (args.length < 3) {
                    this.appendOutput('Usage: #list {var} simplify {result_var}', 'error');
                    return;
                }
                const list = ensureList();
                const arr = toArray(list);
                const resultVar = args[2];
                if (arr.length === 1) {
                    this._touchVar(resultVar).variables[resultVar] = arr[0];
                } else {
                    this._touchVar(resultVar).variables[resultVar] = fromArray(arr);
                }
                break;
            }

            default:
                this.appendOutput(`Unknown list option: ${option}`, 'error');
                this.appendOutput('Options: add, clear, create, delete, find, get, insert, set, size, sort, order, reverse, shuffle, collapse, explode, tokenize, copy, filter, swap, indexate, numerate, simplify', 'system');
                return;  // Don't sync on error
        }
        this.syncVariablesToServer();
    }

    // #prompt {text} {new text} {row} {col}
    // Captures prompts and displays them in the split screen status area
    // Reference: https://tintin.mudhalla.net/manual/prompt.php
    cmdPrompt(args) {
        if (args.length < 1) {
            // List existing prompts
            if (this.prompts.length === 0) {
                this.appendOutput('No prompts defined.', 'system');
            } else {
                this.appendOutput('Prompts:', 'system');
                this.prompts.forEach(p => {
                    const rowInfo = p.row !== undefined ? ` row:${p.row}` : '';
                    const colInfo = p.col !== undefined ? ` col:${p.col}` : '';
                    this.appendOutput(`  ${p.pattern} → ${p.replacement || '(original)'}${rowInfo}${colInfo}`, 'system');
                });
            }
            return;
        }

        const pattern = args[0];
        const replacement = args[1] || '';  // Empty means display original
        const row = args[2] !== undefined ? parseInt(args[2]) : -2;  // Default row -2
        const col = args[3] !== undefined ? parseInt(args[3]) : undefined;

        // Check if prompt already exists with same pattern
        const existing = this.prompts.findIndex(p => p.pattern === pattern);
        if (existing >= 0) {
            this.prompts[existing] = {
                ...this.prompts[existing],
                replacement,
                row: isNaN(row) ? -2 : row,
                col: col
            };
            this.appendOutput(`Prompt updated: ${pattern}`, 'system');
        } else {
            this.prompts.push({
                id: this.generateId(),
                pattern,
                matchType: 'tintin',
                replacement,
                row: isNaN(row) ? -2 : row,
                col: col,
                enabled: true
            });
            this.appendOutput(`Prompt created: ${pattern}`, 'system');
        }

        // Send prompts to server for processing (like triggers)
        this.savePrompts();
    }

    // #unprompt {pattern} - Remove a prompt
    cmdUnprompt(args) {
        if (args.length < 1) {
            this.appendOutput('Usage: #unprompt {pattern}', 'error');
            return;
        }

        const pattern = args[0];
        const index = this.prompts.findIndex(p => p.pattern === pattern);
        if (index >= 0) {
            this.prompts.splice(index, 1);
            this.appendOutput(`Prompt removed: ${pattern}`, 'system');
            this.savePrompts();
        } else {
            this.appendOutput(`Prompt not found: ${pattern}`, 'error');
        }
    }

    // Save prompts to server (similar to triggers)
    async savePrompts() {
        // For now, prompts are stored client-side only
        // Server-side processing would require updating server.js
        // Store in localStorage as a backup
        try {
            localStorage.setItem('wmt_prompts', JSON.stringify(this.prompts));
        } catch (e) {
            console.error('Failed to save prompts:', e);
        }

        // Also send to connection if available
        if (this.connection && this.connection.isConnected()) {
            this.connection.send('set_prompts', { prompts: this.prompts });
        }
    }

    // Load prompts from storage
    loadPrompts() {
        try {
            const stored = localStorage.getItem('wmt_prompts');
            if (stored) {
                this.prompts = JSON.parse(stored);
            }
        } catch (e) {
            console.error('Failed to load prompts:', e);
        }
    }

    // #pathdir {dir} {reversed dir} {coord}
    // Defines direction mappings for speedwalk
    // Reference: https://tintin.mudhalla.net/manual/pathdir.php
    cmdPathdir(args) {
        if (args.length < 1) {
            // List all pathdirs
            this.appendOutput('Pathdirs:', 'system');
            Object.entries(this.pathdirs).forEach(([dir, info]) => {
                this.appendOutput(`  ${dir} ↔ ${info.reverse} (coord: ${info.coord})`, 'system');
            });
            return;
        }

        if (args.length < 3) {
            this.appendOutput('Usage: #pathdir {dir} {reversed dir} {coord}', 'error');
            return;
        }

        const dir = args[0].toLowerCase();
        const reverse = args[1].toLowerCase();
        const coord = parseInt(args[2]);

        if (isNaN(coord)) {
            this.appendOutput('Coordinate must be a number', 'error');
            return;
        }

        this.pathdirs[dir] = { reverse, coord };
        this.appendOutput(`Pathdir set: ${dir} ↔ ${reverse} (coord: ${coord})`, 'system');
    }

    // #unpathdir {dir} - Remove a pathdir
    cmdUnpathdir(args) {
        if (args.length < 1) {
            this.appendOutput('Usage: #unpathdir {dir}', 'error');
            return;
        }

        const dir = args[0].toLowerCase();
        if (this.pathdirs[dir]) {
            delete this.pathdirs[dir];
            this.appendOutput(`Pathdir removed: ${dir}`, 'system');
        } else {
            this.appendOutput(`Pathdir not found: ${dir}`, 'error');
        }
    }

    // #config {option} {value} - Set configuration options
    // Reference: https://tintin.mudhalla.net/manual/config.php
    cmdVerbatim(args) {
        this.preferences.verbatimMode = !this.preferences.verbatimMode;
        const state = this.preferences.verbatimMode ? 'ON' : 'OFF';
        this.appendOutput(`Verbatim mode ${state}`, 'system');
        // Update settings checkbox if panel is open
        const checkbox = document.getElementById('pref-verbatim');
        if (checkbox) checkbox.checked = this.preferences.verbatimMode;
        // Persist
        this.saveCurrentPreferences();
    }

    cmdConfig(args) {
        if (args.length < 1) {
            // Show current config
            const deadmanStatus = this.preferences.idleDisconnectMinutes
                ? `ON (${this.preferences.idleDisconnectMinutes} min)`
                : 'OFF';
            const ppVal = this.preferences.packetPatch ?? 1.0;
            const ppStatus = ppVal > 0 ? `${ppVal}s` : 'OFF';
            this.appendOutput('Configuration:', 'system');
            this.appendOutput(`  SPEEDWALK: ${this.speedwalkEnabled ? 'ON' : 'OFF'}`, 'system');
            this.appendOutput(`  VERBATIM: ${this.preferences.verbatimMode ? 'ON' : 'OFF'}`, 'system');
            this.appendOutput(`  DEADMAN: ${deadmanStatus}`, 'system');
            this.appendOutput(`  PACKET_PATCH: ${ppStatus}`, 'system');
            return;
        }

        const option = args[0].toUpperCase();
        const value = args.length > 1 ? args[1].toUpperCase() : null;

        switch (option) {
            case 'SPEEDWALK':
                if (value === 'ON' || value === '1' || value === 'TRUE') {
                    this.speedwalkEnabled = true;
                    this.appendOutput('Speedwalk enabled', 'system');
                } else if (value === 'OFF' || value === '0' || value === 'FALSE') {
                    this.speedwalkEnabled = false;
                    this.appendOutput('Speedwalk disabled', 'system');
                } else if (value === null) {
                    this.appendOutput(`SPEEDWALK: ${this.speedwalkEnabled ? 'ON' : 'OFF'}`, 'system');
                } else {
                    this.appendOutput('Usage: #config {SPEEDWALK} {ON|OFF}', 'error');
                }
                break;

            case 'DEADMAN':
                if (value === 'OFF' || value === '0' || value === 'FALSE') {
                    this.preferences.idleDisconnectMinutes = 0;
                    this.stopIdleChecker();
                    this.appendOutput('Deadman switch disabled', 'system');
                } else if (value === null) {
                    const status = this.preferences.idleDisconnectMinutes
                        ? `ON (${this.preferences.idleDisconnectMinutes} min)`
                        : 'OFF';
                    this.appendOutput(`DEADMAN: ${status}`, 'system');
                } else {
                    // Accept ON (uses 30 min default) or a number of minutes
                    let minutes = 0;
                    if (value === 'ON' || value === '1' || value === 'TRUE') {
                        minutes = 30;
                    } else {
                        minutes = parseInt(value);
                    }
                    if (minutes > 0) {
                        this.preferences.idleDisconnectMinutes = minutes;
                        this.startIdleChecker();
                        this.appendOutput(`Deadman switch enabled: ${minutes} minutes`, 'system');
                    } else {
                        this.appendOutput('Usage: #config {DEADMAN} {ON|OFF|minutes}', 'error');
                    }
                }
                break;

            case 'PACKET_PATCH':
            case 'PACKETPATCH':
                if (value === 'OFF' || value === '0' || value === 'FALSE') {
                    this.preferences.packetPatch = 0;
                    this.connection.packetPatch = 0;
                    this.connection.send('set_packet_patch', { value: 0 });
                    this.appendOutput('Packet patch disabled', 'system');
                } else if (value === null) {
                    const ppVal = this.preferences.packetPatch ?? 1.0;
                    this.appendOutput(`PACKET_PATCH: ${ppVal > 0 ? ppVal + 's' : 'OFF'}`, 'system');
                } else {
                    const seconds = parseFloat(value);
                    if (!isNaN(seconds) && seconds >= 0 && seconds <= 2) {
                        this.preferences.packetPatch = seconds;
                        this.connection.packetPatch = seconds;
                        this.connection.send('set_packet_patch', { value: seconds });
                        if (seconds > 0) {
                            this.appendOutput(`Packet patch set to ${seconds}s`, 'system');
                        } else {
                            this.appendOutput('Packet patch disabled', 'system');
                        }
                    } else {
                        this.appendOutput('Usage: #config {PACKET_PATCH} {0-2 seconds|OFF}', 'error');
                    }
                }
                this.savePreferences();
                break;

            default:
                this.appendOutput(`Unknown config option: ${option}`, 'error');
                this.appendOutput('Available options: SPEEDWALK, DEADMAN, PACKET_PATCH', 'system');
        }
    }

    // Expand speedwalk notation (e.g., "3n2e" -> "n;n;n;e;e")
    expandSpeedwalk(input) {
        if (!this.speedwalkEnabled) return null;

        // Check if this looks like a speedwalk command
        // Must contain only digits and valid direction letters
        const validDirs = Object.keys(this.pathdirs).sort((a, b) => b.length - a.length);
        const dirPattern = validDirs.map(d => d.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');

        // Pattern: optional digit(s) followed by direction, repeated
        const speedwalkRegex = new RegExp(`^(\\d*(${dirPattern}))+$`, 'i');

        if (!speedwalkRegex.test(input)) return null;

        // Parse and expand
        const commands = [];
        let remaining = input.toLowerCase();

        while (remaining.length > 0) {
            // Extract optional count
            const countMatch = remaining.match(/^(\d+)/);
            let count = 1;
            if (countMatch) {
                count = parseInt(countMatch[1]);
                remaining = remaining.substring(countMatch[0].length);
            }

            // Find the longest matching direction
            let foundDir = null;
            for (const dir of validDirs) {
                if (remaining.startsWith(dir)) {
                    foundDir = dir;
                    break;
                }
            }

            if (!foundDir) {
                // Not a valid speedwalk, return null
                return null;
            }

            // Add the direction 'count' times
            for (let i = 0; i < count; i++) {
                commands.push(foundDir);
            }

            remaining = remaining.substring(foundDir.length);
        }

        return commands.length > 0 ? commands.join(';') : null;
    }

    // #format {variable} {format} [args...] - Format a string (TinTin++ compatible)
    // Specifiers: %s string, %d int, %f float, %m math, %g grouping, %u upper, %l lower,
    // %n capitalize, %r reverse, %p strip spaces, %t time, %a/%c char, %A char value,
    // %x/%X hex, %D hex2dec, %L length, %T epoch, %U microseconds, %H hash, %M metric
    // Padding: %+9s (pre-pad), %-9s (post-pad), %.8s (max length)
    cmdFormat(args) {
        if (args.length < 2) {
            this.appendOutput('Usage: #format {variable} {format} [args...]', 'error');
            return;
        }

        const { name: varName, keys: varKeys } = this.parseVariableName(args[0]);
        let format = args[1];
        let argIndex = 2;

        // Helper to get next argument
        const getArg = () => {
            if (argIndex < args.length) {
                return this.substituteVariables(args[argIndex++]);
            }
            return '';
        };

        // Process format specifiers with optional padding: %+9s, %-9s, %.8s, %9s
        format = format.replace(/%([+\-]?)(\d*)(?:\.(\d+))?(\d+|[sdcfxXaAmMgGulnrphDLTtUH%])/g, (match, padDir, padWidth, maxLen, spec) => {
            // Handle %% escape
            if (spec === '%') return '%';

            // Handle positional args like %1, %2
            if (/^\d+$/.test(spec)) {
                const idx = parseInt(spec) + 1; // %1 = args[2]
                let val = args[idx] !== undefined ? this.substituteVariables(args[idx]) : '';
                return this.applyFormatPadding(val, padDir, padWidth, maxLen);
            }

            let val = getArg();
            let result;

            switch (spec) {
                case 's': // String
                    result = String(val);
                    break;
                case 'd': // Integer (evaluates math expressions like TinTin++ get_number())
                    {
                        const dres = this.mathexp(String(val));
                        result = String(Math.trunc(dres.type === 'string' ? this.tintoi(dres.str) : dres.val) || 0);
                    }
                    break;
                case 'f': // Float
                    result = String(parseFloat(val) || 0);
                    break;
                case 'm': // Math expression
                    {
                        const mres = this.mathexp(val);
                        result = String(mres.type === 'string' ? this.tintoi(mres.str) : mres.val);
                    }
                    break;
                case 'G': // Alias for %g
                case 'g': // Thousand grouping (1234567 -> 1,234,567)
                    const num = parseFloat(val) || 0;
                    result = num.toLocaleString('en-US');
                    break;
                case 'u': // Uppercase
                    result = String(val).toUpperCase();
                    break;
                case 'l': // Lowercase
                    result = String(val).toLowerCase();
                    break;
                case 'n': // Capitalize first letter (only first char, rest unchanged)
                    result = String(val).charAt(0).toUpperCase() + String(val).slice(1);
                    break;
                case 'r': // Reverse string
                    result = String(val).split('').reverse().join('');
                    break;
                case 'p': // Strip leading/trailing spaces
                    result = String(val).trim();
                    break;
                case 'h': // Header line (fill with dashes)
                    const hdrLen = parseInt(padWidth) || 78;
                    const hdrText = String(val);
                    if (hdrText) {
                        const side = Math.floor((hdrLen - hdrText.length - 2) / 2);
                        result = '-'.repeat(Math.max(0, side)) + ' ' + hdrText + ' ' + '-'.repeat(Math.max(0, side));
                    } else {
                        result = '-'.repeat(hdrLen);
                    }
                    break;
                case 'a': // Character from charset value (number to character)
                    result = String.fromCharCode(parseInt(val) || 0);
                    break;
                case 'c': // Color code (TinTin++ color name to escape) - pass through in web client
                    result = String(val);
                    break;
                case 'A': // Character's numeric value
                    result = String(String(val).charCodeAt(0) || 0);
                    break;
                case 'x': // Decimal to hex (lowercase)
                    result = (parseInt(val) || 0).toString(16);
                    break;
                case 'X': // Decimal to hex (uppercase)
                    result = (parseInt(val) || 0).toString(16).toUpperCase();
                    break;
                case 'D': // Hex to decimal
                    result = String(parseInt(val, 16) || 0);
                    break;
                case 'L': // Visible string length (strips ANSI/VT102 codes)
                    result = String(String(val).replace(/\x1b\[[0-9;]*m/g, '').replace(/<[^>]*>/g, '').length);
                    break;
                case 'T': // Current epoch time (seconds)
                    result = String(Math.floor(Date.now() / 1000));
                    break;
                case 'U': // Current epoch time (microseconds)
                    result = String(Date.now() * 1000);
                    break;
                case 'H': // 64-bit hash of string
                    result = String(this.simpleHash(String(val)));
                    break;
                case 'M': // Metric format (1000 -> 1K, 1000000 -> 1M)
                    result = this.formatMetric(parseFloat(val) || 0);
                    break;
                case 't': // Time format (strftime-like)
                    result = this.formatTime(val);
                    break;
                default:
                    result = val;
            }

            return this.applyFormatPadding(String(result), padDir, padWidth, maxLen);
        });

        this.setNestedVariable(varName, varKeys, format);
        if (!this._silent) this.appendOutput(`#FORMAT: VARIABLE {${args[0]}} HAS BEEN SET TO {${format}}.`, 'system');
    }

    // Apply padding to formatted value
    applyFormatPadding(val, padDir, padWidth, maxLen) {
        let result = val;

        // Apply max length truncation first
        if (maxLen) {
            result = result.substring(0, parseInt(maxLen));
        }

        // Apply padding
        if (padWidth) {
            const width = parseInt(padWidth);
            if (padDir === '-') {
                // Post-pad (left align)
                result = result.padEnd(width);
            } else {
                // Pre-pad (right align) - default or '+'
                result = result.padStart(width);
            }
        }

        return result;
    }

    // Simple hash function for %H
    simpleHash(str) {
        let hash = 0;
        for (let i = 0; i < str.length; i++) {
            const char = str.charCodeAt(i);
            hash = ((hash << 5) - hash) + char;
            hash = hash & hash; // Convert to 32-bit integer
        }
        return Math.abs(hash);
    }

    // Format number in metric notation for %M
    formatMetric(num) {
        const units = ['', 'K', 'M', 'G', 'T', 'P'];
        let unitIndex = 0;
        let value = Math.abs(num);

        while (value >= 1000 && unitIndex < units.length - 1) {
            value /= 1000;
            unitIndex++;
        }

        const formatted = value.toFixed(value < 10 && unitIndex > 0 ? 1 : 0);
        return (num < 0 ? '-' : '') + formatted + units[unitIndex];
    }

    // Format time for %t (simplified strftime)
    formatTime(formatStr) {
        const now = new Date();
        const pad = (n) => String(n).padStart(2, '0');

        return formatStr
            .replace(/%Y/g, now.getFullYear())
            .replace(/%y/g, String(now.getFullYear()).slice(-2))
            .replace(/%m/g, pad(now.getMonth() + 1))
            .replace(/%d/g, pad(now.getDate()))
            .replace(/%H/g, pad(now.getHours()))
            .replace(/%M/g, pad(now.getMinutes()))
            .replace(/%S/g, pad(now.getSeconds()))
            .replace(/%I/g, pad(now.getHours() % 12 || 12))
            .replace(/%p/g, now.getHours() >= 12 ? 'PM' : 'AM')
            .replace(/%A/g, ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][now.getDay()])
            .replace(/%a/g, ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][now.getDay()])
            .replace(/%B/g, ['January','February','March','April','May','June','July','August','September','October','November','December'][now.getMonth()])
            .replace(/%b/g, ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][now.getMonth()])
            .replace(/%j/g, String(Math.floor((now - new Date(now.getFullYear(), 0, 0)) / 86400000)).padStart(3, '0'))
            .replace(/%W/g, pad(Math.floor((now - new Date(now.getFullYear(), 0, 1)) / 604800000)))
            .replace(/%w/g, now.getDay())
            .replace(/%Z/g, Intl.DateTimeFormat().resolvedOptions().timeZone)
            .replace(/%%/g, '%');
    }

    // #replace {variable} {old} {new} - Replace text in variable
    // Supports nested variables: #replace {hp[label]} {HP} {Health}
    cmdReplace(args) {
        if (args.length < 3) {
            this.appendOutput('Usage: #replace {variable} {old} {new}', 'error');
            return;
        }

        const { name, keys } = this.parseVariableName(args[0]);
        const oldText = this.substituteVariables(args[1]);
        const newText = this.substituteVariables(args[2]);

        // Get the current value
        const currentVal = keys.length > 0
            ? this.getNestedVariable(name, keys)
            : this.variables[name];

        if (currentVal === undefined) {
            this.appendOutput(`Variable not found: $${args[0]}`, 'error');
            return;
        }

        const original = String(currentVal);
        const replaced = original.split(oldText).join(newText);
        this.setNestedVariable(name, keys, replaced);
        if (!this._silent) this.appendOutput(`#REPLACE: VARIABLE {${args[0]}} HAS BEEN SET TO {${replaced}}.`, 'system');
    }

    // #cat {variable} {value1} [value2] ... - Concatenate/append to variable
    cmdCat(args) {
        if (args.length < 2) {
            this.appendOutput('Usage: #cat {variable} {value1} [value2] ...', 'error');
            return;
        }

        const { name, keys } = this.parseVariableName(args[0]);

        // Get current value (empty string if variable doesn't exist yet)
        let current = keys.length > 0
            ? (this.getNestedVariable(name, keys) || '')
            : (this.variables[name] || '');

        // Concatenate all remaining arguments
        for (let i = 1; i < args.length; i++) {
            const val = this.substituteVariables(args[i]);
            current = String(current) + val;
        }

        this.setNestedVariable(name, keys, current);
        if (!this._silent) this.appendOutput(`#CAT: VARIABLE {${args[0]}} HAS BEEN SET TO {${current}}.`, 'system');
    }

    // #split {top} [bottom] - Create split screen areas
    cmdSplit(args) {
        let top = 0;
        let bottom = 0;

        if (args.length >= 1) {
            top = parseInt(args[0]) || 0;
        }
        if (args.length >= 2) {
            bottom = parseInt(args[1]) || 0;
        }

        // Limit to reasonable values
        top = Math.max(0, Math.min(top, 20));
        bottom = Math.max(0, Math.min(bottom, 20));

        this.splitConfig = { top, bottom };

        // Initialize row content arrays
        this.splitRows.top = Array(top).fill('');
        this.splitRows.bottom = Array(bottom).fill('');

        // Render the split areas
        this.renderSplit();

        if (top > 0 || bottom > 0) {
            this.appendOutput(`Split screen: ${top} top rows, ${bottom} bottom rows`, 'system');
        } else {
            this.appendOutput('Split screen disabled', 'system');
        }
    }

    // #unsplit - Remove split screen
    cmdUnsplit() {
        this.splitConfig = { top: 0, bottom: 0 };
        this.splitRows = { top: [], bottom: [] };
        this.renderSplit();
        this.appendOutput('Split screen removed', 'system');
    }

    // Render the split screen areas
    renderSplit() {
        const topArea = document.getElementById('split-top');
        const bottomArea = document.getElementById('split-bottom');

        if (!topArea || !bottomArea) return;

        // Top split area
        if (this.splitConfig.top > 0) {
            topArea.classList.add('active');
            topArea.innerHTML = '';
            for (let i = 0; i < this.splitConfig.top; i++) {
                const row = document.createElement('div');
                row.className = 'split-row';
                row.id = `split-row-top-${i}`;
                row.innerHTML = this.ansiToHtml(this.splitRows.top[i] || '');
                topArea.appendChild(row);
            }
        } else {
            topArea.classList.remove('active');
            topArea.innerHTML = '';
        }

        // Bottom split area
        if (this.splitConfig.bottom > 0) {
            bottomArea.classList.add('active');
            bottomArea.innerHTML = '';
            for (let i = 0; i < this.splitConfig.bottom; i++) {
                const row = document.createElement('div');
                row.className = 'split-row';
                row.id = `split-row-bottom-${i}`;
                row.innerHTML = this.ansiToHtml(this.splitRows.bottom[i] || '');
                bottomArea.appendChild(row);
            }
        } else {
            bottomArea.classList.remove('active');
            bottomArea.innerHTML = '';
        }
    }

    // Update a specific row in the split screen
    // Positive rows (1, 2, 3...) are in top area (1 = topmost)
    // Negative rows use TinTin++ convention:
    //   -1 = input line (no-op in web client)
    //   -2 = bottom-most status row (nearest input)
    //   -3 = next row up, etc.
    //   -(bottom+1) = top-most status row (nearest scroll)
    updateSplitRow(row, content) {
        if (row > 0 && row <= this.splitConfig.top) {
            // Top area (1-indexed)
            const index = row - 1;
            this.splitRows.top[index] = content;
            const rowEl = document.getElementById(`split-row-top-${index}`);
            if (rowEl) {
                rowEl.innerHTML = this.ansiToHtml(content);
            }
        } else if (row < 0 && this.splitConfig.bottom > 0) {
            // Bottom area: TinTin++ maps -2 to bottom-most, increasing negative goes UP
            // Formula: index = bottom + 1 - abs(row)
            // -1 is the input line in TinTin++ (skip in web client)
            if (row === -1) return;
            const index = this.splitConfig.bottom + 1 - Math.abs(row);
            if (index < 0 || index >= this.splitConfig.bottom) return;
            this.splitRows.bottom[index] = content;
            const rowEl = document.getElementById(`split-row-bottom-${index}`);
            if (rowEl) {
                rowEl.innerHTML = this.ansiToHtml(content);
            }
        }
    }

    closeModal() {
        // Outside-click reaches here too — don't silently discard script edits.
        const se = document.getElementById('script-editor-modal');
        if (se && se.classList.contains('open')) {
            if (this._scriptDirty && !confirm('Discard unsaved changes?')) return;
            this._scriptDirty = false;
            this.editingScriptFilename = null;
        }
        document.querySelectorAll('.modal-overlay').forEach(modal => {
            modal.classList.remove('open');
        });
        this.editingItem = null;
    }

    generateId() {
        return Math.random().toString(36).substr(2, 9);
    }

    // TinTin++ glob matching: * = any string, ? = any single char (case-insensitive)
    // Used by show_node_with_wild / delete_node_with_wild equivalents
    matchWild(str, pattern) {
        const regex = new RegExp('^' + pattern.replace(/[.+^${}()|[\]\\]/g, '\\$&')
            .replace(/\*/g, '.*').replace(/\?/g, '.') + '$', 'i');
        return regex.test(str);
    }

    // Parse commands separated by semicolons or newlines, respecting brace depth
    parseCommands(str) {
        const commands = [];
        let current = '';
        let braceDepth = 0;
        let escaped = false;

        for (let i = 0; i < str.length; i++) {
            const char = str[i];
            if (escaped) {
                // TinTin++ tokenizer behavior: keep \X as two chars intact.
                // The only purpose of \ here is to prevent splitting on ;
                // processTinTinEscapes() handles actual conversions later.
                current += '\\' + char;
                escaped = false;
            } else if (char === '\\') {
                escaped = true;
            } else if (char === '{') {
                braceDepth++;
                current += char;
            } else if (char === '}') {
                braceDepth--;
                current += char;
            } else if ((char === ';' || char === '\n' || char === '\r') && braceDepth === 0) {
                // Split on semicolons or newlines outside of braces
                if (current.trim()) commands.push(current.trim());
                current = '';
            } else {
                current += char;
            }
        }
        if (escaped) current += '\\';
        if (current.trim()) commands.push(current.trim());
        return commands;
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    try {
        window.wmtClient = new WMTClient();
    } catch (e) {
        console.error('Client initialization failed:', e);
    }
});
