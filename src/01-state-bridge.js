// STAVITEL_JS_APP: PmDiamanty
// STAVITEL_JS_OUT: pm-diamanty.js

var PMD = globalThis.__PM_DIAMANTY_NS__ || (globalThis.__PM_DIAMANTY_NS__ = {});

PMD.VERSION = '1.1.3';
PMD.BRIDGE_MSG_TYPE = '__PM_DIA_BRIDGE__';
PMD.MAX_TRANSACTIONS = 25000;

PMD.CATEGORIES = [
  { id: 'cb', label: 'Cechovní bitvy (CB)', short: 'CB', color: '#f59e0b' },
  { id: 'ge', label: 'Cechovní expedice (GE)', short: 'Expedice', color: '#10b981' },
  { id: 'qi', label: 'Kvantové invaze (QI)', short: 'QI', color: '#38bdf8' },
  { id: 'gb', label: 'Velkolepé budovy (VB bonusy)', short: 'VB bonusy', color: '#818cf8' },
  { id: 'city', label: 'Město a sběr produkce', short: 'Město / Sběr', color: '#a3e635' },
  { id: 'quest', label: 'Úkoly, Rival a Denní výzva', short: 'Úkoly / Výzvy', color: '#c084fc' },
  { id: 'incident', label: 'Příhody v okolí města', short: 'Příhody', color: '#2dd4bf' },
  { id: 'castle_map', label: 'Hrad, Mapa území a Osady', short: 'Hrad / Mapa', color: '#fb923c' },
  { id: 'event', label: 'Herní události (Eventy)', short: 'Eventy', color: '#f472b6' },
  { id: 'combat', label: 'Boj, PvP a vyjednávání', short: 'Boj / PvP', color: '#ef4444' },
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
  actionFilter: '',
  includeExternal: true,
  includePurchases: true,
  search: '',
  showManualForm: false
};

