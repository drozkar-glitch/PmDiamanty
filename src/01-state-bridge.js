// STAVITEL_JS_APP: PmDiamanty
// STAVITEL_JS_OUT: pm-diamanty.js

var PMD = globalThis.__PM_DIAMANTY_NS__ || (globalThis.__PM_DIAMANTY_NS__ = {});

PMD.VERSION = '1.0.1';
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
  { id: 'purchase', label: 'Nákup za peníze', short: 'Nákup (Kč)', color: '#60a5fa' },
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
  includePurchases: true,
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
  if (globalThis.FH && FH.World) return String(FH.World).trim().toLowerCase();
  var host = (location && location.hostname) ? location.hostname.toLowerCase() : '';
  return host.split('.')[0] || 'world';
};

PMD.getMarketCode = function () {
  var m = PMD.getCurrentWorld().match(/^[a-z]+/);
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

  base.lastBalance = (typeof raw.lastBalance === 'number' && isFinite(raw.lastBalance)) ? Math.round(raw.lastBalance) : null;
  base.lastUpdatedTs = Number(raw.lastUpdatedTs) || 0;
  base.lastWorld = raw.lastWorld ? String(raw.lastWorld) : '';
  base.initialBalance = (typeof raw.initialBalance === 'number' && isFinite(raw.initialBalance)) ? Math.round(raw.initialBalance) : null;
  base.initializedAt = Number(raw.initializedAt) || 0;
  base.knownWorlds = Array.isArray(raw.knownWorlds) ? raw.knownWorlds.slice() : [];

  var curWorld = PMD.getCurrentWorld();
  if (curWorld && base.knownWorlds.indexOf(curWorld) === -1) base.knownWorlds.push(curWorld);

  if (Array.isArray(raw.transactions)) {
    var seen = new Set();
    var clean = [];
    for (var i = 0; i < raw.transactions.length; i++) {
      var tx = raw.transactions[i];
      if (!tx || typeof tx !== 'object' || !tx.id || seen.has(tx.id)) continue;
      var delta = Math.round(Number(tx.delta) || 0);
      if (delta === 0) continue;
      seen.add(tx.id);
      var w = tx.world ? String(tx.world).toLowerCase() : curWorld;
      clean.push({
        id: String(tx.id),
        ts: Number(tx.ts) || Date.now(),
        world: w,
        delta: delta,
        balanceAfter: (typeof tx.balanceAfter === 'number' && isFinite(tx.balanceAfter)) ? Math.round(tx.balanceAfter) : null,
        category: PMD.CATEGORY_MAP[tx.category] ? tx.category : 'other',
        detail: tx.detail ? String(tx.detail) : '',
        method: tx.method ? String(tx.method) : '',
        note: tx.note ? String(tx.note) : ''
      });
      if (w && w !== 'mobil' && base.knownWorlds.indexOf(w) === -1) base.knownWorlds.push(w);
    }
    clean.sort(function (a, b) { return b.ts - a.ts; });
    if (clean.length > PMD.MAX_TRANSACTIONS) clean.length = PMD.MAX_TRANSACTIONS;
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
    if (res.value !== null && res.value !== undefined) return res.value;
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
  try { return JSON.parse(fallback); } catch (e2) { return null; }
};

PMD.storageSet = async function (key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* ignore */ }
  var res = await PMD.bridgeRequest('set', key, value);
  return !!(res && res.ok);
};

PMD.saveUiPrefs = function () {
  try {
    localStorage.setItem(PMD.getUiPrefsKey(), JSON.stringify({
      period: PMD.uiState.period,
      includeExternal: PMD.uiState.includeExternal,
      includePurchases: PMD.uiState.includePurchases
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
      if (typeof parsed.includePurchases === 'boolean') PMD.uiState.includePurchases = parsed.includePurchases;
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

PMD.pad2 = function (n) { return n < 10 ? '0' + n : String(n); };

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
  return r > 0 ? ('+' + absStr) : (r < 0 ? ('-' + absStr) : '0');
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
    if (!PMD.uiState.includePurchases && tx.category === 'purchase') continue;
    if (tx.delta > 0) income += tx.delta;
    else if (tx.delta < 0) expense += Math.abs(tx.delta);
    count++;
  }
  return { income: income, expense: expense, net: income - expense, count: count };
};

PMD.getPeriodBounds = function (period, dateFrom, dateTo) {
  var now = new Date();
  var todayStart = PMD.getStartOfDayTs(now);
  var fromTs = 0;
  var toTs = Number.MAX_SAFE_INTEGER;

  if (period === 'today') fromTs = todayStart;
  else if (period === 'yesterday') { fromTs = todayStart - 86400000; toTs = todayStart - 1; }
  else if (period === '7d') fromTs = todayStart - (6 * 86400000);
  else if (period === 'cb11d') fromTs = todayStart - (10 * 86400000);
  else if (period === 'month') fromTs = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0).getTime();
  else if (period === 'custom') {
    if (dateFrom) {
      var pF = dateFrom.split('-');
      if (pF.length === 3) fromTs = new Date(Number(pF[0]), Number(pF[1]) - 1, Number(pF[2]), 0, 0, 0, 0).getTime();
    }
    if (dateTo) {
      var pT = dateTo.split('-');
      if (pT.length === 3) toTs = new Date(Number(pT[0]), Number(pT[1]) - 1, Number(pT[2]), 23, 59, 59, 999).getTime();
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
    if (!s.includeExternal && tx.category === 'external' && s.category !== 'external') continue;
    if (!s.includePurchases && tx.category === 'purchase' && s.category !== 'purchase') continue;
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

    if (!byCat[catId]) byCat[catId] = { id: catId, income: 0, expense: 0, net: 0, count: 0 };
    if (!byWorld[wId]) byWorld[wId] = { world: wId, income: 0, expense: 0, net: 0, count: 0 };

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
    byCategory: Object.values(byCat).sort(function (a, b) { return (b.income + b.expense) - (a.income + a.expense); }),
    byWorld: Object.values(byWorld).sort(function (a, b) { return b.net - a.net; })
  };
};

PMD.setupBridgeListener();
