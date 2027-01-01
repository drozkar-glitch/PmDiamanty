// STAVITEL_JS_APP: PmDiamanty
// STAVITEL_JS_OUT: pm-diamanty.js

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
