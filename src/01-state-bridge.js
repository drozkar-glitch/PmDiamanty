// STAVITEL_JS_APP: PmDiamanty
// STAVITEL_JS_OUT: pm-diamanty.js

var PMD = globalThis.__PM_DIAMANTY_NS__ || (globalThis.__PM_DIAMANTY_NS__ = {});

PMD.VERSION = '1.1.4';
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
