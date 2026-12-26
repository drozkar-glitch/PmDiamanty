/*
 * PM Diamanty — diamantová pokladna a statistiky všech světů pro Forge Hammer
 * © 2026 Created by Pavel Mareš
 */
(function () {
	if (globalThis.__PM_DIAMANTY_LOADED__) return;
	globalThis.__PM_DIAMANTY_LOADED__ = true;


var PMD = globalThis.__PM_DIAMANTY_NS__ || (globalThis.__PM_DIAMANTY_NS__ = {});

PMD.VERSION = '1.0.0';
PMD.BRIDGE_MSG_TYPE = '__PM_DIA_BRIDGE__';
PMD.MAX_TRANSACTIONS = 25000;

PMD.CATEGORIES = [
  { id: 'cb', label: 'Cechovní bitvy (CB)', short: 'CB', color: '#f59e0b' },
  { id: 'ge', label: 'Cechovní expedice (GE)', short: 'Expedice', color: '#10b981' },
  { id: 'qi', label: 'Kvantové invaze (QI)', short: 'QI', color: '#38bdf8' },
  { id: 'city', label: 'Město a sběr produkce', short: 'Město / Sběr', color: '#a3e635' },
  { id: 'quest', label: 'Úkoly a příběh', short: 'Úkoly', color: '#c084fc' },
  { id: 'incident', label: 'Příhody v okolí města', short: 'Příhody', color: '#2dd4bf' },
  { id: 'castle_map', label: 'Hradní systém a Mapa', short: 'Hrad / Mapa', color: '#fb923c' },
  { id: 'event', label: 'Herní události (Eventy)', short: 'Eventy', color: '#f472b6' },
  { id: 'combat', label: 'Boj, PvP a vyjednávání', short: 'Boj / Vyjedn.', color: '#ef4444' },
  { id: 'shop', label: 'Stavba, rozšíření a obchod', short: 'Obchod / Stavba', color: '#94a3b8' },
  { id: 'external', label: 'Mimo prohlížeč (mobil)', short: 'Mobil / Mimo', color: '#64748b' },
  { id: 'manual', label: 'Ruční záznam / korekce', short: 'Ručně', color: '#eab308' },
  { id: 'other', label: 'Ostatní herní akce', short: 'Ostatní', color: '#cbd5e1' }
];

PMD.CATEGORY_MAP = {};
for (var cIdx = 0; cIdx < PMD.CATEGORIES.length; cIdx++) {
  PMD.CATEGORY_MAP[PMD.CATEGORIES[cIdx].id] = PMD.CATEGORIES[cIdx];
}

PMD.bridgeActive = false;
PMD.isReady = false;
PMD.pendingRequests = new Map();
PMD.writeChain = Promise.resolve();

PMD.uiState = {
  activeTab: 'history',
  period: 'today',
  dateFrom: '',
  dateTo: '',
  world: 'all',
  direction: 'all',
  category: 'all',
  includeExternal: true,
  search: '',
  showManualForm: false
};

PMD.createEmptyLedger = function () {
  return {
    version: 1,
    lastBalance: null,
    lastUpdatedTs: 0,
    lastWorld: '',
    initialBalance: null,
    initializedAt: 0,
    knownWorlds: [],
    transactions: []
  };
};

PMD.ledger = PMD.createEmptyLedger();

PMD.getCurrentWorld = function () {
  if (globalThis.FH && FH.World) {
    return String(FH.World).trim().toLowerCase();
  }
  var host = (location && location.hostname) ? location.hostname.toLowerCase() : '';
  var first = host.split('.')[0] || 'world';
  return first;
};

PMD.getMarketCode = function () {
  var w = PMD.getCurrentWorld();
  var m = w.match(/^[a-z]+/);
  return (m && m[0]) ? m[0] : 'default';
};

PMD.getStorageKey = function () {
  return 'PmDiamanty_Ledger_' + PMD.getMarketCode();
};

PMD.getUiPrefsKey = function () {
  return 'PmDiamanty_UiPrefs_' + PMD.getMarketCode();
};

PMD.normalizeLedger = function (raw) {
  var base = PMD.createEmptyLedger();
  if (!raw || typeof raw !== 'object') return base;

  base.version = 1;
  base.lastBalance = (typeof raw.lastBalance === 'number' && isFinite(raw.lastBalance)) ? Math.round(raw.lastBalance) : null;
  base.lastUpdatedTs = Number(raw.lastUpdatedTs) || 0;
  base.lastWorld = raw.lastWorld ? String(raw.lastWorld) : '';
  base.initialBalance = (typeof raw.initialBalance === 'number' && isFinite(raw.initialBalance)) ? Math.round(raw.initialBalance) : null;
  base.initializedAt = Number(raw.initializedAt) || 0;
  base.knownWorlds = Array.isArray(raw.knownWorlds) ? raw.knownWorlds.slice() : [];

  var curWorld = PMD.getCurrentWorld();
  if (curWorld && base.knownWorlds.indexOf(curWorld) === -1) {
    base.knownWorlds.push(curWorld);
  }

  if (Array.isArray(raw.transactions)) {
    var seen = new Set();
    var clean = [];
    for (var i = 0; i < raw.transactions.length; i++) {
      var tx = raw.transactions[i];
      if (!tx || typeof tx !== 'object' || !tx.id) continue;
      if (seen.has(tx.id)) continue;
      var delta = Math.round(Number(tx.delta) || 0);
      if (delta === 0) continue;
      seen.add(tx.id);
      clean.push({
        id: String(tx.id),
        ts: Number(tx.ts) || Date.now(),
        world: tx.world ? String(tx.world).toLowerCase() : curWorld,
        delta: delta,
        balanceAfter: (typeof tx.balanceAfter === 'number' && isFinite(tx.balanceAfter)) ? Math.round(tx.balanceAfter) : null,
        category: PMD.CATEGORY_MAP[tx.category] ? tx.category : 'other',
        detail: tx.detail ? String(tx.detail) : '',
        method: tx.method ? String(tx.method) : '',
        note: tx.note ? String(tx.note) : ''
      });
      if (tx.world && tx.world !== 'mobil' && base.knownWorlds.indexOf(String(tx.world).toLowerCase()) === -1) {
        base.knownWorlds.push(String(tx.world).toLowerCase());
      }
    }
    clean.sort(function (a, b) { return b.ts - a.ts; });
    if (clean.length > PMD.MAX_TRANSACTIONS) {
      clean.length = PMD.MAX_TRANSACTIONS;
    }
    base.transactions = clean;
  }

  base.knownWorlds.sort();
  return base;
};

PMD.setupBridgeListener = function () {
  window.addEventListener('message', function (event) {
    if (event.source !== window || !event.data || event.data.type !== PMD.BRIDGE_MSG_TYPE) return;
    if (event.data.direction !== 'to-page') return;

    var msg = event.data;
    if (msg.action === 'response' && msg.reqId) {
      var pending = PMD.pendingRequests.get(msg.reqId);
      if (pending) {
        clearTimeout(pending.timer);
        PMD.pendingRequests.delete(msg.reqId);
        PMD.bridgeActive = true;
        pending.resolve({ ok: !!msg.ok, value: msg.value });
      }
    } else if (msg.action === 'changed' && msg.key === PMD.getStorageKey()) {
      PMD.bridgeActive = true;
      if (msg.newValue && typeof msg.newValue === 'object') {
        PMD.ledger = PMD.normalizeLedger(msg.newValue);
        if (typeof PMD.updateHudCounter === 'function') PMD.updateHudCounter();
        if (typeof PMD.refreshBoxIfOpen === 'function') PMD.refreshBoxIfOpen();
      }
    }
  });
};

PMD.bridgeRequest = function (action, key, value) {
  return new Promise(function (resolve) {
    var reqId = 'pmd_' + Date.now() + '_' + Math.random().toString(36).slice(2, 9);
    var timer = setTimeout(function () {
      PMD.pendingRequests.delete(reqId);
      resolve({ ok: false, timeout: true });
    }, 1200);

    PMD.pendingRequests.set(reqId, { resolve: resolve, timer: timer });
    window.postMessage({
      type: PMD.BRIDGE_MSG_TYPE,
      direction: 'to-ext',
      action: action,
      reqId: reqId,
      key: key,
      value: value
    }, '*');
  });
};

PMD.storageGet = async function (key) {
  var res = await PMD.bridgeRequest('get', key);
  if (res && res.ok) {
    if (res.value !== null && res.value !== undefined) {
      return res.value;
    }
    var localRaw = localStorage.getItem(key);
    if (localRaw) {
      try {
        var parsedLocal = JSON.parse(localRaw);
        await PMD.bridgeRequest('set', key, parsedLocal);
        return parsedLocal;
      } catch (e) { /* ignore */ }
    }
    return null;
  }

  var fallback = localStorage.getItem(key);
  if (!fallback) return null;
  try {
    return JSON.parse(fallback);
  } catch (e2) {
    return null;
  }
};

PMD.storageSet = async function (key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) { /* ignore quota */ }

  var res = await PMD.bridgeRequest('set', key, value);
  return !!(res && res.ok);
};

PMD.saveUiPrefs = function () {
  try {
    localStorage.setItem(PMD.getUiPrefsKey(), JSON.stringify({
      period: PMD.uiState.period,
      includeExternal: PMD.uiState.includeExternal
    }));
  } catch (e) { /* ignore */ }
};

PMD.loadUiPrefs = function () {
  try {
    var raw = localStorage.getItem(PMD.getUiPrefsKey());
    if (!raw) return;
    var parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      if (parsed.period && parsed.period !== 'custom') PMD.uiState.period = parsed.period;
      if (typeof parsed.includeExternal === 'boolean') PMD.uiState.includeExternal = parsed.includeExternal;
    }
  } catch (e) { /* ignore */ }
};