PMD.createEmptyLedger = function () {
  return {
    version: 2,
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

PMD.getMainWorldCode = function () {
  var mkt = PMD.getMarketCode();
  return mkt === 'cz' ? 'cz8' : (mkt + '8');
};

PMD.getStorageKey = function () {
  return 'PmDiamanty_Ledger_' + PMD.getMarketCode();
};

PMD.getUiPrefsKey = function () {
  return 'PmDiamanty_UiPrefs_' + PMD.getMarketCode();
};

PMD.isReadOnlyRecordedMethod = function (method) {
  var m = String(method || '');
  if (!m || m === 'ResourceService.sync' || m === 'StartupService.sync' || m === 'StartupService.getData') return true;
  return /\.(get($|[A-Z_])|newContributionRewards$|newEvent$|newMessage$|updateEntity$|updateItem$|updateOpponents$|updateTaskProgress$|updateUnlockConditions$|updateNodeCurrentProgress$|updateState$)/.test(m);
};

PMD.reclassifyLegacyTx = function (cat, detail, method, delta, catLocked) {
  if (catLocked) return { category: cat, detail: detail };
  var m = String(method || ''), d = String(detail || '');
  if ((cat === 'city' || cat === 'combat') && /Hrad Himedži|Vesmírný transportér|Semenná banka|Létající ostrov/i.test(d)) {
    return { category: 'gb', detail: d.indexOf('VB:') === 0 ? d : ('VB: ' + d.replace(/^Sběr produkce:\s*/i, '')) };
  }
  if (delta < 0 && /^QuestService\.get/i.test(m) && /^Úkol:/i.test(d)) {
    return { category: 'other', detail: 'Neznámý výdej (původní akce přebita čtecím paketem QuestService)' };
  }
  if (cat !== 'other' || !m) return { category: cat, detail: detail };
  var cls = m.split('.')[0] || '', mth = m.split('.')[1] || '';
  if (/^PVPArenaService$/i.test(cls)) return { category: 'combat', detail: delta > 0 ? 'PvP Aréna: Odměna' : 'PvP Aréna: Výdej diamantů' };
  if (/^GuildRaids/i.test(cls)) return { category: 'qi', detail: delta > 0 ? 'QI: Odměna z Kvantových invazí' : 'QI: Výdej v Kvantových invazích' };
  if (cls === 'ChallengeService') return { category: 'quest', detail: delta > 0 ? 'Denní výzva: Odměna' : 'Denní výzva: Výdej' };
  if (cls === 'AutoAidService') return { category: 'gb', detail: 'VB: Semenná banka (pomoc hráčům)' };
  if (cls === 'OutpostService' || cls === 'AdvancementService') {
    return delta > 0
      ? { category: 'gb', detail: 'VB: Létající ostrov / Kulturní osada' }
      : { category: 'castle_map', detail: 'Kulturní osada: Výdej diamantů' };
  }
  if (cls === 'ResourceShopService') return { category: 'shop', detail: 'Dokoupení chybějících surovin / pokusů' };
  if (cls === 'ItemAuctionService') return { category: 'shop', detail: 'Starožitník (aukce)' };
  if (cls === 'BoostService') return { category: 'shop', detail: 'Nákup / aktivace bonusu' };
  if (cls === 'CityReconstructionService') return { category: 'city', detail: 'Přestavba města' };
  if (cls === 'InventoryService' && mth === 'useItem') return { category: 'city', detail: 'Inventář: Otevření truhly / balíčku' };
  if (/Event|Minigame|BoardGame|PopGame|PresentGame|MergerGame|CardGame|IdleGame|WorldChallenge|GrandPrize|TimedSpecialReward/i.test(cls)) {
    return { category: 'event', detail: delta > 0 ? 'Herní událost (Event): Zisk diamantů' : 'Herní událost (Event): Nákup v eventu' };
  }
  if (cls === 'RewardService') return { category: delta > 0 ? 'quest' : 'other', detail: delta > 0 ? 'Herní odměna (RewardService)' : d };
  return { category: cat, detail: detail };
};

PMD.collapsePhantomBounces = function (list) {
  if (!Array.isArray(list) || list.length < 2) return list;
  var out = list.slice();
  var isPassiveRow = function (tx) {
    return Boolean(tx && !tx.catLocked && !tx.note && (tx.category === 'external' || PMD.isReadOnlyRecordedMethod(tx.method)));
  };
  var i = 0;
  while (i + 1 < out.length) {
    var newer = out[i], bounce = out[i + 1], older = (i + 2 < out.length) ? out[i + 2] : null;
    if (
      newer && bounce &&
      isPassiveRow(newer) && isPassiveRow(bounce) &&
      (newer.delta + bounce.delta) === 0 &&
      Math.abs(newer.ts - bounce.ts) <= 21600000 &&
      (!older || typeof older.balanceAfter !== 'number' || typeof newer.balanceAfter !== 'number' || older.balanceAfter === newer.balanceAfter)
    ) {
      out.splice(i, 2);
      if (i > 0) i--;
      continue;
    }
    if (
      older && bounce && newer &&
      isPassiveRow(bounce) &&
      newer.category !== 'external' && newer.category !== 'manual' && !newer.catLocked &&
      typeof newer.balanceAfter === 'number' && typeof bounce.balanceAfter === 'number' && typeof older.balanceAfter === 'number' &&
      Math.abs(newer.ts - bounce.ts) <= 21600000 && Math.abs(bounce.ts - older.ts) <= 21600000
    ) {
      var matchedEcho = false;
      for (var m = i + 2; m < out.length && m <= i + 25; m++) {
        var prev = out[m];
        if (!prev || typeof prev.balanceAfter !== 'number' || Math.abs(bounce.ts - prev.ts) > 21600000) break;
        var prevBefore = prev.balanceAfter - prev.delta;
        var prevMidPickup = (prev.method === 'CityProductionService.pickupAll' && prev.delta > -5) ? (prevBefore - 5) : null;
        if (
          bounce.balanceAfter === prevBefore ||
          (prevMidPickup !== null && bounce.balanceAfter === prevMidPickup) ||
          (m > i + 2 && bounce.balanceAfter === prev.balanceAfter)
        ) {
          matchedEcho = true;
          break;
        }
      }
      var fixedDelta = newer.delta + bounce.delta;
      if (matchedEcho && fixedDelta !== 0 && (older.balanceAfter + fixedDelta) === newer.balanceAfter) {
        newer.delta = fixedDelta;
        out.splice(i + 1, 1);
        if (i > 0) i--;
        continue;
      }
    }
    i++;
  }
  return out;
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
      var rawCat = PMD.CATEGORY_MAP[tx.category] ? tx.category : 'other';
      var rawDetail = tx.detail ? String(tx.detail) : '';
      var rawMethod = tx.method ? String(tx.method) : '';
      var catLocked = Boolean(tx.catLocked);
      var upgraded = PMD.reclassifyLegacyTx(rawCat, rawDetail, rawMethod, delta, catLocked);
      var item = {
        id: String(tx.id),
        ts: Number(tx.ts) || Date.now(),
        world: w,
        delta: delta,
        balanceAfter: (typeof tx.balanceAfter === 'number' && isFinite(tx.balanceAfter)) ? Math.round(tx.balanceAfter) : null,
        category: PMD.CATEGORY_MAP[upgraded.category] ? upgraded.category : 'other',
        detail: upgraded.detail,
        method: rawMethod,
        note: tx.note ? String(tx.note) : ''
      };
      if (catLocked) item.catLocked = true;
      clean.push(item);
      if (w && w !== 'mobil' && base.knownWorlds.indexOf(w) === -1) base.knownWorlds.push(w);
    }
    clean.sort(function (a, b) { return b.ts - a.ts; });
    clean = PMD.collapsePhantomBounces(clean);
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
  var rawCount = (raw && Array.isArray(raw.transactions)) ? raw.transactions.length : 0;
  var needsSave = Boolean(raw && raw.version !== 2) ||
    Boolean(raw && rawCount !== PMD.ledger.transactions.length) ||
    Boolean(curWorld && (!raw || !Array.isArray(raw.knownWorlds) || raw.knownWorlds.indexOf(curWorld) === -1));
  if (needsSave) {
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

PMD.setupBridgeListener();
