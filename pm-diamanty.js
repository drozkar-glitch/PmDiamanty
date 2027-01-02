/*
 * PM Diamanty — diamantová pokladna a statistiky všech světů pro Forge Hammer
 * © 2026 Created by Pavel Mareš
 */
(function () {
	if (globalThis.__PM_DIAMANTY_LOADED__) return;
	globalThis.__PM_DIAMANTY_LOADED__ = true;


var PMD = globalThis.__PM_DIAMANTY_NS__ || (globalThis.__PM_DIAMANTY_NS__ = {});

PMD.VERSION = '1.4.1';
PMD.BRIDGE_MSG_TYPE = '__PM_DIA_BRIDGE__';
PMD.MAX_TRANSACTIONS = 25000;
PMD.PAGE_BOOT_TS = Date.now();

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

PMD.RECOVERED_20270101_TXS = [
  { id: 'cz8_1798828668844_50_bushr', ts: 1798828668844, world: 'cz8', delta: 50, balanceAfter: 59989, category: 'cb', detail: 'Sezóna bitev Jaro 2027 — Nákup: 50 Diamanty', method: 'ItemStoreService.purchaseSlot', note: '' },
  { id: 'cz8_1798811788139_50_8anqw', ts: 1798811788139, world: 'cz8', delta: 50, balanceAfter: 59939, category: 'cb', detail: 'Sezóna bitev Jaro 2027 — Nákup: 50 Diamanty', method: 'ItemStoreService.purchaseSlot', note: '' },
  { id: 'cz8_1798811786676_50_c1xzo', ts: 1798811786676, world: 'cz8', delta: 50, balanceAfter: 59889, category: 'cb', detail: 'Sezóna bitev Jaro 2027 — Nákup: 50 Diamanty', method: 'ItemStoreService.purchaseSlot', note: '' },
  { id: 'cz8_1798807203793_-1190_5tywn', ts: 1798807203793, world: 'cz8', delta: -1190, balanceAfter: 59839, category: 'event', detail: 'Herní událost: Nákup 100× Dřevěné zvonky', method: 'ResourceShopService.buyOffer', note: '' },
  { id: 'cz8_1798805523701_-5_9tk4v', ts: 1798805523701, world: 'cz8', delta: -5, balanceAfter: 61029, category: 'city', detail: 'Hromadný sběr města (5 dia)', method: 'CityProductionService.pickupAll', note: '' },
  { id: 'cz8_1798794938366_50_vsiqz', ts: 1798794938366, world: 'cz8', delta: 50, balanceAfter: 61034, category: 'cb', detail: 'Sezóna bitev Jaro 2027 — Nákup: 50 Diamanty', method: 'ItemStoreService.purchaseSlot', note: '' },
  { id: 'cz8_1798794936884_50_0c09v', ts: 1798794936884, world: 'cz8', delta: 50, balanceAfter: 60984, category: 'cb', detail: 'Sezóna bitev Jaro 2027 — Nákup: 50 Diamanty', method: 'ItemStoreService.purchaseSlot', note: '' },
  { id: 'cz8_1798783841981_-50_fdxm2', ts: 1798783841981, world: 'cz8', delta: -50, balanceAfter: 60934, category: 'other', detail: 'Neznámý výdej (původní akce přebita čtecím paketem QuestService)', method: 'QuestService.getQuestCategoryTimes', note: '' },
  { id: 'cz7_1798783747164_45_zaw2c', ts: 1798783747164, world: 'cz7', delta: 45, balanceAfter: 60984, category: 'city', detail: 'Hromadný sběr města (čistý zisk po -5 dia)', method: 'CityProductionService.pickupAll', note: '' }
];

PMD.bridgeActive = false;
PMD.loadedFromFallbackOnly = false;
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
    version: 3,
    lastBalance: null,
    lastUpdatedTs: 0,
    lastWorld: '',
    initialBalance: null,
    initializedAt: 0,
    recovered20270101: false,
    deletedIds: [],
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
      bounce.category === 'external' && !bounce.catLocked && !bounce.note &&
      newer.category !== 'external' && newer.category !== 'manual' && !newer.catLocked &&
      typeof newer.balanceAfter === 'number' && typeof bounce.balanceAfter === 'number' && typeof older.balanceAfter === 'number' &&
      Math.abs(newer.ts - bounce.ts) <= 45000 && Math.abs(bounce.ts - older.ts) <= 45000 &&
      (newer.delta * bounce.delta) < 0
    ) {
      var fixedDelta = newer.delta + bounce.delta;
      if (fixedDelta !== 0 && (older.balanceAfter + fixedDelta) === newer.balanceAfter && bounce.balanceAfter === (older.balanceAfter + bounce.delta)) {
        var matchedRecent = false;
        for (var m = i + 2; m < out.length && m <= i + 10; m++) {
          var prev = out[m];
          if (!prev || typeof prev.balanceAfter !== 'number' || Math.abs(bounce.ts - prev.ts) > 120000) break;
          if (bounce.balanceAfter === (prev.balanceAfter - prev.delta) || (m > i + 2 && bounce.balanceAfter === prev.balanceAfter)) {
            matchedRecent = true;
            break;
          }
        }
        if (matchedRecent) {
          newer.delta = fixedDelta;
          out.splice(i + 1, 1);
          if (i > 0) i--;
          continue;
        }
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
  base.recovered20270101 = Boolean(raw.recovered20270101);
  base.deletedIds = Array.isArray(raw.deletedIds) ? raw.deletedIds.slice(-250) : [];
  base.knownWorlds = Array.isArray(raw.knownWorlds) ? raw.knownWorlds.slice() : [];

  var curWorld = PMD.getCurrentWorld();
  if (curWorld && base.knownWorlds.indexOf(curWorld) === -1) base.knownWorlds.push(curWorld);

  var delSet = new Set(base.deletedIds);
  var inputTxs = Array.isArray(raw.transactions) ? raw.transactions.slice() : [];

  if (PMD.getMarketCode() === 'cz') {
    var hasCorrupt995 = inputTxs.some(function (t) {
      return t && (t.id === 'mobil_1798828797462_-995_r8ssw' || (t.category === 'external' && Number(t.delta) === -995 && Number(t.balanceAfter) === 59989 && Number(t.ts) >= 1798828700000 && Number(t.ts) <= 1798829600000));
    });
    if (hasCorrupt995 || (!base.recovered20270101 && inputTxs.some(function (t) { return t && t.id === 'cz7_1798783747164_45_zaw2c'; }))) {
      inputTxs = inputTxs.filter(function (t) {
        if (!t) return false;
        if (t.id === 'mobil_1798828797462_-995_r8ssw') return false;
        if (t.category === 'external' && Number(t.delta) === -995 && Number(t.balanceAfter) === 59989 && Number(t.ts) >= 1798828700000 && Number(t.ts) <= 1798829600000) return false;
        return true;
      });
      for (var rIdx = 0; rIdx < PMD.RECOVERED_20270101_TXS.length; rIdx++) {
        var rTx = PMD.RECOVERED_20270101_TXS[rIdx];
        if (!delSet.has(rTx.id)) inputTxs.push(rTx);
      }
      if (base.lastUpdatedTs < 1798828668844 || (base.lastUpdatedTs <= 1798828800000 && base.lastBalance === 59989)) {
        base.lastBalance = 59989;
        base.lastUpdatedTs = Math.max(base.lastUpdatedTs, 1798828800001);
        base.lastWorld = 'cz8';
      }
      base.recovered20270101 = true;
    }
  }

  var seen = new Set();
  var clean = [];
  for (var i = 0; i < inputTxs.length; i++) {
    var tx = inputTxs[i];
    if (!tx || typeof tx !== 'object' || !tx.id || seen.has(tx.id) || delSet.has(tx.id)) continue;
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
  if (clean.length > 0 && typeof clean[0].balanceAfter === 'number' && clean[0].ts > base.lastUpdatedTs) {
    base.lastBalance = clean[0].balanceAfter;
    base.lastUpdatedTs = clean[0].ts;
    if (clean[0].world && clean[0].world !== 'mobil') base.lastWorld = clean[0].world;
  }

  base.knownWorlds.sort();
  return base;
};


var PMD = globalThis.__PM_DIAMANTY_NS__ || (globalThis.__PM_DIAMANTY_NS__ = {});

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
        PMD.loadedFromFallbackOnly = false;
        PMD.ledger = PMD.normalizeLedger(msg.newValue);
        try { localStorage.setItem(msg.key, JSON.stringify(PMD.ledger)); } catch (e) { /* ignore */ }
        if (typeof PMD.updateHudCounter === 'function') PMD.updateHudCounter();
        if (typeof PMD.refreshBoxIfOpen === 'function') PMD.refreshBoxIfOpen();
      }
    }
  });
};

PMD.bridgeRequest = function (action, key, value, timeoutMs) {
  var waitMs = (typeof timeoutMs === 'number' && timeoutMs > 0) ? timeoutMs : 6000;
  return new Promise(function (resolve) {
    var reqId = 'pmd_' + Date.now() + '_' + Math.random().toString(36).slice(2, 9);
    var timer = setTimeout(function () {
      PMD.pendingRequests.delete(reqId);
      resolve({ ok: false, timeout: true });
    }, waitMs);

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

PMD.readLocalFallbackRaw = function (key) {
  try {
    var raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
};

PMD.mergeLedgers = function (primaryRaw, secondaryRaw) {
  var a = PMD.normalizeLedger(primaryRaw);
  if (!secondaryRaw || typeof secondaryRaw !== 'object') return a;
  var b = PMD.normalizeLedger(secondaryRaw);

  var newer = (b.lastUpdatedTs > a.lastUpdatedTs) ? b : a;
  var older = (newer === b) ? a : b;

  var mergedDeleted = Array.from(new Set([].concat(a.deletedIds || [], b.deletedIds || []))).slice(-250);
  var delSet = new Set(mergedDeleted);
  var txById = new Map();
  var listA = Array.isArray(newer.transactions) ? newer.transactions : [];
  var listB = Array.isArray(older.transactions) ? older.transactions : [];
  for (var i = 0; i < listA.length; i++) {
    var ta = listA[i];
    if (ta && ta.id && !delSet.has(ta.id)) txById.set(ta.id, ta);
  }
  for (var j = 0; j < listB.length; j++) {
    var tb = listB[j];
    if (tb && tb.id && !delSet.has(tb.id) && !txById.has(tb.id)) txById.set(tb.id, tb);
  }

  return PMD.normalizeLedger({
    version: 3,
    lastBalance: newer.lastBalance !== null ? newer.lastBalance : older.lastBalance,
    lastUpdatedTs: Math.max(a.lastUpdatedTs || 0, b.lastUpdatedTs || 0),
    lastWorld: newer.lastWorld || older.lastWorld,
    initialBalance: older.initialBalance !== null ? older.initialBalance : newer.initialBalance,
    initializedAt: (older.initializedAt > 0 && newer.initializedAt > 0) ? Math.min(older.initializedAt, newer.initializedAt) : (older.initializedAt || newer.initializedAt),
    recovered20270101: Boolean(a.recovered20270101 || b.recovered20270101),
    deletedIds: mergedDeleted,
    knownWorlds: Array.from(new Set([].concat(a.knownWorlds || [], b.knownWorlds || []))),
    transactions: Array.from(txById.values())
  });
};

PMD.storageGetWithMeta = async function (key) {
  var res = await PMD.bridgeRequest('get', key, undefined, 6000);
  if (!res || (!res.ok && res.timeout)) {
    res = await PMD.bridgeRequest('get', key, undefined, 6000);
  }
  var localParsed = PMD.readLocalFallbackRaw(key);
  if (res && res.ok) {
    if (res.value !== null && res.value !== undefined) {
      return { raw: res.value, fromBridge: true, localRaw: localParsed };
    }
    if (localParsed) {
      var migrated = PMD.normalizeLedger(localParsed);
      await PMD.bridgeRequest('set', key, migrated, 6000);
      return { raw: migrated, fromBridge: true, localRaw: localParsed };
    }
    return { raw: null, fromBridge: true, localRaw: null };
  }
  return { raw: localParsed, fromBridge: false, localRaw: localParsed };
};

PMD.storageGet = async function (key) {
  var meta = await PMD.storageGetWithMeta(key);
  return meta.raw;
};

PMD.storageSet = async function (key, value, allowBridgeWrite) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* ignore */ }
  if (allowBridgeWrite === false) return false;
  var res = await PMD.bridgeRequest('set', key, value, 6000);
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
  var key = PMD.getStorageKey();
  var meta = await PMD.storageGetWithMeta(key);
  PMD.loadedFromFallbackOnly = !meta.fromBridge;

  if (meta.fromBridge) {
    PMD.ledger = PMD.normalizeLedger(meta.raw);
    var raw = meta.raw;
    var curWorld = PMD.getCurrentWorld();
    var rawCount = (raw && Array.isArray(raw.transactions)) ? raw.transactions.length : 0;
    var needsSave = Boolean(raw && raw.version !== 3) ||
      Boolean(raw && !raw.recovered20270101 && PMD.ledger.recovered20270101) ||
      Boolean(raw && rawCount !== PMD.ledger.transactions.length) ||
      Boolean(curWorld && (!raw || !Array.isArray(raw.knownWorlds) || raw.knownWorlds.indexOf(curWorld) === -1));
    if (needsSave) {
      await PMD.storageSet(key, PMD.ledger, true);
    } else {
      try { localStorage.setItem(key, JSON.stringify(PMD.ledger)); } catch (e) { /* ignore */ }
    }
  } else {
    // NIKDY neprepisovat chrome.storage.local starym window.localStorage jine domeny sveta!
    PMD.ledger = PMD.normalizeLedger(meta.raw);
  }

  PMD.isReady = true;
  if (typeof PMD.updateHudCounter === 'function') PMD.updateHudCounter();
  if (typeof PMD.refreshBoxIfOpen === 'function') PMD.refreshBoxIfOpen();
};

PMD.mutateLedger = function (mutatorFn) {
  PMD.writeChain = PMD.writeChain.then(async function () {
    var key = PMD.getStorageKey();
    var wasFallback = PMD.loadedFromFallbackOnly;
    var meta = await PMD.storageGetWithMeta(key);
    var fresh;

    if (meta.fromBridge) {
      PMD.loadedFromFallbackOnly = false;
      fresh = PMD.normalizeLedger(meta.raw);
      var delSet = new Set(fresh.deletedIds || []);
      if (PMD.ledger && Array.isArray(PMD.ledger.transactions) && PMD.ledger.transactions.length > 0) {
        var existingIds = new Set(fresh.transactions.map(function (t) { return t.id; }));
        for (var i = 0; i < PMD.ledger.transactions.length; i++) {
          var memTx = PMD.ledger.transactions[i];
          if (!memTx || !memTx.id || existingIds.has(memTx.id) || delSet.has(memTx.id)) continue;
          // Pokud jsme dosud bezeli jen na starem localStorage fallbacku, neprenasime predbootovou historii!
          if (wasFallback && Number(memTx.ts) < PMD.PAGE_BOOT_TS) continue;
          fresh.transactions.push(memTx);
          existingIds.add(memTx.id);
        }
      }
    } else {
      PMD.loadedFromFallbackOnly = true;
      fresh = PMD.mergeLedgers(meta.raw, PMD.ledger);
    }

    var changed = mutatorFn(fresh);
    if (changed !== false) {
      fresh = PMD.normalizeLedger(fresh);
      PMD.ledger = fresh;
      await PMD.storageSet(key, fresh, meta.fromBridge);
      if (typeof PMD.updateHudCounter === 'function') PMD.updateHudCounter();
      if (typeof PMD.refreshBoxIfOpen === 'function') PMD.refreshBoxIfOpen();
    } else {
      PMD.ledger = fresh;
      if (meta.fromBridge) {
        try { localStorage.setItem(key, JSON.stringify(fresh)); } catch (e) { /* ignore */ }
      }
    }
  }).catch(function (err) {
    console.error('[PM Diamanty] Chyba zápisu do úložiště:', err);
  });
  return PMD.writeChain;
};

PMD.setupBridgeListener();


var PMD = globalThis.__PM_DIAMANTY_NS__ || (globalThis.__PM_DIAMANTY_NS__ = {});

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

PMD.getTxActionLabel = function (tx) {
  var cat = PMD.CATEGORY_MAP[tx.category] || PMD.CATEGORY_MAP.other;
  return (tx.detail && String(tx.detail).trim()) ? String(tx.detail).trim() : cat.label;
};

PMD.getTodayStats = function () {
  var startToday = PMD.getStartOfDayTs();
  var txs = (PMD.ledger && PMD.ledger.transactions) ? PMD.ledger.transactions : [];
  var income = 0, expense = 0, count = 0;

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
  var fromTs = 0, toTs = Number.MAX_SAFE_INTEGER;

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

PMD.matchesWorldFilter = function (txWorld, worldFilter) {
  if (!worldFilter || worldFilter === 'all') return true;
  var mainW = PMD.getMainWorldCode();
  if (worldFilter === 'main_h') return txWorld === mainW;
  if (worldFilter === 'farms') return Boolean(txWorld && txWorld !== 'mobil' && txWorld !== mainW);
  return txWorld === worldFilter;
};

PMD.getFilteredTransactions = function () {
  var s = PMD.uiState;
  var bounds = PMD.getPeriodBounds(s.period, s.dateFrom, s.dateTo);
  var q = (s.search || '').trim().toLowerCase();
  var actF = (s.actionFilter || '').trim();
  var txs = (PMD.ledger && PMD.ledger.transactions) ? PMD.ledger.transactions : [];
  var out = [];

  for (var i = 0; i < txs.length; i++) {
    var tx = txs[i];
    if (tx.ts < bounds.fromTs || tx.ts > bounds.toTs) continue;
    if (!s.includeExternal && tx.category === 'external' && s.category !== 'external' && s.world !== 'mobil') continue;
    if (!s.includePurchases && tx.category === 'purchase' && s.category !== 'purchase') continue;
    if (!PMD.matchesWorldFilter(tx.world, s.world)) continue;
    if (s.category !== 'all' && tx.category !== s.category) continue;
    if (s.direction === 'in' && tx.delta <= 0) continue;
    if (s.direction === 'out' && tx.delta >= 0) continue;
    if (actF && PMD.getTxActionLabel(tx) !== actF) continue;
    if (q) {
      var hay = ((tx.detail || '') + ' ' + (tx.note || '') + ' ' + (tx.method || '') + ' ' + (tx.world || '')).toLowerCase();
      if (hay.indexOf(q) === -1) continue;
    }
    out.push(tx);
  }
  return out;
};

PMD.computeSummary = function (txList) {
  var income = 0, expense = 0, inCount = 0, outCount = 0;
  var byCat = {}, byWorld = {}, byAct = {};

  for (var i = 0; i < txList.length; i++) {
    var tx = txList[i];
    var catId = PMD.CATEGORY_MAP[tx.category] ? tx.category : 'other';
    var wId = tx.world || 'neznámý';
    var actLbl = PMD.getTxActionLabel(tx);
    var actKey = catId + '||' + actLbl;

    if (!byCat[catId]) byCat[catId] = { id: catId, income: 0, expense: 0, net: 0, count: 0 };
    if (!byWorld[wId]) byWorld[wId] = { world: wId, income: 0, expense: 0, net: 0, count: 0 };
    if (!byAct[actKey]) byAct[actKey] = { key: actKey, category: catId, detail: actLbl, income: 0, expense: 0, net: 0, count: 0 };

    if (tx.delta > 0) {
      income += tx.delta; inCount++;
      byCat[catId].income += tx.delta;
      byWorld[wId].income += tx.delta;
      byAct[actKey].income += tx.delta;
    } else if (tx.delta < 0) {
      var abs = Math.abs(tx.delta);
      expense += abs; outCount++;
      byCat[catId].expense += abs;
      byWorld[wId].expense += abs;
      byAct[actKey].expense += abs;
    }

    byCat[catId].net = byCat[catId].income - byCat[catId].expense;
    byCat[catId].count++;
    byWorld[wId].net = byWorld[wId].income - byWorld[wId].expense;
    byWorld[wId].count++;
    byAct[actKey].net = byAct[actKey].income - byAct[actKey].expense;
    byAct[actKey].count++;
  }

  return {
    income: income,
    expense: expense,
    net: income - expense,
    inCount: inCount,
    outCount: outCount,
    totalCount: txList.length,
    byCategory: Object.values(byCat).sort(function (a, b) { return (b.income + b.expense) - (a.income + a.expense); }),
    byAction: Object.values(byAct).sort(function (a, b) { return (b.income + b.expense) - (a.income + a.expense); }),
    byWorld: Object.values(byWorld).sort(function (a, b) { return b.net - a.net; })
  };
};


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

    .pmd-action-filter-chip {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      background: rgba(14, 165, 233, 0.22);
      border: 1px solid #38bdf8;
      color: #e0f2fe;
      border-radius: 999px;
      padding: 2px 9px;
      font-size: 11.5px;
      font-weight: 600;
    }

    .pmd-action-filter-x {
      background: transparent;
      border: none;
      color: #bae6fd;
      cursor: pointer;
      font-weight: 800;
      padding: 0 2px;
      font-size: 12px;
    }

    .pmd-action-filter-x:hover {
      color: #fca5a5;
    }

    .pmd-detail-link {
      cursor: pointer;
      border-bottom: 1px dotted rgba(148, 163, 184, 0.45);
    }

    .pmd-detail-link:hover {
      color: #7dd3fc;
      border-bottom-color: #7dd3fc;
    }
  `;

  var styleEl = document.createElement('style');
  styleEl.id = 'pm-diamanty-styles';
  styleEl.textContent = css;
  (document.head || document.documentElement).appendChild(styleEl);
};


var PMD = globalThis.__PM_DIAMANTY_NS__ || (globalThis.__PM_DIAMANTY_NS__ = {});

PMD.activeContext = { type: null, ts: 0 };

PMD.PURE_NOISE_SERVICES = {
  ResourceService: 1, TimeService: 1, TimerService: 1, TrackingService: 1,
  LogService: 1, MetadataService: 1, StaticDataService: 1, NoticeIndicatorService: 1,
  PerformanceService: 1, AnnouncementsService: 1, RankingService: 1,
  ConversationService: 1, ConversationSettingsService: 1, MessageService: 1,
  UnlockableFeatureService: 1, EmissaryService: 1, OtherPlayerService: 1,
  GuildBattlegroundStateService: 1, GuildBattlegroundSignalsService: 1,
  GuildExpeditionNotificationService: 1, FriendService: 1, LeagueService: 1,
  ChampionshipService: 1, TradeService: 1, TutorialService: 1
};

PMD.PASSIVE_NON_DIAMOND_METHODS = {
  BlueprintService: /^(newContributionRewards)$/,
  FriendsTavernService: /^(collectTavern|sitDown)$/,
  GuildBattlegroundService: /^(selectTrial)$/,
  GuildRaidsMapService: /^(updateNodeCurrentProgress|updateState)$/,
  PVPArenaService: /^(updateOpponents)$/,
  PvpArenaService: /^(updateOpponents)$/,
  GreatBuildingsService: /^(contributeForgePoints)$/,
  InventoryService: /^(updateItem)$/,
  ItemStoreService: /^(updateUnlockConditions)$/,
  CityMapService: /^(reset|showEntityIcons|showAppliedBonus|updateEntity|moveEntities)$/,
  ChallengeService: /^(updateTaskProgress)$/,
  QuestService: /^(abortQuest)$/
};

PMD.DIAMOND_FARM_BUILDINGS = [
  ['little_wishing_well', 'Malá studánka přání'],
  ['little_fountain_of_youth', 'Malá fontána mládí'],
  ['wishwell', 'Studánka přání'],
  ['wishing_well', 'Studánka přání'],
  ['wishingwell', 'Studánka přání'],
  ['fountain_of_youth', 'Fontána mládí'],
  ['fountainofyouth', 'Fontána mládí'],
  ['crows_nest', 'Vraní hnízdo'],
  ['crowsnest', 'Vraní hnízdo'],
  ['hedgemaze', 'Bludiště z živého plotu'],
  ['hedge_maze', 'Bludiště z živého plotu']
];

PMD.GB_DIAMOND_BUILDINGS = [
  ['seed_vault', 'Semenná banka'],
  ['seedvault', 'Semenná banka'],
  ['himeji', 'Hrad Himedži'],
  ['space_carrier', 'Vesmírný transportér'],
  ['spacecarrier', 'Vesmírný transportér'],
  ['flying_island', 'Létající ostrov'],
  ['blue_galaxy', 'Modrá galaxie'],
  ['bluegalaxy', 'Modrá galaxie']
];

PMD.readHammerPremium = function () {
  if (!globalThis.FH) return null;
  var stock = FH.RessourceStock || FH.ResourceStock;
  if (!stock || typeof stock !== 'object') return null;
  if (stock.premium !== undefined && stock.premium !== null && stock.premium !== '') {
    var num = Number(stock.premium);
    if (isFinite(num)) return Math.round(num);
  }
  return (typeof stock.money === 'number' && typeof stock.supplies === 'number') ? 0 : null;
};

PMD.setContext = function (type) { PMD.activeContext = { type: type, ts: Date.now() }; };
PMD.getRecentContext = function () {
  return (!PMD.activeContext || !PMD.activeContext.type || Date.now() - PMD.activeContext.ts > 900000) ? null : PMD.activeContext.type;
};

PMD.updateContextFromBatch = function (packets) {
  for (var i = 0; i < packets.length; i++) {
    var cls = packets[i].requestClass || '', mth = packets[i].requestMethod || '';
    if (cls.indexOf('GuildBattleground') === 0) PMD.setContext('cb');
    else if (cls === 'GuildExpeditionService') PMD.setContext('ge');
    else if (cls.indexOf('GuildRaids') === 0 || cls.indexOf('Quantum') === 0) PMD.setContext('qi');
    else if (cls === 'CampaignService' || cls === 'ProvinceService') PMD.setContext('map');
    else if (cls === 'OutpostService' || cls === 'AdvancementService') PMD.setContext('outpost');
    else if (cls === 'PVPArenaService' || cls === 'PvpArenaService') PMD.setContext('pvp');
    else if (cls === 'CityProductionService' && mth === 'pickupProduction') PMD.setContext(null);
  }
};

PMD.getPostReqList = function (pkt) {
  if (!pkt || !pkt.postData) return [];
  return Array.isArray(pkt.postData) ? pkt.postData : [pkt.postData];
};

PMD.findPostRequest = function (packets, predFn) {
  for (var i = 0; i < packets.length; i++) {
    var reqs = PMD.getPostReqList(packets[i]);
    for (var j = 0; j < reqs.length; j++) {
      var r = reqs[j];
      if (r && typeof r === 'object' && predFn(r, packets[i])) return r;
    }
  }
  return null;
};

PMD.isReadOnlyCall = function (cls, mth) {
  var c = String(cls || ''), m = String(mth || '');
  if (!c || PMD.PURE_NOISE_SERVICES[c]) return true;
  if (/^get($|[A-Z_])/.test(m)) return true;
  var rx = PMD.PASSIVE_NON_DIAMOND_METHODS[c];
  return Boolean(rx && rx.test(m));
};

PMD.extractActiveClientRequests = function (packets) {
  var out = [], seen = {};
  for (var i = 0; i < (packets || []).length; i++) {
    var reqs = PMD.getPostReqList(packets[i]);
    for (var j = 0; j < reqs.length; j++) {
      var r = reqs[j];
      if (!r || typeof r !== 'object' || !r.requestClass) continue;
      if (r.requestClass === 'StartupService') continue;
      if (PMD.isReadOnlyCall(r.requestClass, r.requestMethod || '')) continue;
      var key = r.requestClass + '.' + (r.requestMethod || '') + '#' + (r.requestId !== undefined ? r.requestId : j);
      if (!seen[key]) {
        seen[key] = 1;
        out.push(r);
      }
    }
  }
  return out;
};

PMD.isNoisePacket = function (pkt) {
  var cls = pkt.requestClass || '', mth = pkt.requestMethod || '';
  if (PMD.PURE_NOISE_SERVICES[cls]) return true;
  if (!PMD.isReadOnlyCall(cls, mth)) return false;
  var actReq = PMD.findPostRequest([pkt], function (r) {
    return r.requestClass === cls && !PMD.isReadOnlyCall(r.requestClass, r.requestMethod || '');
  });
  return !actReq;
};

PMD.resolveCityEntityId = function (entityId, cityEntityId) {
  if (cityEntityId) return String(cityEntityId);
  if (entityId != null && globalThis.FH && FH.Main && FH.Main.CityMapData && FH.Main.CityMapData[entityId]) {
    return String(FH.Main.CityMapData[entityId].cityentity_id || '');
  }
  return '';
};

PMD.resolveBuildingInfo = function (entityId, cityEntityId) {
  var ceId = PMD.resolveCityEntityId(entityId, cityEntityId);
  var lower = ceId.toLowerCase();
  var i, name = '';

  if (ceId && globalThis.FH && FH.Main) {
    if (FH.Main.CityEntities && FH.Main.CityEntities[ceId] && FH.Main.CityEntities[ceId].name) {
      name = String(FH.Main.CityEntities[ceId].name);
    } else if (FH.Main.BuildingNamesi18n && FH.Main.BuildingNamesi18n[ceId] && FH.Main.BuildingNamesi18n[ceId].name) {
      name = String(FH.Main.BuildingNamesi18n[ceId].name);
    }
  }
  for (i = 0; i < PMD.DIAMOND_FARM_BUILDINGS.length; i++) {
    if (lower.indexOf(PMD.DIAMOND_FARM_BUILDINGS[i][0]) !== -1) {
      return { name: name || PMD.DIAMOND_FARM_BUILDINGS[i][1], isDiamondFarm: true, isGb: false };
    }
  }
  for (i = 0; i < PMD.GB_DIAMOND_BUILDINGS.length; i++) {
    if (lower.indexOf(PMD.GB_DIAMOND_BUILDINGS[i][0]) !== -1) {
      return { name: name || PMD.GB_DIAMOND_BUILDINGS[i][1], isDiamondFarm: false, isGb: true };
    }
  }
  return { name: name, isDiamondFarm: false, isGb: false };
};

PMD.describeCityPickup = function (pkt, delta) {
  var mth = pkt.requestMethod || '';
  var isPickupAll = mth === 'pickupAll' || Boolean(PMD.findPostRequest([pkt], function (r) { return r.requestMethod === 'pickupAll'; }));
  if (isPickupAll || (delta === -5 && mth.toLowerCase().indexOf('pickup') !== -1)) {
    return {
      category: 'city',
      detail: delta === -5 ? 'Hromadný sběr města (5 dia)' : 'Hromadný sběr města (čistý zisk po -5 dia)'
    };
  }
  if (delta < 0) return { category: 'city', detail: 'Okamžité dokončení výroby ve městě' };

  var rd = pkt.responseData || {};
  var entities = Array.isArray(rd.updatedEntities) ? rd.updatedEntities : (Array.isArray(rd.cityEntities) ? rd.cityEntities : []);
  var farmNames = [], gbNames = [], allNames = [];
  var addInfo = function (info) {
    if (!info || !info.name) return;
    if (info.isDiamondFarm && farmNames.indexOf(info.name) === -1) farmNames.push(info.name);
    if (info.isGb && gbNames.indexOf(info.name) === -1) gbNames.push(info.name);
    if (allNames.indexOf(info.name) === -1) allNames.push(info.name);
  };

  for (var i = 0; i < entities.length; i++) {
    var ent = entities[i];
    if (ent && typeof ent === 'object') addInfo(PMD.resolveBuildingInfo(ent.id, ent.cityentity_id));
  }

  var reqs = PMD.getPostReqList(pkt);
  for (var rIdx = 0; rIdx < reqs.length; rIdx++) {
    var req = reqs[rIdx];
    var rawIds = (req && Array.isArray(req.requestData))
      ? (Array.isArray(req.requestData[0]) ? req.requestData[0] : req.requestData)
      : (Array.isArray(req) ? req : []);
    for (var j = 0; j < rawIds.length && j < 15; j++) {
      if (typeof rawIds[j] === 'number' || typeof rawIds[j] === 'string') addInfo(PMD.resolveBuildingInfo(rawIds[j], null));
    }
  }

  if (farmNames.length >= 1) return { category: 'city', detail: 'Sběr produkce: ' + farmNames.slice(0, 2).join(', ') };
  if (gbNames.length === 1 && allNames.length === 1) return { category: 'gb', detail: 'VB: ' + gbNames[0] };
  if (allNames.length >= 1 && allNames.length <= 2) return { category: 'city', detail: 'Sběr produkce: ' + allNames.join(', ') };
  return { category: 'city', detail: 'Sběr produkce ve městě' };
};


var PMD = globalThis.__PM_DIAMANTY_NS__ || (globalThis.__PM_DIAMANTY_NS__ = {});

PMD.describeQuestAction = function (packets, delta) {
  if (delta < 0) return { category: 'quest', detail: 'Úkol: Zaplacení / dokončení podmínky za dia' };
  var advReq = PMD.findPostRequest(packets, function (r) {
    return r.requestClass === 'QuestService' && /^(advanceQuest|completeQuest|collectReward)$/i.test(r.requestMethod || '');
  });
  var qId = (advReq && Array.isArray(advReq.requestData)) ? advReq.requestData[0] : null;
  var quests = (globalThis.FH && FH.Main && Array.isArray(FH.Main.Quests)) ? FH.Main.Quests : [];
  if (qId !== null && qId !== undefined) {
    var found = quests.find(function (q) { return q && q.id === qId; });
    if (found) {
      var giverId = (found.questGiver && found.questGiver.id) ? String(found.questGiver.id).toLowerCase() : '';
      var qTitle = found.title ? String(found.title).trim() : '';
      if (giverId.indexOf('rival') !== -1) {
        return { category: 'quest', detail: qTitle ? ('Výzva Rivala: ' + qTitle) : 'Výzva Rivala: Odměna za úkol' };
      }
      if (qTitle) return { category: 'quest', detail: 'Úkol: ' + qTitle };
    }
  }
  for (var i = 0; i < quests.length; i++) {
    var q = quests[i];
    if (q && q.state === 'collectReward' && q.questGiver && String(q.questGiver.id || '').toLowerCase().indexOf('rival') !== -1) {
      return { category: 'quest', detail: 'Výzva Rivala: Odměna za úkol' };
    }
  }
  return { category: 'quest', detail: 'Odměna za splnění úkolu' };
};

PMD.classifyRewardPacket = function (rewPkt, allPackets, meaningful, delta) {
  if (!rewPkt || delta <= 0) return null;
  var mth = rewPkt.requestMethod || '', rd = rewPkt.responseData;
  var src = '', tag = 'RewardService.' + mth;

  if (mth === 'collectReward' && Array.isArray(rd) && typeof rd[1] === 'string') {
    src = rd[1];
  } else if (mth === 'collectRewardSet' && rd && typeof rd === 'object' && typeof rd.context === 'string') {
    src = rd.context;
  }
  if (!src) return null;
  var sLow = src.toLowerCase();

  if (sLow === 'spoils_of_war') return { isPassive: false, category: 'gb', detail: 'VB: Hrad Himedži (válečná kořist)', method: tag };
  if (sLow === 'diplomatic_gifts') return { isPassive: false, category: 'gb', detail: 'VB: Vesmírný transportér (diplomatické dary)', method: tag };
  if (sLow === 'shards' || (sLow === 'hidden_reward' && globalThis.FH && FH.ActiveMap === 'cultural_outpost')) {
    return { isPassive: false, category: 'gb', detail: 'VB: Létající ostrov (tajemný střep)', method: tag };
  }
  if (sLow === 'autoaid' || sLow === 'auto_aid') {
    return { isPassive: false, category: 'gb', detail: 'VB: Semenná banka (pomoc hráčům)', method: tag };
  }
  if (sLow.indexOf('battleground') !== -1) {
    var hasNeg = meaningful.some(function (x) { return x.requestClass === 'NegotiationGameService'; });
    return { isPassive: false, category: 'cb', detail: hasNeg ? 'CB: Odměna za vyjednávání' : 'CB: Odměna za boj', method: tag };
  }
  if (sLow.indexOf('guildexpedition') !== -1 || sLow.indexOf('guild_expedition') !== -1) {
    var hasRelic = meaningful.some(function (x) { return x.requestClass === 'HiddenRewardService'; });
    return { isPassive: false, category: 'ge', detail: hasRelic ? 'Expedice: Relikvie (Chrám relikvií)' : 'Expedice: Odměna ze střetu / truhly', method: tag };
  }
  if (sLow.indexOf('guild_raids') !== -1) {
    return { isPassive: false, category: 'qi', detail: sLow !== 'guild_raids' ? 'QI: Kvantová propustka (QI Pass)' : 'QI: Odměna z Kvantových invazí', method: tag };
  }
  if (sLow === 'event_pass') {
    var isQiPass = Boolean(PMD.findPostRequest(allPackets, function (r) {
      return JSON.stringify(r.requestData || '').indexOf('guild_raids') !== -1;
    }));
    if (isQiPass) return { isPassive: false, category: 'qi', detail: 'QI: Kvantová propustka (QI Pass)', method: tag };
    return { isPassive: false, category: 'event', detail: 'Herní událost: Odměna z Event Passu', method: tag };
  }
  if (sLow.indexOf('pvp_arena') !== -1) return { isPassive: false, category: 'combat', detail: 'PvP Aréna: Odměna', method: tag };
  if (sLow === 'hidden_reward' || sLow === 'living_city') return { isPassive: false, category: 'incident', detail: 'Příhoda v okolí města', method: tag };
  if (sLow.indexOf('challenge') !== -1) return { isPassive: false, category: 'quest', detail: 'Denní výzva: Odměna', method: tag };
  if (sLow.indexOf('event') !== -1) return { isPassive: false, category: 'event', detail: 'Herní událost (Event): Odměna', method: tag };

  if (sLow === 'default') {
    if (PMD.findPostRequest(allPackets, function (r) { return r.requestMethod === 'useItem'; })) {
      return { isPassive: false, category: 'city', detail: 'Inventář: Otevření truhly / balíčku', method: 'InventoryService.useItem' };
    }
    if (PMD.findPostRequest(allPackets, function (r) { return r.requestClass === 'QuestService' || r.requestMethod === 'advanceQuest'; })) {
      var qInfo = PMD.describeQuestAction(allPackets, delta);
      return { isPassive: false, category: qInfo.category, detail: qInfo.detail, method: 'QuestService.advanceQuest' };
    }
    if (meaningful.length === 1) {
      return { isPassive: false, category: 'event', detail: 'Ligová / sezónní odměna', method: tag };
    }
  }
  return null;
};

PMD.resolveGoodsName = function (resId) {
  if (!resId) return '';
  if (globalThis.FH && FH.Goods && FH.Goods.Data && FH.Goods.Data[resId] && FH.Goods.Data[resId].name) {
    return String(FH.Goods.Data[resId].name);
  }
  var fallback = {
    strategy_points: 'Body výzkumu',
    medals: 'Medaile',
    money: 'Mince',
    supplies: 'Zásoby',
    tavern_silver: 'Stříbrňáky krčmy',
    guild_raids_medals: 'Kvantové medaile'
  };
  return fallback[resId] || '';
};

PMD.classifyResourceShop = function (pkt, meaningful, delta) {
  var mth = pkt.requestMethod || '', rd = pkt.responseData, tag = 'ResourceShopService.' + mth;
  var gainsMap = {}, ctxParts = [];
  var collectResObj = function (obj) {
    if (!obj || typeof obj !== 'object') return;
    for (var k in obj) {
      if (!Object.prototype.hasOwnProperty.call(obj, k) || k === 'premium') continue;
      var amt = Number(obj[k]);
      if (isFinite(amt) && amt > 0) gainsMap[k] = (gainsMap[k] || 0) + Math.round(amt);
    }
  };

  if (Array.isArray(rd)) {
    for (var i = 0; i < rd.length; i++) {
      var item = rd[i];
      if (item && typeof item === 'object') {
        if (item.context) ctxParts.push(String(item.context));
        if (item.gains && item.gains.resources) collectResObj(item.gains.resources);
        else if (item.resources) collectResObj(item.resources);
      }
    }
  } else if (rd && typeof rd === 'object') {
    if (rd.context) ctxParts.push(String(rd.context));
    if (rd.gains && rd.gains.resources) collectResObj(rd.gains.resources);
    else if (rd.resources) collectResObj(rd.resources);
  }

  var reqs = PMD.getPostReqList(pkt);
  for (var rIdx = 0; rIdx < reqs.length; rIdx++) {
    var rData = reqs[rIdx] && reqs[rIdx].requestData;
    if (!Array.isArray(rData)) continue;
    for (var aIdx = 0; aIdx < rData.length; aIdx++) {
      var arg = rData[aIdx];
      if (typeof arg === 'string') ctxParts.push(arg);
      else if (arg && typeof arg === 'object') {
        if (arg.mainType) ctxParts.push(String(arg.mainType));
        if (arg.subType) ctxParts.push(String(arg.subType));
        if (arg.context) ctxParts.push(String(arg.context));
        if (arg.resources) collectResObj(arg.resources);
      }
    }
  }

  var resKeys = Object.keys(gainsMap);
  var labels = [];
  for (var kIdx = 0; kIdx < resKeys.length && kIdx < 3; kIdx++) {
    var rk = resKeys[kIdx], rName = PMD.resolveGoodsName(rk), rAmt = gainsMap[rk];
    if (rName) labels.push(rAmt > 1 ? (rAmt + '× ' + rName) : rName);
  }
  var itemSummary = labels.join(', ');
  var hay = (resKeys.join(' ') + ' ' + ctxParts.join(' ')).toLowerCase();

  if (/guild_raids|quantum/.test(hay)) {
    return { isPassive: false, category: 'qi', detail: itemSummary ? ('QI: Nákup ' + itemSummary) : 'QI: Dokoupení akčních bodů / zdrojů', method: tag };
  }
  if (/guild_expedition|expedition|gex/.test(hay)) {
    return { isPassive: false, category: 'ge', detail: itemSummary ? ('Expedice: Nákup ' + itemSummary) : 'Expedice: Dokoupení pokusů / surovin', method: tag };
  }
  if (/pvp_arena|pvparena/.test(hay)) {
    return { isPassive: false, category: 'combat', detail: itemSummary ? ('PvP Aréna: Nákup ' + itemSummary) : 'PvP Aréna: Dokoupení pokusů', method: tag };
  }
  if (/battleground|gbg/.test(hay)) {
    return { isPassive: false, category: 'cb', detail: itemSummary ? ('CB: Dokoupení ' + itemSummary) : 'CB: Dokoupení chybějících surovin', method: tag };
  }
  if (/cultural_outpost|outpost|aztecs|vikings|japanese|egyptians|mughals|polynesia|pirates/.test(hay)) {
    return { isPassive: false, category: 'castle_map', detail: itemSummary ? ('Kulturní osada: Nákup ' + itemSummary) : 'Kulturní osada: Dokoupení surovin / tahů', method: tag };
  }
  if (/^(strategy_points|forgepoints)$/.test(resKeys[0] || '') || /forgepoints/.test(hay)) {
    return { isPassive: false, category: 'shop', detail: 'Nákup: ' + (itemSummary || 'Body výzkumu'), method: tag };
  }

  var isBasicCityRes = resKeys.length > 0 && resKeys.every(function (k) { return /^(money|supplies|medals|tavern_silver)$/.test(k); });
  var isEventMatch = /event|seasonal|winter|wildlife|halloween|summer|anniversary|fellowship|patricks|care_for_tomorrow|history|soccer|archaeology|spring_|fall_|pop_moves|present|bell|lantern|ticket|token|dice|candy|scroll|energy|doubloon|compass|pickaxe|shovel|dynamite|brush|shamrock|minigame|boardgame/.test(hay);

  if (isEventMatch || (mth === 'buyOffer' && !isBasicCityRes)) {
    return {
      isPassive: false,
      category: 'event',
      detail: itemSummary ? ('Herní událost: Nákup ' + itemSummary) : 'Herní událost (Event): Nákup měny v eventu',
      method: tag
    };
  }

  var rCtx = PMD.getRecentContext();
  var rMap = {
    cb: ['cb', 'CB: Dokoupení ' + (itemSummary || 'chybějících surovin')],
    ge: ['ge', 'Expedice: Dokoupení ' + (itemSummary || 'pokusů / surovin')],
    qi: ['qi', 'QI: Dokoupení ' + (itemSummary || 'zdrojů')],
    pvp: ['combat', 'PvP Aréna: Dokoupení ' + (itemSummary || 'pokusů')],
    outpost: ['castle_map', 'Kulturní osada: Dokoupení ' + (itemSummary || 'surovin')]
  };
  if (mth === 'buyResources' && rCtx && rMap[rCtx]) {
    return { isPassive: false, category: rMap[rCtx][0], detail: rMap[rCtx][1], method: tag };
  }
  return {
    isPassive: false,
    category: 'shop',
    detail: itemSummary ? ('Dokoupení surovin: ' + itemSummary) : 'Dokoupení chybějících surovin / pokusů',
    method: tag
  };
};

PMD.getShopMetaMap = function () {
  try {
    if (typeof shopAssist !== 'undefined' && shopAssist && shopAssist.shopMeta && Object.keys(shopAssist.shopMeta).length > 0) return shopAssist.shopMeta;
  } catch (e) {}
  try {
    var raw = (globalThis.FH && FH.Storage && FH.Storage.getItem) ? FH.Storage.getItem('shopAssist.shopMeta') : null;
    if (raw) return JSON.parse(raw) || {};
  } catch (e2) {}
  return {};
};

PMD.classifyItemStore = function (pkt, delta) {
  var rd = pkt.responseData || {}, mth = pkt.requestMethod || '', fallbackId = '';
  try { if (typeof shopAssist !== 'undefined' && shopAssist && shopAssist.storeId) fallbackId = shopAssist.storeId; } catch (e) {}
  var shopId = rd.id || fallbackId || '';
  var meta = PMD.getShopMetaMap()[shopId] || null;
  var shopName = (meta && meta.name) ? String(meta.name) : '';
  var slot = rd.slot || {};
  var rewardName = (slot.reward && slot.reward.name) ? String(slot.reward.name) : '';
  if (!rewardName && slot.slotId && typeof shopAssist !== 'undefined' && shopAssist && Array.isArray(shopAssist.slots)) {
    var prevSlot = shopAssist.slots.find(function (s) { return s && s.slotId === slot.slotId; });
    if (prevSlot && prevSlot.reward && prevSlot.reward.name) rewardName = String(prevSlot.reward.name);
  }
  var buyReq = PMD.findPostRequest([pkt], function (r) { return r.requestMethod === 'purchaseSlot'; });
  var buyQty = (buyReq && Array.isArray(buyReq.requestData) && Number(buyReq.requestData[2]) > 1) ? Math.round(Number(buyReq.requestData[2])) : 1;
  var itemLabel = rewardName ? (buyQty > 1 ? (buyQty + '× ' + rewardName) : rewardName) : '';

  var costKeys = (slot.baseCost && slot.baseCost.resources) ? Object.keys(slot.baseCost.resources).join(' ') : '';
  var metaKeys = (meta && Array.isArray(meta.resources)) ? meta.resources.join(' ') : '';
  var hay = (shopId + ' ' + shopName + ' ' + costKeys + ' ' + metaKeys).toLowerCase();
  var cat = 'shop', fallbackShop = 'Herní obchod';
  if (/battleground|gbg|bitv|bitev/.test(hay)) { cat = 'cb'; fallbackShop = 'CB Obchod'; }
  else if (/expedition|gex|expedic/.test(hay)) { cat = 'ge'; fallbackShop = 'Obchod expedice'; }
  else if (/quantum|incursion|guild_raids|kvantov/.test(hay)) { cat = 'qi'; fallbackShop = 'Obchod QI'; }
  else if (/event|událost/.test(hay)) { cat = 'event'; fallbackShop = 'Obchod události'; }
  var desc = mth === 'refreshStore'
    ? 'Obnovení nabídky obchodu'
    : (itemLabel ? ((delta > 0 ? 'Nákup: ' : 'Výdej: ') + itemLabel) : (delta > 0 ? 'Zisk diamantů v obchodě' : 'Útrata v obchodě'));
  return { isPassive: false, category: cat, detail: (shopName || fallbackShop) + ' — ' + desc, method: 'ItemStoreService.' + mth };
};

PMD.extractPremiumBalance = function (packets) {
  var found = null;
  for (var i = 0; i < packets.length; i++) {
    var p = packets[i], rd = (p && p.responseData && typeof p.responseData === 'object') ? p.responseData : null;
    if (!rd) continue;
    if (p.requestClass === 'ResourceService') {
      if (rd.type && rd.type.value && rd.type.value !== 'PlayerMain') continue;
      var res = (rd.resources && rd.resources.resources && typeof rd.resources.resources === 'object')
        ? rd.resources.resources
        : ((rd.resources && typeof rd.resources === 'object') ? rd.resources : rd);
      if (typeof res.premium === 'number' && isFinite(res.premium)) found = Math.round(res.premium);
      else if ((p.requestMethod === 'getPlayerResources' || p.requestMethod === 'getPlayerResourceBag') &&
               typeof res.money === 'number' && typeof res.supplies === 'number') {
        found = 0;
      }
    } else if (p.requestClass === 'StartupService' && found === null && rd.resources && typeof rd.resources === 'object') {
      var sRes = (rd.resources.resources && typeof rd.resources.resources === 'object') ? rd.resources.resources : rd.resources;
      if (typeof sRes.premium === 'number' && isFinite(sRes.premium)) found = Math.round(sRes.premium);
      else if (typeof sRes.money === 'number' && typeof sRes.supplies === 'number') found = 0;
    }
  }
  return found;
};

PMD.classifyBatch = function (packets, delta) {
  var meaningful = [], hasStartup = false, seenClasses = {};
  for (var i = 0; i < packets.length; i++) {
    var p = packets[i];
    if (!p || !p.requestClass) continue;
    if (p.requestClass === 'StartupService') { hasStartup = true; continue; }
    if (PMD.isNoisePacket(p)) continue;
    var actSameCls = PMD.findPostRequest([p], function (r) {
      return r.requestClass === p.requestClass && !PMD.isReadOnlyCall(r.requestClass, r.requestMethod || '');
    });
    if (actSameCls && PMD.isReadOnlyCall(p.requestClass, p.requestMethod || '')) {
      p = { requestClass: p.requestClass, requestMethod: actSameCls.requestMethod || p.requestMethod, responseData: p.responseData, postData: p.postData };
    }
    meaningful.push(p);
    seenClasses[p.requestClass] = 1;
  }
  var clientActs = (typeof PMD.extractActiveClientRequests === 'function') ? PMD.extractActiveClientRequests(packets) : [];
  for (var cIdx = 0; cIdx < clientActs.length; cIdx++) {
    var cr = clientActs[cIdx];
    if (!seenClasses[cr.requestClass]) {
      meaningful.push({ requestClass: cr.requestClass, requestMethod: cr.requestMethod || '', responseData: {}, postData: [cr] });
      seenClasses[cr.requestClass] = 1;
    }
  }
  if (meaningful.length === 0) {
    return {
      isPassive: true, hasStartup: hasStartup, category: 'external', worldOverride: PMD.bridgeActive ? 'mobil' : PMD.getCurrentWorld(),
      detail: PMD.bridgeActive ? 'Změna mimo prohlížeč (mobilní aplikace)' : 'Změna mimo toto okno (mobil / jiný svět)',
      method: hasStartup ? 'StartupService.getData' : 'ResourceService.sync'
    };
  }
  var hasClass = function (pref) { return meaningful.find(function (x) { return x.requestClass.indexOf(pref) === 0; }) || null; };
  var exactClass = function (name) { return meaningful.find(function (x) { return x.requestClass === name; }) || null; };
  var tag = function (pkt) { return pkt.requestClass + '.' + (pkt.requestMethod || ''); };

  var payPkt = meaningful.find(function (x) { return /payment|billing|checkout|cashshop|packageshop/i.test(x.requestClass) || (x.requestClass.indexOf('Premium') !== -1 && delta > 0); });
  if (payPkt) return { isPassive: false, category: 'purchase', detail: 'Nákup diamantů za peníze', method: tag(payPkt) };

  var storePkt = exactClass('ItemStoreService');
  if (storePkt) return PMD.classifyItemStore(storePkt, delta);

  var rewPkt = exactClass('RewardService');
  if (rewPkt) {
    var rewRes = PMD.classifyRewardPacket(rewPkt, packets, meaningful, delta);
    if (rewRes) return rewRes;
  }

  var cbPkt = hasClass('GuildBattleground');
  if (cbPkt) {
    var cbMth = (cbPkt.requestMethod || '').toLowerCase();
    if (delta > 0) return { isPassive: false, category: 'cb', detail: exactClass('NegotiationGameService') ? 'CB: Odměna za vyjednávání' : 'CB: Odměna za boj', method: tag(cbPkt) };
    var isBuild = /build|finish|place/.test(cbMth) || cbPkt.requestClass.indexOf('Building') !== -1;
    return { isPassive: false, category: 'cb', detail: isBuild ? 'CB: Okamžité dokončení budovy v provincii' : 'CB: Výdej v Cechovních bitvách', method: tag(cbPkt) };
  }

  var qiPkt = hasClass('GuildRaids') || hasClass('Quantum');
  if (qiPkt) return { isPassive: false, category: 'qi', detail: delta > 0 ? 'QI: Odměna z Kvantových invazí' : 'QI: Nákup / akce v Kvantových invazích', method: tag(qiPkt) };

  var gePkt = exactClass('GuildExpeditionService');
  if (gePkt) return { isPassive: false, category: 'ge', detail: delta > 0 ? 'Expedice: Odměna ze střetu / truhly' : 'Expedice: Výdej v Cechovní expedici', method: tag(gePkt) };

  var cityPkt = exactClass('CityProductionService');
  if (cityPkt) {
    var cInfo = PMD.describeCityPickup(cityPkt, delta);
    return { isPassive: false, category: cInfo.category, detail: cInfo.detail, method: tag(cityPkt) };
  }

  var aidPkt = exactClass('AutoAidService');
  if (aidPkt && delta > 0) return { isPassive: false, category: 'gb', detail: 'VB: Semenná banka (pomoc hráčům)', method: tag(aidPkt) };

  var incPkt = exactClass('HiddenRewardService');
  if (incPkt) {
    var onOutpost = Boolean(globalThis.FH && FH.ActiveMap === 'cultural_outpost');
    return onOutpost
      ? { isPassive: false, category: 'gb', detail: 'VB: Létající ostrov (tajemný střep)', method: tag(incPkt) }
      : { isPassive: false, category: 'incident', detail: 'Příhoda v okolí města', method: tag(incPkt) };
  }

  var challPkt = exactClass('ChallengeService');
  if (challPkt) return { isPassive: false, category: 'quest', detail: delta > 0 ? 'Denní výzva: Odměna' : 'Denní výzva: Výdej', method: tag(challPkt) };

  var questPkt = exactClass('QuestService');
  if (questPkt) {
    var qDesc = PMD.describeQuestAction(packets, delta);
    return { isPassive: false, category: qDesc.category, detail: qDesc.detail, method: tag(questPkt) };
  }

  var outPkt = exactClass('OutpostService') || exactClass('AdvancementService');
  if (outPkt) {
    return delta > 0
      ? { isPassive: false, category: 'gb', detail: 'VB: Létající ostrov / Kulturní osada', method: tag(outPkt) }
      : { isPassive: false, category: 'castle_map', detail: 'Kulturní osada: Odemčení / dokončení za dia', method: tag(outPkt) };
  }

  var castlePkt = exactClass('CastleSystemService') || exactClass('CampaignService') || exactClass('ProvinceService');
  if (castlePkt) {
    var cmth = (castlePkt.requestMethod || '').toLowerCase();
    var cDesc = castlePkt.requestClass === 'CastleSystemService'
      ? 'Hradní systém'
      : (delta > 0 ? 'Mapa území: Odměna za sektor / provincii' : (cmth.indexOf('scout') !== -1 ? 'Mapa území: Okamžitý průzkum (50 dia)' : 'Mapa území: Koupě sektoru / vyjednávání'));
    return { isPassive: false, category: 'castle_map', detail: cDesc, method: tag(castlePkt) };
  }

  var evPkt = meaningful.find(function (x) {
    return /Event|Minigame|BoardGame|PopGame|PresentGame|MergerGame|CardGame|IdleGame|WorldChallenge|GrandPrize|TimedSpecialReward/i.test(x.requestClass) || x.requestClass === 'ChestService';
  });
  if (evPkt) return { isPassive: false, category: 'event', detail: delta > 0 ? 'Herní událost (Event): Zisk diamantů' : 'Herní událost (Event): Nákup v eventu', method: tag(evPkt) };

  var resShopPkt = exactClass('ResourceShopService');
  if (resShopPkt) return PMD.classifyResourceShop(resShopPkt, meaningful, delta);

  var negPkt = exactClass('NegotiationGameService'), healPkt = exactClass('ArmyUnitManagementService');
  var pvpPkt = exactClass('PVPArenaService') || exactClass('PvpArenaService');
  var battlePkt = exactClass('BattlefieldService') || pvpPkt || exactClass('TournamentService');
  if (negPkt || healPkt || battlePkt) {
    var ctx = pvpPkt ? 'pvp' : PMD.getRecentContext(), actPkt = negPkt || healPkt || battlePkt;
    if (ctx === 'pvp') {
      var pvpLbl = healPkt ? 'PvP Aréna: Léčení / oživení jednotek' : (delta > 0 ? 'PvP Aréna: Odměna' : 'PvP Aréna: Výdej v boji');
      return { isPassive: false, category: 'combat', detail: pvpLbl, method: tag(actPkt) };
    }
    var baseLbl = negPkt ? (delta < 0 ? 'Dokoupení tahu ve vyjednávání' : 'Odměna za vyjednávání') : (healPkt ? 'Léčení / oživení jednotek' : (delta > 0 ? 'Odměna z boje' : 'Výdej v boji'));
    var ctxMap = { cb: ['cb', 'CB: '], ge: ['ge', 'Expedice: '], qi: ['qi', 'QI: '], map: ['castle_map', 'Mapa území: '] };
    if (ctx && ctxMap[ctx]) return { isPassive: false, category: ctxMap[ctx][0], detail: ctxMap[ctx][1] + baseLbl, method: tag(actPkt) };
    return { isPassive: false, category: 'combat', detail: baseLbl, method: tag(actPkt) };
  }

  var invPkt = exactClass('InventoryService');
  if (invPkt) return { isPassive: false, category: 'city', detail: 'Inventář: Otevření truhly / použití předmětu', method: tag(invPkt) };

  var shopMap = {
    ExpansionService: 'Zakoupení rozšíření města',
    GreatBuildingsService: 'Velkolepá budova (okamžitá stavba / plánek)',
    BlueprintService: 'Dokoupení plánku Velkolepé budovy',
    AntiquesDealerService: delta === -50 ? 'Starožitník: Výměna nabídky (50 dia)' : 'Starožitník',
    ItemAuctionService: 'Starožitník (aukce)',
    FriendsTavernService: delta === -50 ? 'Krčma přátel: Aktivace 2. bonusu (50 dia)' : 'Krčma přátel (bonus / vylepšení)',
    ResearchService: 'Výzkum technologií',
    CityMapService: delta < 0 ? 'Město: Okamžité dokončení stavby budovy' : 'Stavba / rozšíření ve městě',
    CityReconstructionService: 'Přestavba města',
    BoostService: 'Nákup / aktivace bonusu',
    ItemShopService: 'Herní obchod'
  };
  for (var sKey in shopMap) {
    if (Object.prototype.hasOwnProperty.call(shopMap, sKey) && exactClass(sKey)) {
      return { isPassive: false, category: 'shop', detail: shopMap[sKey], method: tag(exactClass(sKey)) };
    }
  }
  var mTag = tag(meaningful[0]);
  return { isPassive: false, category: 'other', detail: (delta > 0 ? 'Příjem: ' : 'Výdej: ') + mTag, method: mTag };
};


var PMD = globalThis.__PM_DIAMANTY_NS__ || (globalThis.__PM_DIAMANTY_NS__ = {});

PMD.packetQueue = [];
PMD.batchSeenObjs = new Set();
PMD.batchSeenSigs = new Set();
PMD.flushTimer = null;
PMD.stockTriggered = false;
PMD.initialStockChecked = false;
PMD.proxyHooked = false;
PMD.menuHooked = false;
PMD.pendingPassive = null;
PMD.lastCounterDay = 0;

PMD.isDuplicateExternal = function (fresh, delta, newBalance, ts) {
  var top = fresh.transactions && fresh.transactions[0];
  return !!(top && top.category === 'external' && top.delta === delta && top.balanceAfter === newBalance && Math.abs(top.ts - ts) < 15000);
};

PMD.isStalePassiveEcho = function (fresh, candidateBalance, refTs, curWorld, hasStartup) {
  if (!fresh || typeof candidateBalance !== 'number') return false;
  var checkTs = refTs || Date.now();
  var isOtherOpenWorld = Boolean(
    PMD.bridgeActive && !hasStartup && fresh.lastWorld && fresh.lastWorld !== 'mobil' && fresh.lastWorld !== curWorld
  );
  if (
    isOtherOpenWorld &&
    fresh.lastUpdatedTs > 0 &&
    (checkTs - fresh.lastUpdatedTs) < 600000 &&
    typeof document !== 'undefined' &&
    document.hidden
  ) {
    return true;
  }
  var maxAgeMs = hasStartup ? 45000 : 21600000;
  var maxScan = hasStartup ? 15 : 60;
  var txs = Array.isArray(fresh.transactions) ? fresh.transactions : [];
  for (var i = 0; i < txs.length && i < maxScan; i++) {
    var tx = txs[i];
    if (!tx || Math.abs(checkTs - tx.ts) > maxAgeMs) break;
    if (tx.category === 'external') continue;
    if (typeof tx.balanceAfter === 'number') {
      var txBefore = tx.balanceAfter - tx.delta;
      var txMidPickup = (tx.method === 'CityProductionService.pickupAll' && tx.delta > -5) ? (txBefore - 5) : null;
      if (
        candidateBalance === tx.balanceAfter ||
        candidateBalance === txBefore ||
        (txMidPickup !== null && candidateBalance === txMidPickup)
      ) {
        return true;
      }
    }
  }
  return false;
};

PMD.commitActiveBatch = function (newBalance, packets, prePassiveSnapshot) {
  var nowTs = Date.now(), curWorld = PMD.getCurrentWorld();
  return PMD.mutateLedger(function (fresh) {
    if (fresh.knownWorlds.indexOf(curWorld) === -1) fresh.knownWorlds.push(curWorld);
    if (fresh.lastBalance === null) {
      fresh.lastBalance = newBalance; fresh.initialBalance = newBalance;
      fresh.initializedAt = nowTs; fresh.lastUpdatedTs = nowTs; fresh.lastWorld = curWorld;
      return true;
    }
    if (
      prePassiveSnapshot &&
      typeof prePassiveSnapshot.balance === 'number' &&
      fresh.lastBalance !== prePassiveSnapshot.balance &&
      !PMD.isStalePassiveEcho(fresh, prePassiveSnapshot.balance, prePassiveSnapshot.ts, curWorld, Boolean(prePassiveSnapshot.hasStartup))
    ) {
      var extDelta = prePassiveSnapshot.balance - fresh.lastBalance;
      if (extDelta !== 0 && !PMD.isDuplicateExternal(fresh, extDelta, prePassiveSnapshot.balance, prePassiveSnapshot.ts)) {
        var extW = PMD.bridgeActive ? 'mobil' : curWorld;
        fresh.transactions.unshift({
          id: PMD.makeTxId(extW, prePassiveSnapshot.ts, extDelta), ts: prePassiveSnapshot.ts, world: extW,
          delta: extDelta, balanceAfter: prePassiveSnapshot.balance, category: 'external',
          detail: PMD.bridgeActive ? 'Změna mimo prohlížeč (mobilní aplikace)' : 'Změna mimo toto okno (mobil / jiný svět)',
          method: 'StartupService.sync', note: ''
        });
        fresh.lastBalance = prePassiveSnapshot.balance;
      }
    }
    var delta = newBalance - fresh.lastBalance;
    if (delta === 0) return false;
    var info = PMD.classifyBatch(packets, delta), txWorld = info.worldOverride || curWorld;
    fresh.transactions.unshift({
      id: PMD.makeTxId(txWorld, nowTs, delta), ts: nowTs, world: txWorld, delta: delta,
      balanceAfter: newBalance, category: info.category, detail: info.detail, method: info.method, note: ''
    });
    fresh.lastBalance = newBalance; fresh.lastUpdatedTs = nowTs; fresh.lastWorld = curWorld;
    return true;
  });
};

PMD.schedulePassiveCheck = function (newBalance, packets) {
  if (PMD.loadedFromFallbackOnly) return;
  var detectedTs = Date.now(), curWorld = PMD.getCurrentWorld();
  var hasStartup = Array.isArray(packets) && packets.some(function (p) { return p && p.requestClass === 'StartupService'; });
  if (PMD.pendingPassive && PMD.pendingPassive.timer) clearTimeout(PMD.pendingPassive.timer);
  var timer = setTimeout(function () {
    PMD.pendingPassive = null;
    PMD.mutateLedger(function (fresh) {
      if (fresh.knownWorlds.indexOf(curWorld) === -1) fresh.knownWorlds.push(curWorld);
      if (fresh.lastBalance === null) {
        fresh.lastBalance = newBalance; fresh.initialBalance = newBalance;
        fresh.initializedAt = detectedTs; fresh.lastUpdatedTs = detectedTs; fresh.lastWorld = curWorld;
        return true;
      }
      if (fresh.lastUpdatedTs > detectedTs) return false;
      if (PMD.isStalePassiveEcho(fresh, newBalance, detectedTs, curWorld, hasStartup)) return false;
      var delta = newBalance - fresh.lastBalance;
      if (delta === 0 || PMD.isDuplicateExternal(fresh, delta, newBalance, detectedTs)) { fresh.lastBalance = newBalance; return false; }
      var info = PMD.classifyBatch(packets, delta), txWorld = info.worldOverride || (PMD.bridgeActive ? 'mobil' : curWorld);
      fresh.transactions.unshift({
        id: PMD.makeTxId(txWorld, detectedTs, delta), ts: detectedTs, world: txWorld, delta: delta,
        balanceAfter: newBalance, category: 'external', detail: info.detail, method: info.method, note: ''
      });
      fresh.lastBalance = newBalance; fresh.lastUpdatedTs = Date.now(); fresh.lastWorld = txWorld;
      return true;
    });
  }, 650);
  PMD.pendingPassive = { balance: newBalance, ts: detectedTs, hasStartup: hasStartup, timer: timer };
};

PMD.processBatch = function (packets, hadStockSignal) {
  if (packets && packets.length > 0) PMD.updateContextFromBatch(packets);
  var newPremium = PMD.extractPremiumBalance(packets || []);
  if (newPremium === null && hadStockSignal && PMD.ledger.lastBalance === null) {
    newPremium = PMD.readHammerPremium();
  }
  if (newPremium === null) return;
  PMD.initialStockChecked = true;
  var previewDelta = (PMD.ledger.lastBalance !== null) ? (newPremium - PMD.ledger.lastBalance) : 0;
  var previewInfo = PMD.classifyBatch(packets || [], previewDelta);
  if (PMD.ledger.lastBalance === null) { PMD.commitActiveBatch(newPremium, packets || [], null); return; }
  if (previewInfo.isPassive) {
    if (newPremium !== PMD.ledger.lastBalance) PMD.schedulePassiveCheck(newPremium, packets || []);
    return;
  }
  var prePassive = null;
  if (PMD.pendingPassive) {
    clearTimeout(PMD.pendingPassive.timer);
    prePassive = { balance: PMD.pendingPassive.balance, ts: PMD.pendingPassive.ts, hasStartup: Boolean(PMD.pendingPassive.hasStartup) };
    PMD.pendingPassive = null;
  }
  if (newPremium !== PMD.ledger.lastBalance || prePassive) PMD.commitActiveBatch(newPremium, packets || [], prePassive);
};

PMD.scheduleFlush = function () {
  if (PMD.flushTimer) return;
  PMD.flushTimer = setTimeout(function () {
    PMD.flushTimer = null;
    var batch = PMD.packetQueue.splice(0, PMD.packetQueue.length), hadStock = PMD.stockTriggered;
    PMD.stockTriggered = false; PMD.batchSeenObjs.clear(); PMD.batchSeenSigs.clear();
    if (PMD.readyPromise) PMD.readyPromise.then(function () { PMD.processBatch(batch, hadStock); });
    else PMD.processBatch(batch, hadStock);
  }, 60);
};

PMD.enqueuePacket = function (data, postData) {
  if (!data) return;
  if (typeof data === 'string') {
    var tr = data.trim();
    if (tr.charAt(0) !== '{' && tr.charAt(0) !== '[') return;
    try { data = JSON.parse(tr); } catch (e) { return; }
  }
  if (typeof data !== 'object') return;
  if (Array.isArray(data)) { for (var i = 0; i < data.length; i++) PMD.enqueuePacket(data[i], postData); return; }
  if (!data.requestClass || PMD.batchSeenObjs.has(data)) return;
  var sig = data.requestId !== undefined ? (data.requestClass + '#' + (data.requestMethod || '') + '#' + data.requestId) : '';
  if (sig && PMD.batchSeenSigs.has(sig)) return;
  PMD.batchSeenObjs.add(data);
  if (sig) PMD.batchSeenSigs.add(sig);
  PMD.packetQueue.push({ requestClass: data.requestClass, requestMethod: data.requestMethod || '', responseData: data.responseData, postData: postData });
  PMD.scheduleFlush();
};

PMD.syncInitialHammerStock = function () {
  if (PMD.initialStockChecked || PMD.loadedFromFallbackOnly) return;
  var cur = PMD.readHammerPremium();
  if (cur === null) return;
  PMD.initialStockChecked = true;
  var initPkt = [{ requestClass: 'StartupService', requestMethod: 'getData', responseData: {} }];
  if (PMD.ledger.lastBalance === null) PMD.commitActiveBatch(cur, initPkt, null);
  else if (cur !== PMD.ledger.lastBalance && (Date.now() - (PMD.ledger.lastUpdatedTs || 0) > 5000)) PMD.schedulePassiveCheck(cur, initPkt);
};

PMD.installProxyHook = function () {
  if (PMD.proxyHooked) return true;
  if (!globalThis.FH || !FH.proxy || typeof FH.proxy.addHandler !== 'function') return false;
  var onHttp = function (data, postData) { PMD.enqueuePacket(data, postData); };
  var onWs = function (wsData) { PMD.enqueuePacket(wsData, null); };

  FH.proxy.addHandler('all', 'all', onHttp);
  if (typeof FH.proxy.addWsHandler === 'function') {
    if (FH.proxy.addWsHandler.length >= 3) FH.proxy.addWsHandler('all', 'all', onWs);
    else FH.proxy.addWsHandler('all', onWs);
  }
  if (typeof FH.proxy.addRawWsHandler === 'function') FH.proxy.addRawWsHandler(onWs);
  if (typeof FH.proxy.addCustomHandler === 'function') {
    FH.proxy.addCustomHandler('ResourcesUpdated', function () { PMD.stockTriggered = true; PMD.scheduleFlush(); });
  }
  PMD.proxyHooked = true;
  return true;
};

PMD.updateHudCounter = function () {
  var $cnt = globalThis.jQuery ? $('#pm-diamonds-counter') : null;
  if (!$cnt || $cnt.length === 0) return;
  var stats = PMD.getTodayStats(), net = stats.net;
  var text = net > 0 ? (net >= 10000 ? ('+' + (net / 1000).toFixed(1) + 'k') : ('+' + net)) : (net < 0 ? (net <= -10000 ? ((net / 1000).toFixed(1) + 'k') : String(net)) : '0');
  $cnt.text(text).removeClass('pm-cnt-pos pm-cnt-neg');
  if (net > 0) $cnt.addClass('pm-cnt-pos');
  else if (net < 0) $cnt.addClass('pm-cnt-neg');
  var balText = PMD.ledger.lastBalance !== null ? PMD.formatNum(PMD.ledger.lastBalance) : '—';
  $('#pmDiamonds-Btn').attr('data-pmd-summary', 'Stav: ' + balText + ' | Dnes: +' + stats.income + ' / -' + stats.expense);
  PMD.lastCounterDay = PMD.getStartOfDayTs();
};

PMD.registerMenuButton = function () {
  if (PMD.menuHooked) return true;
  if (!globalThis.FH || !FH.menu || !globalThis.jQuery) return false;
  var origBuild = FH.menu.BuildItemsData;
  FH.menu.BuildItemsData = function () {
    var list = typeof origBuild === 'function' ? origBuild.apply(this, arguments) : [];
    if (!list.some(function (x) { return x && x.id === 'pmDiamonds'; })) {
      list.push({ id: 'pmDiamonds', title: 'PM Diamanty (Pokladna)', description: 'Společná evidence příjmů a výdajů diamantů ze všech světů. Odznáček ukazuje dnešní bilanci.' });
    }
    return list;
  };
  FH.menu.ItemsData = FH.menu.BuildItemsData();
  FH.menu.pmDiamonds_Btn = function () {
    var btn = FH.menu.MakeButton('pmDiamonds');
    var $icon = $('<span class="pm-dia-btn-icon" />').on('click', function () { if (typeof PMD.toggleBox === 'function') PMD.toggleBox(); });
    btn.append($icon, $('<span id="pm-diamonds-counter" class="hud-counter">0</span>'));
    setTimeout(function () { PMD.updateHudCounter(); }, 0);
    return btn;
  };
  var hiddenRaw = (FH.Storage && typeof FH.Storage.getItem === 'function') ? FH.Storage.getItem('MenuHiddenItems') : null;
  var hiddenArr = [];
  if (hiddenRaw) { try { hiddenArr = JSON.parse(hiddenRaw) || []; } catch (e) { hiddenArr = []; } }
  if (Array.isArray(FH.menu.Items) && FH.menu.Items.indexOf('pmDiamonds') === -1 && hiddenArr.indexOf('pmDiamonds') === -1) FH.menu.Items.unshift('pmDiamonds');
  window.addEventListener('forgehammer#menu_loaded', function () { PMD.updateHudCounter(); });
  if (($('#forgehammer-hud-slider').length > 0 || $('#menu_boxBody').length > 0) && $('#pmDiamonds-Btn').length === 0) {
    if (hiddenArr.indexOf('pmDiamonds') === -1 && typeof FH.menu.SwitchMenu === 'function') {
      FH.menu.SwitchMenu((FH.Main && FH.Main.SelectedMenu) ? FH.Main.SelectedMenu : (FH.menu.selectedMenu || 'RightBar'));
    }
  }
  PMD.menuHooked = true;
  PMD.updateHudCounter();
  return true;
};

PMD.boot = function () {
  PMD.injectStyles();
  PMD.readyPromise = PMD.initStorage();
  PMD.writeChain = PMD.readyPromise.catch(function () {});
  PMD.readyPromise.then(function () {
    PMD.syncInitialHammerStock();
    setTimeout(function () { PMD.syncInitialHammerStock(); }, 1800);
  });
  window.addEventListener('forgehammer#loaded', function () {
    if (PMD.readyPromise) PMD.readyPromise.then(function () { PMD.syncInitialHammerStock(); });
  });
  if (!PMD.installProxyHook() || !PMD.registerMenuButton()) {
    var attempts = 0;
    var timer = setInterval(function () {
      attempts++;
      if ((PMD.installProxyHook() && PMD.registerMenuButton()) || attempts > 80) clearInterval(timer);
    }, 250);
  }
  setInterval(function () {
    if (!PMD.initialStockChecked && PMD.isReady) PMD.syncInitialHammerStock();
    if (PMD.getStartOfDayTs() !== PMD.lastCounterDay) {
      PMD.updateHudCounter();
      if (typeof PMD.refreshBoxIfOpen === 'function') PMD.refreshBoxIfOpen();
    }
  }, 15000);
};

PMD.boot();


var PMD = globalThis.__PM_DIAMANTY_NS__ || (globalThis.__PM_DIAMANTY_NS__ = {});

PMD.rowLimit = 300;
PMD.editingCatTxId = null;
PMD.editingWorldTxId = null;

PMD.escHtml = function (val) {
  if (val === null || val === undefined) return '';
  return String(val)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
};

PMD.buildHistoryTableHtml = function (list) {
  if (list.length === 0) {
    return '<div class="pmd-table-wrap" style="padding:24px;text-align:center;color:#94a3b8;">Žádné diamantové pohyby pro zvolený filtr. Jakmile ve hře získáš nebo utratíš diamanty, záznam se sem okamžitě připíše.</div>';
  }
  var max = Math.min(list.length, PMD.rowLimit), rows = [];
  for (var i = 0; i < max; i++) {
    var tx = list[i], cat = PMD.CATEGORY_MAP[tx.category] || PMD.CATEGORY_MAP.other;
    var dCls = tx.delta > 0 ? 'pmd-pos' : 'pmd-neg';
    var actLbl = PMD.getTxActionLabel(tx);
    var noteHtml = tx.note ? (' <span style="color:#fde047;">[' + PMD.escHtml(tx.note) + ']</span>') : '';
    var methodTip = 'Kliknutím vyfiltruješ jen tuto akci' + (tx.method ? (' • Služba FoE: ' + tx.method) : '');
    var catCell = '';
    if (PMD.editingCatTxId === tx.id) {
      var opts = PMD.CATEGORIES.map(function (c) {
        return '<option value="' + c.id + '"' + (c.id === tx.category ? ' selected' : '') + '>' + PMD.escHtml(c.short) + '</option>';
      }).join('');
      catCell = '<select class="pmd-select pmd-inline-cat" style="padding:1px 4px;font-size:11px;">' + opts + '</select>';
    } else {
      catCell = '<span class="pmd-cat-badge pmd-change-cat" style="cursor:pointer;" title="Kliknutím změníš kategorii (u MOBIL záznamu se automaticky nastaví i aktuální svět)"><span class="pmd-cat-dot" style="background:' + cat.color + ';"></span>' + PMD.escHtml(cat.short) + '</span>';
    }
    var worldCell = '';
    if (PMD.editingWorldTxId === tx.id) {
      var wList = PMD.getAllSelectableWorlds();
      if (wList.indexOf('mobil') === -1) wList.push('mobil');
      var wOpts = wList.map(function (w) {
        return '<option value="' + PMD.escHtml(w) + '"' + (w === tx.world ? ' selected' : '') + '>' + PMD.escHtml(w.toUpperCase()) + '</option>';
      }).join('');
      worldCell = '<select class="pmd-select pmd-inline-world" style="padding:1px 4px;font-size:11px;">' + wOpts + '</select>';
    } else {
      worldCell = '<span class="pmd-world-badge pmd-change-world" style="cursor:pointer;" title="Kliknutím změníš svět záznamu (např. MOBIL → CZ8)">' + PMD.escHtml(tx.world || '—') + '</span>';
    }
    rows.push(
      '<tr data-txid="' + PMD.escHtml(tx.id) + '">' +
      '<td style="white-space:nowrap;color:#cbd5e1;">' + PMD.formatDateTime(tx.ts) + '</td>' +
      '<td>' + worldCell + '</td>' +
      '<td>' + catCell + '</td>' +
      '<td><span class="pmd-detail-link pmd-jump-action" data-action="' + PMD.escHtml(actLbl) + '" title="' + PMD.escHtml(methodTip) + '">' + PMD.escHtml(actLbl) + '</span>' + noteHtml + '</td>' +
      '<td class="pmd-num ' + dCls + '" style="font-weight:700;">' + PMD.formatSigned(tx.delta) + '</td>' +
      '<td class="pmd-num pmd-muted">' + (tx.balanceAfter !== null ? PMD.formatNum(tx.balanceAfter) : '—') + '</td>' +
      '<td style="white-space:nowrap;text-align:right;">' +
        '<button type="button" class="pmd-icon-btn pmd-edit-note" title="Upravit poznámku">✏️</button>' +
        '<button type="button" class="pmd-icon-btn pmd-del-tx" title="Smazat záznam">🗑️</button>' +
      '</td></tr>'
    );
  }
  var moreBtn = list.length > max
    ? '<div style="padding:8px;text-align:center;"><button type="button" class="pmd-pill" id="pmd-load-more">Zobrazit další (' + (list.length - max) + ' zbývá)</button></div>'
    : '';
  return '<div class="pmd-table-wrap"><table class="pmd-table"><thead><tr><th>Datum a čas</th><th>Svět</th><th>Kategorie</th><th>Detail akce</th><th class="pmd-num">Změna</th><th class="pmd-num">Zůstatek</th><th></th></tr></thead><tbody>' + rows.join('') + '</tbody></table>' + moreBtn + '</div>';
};

PMD.buildActionsTableHtml = function (summary) {
  var list = summary.byAction || [];
  if (list.length === 0) return '<div class="pmd-table-wrap" style="padding:24px;text-align:center;color:#94a3b8;">V tomto období zatím nejsou žádná data podle akcí.</div>';
  var maxVolume = 1;
  for (var i = 0; i < list.length; i++) {
    var vol = list[i].income + list[i].expense;
    if (vol > maxVolume) maxVolume = vol;
  }
  var rows = list.map(function (item) {
    var cat = PMD.CATEGORY_MAP[item.category] || PMD.CATEGORY_MAP.other;
    var pct = Math.max(4, Math.round(((item.income + item.expense) / maxVolume) * 100));
    var nCls = item.net > 0 ? 'pmd-pos' : (item.net < 0 ? 'pmd-neg' : '');
    return '<tr class="pmd-jump-action" data-action="' + PMD.escHtml(item.detail) + '" data-cat="' + PMD.escHtml(item.category) + '" style="cursor:pointer;" title="Kliknutím vyfiltruješ v Historii pouze tuto konkrétní akci">' +
      '<td><span class="pmd-cat-badge"><span class="pmd-cat-dot" style="background:' + cat.color + ';"></span>' + PMD.escHtml(cat.short) + '</span></td>' +
      '<td><b>' + PMD.escHtml(item.detail) + '</b></td>' +
      '<td><span class="pmd-bar-track"><span class="pmd-bar-fill" style="width:' + pct + '%;background:' + cat.color + ';"></span></span></td>' +
      '<td class="pmd-num">' + item.count + '×</td>' +
      '<td class="pmd-num pmd-pos">+' + PMD.formatNum(item.income) + '</td>' +
      '<td class="pmd-num pmd-neg">-' + PMD.formatNum(item.expense) + '</td>' +
      '<td class="pmd-num ' + nCls + '" style="font-weight:700;">' + PMD.formatSigned(item.net) + '</td></tr>';
  });
  return '<div class="pmd-table-wrap"><table class="pmd-table"><thead><tr><th>Kategorie</th><th>Konkrétní akce / zdroj</th><th>Objem</th><th class="pmd-num">Počet</th><th class="pmd-num">Příjem</th><th class="pmd-num">Výdej</th><th class="pmd-num">Čistá bilance</th></tr></thead><tbody>' + rows.join('') + '</tbody></table></div>';
};

PMD.buildCategoriesTableHtml = function (summary) {
  var list = summary.byCategory;
  if (list.length === 0) return '<div class="pmd-table-wrap" style="padding:24px;text-align:center;color:#94a3b8;">V tomto období zatím nejsou žádná data.</div>';
  var maxVolume = 1;
  for (var i = 0; i < list.length; i++) {
    var vol = list[i].income + list[i].expense;
    if (vol > maxVolume) maxVolume = vol;
  }
  var rows = list.map(function (item) {
    var cat = PMD.CATEGORY_MAP[item.id] || PMD.CATEGORY_MAP.other;
    var pct = Math.max(4, Math.round(((item.income + item.expense) / maxVolume) * 100));
    var nCls = item.net > 0 ? 'pmd-pos' : (item.net < 0 ? 'pmd-neg' : '');
    return '<tr class="pmd-jump-cat" data-cat="' + PMD.escHtml(item.id) + '" style="cursor:pointer;" title="Kliknutím vyfiltruješ historii této kategorie">' +
      '<td><span class="pmd-cat-badge"><span class="pmd-cat-dot" style="background:' + cat.color + ';"></span><b>' + PMD.escHtml(cat.label) + '</b></span></td>' +
      '<td><span class="pmd-bar-track"><span class="pmd-bar-fill" style="width:' + pct + '%;background:' + cat.color + ';"></span></span></td>' +
      '<td class="pmd-num">' + item.count + '×</td>' +
      '<td class="pmd-num pmd-pos">+' + PMD.formatNum(item.income) + '</td>' +
      '<td class="pmd-num pmd-neg">-' + PMD.formatNum(item.expense) + '</td>' +
      '<td class="pmd-num ' + nCls + '" style="font-weight:700;">' + PMD.formatSigned(item.net) + '</td></tr>';
  });
  return '<div class="pmd-table-wrap"><table class="pmd-table"><thead><tr><th>Kategorie</th><th>Objem</th><th class="pmd-num">Počet</th><th class="pmd-num">Příjem</th><th class="pmd-num">Výdej</th><th class="pmd-num">Čistá bilance</th></tr></thead><tbody>' + rows.join('') + '</tbody></table></div>';
};

PMD.buildWorldsTableHtml = function (summary) {
  var list = summary.byWorld;
  if (list.length === 0) return '<div class="pmd-table-wrap" style="padding:24px;text-align:center;color:#94a3b8;">V tomto období zatím nejsou žádná data po světech.</div>';
  var mainW = PMD.getMainWorldCode();
  var rows = list.map(function (w) {
    var nCls = w.net > 0 ? 'pmd-pos' : (w.net < 0 ? 'pmd-neg' : '');
    var label = w.world === 'mobil'
      ? 'MOBIL (mimo prohlížeč)'
      : (w.world === mainW ? (w.world.toUpperCase() + ' ⭐ (Hlavní)') : w.world.toUpperCase());
    return '<tr class="pmd-jump-world" data-world="' + PMD.escHtml(w.world) + '" style="cursor:pointer;" title="Kliknutím zobrazíš pohyby tohoto světa">' +
      '<td><span class="pmd-world-badge">' + PMD.escHtml(label) + '</span></td>' +
      '<td class="pmd-num">' + w.count + '×</td>' +
      '<td class="pmd-num pmd-pos">+' + PMD.formatNum(w.income) + '</td>' +
      '<td class="pmd-num pmd-neg">-' + PMD.formatNum(w.expense) + '</td>' +
      '<td class="pmd-num ' + nCls + '" style="font-weight:700;">' + PMD.formatSigned(w.net) + '</td></tr>';
  });
  return '<div class="pmd-table-wrap"><table class="pmd-table"><thead><tr><th>Svět</th><th class="pmd-num">Počet akcí</th><th class="pmd-num">Příjem</th><th class="pmd-num">Výdej</th><th class="pmd-num">Čistá bilance</th></tr></thead><tbody>' + rows.join('') + '</tbody></table></div>';
};

PMD.downloadBlob = function (blob, filename) {
  if (globalThis.FH && FH.Main && typeof FH.Main.ExportFile === 'function') {
    FH.Main.ExportFile(blob, filename);
    return;
  }
  var url = URL.createObjectURL(blob), a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click();
  setTimeout(function () { a.remove(); URL.revokeObjectURL(url); }, 500);
};

PMD.exportCsv = function () {
  var list = PMD.getFilteredTransactions();
  var lines = ['Datum a cas;Svet;Kategorie;Detail;Poznamka;Zmena;Zustatek;Sluzba FoE'];
  var cleanCell = function (s) { return '"' + String(s || '').replace(/"/g, '""') + '"'; };
  for (var i = 0; i < list.length; i++) {
    var tx = list[i], cat = PMD.CATEGORY_MAP[tx.category] || PMD.CATEGORY_MAP.other;
    lines.push([cleanCell(PMD.formatDateTime(tx.ts)), cleanCell((tx.world || '').toUpperCase()), cleanCell(cat.label), cleanCell(tx.detail), cleanCell(tx.note), tx.delta, tx.balanceAfter !== null ? tx.balanceAfter : '', cleanCell(tx.method)].join(';'));
  }
  PMD.downloadBlob(new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' }), 'pm-diamanty-' + PMD.toDateInputStr(Date.now()) + '.csv');
};

PMD.exportJson = function () {
  PMD.downloadBlob(new Blob([JSON.stringify(PMD.ledger, null, 2)], { type: 'application/json;charset=utf-8' }), 'pm-diamanty-zaloha-' + PMD.toDateInputStr(Date.now()) + '.json');
};

PMD.importJsonFile = function (file) {
  if (!file) return;
  var reader = new FileReader();
  reader.onload = function (evt) {
    try {
      var incoming = PMD.normalizeLedger(JSON.parse(evt.target.result));
      PMD.mutateLedger(function (fresh) {
        var existingIds = new Set(fresh.transactions.map(function (t) { return t.id; })), added = 0;
        for (var i = 0; i < incoming.transactions.length; i++) {
          var tx = incoming.transactions[i];
          if (!existingIds.has(tx.id)) { fresh.transactions.push(tx); existingIds.add(tx.id); added++; }
        }
        for (var w = 0; w < incoming.knownWorlds.length; w++) {
          if (fresh.knownWorlds.indexOf(incoming.knownWorlds[w]) === -1) fresh.knownWorlds.push(incoming.knownWorlds[w]);
        }
        if (fresh.lastBalance === null && incoming.lastBalance !== null) fresh.lastBalance = incoming.lastBalance;
        alert('Import dokončen. Přidáno nových záznamů: ' + added);
        return true;
      });
    } catch (e) { alert('Soubor se nepodařilo načíst — neplatný JSON formát.'); }
  };
  reader.readAsText(file, 'UTF-8');
};


var PMD = globalThis.__PM_DIAMANTY_NS__ || (globalThis.__PM_DIAMANTY_NS__ = {});

PMD.toggleBox = function () {
  if (!globalThis.jQuery) return;
  if ($('#PmDiamondsBox').length > 0) {
    if (globalThis.FH && FH.HTML && typeof FH.HTML.CloseOpenBox === 'function') FH.HTML.CloseOpenBox('PmDiamondsBox');
    else $('#PmDiamondsBox').remove();
    return;
  }
  PMD.openBox();
};

PMD.openBox = function () {
  if (!globalThis.FH || !FH.HTML || typeof FH.HTML.Box !== 'function') return;
  PMD.rowLimit = 300;
  PMD.editingCatTxId = null;
  PMD.editingWorldTxId = null;
  if (!PMD.uiState.dateFrom) PMD.uiState.dateFrom = PMD.toDateInputStr(Date.now() - 10 * 86400000);
  if (!PMD.uiState.dateTo) PMD.uiState.dateTo = PMD.toDateInputStr(Date.now());
  if ($('#PmDiamondsBox').length < 1) {
    FH.HTML.Box({
      id: 'PmDiamondsBox',
      title: 'PM Diamanty — Společná pokladna účtu',
      auto_close: true,
      dragdrop: true,
      saveCords: true
    });
  }
  PMD.buildBoxSkeleton();
  PMD.renderDynamicSections();
};

PMD.refreshBoxIfOpen = function () {
  if (!globalThis.jQuery || $('#PmDiamondsBoxBody').length === 0) return;
  PMD.syncWorldSelectOptions();
  PMD.renderDynamicSections();
};

PMD.getAllSelectableWorlds = function () {
  var setObj = {}, cur = PMD.getCurrentWorld();
  if (cur) setObj[cur] = true;
  var known = (PMD.ledger && Array.isArray(PMD.ledger.knownWorlds)) ? PMD.ledger.knownWorlds : [];
  for (var i = 0; i < known.length; i++) if (known[i]) setObj[known[i]] = true;
  var txs = (PMD.ledger && Array.isArray(PMD.ledger.transactions)) ? PMD.ledger.transactions : [];
  for (var j = 0; j < txs.length; j++) if (txs[j].world) setObj[txs[j].world] = true;
  return Object.keys(setObj).sort();
};

PMD.syncWorldSelectOptions = function () {
  var $sel = $('#pmd-world-select');
  if ($sel.length === 0) return;
  var worlds = PMD.getAllSelectableWorlds(), currentVal = PMD.uiState.world;
  var mainW = PMD.getMainWorldCode();
  var realWorlds = worlds.filter(function (w) { return w !== 'mobil'; });
  var html = ['<option value="all">🌍 Všechny světy (' + worlds.length + ')</option>'];
  if (realWorlds.length >= 2) {
    html.push('<option value="main_h"' + (currentVal === 'main_h' ? ' selected' : '') + '>⭐ Hlavní svět (' + mainW.toUpperCase() + ')</option>');
    html.push('<option value="farms"' + (currentVal === 'farms' ? ' selected' : '') + '>🌾 Farma (světy mimo ' + mainW.toUpperCase() + ')</option>');
  }
  for (var i = 0; i < worlds.length; i++) {
    var w = worlds[i];
    var label = w === 'mobil'
      ? '📱 MOBIL (mimo prohlížeč)'
      : ('🌍 ' + w.toUpperCase() + (w === mainW ? ' ⭐' : ''));
    html.push('<option value="' + PMD.escHtml(w) + '"' + (currentVal === w ? ' selected' : '') + '>' + PMD.escHtml(label) + '</option>');
  }
  $sel.html(html.join(''));
};

PMD.buildBoxSkeleton = function () {
  var s = PMD.uiState;
  var periods = [
    { id: 'today', label: 'Dnes' }, { id: 'yesterday', label: 'Včera' },
    { id: '7d', label: '7 dní' }, { id: 'cb11d', label: 'CB kolo (11 dní)' },
    { id: 'month', label: 'Tento měsíc' }, { id: 'all', label: 'Vše' }, { id: 'custom', label: 'Od–Do' }
  ];
  var periodBtns = periods.map(function (p) {
    return '<button type="button" class="pmd-pill pmd-period-btn' + (s.period === p.id ? ' active' : '') + '" data-period="' + p.id + '">' + p.label + '</button>';
  }).join('');
  var catOptions = ['<option value="all">🗂️ Všechny kategorie</option>'];
  for (var i = 0; i < PMD.CATEGORIES.length; i++) {
    var c = PMD.CATEGORIES[i];
    catOptions.push('<option value="' + c.id + '"' + (s.category === c.id ? ' selected' : '') + '>' + PMD.escHtml(c.label) + '</option>');
  }
  var html = [
    '<div id="pmd-kpi-area"></div>',
    '<div class="pmd-filter-box">',
    '  <div class="pmd-filter-row">',
    periodBtns,
    '    <span id="pmd-custom-dates" style="' + (s.period === 'custom' ? 'display:inline-flex;' : 'display:none;') + 'gap:4px;align-items:center;">',
    '      <input type="date" id="pmd-date-from" class="pmd-input" value="' + PMD.escHtml(s.dateFrom) + '" />',
    '      <span>–</span>',
    '      <input type="date" id="pmd-date-to" class="pmd-input" value="' + PMD.escHtml(s.dateTo) + '" />',
    '    </span>',
    '    <span id="pmd-action-chip-wrap"></span>',
    '  </div>',
    '  <div class="pmd-filter-row">',
    '    <select id="pmd-world-select" class="pmd-select"></select>',
    '    <select id="pmd-dir-select" class="pmd-select">',
    '      <option value="all"' + (s.direction === 'all' ? ' selected' : '') + '>⇅ Příjem i výdej</option>',
    '      <option value="in"' + (s.direction === 'in' ? ' selected' : '') + '>➕ Jen příjem (+)</option>',
    '      <option value="out"' + (s.direction === 'out' ? ' selected' : '') + '>➖ Jen výdej (-)</option>',
    '    </select>',
    '    <select id="pmd-cat-select" class="pmd-select">' + catOptions.join('') + '</select>',
    '    <input type="text" id="pmd-search-input" class="pmd-input" style="flex:1;min-width:120px;" placeholder="Hledat akci / budovu / poznámku..." value="' + PMD.escHtml(s.search) + '" />',
    '    <label style="display:inline-flex;align-items:center;gap:4px;cursor:pointer;font-size:11.5px;color:#cbd5e1;" title="Zahrnout do bilance a filtrů i změny z mobilní aplikace">',
    '      <input type="checkbox" id="pmd-inc-ext"' + (s.includeExternal ? ' checked' : '') + ' /> Mobil',
    '    </label>',
    '    <label style="display:inline-flex;align-items:center;gap:4px;cursor:pointer;font-size:11.5px;color:#cbd5e1;" title="Zahrnout do bilance a filtrů i diamanty koupené za reálné peníze">',
    '      <input type="checkbox" id="pmd-inc-purch"' + (s.includePurchases ? ' checked' : '') + ' /> Nákupy',
    '    </label>',
    '  </div>',
    '</div>',
    '<div id="pmd-manual-area"></div>',
    '<div id="pmd-content-area"></div>',
    '<div class="pmd-footer">',
    '  <span id="pmd-sync-label"></span>',
    '  <div class="pmd-footer-btns">',
    '    <button type="button" class="pmd-pill" id="pmd-btn-csv">📥 Export CSV</button>',
    '    <button type="button" class="pmd-pill" id="pmd-btn-json-out">💾 Záloha JSON</button>',
    '    <button type="button" class="pmd-pill" id="pmd-btn-json-in">📂 Import JSON</button>',
    '    <input type="file" id="pmd-file-import" accept=".json,application/json" style="display:none;" />',
    '    <button type="button" class="pmd-pill" id="pmd-btn-clear" style="border-color:rgba(248,113,113,0.4);color:#fca5a5;">🧹 Reset</button>',
    '  </div>',
    '</div>'
  ].join('');
  $('#PmDiamondsBoxBody').html(html);
  PMD.syncWorldSelectOptions();
  PMD.bindBoxEvents();
  PMD.renderManualForm();
};

PMD.renderManualForm = function () {
  var $area = $('#pmd-manual-area');
  if ($area.length === 0) return;
  if (!PMD.uiState.showManualForm) { $area.empty(); return; }
  var catOpts = PMD.CATEGORIES.map(function (c) {
    return '<option value="' + c.id + '"' + (c.id === 'manual' ? ' selected' : '') + '>' + PMD.escHtml(c.label) + '</option>';
  }).join('');
  $area.html([
    '<div class="pmd-manual-bar">',
    '  <b style="color:#fde047;">Ruční záznam:</b>',
    '  <input type="number" id="pmd-man-delta" class="pmd-input" style="width:90px;" placeholder="+50 / -50" step="1" />',
    '  <select id="pmd-man-cat" class="pmd-select">' + catOpts + '</select>',
    '  <input type="text" id="pmd-man-detail" class="pmd-input" style="flex:1;min-width:160px;" placeholder="Popis (např. CB Obchod / Korekce)" />',
    '  <button type="button" class="pmd-pill active" id="pmd-man-save">Uložit</button>',
    '  <button type="button" class="pmd-pill" id="pmd-man-cancel">Zrušit</button>',
    '</div>'
  ].join(''));
};

PMD.renderDynamicSections = function () {
  var filtered = PMD.getFilteredTransactions();
  var summary = PMD.computeSummary(filtered);
  var today = PMD.getTodayStats();
  var bal = PMD.ledger.lastBalance;
  var syncInfo = PMD.bridgeActive
    ? ('🟢 Společná pokladna všech světů • Aktuální svět: ' + PMD.getCurrentWorld().toUpperCase())
    : ('🟡 Lokální režim světa ' + PMD.getCurrentWorld().toUpperCase());
  $('#pmd-sync-label').text(syncInfo + ' • v' + PMD.VERSION + ' • © 2026 Created by Pavel Mareš');

  var actF = (PMD.uiState.actionFilter || '').trim();
  var $chipWrap = $('#pmd-action-chip-wrap');
  if ($chipWrap.length > 0) {
    $chipWrap.html(actF
      ? ('<span class="pmd-action-filter-chip">🔍 Akce: ' + PMD.escHtml(actF) + '<button type="button" class="pmd-action-filter-x" id="pmd-clear-action" title="Zrušit filtr akce">✖</button></span>')
      : '');
  }

  var netCls = summary.net > 0 ? 'pmd-pos' : (summary.net < 0 ? 'pmd-neg' : '');
  var kpiHtml = [
    '<div class="pmd-kpi-grid">',
    '  <div class="pmd-kpi-card"><span class="pmd-kpi-label">Aktuální stav účtu</span><span class="pmd-kpi-val pmd-cyan">' + PMD.formatNum(bal) + ' 💎</span><span class="pmd-kpi-sub">Dnes celkem: <b>' + PMD.formatSigned(today.net) + '</b> dia</span></div>',
    '  <div class="pmd-kpi-card"><span class="pmd-kpi-label">Příjem (filtr)</span><span class="pmd-kpi-val pmd-pos">+' + PMD.formatNum(summary.income) + '</span><span class="pmd-kpi-sub">' + summary.inCount + '× příjmová akce</span></div>',
    '  <div class="pmd-kpi-card"><span class="pmd-kpi-label">Výdej (filtr)</span><span class="pmd-kpi-val pmd-neg">-' + PMD.formatNum(summary.expense) + '</span><span class="pmd-kpi-sub">' + summary.outCount + '× výdajová akce</span></div>',
    '  <div class="pmd-kpi-card"><span class="pmd-kpi-label">Čistá bilance (filtr)</span><span class="pmd-kpi-val ' + netCls + '">' + PMD.formatSigned(summary.net) + '</span><span class="pmd-kpi-sub">Celkem ' + summary.totalCount + ' záznamů</span></div>',
    '</div>'
  ].join('');
  $('#pmd-kpi-area').html(kpiHtml);

  var tab = PMD.uiState.activeTab;
  var tabsHtml = [
    '<div class="pmd-tabs-bar">',
    '  <div class="pmd-tabs-left">',
    '    <button type="button" class="pmd-tab-btn' + (tab === 'history' ? ' active' : '') + '" data-tab="history">📜 Historie (' + filtered.length + ')</button>',
    '    <button type="button" class="pmd-tab-btn' + (tab === 'actions' ? ' active' : '') + '" data-tab="actions">🔍 Podle akce (' + summary.byAction.length + ')</button>',
    '    <button type="button" class="pmd-tab-btn' + (tab === 'categories' ? ' active' : '') + '" data-tab="categories">📊 Podle kategorií (' + summary.byCategory.length + ')</button>',
    '    <button type="button" class="pmd-tab-btn' + (tab === 'worlds' ? ' active' : '') + '" data-tab="worlds">🌍 Podle světů (' + summary.byWorld.length + ')</button>',
    '  </div>',
    '  <div><button type="button" class="pmd-pill" id="pmd-btn-toggle-manual">➕ Ruční zápis</button></div>',
    '</div>'
  ].join('');
  var bodyHtml = tab === 'actions'
    ? PMD.buildActionsTableHtml(summary)
    : (tab === 'categories'
      ? PMD.buildCategoriesTableHtml(summary)
      : (tab === 'worlds' ? PMD.buildWorldsTableHtml(summary) : PMD.buildHistoryTableHtml(filtered)));
  $('#pmd-content-area').html(tabsHtml + bodyHtml);
};

PMD.bindBoxEvents = function () {
  var $box = $('#PmDiamondsBoxBody');
  $box.off('.pmd');
  $box.on('click.pmd', '.pmd-period-btn', function () {
    var p = $(this).data('period');
    PMD.uiState.period = p; PMD.rowLimit = 300; PMD.saveUiPrefs();
    $box.find('.pmd-period-btn').removeClass('active'); $(this).addClass('active');
    $('#pmd-custom-dates').css('display', p === 'custom' ? 'inline-flex' : 'none');
    PMD.renderDynamicSections();
  });
  $box.on('change.pmd', '#pmd-date-from, #pmd-date-to', function () {
    PMD.uiState.dateFrom = $('#pmd-date-from').val() || '';
    PMD.uiState.dateTo = $('#pmd-date-to').val() || '';
    PMD.renderDynamicSections();
  });
  $box.on('change.pmd', '#pmd-world-select', function () { PMD.uiState.world = $(this).val(); PMD.rowLimit = 300; PMD.renderDynamicSections(); });
  $box.on('change.pmd', '#pmd-dir-select', function () { PMD.uiState.direction = $(this).val(); PMD.rowLimit = 300; PMD.renderDynamicSections(); });
  $box.on('change.pmd', '#pmd-cat-select', function () {
    PMD.uiState.category = $(this).val();
    PMD.uiState.actionFilter = '';
    PMD.rowLimit = 300;
    PMD.renderDynamicSections();
  });
  $box.on('input.pmd', '#pmd-search-input', function () { PMD.uiState.search = $(this).val(); PMD.rowLimit = 300; PMD.renderDynamicSections(); });
  $box.on('change.pmd', '#pmd-inc-ext', function () {
    PMD.uiState.includeExternal = $(this).prop('checked');
    PMD.saveUiPrefs(); PMD.updateHudCounter(); PMD.renderDynamicSections();
  });
  $box.on('change.pmd', '#pmd-inc-purch', function () {
    PMD.uiState.includePurchases = $(this).prop('checked');
    PMD.saveUiPrefs(); PMD.updateHudCounter(); PMD.renderDynamicSections();
  });
  $box.on('click.pmd', '.pmd-tab-btn', function () { PMD.uiState.activeTab = $(this).data('tab'); PMD.renderDynamicSections(); });
  $box.on('click.pmd', '#pmd-load-more', function () { PMD.rowLimit += 300; PMD.renderDynamicSections(); });
  $box.on('click.pmd', '.pmd-jump-cat', function () {
    var catId = $(this).data('cat');
    PMD.uiState.category = catId;
    PMD.uiState.actionFilter = '';
    PMD.uiState.activeTab = 'history';
    $('#pmd-cat-select').val(catId);
    PMD.renderDynamicSections();
  });
  $box.on('click.pmd', '.pmd-jump-action', function () {
    var act = String($(this).attr('data-action') || '');
    var catId = String($(this).attr('data-cat') || '');
    if (!act) return;
    PMD.uiState.actionFilter = (PMD.uiState.actionFilter === act && PMD.uiState.activeTab === 'history') ? '' : act;
    if (catId && PMD.CATEGORY_MAP[catId]) {
      PMD.uiState.category = catId;
      $('#pmd-cat-select').val(catId);
    }
    PMD.uiState.activeTab = 'history';
    PMD.rowLimit = 300;
    PMD.renderDynamicSections();
  });
  $box.on('click.pmd', '#pmd-clear-action', function () {
    PMD.uiState.actionFilter = '';
    PMD.rowLimit = 300;
    PMD.renderDynamicSections();
  });
  $box.on('click.pmd', '.pmd-jump-world', function () {
    var wId = $(this).data('world');
    if (!wId) return;
    PMD.uiState.world = wId;
    PMD.uiState.activeTab = 'history';
    $('#pmd-world-select').val(wId);
    PMD.renderDynamicSections();
  });
  $box.on('click.pmd', '.pmd-change-cat', function () {
    PMD.editingWorldTxId = null;
    PMD.editingCatTxId = $(this).closest('tr').data('txid');
    PMD.renderDynamicSections();
    setTimeout(function () { $('#PmDiamondsBoxBody .pmd-inline-cat').trigger('focus'); }, 0);
  });
  $box.on('change.pmd', '.pmd-inline-cat', function () {
    var txId = $(this).closest('tr').data('txid'), newCat = $(this).val();
    PMD.editingCatTxId = null;
    var curWorld = PMD.getCurrentWorld();
    PMD.mutateLedger(function (fresh) {
      var target = fresh.transactions.find(function (t) { return t.id === txId; });
      if (!target || !PMD.CATEGORY_MAP[newCat]) return false;
      var wasExt = (target.category === 'external' || target.world === 'mobil');
      target.category = newCat;
      target.catLocked = true;
      if (wasExt && newCat !== 'external') {
        if (target.world === 'mobil' && curWorld) target.world = curWorld;
        if (!target.detail || /^Změna mimo (prohlížeč|toto okno)/i.test(target.detail)) {
          if (newCat === 'event') target.detail = target.delta < 0 ? 'Herní událost (Event): Nákup v eventu' : 'Herní událost (Event): Zisk diamantů';
          else if (newCat === 'cb') target.detail = target.delta < 0 ? 'CB: Výdej v Cechovních bitvách' : 'CB: Odměna za boj';
          else if (newCat === 'purchase') target.detail = 'Nákup diamantů za peníze';
          else target.detail = PMD.CATEGORY_MAP[newCat].label;
        }
      }
      return true;
    });
  });
  $box.on('blur.pmd', '.pmd-inline-cat', function () {
    if (PMD.editingCatTxId !== null) { PMD.editingCatTxId = null; PMD.renderDynamicSections(); }
  });
  $box.on('click.pmd', '.pmd-change-world', function () {
    PMD.editingCatTxId = null;
    PMD.editingWorldTxId = $(this).closest('tr').data('txid');
    PMD.renderDynamicSections();
    setTimeout(function () { $('#PmDiamondsBoxBody .pmd-inline-world').trigger('focus'); }, 0);
  });
  $box.on('change.pmd', '.pmd-inline-world', function () {
    var txId = $(this).closest('tr').data('txid'), newW = String($(this).val() || '').toLowerCase();
    PMD.editingWorldTxId = null;
    PMD.mutateLedger(function (fresh) {
      var target = fresh.transactions.find(function (t) { return t.id === txId; });
      if (!target || !newW) return false;
      target.world = newW;
      return true;
    });
  });
  $box.on('blur.pmd', '.pmd-inline-world', function () {
    if (PMD.editingWorldTxId !== null) { PMD.editingWorldTxId = null; PMD.renderDynamicSections(); }
  });
  $box.on('click.pmd', '#pmd-btn-toggle-manual', function () { PMD.uiState.showManualForm = !PMD.uiState.showManualForm; PMD.renderManualForm(); });
  $box.on('click.pmd', '#pmd-man-cancel', function () { PMD.uiState.showManualForm = false; PMD.renderManualForm(); });
  $box.on('click.pmd', '#pmd-man-save', function () {
    var delta = Math.round(Number($('#pmd-man-delta').val()) || 0);
    if (!delta) { alert('Zadej nenulovou změnu diamantů (např. 50 nebo -50).'); return; }
    var cat = $('#pmd-man-cat').val() || 'manual';
    var detail = ($('#pmd-man-detail').val() || '').trim() || 'Ruční záznam';
    var curWorld = PMD.getCurrentWorld(), ts = Date.now();
    PMD.uiState.showManualForm = false; PMD.renderManualForm();
    PMD.mutateLedger(function (fresh) {
      fresh.transactions.unshift({ id: PMD.makeTxId(curWorld, ts, delta), ts: ts, world: curWorld, delta: delta, balanceAfter: fresh.lastBalance, category: cat, detail: detail, method: 'Manual.entry', note: '', catLocked: true });
      return true;
    });
  });
  $box.on('click.pmd', '.pmd-edit-note', function () {
    var txId = $(this).closest('tr').data('txid');
    var found = PMD.ledger.transactions.find(function (t) { return t.id === txId; });
    if (!found) return;
    var nextNote = window.prompt('Poznámka k záznamu:', found.note || '');
    if (nextNote === null) return;
    PMD.mutateLedger(function (fresh) {
      var target = fresh.transactions.find(function (t) { return t.id === txId; });
      if (!target) return false;
      target.note = nextNote.trim();
      return true;
    });
  });
  $box.on('click.pmd', '.pmd-del-tx', function () {
    var txId = $(this).closest('tr').data('txid');
    if (!window.confirm('Opravdu smazat tento záznam z historie?')) return;
    PMD.mutateLedger(function (fresh) {
      var before = fresh.transactions.length;
      fresh.transactions = fresh.transactions.filter(function (t) { return t.id !== txId; });
      if (!Array.isArray(fresh.deletedIds)) fresh.deletedIds = [];
      if (txId && fresh.deletedIds.indexOf(txId) === -1) {
        fresh.deletedIds.push(String(txId));
        if (fresh.deletedIds.length > 250) fresh.deletedIds = fresh.deletedIds.slice(-250);
      }
      return fresh.transactions.length !== before;
    });
  });
  $box.on('click.pmd', '#pmd-btn-csv', function () { PMD.exportCsv(); });
  $box.on('click.pmd', '#pmd-btn-json-out', function () { PMD.exportJson(); });
  $box.on('click.pmd', '#pmd-btn-json-in', function () { $('#pmd-file-import').trigger('click'); });
  $box.on('change.pmd', '#pmd-file-import', function () {
    var f = this.files && this.files[0];
    if (f) PMD.importJsonFile(f);
    $(this).val('');
  });
  $box.on('click.pmd', '#pmd-btn-clear', function () {
    if (!window.confirm('Opravdu chceš vymazat celou uloženou historii diamantových pohybů? (Aktuální zůstatek účtu zůstane nastavený.)')) return;
    PMD.mutateLedger(function (fresh) { fresh.transactions = []; return true; });
  });
};


var PMD = globalThis.__PM_DIAMANTY_NS__ || (globalThis.__PM_DIAMANTY_NS__ = {});

PMD.ascendedMenuHooked = false;
PMD.ascendedProxyHooked = false;
PMD.ascendedRefreshTimer = null;
PMD.FIXED_BUILDING_TYPES = ['off_grid', 'impediment', 'outpost_ship', 'hub_main', 'hub_part', 'friends_tavern'];

PMD.ASCENDED_ICON_SVG = [
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">',
  '<defs>',
  '<radialGradient id="pmaGlow" cx="50%" cy="50%" r="50%">',
  '<stop offset="0%" stop-color="#fbbf24" stop-opacity="0.48"/>',
  '<stop offset="100%" stop-color="#b45309" stop-opacity="0"/>',
  '</radialGradient>',
  '<linearGradient id="pmaFrame" x1="0%" y1="0%" x2="100%" y2="100%">',
  '<stop offset="0%" stop-color="#fef3c7"/>',
  '<stop offset="45%" stop-color="#f59e0b"/>',
  '<stop offset="100%" stop-color="#78350f"/>',
  '</linearGradient>',
  '<linearGradient id="pmaGlass" x1="20%" y1="0%" x2="85%" y2="100%">',
  '<stop offset="0%" stop-color="#e0f2fe" stop-opacity="0.92"/>',
  '<stop offset="50%" stop-color="#7dd3fc" stop-opacity="0.42"/>',
  '<stop offset="100%" stop-color="#0369a1" stop-opacity="0.68"/>',
  '</linearGradient>',
  '<linearGradient id="pmaSand" x1="50%" y1="0%" x2="50%" y2="100%">',
  '<stop offset="0%" stop-color="#fef08a"/>',
  '<stop offset="55%" stop-color="#f59e0b"/>',
  '<stop offset="100%" stop-color="#b45309"/>',
  '</linearGradient>',
  '<linearGradient id="pmaArrow" x1="50%" y1="0%" x2="50%" y2="100%">',
  '<stop offset="0%" stop-color="#6ee7b7"/>',
  '<stop offset="50%" stop-color="#10b981"/>',
  '<stop offset="100%" stop-color="#065f46"/>',
  '</linearGradient>',
  '</defs>',
  '<circle cx="32" cy="32" r="29" fill="url(#pmaGlow)"/>',
  '<rect x="13" y="8" width="38" height="6" rx="3" fill="url(#pmaFrame)" stroke="#fde68a" stroke-width="1"/>',
  '<rect x="13" y="50" width="38" height="6" rx="3" fill="url(#pmaFrame)" stroke="#fde68a" stroke-width="1"/>',
  '<path d="M17,14 L17,50" stroke="url(#pmaFrame)" stroke-width="2.6" stroke-linecap="round"/>',
  '<path d="M47,14 L47,50" stroke="url(#pmaFrame)" stroke-width="2.6" stroke-linecap="round"/>',
  '<path d="M19,14 C19,24 27,29 30,32 C27,35 19,40 19,50 L45,50 C45,40 37,35 34,32 C37,29 45,24 45,14 Z" fill="url(#pmaGlass)" stroke="#bae6fd" stroke-width="1.2"/>',
  '<path d="M23,21 C24.5,25.5 28.5,28.5 32,30.5 C35.5,28.5 39.5,25.5 41,21 Z" fill="url(#pmaSand)"/>',
  '<line x1="32" y1="30.5" x2="32" y2="43" stroke="#fde047" stroke-width="2" stroke-linecap="round"/>',
  '<path d="M21,49 C22,43.5 27,40.5 32,40.5 C37,40.5 42,43.5 43,49 Z" fill="url(#pmaSand)"/>',
  '<path d="M22,16 C22,22 26,26 29,29" fill="none" stroke="#ffffff" stroke-width="1.5" stroke-linecap="round" stroke-opacity="0.7"/>',
  '<polygon points="49,6 59,17 53.5,17 53.5,28 44.5,28 44.5,17 39,17" fill="url(#pmaArrow)" stroke="#d1fae5" stroke-width="1.2" stroke-linejoin="round"/>',
  '</svg>'
].join('');

PMD.ASCENDED_ICON_DATA_URI = 'data:image/svg+xml;utf8,' + encodeURIComponent(PMD.ASCENDED_ICON_SVG);

PMD.injectAscendedStyles = function () {
  if (document.getElementById('pm-ascended-hud-styles')) return;

  var css = [
    '#pmAscended-Btn > span.pm-asc-btn-icon,',
    '#setting-pmAscended-Btn > span {',
    '  display: block;',
    '  width: 100%;',
    '  height: 100%;',
    '  background-image: url("' + PMD.ASCENDED_ICON_DATA_URI + '") !important;',
    '  background-repeat: no-repeat !important;',
    '  background-position: center center !important;',
    '  background-size: 78% 78% !important;',
    '  cursor: pointer;',
    '}',
    '#pmAscended-Btn:hover > span.pm-asc-btn-icon,',
    '#setting-pmAscended-Btn:hover > span {',
    '  filter: brightness(1.15) drop-shadow(0 0 5px rgba(251, 191, 36, 0.65));',
    '}',
    '#pm-ascended-counter.hud-counter {',
    '  pointer-events: none;',
    '  font-weight: 700;',
    '  letter-spacing: -0.2px;',
    '  padding: 0 4px;',
    '  min-width: 16px;',
    '  text-align: center;',
    '  transition: background-color 0.2s ease, color 0.2s ease;',
    '}',
    '#pm-ascended-counter.pm-asc-cnt-danger {',
    '  background: linear-gradient(180deg, #ef4444, #991b1b) !important;',
    '  color: #ffffff !important;',
    '  border: 1px solid #fca5a5 !important;',
    '}',
    '#pm-ascended-counter.pm-asc-cnt-warn {',
    '  background: linear-gradient(180deg, #f59e0b, #b45309) !important;',
    '  color: #ffffff !important;',
    '  border: 1px solid #fde68a !important;',
    '}',
    '#citymapExtraBody .foe-table tbody tr {',
    '  cursor: pointer;',
    '  transition: background-color 0.14s ease;',
    '}',
    '#citymapExtraBody .foe-table tbody tr.pm-city-target-selected {',
    '  background: rgba(245, 158, 11, 0.26) !important;',
    '  box-shadow: inset 3px 0 0 #fbbf24;',
    '}',
    '#citymapExtraBody .foe-table tbody tr.pm-city-target-selected td:first-child {',
    '  color: #fde68a !important;',
    '  font-weight: 700;',
    '}',
    '#citymapExtraBody .foe-table tbody tr.pm-city-target-selected td:first-child::before {',
    '  content: "🎯 ";',
    '}'
  ].join('\n');

  var styleEl = document.createElement('style');
  styleEl.id = 'pm-ascended-hud-styles';
  styleEl.textContent = css;
  (document.head || document.documentElement).appendChild(styleEl);
};

PMD.isMetaLimitedBuilding = function (meta) {
  var lim = meta && meta.components && meta.components.AllAge && meta.components.AllAge.limited;
  var cfg = lim && lim.config;
  if (!cfg) return false;
  return cfg.expireTime !== undefined || cfg.collectionAmount !== undefined;
};

PMD.getNowUnixSec = function () {
  if (globalThis.FH && FH.GameTime && typeof FH.GameTime.get === 'function') {
    var gt = Number(FH.GameTime.get());
    if (gt > 1000000000) return gt;
  }
  return Math.floor(Date.now() / 1000);
};

PMD.getAscendedSummary = function () {
  var res = { ready: false, decayedCount: 0, soonCount: 0, limitedCount: 0, nearestName: '', nearestSec: 0 };
  if (!globalThis.FH || !FH.Main || !FH.Main.CityMapData || !FH.Main.CityEntities) return res;
  var entities = FH.Main.CityEntities;
  var mapVals = Object.values(FH.Main.CityMapData);
  if (mapVals.length === 0 || Object.keys(entities).length === 0) return res;

  res.ready = true;
  var nowSec = PMD.getNowUnixSec();
  var soonLimitSec = nowSec + 48 * 3600;

  for (var i = 0; i < mapVals.length; i++) {
    var raw = mapVals[i];
    if (!raw || !raw.cityentity_id) continue;
    var meta = entities[raw.cityentity_id];
    if (!meta || meta.type === 'street' || PMD.FIXED_BUILDING_TYPES.indexOf(meta.type) !== -1) continue;

    if (raw.decayedFromCityEntityId !== undefined) {
      res.decayedCount++;
      continue;
    }
    if (PMD.isMetaLimitedBuilding(meta)) {
      res.limitedCount++;
      var decayAt = (raw.type === 'generic_building' && raw.state && raw.state.decaysAt !== undefined)
        ? Number(raw.state.decaysAt)
        : 0;
      if (decayAt > 0) {
        if (decayAt <= soonLimitSec) res.soonCount++;
        if (res.nearestSec === 0 || decayAt < res.nearestSec) {
          res.nearestSec = decayAt;
          res.nearestName = meta.name || raw.cityentity_id;
        }
      }
    }
  }
  return res;
};

PMD.updateAscendedHudCounter = function () {
  if (!globalThis.jQuery) return;
  var $cnt = $('#pm-ascended-counter');
  if ($cnt.length === 0) return;

  var s = PMD.getAscendedSummary();
  if (!s.ready) {
    $cnt.hide();
    return;
  }

  $cnt.removeClass('pm-asc-cnt-danger pm-asc-cnt-warn');
  if (s.decayedCount > 0) {
    $cnt.text(String(s.decayedCount)).addClass('pm-asc-cnt-danger').show();
  } else if (s.soonCount > 0) {
    $cnt.text(String(s.soonCount)).addClass('pm-asc-cnt-warn').show();
  } else if (s.limitedCount > 0) {
    $cnt.text(String(s.limitedCount)).show();
  } else {
    $cnt.text('0').hide();
  }

  var tipParts = ['Aktivní: ' + s.limitedCount, 'Do 48 h: ' + s.soonCount, 'Spadlé: ' + s.decayedCount];
  if (s.nearestName && s.nearestSec > 0 && typeof globalThis.moment === 'function') {
    tipParts.push('Nejbližší: ' + s.nearestName + ' (' + moment.unix(s.nearestSec).fromNow() + ')');
  }
  $('#pmAscended-Btn').attr('data-pma-summary', tipParts.join(' | '));
};

PMD.prepareCityBuildingData = function () {
  if (typeof CityMap === 'undefined' || typeof CityBuildings === 'undefined') return false;
  if (!globalThis.FH || !FH.Main || !FH.Main.CityEntities || Object.keys(FH.Main.CityEntities).length === 0) return false;

  if (FH.ActiveMap === 'OtherPlayer' && CityMap.OtherPlayer && CityMap.OtherPlayer.mapData && Object.keys(CityMap.OtherPlayer.mapData).length > 0) {
    CityMap.buildingData = CityBuildings.createBuildings(Object.values(CityMap.OtherPlayer.mapData));
    return true;
  }
  if (!FH.Main.CityMapData || Object.keys(FH.Main.CityMapData).length === 0) return false;
  CityMap.buildingData = CityBuildings.createBuildings(Object.values(FH.Main.CityMapData));
  return true;
};

PMD.getActiveExtraTabId = function () {
  if (!globalThis.jQuery) return 'limited';
  var onclickAttr = $('#citymapExtraBody .tabs li.active').attr('onclick') || '';
  var m = String(onclickAttr).match(/buildingGroupList\(['"]([^'"]+)['"]\)/);
  return (m && m[1]) ? m[1] : 'limited';
};

PMD.refreshOpenExtraPanel = async function () {
  if (!globalThis.jQuery || $('#citymapExtra').length === 0) return;
  var activeEl = document.activeElement;
  if (activeEl && activeEl.classList && activeEl.classList.contains('nameFilter')) return;
  if (!PMD.prepareCityBuildingData()) return;
  var tabId = PMD.getActiveExtraTabId();
  try {
    await CityMap.buildingGroupList(tabId);
    if (typeof PMD.syncSelectedRowInExtra === 'function') PMD.syncSelectedRowInExtra();
  } catch (e) {}
};

PMD.toggleAscendedPanel = async function () {
  if (!globalThis.jQuery || !globalThis.FH) return;
  if ($('#citymapExtra').length > 0) {
    if (typeof PMD.clearCityTarget === 'function') PMD.clearCityTarget();
    if (FH.HTML && typeof FH.HTML.CloseOpenBox === 'function') FH.HTML.CloseOpenBox('citymapExtra');
    else $('#citymapExtra').remove();
    return;
  }

  if (!PMD.prepareCityBuildingData()) {
    if (FH.HTML && typeof FH.HTML.ShowToastMsg === 'function') {
      FH.HTML.ShowToastMsg({
        head: 'Povznesené budovy',
        text: 'Data města se ještě načítají — zkus kliknout za okamžik.',
        type: 'info',
        hideAfter: 2500
      });
    }
    return;
  }

  if (FH.HTML && typeof FH.HTML.AddCssFile === 'function') {
    FH.HTML.AddCssFile('citymap');
  }
  if ($('#citymapExtra').length === 0 && FH.HTML && typeof FH.HTML.Box === 'function') {
    var boxTitle = (typeof FH.t === 'function') ? FH.t('Boxes.CityMap.limited') : 'Ascended/limited buildings';
    FH.HTML.Box({
      id: 'citymapExtra',
      title: boxTitle,
      dragdrop: true,
      auto_close: true,
      resize: true,
      minimize: true,
      popout: true
    });
  }

  try {
    await CityMap.buildingGroupList('limited');
    PMD.updateAscendedHudCounter();
    if (typeof PMD.syncSelectedRowInExtra === 'function') PMD.syncSelectedRowInExtra();
  } catch (e) {
    console.error('[PM] Chyba při otevírání přehledu povznesených budov:', e);
  }
};

PMD.scheduleAscendedDataRefresh = function (delayMs) {
  if (PMD.ascendedRefreshTimer) clearTimeout(PMD.ascendedRefreshTimer);
  var wait = (typeof delayMs === 'number' && delayMs >= 0) ? delayMs : 650;
  PMD.ascendedRefreshTimer = setTimeout(function () {
    PMD.ascendedRefreshTimer = null;
    PMD.updateAscendedHudCounter();
    if (typeof PMD.updateDiaWellsHudCounter === 'function') PMD.updateDiaWellsHudCounter();
    if (typeof PMD.refreshDiaWellsRadarData === 'function') PMD.refreshDiaWellsRadarData();
    if (typeof PMD.refreshActiveCityTargetData === 'function') PMD.refreshActiveCityTargetData();
    PMD.refreshOpenExtraPanel();
  }, wait);
};

PMD.installAscendedProxyHooks = function () {
  if (PMD.ascendedProxyHooked) return true;
  if (!globalThis.FH || !FH.proxy || typeof FH.proxy.addCustomHandler !== 'function') return false;
  var trigger = function () { PMD.scheduleAscendedDataRefresh(650); };
  var fastTrigger = function () { PMD.scheduleAscendedDataRefresh(220); };
  FH.proxy.addCustomHandler('CityMapUpdated', fastTrigger);
  FH.proxy.addCustomHandler('InventoryUpdated', trigger);
  FH.proxy.addCustomHandler('ActiveMapUpdated', function () { PMD.updateAscendedHudCounter(); });
  if (typeof FH.proxy.addHandler === 'function') {
    FH.proxy.addHandler('StartupService', 'getData', trigger);
    FH.proxy.addHandler('CityMapService', 'all', trigger);
    FH.proxy.addHandler('CityProductionService', 'all', fastTrigger);
  }
  PMD.ascendedProxyHooked = true;
  return true;
};

PMD.registerAscendedMenuButton = function () {
  if (PMD.ascendedMenuHooked) return true;
  if (!globalThis.FH || !FH.menu || !globalThis.jQuery) return false;

  var prevBuild = FH.menu.BuildItemsData;
  FH.menu.BuildItemsData = function () {
    var list = typeof prevBuild === 'function' ? prevBuild.apply(this, arguments) : [];
    if (!list.some(function (x) { return x && x.id === 'pmAscended'; })) {
      list.push({
        id: 'pmAscended',
        title: 'Povznesené a limitované budovy',
        description: 'Přímé otevření přehledu povznesených/limitovaných budov bez velké mapy města. Kliknutí na řádek rozsvítí terč 🎯 přímo nad budovou ve městě.'
      });
    }
    return list;
  };
  FH.menu.ItemsData = FH.menu.BuildItemsData();

  FH.menu.pmAscended_Btn = function () {
    var btn = FH.menu.MakeButton('pmAscended');
    var $icon = $('<span class="pm-asc-btn-icon" />').on('click', function () {
      PMD.toggleAscendedPanel();
    });
    btn.append($icon, $('<span id="pm-ascended-counter" class="hud-counter" style="display:none">0</span>'));
    setTimeout(function () { PMD.updateAscendedHudCounter(); }, 0);
    return btn;
  };

  var hiddenRaw = (FH.Storage && typeof FH.Storage.getItem === 'function') ? FH.Storage.getItem('MenuHiddenItems') : null;
  var hiddenArr = [];
  if (hiddenRaw) { try { hiddenArr = JSON.parse(hiddenRaw) || []; } catch (e) { hiddenArr = []; } }

  if (Array.isArray(FH.menu.Items) && FH.menu.Items.indexOf('pmAscended') === -1 && hiddenArr.indexOf('pmAscended') === -1) {
    var diaIdx = FH.menu.Items.indexOf('pmDiamonds');
    if (diaIdx !== -1) FH.menu.Items.splice(diaIdx + 1, 0, 'pmAscended');
    else FH.menu.Items.unshift('pmAscended');
  }

  window.addEventListener('forgehammer#menu_loaded', function () { PMD.updateAscendedHudCounter(); });
  window.addEventListener('forgehammer#StartUpDone', function () { PMD.scheduleAscendedDataRefresh(); });
  window.addEventListener('forgehammer#loaded', function () { PMD.scheduleAscendedDataRefresh(); });

  if (($('#forgehammer-hud-slider').length > 0 || $('#menu_boxBody').length > 0) && $('#pmAscended-Btn').length === 0) {
    if (hiddenArr.indexOf('pmAscended') === -1 && typeof FH.menu.SwitchMenu === 'function') {
      FH.menu.SwitchMenu((FH.Main && FH.Main.SelectedMenu) ? FH.Main.SelectedMenu : (FH.menu.selectedMenu || 'RightBar'));
    }
  }

  PMD.ascendedMenuHooked = true;
  PMD.updateAscendedHudCounter();
  return true;
};

PMD.bootAscendedHudButton = function () {
  PMD.injectAscendedStyles();
  if (!PMD.installAscendedProxyHooks() || !PMD.registerAscendedMenuButton()) {
    var tries = 0;
    var t = setInterval(function () {
      tries++;
      if ((PMD.installAscendedProxyHooks() && PMD.registerAscendedMenuButton()) || tries > 80) {
        clearInterval(t);
      }
    }, 250);
  }
  setTimeout(function () { PMD.updateAscendedHudCounter(); }, 2500);
  setInterval(function () {
    PMD.updateAscendedHudCounter();
    if (typeof PMD.tickCollectableTabBadge === 'function') PMD.tickCollectableTabBadge();
  }, 15000);
};

PMD.bootAscendedHudButton();


var PMD = globalThis.__PM_DIAMANTY_NS__ || (globalThis.__PM_DIAMANTY_NS__ = {});

PMD.cityTarget = null;
PMD.cityTargetRaf = null;
PMD.cityTargetEventsBound = false;
PMD.cityTargetGroupListHooked = false;
PMD.actualIsoGrid = 'main';
PMD.isoGridHooksInstalled = false;

PMD.installIsoGridTracker = function () {
  if (PMD.isoGridHooksInstalled) return true;
  if (!globalThis.FH || !FH.proxy || typeof FH.proxy.addHandler !== 'function') return false;

  FH.proxy.addHandler('StartupService', 'getData', function () { PMD.actualIsoGrid = 'main'; });
  FH.proxy.addHandler('AnnouncementsService', 'fetchAllAnnouncements', function () { PMD.actualIsoGrid = 'main'; });
  FH.proxy.addHandler('AutoAidService', 'getStates', function () { PMD.actualIsoGrid = 'main'; });
  FH.proxy.addHandler('CityReconstructionService', 'getDraft', function () { PMD.actualIsoGrid = 'reconstruction'; });
  FH.proxy.addRequestHandler && FH.proxy.addRequestHandler('CityReconstructionService', 'saveDraft', function () { PMD.actualIsoGrid = 'reconstruction'; });
  FH.proxy.addHandler('OtherPlayerService', 'visitPlayer', function () { PMD.actualIsoGrid = 'OtherPlayer'; });
  FH.proxy.addHandler('CityMapService', 'getCityMap', function (data) {
    var gid = data && data.responseData && data.responseData.gridId;
    if (gid) PMD.actualIsoGrid = String(gid);
  });
  FH.proxy.addHandler('CityMapService', 'getEntities', function (_data, postData) {
    var reqs = Array.isArray(postData) ? postData : (postData ? [postData] : []);
    var hasNonMain = reqs.length > 0 && reqs.every(function (r) {
      return r && Array.isArray(r.requestData) && r.requestData[0] && r.requestData[0] !== 'main';
    });
    if (!hasNonMain) PMD.actualIsoGrid = 'main';
  });
  if (typeof FH.proxy.addCustomHandler === 'function') {
    FH.proxy.addCustomHandler('ActiveMapUpdated', function () {
      if (FH.ActiveMap === 'main' || FH.ActiveMap === 'reconstruction' || FH.ActiveMap === 'OtherPlayer') {
        PMD.actualIsoGrid = FH.ActiveMap;
      }
    });
  }
  PMD.isoGridHooksInstalled = true;
  return true;
};

PMD.isMainCityVisualActive = function () {
  var g = PMD.actualIsoGrid || 'main';
  return g === 'main' || g === 'reconstruction';
};

PMD.injectCityTargetStyles = function () {
  if (document.getElementById('pm-city-target-styles')) return;
  var css = [
    '#pm-city-target-layer { position: fixed; z-index: 100; pointer-events: none; overflow: hidden; }',
    '#pm-city-target-layer .pm-ct-svg { position: absolute; left: 0; top: 0; width: 100%; height: 100%; overflow: visible; }',
    '#pm-city-target-layer .pm-ct-poly-glow { fill: rgba(251, 191, 36, 0.16); stroke: rgba(245, 158, 11, 0.55); stroke-width: 7; stroke-linejoin: round; filter: drop-shadow(0 0 8px rgba(251, 191, 36, 0.85)); }',
    '#pm-city-target-layer .pm-ct-poly { fill: rgba(254, 240, 138, 0.18); stroke: #fef08a; stroke-width: 2.6; stroke-linejoin: round; stroke-dasharray: 8 4; animation: pmCtDash 1.1s linear infinite; }',
    '#pm-city-target-layer .pm-ct-beam { stroke: #fbbf24; stroke-width: 2.2; stroke-dasharray: 4 3; filter: drop-shadow(0 0 4px rgba(251, 191, 36, 0.9)); }',
    '#pm-city-target-layer .pm-ct-ring { fill: rgba(239, 68, 68, 0.18); stroke: #ef4444; stroke-width: 2.6; transform-box: fill-box; transform-origin: center; animation: pmCtPulse 1.25s ease-in-out infinite; }',
    '#pm-city-target-layer .pm-ct-pin { position: absolute; transform: translate(-50%, -100%); display: flex; flex-direction: column; align-items: center; gap: 3px; pointer-events: none; }',
    '#pm-city-target-layer .pm-ct-badge { background: linear-gradient(180deg, rgba(15, 23, 42, 0.94), rgba(30, 41, 59, 0.94)); color: #fef3c7; border: 1.5px solid #fbbf24; border-radius: 999px; padding: 4px 11px; font-size: 12.5px; font-weight: 700; white-space: nowrap; box-shadow: 0 4px 14px rgba(0, 0, 0, 0.65), 0 0 12px rgba(251, 191, 36, 0.45); display: inline-flex; align-items: center; gap: 6px; }',
    '#pm-city-target-layer .pm-ct-sub { color: #fde68a; font-size: 11px; font-weight: 600; opacity: 0.92; }',
    '#pm-city-target-layer .pm-ct-bullseye { font-size: 24px; line-height: 1; filter: drop-shadow(0 2px 6px rgba(0, 0, 0, 0.85)) drop-shadow(0 0 8px rgba(239, 68, 68, 0.75)); animation: pmCtBounce 1.1s ease-in-out infinite; }',
    '#pm-city-target-layer .pm-ct-edge { position: absolute; transform: translate(-50%, -50%); background: linear-gradient(180deg, rgba(120, 53, 15, 0.95), rgba(69, 26, 3, 0.95)); color: #fef3c7; border: 2px solid #fbbf24; border-radius: 999px; padding: 5px 12px; font-size: 12.5px; font-weight: 700; white-space: nowrap; box-shadow: 0 4px 16px rgba(0, 0, 0, 0.7), 0 0 14px rgba(251, 191, 36, 0.55); display: inline-flex; align-items: center; gap: 7px; }',
    '#pm-city-target-layer .pm-ct-arrow { display: inline-block; font-size: 16px; line-height: 1; color: #fde047; }',
    '@keyframes pmCtDash { to { stroke-dashoffset: -24; } }',
    '@keyframes pmCtPulse { 0%, 100% { transform: scale(0.88); opacity: 0.95; } 50% { transform: scale(1.18); opacity: 0.55; } }',
    '@keyframes pmCtBounce { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-5px); } }'
  ].join('\n');
  var styleEl = document.createElement('style');
  styleEl.id = 'pm-city-target-styles';
  styleEl.textContent = css;
  (document.head || document.documentElement).appendChild(styleEl);
};

PMD.extractRowBuildingId = function (tr) {
  if (!tr) return null;
  var cached = tr.getAttribute('data-pm-bid');
  if (cached) return Number(cached);
  var attr = tr.getAttribute('onmouseenter') || tr.getAttribute('onmouseleave') || '';
  var m = String(attr).match(/hoverHighlightBuilding\(\s*(\d+)/);
  if (!m) return null;
  tr.setAttribute('data-pm-bid', m[1]);
  return Number(m[1]);
};

PMD.resolveBuildingTargetInfo = function (buildingId) {
  if (!globalThis.FH || !FH.Main || !FH.Main.CityEntities) return null;
  var entities = FH.Main.CityEntities;

  if (PMD.actualIsoGrid === 'OtherPlayer' && typeof CityMap !== 'undefined' && CityMap.OtherPlayer && CityMap.OtherPlayer.mapData) {
    var op = CityMap.OtherPlayer.mapData[buildingId];
    if (op) {
      var opMeta = entities[op.entityId || op.cityentity_id] || {};
      var opX = (op.coords && op.coords.x !== undefined) ? Number(op.coords.x) : Number(op.x || 0);
      var opY = (op.coords && op.coords.y !== undefined) ? Number(op.coords.y) : Number(op.y || 0);
      var opPs = opMeta.components && opMeta.components.AllAge && opMeta.components.AllAge.placement && opMeta.components.AllAge.placement.size;
      var opW = Number((op.size && op.size.width) || opMeta.width || (opPs && opPs.x) || 1);
      var opL = Number((op.size && op.size.length) || opMeta.length || (opPs && opPs.y) || 1);
      return { id: buildingId, name: op.name || opMeta.name || ('Budova #' + buildingId), x: opX, y: opY, width: opW, length: opL, sub: '', mapScope: 'OtherPlayer' };
    }
  }

  var raw = FH.Main.CityMapData ? FH.Main.CityMapData[buildingId] : null;
  var bData = (typeof CityMap !== 'undefined' && CityMap.buildingData) ? CityMap.buildingData[buildingId] : null;
  if (!raw && !bData) return null;

  var entityId = (raw && raw.cityentity_id) || (bData && bData.entityId) || '';
  var meta = entities[entityId] || {};
  var x = (raw && raw.x !== undefined) ? Number(raw.x) : ((raw && raw.position && raw.position.x !== undefined) ? Number(raw.position.x) : Number((bData && bData.coords && bData.coords.x) || 0));
  var y = (raw && raw.y !== undefined) ? Number(raw.y) : ((raw && raw.position && raw.position.y !== undefined) ? Number(raw.position.y) : Number((bData && bData.coords && bData.coords.y) || 0));
  var placeSize = meta.components && meta.components.AllAge && meta.components.AllAge.placement && meta.components.AllAge.placement.size;
  var width = Number(meta.width || (placeSize && placeSize.x) || (bData && bData.size && bData.size.width) || 1);
  var length = Number(meta.length || (placeSize && placeSize.y) || (bData && bData.size && bData.size.length) || 1);

  var sub = '';
  var activeTab = (typeof PMD.getActiveExtraTabId === 'function') ? PMD.getActiveExtraTabId() : '';
  var fromCollectable = (activeTab === 'collectable');
  if (activeTab === 'pm_diamonds' && typeof PMD.getBuildingCurrentDiamonds === 'function') {
    var dAmt = PMD.getBuildingCurrentDiamonds(raw, meta);
    if (dAmt > 0) sub = '💎 +' + dAmt;
  } else if (fromCollectable && typeof PMD.getCollectableTargetSub === 'function') {
    sub = PMD.getCollectableTargetSub(buildingId, raw, bData);
  } else if (raw && raw.decayedFromCityEntityId !== undefined) {
    sub = '⬇️ Spadlé povznesení';
  } else if (raw && raw.type === 'generic_building' && raw.state && raw.state.decaysAt && typeof globalThis.moment === 'function') {
    sub = '⏳ ' + moment.unix(Number(raw.state.decaysAt)).fromNow();
  } else if (typeof PMD.isBuildingIdCollectable === 'function' && PMD.isBuildingIdCollectable(buildingId)) {
    sub = '✅ Hotovo ke sběru';
  }

  return {
    id: buildingId,
    name: meta.name || (bData && bData.name) || entityId || ('Budova #' + buildingId),
    x: x, y: y, width: width, length: length,
    sub: sub, fromCollectableTab: fromCollectable, mapScope: 'main'
  };
};

PMD.syncSelectedRowInExtra = function () {
  if (!globalThis.jQuery) return;
  var activeId = PMD.cityTarget ? PMD.cityTarget.id : null;
  $('#citymapExtraBody .foe-table tbody tr').each(function () {
    var bid = PMD.extractRowBuildingId(this);
    if (activeId !== null && bid === activeId) $(this).addClass('pm-city-target-selected');
    else $(this).removeClass('pm-city-target-selected');
  });
};

PMD.isExtraBoxStillOpen = function () {
  if (document.getElementById('citymapExtra')) return true;
  try {
    if (globalThis.FH && FH.HTML && FH.HTML.Popout && typeof FH.HTML.Popout.isPoppedOut === 'function') {
      return Boolean(FH.HTML.Popout.isPoppedOut('citymapExtra'));
    }
  } catch (e) {}
  return false;
};

PMD.getActiveIsoScene = function () {
  var list = (globalThis.FH && FH.game && Array.isArray(FH.game.isoScenes)) ? FH.game.isoScenes : [];
  for (var i = list.length - 1; i >= 0; i--) {
    var s = list[i];
    try {
      if (!s || !s._camera || typeof s.isoToScreen !== 'function') continue;
      var pc = s._parentContainer;
      var stg = pc ? (typeof pc.get_stage === 'function' ? pc.get_stage() : pc.stage) : true;
      if (stg) return s;
    } catch (e) {}
  }
  return null;
};

PMD.computeIsoBasis = function (scene, rect) {
  if (!scene || !rect || !(rect.width > 0) || !(rect.height > 0)) return null;
  try {
    var vpW = (scene._viewPort && scene._viewPort.width) ? Number(scene._viewPort.width) : rect.width;
    var ratio = vpW > 0 ? (rect.width / vpW) : 1;
    var p0 = scene.isoToScreen(0, 0);
    var ox = Number(p0.x) * ratio, oy = Number(p0.y) * ratio;
    var pr = scene.isoToScreen(1, 0);
    var rx = Number(pr.x) * ratio, ry = Number(pr.y) * ratio;
    var pd = scene.isoToScreen(0, 1);
    var dx = Number(pd.x) * ratio, dy = Number(pd.y) * ratio;
    var ux = rx - ox, uy = ry - oy, vx = dx - ox, vy = dy - oy;
    if (!isFinite(ox) || !isFinite(oy) || !isFinite(ux) || !isFinite(uy) || !isFinite(vx) || !isFinite(vy)) return null;
    return {
      ox: ox, oy: oy, ux: ux, uy: uy, vx: vx, vy: vy,
      project: function (tx, ty) { return { x: ox + tx * ux + ty * vx, y: oy + tx * uy + ty * vy }; }
    };
  } catch (e) {
    return null;
  }
};

PMD.getSafeEdgeBounds = function (rect, offsetRow) {
  var minX = 95, maxX = Math.max(115, rect.width - 135);
  var minY = 78 + ((offsetRow || 0) % 4) * 28, maxY = Math.max(minY + 20, rect.height - 78);
  var extraRect = null;
  var extraEl = document.getElementById('citymapExtra');
  if (extraEl && extraEl.style.display !== 'none' && typeof extraEl.getBoundingClientRect === 'function') {
    var er = extraEl.getBoundingClientRect();
    if (er && er.width > 40 && er.height > 40) {
      extraRect = { left: er.left - rect.left, right: er.right - rect.left, top: er.top - rect.top, bottom: er.bottom - rect.top };
      if (extraRect.left >= rect.width * 0.42) maxX = Math.max(minX + 40, Math.min(maxX, extraRect.left - 95));
      else if (extraRect.right <= rect.width * 0.58) minX = Math.min(maxX - 40, Math.max(minX, extraRect.right + 95));
    }
  }
  return { minX: minX, maxX: maxX, minY: minY, maxY: maxY, extraRect: extraRect };
};

PMD.isPointCoveredByExtra = function (cx, cy, extraRect) {
  if (!extraRect) return false;
  return cx >= extraRect.left - 12 && cx <= extraRect.right + 12 && cy >= extraRect.top - 12 && cy <= extraRect.bottom + 12;
};

PMD.isGameModalOpen = function () {
  var views = (globalThis.FH && FH.game && Array.isArray(FH.game.windowViews)) ? FH.game.windowViews : [];
  for (var i = 0; i < views.length; i++) {
    try {
      if (views[i] && views[i].stage && typeof views[i].hasOpenWindow === 'function' && views[i].hasOpenWindow()) {
        return true;
      }
    } catch (e) {}
  }
  return false;
};

PMD.ensureCityTargetLayer = function () {
  var layer = document.getElementById('pm-city-target-layer');
  if (layer) return layer;
  layer = document.createElement('div');
  layer.id = 'pm-city-target-layer';
  layer.innerHTML = [
    '<svg class="pm-ct-svg" xmlns="http://www.w3.org/2000/svg">',
    '  <polygon class="pm-ct-poly-glow" points="" /><polygon class="pm-ct-poly" points="" />',
    '  <line class="pm-ct-beam" x1="0" y1="0" x2="0" y2="0" /><circle class="pm-ct-ring" cx="0" cy="0" r="16" />',
    '</svg>',
    '<div class="pm-ct-pin" style="display:none"><div class="pm-ct-badge"><span class="pm-ct-name"></span><span class="pm-ct-sub"></span></div><div class="pm-ct-bullseye">🎯</div></div>',
    '<div class="pm-ct-edge" style="display:none"><span>🎯</span><span class="pm-ct-edge-name"></span><span class="pm-ct-arrow">➤</span></div>'
  ].join('');
  var host = document.getElementById('container');
  if (host && host.parentNode) host.parentNode.insertBefore(layer, host.nextSibling);
  else document.body.appendChild(layer);
  return layer;
};

PMD.clearCityTarget = function () {
  PMD.cityTarget = null;
  if (PMD.cityTargetRaf) { cancelAnimationFrame(PMD.cityTargetRaf); PMD.cityTargetRaf = null; }
  var layer = document.getElementById('pm-city-target-layer');
  if (layer) layer.remove();
  PMD.syncSelectedRowInExtra();
};

PMD.refreshActiveCityTargetData = function () {
  if (!PMD.cityTarget) return;
  var prevFromCollectable = Boolean(PMD.cityTarget.fromCollectableTab);
  if (prevFromCollectable && typeof PMD.isBuildingIdCollectable === 'function' && !PMD.isBuildingIdCollectable(PMD.cityTarget.id)) {
    PMD.clearCityTarget();
    return;
  }
  var updated = PMD.resolveBuildingTargetInfo(PMD.cityTarget.id);
  if (!updated) PMD.clearCityTarget();
  else { updated.fromCollectableTab = prevFromCollectable; PMD.cityTarget = updated; }
};

PMD.renderCityTargetFrame = function () {
  if (!PMD.cityTarget) { PMD.cityTargetRaf = null; return; }
  if (!PMD.isExtraBoxStillOpen()) { PMD.clearCityTarget(); return; }

  var layer = PMD.ensureCityTargetLayer();
  var canvas = document.querySelector('#openfl-content canvas');
  var rect = canvas ? canvas.getBoundingClientRect() : null;
  var expectedScope = PMD.cityTarget.mapScope || 'main';
  var mapMatches = (expectedScope === 'OtherPlayer') ? (PMD.actualIsoGrid === 'OtherPlayer') : PMD.isMainCityVisualActive();
  var scene = (rect && mapMatches && !PMD.isGameModalOpen()) ? PMD.getActiveIsoScene() : null;
  var basis = scene ? PMD.computeIsoBasis(scene, rect) : null;

  if (!basis) {
    layer.style.display = 'none';
    PMD.cityTargetRaf = requestAnimationFrame(PMD.renderCityTargetFrame);
    return;
  }

  var t = PMD.cityTarget;
  var p00 = basis.project(t.x, t.y);
  var p10 = basis.project(t.x + t.width, t.y);
  var p11 = basis.project(t.x + t.width, t.y + t.length);
  var p01 = basis.project(t.x, t.y + t.length);
  var pc = basis.project(t.x + t.width * 0.5, t.y + t.length * 0.5);
  var cx = pc.x, cy = pc.y;

  layer.style.display = 'block';
  layer.style.left = rect.left + 'px';
  layer.style.top = rect.top + 'px';
  layer.style.width = rect.width + 'px';
  layer.style.height = rect.height + 'px';

  var bounds = PMD.getSafeEdgeBounds(rect, 0);
  var inViewport = (cx >= 36 && cx <= rect.width - 56 && cy >= 56 && cy <= rect.height - 46);
  var coveredByExtra = inViewport && PMD.isPointCoveredByExtra(cx, cy, bounds.extraRect);

  var svg = layer.querySelector('.pm-ct-svg');
  var pin = layer.querySelector('.pm-ct-pin');
  var edge = layer.querySelector('.pm-ct-edge');

  if (inViewport) {
    var pts = p00.x.toFixed(1) + ',' + p00.y.toFixed(1) + ' ' + p10.x.toFixed(1) + ',' + p10.y.toFixed(1) + ' ' +
              p11.x.toFixed(1) + ',' + p11.y.toFixed(1) + ' ' + p01.x.toFixed(1) + ',' + p01.y.toFixed(1);
    var polyH = Math.max(24, Math.abs(p11.y - p00.y));
    var pinY = cy - Math.min(52, Math.max(18, polyH * 0.36));
    var ringR = Math.max(13, Math.min(34, Math.hypot(p10.x - p01.x, p11.y - p00.y) * 0.22));

    svg.style.display = 'block';
    layer.querySelector('.pm-ct-poly-glow').setAttribute('points', pts);
    layer.querySelector('.pm-ct-poly').setAttribute('points', pts);
    var beam = layer.querySelector('.pm-ct-beam');
    beam.setAttribute('x1', cx.toFixed(1)); beam.setAttribute('y1', cy.toFixed(1));
    beam.setAttribute('x2', cx.toFixed(1)); beam.setAttribute('y2', pinY.toFixed(1));
    var ring = layer.querySelector('.pm-ct-ring');
    ring.setAttribute('cx', cx.toFixed(1)); ring.setAttribute('cy', cy.toFixed(1)); ring.setAttribute('r', ringR.toFixed(1));

    pin.style.display = 'flex';
    pin.style.left = cx.toFixed(1) + 'px';
    pin.style.top = pinY.toFixed(1) + 'px';
    var nameEl = pin.querySelector('.pm-ct-name');
    if (nameEl.textContent !== t.name) nameEl.textContent = t.name;
    var subEl = pin.querySelector('.pm-ct-sub');
    var subText = t.sub ? ('• ' + t.sub) : '';
    if (subEl.textContent !== subText) subEl.textContent = subText;
    subEl.style.display = t.sub ? '' : 'none';
  } else {
    svg.style.display = 'none';
    pin.style.display = 'none';
  }

  if (!inViewport || coveredByExtra) {
    edge.style.display = 'inline-flex';
    var cbx = (bounds.minX + bounds.maxX) * 0.5, cby = (bounds.minY + bounds.maxY) * 0.5;
    var dx = cx - cbx, dy = cy - cby;
    var angleDeg = Math.atan2(dy, dx) * 180 / Math.PI;
    var halfW = (bounds.maxX - bounds.minX) * 0.5, halfH = (bounds.maxY - bounds.minY) * 0.5;
    var k = Math.min(1, Math.abs(dx) > 0.001 ? halfW / Math.abs(dx) : 9999, Math.abs(dy) > 0.001 ? halfH / Math.abs(dy) : 9999);
    edge.style.left = (cbx + dx * k).toFixed(1) + 'px';
    edge.style.top = (cby + dy * k).toFixed(1) + 'px';
    var edgeLbl = coveredByExtra ? (t.name + ' (pod oknem)') : t.name;
    var edgeNameEl = edge.querySelector('.pm-ct-edge-name');
    if (edgeNameEl.textContent !== edgeLbl) edgeNameEl.textContent = edgeLbl;
    edge.querySelector('.pm-ct-arrow').style.transform = 'rotate(' + angleDeg.toFixed(1) + 'deg)';
  } else {
    edge.style.display = 'none';
  }

  PMD.cityTargetRaf = requestAnimationFrame(PMD.renderCityTargetFrame);
};

PMD.setCityTarget = function (buildingId) {
  var info = PMD.resolveBuildingTargetInfo(buildingId);
  if (!info) return;
  PMD.cityTarget = info;
  PMD.syncSelectedRowInExtra();

  if (globalThis.jQuery && $('#citymap-main').length > 0) {
    $('#grid-outer').addClass('desaturate');
    $('#citymap-main [data-id]').removeClass('highlighted');
    var $ent = $('#citymap-main .entity[data-id="' + buildingId + '"]');
    if ($ent.length > 0) {
      $ent.addClass('highlighted');
      if (typeof $('#map-container').scrollTo === 'function') {
        $('#map-container').scrollTo($ent, 500, { offset: { left: -150, top: -150 }, easing: 'swing' });
      }
    }
  }

  var mapMatches = (info.mapScope === 'OtherPlayer') ? (PMD.actualIsoGrid === 'OtherPlayer') : PMD.isMainCityVisualActive();
  if (!mapMatches && globalThis.FH && FH.HTML && typeof FH.HTML.ShowToastMsg === 'function') {
    FH.HTML.ShowToastMsg({ head: '🎯 ' + info.name, text: 'Přepni se do hlavního města — terč se nad budovou rozsvítí.', type: 'info', hideAfter: 3000 });
  }
  if (!PMD.cityTargetRaf) PMD.cityTargetRaf = requestAnimationFrame(PMD.renderCityTargetFrame);
};

PMD.hookBuildingGroupList = function () {
  if (PMD.cityTargetGroupListHooked) return true;
  if (typeof CityMap === 'undefined' || typeof CityMap.buildingGroupList !== 'function') return false;
  var origFn = CityMap.buildingGroupList;
  CityMap.buildingGroupList = async function () {
    var res = await origFn.apply(this, arguments);
    PMD.syncSelectedRowInExtra();
    return res;
  };
  PMD.cityTargetGroupListHooked = true;
  return true;
};

PMD.bindCityTargetEvents = function () {
  PMD.installIsoGridTracker();
  PMD.hookBuildingGroupList();
  if (PMD.cityTargetEventsBound || !globalThis.jQuery) return false;

  $(document).on('click.pmCityTarget', '#citymapExtraBody .foe-table tbody tr', function (e) {
    if ($(e.target).closest('.alertbutton, .limitedAlert, a, button, input').length > 0) return;
    var bid = PMD.extractRowBuildingId(this);
    if (!bid) return;
    if (PMD.cityTarget && PMD.cityTarget.id === bid) PMD.clearCityTarget();
    else PMD.setCityTarget(bid);
  });

  window.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && PMD.cityTarget) PMD.clearCityTarget();
  }, true);

  PMD.cityTargetEventsBound = true;
  return true;
};

PMD.bootCityTargetOverlay = function () {
  PMD.injectCityTargetStyles();
  if (!PMD.bindCityTargetEvents() || !PMD.hookBuildingGroupList() || !PMD.installIsoGridTracker()) {
    var tries = 0;
    var t = setInterval(function () {
      tries++;
      var ok1 = PMD.bindCityTargetEvents();
      var ok2 = PMD.hookBuildingGroupList();
      var ok3 = PMD.installIsoGridTracker();
      if ((ok1 && ok2 && ok3) || tries > 80) clearInterval(t);
    }, 250);
  }
};

PMD.bootCityTargetOverlay();


var PMD = globalThis.__PM_DIAMANTY_NS__ || (globalThis.__PM_DIAMANTY_NS__ = {});

PMD.collectableTabHooked = false;
PMD.lastKnownCollectableCount = -1;
PMD.lastKnownDiaTabCount = -1;

PMD.injectCollectableTabStyles = function () {
  if (document.getElementById('pm-collectable-tab-styles')) return;
  var css = [
    '#citymapExtraBody .tabs li.pm-collectable-tab span, #citymapExtraBody .tabs li.pm-diabuildings-tab span { display: inline-flex; align-items: center; gap: 4px; font-weight: 700; }',
    '#citymapExtraBody .tabs li.pm-collectable-tab.has-ready:not(.active) span { color: #6ee7b7; }',
    '#citymapExtraBody .tabs li.pm-diabuildings-tab.has-dia:not(.active) span { color: #38bdf8; }',
    '#citymapExtraBody .pm-col-dur { display: inline-block; padding: 0 5px; margin-left: 5px; border-radius: 4px; background: rgba(56, 189, 248, 0.18); border: 1px solid rgba(56, 189, 248, 0.35); color: #bae6fd; font-size: 10.5px; font-weight: 700; }',
    '#citymapExtraBody .pm-col-reward { color: #fde68a; font-weight: 600; white-space: nowrap; }',
    '#citymapExtraBody .pm-dia-amt { color: #38bdf8; font-weight: 800; white-space: nowrap; }',
    '#citymapExtraBody .pm-dia-ready { color: #34d399; font-weight: 700; white-space: nowrap; }',
    '#citymapExtraBody .pm-dia-wait { color: #cbd5e1; white-space: nowrap; }',
    '#citymapExtraBody .pm-col-mot { width: 20px; text-align: center; color: #fbbf24; }',
    '#citymapExtraBody .pm-col-empty { padding: 14px 10px; text-align: center; color: #94a3b8; font-style: italic; }'
  ].join('\n');
  var styleEl = document.createElement('style');
  styleEl.id = 'pm-collectable-tab-styles';
  styleEl.textContent = css;
  (document.head || document.documentElement).appendChild(styleEl);
};

PMD.formatProdDuration = function (sec) {
  var s = Number(sec || 0);
  if (!(s > 0)) return '';
  if (s < 3600) return Math.round(s / 60) + 'm';
  if (s < 86400) {
    var h = Math.round((s / 3600) * 10) / 10;
    return h + 'h';
  }
  if (s === 86400) return '24h';
  return Math.round((s / 86400) * 10) / 10 + 'd';
};

PMD.getRawProductionDurationSec = function (raw) {
  if (!raw || !raw.state) return 0;
  if (raw.state.current_product && raw.state.current_product.production_time) {
    return Number(raw.state.current_product.production_time) || 0;
  }
  if (raw.state.productionOption && raw.state.productionOption.time) {
    return Number(raw.state.productionOption.time) || 0;
  }
  return 0;
};

PMD.isRawBuildingCollectable = function (raw, bData, nowSec) {
  if (!raw && !bData) return false;
  var metaId = (raw && raw.cityentity_id) || (bData && bData.entityId) || '';
  var entities = (globalThis.FH && FH.Main && FH.Main.CityEntities) ? FH.Main.CityEntities : {};
  var meta = entities[metaId];
  var bType = (meta && meta.type) || (bData && bData.type) || (raw && raw.type) || '';
  if (!bType || bType === 'street' || PMD.FIXED_BUILDING_TYPES.indexOf(bType) !== -1) return false;

  var st = raw && raw.state;
  var stClass = (st && st.__class__) ? String(st.__class__) : '';
  var now = nowSec || PMD.getNowUnixSec();

  if (metaId.indexOf('CastleSystem') !== -1) {
    var castleAt = Number((bData && bData.state && bData.state.times && bData.state.times.at) || 0);
    return castleAt > 0 && castleAt <= now;
  }
  if (stClass) {
    if (stClass === 'ProductionFinishedState') return true;
    if (stClass === 'ProducingState') {
      var rawNextAt = Number(st.next_state_transition_at || 0);
      return rawNextAt > 0 && rawNextAt <= now;
    }
    return false;
  }
  if (bData && bData.state && bData.state.name === 'collectable') return true;
  if (bData && bData.state && bData.state.name === 'producing') {
    var bNextAt = Number((bData.state.times && bData.state.times.at) || 0);
    return bNextAt > 0 && bNextAt <= now;
  }
  return false;
};

PMD.isBuildingIdCollectable = function (buildingId) {
  if (!globalThis.FH || !FH.Main || FH.ActiveMap === 'OtherPlayer') return false;
  var raw = FH.Main.CityMapData ? FH.Main.CityMapData[buildingId] : null;
  var bData = (typeof CityMap !== 'undefined' && CityMap.buildingData) ? CityMap.buildingData[buildingId] : null;
  return PMD.isRawBuildingCollectable(raw, bData, PMD.getNowUnixSec());
};

PMD.summarizeCollectableReward = function (bData, raw) {
  var prods = (bData && bData.state && Array.isArray(bData.state.production)) ? bData.state.production : [];
  var fpFactor = 1;
  if (bData && bData.type !== 'greatbuilding' && globalThis.Boosts && Boosts.Sums && Boosts.Sums.forge_points_production) {
    fpFactor = (100 + Number(Boosts.Sums.forge_points_production)) / 100;
  }
  var goodsDict = (globalThis.FH && FH.Goods && FH.Goods.Data) ? FH.Goods.Data : {};
  var fp = 0, goods = 0, guildGoods = 0, units = 0, frags = 0, items = 0, dia = 0, spec = 0, supplies = 0, money = 0, medals = 0, power = 0;

  for (var i = 0; i < prods.length; i++) {
    var p = prods[i];
    if (!p || !p.resources) continue;
    var r = p.resources;
    if (p.type === 'genericReward') {
      var amt = Number(r.amount || 1);
      if (r.subType === 'strategy_points') fp += Math.round(amt * fpFactor);
      else if (r.type === 'forgepoint_package') fp += (parseInt(r.subType, 10) || 0) * amt;
      else if (r.id === 'large_forgepoint_package_40') fp += 10 * amt;
      else if (r.type === 'good') goods += amt;
      else if (r.subType === 'fragment') frags += amt;
      else items += amt;
    } else if (p.type === 'unit') {
      var uKeys = Object.keys(r);
      for (var u = 0; u < uKeys.length; u++) units += Number(r[uKeys[u]] || 0);
    } else if (p.type === 'special_goods') {
      var sKeys = Object.keys(r);
      for (var s = 0; s < sKeys.length; s++) spec += Number(r[sKeys[s]] || 0);
    } else if (p.type === 'guildResources') {
      var gKeys = Object.keys(r);
      for (var g = 0; g < gKeys.length; g++) {
        if (gKeys[g] === 'clan_power') power += Number(r[gKeys[g]] || 0);
        else guildGoods += Number(r[gKeys[g]] || 0);
      }
    } else if (p.type === 'resources') {
      var keys = Object.keys(r);
      for (var k = 0; k < keys.length; k++) {
        var key = keys[k];
        var val = Number(r[key] || 0);
        if (!(val > 0)) continue;
        if (key === 'strategy_points') fp += (bData && bData.type === 'greatbuilding') ? val : Math.round(val * fpFactor);
        else if (key === 'premium') dia += val;
        else if (key === 'supplies') supplies += val;
        else if (key === 'money') money += val;
        else if (key === 'medals') medals += val;
        else if (goodsDict[key] || key.indexOf('good') !== -1) goods += val;
      }
    }
  }

  var chips = [];
  if (dia > 0) chips.push(dia + ' 💎');
  if (fp > 0) chips.push(fp + ' BV');
  if (goods > 0) chips.push(goods + ' zboží');
  if (guildGoods > 0) chips.push(guildGoods + ' cech. zb.');
  if (spec > 0) chips.push(spec + ' spec.');
  if (frags > 0) chips.push(frags + '× úlomek');
  if (items > 0) chips.push(items + '× předmět');
  if (units > 0) chips.push(Math.round(units) + '× jedn.');
  if (chips.length === 0) {
    if (supplies > 0) chips.push('Zásoby');
    if (money > 0) chips.push('Mince');
    if (medals > 0) chips.push('Medaile');
    if (power > 0) chips.push('Síla cechu');
  }
  if (chips.length === 0 && raw && raw.type === 'random_production') chips.push('Náhodná výroba');
  return { label: chips.slice(0, 3).join(' • ') || 'Hotovo', fp: fp, score: dia * 1000 + fp * 10 + goods + guildGoods + frags * 5 + units * 3 };
};

PMD.getCollectableTargetSub = function (buildingId, raw, bData) {
  var dur = PMD.formatProdDuration(PMD.getRawProductionDurationSec(raw));
  var sum = PMD.summarizeCollectableReward(bData, raw);
  return '✅ ' + (dur ? (dur + ' • ') : '') + sum.label;
};

PMD.getCollectableBuildings = function () {
  if (!globalThis.FH || !FH.Main || FH.ActiveMap === 'OtherPlayer') return [];
  if (typeof CityMap === 'undefined' || !CityMap.buildingData) {
    if (!PMD.prepareCityBuildingData()) return [];
  }
  var bMap = CityMap.buildingData || {};
  var rawMap = FH.Main.CityMapData || {};
  var nowSec = PMD.getNowUnixSec();
  var list = [];

  var ids = Object.keys(bMap);
  for (var i = 0; i < ids.length; i++) {
    var b = bMap[ids[i]];
    if (!b) continue;
    var raw = rawMap[b.id];
    if (!PMD.isRawBuildingCollectable(raw, b, nowSec)) continue;
    var durLabel = PMD.formatProdDuration(PMD.getRawProductionDurationSec(raw));
    var reward = PMD.summarizeCollectableReward(b, raw);
    list.push({
      id: b.id,
      name: b.name || (raw && raw.cityentity_id) || ('#' + b.id),
      isPolivated: b.state ? b.state.isPolivated : undefined,
      durLabel: durLabel,
      rewardLabel: reward.label,
      score: reward.score
    });
  }

  list.sort(function (a, b) {
    if (b.score !== a.score) return b.score - a.score;
    return String(a.name).localeCompare(String(b.name), 'cs');
  });
  return list;
};

PMD.escapeHtmlText = function (str) {
  return String(str == null ? '' : str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
};

PMD.insertCustomExtraTabs = function (collectCount, diaCount, activeTabId) {
  if (!globalThis.jQuery || !globalThis.FH || FH.ActiveMap === 'OtherPlayer') return;
  var $ul = $('#citymapExtraBody .tabs ul.horizontal');
  if ($ul.length === 0) return;

  $ul.find('li.pm-collectable-tab, li.pm-diabuildings-tab').remove();
  if (activeTabId === 'collectable' || activeTabId === 'pm_diamonds') $ul.find('li').removeClass('active');

  var colCls = 'pm-collectable-tab' + (activeTabId === 'collectable' ? ' active' : '') + (collectCount > 0 ? ' has-ready' : '');
  var $colLi = $('<li class="' + colCls + '" data-original-title="Dokončené výroby ke sběru" onclick="CityMap.buildingGroupList(\'collectable\')"><span>📦 ' + collectCount + '</span></li>');

  var diaCls = 'pm-diabuildings-tab' + (activeTabId === 'pm_diamonds' ? ' active' : '') + (diaCount > 0 ? ' has-dia' : '');
  var $diaLi = $('<li class="' + diaCls + '" data-original-title="Budovy s vylosovanými diamanty (hotové i běžící)" onclick="CityMap.buildingGroupList(\'pm_diamonds\')"><span>💎 ' + diaCount + '</span></li>');

  var $after = $ul.find('li[onclick*="\'decayed\'"], li[onclick*="\'ascendable\'"], li[onclick*="\'limited\'"]').last();
  if ($after.length > 0) {
    $colLi.insertAfter($after);
    $diaLi.insertAfter($colLi);
  } else {
    $ul.prepend($diaLi);
    $ul.prepend($colLi);
  }

  if (typeof $colLi.tooltip === 'function') {
    try { $colLi.tooltip({ container: 'body' }); $diaLi.tooltip({ container: 'body' }); } catch (e) {}
  }
  PMD.lastKnownCollectableCount = collectCount;
  PMD.lastKnownDiaTabCount = diaCount;
};

PMD.renderDiaExtraTable = function (diaItems, savedFilter) {
  if (!globalThis.jQuery) return;
  var totalDia = 0;
  for (var t = 0; t < diaItems.length; t++) totalDia += diaItems[t].diamonds;
  var headExtra = totalDia > 0 ? (' — celkem +' + totalDia + ' 💎') : '';
  $('#citymapExtra .title').text('Budovy s diamanty (' + diaItems.length + headExtra + ')');

  var html = [
    '<table class="foe-table text-smaller"><thead><tr>',
    '<th>Budova</th>',
    '<th class="text-right tdmin">Diamanty</th>',
    '<th class="text-right tdmin">Stav</th>',
    '</tr></thead><tbody>'
  ];

  if (diaItems.length === 0) {
    html.push('<tr><td colspan="3" class="pm-col-empty">Žádná studánka ani jiná budova teď nemá v běžící či hotové výrobě diamanty.</td></tr>');
  } else {
    for (var i = 0; i < diaItems.length; i++) {
      var it = diaItems[i];
      var bgTag = it.isBg2x ? '<span class="pm-col-dur" title="Lze zdvojnásobit Modrou galaxií">2× MG</span>' : '';
      var stText = it.isReady ? '✅ Hotovo' : ('⏳ ' + (it.timeLabel || 'běží'));
      var stCls = it.isReady ? 'pm-dia-ready' : 'pm-dia-wait';
      var searchKey = (it.name + ' ' + it.diamonds + ' ' + stText).toLowerCase();
      html.push(
        '<tr data-pm-bid="' + it.id + '" data-name="' + PMD.escapeHtmlText(searchKey) + '" onmouseenter="CityMap.hoverHighlightBuilding(' + it.id + ', true)" onmouseleave="CityMap.hoverHighlightBuilding(' + it.id + ', false)">' +
        '<td>' + PMD.escapeHtmlText(it.name) + bgTag + '</td>' +
        '<td class="text-right pm-dia-amt">+' + it.diamonds + ' 💎</td>' +
        '<td class="text-right ' + stCls + '">' + PMD.escapeHtmlText(stText) + '</td>' +
        '</tr>'
      );
    }
  }
  html.push('</tbody></table>');

  var $oldTable = $('#citymapExtraBody table.foe-table');
  if ($oldTable.length > 0) $oldTable.replaceWith(html.join(''));
  else $('#citymapExtraBody').append(html.join(''));

  var $rows = $('#citymapExtraBody .foe-table tbody tr[data-pm-bid]');
  var $inp = $('#citymapExtraBody .nameFilter');
  $inp.off('input').val(savedFilter || '').on('input', function () {
    var term = String(this.value || '').toLowerCase();
    $rows.each(function () {
      var dn = this.getAttribute('data-name') || '';
      this.style.display = dn.indexOf(term) !== -1 ? '' : 'none';
    });
  }).trigger('input');
};

PMD.renderCollectableExtraTable = function (items, savedFilter) {
  if (!globalThis.jQuery) return;
  $('#citymapExtra .title').text('Dokončené výroby ke sběru (' + items.length + ')');

  var html = [
    '<table class="foe-table text-smaller"><thead><tr>',
    '<th class="pm-col-mot"></th>',
    '<th>Budova</th>',
    '<th class="text-right tdmin">Ke sběru</th>',
    '</tr></thead><tbody>'
  ];

  if (items.length === 0) {
    html.push('<tr><td colspan="3" class="pm-col-empty">Žádná budova teď nemá dokončenou výrobu ke sběru.</td></tr>');
  } else {
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      var searchKey = (it.name + ' ' + it.durLabel + ' ' + it.rewardLabel).toLowerCase();
      var mot = it.isPolivated === true ? '★' : (it.isPolivated === false ? '☆' : '');
      var durHtml = it.durLabel ? ('<span class="pm-col-dur">' + PMD.escapeHtmlText(it.durLabel) + '</span>') : '';
      html.push(
        '<tr data-pm-bid="' + it.id + '" data-name="' + PMD.escapeHtmlText(searchKey) + '" onmouseenter="CityMap.hoverHighlightBuilding(' + it.id + ', true)" onmouseleave="CityMap.hoverHighlightBuilding(' + it.id + ', false)">' +
        '<td class="pm-col-mot">' + mot + '</td>' +
        '<td>' + PMD.escapeHtmlText(it.name) + durHtml + '</td>' +
        '<td class="text-right pm-col-reward">' + PMD.escapeHtmlText(it.rewardLabel) + '</td>' +
        '</tr>'
      );
    }
  }
  html.push('</tbody></table>');

  var $oldTable = $('#citymapExtraBody table.foe-table');
  if ($oldTable.length > 0) $oldTable.replaceWith(html.join(''));
  else $('#citymapExtraBody').append(html.join(''));

  var $rows = $('#citymapExtraBody .foe-table tbody tr[data-pm-bid]');
  var $inp = $('#citymapExtraBody .nameFilter');
  $inp.off('input').val(savedFilter || '').on('input', function () {
    var term = String(this.value || '').toLowerCase();
    $rows.each(function () {
      var dn = this.getAttribute('data-name') || '';
      this.style.display = dn.indexOf(term) !== -1 ? '' : 'none';
    });
  }).trigger('input');
};

PMD.tickCollectableTabBadge = function () {
  if (!globalThis.jQuery || $('#citymapExtra').length === 0 || FH.ActiveMap === 'OtherPlayer') return;
  var items = PMD.getCollectableBuildings();
  var diaItems = (typeof PMD.getDiamondProducingBuildings === 'function') ? PMD.getDiamondProducingBuildings() : [];
  if (items.length === PMD.lastKnownCollectableCount && diaItems.length === PMD.lastKnownDiaTabCount) return;
  var activeId = PMD.getActiveExtraTabId();
  if (activeId === 'collectable' || activeId === 'pm_diamonds') {
    PMD.refreshOpenExtraPanel();
  } else {
    PMD.insertCustomExtraTabs(items.length, diaItems.length, activeId);
  }
};

PMD.installCollectableTabHook = function () {
  if (PMD.collectableTabHooked) return true;
  if (typeof CityMap === 'undefined' || typeof CityMap.buildingGroupList !== 'function') return false;

  var baseFn = CityMap.buildingGroupList;
  CityMap.buildingGroupList = async function (type) {
    var ownCity = Boolean(globalThis.FH && FH.ActiveMap !== 'OtherPlayer');
    if ((type === 'collectable' || type === 'pm_diamonds') && ownCity) {
      var savedFilter = globalThis.jQuery ? ($('#citymapExtraBody .nameFilter').val() || '') : '';
      PMD.prepareCityBuildingData();
      var readyItems = PMD.getCollectableBuildings();
      var diaItems = (typeof PMD.getDiamondProducingBuildings === 'function') ? PMD.getDiamondProducingBuildings() : [];
      var res = await baseFn.call(this, 'all');
      PMD.insertCustomExtraTabs(readyItems.length, diaItems.length, type);
      if (type === 'pm_diamonds') PMD.renderDiaExtraTable(diaItems, savedFilter);
      else PMD.renderCollectableExtraTable(readyItems, savedFilter);
      if (typeof PMD.syncSelectedRowInExtra === 'function') PMD.syncSelectedRowInExtra();
      return res;
    }

    var out = await baseFn.apply(this, arguments);
    if (ownCity) {
      var list = PMD.getCollectableBuildings();
      var dList = (typeof PMD.getDiamondProducingBuildings === 'function') ? PMD.getDiamondProducingBuildings() : [];
      PMD.insertCustomExtraTabs(list.length, dList.length, type || 'limited');
    }
    if (typeof PMD.syncSelectedRowInExtra === 'function') PMD.syncSelectedRowInExtra();
    return out;
  };

  PMD.collectableTabHooked = true;
  return true;
};

PMD.bootCollectableTab = function () {
  PMD.injectCollectableTabStyles();
  if (!PMD.installCollectableTabHook()) {
    var tries = 0;
    var t = setInterval(function () {
      tries++;
      if (PMD.installCollectableTabHook() || tries > 80) clearInterval(t);
    }, 250);
  }
};

PMD.bootCollectableTab();


var PMD = globalThis.__PM_DIAMANTY_NS__ || (globalThis.__PM_DIAMANTY_NS__ = {});

PMD.diaWellsMenuHooked = false;
PMD.diaWellsRadarActive = false;
PMD.diaWellsRaf = null;
PMD.diaWellsItems = [];
PMD.diaWellsNodePool = {};

PMD.DIA_WELLS_ICON_SVG = [
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs>',
  '<radialGradient id="pmdwGlow" cx="50%" cy="42%" r="52%"><stop offset="0%" stop-color="#38bdf8" stop-opacity="0.55"/><stop offset="100%" stop-color="#0369a1" stop-opacity="0"/></radialGradient>',
  '<linearGradient id="pmdwStone" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#fde68a"/><stop offset="50%" stop-color="#d97706"/><stop offset="100%" stop-color="#78350f"/></linearGradient>',
  '<linearGradient id="pmdwWater" x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0%" stop-color="#7dd3fc"/><stop offset="100%" stop-color="#0284c7"/></linearGradient>',
  '<linearGradient id="pmdwGemT" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#ffffff"/><stop offset="100%" stop-color="#38bdf8"/></linearGradient>',
  '<linearGradient id="pmdwGemB" x1="50%" y1="0%" x2="50%" y2="100%"><stop offset="0%" stop-color="#38bdf8"/><stop offset="100%" stop-color="#1d4ed8"/></linearGradient>',
  '</defs><circle cx="32" cy="31" r="29" fill="url(#pmdwGlow)"/>',
  '<path d="M13,34 C7,27 11,17 20,23" fill="none" stroke="#7dd3fc" stroke-width="2.2" stroke-linecap="round"/>',
  '<path d="M51,34 C57,27 53,17 44,23" fill="none" stroke="#7dd3fc" stroke-width="2.2" stroke-linecap="round"/>',
  '<polygon points="24,8 40,8 47,16 32,33 17,16" fill="url(#pmdwGemB)" stroke="#e0f2fe" stroke-width="1.4" stroke-linejoin="round"/>',
  '<polygon points="24,8 40,8 37,16 27,16" fill="url(#pmdwGemT)"/><polyline points="17,16 47,16" fill="none" stroke="#e0f2fe" stroke-width="1"/>',
  '<ellipse cx="32" cy="41" rx="22" ry="6" fill="url(#pmdwWater)" stroke="#bae6fd" stroke-width="1.2"/>',
  '<path d="M10,41 L14,53 C16,57 48,57 50,53 L54,41 C48,46 16,46 10,41 Z" fill="url(#pmdwStone)" stroke="#fef3c7" stroke-width="1.2" stroke-linejoin="round"/>',
  '<rect x="17" y="53" width="30" height="5" rx="2.5" fill="url(#pmdwStone)" stroke="#fde68a" stroke-width="1"/></svg>'
].join('');

PMD.DIA_WELLS_ICON_URI = 'data:image/svg+xml;utf8,' + encodeURIComponent(PMD.DIA_WELLS_ICON_SVG);

PMD.injectDiaWellsStyles = function () {
  if (document.getElementById('pm-diawells-radar-styles')) return;
  var css = [
    '#pmDiaWells-Btn > span.pm-dw-btn-icon, #setting-pmDiaWells-Btn > span { display: block; width: 100%; height: 100%; background-image: url("' + PMD.DIA_WELLS_ICON_URI + '") !important; background-repeat: no-repeat !important; background-position: center center !important; background-size: 80% 80% !important; cursor: pointer; }',
    '#pmDiaWells-Btn:hover > span.pm-dw-btn-icon, #setting-pmDiaWells-Btn:hover > span { filter: brightness(1.15) drop-shadow(0 0 5px rgba(56, 189, 248, 0.7)); }',
    '#pmDiaWells-Btn.pm-diawells-active { box-shadow: inset 0 0 0 2px #38bdf8, 0 0 10px rgba(56, 189, 248, 0.75) !important; border-radius: 5px; }',
    '#pm-diawells-counter.hud-counter { pointer-events: none; font-weight: 700; padding: 0 4px; min-width: 16px; text-align: center; }',
    '#pm-diawells-counter.pm-dw-cnt-ready { background: linear-gradient(180deg, #10b981, #047857) !important; color: #ffffff !important; border: 1px solid #6ee7b7 !important; }',
    '#pm-diawells-counter.pm-dw-cnt-wait { background: linear-gradient(180deg, #0284c7, #0369a1) !important; color: #ffffff !important; border: 1px solid #7dd3fc !important; }',
    '#pm-diawells-layer { position: fixed; z-index: 100; pointer-events: none; overflow: hidden; }',
    '#pm-diawells-layer .pm-dw-svg { position: absolute; left: 0; top: 0; width: 100%; height: 100%; overflow: visible; }',
    '#pm-diawells-layer .pm-dw-poly-glow { fill: rgba(56, 189, 248, 0.16); stroke: rgba(14, 165, 233, 0.58); stroke-width: 7; stroke-linejoin: round; filter: drop-shadow(0 0 8px rgba(56, 189, 248, 0.85)); }',
    '#pm-diawells-layer .pm-dw-poly-glow.is-ready { fill: rgba(16, 185, 129, 0.18); stroke: rgba(16, 185, 129, 0.62); filter: drop-shadow(0 0 9px rgba(16, 185, 129, 0.9)); }',
    '#pm-diawells-layer .pm-dw-poly { fill: rgba(186, 230, 253, 0.18); stroke: #7dd3fc; stroke-width: 2.6; stroke-linejoin: round; stroke-dasharray: 8 4; animation: pmCtDash 1.1s linear infinite; }',
    '#pm-diawells-layer .pm-dw-poly.is-ready { fill: rgba(167, 243, 208, 0.22); stroke: #6ee7b7; }',
    '#pm-diawells-layer .pm-dw-beam { stroke: #38bdf8; stroke-width: 2.2; stroke-dasharray: 4 3; filter: drop-shadow(0 0 4px rgba(56, 189, 248, 0.9)); }',
    '#pm-diawells-layer .pm-dw-beam.is-ready { stroke: #34d399; filter: drop-shadow(0 0 4px rgba(16, 185, 129, 0.9)); }',
    '#pm-diawells-layer .pm-dw-ring { fill: rgba(239, 68, 68, 0.18); stroke: #ef4444; stroke-width: 2.6; transform-box: fill-box; transform-origin: center; animation: pmCtPulse 1.25s ease-in-out infinite; }',
    '#pm-diawells-layer .pm-dw-pin { position: absolute; transform: translate(-50%, -100%); display: flex; flex-direction: column; align-items: center; gap: 3px; pointer-events: none; }',
    '#pm-diawells-layer .pm-dw-pill { background: linear-gradient(180deg, rgba(15, 23, 42, 0.94), rgba(30, 41, 59, 0.94)); color: #e0f2fe; border: 1.5px solid #38bdf8; border-radius: 999px; padding: 4px 11px; font-size: 12.5px; font-weight: 800; white-space: nowrap; box-shadow: 0 4px 14px rgba(0, 0, 0, 0.7), 0 0 12px rgba(56, 189, 248, 0.45); display: inline-flex; align-items: center; gap: 6px; }',
    '#pm-diawells-layer .pm-dw-pill.is-ready { border-color: #34d399; color: #d1fae5; box-shadow: 0 4px 14px rgba(0, 0, 0, 0.7), 0 0 12px rgba(16, 185, 129, 0.55); }',
    '#pm-diawells-layer .pm-dw-bname { color: #fef3c7; font-weight: 700; }',
    '#pm-diawells-layer .pm-dw-time { font-size: 11px; font-weight: 600; color: #bae6fd; }',
    '#pm-diawells-layer .pm-dw-pill.is-ready .pm-dw-time { color: #6ee7b7; }',
    '#pm-diawells-layer .pm-dw-bg2x { background: rgba(139, 92, 246, 0.35); border: 1px solid #c4b5fd; color: #ede9fe; border-radius: 4px; padding: 0 4px; font-size: 10px; font-weight: 800; }',
    '#pm-diawells-layer .pm-dw-bullseye { font-size: 24px; line-height: 1; filter: drop-shadow(0 2px 6px rgba(0, 0, 0, 0.85)) drop-shadow(0 0 8px rgba(239, 68, 68, 0.75)); animation: pmCtBounce 1.1s ease-in-out infinite; }',
    '#pm-diawells-layer .pm-dw-edge { position: absolute; transform: translate(-50%, -50%); background: linear-gradient(180deg, rgba(8, 47, 73, 0.95), rgba(15, 23, 42, 0.95)); color: #e0f2fe; border: 2px solid #38bdf8; border-radius: 999px; padding: 5px 12px; font-size: 12.5px; font-weight: 800; white-space: nowrap; box-shadow: 0 4px 16px rgba(0, 0, 0, 0.7), 0 0 14px rgba(56, 189, 248, 0.55); display: inline-flex; align-items: center; gap: 7px; }',
    '#pm-diawells-layer .pm-dw-edge.is-ready { border-color: #34d399; color: #d1fae5; }',
    '#pm-diawells-layer .pm-dw-arrow { display: inline-block; font-size: 16px; line-height: 1; color: #fde047; }'
  ].join('\n');
  var styleEl = document.createElement('style');
  styleEl.id = 'pm-diawells-radar-styles';
  styleEl.textContent = css;
  (document.head || document.documentElement).appendChild(styleEl);
};

PMD.isWellNonBoostableByBg = function (metaId, metaType) {
  if (metaType === 'greatbuilding' || metaType === 'main_building') return true;
  var id = String(metaId || '');
  return id.indexOf('CastleSystem') !== -1 ||
         id.indexOf('L_AllAge_EasterBonus1') !== -1 ||
         id.indexOf('L_AllAge_Expedition16') !== -1 ||
         id.indexOf('L_AllAge_ShahBonus17') !== -1;
};

PMD.formatRemainingShort = function (remSec) {
  var s = Math.max(0, Math.floor(Number(remSec || 0)));
  if (s <= 0) return 'Hotovo';
  var h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60);
  if (h > 0) return h + 'h ' + (m < 10 ? '0' + m : m) + 'm';
  if (m > 0) return m + 'm';
  return s + 's';
};

PMD.getBuildingCurrentDiamonds = function (raw, meta) {
  if (!raw || !raw.state) return 0;
  var st = raw.state, stClass = String(st.__class__ || '');
  if (stClass === 'IdleState' || stClass === 'ConstructionState' || stClass === 'UnconnectedState' || stClass === 'PlunderedState') return 0;

  var dia = 0;
  if (st.current_product) {
    var cpArr = Array.isArray(st.current_product.products) ? st.current_product.products : [st.current_product];
    for (var i = 0; i < cpArr.length; i++) {
      var cp = cpArr[i];
      if (!cp) continue;
      if (cp.product && cp.product.resources && Number(cp.product.resources.premium) > 0) dia += Number(cp.product.resources.premium);
      else if (cp.resources && Number(cp.resources.premium) > 0) dia += Number(cp.resources.premium);
      else if (cp.revenue && cp.revenue.resources && Number(cp.revenue.resources.premium) > 0) dia += Number(cp.revenue.resources.premium);
    }
  }

  if (dia === 0 && st.productionOption && Array.isArray(st.productionOption.products)) {
    var eraKey = (typeof Technologies !== 'undefined' && Technologies && typeof Technologies.getEraName === 'function')
      ? Technologies.getEraName(raw.cityentity_id, raw.level)
      : ((globalThis.FH && FH.CurrentEra) || 'AllAge');
    var comp = (meta && meta.components) || {};
    var eraLookup = (comp[eraKey] && comp[eraKey].lookup && comp[eraKey].lookup.rewards) || {};
    var allLookup = (comp.AllAge && comp.AllAge.lookup && comp.AllAge.lookup.rewards) || {};

    var poArr = st.productionOption.products;
    for (var j = 0; j < poArr.length; j++) {
      var po = poArr[j];
      if (!po) continue;
      if (po.playerResources && po.playerResources.resources && Number(po.playerResources.resources.premium) > 0) {
        dia += Number(po.playerResources.resources.premium);
      } else if (po.type === 'genericReward' && po.reward) {
        var lk = eraLookup[po.reward.id] || allLookup[po.reward.id] || po.reward;
        if (lk && (lk.subType === 'premium' || (lk.type === 'resource' && String(lk.id || '').indexOf('premium') !== -1))) {
          dia += Number(lk.totalAmount || lk.amount || po.reward.amount || 0);
        } else if (lk && lk.resources && Number(lk.resources.premium) > 0) {
          dia += Number(lk.resources.premium);
        }
      }
    }
  }

  if (dia === 0 && typeof CityMap !== 'undefined' && CityMap.buildingData && CityMap.buildingData[raw.id]) {
    var bProds = (CityMap.buildingData[raw.id].state && CityMap.buildingData[raw.id].state.production) || [];
    for (var k = 0; k < bProds.length; k++) {
      var bp = bProds[k];
      if (!bp || !bp.resources) continue;
      if (bp.type === 'resources' && Number(bp.resources.premium) > 0) dia += Number(bp.resources.premium);
      else if (bp.type === 'genericReward' && bp.resources.subType === 'premium') dia += Number(bp.resources.amount || 0);
    }
  }
  return Math.round(dia);
};

PMD.getDiamondProducingBuildings = function () {
  if (!globalThis.FH || !FH.Main || !FH.Main.CityMapData || !FH.Main.CityEntities) return [];
  if (PMD.actualIsoGrid === 'OtherPlayer') return [];
  var entities = FH.Main.CityEntities, vals = Object.values(FH.Main.CityMapData);
  var nowSec = PMD.getNowUnixSec(), out = [];

  for (var i = 0; i < vals.length; i++) {
    var raw = vals[i];
    if (!raw || !raw.cityentity_id) continue;
    var meta = entities[raw.cityentity_id];
    if (!meta || meta.type === 'street' || PMD.FIXED_BUILDING_TYPES.indexOf(meta.type) !== -1) continue;
    var dia = PMD.getBuildingCurrentDiamonds(raw, meta);
    if (!(dia > 0)) continue;

    var st = raw.state || {}, nextAt = Number(st.next_state_transition_at || 0);
    var isReady = (st.__class__ === 'ProductionFinishedState') || (st.__class__ === 'ProducingState' && nextAt > 0 && nextAt <= nowSec);
    var remSec = isReady ? 0 : (nextAt > nowSec ? (nextAt - nowSec) : Number(st.next_state_transition_in || 0));
    var placeSize = meta.components && meta.components.AllAge && meta.components.AllAge.placement && meta.components.AllAge.placement.size;
    var width = Number(meta.width || (placeSize && placeSize.x) || 1);
    var length = Number(meta.length || (placeSize && placeSize.y) || 1);
    var bx = (raw.x !== undefined) ? Number(raw.x) : Number((raw.position && raw.position.x) || 0);
    var by = (raw.y !== undefined) ? Number(raw.y) : Number((raw.position && raw.position.y) || 0);

    out.push({
      id: raw.id, name: meta.name || raw.cityentity_id,
      x: bx, y: by, width: width, length: length,
      diamonds: dia, isReady: isReady, nextAt: nextAt, remSec: remSec,
      timeLabel: isReady ? 'Hotovo' : PMD.formatRemainingShort(remSec),
      isBg2x: !PMD.isWellNonBoostableByBg(raw.cityentity_id, meta.type)
    });
  }
  out.sort(function (a, b) {
    if (a.isReady !== b.isReady) return a.isReady ? -1 : 1;
    if (a.remSec !== b.remSec) return a.remSec - b.remSec;
    return b.diamonds - a.diamonds;
  });
  return out;
};

PMD.updateDiaWellsHudCounter = function () {
  if (!globalThis.jQuery) return;
  var $cnt = $('#pm-diawells-counter'), $btn = $('#pmDiaWells-Btn');
  if ($cnt.length === 0) return;
  if (!globalThis.FH || !FH.Main || !FH.Main.CityEntities || Object.keys(FH.Main.CityEntities).length === 0) {
    $cnt.hide(); return;
  }
  var list = PMD.getDiamondProducingBuildings(), readyCnt = 0, totalDia = 0;
  for (var i = 0; i < list.length; i++) { totalDia += list[i].diamonds; if (list[i].isReady) readyCnt++; }
  $cnt.removeClass('pm-dw-cnt-ready pm-dw-cnt-wait');
  if (list.length > 0) $cnt.text(String(list.length)).addClass(readyCnt > 0 ? 'pm-dw-cnt-ready' : 'pm-dw-cnt-wait').show();
  else $cnt.text('0').show();
  $btn.toggleClass('pm-diawells-active', Boolean(PMD.diaWellsRadarActive));
  $btn.attr('data-pmdw-summary', 'Budovy s dia: ' + list.length + ' (+' + totalDia + ' 💎) | Hotovo: ' + readyCnt);
};

PMD.ensureDiaWellsLayer = function () {
  var layer = document.getElementById('pm-diawells-layer');
  if (layer) return layer;
  layer = document.createElement('div');
  layer.id = 'pm-diawells-layer';
  layer.innerHTML = '<svg class="pm-dw-svg" xmlns="http://www.w3.org/2000/svg"></svg><div class="pm-dw-pins"></div><div class="pm-dw-edges"></div>';
  var host = document.getElementById('container');
  if (host && host.parentNode) host.parentNode.insertBefore(layer, host.nextSibling);
  else document.body.appendChild(layer);
  return layer;
};

PMD.stopDiaWellsRadar = function () {
  PMD.diaWellsRadarActive = false;
  if (PMD.diaWellsRaf) { cancelAnimationFrame(PMD.diaWellsRaf); PMD.diaWellsRaf = null; }
  PMD.diaWellsNodePool = {};
  var layer = document.getElementById('pm-diawells-layer');
  if (layer) layer.remove();
  PMD.updateDiaWellsHudCounter();
};

PMD.refreshDiaWellsRadarData = function () {
  PMD.diaWellsItems = PMD.getDiamondProducingBuildings();
  if (PMD.diaWellsRadarActive && PMD.diaWellsItems.length === 0) PMD.stopDiaWellsRadar();
};

PMD.makeSvgEl = function (tag, cls) {
  var el = document.createElementNS ? document.createElementNS('http://www.w3.org/2000/svg', tag) : document.createElement(tag);
  if (cls) el.setAttribute('class', cls);
  return el;
};

PMD.getOrCreateDiaWellNodes = function (layer, item) {
  var key = String(item.id);
  if (PMD.diaWellsNodePool[key]) return PMD.diaWellsNodePool[key];
  var grp = PMD.makeSvgEl('g', 'pm-dw-grp');
  var polyGlow = PMD.makeSvgEl('polygon', 'pm-dw-poly-glow');
  var poly = PMD.makeSvgEl('polygon', 'pm-dw-poly');
  var beam = PMD.makeSvgEl('line', 'pm-dw-beam');
  var ring = PMD.makeSvgEl('circle', 'pm-dw-ring');
  grp.appendChild(polyGlow); grp.appendChild(poly); grp.appendChild(beam); grp.appendChild(ring);
  layer.querySelector('.pm-dw-svg').appendChild(grp);

  var pin = document.createElement('div');
  pin.className = 'pm-dw-pin';
  pin.innerHTML = '<div class="pm-dw-pill"><span class="pm-dw-bname"></span><span class="pm-dw-amt"></span><span class="pm-dw-bg2x" style="display:none">2×</span><span class="pm-dw-time"></span></div><div class="pm-dw-bullseye">🎯</div>';
  layer.querySelector('.pm-dw-pins').appendChild(pin);

  var edge = document.createElement('div');
  edge.className = 'pm-dw-edge';
  edge.innerHTML = '<span>🎯</span><span class="pm-dw-eamt"></span><span class="pm-dw-ename"></span><span class="pm-dw-arrow">➤</span>';
  layer.querySelector('.pm-dw-edges').appendChild(edge);

  PMD.diaWellsNodePool[key] = { grp: grp, polyGlow: polyGlow, poly: poly, beam: beam, ring: ring, pin: pin, edge: edge };
  return PMD.diaWellsNodePool[key];
};

PMD.renderDiaWellsFrame = function () {
  if (!PMD.diaWellsRadarActive) { PMD.diaWellsRaf = null; return; }
  var items = PMD.diaWellsItems;
  if (!items || items.length === 0) { PMD.stopDiaWellsRadar(); return; }

  var layer = PMD.ensureDiaWellsLayer();
  var canvas = document.querySelector('#openfl-content canvas');
  var rect = canvas ? canvas.getBoundingClientRect() : null;
  var mapOk = typeof PMD.isMainCityVisualActive === 'function' ? PMD.isMainCityVisualActive() : true;
  var scene = (rect && mapOk && !PMD.isGameModalOpen()) ? PMD.getActiveIsoScene() : null;
  var basis = (scene && typeof PMD.computeIsoBasis === 'function') ? PMD.computeIsoBasis(scene, rect) : null;

  if (!basis) {
    layer.style.display = 'none';
    PMD.diaWellsRaf = requestAnimationFrame(PMD.renderDiaWellsFrame);
    return;
  }

  layer.style.display = 'block';
  layer.style.left = rect.left + 'px'; layer.style.top = rect.top + 'px';
  layer.style.width = rect.width + 'px'; layer.style.height = rect.height + 'px';

  var nowSec = PMD.getNowUnixSec(), activeKeys = {}, offIdx = 0;

  for (var i = 0; i < items.length; i++) {
    var it = items[i];
    activeKeys[String(it.id)] = 1;
    var nodes = PMD.getOrCreateDiaWellNodes(layer, it);
    var isReadyNow = it.isReady || (it.nextAt > 0 && it.nextAt <= nowSec);
    var remNow = isReadyNow ? 0 : (it.nextAt > nowSec ? (it.nextAt - nowSec) : it.remSec);
    var timeTxt = '• ' + (isReadyNow ? '✅ Hotovo' : ('⏳ ' + PMD.formatRemainingShort(remNow)));

    var p00 = basis.project(it.x, it.y), p10 = basis.project(it.x + it.width, it.y);
    var p11 = basis.project(it.x + it.width, it.y + it.length), p01 = basis.project(it.x, it.y + it.length);
    var pc = basis.project(it.x + it.width * 0.5, it.y + it.length * 0.5);
    var cx = pc.x, cy = pc.y;
    var bounds = PMD.getSafeEdgeBounds ? PMD.getSafeEdgeBounds(rect, offIdx) : { minX: 95, maxX: Math.max(110, rect.width - 135), minY: 78, maxY: Math.max(98, rect.height - 78), extraRect: null };
    var inView = isFinite(cx) && isFinite(cy) && cx >= 34 && cx <= rect.width - 54 && cy >= 52 && cy <= rect.height - 42;
    var covered = inView && PMD.isPointCoveredByExtra && PMD.isPointCoveredByExtra(cx, cy, bounds.extraRect);

    if (inView) {
      var pts = p00.x.toFixed(1) + ',' + p00.y.toFixed(1) + ' ' + p10.x.toFixed(1) + ',' + p10.y.toFixed(1) + ' ' +
                p11.x.toFixed(1) + ',' + p11.y.toFixed(1) + ' ' + p01.x.toFixed(1) + ',' + p01.y.toFixed(1);
      var polyH = Math.max(24, Math.abs(p11.y - p00.y));
      var pinY = cy - Math.min(52, Math.max(18, polyH * 0.36));
      var ringR = Math.max(13, Math.min(34, Math.hypot(p10.x - p01.x, p11.y - p00.y) * 0.22));
      var rSuffix = isReadyNow ? ' is-ready' : '';

      nodes.grp.style.display = '';
      nodes.polyGlow.setAttribute('class', 'pm-dw-poly-glow' + rSuffix);
      nodes.polyGlow.setAttribute('points', pts);
      nodes.poly.setAttribute('class', 'pm-dw-poly' + rSuffix);
      nodes.poly.setAttribute('points', pts);
      nodes.beam.setAttribute('class', 'pm-dw-beam' + rSuffix);
      nodes.beam.setAttribute('x1', cx.toFixed(1)); nodes.beam.setAttribute('y1', cy.toFixed(1));
      nodes.beam.setAttribute('x2', cx.toFixed(1)); nodes.beam.setAttribute('y2', pinY.toFixed(1));
      nodes.ring.setAttribute('cx', cx.toFixed(1)); nodes.ring.setAttribute('cy', cy.toFixed(1));
      nodes.ring.setAttribute('r', ringR.toFixed(1));

      nodes.pin.style.display = 'flex';
      nodes.pin.style.left = cx.toFixed(1) + 'px'; nodes.pin.style.top = pinY.toFixed(1) + 'px';
      nodes.pin.querySelector('.pm-dw-pill').className = 'pm-dw-pill' + rSuffix;
      var bnEl = nodes.pin.querySelector('.pm-dw-bname');
      if (bnEl.textContent !== it.name) bnEl.textContent = it.name;
      var amtEl = nodes.pin.querySelector('.pm-dw-amt'), amtTxt = '• 💎 +' + it.diamonds;
      if (amtEl.textContent !== amtTxt) amtEl.textContent = amtTxt;
      nodes.pin.querySelector('.pm-dw-bg2x').style.display = it.isBg2x ? '' : 'none';
      var tmEl = nodes.pin.querySelector('.pm-dw-time');
      if (tmEl.textContent !== timeTxt) tmEl.textContent = timeTxt;
    } else {
      nodes.grp.style.display = 'none';
      nodes.pin.style.display = 'none';
    }

    if (!inView || covered) {
      offIdx++;
      nodes.edge.style.display = 'inline-flex';
      nodes.edge.className = 'pm-dw-edge' + (isReadyNow ? ' is-ready' : '');
      var cbx = (bounds.minX + bounds.maxX) * 0.5, cby = (bounds.minY + bounds.maxY) * 0.5;
      var dx = cx - cbx, dy = cy - cby, ang = Math.atan2(dy, dx) * 180 / Math.PI;
      var halfW = (bounds.maxX - bounds.minX) * 0.5, halfH = (bounds.maxY - bounds.minY) * 0.5;
      var k = Math.min(1, Math.abs(dx) > 0.001 ? halfW / Math.abs(dx) : 9999, Math.abs(dy) > 0.001 ? halfH / Math.abs(dy) : 9999);
      nodes.edge.style.left = (cbx + dx * k).toFixed(1) + 'px';
      nodes.edge.style.top = (cby + dy * k).toFixed(1) + 'px';
      nodes.edge.querySelector('.pm-dw-eamt').textContent = '💎 +' + it.diamonds;
      nodes.edge.querySelector('.pm-dw-ename').textContent = it.name + (covered ? ' (pod oknem)' : '') + (isReadyNow ? ' ✅' : '');
      nodes.edge.querySelector('.pm-dw-arrow').style.transform = 'rotate(' + ang.toFixed(1) + 'deg)';
    } else {
      nodes.edge.style.display = 'none';
    }
  }

  var poolKeys = Object.keys(PMD.diaWellsNodePool);
  for (var p = 0; p < poolKeys.length; p++) {
    if (!activeKeys[poolKeys[p]]) {
      var stale = PMD.diaWellsNodePool[poolKeys[p]];
      stale.grp.remove(); stale.pin.remove(); stale.edge.remove();
      delete PMD.diaWellsNodePool[poolKeys[p]];
    }
  }

  PMD.diaWellsRaf = requestAnimationFrame(PMD.renderDiaWellsFrame);
};

PMD.toggleDiaWellsRadar = function () {
  if (PMD.diaWellsRadarActive) {
    PMD.stopDiaWellsRadar();
    return;
  }
  PMD.diaWellsItems = PMD.getDiamondProducingBuildings();
  if (PMD.diaWellsItems.length === 0) {
    PMD.updateDiaWellsHudCounter();
    if (globalThis.FH && FH.HTML && typeof FH.HTML.ShowToastMsg === 'function') {
      FH.HTML.ShowToastMsg({
        head: '💎 Studánky a budovy s diamanty',
        text: 'V tomto městě teď žádná studánka, fontána ani jiná budova nemá v běžící či hotové výrobě diamanty.',
        type: 'info',
        hideAfter: 3200
      });
    }
    return;
  }
  PMD.diaWellsRadarActive = true;
  PMD.updateDiaWellsHudCounter();
  if (!PMD.diaWellsRaf) {
    PMD.diaWellsRaf = requestAnimationFrame(PMD.renderDiaWellsFrame);
  }
};

PMD.registerDiaWellsMenuButton = function () {
  if (PMD.diaWellsMenuHooked) return true;
  if (!globalThis.FH || !FH.menu || !globalThis.jQuery) return false;

  var prevBuild = FH.menu.BuildItemsData;
  FH.menu.BuildItemsData = function () {
    var list = typeof prevBuild === 'function' ? prevBuild.apply(this, arguments) : [];
    if (!list.some(function (x) { return x && x.id === 'pmDiaWells'; })) {
      list.push({
        id: 'pmDiaWells',
        title: 'Studánky a budovy s diamanty (Radar)',
        description: 'Zobrazí přímo v živém městě terčem 🎯 studánky, fontány a další budovy, kde v aktuálním cyklu padnou diamanty (i před dokončením výroby).'
      });
    }
    return list;
  };
  FH.menu.ItemsData = FH.menu.BuildItemsData();

  FH.menu.pmDiaWells_Btn = function () {
    var btn = FH.menu.MakeButton('pmDiaWells');
    var $icon = $('<span class="pm-dw-btn-icon" />').on('click', function () { PMD.toggleDiaWellsRadar(); });
    btn.append($icon, $('<span id="pm-diawells-counter" class="hud-counter" style="display:none">0</span>'));
    setTimeout(function () { PMD.updateDiaWellsHudCounter(); }, 0);
    return btn;
  };

  var hiddenRaw = (FH.Storage && typeof FH.Storage.getItem === 'function') ? FH.Storage.getItem('MenuHiddenItems') : null;
  var hiddenArr = [];
  if (hiddenRaw) { try { hiddenArr = JSON.parse(hiddenRaw) || []; } catch (e) { hiddenArr = []; } }

  if (Array.isArray(FH.menu.Items) && FH.menu.Items.indexOf('pmDiaWells') === -1 && hiddenArr.indexOf('pmDiaWells') === -1) {
    var ascIdx = FH.menu.Items.indexOf('pmAscended'), diaIdx = FH.menu.Items.indexOf('pmDiamonds');
    var insAt = ascIdx !== -1 ? (ascIdx + 1) : (diaIdx !== -1 ? (diaIdx + 1) : 0);
    FH.menu.Items.splice(insAt, 0, 'pmDiaWells');
  }

  window.addEventListener('forgehammer#menu_loaded', function () { PMD.updateDiaWellsHudCounter(); });
  window.addEventListener('forgehammer#StartUpDone', function () { PMD.updateDiaWellsHudCounter(); });
  window.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && PMD.diaWellsRadarActive && !PMD.cityTarget) PMD.stopDiaWellsRadar();
  }, true);

  if (($('#forgehammer-hud-slider').length > 0 || $('#menu_boxBody').length > 0) && $('#pmDiaWells-Btn').length === 0) {
    if (hiddenArr.indexOf('pmDiaWells') === -1 && typeof FH.menu.SwitchMenu === 'function') {
      FH.menu.SwitchMenu((FH.Main && FH.Main.SelectedMenu) ? FH.Main.SelectedMenu : (FH.menu.selectedMenu || 'RightBar'));
    }
  }

  PMD.diaWellsMenuHooked = true;
  PMD.updateDiaWellsHudCounter();
  return true;
};

PMD.bootDiaWellsRadar = function () {
  PMD.injectDiaWellsStyles();
  if (!PMD.registerDiaWellsMenuButton()) {
    var tries = 0, t = setInterval(function () {
      tries++;
      if (PMD.registerDiaWellsMenuButton() || tries > 80) clearInterval(t);
    }, 250);
  }
  setTimeout(function () { PMD.updateDiaWellsHudCounter(); }, 2500);
  setInterval(function () {
    PMD.updateDiaWellsHudCounter();
    if (PMD.diaWellsRadarActive) PMD.refreshDiaWellsRadarData();
  }, 15000);
};

PMD.bootDiaWellsRadar();


var PMD = globalThis.__PM_DIAMANTY_NS__ || (globalThis.__PM_DIAMANTY_NS__ = {});

PMD.RC_SKIP_TYPES = {
  friends_tavern: 1,
  impediment: 1,
  hub_part: 1,
  off_grid: 1,
  outpost_ship: 1,
  hub_main: 1
};

PMD.RC_TAB_MAP = {
  culture: 'happ',
  cultural_goods_production: 'prod',
  decoration: 'happ',
  diplomacy: 'happ',
  static_provider: 'happ',
  random_production: 'prod',
  military: 'prod',
  goods: 'prod',
  production: 'prod',
  residential: 'prod',
  tower: 'prod',
  clan_power_production: 'prod'
};

PMD.RC_TAB_LABELS = {
  prod: '⚒️ Výrobní',
  happ: '🎭 Kulturní',
  greatbuilding: '🏛️ VB',
  street: '🛣️ Cesty'
};

PMD.inReconstructionMode = false;
PMD.rcMenuSeenOnStage = false;
PMD.rcLegoEnabled = false;
PMD.rcPlan = null;
PMD.rcDraft = {};
PMD.rcEval = null;
PMD.rcSelectedMetaId = '';
PMD.rcSelectedRunKey = '';
PMD.rcStreetDrag = null;
PMD.rcFhPlansCache = null;
PMD.rcHooksInstalled = false;
PMD.rcViewOpts = {
  autoNext: true,
  showStreets: true,
  showGhosts: false,
  autoPlace: false,
  search: ''
};

PMD.getRcStorageKey = function () {
  return 'PmDiamanty_RcLegoPlan_v1_' + PMD.getCurrentWorld();
};

PMD.checkRcStarlingMenu = function () {
  var menus = (globalThis.FH && FH.game && Array.isArray(FH.game.constructionMenus)) ? FH.game.constructionMenus : [];
  var rcMenus = [];
  for (var i = 0; i < menus.length; i++) {
    try {
      var nm = menus[i] && menus[i].__class__ && menus[i].__class__.__name__;
      if (nm && String(nm).slice(-19) === '.ReconstructionMenu') rcMenus.push(menus[i]);
    } catch (e) {}
  }
  if (rcMenus.length === 0) return 0;
  for (var j = 0; j < rcMenus.length; j++) {
    try { if (rcMenus[j].stage) return 1; } catch (e) {}
  }
  return -1;
};

PMD.isReconstructionModeActive = function () {
  var st = PMD.checkRcStarlingMenu();
  if (st === 1) {
    PMD.rcMenuSeenOnStage = true;
    return Boolean(PMD.inReconstructionMode);
  }
  if (st === -1 && PMD.rcMenuSeenOnStage) return false;
  return Boolean(
    PMD.inReconstructionMode &&
    (PMD.actualIsoGrid === 'reconstruction' || (globalThis.FH && FH.ActiveMap === 'reconstruction'))
  );
};

PMD.resolveRcEntityMeta = function (metaId, fallbackMetaMap) {
  var id = String(metaId || '');
  var fhMeta = (globalThis.FH && FH.Main && FH.Main.CityEntities && FH.Main.CityEntities[id]) || null;
  var fbMeta = (fallbackMetaMap && fallbackMetaMap[id]) || null;
  var type = (fhMeta && fhMeta.type) || (fbMeta && fbMeta.type) || (id.indexOf('S_') === 0 ? 'street' : 'generic_building');
  var ps = fhMeta && fhMeta.components && fhMeta.components.AllAge && fhMeta.components.AllAge.placement && fhMeta.components.AllAge.placement.size;
  var fbPs = fbMeta && fbMeta.components && fbMeta.components.AllAge && fbMeta.components.AllAge.placement && fbMeta.components.AllAge.placement.size;
  var width = Math.max(1, Number((fhMeta && fhMeta.width) || (ps && ps.x) || (fbMeta && fbMeta.width) || (fbPs && fbPs.x) || 1));
  var length = Math.max(1, Number((fhMeta && fhMeta.length) || (ps && ps.y) || (fbMeta && fbMeta.length) || (fbPs && fbPs.y) || 1));
  var name = (fhMeta && fhMeta.name) || (fbMeta && fbMeta.name) || id;
  return {
    id: id,
    name: String(name),
    type: String(type),
    width: width,
    length: length,
    isStreet: type === 'street',
    skip: Boolean(PMD.RC_SKIP_TYPES[type])
  };
};

PMD.parseRcPlannerJson = function (rawObj, sourceLabel) {
  if (!rawObj || typeof rawObj !== 'object') {
    return { ok: false, error: 'Neplatný JSON soubor plánovače.' };
  }
  var rawList = null;
  if (Array.isArray(rawObj.mapBuildings)) rawList = rawObj.mapBuildings;
  else if (rawObj.CityMapData && typeof rawObj.CityMapData === 'object') rawList = Object.values(rawObj.CityMapData);
  else if (rawObj.cityData && typeof rawObj.cityData === 'object') rawList = Object.values(rawObj.cityData);
  if (!Array.isArray(rawList)) {
    return { ok: false, error: 'Soubor neobsahuje mapBuildings ani CityMapData z plánovače města.' };
  }

  var srcEntities = (rawObj.CityEntities && typeof rawObj.CityEntities === 'object') ? rawObj.CityEntities : {};
  var cdTypeByMeta = {};
  if (rawObj.cityData && typeof rawObj.cityData === 'object') {
    var cdVals = Object.values(rawObj.cityData);
    for (var c = 0; c < cdVals.length; c++) {
      if (cdVals[c] && cdVals[c].cityentity_id && cdVals[c].type) cdTypeByMeta[cdVals[c].cityentity_id] = cdVals[c].type;
    }
  }
  var fallbackMeta = {};
  var seenPos = new Set();
  var entries = [];

  for (var i = 0; i < rawList.length; i++) {
    var item = rawList[i];
    if (!item || item.stored || item.deleted) continue;
    var metaId = String(item.metaId || item.cityentity_id || (item.data && item.data.cityentity_id) || '').trim();
    if (!metaId) continue;
    var x = Math.round(Number(item.x !== undefined ? item.x : (item.position && item.position.x)));
    var y = Math.round(Number(item.y !== undefined ? item.y : (item.position && item.position.y)));
    if (!isFinite(x) || !isFinite(y)) continue;

    var posKey = x + ',' + y;
    if (seenPos.has(posKey)) continue;

    var itemType = item.type || cdTypeByMeta[metaId] || '';
    if (srcEntities[metaId] && !fallbackMeta[metaId]) {
      var sm = srcEntities[metaId];
      var sps = sm.components && sm.components.AllAge && sm.components.AllAge.placement && sm.components.AllAge.placement.size;
      fallbackMeta[metaId] = {
        name: sm.name || metaId,
        type: sm.type || itemType || '',
        width: Number(sm.width || (sps && sps.x) || 1),
        length: Number(sm.length || (sps && sps.y) || 1)
      };
    } else if (itemType && !fallbackMeta[metaId]) {
      fallbackMeta[metaId] = { name: metaId, type: String(itemType), width: 1, length: 1 };
    }

    var resolved = PMD.resolveRcEntityMeta(metaId, fallbackMeta);
    if (resolved.skip) continue;

    seenPos.add(posKey);
    entries.push([metaId, x, y]);
  }

  if (entries.length === 0) {
    return { ok: false, error: 'V plánu nebyly nalezeny žádné umístěné budovy města.' };
  }

  var label = String(sourceLabel || rawObj.planName || (rawObj.player && rawObj.player.name ? ('Plán: ' + rawObj.player.name) : 'Plán města')).trim();
  return {
    ok: true,
    plan: {
      version: 1,
      name: label,
      savedAt: Date.now(),
      entries: entries,
      fallbackMeta: fallbackMeta
    }
  };
};

PMD.setRcPlan = function (planObj, persist) {
  PMD.rcPlan = planObj || null;
  PMD.rcEval = null;
  if (persist !== false) {
    try {
      if (PMD.rcPlan) window.localStorage.setItem(PMD.getRcStorageKey(), JSON.stringify(PMD.rcPlan));
      else window.localStorage.removeItem(PMD.getRcStorageKey());
    } catch (e) {}
  }
  if (typeof PMD.evaluateRcLegoState === 'function') PMD.evaluateRcLegoState();
  if (typeof PMD.renderRcLegoBoxBody === 'function') PMD.renderRcLegoBoxBody();
};

PMD.loadRcPlanFromStorage = function () {
  if (PMD.rcPlan) return PMD.rcPlan;
  try {
    var raw = window.localStorage.getItem(PMD.getRcStorageKey());
    if (!raw) return null;
    var parsed = JSON.parse(raw);
    if (parsed && Array.isArray(parsed.entries) && parsed.entries.length > 0) {
      PMD.rcPlan = parsed;
      return PMD.rcPlan;
    }
  } catch (e) {}
  return null;
};

PMD.clearRcPlan = function () {
  PMD.rcSelectedMetaId = '';
  PMD.setRcPlan(null, true);
};

PMD.loadRcPlanFromFhDb = async function (planId, planName) {
  if (!PMD.isReconstructionModeActive()) return { ok: false, error: 'Režim přestavby není aktivní.' };
  if (!globalThis.FH || !FH.Main || typeof FH.Main.sendExtMessage !== 'function') {
    return { ok: false, error: 'Databáze Forge Hammer Planneru není dostupná.' };
  }
  try {
    var rows = await FH.Main.sendExtMessage({ type: 'Planner.getBuildingList', planId: Number(planId) });
    var mapBuildings = [];
    for (var i = 0; i < (rows || []).length; i++) {
      var r = rows[i], p = {};
      try { p = r.JSON ? JSON.parse(r.JSON) : {}; } catch (e) { p = {}; }
      if (p.stored || p.deleted) continue;
      if (p.cityentity_id) mapBuildings.push({ metaId: p.cityentity_id, x: r.x, y: r.y, type: p.type });
    }
    var res = PMD.parseRcPlannerJson({ mapBuildings: mapBuildings }, planName || ('Hammer Plán #' + planId));
    if (res.ok) PMD.setRcPlan(res.plan, true);
    return res;
  } catch (err) {
    return { ok: false, error: 'Nepodařilo se načíst plán z databáze Hammeru.' };
  }
};

PMD.syncRcDraftFromList = function (list) {
  var next = {};
  var arr = Array.isArray(list) ? list : [];
  if (arr.length === 0 && globalThis.FH && FH.Main && FH.Main.CityMapData) {
    var cityVals = Object.values(FH.Main.CityMapData);
    for (var c = 0; c < cityVals.length; c++) {
      var cv = cityVals[c];
      if (!cv || cv.id === undefined) continue;
      var hasPos = (cv.x !== undefined && cv.y !== undefined);
      next[cv.id] = { entityId: cv.id, position: hasPos ? { x: Number(cv.x), y: Number(cv.y) } : null };
    }
  } else {
    for (var i = 0; i < arr.length; i++) {
      var b = arr[i];
      if (!b || b.entityId === undefined) continue;
      var pos = (b.position && b.position.x !== undefined && b.position.y !== undefined)
        ? { x: Number(b.position.x), y: Number(b.position.y) }
        : null;
      next[b.entityId] = { entityId: b.entityId, position: pos };
    }
  }
  PMD.rcDraft = next;
  PMD.rcEval = null;
};

PMD.applyRcSaveDraftPatch = function (changes) {
  PMD.ensureRcDraftSeeded();
  var arr = Array.isArray(changes) ? changes : [];
  for (var i = 0; i < arr.length; i++) {
    var ch = arr[i];
    if (!ch || ch.entityId === undefined) continue;
    var pos = (ch.position && ch.position.x !== undefined && ch.position.y !== undefined)
      ? { x: Number(ch.position.x), y: Number(ch.position.y) }
      : null;
    PMD.rcDraft[ch.entityId] = { entityId: ch.entityId, position: pos };
  }
  PMD.rcEval = null;
};

PMD.ensureRcDraftSeeded = function () {
  if (PMD.rcDraft && Object.keys(PMD.rcDraft).length > 0) return;
  if (typeof reconstruction !== 'undefined' && reconstruction && reconstruction.draft && Object.keys(reconstruction.draft).length > 0) {
    PMD.syncRcDraftFromList(Object.values(reconstruction.draft));
    return;
  }
  if (globalThis.FH && FH.Main && FH.Main.CityMapData) {
    PMD.syncRcDraftFromList([]);
  }
};


var PMD = globalThis.__PM_DIAMANTY_NS__ || (globalThis.__PM_DIAMANTY_NS__ = {});

PMD.findRcMenuLocation = function (metaId, metaType) {
  var prefix = String(metaId) + '#';
  var tabOrder = ['prod', 'happ', 'greatbuilding', 'street'];
  if (typeof reconstruction !== 'undefined' && reconstruction && reconstruction.pages) {
    var best = null;
    for (var t = 0; t < tabOrder.length; t++) {
      var tab = tabOrder[t];
      var list = reconstruction.pages[tab];
      if (!Array.isArray(list)) continue;
      for (var i = 0; i < list.length; i++) {
        if (String(list[i]).indexOf(prefix) === 0) {
          var page = Math.floor(i / 4) + 1;
          var slot = (i % 4) + 1;
          var rank = page * 100 + t * 10 + slot;
          if (!best || rank < best.sortRank) {
            best = { tab: tab, tabLabel: PMD.RC_TAB_LABELS[tab] || tab, page: page, slot: slot, sortRank: rank };
          }
          break;
        }
      }
    }
    if (best) return best;
  }
  var gTab = String(metaId).charAt(0) === 'W' ? 'prod' : (PMD.RC_TAB_MAP[metaType] || metaType || 'prod');
  return { tab: gTab, tabLabel: PMD.RC_TAB_LABELS[gTab] || '', page: null, slot: null, sortRank: 90000 };
};

PMD.buildRcStreetRuns = function (unplacedStreets, thCenter, ownedByMeta) {
  var byMeta1x1 = {}, runs = [];
  for (var i = 0; i < unplacedStreets.length; i++) {
    var s = unplacedStreets[i];
    if (s.width === 1 && s.length === 1) {
      if (!byMeta1x1[s.metaId]) byMeta1x1[s.metaId] = { name: s.name, set: new Set() };
      byMeta1x1[s.metaId].set.add(s.x + ',' + s.y);
    } else {
      runs.push({ metaId: s.metaId, name: s.name, x1: s.x, y1: s.y, x2: s.x, y2: s.y, width: s.width, length: s.length, count: 1, is2x2: true });
    }
  }
  var metaIds = Object.keys(byMeta1x1);
  for (var m = 0; m < metaIds.length; m++) {
    var mid = metaIds[m], info = byMeta1x1[mid], rem = info.set;
    while (rem.size > 0) {
      var bestRun = null;
      var keys = Array.from(rem);
      for (var k = 0; k < keys.length; k++) {
        var parts = keys[k].split(','), cx = Number(parts[0]), cy = Number(parts[1]);
        var hx1 = cx, hx2 = cx;
        while (rem.has((hx1 - 1) + ',' + cy)) hx1--;
        while (rem.has((hx2 + 1) + ',' + cy)) hx2++;
        var hLen = hx2 - hx1 + 1;
        if (!bestRun || hLen > bestRun.count || (hLen === bestRun.count && (cy < bestRun.y1 || (cy === bestRun.y1 && hx1 < bestRun.x1)))) {
          bestRun = { metaId: mid, name: info.name, x1: hx1, y1: cy, x2: hx2, y2: cy, width: hLen, length: 1, count: hLen, is2x2: false };
        }
        var vy1 = cy, vy2 = cy;
        while (rem.has(cx + ',' + (vy1 - 1))) vy1--;
        while (rem.has(cx + ',' + (vy2 + 1))) vy2++;
        var vLen = vy2 - vy1 + 1;
        if (!bestRun || vLen > bestRun.count || (vLen === bestRun.count && (vy1 < bestRun.y1 || (vy1 === bestRun.y1 && cx < bestRun.x1)))) {
          bestRun = { metaId: mid, name: info.name, x1: cx, y1: vy1, x2: cx, y2: vy2, width: 1, length: vLen, count: vLen, is2x2: false };
        }
      }
      runs.push(bestRun);
      for (var rx = bestRun.x1; rx <= bestRun.x2; rx++) {
        for (var ry = bestRun.y1; ry <= bestRun.y2; ry++) rem.delete(rx + ',' + ry);
      }
    }
  }

  var distToTh = function (r) {
    if (!thCenter) return 0;
    var nearX = Math.max(r.x1, Math.min(r.x2, thCenter.x));
    var nearY = Math.max(r.y1, Math.min(r.y2, thCenter.y));
    return Math.hypot(nearX - thCenter.x, nearY - thCenter.y);
  };

  for (var ri = 0; ri < runs.length; ri++) {
    var rn = runs[ri];
    rn.thDist = distToTh(rn);
    if (thCenter && !rn.is2x2 && Math.hypot(rn.x2 - thCenter.x, rn.y2 - thCenter.y) + 1.5 < Math.hypot(rn.x1 - thCenter.x, rn.y1 - thCenter.y)) {
      rn.startX = rn.x2; rn.startY = rn.y2; rn.endX = rn.x1; rn.endY = rn.y1;
    } else {
      rn.startX = rn.x1; rn.startY = rn.y1; rn.endX = rn.x2; rn.endY = rn.y2;
    }
  }

  runs.sort(function (a, b) {
    var aTouch = a.thDist <= 5.5 ? 0 : 1, bTouch = b.thDist <= 5.5 ? 0 : 1;
    if (aTouch !== bTouch) return aTouch - bTouch;
    return (b.count - a.count) || (a.thDist - b.thDist) || (a.y1 - b.y1) || (a.x1 - b.x1);
  });

  var locCache = {};
  for (var idx = 0; idx < runs.length; idx++) {
    var rItem = runs[idx];
    if (!locCache[rItem.metaId]) locCache[rItem.metaId] = PMD.findRcMenuLocation(rItem.metaId, 'street');
    var own = (ownedByMeta && ownedByMeta[rItem.metaId]) || { total: 0, placed: 0, stored: 0 };
    rItem.runNum = idx + 1;
    rItem.key = rItem.metaId + ':' + rItem.x1 + ',' + rItem.y1 + '->' + rItem.x2 + ',' + rItem.y2;
    rItem.menuLoc = locCache[rItem.metaId];
    rItem.storedInInv = own.stored;
  }
  return runs;
};

PMD.evaluateRcLegoState = function () {
  PMD.ensureRcDraftSeeded();
  if (!PMD.rcPlan || !Array.isArray(PMD.rcPlan.entries)) {
    PMD.rcEval = null;
    return null;
  }

  var fb = PMD.rcPlan.fallbackMeta || {};
  var slotByKey = {};
  var slots = [];
  var totalB = 0, totalS = 0;
  var plannedCountByMeta = {};
  var thCenter = null;

  for (var i = 0; i < PMD.rcPlan.entries.length; i++) {
    var e = PMD.rcPlan.entries[i];
    var metaId = String(e[0]), x = Number(e[1]), y = Number(e[2]);
    var meta = PMD.resolveRcEntityMeta(metaId, fb);
    if (meta.skip) continue;
    var key = metaId + '@' + x + ',' + y;
    if (slotByKey[key]) continue;
    var slot = {
      key: key, metaId: metaId, name: meta.name, type: meta.type,
      x: x, y: y, width: meta.width, length: meta.length, isStreet: meta.isStreet,
      placed: false, placedEntityId: null
    };
    if (meta.type === 'main_building') {
      thCenter = { x: x + meta.width * 0.5, y: y + meta.length * 0.5 };
    }
    slotByKey[key] = slot;
    slots.push(slot);
    plannedCountByMeta[metaId] = (plannedCountByMeta[metaId] || 0) + 1;
    if (meta.isStreet) totalS++; else totalB++;
  }

  var ownedByMeta = {};
  var misplaced = [];
  var cityMap = (globalThis.FH && FH.Main && FH.Main.CityMapData) ? FH.Main.CityMapData : {};
  var draftVals = Object.values(PMD.rcDraft || {});

  for (var d = 0; d < draftVals.length; d++) {
    var dr = draftVals[d];
    if (!dr || dr.entityId === undefined) continue;
    var cEnt = cityMap[dr.entityId];
    if (!cEnt || !cEnt.cityentity_id) continue;
    var mid = String(cEnt.cityentity_id);
    var dMeta = PMD.resolveRcEntityMeta(mid, fb);
    if (dMeta.skip) continue;

    if (!ownedByMeta[mid]) ownedByMeta[mid] = { total: 0, placed: 0, stored: 0 };
    ownedByMeta[mid].total++;

    if (dr.position && dr.position.x !== undefined && dr.position.y !== undefined) {
      ownedByMeta[mid].placed++;
      var px = Math.round(Number(dr.position.x)), py = Math.round(Number(dr.position.y));
      var matchSlot = slotByKey[mid + '@' + px + ',' + py];
      if (matchSlot && !matchSlot.placed) {
        matchSlot.placed = true;
        matchSlot.placedEntityId = dr.entityId;
      } else {
        misplaced.push({
          entityId: dr.entityId, metaId: mid, name: dMeta.name,
          x: px, y: py, width: dMeta.width, length: dMeta.length, isStreet: dMeta.isStreet
        });
      }
    } else {
      ownedByMeta[mid].stored++;
    }
  }

  var placedB = 0, placedS = 0;
  var unplacedByMeta = {};
  var unplacedStreets = [];
  var allRemainingBuildingSlots = [];
  var groupMap = {};

  for (var s = 0; s < slots.length; s++) {
    var sl = slots[s];
    if (sl.placed) {
      if (sl.isStreet) placedS++; else placedB++;
      continue;
    }
    if (!unplacedByMeta[sl.metaId]) unplacedByMeta[sl.metaId] = [];
    unplacedByMeta[sl.metaId].push(sl);

    if (sl.isStreet) {
      unplacedStreets.push(sl);
    } else {
      allRemainingBuildingSlots.push(sl);
      if (!groupMap[sl.metaId]) {
        var own = ownedByMeta[sl.metaId] || { total: 0, placed: 0, stored: 0 };
        groupMap[sl.metaId] = {
          metaId: sl.metaId, name: sl.name, type: sl.type,
          width: sl.width, length: sl.length,
          totalPlanned: plannedCountByMeta[sl.metaId] || 1,
          remaining: 0, storedInInv: own.stored,
          menuLoc: PMD.findRcMenuLocation(sl.metaId, sl.type)
        };
      }
      groupMap[sl.metaId].remaining++;
    }
  }

  var remainingGroups = Object.values(groupMap);
  remainingGroups.sort(function (a, b) {
    var aHas = a.storedInInv > 0 ? 0 : 1, bHas = b.storedInInv > 0 ? 0 : 1;
    if (aHas !== bHas) return aHas - bHas;
    if (a.menuLoc.sortRank !== b.menuLoc.sortRank) return a.menuLoc.sortRank - b.menuLoc.sortRank;
    var areaDiff = (b.width * b.length) - (a.width * a.length);
    if (areaDiff !== 0) return areaDiff;
    return a.name.localeCompare(b.name, 'cs');
  });

  if (PMD.rcSelectedMetaId && (!unplacedByMeta[PMD.rcSelectedMetaId] || unplacedByMeta[PMD.rcSelectedMetaId].length === 0)) {
    PMD.rcSelectedMetaId = '';
  }

  var streetRuns = PMD.buildRcStreetRuns(unplacedStreets, thCenter, ownedByMeta);
  if (PMD.rcSelectedRunKey && !streetRuns.some(function (r) { return r.key === PMD.rcSelectedRunKey; })) {
    PMD.rcSelectedRunKey = '';
  }

  PMD.rcEval = {
    totalBuildings: totalB,
    placedBuildings: placedB,
    remainingBuildings: totalB - placedB,
    totalStreets: totalS,
    placedStreets: placedS,
    remainingStreets: totalS - placedS,
    streetsFirstActive: (totalS - placedS) > 0,
    ownedByMeta: ownedByMeta,
    unplacedByMeta: unplacedByMeta,
    remainingGroups: remainingGroups,
    streetRuns: streetRuns,
    misplaced: misplaced,
    allRemainingBuildingSlots: allRemainingBuildingSlots
  };
  return PMD.rcEval;
};

PMD.enterReconstructionMode = function (draftList) {
  PMD.inReconstructionMode = true;
  PMD.actualIsoGrid = 'reconstruction';
  if (Array.isArray(draftList)) PMD.syncRcDraftFromList(draftList);
  else PMD.ensureRcDraftSeeded();
  PMD.loadRcPlanFromStorage();
  PMD.evaluateRcLegoState();
  if (typeof PMD.syncRcHammerBarButton === 'function') PMD.syncRcHammerBarButton();
  if (PMD.rcLegoEnabled && document.getElementById('PmRcLegoBox')) {
    if (typeof PMD.renderRcLegoBoxBody === 'function') PMD.renderRcLegoBoxBody();
    if (typeof PMD.startRcLegoOverlay === 'function') PMD.startRcLegoOverlay();
  }
};

PMD.exitReconstructionLegoMode = function () {
  PMD.inReconstructionMode = false;
  PMD.rcMenuSeenOnStage = false;
  PMD.rcLegoEnabled = false;
  PMD.rcViewOpts.autoPlace = false;
  PMD.rcStreetDrag = null;
  PMD.rcSelectedMetaId = '';
  PMD.rcSelectedRunKey = '';
  PMD.rcDraft = {};
  PMD.rcEval = null;
  if (typeof PMD.abortRcAutoPlace === 'function') PMD.abortRcAutoPlace();
  if (typeof PMD.stopRcLegoOverlay === 'function') PMD.stopRcLegoOverlay();
  var box = document.getElementById('PmRcLegoBox');
  if (box) box.remove();
  if (globalThis.FH && FH.HammerBar && typeof FH.HammerBar.removeItem === 'function') {
    FH.HammerBar.removeItem('PmRcLegoButton');
  }
};

PMD.installRcModeHooks = function () {
  if (PMD.rcHooksInstalled) return true;
  if (!globalThis.FH || !FH.proxy || typeof FH.proxy.addHandler !== 'function') return false;

  FH.proxy.addHandler('CityReconstructionService', 'getDraft', function (data) {
    var list = (data && Array.isArray(data.responseData)) ? data.responseData : [];
    PMD.enterReconstructionMode(list);
  });

  if (typeof FH.proxy.addRequestHandler === 'function') {
    FH.proxy.addRequestHandler('CityReconstructionService', 'saveDraft', function (data) {
      if (!PMD.inReconstructionMode) PMD.inReconstructionMode = true;
      PMD.actualIsoGrid = 'reconstruction';
      PMD.rcStreetDrag = null;
      var changes = (data && Array.isArray(data.requestData) && Array.isArray(data.requestData[0])) ? data.requestData[0] : [];
      PMD.applyRcSaveDraftPatch(changes);
      PMD.evaluateRcLegoState();
      if (typeof PMD.syncRcHammerBarButton === 'function') PMD.syncRcHammerBarButton();
      if (PMD.rcLegoEnabled && typeof PMD.renderRcLegoBoxBody === 'function') PMD.renderRcLegoBoxBody();
    });
  }

  var onLeaveCheck = function () {
    if (PMD.inReconstructionMode) PMD.exitReconstructionLegoMode();
  };

  FH.proxy.addHandler('AutoAidService', 'getStates', onLeaveCheck);
  FH.proxy.addHandler('AnnouncementsService', 'fetchAllAnnouncements', onLeaveCheck);
  FH.proxy.addHandler('StartupService', 'getData', onLeaveCheck);
  FH.proxy.addHandler('OtherPlayerService', 'visitPlayer', onLeaveCheck);
  FH.proxy.addHandler('GuildBattlegroundService', 'getBattleground', onLeaveCheck);
  FH.proxy.addHandler('GuildExpeditionService', 'getOverview', onLeaveCheck);
  FH.proxy.addHandler('CityMapService', 'getCityMap', function (data) {
    var gid = data && data.responseData && data.responseData.gridId;
    if (gid && String(gid) !== 'reconstruction') onLeaveCheck();
  });
  FH.proxy.addHandler('CityMapService', 'getEntities', function (_data, postData) {
    var reqs = Array.isArray(postData) ? postData : (postData ? [postData] : []);
    var hasNonMain = reqs.length > 0 && reqs.every(function (r) {
      return r && Array.isArray(r.requestData) && r.requestData[0] && r.requestData[0] !== 'main';
    });
    if (!hasNonMain) onLeaveCheck();
  });
  FH.proxy.addHandler('InventoryService', 'getGreatBuildings', function () {
    if (!PMD.inReconstructionMode) return;
    setTimeout(function () {
      if (PMD.checkRcStarlingMenu() !== 1) onLeaveCheck();
    }, 320);
  });

  if (typeof FH.proxy.addCustomHandler === 'function') {
    FH.proxy.addCustomHandler('ActiveMapUpdated', function () {
      if (FH.ActiveMap === 'reconstruction') {
        if (!PMD.inReconstructionMode) PMD.enterReconstructionMode();
        else if (typeof PMD.syncRcHammerBarButton === 'function') PMD.syncRcHammerBarButton();
      } else if (FH.ActiveMap === 'main' || FH.ActiveMap === 'OtherPlayer' || FH.ActiveMap === 'gg' || FH.ActiveMap === 'gex') {
        if (PMD.checkRcStarlingMenu() !== 1) onLeaveCheck();
      }
    });
  }

  PMD.rcHooksInstalled = true;
  if ((FH.ActiveMap === 'reconstruction' || PMD.checkRcStarlingMenu() === 1) && !PMD.inReconstructionMode) {
    PMD.enterReconstructionMode();
  }
  return true;
};


var PMD = globalThis.__PM_DIAMANTY_NS__ || (globalThis.__PM_DIAMANTY_NS__ = {});

PMD.rcBoxEventsBound = false;
PMD.rcLastHeldKey = '';

PMD.injectRcBoxStyles = function () {
  if (document.getElementById('pm-rc-box-styles')) return;
  var css = [
    '#PmRcLegoButton.active { background: linear-gradient(180deg, #b45309, #78350f) !important; color: #fef3c7 !important; box-shadow: inset 0 0 0 1px #fbbf24 !important; }',
    '#PmRcLegoBox { width: 410px; min-width: 335px; }',
    '#PmRcLegoBoxBody { padding: 8px 10px; color: #f1f5f9; font-size: 12px; display: flex; flex-direction: column; gap: 7px; max-height: 70vh; overflow: hidden; }',
    '.pm-rc-toolbar { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }',
    '.pm-rc-btn { background: linear-gradient(180deg, #334155, #1e293b); color: #f8fafc; border: 1px solid #64748b; border-radius: 5px; padding: 4px 9px; font-size: 11.5px; font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; gap: 5px; }',
    '.pm-rc-btn:hover { filter: brightness(1.12); border-color: #94a3b8; }',
    '.pm-rc-btn.is-gold { background: linear-gradient(180deg, #b45309, #78350f); border-color: #fbbf24; color: #fef3c7; }',
    '.pm-rc-btn.is-danger { background: linear-gradient(180deg, #7f1d1d, #450a0a); border-color: #f87171; color: #fee2e2; }',
    '.pm-rc-mini-zap { background: linear-gradient(180deg, #047857, #065f46); color: #ecfdf5; border: 1px solid #34d399; border-radius: 4px; padding: 1px 6px; font-size: 10.5px; font-weight: 800; cursor: pointer; margin-right: 4px; }',
    '.pm-rc-mini-zap:hover { filter: brightness(1.15); }',
    '.pm-rc-select, .pm-rc-search { background: rgba(15, 23, 42, 0.85); color: #f8fafc; border: 1px solid #475569; border-radius: 5px; padding: 4px 7px; font-size: 11.5px; }',
    '.pm-rc-search { width: 100%; box-sizing: border-box; }',
    '.pm-rc-progress-card { background: rgba(15, 23, 42, 0.72); border: 1px solid rgba(251, 191, 36, 0.35); border-radius: 7px; padding: 7px 9px; display: flex; flex-direction: column; gap: 5px; }',
    '.pm-rc-prog-top { display: flex; justify-content: space-between; align-items: center; gap: 6px; font-weight: 700; color: #fde68a; }',
    '.pm-rc-bar-bg { height: 7px; background: rgba(51, 65, 85, 0.85); border-radius: 999px; overflow: hidden; }',
    '.pm-rc-bar-fill { height: 100%; background: linear-gradient(90deg, #f59e0b, #10b981); transition: width 0.2s ease; }',
    '.pm-rc-stats-row { display: flex; flex-wrap: wrap; gap: 8px; font-size: 11.5px; color: #cbd5e1; }',
    '.pm-rc-held { border-radius: 7px; padding: 6px 9px; font-size: 12px; font-weight: 700; border: 1px solid #475569; background: rgba(30, 41, 59, 0.85); color: #e2e8f0; line-height: 1.35; }',
    '.pm-rc-held.is-holding { background: rgba(120, 53, 15, 0.78); border-color: #fbbf24; color: #fef3c7; }',
    '.pm-rc-held.is-streets { background: rgba(12, 74, 110, 0.82); border-color: #38bdf8; color: #e0f2fe; }',
    '.pm-rc-held.is-exact { background: rgba(6, 95, 70, 0.88); border-color: #34d399; color: #ecfdf5; box-shadow: 0 0 10px rgba(16, 185, 129, 0.45); }',
    '.pm-rc-held.is-warn { background: rgba(127, 29, 29, 0.82); border-color: #f87171; color: #fee2e2; }',
    '.pm-rc-pills { display: flex; flex-wrap: wrap; gap: 5px; }',
    '.pm-rc-pill { background: rgba(30, 41, 59, 0.8); color: #cbd5e1; border: 1px solid #475569; border-radius: 999px; padding: 3px 9px; font-size: 11px; font-weight: 700; cursor: pointer; user-select: none; }',
    '.pm-rc-pill.is-on { background: rgba(14, 116, 144, 0.78); color: #e0f2fe; border-color: #38bdf8; }',
    '.pm-rc-pill.is-auto-on { background: linear-gradient(180deg, #047857, #065f46); color: #ecfdf5; border-color: #34d399; box-shadow: 0 0 8px rgba(16, 185, 129, 0.45); }',
    '.pm-rc-misplaced { background: rgba(127, 29, 29, 0.55); border: 1px solid rgba(248, 113, 113, 0.6); border-radius: 6px; padding: 5px 8px; color: #fecaca; font-size: 11px; max-height: 62px; overflow-y: auto; }',
    '.pm-rc-list-wrap { flex: 1 1 auto; min-height: 125px; max-height: 315px; overflow-y: auto; border: 1px solid rgba(71, 85, 105, 0.7); border-radius: 6px; background: rgba(15, 23, 42, 0.55); }',
    '.pm-rc-table { width: 100%; border-collapse: collapse; font-size: 11.5px; }',
    '.pm-rc-table th { position: sticky; top: 0; background: #1e293b; color: #fde68a; text-align: left; padding: 5px 6px; font-size: 11px; border-bottom: 1px solid #475569; z-index: 1; }',
    '.pm-rc-table td { padding: 4px 6px; border-bottom: 1px solid rgba(51, 65, 85, 0.5); vertical-align: middle; }',
    '.pm-rc-sec-hdr td { background: rgba(14, 116, 144, 0.32); color: #bae6fd; font-weight: 800; font-size: 11px; padding: 4px 6px; border-bottom: 1px solid rgba(56, 189, 248, 0.4); }',
    '.pm-rc-sec-hdr.is-bldg td { background: rgba(120, 53, 15, 0.32); color: #fde68a; border-bottom-color: rgba(251, 191, 36, 0.35); }',
    '.pm-rc-row { cursor: pointer; }',
    '.pm-rc-row:hover { background: rgba(251, 191, 36, 0.14); }',
    '.pm-rc-row.is-street-row { background: rgba(14, 116, 144, 0.12); }',
    '.pm-rc-row.is-selected { background: rgba(14, 165, 233, 0.28) !important; box-shadow: inset 3px 0 0 #38bdf8; }',
    '.pm-rc-page-tag { display: inline-block; background: rgba(51, 65, 85, 0.9); color: #fde68a; border: 1px solid rgba(251, 191, 36, 0.4); border-radius: 4px; padding: 1px 5px; font-size: 10.5px; font-weight: 700; white-space: nowrap; }',
    '.pm-rc-page-tag.is-p1 { background: rgba(6, 95, 70, 0.85); color: #a7f3d0; border-color: #34d399; }',
    '.pm-rc-empty { padding: 14px 10px; text-align: center; color: #cbd5e1; line-height: 1.45; }'
  ].join('\n');
  var st = document.createElement('style');
  st.id = 'pm-rc-box-styles';
  st.textContent = css;
  (document.head || document.documentElement).appendChild(st);
};

PMD.syncRcHammerBarButton = function () {
  if (!globalThis.FH || !FH.HammerBar) return;
  if (!PMD.isReconstructionModeActive()) {
    if (typeof FH.HammerBar.removeItem === 'function') FH.HammerBar.removeItem('PmRcLegoButton');
    return;
  }
  var isActive = Boolean(PMD.rcLegoEnabled && document.getElementById('PmRcLegoBox'));
  FH.HammerBar.setItem({
    id: 'PmRcLegoButton',
    maps: ['reconstruction'],
    title: 'Chytrý Lego naváděč přestavby města podle planner.json',
    content: '🏗️ Lego Plán',
    class: isActive ? 'clickable active' : 'clickable',
    onClick: function () { PMD.toggleRcLegoBox(); }
  });
};

PMD.openRcLegoBox = function () {
  if (!PMD.isReconstructionModeActive()) {
    PMD.exitReconstructionLegoMode();
    return false;
  }
  PMD.injectRcBoxStyles();
  if (typeof PMD.injectRcOverlayStyles === 'function') PMD.injectRcOverlayStyles();

  PMD.rcLegoEnabled = true;
  PMD.loadRcPlanFromStorage();
  PMD.evaluateRcLegoState();

  if (!document.getElementById('PmRcLegoBox')) {
    FH.HTML.Box({
      id: 'PmRcLegoBox',
      title: '🏗️ Lego přestavba města',
      auto_close: true,
      dragdrop: true,
      minimize: true,
      resize: true,
      active_maps: 'reconstruction'
    });
  }

  PMD.syncRcHammerBarButton();
  if (typeof PMD.probeRcDispecerBridge === 'function') PMD.probeRcDispecerBridge();
  PMD.renderRcLegoBoxBody();
  PMD.refreshRcFhPlanDropdown();
  if (typeof PMD.startRcLegoOverlay === 'function') PMD.startRcLegoOverlay();
  return true;
};

PMD.closeRcLegoBox = function () {
  PMD.rcLegoEnabled = false;
  PMD.rcViewOpts.autoPlace = false;
  if (typeof PMD.abortRcAutoPlace === 'function') PMD.abortRcAutoPlace();
  if (typeof PMD.stopRcLegoOverlay === 'function') PMD.stopRcLegoOverlay();
  if (document.getElementById('PmRcLegoBox')) {
    if (globalThis.FH && FH.HTML && typeof FH.HTML.CloseOpenBox === 'function') FH.HTML.CloseOpenBox('PmRcLegoBox');
    else document.getElementById('PmRcLegoBox').remove();
  }
  PMD.syncRcHammerBarButton();
};

PMD.toggleRcLegoBox = function () {
  if (!PMD.isReconstructionModeActive()) {
    PMD.exitReconstructionLegoMode();
    return false;
  }
  if (PMD.rcLegoEnabled && document.getElementById('PmRcLegoBox')) {
    PMD.closeRcLegoBox();
    return false;
  }
  return PMD.openRcLegoBox();
};

PMD.refreshRcFhPlanDropdown = function () {
  if (!globalThis.FH || !FH.Main || typeof FH.Main.sendExtMessage !== 'function') return;
  FH.Main.sendExtMessage({ type: 'Planner.getPlanList' }).then(function (plans) {
    PMD.rcFhPlansCache = Array.isArray(plans) ? plans : [];
    var sel = document.getElementById('pm-rc-fhplan-select');
    if (!sel) return;
    if (PMD.rcFhPlansCache.length === 0) { sel.style.display = 'none'; return; }
    var esc = PMD.escapeHtml || function (v) { return String(v || '').replace(/[&<>"']/g, ''); };
    var opts = ['<option value="">📥 Nebo plán z Hammeru…</option>'];
    for (var i = 0; i < PMD.rcFhPlansCache.length; i++) {
      var p = PMD.rcFhPlansCache[i];
      opts.push('<option value="' + esc(p.id) + '">' + esc(p.name || ('Plán #' + p.id)) + '</option>');
    }
    sel.innerHTML = opts.join('');
    sel.style.display = '';
  }).catch(function () {});
};

PMD.buildRcHeldBannerInfo = function (held) {
  if (!PMD.rcPlan || !PMD.rcEval) {
    return { cls: '', html: '📂 Nahraj soubor <b>planner.json</b> tlačítkem výše (nebo ho sem přetáhni myší).' };
  }
  var esc = PMD.escapeHtml || function (v) { return String(v || ''); };
  var ev = PMD.rcEval;

  if (PMD.rcAutoPlaceStatusText) {
    return { cls: 'is-exact', html: '🧲 ' + esc(PMD.rcAutoPlaceStatusText) };
  }

  if (held) {
    var slots = ev.unplacedByMeta[held.metaId] || [];
    if (slots.length === 0) {
      return { cls: 'is-warn', html: '⚠️ Držíš <b>' + esc(held.name) + '</b> — v plánu už pro tuto budovu není volné místo (vrať ji do skladu)!' };
    }
    var exact = false;
    for (var i = 0; i < slots.length; i++) {
      if (held.tileX === slots[i].x && held.tileY === slots[i].y) { exact = true; break; }
    }
    if (exact) {
      return { cls: 'is-exact', html: '✅ <b>PŘESNĚ NA MÍSTĚ [' + held.tileX + ', ' + held.tileY + ']</b> — KLIKNI PRO POLOŽENÍ! (' + esc(held.name) + ')' };
    }
    var first = slots[0];
    return {
      cls: 'is-holding',
      html: '🖐️ Držíš: <b>' + esc(held.name) + '</b> (' + held.length + '×' + held.width + ') • zbývá <b>' + slots.length + '×</b> — terč 🎯 [' + first.x + ', ' + first.y + ']'
    };
  }

  if (PMD.rcStreetDrag) {
    var sd = PMD.rcStreetDrag;
    return {
      cls: 'is-exact',
      html: '🛣️ <b>Táhneš Pás #' + sd.runNum + ':</b> doved myš na konec 🏁 <b>[' + sd.endX + ', ' + sd.endY + ']</b> (' + sd.count + '×) a klikni!'
    };
  }

  if (ev.remainingBuildings === 0 && ev.remainingStreets === 0 && ev.misplaced.length === 0) {
    return { cls: 'is-exact', html: '🎉 <b>Celé město je 100% poskládané podle plánu!</b> Zkontroluj a vlevo potvrď změny.' };
  }

  if (ev.remainingStreets > 0 && !PMD.rcSelectedMetaId) {
    var r0 = ev.streetRuns[0];
    if (PMD.rcSelectedRunKey) {
      for (var k = 0; k < ev.streetRuns.length; k++) {
        if (ev.streetRuns[k].key === PMD.rcSelectedRunKey) { r0 = ev.streetRuns[k]; break; }
      }
    }
    return {
      cls: 'is-streets',
      html: '🛣️ <b>KROK 1/2 — NEJPRVE CESTY (' + ev.streetRuns.length + ' pásů / ' + ev.remainingStreets + '×):</b> Vlevo přepni na 4. záložku <b>Cesty</b>, klikni na <b>[Stavba]</b> a natáhni <b>Pás #' + r0.runNum + '</b> [' + r0.startX + ',' + r0.startY + '] ➔ [' + r0.endX + ',' + r0.endY + '] (' + r0.count + '×).'
    };
  }

  if (PMD.rcViewOpts.autoPlace) {
    return {
      cls: 'is-exact',
      html: '🧲 <b>KROK 2/2 — AUTO-POKLÁDÁNÍ ZAPNUTO:</b> Vlevo jen klepni na <b>[Stavba]</b> u budovy — myš ji sama plynule usadí na místo! (Pravé tlačítko / Esc = stop)'
    };
  }
  return {
    cls: '',
    html: '🏛️ <b>KROK 2/2 — BUDOVY (zbývá ' + ev.remainingBuildings + '×):</b> Klikni vlevo na <b>[Stavba]</b> — na mapě se rozsvítí přesný terč 🎯.'
  };
};

PMD.updateRcHeldBanner = function (held) {
  var dragKey = PMD.rcStreetDrag ? (PMD.rcStreetDrag.key + '|' + PMD.rcStreetDrag.endX) : '';
  var key = (held ? (held.metaId + '|' + held.tileX + '|' + held.tileY) : 'none') + '|' +
            PMD.rcSelectedMetaId + '|' + PMD.rcSelectedRunKey + '|' + dragKey + '|' +
            (PMD.rcAutoPlaceStatusText || '') + '|' + (PMD.rcViewOpts.autoPlace ? 'A1' : 'A0');
  if (key === PMD.rcLastHeldKey) return;
  PMD.rcLastHeldKey = key;
  var el = document.getElementById('pm-rc-held-banner');
  if (!el) return;
  var info = PMD.buildRcHeldBannerInfo(held);
  el.className = 'pm-rc-held' + (info.cls ? (' ' + info.cls) : '');
  el.innerHTML = info.html;
};

PMD.renderRcLegoBoxBody = function () {
  var body = document.getElementById('PmRcLegoBoxBody');
  if (!body) return;
  var esc = PMD.escapeHtml || function (v) {
    return String(v === null || v === undefined ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  };

  var prevWrap = body.querySelector('.pm-rc-list-wrap');
  var prevScroll = prevWrap ? prevWrap.scrollTop : 0;
  var hadSearchFocus = (document.activeElement && document.activeElement.id === 'pm-rc-search-input');
  var selStart = hadSearchFocus ? document.activeElement.selectionStart : 0;

  var ev = PMD.rcEval || PMD.evaluateRcLegoState();
  var html = [];

  html.push('<div class="pm-rc-toolbar">');
  html.push('<label class="pm-rc-btn is-gold">📂 Načíst planner.json<input type="file" id="pm-rc-file-input" accept=".json,application/json" style="display:none" /></label>');
  html.push('<select id="pm-rc-fhplan-select" class="pm-rc-select" style="display:none"></select>');
  if (PMD.rcPlan) html.push('<button type="button" id="pm-rc-clear-btn" class="pm-rc-btn is-danger" title="Odebrat načtený plán">🗑️ Smazat</button>');
  html.push('</div>');

  var heldNow = (typeof PMD.getRcHeldEntity === 'function') ? PMD.getRcHeldEntity() : null;
  var banner = PMD.buildRcHeldBannerInfo(heldNow);
  PMD.rcLastHeldKey = '';
  html.push('<div id="pm-rc-held-banner" class="pm-rc-held' + (banner.cls ? (' ' + banner.cls) : '') + '">' + banner.html + '</div>');

  if (!PMD.rcPlan || !ev) {
    html.push('<div class="pm-rc-empty">Nemáš načtený žádný plán přestavby.<br>Klikni na <b>📂 Načíst planner.json</b> a vyber exportovaný <code>.json</code> z plánovače města.</div>');
    body.innerHTML = html.join('');
    PMD.refreshRcFhPlanDropdown();
    return;
  }

  var totalAll = Math.max(1, ev.totalBuildings + ev.totalStreets);
  var doneAll = ev.placedBuildings + ev.placedStreets;
  var pct = Math.min(100, Math.round((doneAll * 100) / totalAll));
  var bridgeDot = PMD.rcBridgeReady ? '🟢' : '⚪';

  html.push('<div class="pm-rc-progress-card">');
  html.push('<div class="pm-rc-prog-top"><span>📋 ' + esc(PMD.rcPlan.name) + '</span><span>' + pct + ' % (' + doneAll + ' / ' + (ev.totalBuildings + ev.totalStreets) + ')</span></div>');
  html.push('<div class="pm-rc-bar-bg"><div class="pm-rc-bar-fill" style="width:' + pct + '%"></div></div>');
  html.push('<div class="pm-rc-stats-row">');
  html.push('<span>1️⃣ 🛣️ Cesty: <b>' + ev.placedStreets + '/' + ev.totalStreets + '</b> (' + ev.streetRuns.length + ' pásů)</span>');
  html.push('<span>2️⃣ 🏛️ Budovy: <b>' + ev.placedBuildings + '/' + ev.totalBuildings + '</b> (zbývá ' + ev.remainingBuildings + ')</span>');
  if (ev.misplaced.length > 0) html.push('<span style="color:#fca5a5">⚠️ Mimo plán: <b>' + ev.misplaced.length + '</b></span>');
  html.push('</div></div>');

  html.push('<div class="pm-rc-pills">');
  html.push('<span class="pm-rc-pill' + (PMD.rcViewOpts.autoPlace ? ' is-auto-on' : '') + '" data-rc-opt="autoPlace" title="Po tvém kliknutí na [Stavba] Dispečer sám plynule doveze myš na cílové políčko a položí budovu">' + bridgeDot + ' 🧲 Auto-položit: ' + (PMD.rcViewOpts.autoPlace ? 'ZAP' : 'VYP') + '</span>');
  html.push('<span class="pm-rc-pill' + (PMD.rcViewOpts.showStreets ? ' is-on' : '') + '" data-rc-opt="showStreets" title="Zobrazovat 1×1 pásy cest na mapě">🛣️ Cesty (' + ev.streetRuns.length + ')</span>');
  html.push('<span class="pm-rc-pill' + (PMD.rcViewOpts.autoNext ? ' is-on' : '') + '" data-rc-opt="autoNext" title="Automaticky navádět na další položku v pořadí (1. cesty -> 2. budovy)">🎯 Auto-další</span>');
  html.push('<span class="pm-rc-pill' + (PMD.rcViewOpts.showGhosts ? ' is-on' : '') + '" data-rc-opt="showGhosts" title="Jemně vykreslit půdorysy všech zbývajících budov">👻 Obrysy</span>');
  html.push('</div>');

  if (ev.misplaced.length > 0) {
    var misNames = [];
    for (var m = 0; m < Math.min(5, ev.misplaced.length); m++) misNames.push(esc(ev.misplaced[m].name) + ' [' + ev.misplaced[m].x + ',' + ev.misplaced[m].y + ']');
    html.push('<div class="pm-rc-misplaced">⚠️ <b>Stojí mimo plán (' + ev.misplaced.length + '× — ulož nebo přesuň):</b> ' + misNames.join(', ') + (ev.misplaced.length > 5 ? '…' : '') + '</div>');
  }

  html.push('<input type="text" id="pm-rc-search-input" class="pm-rc-search" placeholder="🔍 Hledat cestu, budovu nebo rozměr (např. 4x6)…" value="' + esc(PMD.rcViewOpts.search) + '" />');

  var q = String(PMD.rcViewOpts.search || '').trim().toLowerCase();
  var rows = [];

  if (ev.streetRuns.length > 0) {
    var sRows = [];
    for (var sr = 0; sr < ev.streetRuns.length; sr++) {
      var run = ev.streetRuns[sr];
      var rLabel = 'Pás #' + run.runNum + ': ' + run.name + ' [' + run.startX + ',' + run.startY + '] ➔ [' + run.endX + ',' + run.endY + ']';
      if (q && rLabel.toLowerCase().indexOf(q) === -1 && 'cesty silnice'.indexOf(q) === -1) continue;
      var sLoc = run.menuLoc;
      var sTag = (sLoc && sLoc.page)
        ? ('<span class="pm-rc-page-tag is-p1">🛣️ str.' + sLoc.page + ' #' + sLoc.slot + '</span>')
        : '<span class="pm-rc-page-tag is-p1">🛣️ Cesty</span>';
      var zapBtn = PMD.rcViewOpts.autoPlace
        ? ('<button type="button" class="pm-rc-mini-zap" data-rc-zap-run="' + esc(run.key) + '" title="Nejprve vlevo klikni na [Stavba] u silnice, pak klikni sem — myš natáhne tento pás">⚡</button>')
        : '';
      var isRunSel = (PMD.rcSelectedRunKey === run.key) || (!PMD.rcSelectedRunKey && !PMD.rcSelectedMetaId && sr === 0);
      sRows.push(
        '<tr class="pm-rc-row is-street-row' + (isRunSel ? ' is-selected' : '') + '" data-rc-run="' + esc(run.key) + '">' +
        '<td><b>🛣️ Pás #' + run.runNum + '</b> <span style="color:#bae6fd">[' + run.startX + ',' + run.startY + ']➔[' + run.endX + ',' + run.endY + ']</span></td>' +
        '<td style="white-space:nowrap;text-align:center"><b>' + run.count + '×</b></td>' +
        '<td style="white-space:nowrap;color:#bae6fd">' + run.length + '×' + run.width + '</td>' +
        '<td style="text-align:right;white-space:nowrap">' + zapBtn + sTag + '</td></tr>'
      );
    }
    if (sRows.length > 0) {
      rows.push('<tr class="pm-rc-sec-hdr"><td colspan="4">1️⃣ KROK 1 — NEJPRVE POLOŽ PÁSY CEST (' + ev.streetRuns.length + ' pásů • ' + ev.remainingStreets + ' polí)</td></tr>');
      rows.push(sRows.join(''));
    }
  }

  var bRows = [];
  for (var g = 0; g < ev.remainingGroups.length; g++) {
    var grp = ev.remainingGroups[g];
    var sizeDisp = grp.length + 'x' + grp.width, sizeAlt = grp.width + 'x' + grp.length;
    if (q && grp.name.toLowerCase().indexOf(q) === -1 && sizeDisp.indexOf(q) === -1 && sizeAlt.indexOf(q) === -1) continue;
    var loc = grp.menuLoc;
    var locHtml = loc.page
      ? ('<span class="pm-rc-page-tag' + (loc.page === 1 ? ' is-p1' : '') + '" title="' + esc(loc.tabLabel) + ' — strana ' + loc.page + ', pozice ' + loc.slot + '">' + esc(loc.tabLabel.split(' ')[0]) + ' str.' + loc.page + ' #' + loc.slot + '</span>')
      : ('<span class="pm-rc-page-tag">' + (grp.storedInInv > 0 ? ('Sklad ' + grp.storedInInv + '×') : 'Mimo sklad') + '</span>');
    var isSel = (PMD.rcSelectedMetaId === grp.metaId);
    bRows.push(
      '<tr class="pm-rc-row' + (isSel ? ' is-selected' : '') + '" data-rc-meta="' + esc(grp.metaId) + '">' +
      '<td><b>' + esc(grp.name) + '</b></td>' +
      '<td style="white-space:nowrap;text-align:center"><b>' + grp.remaining + '×</b></td>' +
      '<td style="white-space:nowrap;color:#cbd5e1">' + grp.length + '×' + grp.width + '</td>' +
      '<td style="text-align:right">' + locHtml + '</td></tr>'
    );
  }
  if (bRows.length > 0) {
    rows.push('<tr class="pm-rc-sec-hdr is-bldg"><td colspan="4">2️⃣ KROK 2 — BUDOVY PODLE NABÍDKY (' + ev.remainingBuildings + ' kusů)</td></tr>');
    rows.push(bRows.join(''));
  }

  html.push('<div class="pm-rc-list-wrap">');
  if (rows.length > 0) {
    html.push('<table class="pm-rc-table"><thead><tr><th>Položka v pořadí</th><th style="text-align:center">Kusů</th><th>Rozměr</th><th style="text-align:right">V nabídce</th></tr></thead><tbody>');
    html.push(rows.join(''));
    html.push('</tbody></table>');
  } else {
    html.push('<div class="pm-rc-empty">' + ((ev.remainingBuildings === 0 && ev.remainingStreets === 0) ? '✅ Všechny cesty i budovy jsou umístěné!' : 'Žádná položka neodpovídá filtru.') + '</div>');
  }
  html.push('</div>');

  body.innerHTML = html.join('');
  var newWrap = body.querySelector('.pm-rc-list-wrap');
  if (newWrap && prevScroll > 0) newWrap.scrollTop = prevScroll;
  if (hadSearchFocus) {
    var inp = document.getElementById('pm-rc-search-input');
    if (inp) { inp.focus(); try { inp.setSelectionRange(selStart, selStart); } catch (e) {} }
  }
  PMD.refreshRcFhPlanDropdown();
};

PMD.handleRcFileObject = function (file) {
  if (!file || !PMD.isReconstructionModeActive()) return;
  var reader = new FileReader();
  reader.onload = function () {
    try {
      var parsed = JSON.parse(String(reader.result || ''));
      var cleanName = String(file.name || 'planner.json').replace(/\.json$/i, '');
      var res = PMD.parseRcPlannerJson(parsed, cleanName);
      if (!res.ok) {
        if (globalThis.FH && FH.HTML && typeof FH.HTML.ShowToastMsg === 'function') FH.HTML.ShowToastMsg({ head: '⚠️ Chyba plánu', text: res.error, type: 'error', hideAfter: 4500 });
        return;
      }
      PMD.rcSelectedMetaId = '';
      PMD.rcSelectedRunKey = '';
      PMD.setRcPlan(res.plan, true);
      if (globalThis.FH && FH.HTML && typeof FH.HTML.ShowToastMsg === 'function') {
        FH.HTML.ShowToastMsg({ head: '🏗️ Plán načten', text: res.plan.name + ' (' + res.plan.entries.length + ' položek — začínáme cestami)', type: 'success', hideAfter: 3000 });
      }
    } catch (err) {
      if (globalThis.FH && FH.HTML && typeof FH.HTML.ShowToastMsg === 'function') FH.HTML.ShowToastMsg({ head: '⚠️ Neplatný JSON', text: 'Soubor nelze přečíst jako JSON.', type: 'error', hideAfter: 4000 });
    }
  };
  reader.readAsText(file, 'utf-8');
};

PMD.bindRcBoxEvents = function () {
  if (PMD.rcBoxEventsBound || !globalThis.jQuery) return false;
  $(document).on('change.pmRcLego', '#pm-rc-file-input', function () { var f = this.files && this.files[0]; if (f) PMD.handleRcFileObject(f); this.value = ''; });
  $(document).on('change.pmRcLego', '#pm-rc-fhplan-select', function () { var pid = $(this).val(), pname = $(this).find('option:selected').text(); if (pid) PMD.loadRcPlanFromFhDb(pid, pname); });
  $(document).on('click.pmRcLego', '#pm-rc-clear-btn', function () { PMD.clearRcPlan(); });
  $(document).on('click.pmRcLego', '#PmRcLegoBox .pm-rc-pill[data-rc-opt]', function () {
    var opt = $(this).attr('data-rc-opt');
    if (opt && Object.prototype.hasOwnProperty.call(PMD.rcViewOpts, opt)) {
      PMD.rcViewOpts[opt] = !PMD.rcViewOpts[opt];
      if (opt === 'autoPlace' && PMD.rcViewOpts.autoPlace && typeof PMD.onRcAutoPlaceToggledOn === 'function') PMD.onRcAutoPlaceToggledOn();
      if (opt === 'autoPlace' && !PMD.rcViewOpts.autoPlace && typeof PMD.abortRcAutoPlace === 'function') PMD.abortRcAutoPlace();
      PMD.renderRcLegoBoxBody();
    }
  });
  $(document).on('input.pmRcLego', '#pm-rc-search-input', function () { PMD.rcViewOpts.search = $(this).val() || ''; PMD.renderRcLegoBoxBody(); });
  $(document).on('click.pmRcLego', '#PmRcLegoBox .pm-rc-row[data-rc-meta]', function () {
    var mid = $(this).attr('data-rc-meta') || '';
    PMD.rcSelectedRunKey = '';
    PMD.rcSelectedMetaId = (PMD.rcSelectedMetaId === mid) ? '' : mid;
    PMD.renderRcLegoBoxBody();
  });
  $(document).on('click.pmRcLego', '#PmRcLegoBox .pm-rc-row[data-rc-run]', function (e) {
    if ($(e.target).closest('.pm-rc-mini-zap').length > 0) return;
    var rk = $(this).attr('data-rc-run') || '';
    PMD.rcSelectedMetaId = '';
    PMD.rcSelectedRunKey = (PMD.rcSelectedRunKey === rk) ? '' : rk;
    PMD.rcViewOpts.showStreets = true;
    PMD.renderRcLegoBoxBody();
  });
  $(document).on('click.pmRcLego', '#PmRcLegoBox .pm-rc-mini-zap[data-rc-zap-run]', function (e) {
    e.stopPropagation();
    var rk = $(this).attr('data-rc-zap-run') || '';
    if (rk && typeof PMD.autoLayRcStreetRun === 'function') PMD.autoLayRcStreetRun(rk);
  });
  $(document).on('dragover.pmRcLego', '#PmRcLegoBox', function (e) { e.preventDefault(); });
  $(document).on('drop.pmRcLego', '#PmRcLegoBox', function (e) {
    e.preventDefault();
    var dt = e.originalEvent && e.originalEvent.dataTransfer;
    if (dt && dt.files && dt.files[0]) PMD.handleRcFileObject(dt.files[0]);
  });
  $(document).on('click.pmRcLego', '#PmRcLegoBox .window-close', function () {
    PMD.rcLegoEnabled = false;
    PMD.rcViewOpts.autoPlace = false;
    if (typeof PMD.abortRcAutoPlace === 'function') PMD.abortRcAutoPlace();
    if (typeof PMD.stopRcLegoOverlay === 'function') PMD.stopRcLegoOverlay();
    setTimeout(function () { PMD.syncRcHammerBarButton(); }, 250);
  });
  PMD.rcBoxEventsBound = true;
  return true;
};


var PMD = globalThis.__PM_DIAMANTY_NS__ || (globalThis.__PM_DIAMANTY_NS__ = {});

PMD.rcOverlayRaf = null;
PMD.rcPinPool = [];
PMD.rcSvgPool = [];

PMD.injectRcOverlayStyles = function () {
  if (document.getElementById('pm-rc-overlay-styles')) return;
  var css = [
    '#pm-rc-lego-layer { position: fixed; z-index: 100; pointer-events: none; overflow: hidden; }',
    '#pm-rc-lego-layer .pm-rc-svg { position: absolute; left: 0; top: 0; width: 100%; height: 100%; overflow: visible; }',
    '#pm-rc-lego-layer .pm-rc-poly-ghost { fill: rgba(148, 163, 184, 0.08); stroke: rgba(226, 232, 240, 0.35); stroke-width: 1.4; stroke-dasharray: 4 4; }',
    '#pm-rc-lego-layer .pm-rc-poly-mis { fill: rgba(239, 68, 68, 0.16); stroke: #f87171; stroke-width: 2.4; stroke-dasharray: 6 4; }',
    '#pm-rc-lego-layer .pm-rc-street-grid { fill: none; stroke: rgba(186, 230, 253, 0.55); stroke-width: 1.3; }',
    '#pm-rc-lego-layer .pm-rc-street-grid.is-focus { stroke: rgba(254, 240, 138, 0.72); stroke-width: 1.6; }',
    '#pm-rc-lego-layer .pm-rc-poly-street { fill: rgba(56, 189, 248, 0.22); stroke: #38bdf8; stroke-width: 2.8; stroke-linejoin: round; stroke-dasharray: 7 4; filter: drop-shadow(0 0 6px rgba(56, 189, 248, 0.75)); animation: pmCtDash 1.1s linear infinite; }',
    '#pm-rc-lego-layer .pm-rc-poly-street.is-focus { fill: rgba(251, 191, 36, 0.24); stroke: #fde047; stroke-width: 3.4; filter: drop-shadow(0 0 10px rgba(251, 191, 36, 0.95)); }',
    '#pm-rc-lego-layer .pm-rc-poly-glow { fill: rgba(251, 191, 36, 0.17); stroke: rgba(245, 158, 11, 0.6); stroke-width: 7; stroke-linejoin: round; filter: drop-shadow(0 0 8px rgba(251, 191, 36, 0.85)); }',
    '#pm-rc-lego-layer .pm-rc-poly-target { fill: rgba(254, 240, 138, 0.2); stroke: #fef08a; stroke-width: 2.7; stroke-linejoin: round; stroke-dasharray: 8 4; animation: pmCtDash 1.1s linear infinite; }',
    '#pm-rc-lego-layer .pm-rc-poly-glow.is-exact { fill: rgba(16, 185, 129, 0.28); stroke: rgba(16, 185, 129, 0.82); stroke-width: 8; filter: drop-shadow(0 0 12px rgba(16, 185, 129, 0.95)); }',
    '#pm-rc-lego-layer .pm-rc-poly-target.is-exact, #pm-rc-lego-layer .pm-rc-poly-street.is-exact { fill: rgba(16, 185, 129, 0.34); stroke: #6ee7b7; stroke-width: 3.4; stroke-dasharray: none; animation: none; filter: drop-shadow(0 0 11px rgba(16, 185, 129, 0.95)); }',
    '#pm-rc-lego-layer .pm-rc-ring { fill: rgba(239, 68, 68, 0.18); stroke: #ef4444; stroke-width: 2.5; transform-box: fill-box; transform-origin: center; animation: pmCtPulse 1.2s ease-in-out infinite; }',
    '#pm-rc-lego-layer .pm-rc-ring.is-exact { fill: rgba(16, 185, 129, 0.32); stroke: #34d399; stroke-width: 3; }',
    '#pm-rc-lego-layer .pm-rc-pin { position: absolute; transform: translate(-50%, -100%); display: flex; flex-direction: column; align-items: center; gap: 2px; pointer-events: none; }',
    '#pm-rc-lego-layer .pm-rc-badge { background: linear-gradient(180deg, rgba(15, 23, 42, 0.95), rgba(30, 41, 59, 0.95)); color: #fef3c7; border: 1.5px solid #fbbf24; border-radius: 999px; padding: 3px 10px; font-size: 12px; font-weight: 800; white-space: nowrap; box-shadow: 0 4px 12px rgba(0, 0, 0, 0.75), 0 0 10px rgba(251, 191, 36, 0.45); }',
    '#pm-rc-lego-layer .pm-rc-badge.is-exact { background: linear-gradient(180deg, rgba(6, 95, 70, 0.97), rgba(4, 120, 87, 0.97)); color: #ecfdf5; border-color: #6ee7b7; box-shadow: 0 4px 14px rgba(0, 0, 0, 0.75), 0 0 14px rgba(16, 185, 129, 0.85); }',
    '#pm-rc-lego-layer .pm-rc-badge.is-street { border-color: #38bdf8; color: #e0f2fe; box-shadow: 0 4px 12px rgba(0, 0, 0, 0.7), 0 0 10px rgba(56, 189, 248, 0.45); }',
    '#pm-rc-lego-layer .pm-rc-badge.is-mis { background: rgba(127, 29, 29, 0.94); border-color: #f87171; color: #fee2e2; font-size: 11px; padding: 2px 8px; }',
    '#pm-rc-lego-layer .pm-rc-icon { font-size: 22px; line-height: 1; filter: drop-shadow(0 2px 5px rgba(0, 0, 0, 0.85)); animation: pmCtBounce 1.1s ease-in-out infinite; }',
    '#pm-rc-lego-layer .pm-rc-edge { position: absolute; transform: translate(-50%, -50%); background: linear-gradient(180deg, rgba(120, 53, 15, 0.96), rgba(69, 26, 3, 0.96)); color: #fef3c7; border: 2px solid #fbbf24; border-radius: 999px; padding: 5px 12px; font-size: 12.5px; font-weight: 800; white-space: nowrap; box-shadow: 0 4px 16px rgba(0, 0, 0, 0.75), 0 0 14px rgba(251, 191, 36, 0.55); display: inline-flex; align-items: center; gap: 7px; }',
    '#pm-rc-lego-layer .pm-rc-arrow { display: inline-block; font-size: 16px; line-height: 1; color: #fde047; }'
  ].join('\n');
  var st = document.createElement('style');
  st.id = 'pm-rc-overlay-styles';
  st.textContent = css;
  (document.head || document.documentElement).appendChild(st);
};

PMD.getRcHeldEntity = function () {
  var modes = (globalThis.FH && FH.game && Array.isArray(FH.game.dragModes)) ? FH.game.dragModes : [];
  for (var i = modes.length - 1; i >= 0; i--) {
    try {
      var ent = modes[i] && modes[i]._selectedEntity;
      if (!ent) continue;
      var eid = typeof ent.get_id === 'function' ? ent.get_id() : ent.id;
      var pos = typeof ent.get_tilePosition === 'function' ? ent.get_tilePosition() : ent.tilePosition;
      var raw = (globalThis.FH && FH.Main && FH.Main.CityMapData) ? FH.Main.CityMapData[eid] : null;
      if (!raw || !raw.cityentity_id) continue;
      var fb = (PMD.rcPlan && PMD.rcPlan.fallbackMeta) || {};
      var meta = PMD.resolveRcEntityMeta(raw.cityentity_id, fb);
      return {
        entityId: eid, metaId: meta.id, name: meta.name, type: meta.type, isStreet: meta.isStreet,
        width: meta.width, length: meta.length,
        tileX: (pos && pos.x !== undefined) ? Math.round(Number(pos.x)) : null,
        tileY: (pos && pos.y !== undefined) ? Math.round(Number(pos.y)) : null
      };
    } catch (e) {}
  }
  return null;
};

PMD.unprojectIsoTile = function (basis, rect, clientX, clientY) {
  if (!basis || !rect || !isFinite(clientX) || !isFinite(clientY)) return null;
  var sx = clientX - rect.left, sy = clientY - rect.top;
  if (sx < 0 || sy < 0 || sx > rect.width || sy > rect.height) return null;
  var det = basis.ux * basis.vy - basis.uy * basis.vx;
  if (!isFinite(det) || Math.abs(det) < 0.0001) return null;
  var dx = sx - basis.ox, dy = sy - basis.oy;
  return {
    tx: Math.floor((dx * basis.vy - dy * basis.vx) / det),
    ty: Math.floor((basis.ux * dy - basis.uy * dx) / det)
  };
};

PMD.ensureRcLegoLayer = function () {
  var layer = document.getElementById('pm-rc-lego-layer');
  if (layer) return layer;
  layer = document.createElement('div');
  layer.id = 'pm-rc-lego-layer';
  layer.innerHTML = [
    '<svg class="pm-rc-svg" xmlns="http://www.w3.org/2000/svg"><g class="pm-rc-svg-root"></g></svg>',
    '<div class="pm-rc-pins"></div>',
    '<div class="pm-rc-edge" style="display:none"><span>🎯</span><span class="pm-rc-edge-lbl"></span><span class="pm-rc-arrow">➤</span></div>'
  ].join('');
  PMD.rcPinPool = [];
  PMD.rcSvgPool = [];
  var host = document.getElementById('container');
  if (host && host.parentNode) host.parentNode.insertBefore(layer, host.nextSibling);
  else document.body.appendChild(layer);
  return layer;
};

PMD.stopRcLegoOverlay = function () {
  if (PMD.rcOverlayRaf) { cancelAnimationFrame(PMD.rcOverlayRaf); PMD.rcOverlayRaf = null; }
  PMD.rcPinPool = [];
  PMD.rcSvgPool = [];
  var layer = document.getElementById('pm-rc-lego-layer');
  if (layer) layer.remove();
};

PMD.startRcLegoOverlay = function () {
  if (!PMD.rcLegoEnabled || !PMD.isReconstructionModeActive()) return;
  if (!PMD.rcOverlayRaf) PMD.rcOverlayRaf = requestAnimationFrame(PMD.renderRcLegoFrame);
};

PMD.getRcSvgNode = function (root, idx, tag) {
  var existing = PMD.rcSvgPool[idx];
  if (existing && existing.tag === tag) { existing.el.style.display = ''; return existing.el; }
  var el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  if (existing && existing.el && existing.el.parentNode === root) root.replaceChild(el, existing.el);
  else root.appendChild(el);
  PMD.rcSvgPool[idx] = { tag: tag, el: el };
  return el;
};

PMD.getRcPinNode = function (pinsHost, idx) {
  var p = PMD.rcPinPool[idx];
  if (p) { p.root.style.display = 'flex'; return p; }
  var root = document.createElement('div'); root.className = 'pm-rc-pin';
  var badge = document.createElement('div'); badge.className = 'pm-rc-badge';
  var icon = document.createElement('div'); icon.className = 'pm-rc-icon';
  root.appendChild(badge); root.appendChild(icon); pinsHost.appendChild(root);
  p = { root: root, badge: badge, icon: icon };
  PMD.rcPinPool[idx] = p;
  return p;
};

PMD.polyPointsIso = function (basis, x, y, w, l) {
  var p00 = basis.project(x, y), p10 = basis.project(x + w, y);
  var p11 = basis.project(x + w, y + l), p01 = basis.project(x, y + l);
  var pc = basis.project(x + w * 0.5, y + l * 0.5);
  return {
    pts: p00.x.toFixed(1) + ',' + p00.y.toFixed(1) + ' ' + p10.x.toFixed(1) + ',' + p10.y.toFixed(1) + ' ' +
         p11.x.toFixed(1) + ',' + p11.y.toFixed(1) + ' ' + p01.x.toFixed(1) + ',' + p01.y.toFixed(1),
    cx: pc.x, cy: pc.y,
    minX: Math.min(p00.x, p10.x, p11.x, p01.x), maxX: Math.max(p00.x, p10.x, p11.x, p01.x),
    minY: Math.min(p00.y, p10.y, p11.y, p01.y), maxY: Math.max(p00.y, p10.y, p11.y, p01.y),
    spanY: Math.abs(p11.y - p00.y), diag: Math.hypot(p10.x - p01.x, p11.y - p00.y)
  };
};

PMD.buildRcStreetGridPath = function (basis, run) {
  var segs = [];
  if (run.width > 1 && run.length === 1) {
    for (var ix = run.x1 + 1; ix <= run.x2; ix++) {
      var a = basis.project(ix, run.y1), b = basis.project(ix, run.y1 + 1);
      segs.push('M' + a.x.toFixed(1) + ',' + a.y.toFixed(1) + 'L' + b.x.toFixed(1) + ',' + b.y.toFixed(1));
    }
  } else if (run.length > 1 && run.width === 1) {
    for (var iy = run.y1 + 1; iy <= run.y2; iy++) {
      var c = basis.project(run.x1, iy), d = basis.project(run.x1 + 1, iy);
      segs.push('M' + c.x.toFixed(1) + ',' + c.y.toFixed(1) + 'L' + d.x.toFixed(1) + ',' + d.y.toFixed(1));
    }
  }
  return segs.join('');
};

PMD.isRcPointOccluded = function (cx, cy, rect) {
  if (cx < 250 && cy > rect.height - 550) return true;
  if (cx > rect.width - 58 || cy < 58 || cy > rect.height - 42 || cx < 38) return true;
  if (cx >= rect.width * 0.5 - 95 && cx <= rect.width * 0.5 + 95 && cy < 80) return true;
  var ids = ['PmRcLegoBox', 'ReconstructionList'];
  for (var i = 0; i < ids.length; i++) {
    var box = document.getElementById(ids[i]);
    if (box && box.style.display !== 'none' && typeof box.getBoundingClientRect === 'function') {
      var br = box.getBoundingClientRect();
      if (br.width > 40 && br.height > 30) {
        if (cx >= (br.left - rect.left - 12) && cx <= (br.right - rect.left + 12) &&
            cy >= (br.top - rect.top - 12) && cy <= (br.bottom - rect.top + 12)) return true;
      }
    }
  }
  return false;
};

PMD.renderRcLegoFrame = function () {
  if (!PMD.rcLegoEnabled || !PMD.isReconstructionModeActive() || !document.getElementById('PmRcLegoBox')) {
    PMD.rcOverlayRaf = null;
    if (!PMD.isReconstructionModeActive()) PMD.exitReconstructionLegoMode();
    else { PMD.rcLegoEnabled = false; PMD.stopRcLegoOverlay(); if (typeof PMD.syncRcHammerBarButton === 'function') PMD.syncRcHammerBarButton(); }
    return;
  }

  var held = PMD.getRcHeldEntity();
  if (typeof PMD.checkRcAutoPlaceTick === 'function') PMD.checkRcAutoPlaceTick(held);
  if (typeof PMD.updateRcHeldBanner === 'function') PMD.updateRcHeldBanner(held);

  var layer = PMD.ensureRcLegoLayer();
  var ev = PMD.rcEval || PMD.evaluateRcLegoState();
  var canvas = document.querySelector('#openfl-content canvas');
  var rect = canvas ? canvas.getBoundingClientRect() : null;
  var scene = (ev && rect && !PMD.isGameModalOpen()) ? PMD.getActiveIsoScene() : null;
  var basis = scene ? PMD.computeIsoBasis(scene, rect) : null;

  if (!ev || !basis) {
    layer.style.display = 'none';
    PMD.rcOverlayRaf = requestAnimationFrame(PMD.renderRcLegoFrame);
    return;
  }

  layer.style.display = 'block';
  layer.style.left = rect.left + 'px'; layer.style.top = rect.top + 'px';
  layer.style.width = rect.width + 'px'; layer.style.height = rect.height + 'px';

  var mouseTile = (PMD.rcMouse && (Date.now() - PMD.rcMouse.ts) < 12000)
    ? PMD.unprojectIsoTile(basis, rect, PMD.rcMouse.cx, PMD.rcMouse.cy) : null;
  if (held && held.tileX !== null && held.tileY !== null) mouseTile = { tx: held.tileX, ty: held.tileY };
  PMD.rcLastBasis = basis; PMD.rcLastRect = rect; PMD.rcLastMouseTile = mouseTile;

  var svgRoot = layer.querySelector('.pm-rc-svg-root');
  var pinsHost = layer.querySelector('.pm-rc-pins');
  var edgeEl = layer.querySelector('.pm-rc-edge');
  var svgIdx = 0, pinIdx = 0;

  var inViewPt = function (x, y) { return x >= -70 && x <= rect.width + 70 && y >= -70 && y <= rect.height + 70; };
  var inViewBox = function (p) { return p.maxX >= -40 && p.minX <= rect.width + 40 && p.maxY >= -40 && p.minY <= rect.height + 40; };

  if (PMD.rcViewOpts.showGhosts && !(held && held.isStreet)) {
    for (var g = 0; g < ev.allRemainingBuildingSlots.length; g++) {
      var gs = ev.allRemainingBuildingSlots[g];
      var gp = PMD.polyPointsIso(basis, gs.x, gs.y, gs.width, gs.length);
      if (!inViewBox(gp)) continue;
      var gEl = PMD.getRcSvgNode(svgRoot, svgIdx++, 'polygon');
      gEl.setAttribute('class', 'pm-rc-poly-ghost'); gEl.setAttribute('points', gp.pts);
    }
  }

  var misLabels = 0;
  for (var m = 0; m < ev.misplaced.length; m++) {
    var ms = ev.misplaced[m];
    if (held && held.entityId === ms.entityId) continue;
    var mp = PMD.polyPointsIso(basis, ms.x, ms.y, ms.width, ms.length);
    if (!inViewBox(mp)) continue;
    var mEl = PMD.getRcSvgNode(svgRoot, svgIdx++, 'polygon');
    mEl.setAttribute('class', 'pm-rc-poly-mis'); mEl.setAttribute('points', mp.pts);
    if (misLabels < 6 && !ms.isStreet && inViewPt(mp.cx, mp.cy)) {
      misLabels++;
      var mPin = PMD.getRcPinNode(pinsHost, pinIdx++);
      mPin.root.style.left = mp.cx.toFixed(1) + 'px'; mPin.root.style.top = (mp.cy - 10).toFixed(1) + 'px';
      mPin.badge.className = 'pm-rc-badge is-mis'; mPin.badge.textContent = '⚠️ Mimo plán: ' + ms.name; mPin.icon.textContent = '';
    }
  }

  var holdingNonStreet = Boolean(held && !held.isStreet);
  var streetsPhasePrimary = Boolean(!holdingNonStreet && !PMD.rcSelectedMetaId && ev.remainingStreets > 0 && PMD.rcViewOpts.showStreets);
  var showStreetsNow = Boolean(!holdingNonStreet && ev.streetRuns.length > 0 && (PMD.rcViewOpts.showStreets || (held && held.isStreet)));
  var arrowCandidates = [], anyTargetUncovered = false, arrowLabel = '';

  if (showStreetsNow) {
    var focusKey = (PMD.rcStreetDrag && PMD.rcStreetDrag.key) || PMD.rcSelectedRunKey || (ev.streetRuns[0] ? ev.streetRuns[0].key : '');
    for (var r = 0; r < ev.streetRuns.length; r++) {
      var run = ev.streetRuns[r];
      if (held && held.isStreet && run.metaId !== held.metaId) continue;
      var isFocus = (run.key === focusKey);
      var rp = PMD.polyPointsIso(basis, run.x1, run.y1, run.width, run.length);
      var onStart1 = Boolean(mouseTile && mouseTile.tx === run.startX && mouseTile.ty === run.startY);
      var onEnd2 = Boolean(mouseTile && mouseTile.tx === run.endX && mouseTile.ty === run.endY);
      var onAnyTile = Boolean(mouseTile && mouseTile.tx >= run.x1 && mouseTile.tx <= run.x2 && mouseTile.ty >= run.y1 && mouseTile.ty <= run.y2);
      var draggingThis = Boolean(PMD.rcStreetDrag && PMD.rcStreetDrag.key === run.key);

      var pS = basis.project(run.startX + 0.5, run.startY + 0.5);
      var pE = basis.project(run.endX + 0.5, run.endY + 0.5);
      if (streetsPhasePrimary && isFocus) {
        var aimPt = draggingThis ? basis.project(PMD.rcStreetDrag.endX + 0.5, PMD.rcStreetDrag.endY + 0.5) : pS;
        arrowCandidates = [{ cx: aimPt.x, cy: aimPt.y }];
        anyTargetUncovered = !PMD.isRcPointOccluded(aimPt.x, aimPt.y, rect);
        arrowLabel = draggingThis
          ? ('🏁 Konec Pásu #' + run.runNum + ' [' + PMD.rcStreetDrag.endX + ',' + PMD.rcStreetDrag.endY + ']')
          : ('🛣️ Pás #' + run.runNum + ' [' + run.startX + ',' + run.startY + '] (' + run.count + '×)');
      }

      if (!inViewBox(rp)) continue;
      var gridD = PMD.buildRcStreetGridPath(basis, run);
      if (gridD) {
        var grEl = PMD.getRcSvgNode(svgRoot, svgIdx++, 'path');
        grEl.setAttribute('class', 'pm-rc-street-grid' + (isFocus ? ' is-focus' : ''));
        grEl.setAttribute('d', gridD);
      }
      var sEl = PMD.getRcSvgNode(svgRoot, svgIdx++, 'polygon');
      sEl.setAttribute('class', 'pm-rc-poly-street' + ((onStart1 || onEnd2 || draggingThis) ? ' is-exact' : (isFocus ? ' is-focus' : '')));
      sEl.setAttribute('points', rp.pts);

      if (draggingThis && mouseTile && onAnyTile) {
        var dx1 = Math.min(PMD.rcStreetDrag.startX, mouseTile.tx), dx2 = Math.max(PMD.rcStreetDrag.startX, mouseTile.tx);
        var dy1 = Math.min(PMD.rcStreetDrag.startY, mouseTile.ty), dy2 = Math.max(PMD.rcStreetDrag.startY, mouseTile.ty);
        var dp = PMD.polyPointsIso(basis, dx1, dy1, dx2 - dx1 + 1, dy2 - dy1 + 1);
        var dEl = PMD.getRcSvgNode(svgRoot, svgIdx++, 'polygon');
        dEl.setAttribute('class', 'pm-rc-poly-target is-exact'); dEl.setAttribute('points', dp.pts);
      }

      var startVis = inViewPt(pS.x, pS.y), endVis = (run.count > 1) && inViewPt(pE.x, pE.y);
      if (startVis && (isFocus || r < 5)) {
        var sp = PMD.getRcPinNode(pinsHost, pinIdx++);
        sp.root.style.left = pS.x.toFixed(1) + 'px'; sp.root.style.top = (pS.y - 12).toFixed(1) + 'px';
        sp.badge.className = 'pm-rc-badge ' + ((onStart1 || draggingThis) ? 'is-exact' : (isFocus ? '' : 'is-street'));
        sp.badge.textContent = onStart1
          ? ('✅ 1. KLIKNI ZAČÁTEK [' + run.startX + ',' + run.startY + '] (' + run.count + '×)')
          : ('🛣️ #' + run.runNum + ' Začátek [' + run.startX + ',' + run.startY + '] (' + run.count + '×)');
        sp.icon.textContent = (onStart1 || draggingThis) ? '✅' : (isFocus ? '🎯' : '');
      }
      if (endVis && (isFocus || run.count > 2)) {
        var ep = PMD.getRcPinNode(pinsHost, pinIdx++);
        ep.root.style.left = pE.x.toFixed(1) + 'px'; ep.root.style.top = (pE.y - 12).toFixed(1) + 'px';
        var endHit = (draggingThis && mouseTile && mouseTile.tx === PMD.rcStreetDrag.endX && mouseTile.ty === PMD.rcStreetDrag.endY) || (!draggingThis && onEnd2);
        ep.badge.className = 'pm-rc-badge ' + (endHit ? 'is-exact' : (isFocus ? '' : 'is-street'));
        ep.badge.textContent = endHit
          ? (draggingThis ? ('✅ 2. KLIKNI KONEC! [' + run.endX + ',' + run.endY + ']') : ('✅ KLIKNI ZAČÁTEK [' + run.endX + ',' + run.endY + ']'))
          : ('🏁 #' + run.runNum + ' Konec [' + run.endX + ',' + run.endY + ']');
        ep.icon.textContent = endHit ? '✅' : (draggingThis ? '🎯' : '');
      }
      if (!startVis && !endVis && isFocus) {
        var midX = Math.max(80, Math.min(rect.width - 80, rp.cx)), midY = Math.max(80, Math.min(rect.height - 60, rp.cy));
        var mpPin = PMD.getRcPinNode(pinsHost, pinIdx++);
        mpPin.root.style.left = midX.toFixed(1) + 'px'; mpPin.root.style.top = midY.toFixed(1) + 'px';
        mpPin.badge.className = 'pm-rc-badge';
        mpPin.badge.textContent = '🛣️ Pás #' + run.runNum + ' [' + run.startX + ',' + run.startY + ']➔[' + run.endX + ',' + run.endY + '] (' + run.count + '×)';
        mpPin.icon.textContent = '';
      }
    }
  }

  var activeMetaId = '';
  if (holdingNonStreet) activeMetaId = held.metaId;
  else if (!held && PMD.rcSelectedMetaId) activeMetaId = PMD.rcSelectedMetaId;
  else if (!held && !streetsPhasePrimary && PMD.rcViewOpts.autoNext && ev.remainingGroups.length > 0) {
    activeMetaId = ev.remainingGroups[0].metaId;
  }

  if (activeMetaId && ev.unplacedByMeta[activeMetaId]) {
    var tSlots = ev.unplacedByMeta[activeMetaId];
    arrowCandidates = []; anyTargetUncovered = false;
    arrowLabel = tSlots[0].name + ' (' + tSlots.length + '×)';
    for (var t = 0; t < tSlots.length; t++) {
      var sl = tSlots[t];
      var tp = PMD.polyPointsIso(basis, sl.x, sl.y, sl.width, sl.length);
      arrowCandidates.push({ cx: tp.cx, cy: tp.cy });
      var isExact = Boolean(held && held.metaId === sl.metaId && held.tileX === sl.x && held.tileY === sl.y);
      if (!PMD.isRcPointOccluded(tp.cx, tp.cy, rect)) anyTargetUncovered = true;
      if (!inViewBox(tp)) continue;

      var glowEl = PMD.getRcSvgNode(svgRoot, svgIdx++, 'polygon');
      glowEl.setAttribute('class', 'pm-rc-poly-glow' + (isExact ? ' is-exact' : '')); glowEl.setAttribute('points', tp.pts);
      var polyEl = PMD.getRcSvgNode(svgRoot, svgIdx++, 'polygon');
      polyEl.setAttribute('class', 'pm-rc-poly-target' + (isExact ? ' is-exact' : '')); polyEl.setAttribute('points', tp.pts);
      var ringEl = PMD.getRcSvgNode(svgRoot, svgIdx++, 'circle');
      ringEl.setAttribute('class', 'pm-rc-ring' + (isExact ? ' is-exact' : ''));
      ringEl.setAttribute('cx', tp.cx.toFixed(1)); ringEl.setAttribute('cy', tp.cy.toFixed(1));
      ringEl.setAttribute('r', Math.max(12, Math.min(32, tp.diag * 0.22)).toFixed(1));

      var tPin = PMD.getRcPinNode(pinsHost, pinIdx++);
      tPin.root.style.left = tp.cx.toFixed(1) + 'px';
      tPin.root.style.top = (tp.cy - Math.min(48, Math.max(16, tp.spanY * 0.34))).toFixed(1) + 'px';
      tPin.badge.className = 'pm-rc-badge' + (isExact ? ' is-exact' : '');
      tPin.badge.textContent = isExact ? ('✅ KLIKNI SEM! [' + sl.x + ', ' + sl.y + ']') : (sl.name + ' [' + sl.x + ',' + sl.y + ']');
      tPin.icon.textContent = isExact ? '✅' : '🎯';
    }
  }

  for (var sHide = svgIdx; sHide < PMD.rcSvgPool.length; sHide++) PMD.rcSvgPool[sHide].el.style.display = 'none';
  for (var pHide = pinIdx; pHide < PMD.rcPinPool.length; pHide++) PMD.rcPinPool[pHide].root.style.display = 'none';

  if (arrowCandidates.length > 0 && !anyTargetUncovered) {
    var minX = 260, maxX = Math.max(285, rect.width - 130), minY = 88, maxY = Math.max(120, rect.height - 85);
    var cbx = (minX + maxX) * 0.5, cby = (minY + maxY) * 0.5;
    var bestC = arrowCandidates[0], bestDist = Infinity;
    for (var ac = 0; ac < arrowCandidates.length; ac++) {
      var d2 = Math.hypot(arrowCandidates[ac].cx - cbx, arrowCandidates[ac].cy - cby);
      if (d2 < bestDist) { bestDist = d2; bestC = arrowCandidates[ac]; }
    }
    var dx = bestC.cx - cbx, dy = bestC.cy - cby, ang = Math.atan2(dy, dx) * 180 / Math.PI;
    var hw = (maxX - minX) * 0.5, hh = (maxY - minY) * 0.5;
    var k = Math.min(1, Math.abs(dx) > 0.001 ? hw / Math.abs(dx) : 9999, Math.abs(dy) > 0.001 ? hh / Math.abs(dy) : 9999);
    edgeEl.style.display = 'inline-flex';
    edgeEl.style.left = (cbx + dx * k).toFixed(1) + 'px'; edgeEl.style.top = (cby + dy * k).toFixed(1) + 'px';
    edgeEl.querySelector('.pm-rc-edge-lbl').textContent = arrowLabel;
    edgeEl.querySelector('.pm-rc-arrow').style.transform = 'rotate(' + ang.toFixed(1) + 'deg)';
  } else {
    edgeEl.style.display = 'none';
  }

  PMD.rcOverlayRaf = requestAnimationFrame(PMD.renderRcLegoFrame);
};

PMD.bootRcLegoGuide = function () {
  PMD.injectRcBoxStyles();
  PMD.injectRcOverlayStyles();
  var ok1 = PMD.bindRcBoxEvents(), ok2 = PMD.installRcModeHooks();
  if (!ok1 || !ok2) {
    var tries = 0, t = setInterval(function () {
      tries++;
      if ((PMD.bindRcBoxEvents() && PMD.installRcModeHooks()) || tries > 80) clearInterval(t);
    }, 250);
  }
};

PMD.bootRcLegoGuide();


var PMD = globalThis.__PM_DIAMANTY_NS__ || (globalThis.__PM_DIAMANTY_NS__ = {});

PMD.RC_BRIDGE_URL = 'http://127.0.0.1:17580/api/rc_step';
PMD.rcBridgeReady = false;
PMD.rcMouse = { cx: null, cy: null, ts: 0 };
PMD.rcAutoBusy = false;
PMD.rcAutoAbortFlag = false;
PMD.rcLastAutoKey = '';
PMD.rcAutoPlaceStatusText = '';
PMD.rcMouseEventsBound = false;

PMD.getRcViewportOrigin = function () {
  var canvas = document.querySelector('#openfl-content canvas');
  var rect = canvas ? canvas.getBoundingClientRect() : null;
  var innerW = window.innerWidth || 1920, innerH = window.innerHeight || 945;
  var outerW = window.outerWidth || innerW, outerH = window.outerHeight || 1032;
  var wDiff = Math.max(0, outerW - innerW);
  var bLeft = wDiff <= 24 ? Math.round(wDiff / 2) : 0;
  var bBot = wDiff <= 24 ? Math.round(wDiff / 2) : 0;
  var chromeTop = Math.max(0, outerH - innerH - bBot);
  return {
    originScreenX: (window.screenX || 0) + bLeft,
    originScreenY: (window.screenY || 0) + chromeTop,
    rect: rect,
    dpr: Number(window.devicePixelRatio) || 1
  };
};

PMD.sendRcBridgeStep = async function (payload) {
  var vp = PMD.getRcViewportOrigin();
  var body = Object.assign({
    dpr: vp.dpr,
    originScreenX: vp.originScreenX,
    originScreenY: vp.originScreenY,
    mouseClientX: PMD.rcMouse.cx,
    mouseClientY: PMD.rcMouse.cy,
    anchorFreshMs: PMD.rcMouse.ts ? (Date.now() - PMD.rcMouse.ts) : 99999
  }, payload || {});

  try {
    var ctrl = typeof AbortController === 'function' ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 3500) : null;
    var resp = await fetch(PMD.RC_BRIDGE_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: ctrl ? ctrl.signal : undefined
    });
    if (timer) clearTimeout(timer);
    if (resp && resp.ok) {
      var json = await resp.json();
      if (json && json.ok) PMD.rcBridgeReady = true;
      return json || { ok: false, reason: 'empty' };
    }
  } catch (e) {}

  try {
    var b64 = btoa(unescape(encodeURIComponent(JSON.stringify(body)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    var r2 = await fetch(PMD.RC_BRIDGE_URL + '?d=' + encodeURIComponent(b64));
    if (r2 && r2.ok) {
      var j2 = await r2.json();
      if (j2 && j2.ok) PMD.rcBridgeReady = true;
      return j2 || { ok: false, reason: 'empty' };
    }
  } catch (e2) {}

  PMD.rcBridgeReady = false;
  return { ok: false, reason: 'bridge_unreachable' };
};

PMD.probeRcDispecerBridge = async function () {
  var res = await PMD.sendRcBridgeStep({ op: 'ping' });
  PMD.rcBridgeReady = Boolean(res && res.ok);
  if (document.getElementById('PmRcLegoBox') && typeof PMD.renderRcLegoBoxBody === 'function') {
    PMD.renderRcLegoBoxBody();
  }
  return PMD.rcBridgeReady;
};

PMD.abortRcAutoPlace = function () {
  PMD.rcAutoAbortFlag = true;
  PMD.rcAutoPlaceStatusText = '';
};

PMD.onRcAutoPlaceToggledOn = async function () {
  PMD.rcAutoAbortFlag = false;
  PMD.rcLastAutoKey = '';
  var ok = await PMD.probeRcDispecerBridge();
  if (!ok) {
    PMD.rcViewOpts.autoPlace = false;
    PMD.renderRcLegoBoxBody();
    if (globalThis.FH && FH.HTML && typeof FH.HTML.ShowToastMsg === 'function') {
      FH.HTML.ShowToastMsg({ head: '⚠️ Dispečer neběží', text: 'Spusť nejprve aplikaci PmCbDispecer ve Windows (port 17580), aby mohla ovládat Win32 myš.', type: 'warning', hideAfter: 4500 });
    }
  }
};

PMD.computeRcSafeCanvasPoint = function (rect) {
  var minX = 275, maxX = Math.max(320, rect.width - 90);
  var minY = 95, maxY = Math.max(150, rect.height - 80);
  var box = document.getElementById('PmRcLegoBox');
  if (box && box.style.display !== 'none' && typeof box.getBoundingClientRect === 'function') {
    var br = box.getBoundingClientRect();
    if (br.width > 40 && br.height > 40) {
      var bx1 = br.left - rect.left, bx2 = br.right - rect.left;
      if (bx1 > rect.width * 0.45) maxX = Math.max(minX + 80, Math.min(maxX, bx1 - 30));
      else if (bx2 < rect.width * 0.55) minX = Math.min(maxX - 80, Math.max(minX, bx2 + 30));
    }
  }
  return { minX: minX, maxX: maxX, minY: minY, maxY: maxY, cx: (minX + maxX) * 0.5, cy: (minY + maxY) * 0.5 };
};

PMD.panRcTileIntoSafeView = async function (tx, ty, sessionId, firstDelayMs) {
  for (var stroke = 0; stroke < 4; stroke++) {
    if (PMD.rcAutoAbortFlag || !PMD.isReconstructionModeActive() || !PMD.rcLegoEnabled) return false;
    var canvas = document.querySelector('#openfl-content canvas');
    var rect = canvas ? canvas.getBoundingClientRect() : null;
    var scene = rect ? PMD.getActiveIsoScene() : null;
    var basis = scene ? PMD.computeIsoBasis(scene, rect) : null;
    if (!basis || !rect) return false;

    var pt = basis.project(tx, ty);
    if (!PMD.isRcPointOccluded(pt.x, pt.y, rect)) return true;

    var safe = PMD.computeRcSafeCanvasPoint(rect);
    var needDx = safe.cx - pt.x, needDy = safe.cy - pt.y;
    var maxSpanX = Math.max(90, (safe.maxX - safe.minX) * 0.42);
    var maxSpanY = Math.max(75, (safe.maxY - safe.minY) * 0.42);
    var scale = Math.min(1, maxSpanX / Math.max(1, Math.abs(needDx) * 0.5), maxSpanY / Math.max(1, Math.abs(needDy) * 0.5));
    var dragDx = needDx * scale, dragDy = needDy * scale;
    if (Math.hypot(dragDx, dragDy) < 28) return true;

    var x1 = rect.left + safe.cx - dragDx * 0.5, y1 = rect.top + safe.cy - dragDy * 0.5;
    var x2 = rect.left + safe.cx + dragDx * 0.5, y2 = rect.top + safe.cy + dragDy * 0.5;

    var res = await PMD.sendRcBridgeStep({
      op: 'pan', sessionId: sessionId,
      delayMs: (stroke === 0) ? firstDelayMs : 45,
      x1: x1, y1: y1, x2: x2, y2: y2
    });
    if (!res || !res.ok) return false;
    await new Promise(function (r) { setTimeout(r, 70); });
  }
  return true;
};

PMD.runRcAutoPlaceEntity = async function (initialHeld) {
  if (PMD.rcAutoBusy || !initialHeld || initialHeld.isStreet) return;
  var ev = PMD.rcEval || PMD.evaluateRcLegoState();
  if (!ev) return;
  var slots = ev.unplacedByMeta[initialHeld.metaId] || [];
  if (slots.length === 0) return;

  PMD.rcAutoBusy = true;
  PMD.rcAutoAbortFlag = false;
  var sessionId = 'rc_' + initialHeld.entityId + '_' + Date.now();

  try {
    var canvas = document.querySelector('#openfl-content canvas');
    var rect = canvas ? canvas.getBoundingClientRect() : null;
    var scene = rect ? PMD.getActiveIsoScene() : null;
    var basis = scene ? PMD.computeIsoBasis(scene, rect) : null;
    if (!basis || !rect) return;

    var safe = PMD.computeRcSafeCanvasPoint(rect);
    var chosen = slots[0], bestScore = Infinity;
    for (var i = 0; i < slots.length; i++) {
      var p = basis.project(slots[i].x + slots[i].width * 0.5, slots[i].y + slots[i].length * 0.5);
      var occ = PMD.isRcPointOccluded(p.x, p.y, rect);
      var score = Math.hypot(p.x - safe.cx, p.y - safe.cy) + (occ ? 5000 : 0);
      if (score < bestScore) { bestScore = score; chosen = slots[i]; }
    }

    PMD.rcAutoPlaceStatusText = 'Pokládám ' + chosen.name + ' na [' + chosen.x + ', ' + chosen.y + ']…';
    PMD.updateRcHeldBanner(initialHeld);

    var reactionMs = 265 + Math.floor(Math.random() * 165);
    var midTx = chosen.x + chosen.width * 0.5, midTy = chosen.y + chosen.length * 0.5;
    var firstPt = basis.project(midTx, midTy);
    var didPan = false;

    if (PMD.isRcPointOccluded(firstPt.x, firstPt.y, rect)) {
      didPan = true;
      var panOk = await PMD.panRcTileIntoSafeView(midTx, midTy, sessionId, reactionMs);
      if (!panOk) return;
    }

    var stillHeld = PMD.getRcHeldEntity();
    if (!stillHeld || stillHeld.entityId !== initialHeld.entityId || PMD.rcAutoAbortFlag || !PMD.rcViewOpts.autoPlace) return;

    rect = canvas.getBoundingClientRect();
    scene = PMD.getActiveIsoScene();
    basis = scene ? PMD.computeIsoBasis(scene, rect) : null;
    if (!basis) return;

    var aimPt = basis.project(midTx, midTy);
    var curAimX = rect.left + aimPt.x, curAimY = rect.top + aimPt.y;
    var mvRes = await PMD.sendRcBridgeStep({
      op: 'move', sessionId: sessionId, fine: false,
      delayMs: didPan ? 55 : reactionMs,
      tx: curAimX, ty: curAimY
    });
    if (!mvRes || !mvRes.ok) return;

    for (var nudge = 0; nudge < 3; nudge++) {
      await new Promise(function (r) { setTimeout(r, 42); });
      var hNow = PMD.getRcHeldEntity();
      if (!hNow || hNow.entityId !== initialHeld.entityId || PMD.rcAutoAbortFlag || !PMD.rcViewOpts.autoPlace) return;
      if (hNow.tileX === chosen.x && hNow.tileY === chosen.y) {
        await PMD.sendRcBridgeStep({ op: 'click', sessionId: sessionId });
        return;
      }
      if (hNow.tileX === null || hNow.tileY === null || nudge === 2) break;
      rect = canvas.getBoundingClientRect();
      scene = PMD.getActiveIsoScene();
      basis = scene ? PMD.computeIsoBasis(scene, rect) : null;
      if (!basis) return;
      var dtx = chosen.x - hNow.tileX, dty = chosen.y - hNow.tileY;
      curAimX += dtx * basis.ux + dty * basis.vx;
      curAimY += dtx * basis.uy + dty * basis.vy;
      var nRes = await PMD.sendRcBridgeStep({ op: 'move', sessionId: sessionId, fine: true, delayMs: 35, tx: curAimX, ty: curAimY });
      if (!nRes || !nRes.ok) return;
    }
  } finally {
    PMD.rcAutoPlaceStatusText = '';
    PMD.rcAutoBusy = false;
  }
};

PMD.autoLayRcStreetRun = async function (runKey) {
  if (PMD.rcAutoBusy || !PMD.isReconstructionModeActive() || !PMD.rcLegoEnabled) return;
  var ev = PMD.rcEval || PMD.evaluateRcLegoState();
  if (!ev) return;
  var run = null;
  for (var i = 0; i < ev.streetRuns.length; i++) {
    if (ev.streetRuns[i].key === runKey) { run = ev.streetRuns[i]; break; }
  }
  if (!run) return;

  PMD.rcAutoBusy = true;
  PMD.rcAutoAbortFlag = false;
  var sessionId = 'rc_st_' + Date.now();
  try {
    PMD.rcAutoPlaceStatusText = 'Natahuji Pás #' + run.runNum + ' [' + run.startX + ',' + run.startY + '] ➔ [' + run.endX + ',' + run.endY + ']…';
    PMD.updateRcHeldBanner(null);

    if (!(await PMD.panRcTileIntoSafeView(run.startX + 0.5, run.startY + 0.5, sessionId, 220))) return;
    var canvas = document.querySelector('#openfl-content canvas');
    var rect = canvas.getBoundingClientRect();
    var basis = PMD.computeIsoBasis(PMD.getActiveIsoScene(), rect);
    if (!basis) return;
    var p1 = basis.project(run.startX + 0.5, run.startY + 0.5);
    var m1 = await PMD.sendRcBridgeStep({ op: 'move', sessionId: sessionId, delayMs: 80, tx: rect.left + p1.x, ty: rect.top + p1.y });
    if (!m1 || !m1.ok || PMD.rcAutoAbortFlag) return;
    var c1 = await PMD.sendRcBridgeStep({ op: 'click', sessionId: sessionId });
    if (!c1 || !c1.ok || run.count <= 1) return;

    if (!(await PMD.panRcTileIntoSafeView(run.endX + 0.5, run.endY + 0.5, sessionId, 140))) return;
    rect = canvas.getBoundingClientRect();
    basis = PMD.computeIsoBasis(PMD.getActiveIsoScene(), rect);
    if (!basis) return;
    var p2 = basis.project(run.endX + 0.5, run.endY + 0.5);
    var m2 = await PMD.sendRcBridgeStep({ op: 'move', sessionId: sessionId, delayMs: 90, tx: rect.left + p2.x, ty: rect.top + p2.y });
    if (!m2 || !m2.ok || PMD.rcAutoAbortFlag) return;
    await PMD.sendRcBridgeStep({ op: 'click', sessionId: sessionId });
  } finally {
    PMD.rcAutoPlaceStatusText = '';
    PMD.rcAutoBusy = false;
  }
};

PMD.checkRcAutoPlaceTick = function (held) {
  if (!held) { PMD.rcLastAutoKey = ''; return; }
  if (!PMD.rcViewOpts.autoPlace || PMD.rcAutoBusy || held.isStreet) return;
  var key = String(held.entityId);
  if (key === PMD.rcLastAutoKey) return;
  PMD.rcLastAutoKey = key;
  PMD.runRcAutoPlaceEntity(held);
};

PMD.bindRcMouseTracker = function () {
  if (PMD.rcMouseEventsBound) return;
  window.addEventListener('mousemove', function (e) {
    PMD.rcMouse.cx = e.clientX; PMD.rcMouse.cy = e.clientY; PMD.rcMouse.ts = Date.now();
  }, true);
  window.addEventListener('mousedown', function (e) {
    PMD.rcMouse.cx = e.clientX; PMD.rcMouse.cy = e.clientY; PMD.rcMouse.ts = Date.now();
    if (e.button === 2) { PMD.rcStreetDrag = null; PMD.abortRcAutoPlace(); return; }
    if (e.button !== 0 || !PMD.rcLegoEnabled || !PMD.isReconstructionModeActive()) return;
    if (e.target && e.target.closest && e.target.closest('.window-box, #hammerBar, #forgehammer-hud')) return;
    var ev = PMD.rcEval, t = PMD.rcLastMouseTile;
    if (!ev || !t || PMD.getRcHeldEntity()) return;
    if (PMD.rcStreetDrag) { PMD.rcStreetDrag = null; return; }
    for (var i = 0; i < ev.streetRuns.length; i++) {
      var r = ev.streetRuns[i];
      if (r.count <= 1) continue;
      if (t.tx === r.startX && t.ty === r.startY) {
        PMD.rcStreetDrag = { key: r.key, runNum: r.runNum, startX: r.startX, startY: r.startY, endX: r.endX, endY: r.endY, count: r.count };
        return;
      }
      if (t.tx === r.endX && t.ty === r.endY) {
        PMD.rcStreetDrag = { key: r.key, runNum: r.runNum, startX: r.endX, startY: r.endY, endX: r.startX, endY: r.startY, count: r.count };
        return;
      }
    }
  }, true);
  window.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { PMD.rcStreetDrag = null; PMD.abortRcAutoPlace(); }
  }, true);
  PMD.rcMouseEventsBound = true;
};

PMD.bindRcMouseTracker();
})();