PMD.initStorage = async function () {
  PMD.loadUiPrefs();
  var raw = await PMD.storageGet(PMD.getStorageKey());
  PMD.ledger = PMD.normalizeLedger(raw);
  var curWorld = PMD.getCurrentWorld();
  if (curWorld && (!raw || !Array.isArray(raw.knownWorlds) || raw.knownWorlds.indexOf(curWorld) === -1)) {
    await PMD.storageSet(PMD.getStorageKey(), PMD.ledger);
  }
  PMD.isReady = true;
  if (typeof PMD.updateHudCounter === 'function') PMD.updateHudCounter();
  if (typeof PMD.refreshBoxIfOpen === 'function') PMD.refreshBoxIfOpen();
};

PMD.mutateLedger = function (mutatorFn) {
  PMD.writeChain = PMD.writeChain.then(async function () {
    var key = PMD.getStorageKey();
    var freshRaw = await PMD.storageGet(key);
    var fresh = PMD.normalizeLedger(freshRaw || PMD.ledger);

    if (PMD.ledger && Array.isArray(PMD.ledger.transactions) && PMD.ledger.transactions.length > 0) {
      var existingIds = new Set(fresh.transactions.map(function (t) { return t.id; }));
      for (var i = 0; i < PMD.ledger.transactions.length; i++) {
        var memTx = PMD.ledger.transactions[i];
        if (memTx && memTx.id && !existingIds.has(memTx.id)) {
          fresh.transactions.push(memTx);
          existingIds.add(memTx.id);
        }
      }
    }

    var changed = mutatorFn(fresh);
    if (changed !== false) {
      fresh = PMD.normalizeLedger(fresh);
      PMD.ledger = fresh;
      await PMD.storageSet(key, fresh);
      if (typeof PMD.updateHudCounter === 'function') PMD.updateHudCounter();
      if (typeof PMD.refreshBoxIfOpen === 'function') PMD.refreshBoxIfOpen();
    } else {
      PMD.ledger = fresh;
    }
  }).catch(function (err) {
    console.error('[PM Diamanty] Chyba zápisu do úložiště:', err);
  });
  return PMD.writeChain;
};

