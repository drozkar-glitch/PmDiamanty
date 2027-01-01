// STAVITEL_JS_APP: PmDiamanty
// STAVITEL_JS_OUT: pm-diamanty.js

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
