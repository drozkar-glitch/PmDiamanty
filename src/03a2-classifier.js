// STAVITEL_JS_APP: PmDiamanty
// STAVITEL_JS_OUT: pm-diamanty.js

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