PMD.makeTxId = function (world, ts, delta) {
  return world + '_' + ts + '_' + delta + '_' + Math.random().toString(36).slice(2, 7);
};

PMD.pad2 = function (n) {
  return n < 10 ? '0' + n : String(n);
};

PMD.formatDateTime = function (ts) {
  var d = new Date(ts);
  return PMD.pad2(d.getDate()) + '.' + PMD.pad2(d.getMonth() + 1) + '.' + d.getFullYear() +
    ' ' + PMD.pad2(d.getHours()) + ':' + PMD.pad2(d.getMinutes()) + ':' + PMD.pad2(d.getSeconds());
};

PMD.toDateInputStr = function (ts) {
  var d = new Date(ts);
  return d.getFullYear() + '-' + PMD.pad2(d.getMonth() + 1) + '-' + PMD.pad2(d.getDate());
};

PMD.getStartOfDayTs = function (dateObj) {
  var d = dateObj ? new Date(dateObj) : new Date();
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};

PMD.formatNum = function (num) {
  if (num === null || num === undefined || !isFinite(num)) return '—';
  return Math.round(num).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
};

PMD.formatSigned = function (num) {
  if (num === null || num === undefined || !isFinite(num)) return '0';
  var r = Math.round(num);
  var absStr = Math.abs(r).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  if (r > 0) return '+' + absStr;
  if (r < 0) return '-' + absStr;
  return '0';
};

