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
PMD.activeContext = { type: null, ts: 0 };
PMD.pendingPassive = null;
PMD.lastCounterDay = 0;

PMD.WATCHED_SERVICES = [
  'StartupService', 'ResourceService', 'ItemStoreService', 'ItemShopService',
  'GuildBattlegroundService', 'GuildBattlegroundBuildingService',
  'GuildBattlegroundBattleService', 'GuildBattlegroundProvinceService',
  'GuildExpeditionService', 'QuantumIncursionService', 'QuantumIncursionBuildingService',
  'CityProductionService', 'CityMapService', 'HiddenRewardService', 'QuestService',
  'CastleSystemService', 'CampaignService', 'ProvinceService',
  'NegotiationGameService', 'ArmyUnitManagementService', 'BattlefieldService',
  'PvpArenaService', 'TournamentService', 'ExpansionService', 'GreatBuildingsService',
  'BlueprintService', 'AntiquesDealerService', 'FriendsTavernService',
  'ResearchService', 'ChestService', 'PaymentService', 'PremiumService', 'BillingService'
];

PMD.NOISE_SERVICES = {
  ResourceService: 1, TimeService: 1, TrackingService: 1,
  LogService: 1, MetadataService: 1, NoticeIndicatorService: 1, PerformanceService: 1
};

PMD.KNOWN_BUILDINGS = [
  ['wishwell', 'Studánka přání'], ['wishingwell', 'Studánka přání'],
  ['fountainofyouth', 'Fontána mládí'], ['crowsnest', 'Vraní hnízdo'],
  ['seedvault', 'Semenná banka'], ['hedgemaze', 'Bludiště z živého plotu'],
  ['hedge_maze', 'Bludiště z živého plotu'], ['bluegalaxy', 'Modrá galaxie'],
  ['landmark3', 'Modrá galaxie'], ['himeji', 'Hrad Himedži'], ['spacecarrier', 'Vesmírný transportér']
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
    else if (cls.indexOf('Quantum') === 0) PMD.setContext('qi');
    else if (cls === 'CampaignService' || cls === 'ProvinceService') PMD.setContext('map');
    else if (cls === 'CityProductionService' && mth === 'pickupProduction') PMD.setContext(null);
  }
};

PMD.resolveBuildingName = function (entityId, cityEntityId) {
  var ceId = cityEntityId || '';
  if (!ceId && entityId != null && globalThis.FH && FH.Main && FH.Main.CityMapData && FH.Main.CityMapData[entityId]) {
    ceId = FH.Main.CityMapData[entityId].cityentity_id || '';
  }
  if (ceId && globalThis.FH && FH.Main && FH.Main.BuildingNamesi18n && FH.Main.BuildingNamesi18n[ceId] && FH.Main.BuildingNamesi18n[ceId].name) {
    return String(FH.Main.BuildingNamesi18n[ceId].name);
  }
  if (ceId) {
    var lower = ceId.toLowerCase();
    for (var i = 0; i < PMD.KNOWN_BUILDINGS.length; i++) {
      if (lower.indexOf(PMD.KNOWN_BUILDINGS[i][0]) !== -1) return PMD.KNOWN_BUILDINGS[i][1];
    }
  }
  return '';
};

PMD.describeCityPickup = function (pkt, delta) {
  var mth = pkt.requestMethod || '';
  if (mth === 'pickupAll' || (delta === -5 && mth.toLowerCase().indexOf('pickup') !== -1)) {
    return delta === -5 ? 'Hromadný sběr města (5 dia)' : 'Hromadný sběr města (čistý zisk po odečtení 5 dia)';
  }
  if (delta < 0) return 'Okamžité dokončení výroby ve městě';
  var rd = pkt.responseData || {};
  var entities = Array.isArray(rd.updatedEntities) ? rd.updatedEntities : (Array.isArray(rd.cityEntities) ? rd.cityEntities : []);
  var names = [];
  for (var i = 0; i < entities.length; i++) {
    var ent = entities[i];
    var bName = (ent && typeof ent === 'object') ? PMD.resolveBuildingName(ent.id, ent.cityentity_id) : '';
    if (bName && names.indexOf(bName) === -1) names.push(bName);
  }
  if (names.length === 0 && Array.isArray(pkt.postData) && Array.isArray(pkt.postData[0])) {
    for (var j = 0; j < pkt.postData[0].length && j < 5; j++) {
      var pName = PMD.resolveBuildingName(pkt.postData[0][j], null);
      if (pName && names.indexOf(pName) === -1) names.push(pName);
    }
  }
  return (names.length >= 1 && names.length <= 3) ? ('Sběr produkce: ' + names.join(', ')) : 'Sběr produkce ve městě';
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
  var slot = rd.slot || {}, rewardName = (slot.reward && slot.reward.name) ? String(slot.reward.name) : '';
  var costKeys = (slot.baseCost && slot.baseCost.resources) ? Object.keys(slot.baseCost.resources).join(' ') : '';
  var metaKeys = (meta && Array.isArray(meta.resources)) ? meta.resources.join(' ') : '';
  var hay = (shopId + ' ' + shopName + ' ' + costKeys + ' ' + metaKeys).toLowerCase();
  var cat = 'shop', fallbackShop = 'Herní obchod';
  if (/battleground|gbg|bitv|bitev/.test(hay)) { cat = 'cb'; fallbackShop = 'CB Obchod'; }
  else if (/expedition|gex|expedic/.test(hay)) { cat = 'ge'; fallbackShop = 'Obchod expedice'; }
  else if (/quantum|incursion|kvantov/.test(hay)) { cat = 'qi'; fallbackShop = 'Obchod QI'; }
  else if (/event|událost/.test(hay)) { cat = 'event'; fallbackShop = 'Obchod události'; }
  var desc = mth === 'refreshStore'
    ? 'Obnovení nabídky obchodu'
    : (rewardName ? ((delta > 0 ? 'Nákup: ' : 'Výdej: ') + rewardName) : (delta > 0 ? 'Zisk diamantů v obchodě' : 'Útrata v obchodě'));
  return { isPassive: false, category: cat, detail: (shopName || fallbackShop) + ' — ' + desc, method: 'ItemStoreService.' + mth };
};