PMD.getTodayStats = function () {
  var startToday = PMD.getStartOfDayTs();
  var txs = (PMD.ledger && PMD.ledger.transactions) ? PMD.ledger.transactions : [];
  var income = 0;
  var expense = 0;
  var count = 0;

  for (var i = 0; i < txs.length; i++) {
    var tx = txs[i];
    if (tx.ts < startToday) continue;
    if (!PMD.uiState.includeExternal && tx.category === 'external') continue;
    if (tx.delta > 0) income += tx.delta;
    else if (tx.delta < 0) expense += Math.abs(tx.delta);
    count++;
  }
  return {
    income: income,
    expense: expense,
    net: income - expense,
    count: count
  };
};

PMD.getPeriodBounds = function (period, dateFrom, dateTo) {
  var now = new Date();
  var todayStart = PMD.getStartOfDayTs(now);
  var fromTs = 0;
  var toTs = Number.MAX_SAFE_INTEGER;

  if (period === 'today') {
    fromTs = todayStart;
  } else if (period === 'yesterday') {
    fromTs = todayStart - 86400000;
    toTs = todayStart - 1;
  } else if (period === '7d') {
    fromTs = todayStart - (6 * 86400000);
  } else if (period === 'cb11d') {
    fromTs = todayStart - (10 * 86400000);
  } else if (period === 'month') {
    fromTs = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0).getTime();
  } else if (period === 'custom') {
    if (dateFrom) {
      var pFrom = dateFrom.split('-');
      if (pFrom.length === 3) {
        fromTs = new Date(Number(pFrom[0]), Number(pFrom[1]) - 1, Number(pFrom[2]), 0, 0, 0, 0).getTime();
      }
    }
    if (dateTo) {
      var pTo = dateTo.split('-');
      if (pTo.length === 3) {
        toTs = new Date(Number(pTo[0]), Number(pTo[1]) - 1, Number(pTo[2]), 23, 59, 59, 999).getTime();
      }
    }
  }
  return { fromTs: fromTs, toTs: toTs };
};

PMD.getFilteredTransactions = function () {
  var s = PMD.uiState;
  var bounds = PMD.getPeriodBounds(s.period, s.dateFrom, s.dateTo);
  var q = (s.search || '').trim().toLowerCase();
  var txs = (PMD.ledger && PMD.ledger.transactions) ? PMD.ledger.transactions : [];
  var out = [];

  for (var i = 0; i < txs.length; i++) {
    var tx = txs[i];
    if (tx.ts < bounds.fromTs || tx.ts > bounds.toTs) continue;
    if (!s.includeExternal && tx.category === 'external') continue;
    if (s.world !== 'all' && tx.world !== s.world) continue;
    if (s.category !== 'all' && tx.category !== s.category) continue;
    if (s.direction === 'in' && tx.delta <= 0) continue;
    if (s.direction === 'out' && tx.delta >= 0) continue;
    if (q) {
      var hay = ((tx.detail || '') + ' ' + (tx.note || '') + ' ' + (tx.method || '') + ' ' + (tx.world || '')).toLowerCase();
      if (hay.indexOf(q) === -1) continue;
    }
    out.push(tx);
  }
  return out;
};

PMD.computeSummary = function (txList) {
  var income = 0;
  var expense = 0;
  var inCount = 0;
  var outCount = 0;
  var byCat = {};
  var byWorld = {};

  for (var i = 0; i < txList.length; i++) {
    var tx = txList[i];
    var catId = PMD.CATEGORY_MAP[tx.category] ? tx.category : 'other';
    var wId = tx.world || 'neznámý';

    if (!byCat[catId]) {
      byCat[catId] = { id: catId, income: 0, expense: 0, net: 0, count: 0 };
    }
    if (!byWorld[wId]) {
      byWorld[wId] = { world: wId, income: 0, expense: 0, net: 0, count: 0 };
    }

    if (tx.delta > 0) {
      income += tx.delta;
      inCount++;
      byCat[catId].income += tx.delta;
      byWorld[wId].income += tx.delta;
    } else if (tx.delta < 0) {
      var abs = Math.abs(tx.delta);
      expense += abs;
      outCount++;
      byCat[catId].expense += abs;
      byWorld[wId].expense += abs;
    }

    byCat[catId].net = byCat[catId].income - byCat[catId].expense;
    byCat[catId].count++;
    byWorld[wId].net = byWorld[wId].income - byWorld[wId].expense;
    byWorld[wId].count++;
  }

  return {
    income: income,
    expense: expense,
    net: income - expense,
    inCount: inCount,
    outCount: outCount,
    totalCount: txList.length,
    byCategory: Object.values(byCat).sort(function (a, b) {
      return (b.income + b.expense) - (a.income + a.expense);
    }),
    byWorld: Object.values(byWorld).sort(function (a, b) {
      return b.net - a.net;
    })
  };
};

PMD.setupBridgeListener();


var PMD = globalThis.__PM_DIAMANTY_NS__ || (globalThis.__PM_DIAMANTY_NS__ = {});

PMD.ICON_SVG = [
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">',
  '<defs>',
  '<radialGradient id="gGlow" cx="50%" cy="48%" r="50%">',
  '<stop offset="0%" stop-color="#38bdf8" stop-opacity="0.45"/>',
  '<stop offset="100%" stop-color="#0284c7" stop-opacity="0"/>',
  '</radialGradient>',
  '<linearGradient id="gTopL" x1="0%" y1="0%" x2="100%" y2="100%">',
  '<stop offset="0%" stop-color="#e0f2fe"/>',
  '<stop offset="100%" stop-color="#38bdf8"/>',
  '</linearGradient>',
  '<linearGradient id="gTopM" x1="50%" y1="0%" x2="50%" y2="100%">',
  '<stop offset="0%" stop-color="#ffffff"/>',
  '<stop offset="100%" stop-color="#7dd3fc"/>',
  '</linearGradient>',
  '<linearGradient id="gTopR" x1="0%" y1="0%" x2="100%" y2="100%">',
  '<stop offset="0%" stop-color="#7dd3fc"/>',
  '<stop offset="100%" stop-color="#0284c7"/>',
  '</linearGradient>',
  '<linearGradient id="gBotL" x1="0%" y1="0%" x2="100%" y2="100%">',
  '<stop offset="0%" stop-color="#38bdf8"/>',
  '<stop offset="100%" stop-color="#0369a1"/>',
  '</linearGradient>',
  '<linearGradient id="gBotM" x1="50%" y1="0%" x2="50%" y2="100%">',
  '<stop offset="0%" stop-color="#7dd3fc"/>',
  '<stop offset="55%" stop-color="#0ea5e9"/>',
  '<stop offset="100%" stop-color="#1e3a8a"/>',
  '</linearGradient>',
  '<linearGradient id="gBotR" x1="0%" y1="0%" x2="100%" y2="100%">',
  '<stop offset="0%" stop-color="#0284c7"/>',
  '<stop offset="100%" stop-color="#172554"/>',
  '</linearGradient>',
  '</defs>',
  '<circle cx="32" cy="33" r="29" fill="url(#gGlow)"/>',
  '<polygon points="18,12 46,12 58,25 32,56 6,25" fill="#0c4a6e" stroke="#bae6fd" stroke-width="1.6" stroke-linejoin="round"/>',
  '<polygon points="18,12 24,25 6,25" fill="url(#gTopL)"/>',
  '<polygon points="18,12 46,12 40,25 24,25" fill="url(#gTopM)"/>',
  '<polygon points="46,12 58,25 40,25" fill="url(#gTopR)"/>',
  '<polygon points="6,25 24,25 32,56" fill="url(#gBotL)"/>',
  '<polygon points="24,25 40,25 32,56" fill="url(#gBotM)"/>',
  '<polygon points="40,25 58,25 32,56" fill="url(#gBotR)"/>',
  '<polygon points="18,12 32,12 24,25" fill="#ffffff" fill-opacity="0.45"/>',
  '<polyline points="6,25 58,25" fill="none" stroke="#e0f2fe" stroke-width="1.1" stroke-opacity="0.85"/>',
  '<polygon points="18,12 46,12 58,25 32,56 6,25" fill="none" stroke="#e0f2fe" stroke-width="1.3" stroke-linejoin="round"/>',
  '</svg>'
].join('');