PMD.extractPremiumBalance = function (packets) {
  var found = null;
  for (var i = 0; i < packets.length; i++) {
    var p = packets[i], rd = (p && p.responseData && typeof p.responseData === 'object') ? p.responseData : null;
    if (!rd) continue;
    if (p.requestClass === 'ResourceService') {
      var res = (rd.resources && typeof rd.resources === 'object') ? rd.resources : rd;
      if (typeof res.premium === 'number' && isFinite(res.premium)) found = Math.round(res.premium);
      else if (p.requestMethod === 'getPlayerResources' || (typeof res.money === 'number' && typeof res.supplies === 'number')) found = 0;
    } else if (p.requestClass === 'StartupService' && found === null && rd.resources && typeof rd.resources === 'object') {
      var sRes = (rd.resources.resources && typeof rd.resources.resources === 'object') ? rd.resources.resources : rd.resources;
      if (typeof sRes.premium === 'number' && isFinite(sRes.premium)) found = Math.round(sRes.premium);
      else if (typeof sRes.money === 'number' && typeof sRes.supplies === 'number') found = 0;
    }
  }
  return found;
};

PMD.classifyBatch = function (packets, delta) {
  var meaningful = [], hasStartup = false;
  for (var i = 0; i < packets.length; i++) {
    var p = packets[i];
    if (!p || !p.requestClass) continue;
    var cls = p.requestClass, mth = p.requestMethod || '';
    if (cls === 'StartupService') { hasStartup = true; continue; }
    if (PMD.NOISE_SERVICES[cls]) continue;
    if (cls === 'ItemStoreService' && /^(getConfigs|getStore|updateUnlockConditions)$/.test(mth)) continue;
    if (cls === 'ConversationService' && /^(getOverview|getTeasers)$/.test(mth)) continue;
    if (cls === 'FriendsTavernService' && /^(getOtherTavernStates|getConfig)$/.test(mth)) continue;
    if (cls === 'OtherPlayerService' && mth === 'getEventsPaginated') continue;
    meaningful.push(p);
  }
  if (meaningful.length === 0) {
    return {
      isPassive: true, category: 'external', worldOverride: PMD.bridgeActive ? 'mobil' : PMD.getCurrentWorld(),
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
  var cbPkt = hasClass('GuildBattleground');
  if (cbPkt) {
    var cbMth = (cbPkt.requestMethod || '').toLowerCase();
    if (delta > 0) return { isPassive: false, category: 'cb', detail: exactClass('NegotiationGameService') ? 'CB: Odměna za vyjednávání' : 'CB: Odměna za boj', method: tag(cbPkt) };
    var isBuild = /build|finish/.test(cbMth) || cbPkt.requestClass.indexOf('Building') !== -1;
    return { isPassive: false, category: 'cb', detail: isBuild ? 'CB: Okamžité dokončení budovy v provincii' : 'CB: Výdej v Cechovních bitvách', method: tag(cbPkt) };
  }
  var qiPkt = hasClass('Quantum');
  if (qiPkt) return { isPassive: false, category: 'qi', detail: delta > 0 ? 'QI: Odměna z Kvantových invazí' : 'QI: Nákup v Kvantových invazích', method: tag(qiPkt) };
  var gePkt = exactClass('GuildExpeditionService');
  if (gePkt) return { isPassive: false, category: 'ge', detail: delta > 0 ? 'Expedice: Odměna ze střetu / truhly' : 'Expedice: Výdej v Cechovní expedici', method: tag(gePkt) };
  var cityPkt = exactClass('CityProductionService');
  if (cityPkt) return { isPassive: false, category: 'city', detail: PMD.describeCityPickup(cityPkt, delta), method: tag(cityPkt) };
  var incPkt = exactClass('HiddenRewardService');
  if (incPkt) return { isPassive: false, category: 'incident', detail: 'Příhoda v okolí města', method: tag(incPkt) };
  var questPkt = exactClass('QuestService');
  if (questPkt) return { isPassive: false, category: 'quest', detail: delta > 0 ? 'Odměna za splnění úkolu' : 'Dokončení podmínky úkolu', method: tag(questPkt) };
  var castlePkt = exactClass('CastleSystemService') || exactClass('CampaignService') || exactClass('ProvinceService');
  if (castlePkt) {
    var cDesc = castlePkt.requestClass === 'CastleSystemService' ? 'Hradní systém' : (delta > 0 ? 'Mapa území: Odměna za sektor / provincii' : 'Mapa území: Průzkum / vyjednávání');
    return { isPassive: false, category: 'castle_map', detail: cDesc, method: tag(castlePkt) };
  }
  var evPkt = meaningful.find(function (x) { return /Event|Minigame|BoardGame/.test(x.requestClass) || x.requestClass === 'ChestService'; });
  if (evPkt) return { isPassive: false, category: 'event', detail: delta > 0 ? 'Herní událost (Event): Zisk diamantů' : 'Herní událost (Event): Nákup v eventu', method: tag(evPkt) };
  var negPkt = exactClass('NegotiationGameService'), healPkt = exactClass('ArmyUnitManagementService');
  var battlePkt = exactClass('BattlefieldService') || exactClass('PvpArenaService') || exactClass('TournamentService');
  if (negPkt || healPkt || battlePkt) {
    var ctx = PMD.getRecentContext(), actPkt = negPkt || healPkt || battlePkt;
    var baseLbl = negPkt ? (delta < 0 ? 'Dokoupení tahu ve vyjednávání' : 'Odměna za vyjednávání') : (healPkt ? 'Léčení / oživení jednotek' : (delta > 0 ? 'Odměna z boje / PvP' : 'Výdej v boji / PvP'));
    var ctxMap = { cb: ['cb', 'CB: '], ge: ['ge', 'Expedice: '], qi: ['qi', 'QI: '], map: ['castle_map', 'Mapa území: '] };
    if (ctx && ctxMap[ctx]) return { isPassive: false, category: ctxMap[ctx][0], detail: ctxMap[ctx][1] + baseLbl, method: tag(actPkt) };
    return { isPassive: false, category: 'combat', detail: baseLbl, method: tag(actPkt) };
  }
  var shopMap = {
    ExpansionService: 'Zakoupení rozšíření města', GreatBuildingsService: 'Velkolepá budova (plánek / stavba)',
    BlueprintService: 'Dokoupení plánku Velkolepé budovy', AntiquesDealerService: 'Starožitník',
    FriendsTavernService: 'Krčma přátel (bonus / vylepšení)', ResearchService: 'Výzkum technologií',
    CityMapService: 'Stavba / rozšíření ve městě', ItemShopService: 'Herní obchod'
  };
  for (var sKey in shopMap) {
    if (Object.prototype.hasOwnProperty.call(shopMap, sKey) && exactClass(sKey)) {
      return { isPassive: false, category: 'shop', detail: shopMap[sKey], method: tag(exactClass(sKey)) };
    }
  }
  var mTag = tag(meaningful[0]);
  return { isPassive: false, category: 'other', detail: (delta > 0 ? 'Příjem: ' : 'Výdej: ') + mTag, method: mTag };
};

PMD.isDuplicateExternal = function (fresh, delta, newBalance, ts) {
  var top = fresh.transactions && fresh.transactions[0];
  return !!(top && top.category === 'external' && top.delta === delta && top.balanceAfter === newBalance && Math.abs(top.ts - ts) < 15000);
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
    if (prePassiveSnapshot && typeof prePassiveSnapshot.balance === 'number' && fresh.lastBalance !== prePassiveSnapshot.balance) {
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
  var detectedTs = Date.now(), curWorld = PMD.getCurrentWorld();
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
  PMD.pendingPassive = { balance: newBalance, ts: detectedTs, timer: timer };
};

PMD.processBatch = function (packets, hadStockSignal) {
  if (packets && packets.length > 0) PMD.updateContextFromBatch(packets);
  var newPremium = PMD.extractPremiumBalance(packets || []);
  if (newPremium === null && hadStockSignal) newPremium = PMD.readHammerPremium();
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
    prePassive = { balance: PMD.pendingPassive.balance, ts: PMD.pendingPassive.ts };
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
  if (PMD.initialStockChecked) return;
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
  if (typeof FH.proxy.addRawHandler === 'function') FH.proxy.addRawHandler(onHttp);
  if (typeof FH.proxy.addRawWsHandler === 'function') FH.proxy.addRawWsHandler(onWs);
  for (var i = 0; i < PMD.WATCHED_SERVICES.length; i++) FH.proxy.addHandler(PMD.WATCHED_SERVICES[i], 'all', onHttp);
  if (typeof FH.proxy.addWsHandler === 'function') {
    var wsList = ['ResourceService', 'ItemStoreService', 'GuildBattlegroundService', 'PaymentService', 'PremiumService'];
    for (var w = 0; w < wsList.length; w++) {
      if (FH.proxy.addWsHandler.length >= 3) FH.proxy.addWsHandler(wsList[w], 'all', onWs);
      else FH.proxy.addWsHandler(wsList[w], onWs);
    }
  }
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