PMD.ICON_DATA_URI = 'data:image/svg+xml;utf8,' + encodeURIComponent(PMD.ICON_SVG);

PMD.injectStyles = function () {
  if (document.getElementById('pm-diamanty-styles')) return;

  var css = `
    #pmDiamonds-Btn > span.pm-dia-btn-icon,
    #setting-pmDiamonds-Btn > span {
      display: block;
      width: 100%;
      height: 100%;
      background-image: url("${PMD.ICON_DATA_URI}") !important;
      background-repeat: no-repeat !important;
      background-position: center center !important;
      background-size: 76% 76% !important;
      cursor: pointer;
    }

    #pmDiamonds-Btn:hover > span.pm-dia-btn-icon,
    #setting-pmDiamonds-Btn:hover > span {
      filter: brightness(1.14) drop-shadow(0 0 4px rgba(56, 189, 248, 0.55));
    }

    #pm-diamonds-counter.hud-counter {
      pointer-events: none;
      font-weight: 700;
      letter-spacing: -0.2px;
      padding: 0 4px;
      min-width: 18px;
      text-align: center;
      transition: background-color 0.2s ease, color 0.2s ease;
    }

    #pm-diamonds-counter.pm-cnt-pos {
      background: linear-gradient(180deg, #10b981, #047857) !important;
      color: #ffffff !important;
      border: 1px solid #6ee7b7 !important;
    }

    #pm-diamonds-counter.pm-cnt-neg {
      background: linear-gradient(180deg, #ef4444, #991b1b) !important;
      color: #ffffff !important;
      border: 1px solid #fca5a5 !important;
    }

    #PmDiamondsBox {
      width: 850px;
      max-width: 95vw;
    }

    #PmDiamondsBoxBody {
      padding: 10px 12px;
      color: #f1f5f9;
      font-size: 12.5px;
      line-height: 1.4;
      user-select: text;
    }

    .pmd-kpi-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 8px;
      margin-bottom: 10px;
    }

    .pmd-kpi-card {
      background: rgba(15, 23, 42, 0.58);
      border: 1px solid rgba(255, 255, 255, 0.14);
      border-radius: 6px;
      padding: 8px 10px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
    }

    .pmd-kpi-label {
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.4px;
      color: #cbd5e1;
      opacity: 0.9;
    }

    .pmd-kpi-val {
      font-size: 18px;
      font-weight: 800;
      margin: 3px 0 2px;
      font-variant-numeric: tabular-nums;
    }

    .pmd-kpi-sub {
      font-size: 11px;
      color: #94a3b8;
    }

    .pmd-pos { color: #34d399 !important; }
    .pmd-neg { color: #f87171 !important; }
    .pmd-cyan { color: #38bdf8 !important; }
    .pmd-muted { color: #94a3b8 !important; }

    .pmd-filter-box {
      background: rgba(15, 23, 42, 0.45);
      border: 1px solid rgba(255, 255, 255, 0.12);
      border-radius: 6px;
      padding: 8px 10px;
      margin-bottom: 10px;
      display: flex;
      flex-direction: column;
      gap: 7px;
    }

    .pmd-filter-row {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px;
    }

    .pmd-pill {
      background: rgba(30, 41, 59, 0.85);
      color: #e2e8f0;
      border: 1px solid rgba(255, 255, 255, 0.18);
      border-radius: 4px;
      padding: 3px 9px;
      font-size: 11.5px;
      cursor: pointer;
      transition: all 0.15s ease;
    }

    .pmd-pill:hover {
      background: rgba(51, 65, 85, 0.95);
      border-color: rgba(56, 189, 248, 0.55);
    }

    .pmd-pill.active {
      background: linear-gradient(180deg, #0284c7, #0369a1);
      color: #ffffff;
      border-color: #7dd3fc;
      font-weight: 700;
    }

    .pmd-select,
    .pmd-input {
      background: rgba(15, 23, 42, 0.85);
      color: #f8fafc;
      border: 1px solid rgba(255, 255, 255, 0.22);
      border-radius: 4px;
      padding: 3px 7px;
      font-size: 12px;
      outline: none;
    }

    .pmd-select:focus,
    .pmd-input:focus {
      border-color: #38bdf8;
    }

    .pmd-tabs-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      border-bottom: 1px solid rgba(255, 255, 255, 0.15);
      margin-bottom: 8px;
      padding-bottom: 5px;
      gap: 6px;
      flex-wrap: wrap;
    }

    .pmd-tabs-left {
      display: flex;
      gap: 5px;
    }

    .pmd-tab-btn {
      background: rgba(30, 41, 59, 0.65);
      color: #cbd5e1;
      border: 1px solid rgba(255, 255, 255, 0.14);
      border-radius: 5px;
      padding: 4px 11px;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
    }

    .pmd-tab-btn.active {
      background: linear-gradient(180deg, #d97706, #b45309);
      color: #ffffff;
      border-color: #fcd34d;
    }

    .pmd-table-wrap {
      max-height: 350px;
      overflow-y: auto;
      border: 1px solid rgba(255, 255, 255, 0.12);
      border-radius: 5px;
      background: rgba(15, 23, 42, 0.38);
    }

    .pmd-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 12px;
    }

    .pmd-table thead th {
      position: sticky;
      top: 0;
      z-index: 2;
      background: #1e293b;
      color: #e2e8f0;
      text-align: left;
      padding: 6px 8px;
      font-weight: 700;
      border-bottom: 1px solid rgba(255, 255, 255, 0.18);
      white-space: nowrap;
    }

    .pmd-table tbody td {
      padding: 5px 8px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.07);
      vertical-align: middle;
    }

    .pmd-table tbody tr:hover {
      background: rgba(56, 189, 248, 0.09);
    }

    .pmd-num {
      text-align: right !important;
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
    }

    .pmd-world-badge {
      display: inline-block;
      padding: 1px 6px;
      border-radius: 4px;
      background: rgba(56, 189, 248, 0.16);
      border: 1px solid rgba(56, 189, 248, 0.35);
      color: #bae6fd;
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
    }

    .pmd-cat-badge {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 1px 7px;
      border-radius: 4px;
      background: rgba(255, 255, 255, 0.07);
      font-size: 11px;
      white-space: nowrap;
    }

    .pmd-cat-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      display: inline-block;
      flex-shrink: 0;
    }

    .pmd-icon-btn {
      background: transparent;
      border: none;
      color: #94a3b8;
      cursor: pointer;
      padding: 2px 4px;
      font-size: 12px;
      border-radius: 3px;
    }

    .pmd-icon-btn:hover {
      color: #ffffff;
      background: rgba(255, 255, 255, 0.12);
    }

    .pmd-bar-track {
      width: 110px;
      height: 7px;
      background: rgba(255, 255, 255, 0.09);
      border-radius: 4px;
      overflow: hidden;
      display: inline-block;
      vertical-align: middle;
    }

    .pmd-bar-fill {
      height: 100%;
      border-radius: 4px;
    }

    .pmd-manual-bar {
      background: rgba(30, 41, 59, 0.78);
      border: 1px solid rgba(250, 204, 21, 0.35);
      border-radius: 5px;
      padding: 7px 9px;
      margin-bottom: 8px;
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      align-items: center;
    }

    .pmd-footer {
      margin-top: 9px;
      padding-top: 7px;
      border-top: 1px solid rgba(255, 255, 255, 0.12);
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      font-size: 11px;
      color: #94a3b8;
    }

    .pmd-footer-btns {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }
  `;

  var styleEl = document.createElement('style');
  styleEl.id = 'pm-diamanty-styles';
  styleEl.textContent = css;
  (document.head || document.documentElement).appendChild(styleEl);
};
})();
