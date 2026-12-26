// STAVITEL_JS_APP: PmDiamanty
// STAVITEL_JS_OUT: pm-diamanty.js

var PMD = globalThis.__PM_DIAMANTY_NS__ || (globalThis.__PM_DIAMANTY_NS__ = {});

PMD.packetQueue = [];
PMD.flushScheduled = false;
PMD.proxyHooked = false;
PMD.menuHooked = false;
PMD.activeContext = { type: null, ts: 0 };
PMD.pendingPassive = null;
PMD.lastCounterDay = 0;

PMD.NOISE_SERVICES = {
  ResourceService: true,
  TimeService: true,
  TrackingService: true,
  LogService: true,
  MetadataService: true,
  NoticeIndicatorService: true,
  PerformanceService: true
};

PMD.KNOWN_BUILDINGS = [
  { match: 'wishwell', name: 'Studánka přání' },
  { match: 'wishingwell', name: 'Studánka přání' },
  { match: 'fountainofyouth', name: 'Fontána mládí' },
  { match: 'crowsnest', name: 'Vraní hnízdo' },
  { match: 'seedvault', name: 'Semenná banka' },
  { match: 'hedgemaze', name: 'Bludiště z živého plotu' },
  { match: 'hedge_maze', name: 'Bludiště z živého plotu' },
  { match: 'bluegalaxy', name: 'Modrá galaxie' },
  { match: 'landmark3', name: 'Modrá galaxie' },
  { match: 'himeji', name: 'Hrad Himedži' },
  { match: 'spacecarrier', name: 'Vesmírný transportér' }
];

PMD.setContext = function (type) {
  PMD.activeContext = { type: type, ts: Date.now() };
};

PMD.getRecentContext = function () {
  if (!PMD.activeContext || !PMD.activeContext.type) return null;
  if (Date.now() - PMD.activeContext.ts > 15 * 60 * 1000) return null;
  return PMD.activeContext.type;
};

PMD.updateContextFromBatch = function (packets) {
  for (var i = 0; i < packets.length; i++) {
    var cls = packets[i].requestClass || '';
    var mth = packets[i].requestMethod || '';
    if (cls.indexOf('GuildBattleground') === 0) {
      PMD.setContext('cb');
    } else if (cls === 'GuildExpeditionService') {
      PMD.setContext('ge');
    } else if (cls.indexOf('Quantum') === 0) {
      PMD.setContext('qi');
    } else if (cls === 'CampaignService' || cls === 'ProvinceService') {
      PMD.setContext('map');
    } else if (cls === 'CityProductionService' && mth === 'pickupProduction') {
      PMD.setContext(null);
    }
  }
};

PMD.resolveBuildingName = function (entityId, cityEntityId) {
  var ceId = cityEntityId || '';
  if (!ceId && entityId !== undefined && entityId !== null && globalThis.FH && FH.Main && FH.Main.CityMapData) {
    var mapObj = FH.Main.CityMapData[entityId];
    if (mapObj && mapObj.cityentity_id) {
      ceId = mapObj.cityentity_id;
    }
  }
  if (ceId && globalThis.FH && FH.Main && FH.Main.BuildingNamesi18n && FH.Main.BuildingNamesi18n[ceId]) {
    var localized = FH.Main.BuildingNamesi18n[ceId].name;
    if (localized) return String(localized);
  }
  if (ceId) {
    var lower = ceId.toLowerCase();
    for (var i = 0; i < PMD.KNOWN_BUILDINGS.length; i++) {
      if (lower.indexOf(PMD.KNOWN_BUILDINGS[i].match) !== -1) {
        return PMD.KNOWN_BUILDINGS[i].name;
      }
    }
  }
  return '';
};

PMD.describeCityPickup = function (pkt, delta) {
  var mth = pkt.requestMethod || '';
  if (mth === 'pickupAll' || (delta === -5 && mth.toLowerCase().indexOf('pickup') !== -1)) {
    if (delta === -5) return 'Hromadný sběr města (5 dia)';
    if (delta > 0) return 'Hromadný sběr města (čistý zisk po odečtení 5 dia)';
  }
  if (delta < 0) {
    return 'Okamžité dokončení výroby ve městě';
  }

  var rd = pkt.responseData || {};
  var entities = [];
  if (Array.isArray(rd.updatedEntities)) entities = rd.updatedEntities;
  else if (Array.isArray(rd.cityEntities)) entities = rd.cityEntities;

  var names = [];
  for (var i = 0; i < entities.length; i++) {
    var ent = entities[i];
    if (!ent || typeof ent !== 'object') continue;
    var bName = PMD.resolveBuildingName(ent.id, ent.cityentity_id);
    if (bName && names.indexOf(bName) === -1) {
      names.push(bName);
    }
  }

  if (names.length === 0 && Array.isArray(pkt.postData) && Array.isArray(pkt.postData[0])) {
    var ids = pkt.postData[0];
    for (var j = 0; j < ids.length && j < 5; j++) {
      var pName = PMD.resolveBuildingName(ids[j], null);
      if (pName && names.indexOf(pName) === -1) names.push(pName);
    }
  }

  if (names.length === 1) {
    return 'Sběr produkce: ' + names[0];
  }
  if (names.length > 1 && names.length <= 3) {
    return 'Sběr produkce: ' + names.join(', ');
  }
  return 'Sběr produkce ve městě';
};

PMD.extractPremiumBalance = function (packets) {
  var found = null;
  for (var i = 0; i < packets.length; i++) {
    var p = packets[i];
    if (!p || p.requestClass !== 'ResourceService') continue;
    var rd = p.responseData;
    if (!rd || typeof rd !== 'object') continue;
    var res = rd.resources;
    if (
      res &&
      typeof res === 'object' &&
      typeof res.premium === 'number' &&
      isFinite(res.premium) &&
      (p.requestMethod === 'getPlayerResources' || (typeof res.money === 'number' && typeof res.supplies === 'number'))
    ) {
      found = Math.round(res.premium);
    }
  }
  return found;
};

PMD.classifyBatch = function (packets, delta) {
  var meaningful = [];
  var hasStartup = false;

  for (var i = 0; i < packets.length; i++) {
    var p = packets[i];
    if (!p || !p.requestClass) continue;
    var cls = p.requestClass;
    var mth = p.requestMethod || '';

    if (cls === 'StartupService') {
      hasStartup = true;
      continue;
    }
    if (PMD.NOISE_SERVICES[cls]) continue;
    if (cls === 'ConversationService' && (mth === 'getOverview' || mth === 'getTeasers')) continue;
    if (cls === 'FriendsTavernService' && (mth === 'getOtherTavernStates' || mth === 'getConfig')) continue;
    if (cls === 'OtherPlayerService' && mth === 'getEventsPaginated') continue;

    meaningful.push(p);
  }

  if (meaningful.length === 0) {
    return {
      isPassive: true,
      category: 'external',
      worldOverride: PMD.bridgeActive ? 'mobil' : PMD.getCurrentWorld(),
      detail: PMD.bridgeActive ? 'Změna mimo prohlížeč (mobilní aplikace)' : 'Změna mimo toto okno (mobil / jiný svět)',
      method: hasStartup ? 'StartupService.getData' : 'ResourceService.sync'
    };
  }

  var hasClass = function (prefix) {
    for (var k = 0; k < meaningful.length; k++) {
      if (meaningful[k].requestClass.indexOf(prefix) === 0) return meaningful[k];
    }
    return null;
  };

  var exactClass = function (name) {
    for (var k = 0; k < meaningful.length; k++) {
      if (meaningful[k].requestClass === name) return meaningful[k];
    }
    return null;
  };

  var primary = meaningful[0];
  var methodTag = primary.requestClass + '.' + (primary.requestMethod || 'call');

  var cbPkt = hasClass('GuildBattleground');
  if (cbPkt) {
    var cbMth = (cbPkt.requestMethod || '').toLowerCase();
    methodTag = cbPkt.requestClass + '.' + (cbPkt.requestMethod || '');
    if (delta > 0) {
      var isNeg = !!exactClass('NegotiationGameService');
      return { isPassive: false, category: 'cb', detail: isNeg ? 'CB: Odměna za vyjednávání' : 'CB: Odměna za boj', method: methodTag };
    }
    if (cbMth.indexOf('build') !== -1 || cbMth.indexOf('finish') !== -1 || cbPkt.requestClass.indexOf('Building') !== -1) {
      return { isPassive: false, category: 'cb', detail: 'CB: Okamžité dokončení budovy v provincii', method: methodTag };
    }
    return { isPassive: false, category: 'cb', detail: 'CB: Výdej v Cechovních bitvách', method: methodTag };
  }

  var qiPkt = hasClass('Quantum');
  if (qiPkt) {
    methodTag = qiPkt.requestClass + '.' + (qiPkt.requestMethod || '');
    return {
      isPassive: false,
      category: 'qi',
      detail: delta > 0 ? 'QI: Odměna z Kvantových invazí' : 'QI: Nákup v Kvantových invazích',
      method: methodTag
    };
  }

  var gePkt = exactClass('GuildExpeditionService');
  if (gePkt) {
    methodTag = 'GuildExpeditionService.' + (gePkt.requestMethod || '');
    return {
      isPassive: false,
      category: 'ge',
      detail: delta > 0 ? 'Expedice: Odměna ze střetu / truhly' : 'Expedice: Výdej v Cechovní expedici',
      method: methodTag
    };
  }

  var cityPkt = exactClass('CityProductionService');
  if (cityPkt) {
    methodTag = 'CityProductionService.' + (cityPkt.requestMethod || '');
    return {
      isPassive: false,
      category: 'city',
      detail: PMD.describeCityPickup(cityPkt, delta),
      method: methodTag
    };
  }

  var incPkt = exactClass('HiddenRewardService');
  if (incPkt) {
    return {
      isPassive: false,
      category: 'incident',
      detail: 'Příhoda v okolí města',
      method: 'HiddenRewardService.' + (incPkt.requestMethod || '')
    };
  }

  var questPkt = exactClass('QuestService');
  if (questPkt) {
    return {
      isPassive: false,
      category: 'quest',
      detail: delta > 0 ? 'Odměna za splnění úkolu' : 'Dokončení podmínky úkolu',
      method: 'QuestService.' + (questPkt.requestMethod || '')
    };
  }

  var castlePkt = exactClass('CastleSystemService') || exactClass('CampaignService') || exactClass('ProvinceService');
  if (castlePkt) {
    var isCastle = castlePkt.requestClass === 'CastleSystemService';
    return {
      isPassive: false,
      category: 'castle_map',
      detail: isCastle
        ? 'Hradní systém'
        : (delta > 0 ? 'Mapa území: Odměna za sektor / provincii' : 'Mapa území: Průzkum / vyjednávání'),
      method: castlePkt.requestClass + '.' + (castlePkt.requestMethod || '')
    };
  }

  for (var eIdx = 0; eIdx < meaningful.length; eIdx++) {
    var ec = meaningful[eIdx].requestClass;
    if (ec.indexOf('Event') !== -1 || ec === 'ChestService' || ec.indexOf('Minigame') !== -1 || ec.indexOf('BoardGame') !== -1) {
      return {
        isPassive: false,
        category: 'event',
        detail: delta > 0 ? 'Herní událost (Event): Zisk diamantů' : 'Herní událost (Event): Nákup v eventu',
        method: ec + '.' + (meaningful[eIdx].requestMethod || '')
      };
    }
  }

  var negPkt = exactClass('NegotiationGameService');
  var healPkt = exactClass('ArmyUnitManagementService');
  var battlePkt = exactClass('BattlefieldService') || exactClass('PvpArenaService') || exactClass('TournamentService');
  if (negPkt || healPkt || battlePkt) {
    var ctx = PMD.getRecentContext();
    var actPkt = negPkt || healPkt || battlePkt;
    var actMethod = actPkt.requestClass + '.' + (actPkt.requestMethod || '');
    var baseLabel = negPkt
      ? (delta < 0 ? 'Dokoupení tahu ve vyjednávání' : 'Odměna za vyjednávání')
      : (healPkt ? 'Léčení / oživení jednotek' : (delta > 0 ? 'Odměna z boje / PvP' : 'Výdej v boji / PvP'));

    if (ctx === 'cb') return { isPassive: false, category: 'cb', detail: 'CB: ' + baseLabel, method: actMethod };
    if (ctx === 'ge') return { isPassive: false, category: 'ge', detail: 'Expedice: ' + baseLabel, method: actMethod };
    if (ctx === 'qi') return { isPassive: false, category: 'qi', detail: 'QI: ' + baseLabel, method: actMethod };
    if (ctx === 'map') return { isPassive: false, category: 'castle_map', detail: 'Mapa území: ' + baseLabel, method: actMethod };
    return { isPassive: false, category: 'combat', detail: baseLabel, method: actMethod };
  }

  var shopMap = {
    ExpansionService: 'Zakoupení rozšíření města',
    GreatBuildingsService: 'Velkolepá budova (plánek / stavba)',
    BlueprintService: 'Dokoupení plánku Velkolepé budovy',
    AntiquesDealerService: 'Starožitník',
    FriendsTavernService: 'Krčma přátel (bonus / vylepšení)',
    ResearchService: 'Výzkum technologií',
    CityMapService: 'Stavba / rozšíření ve městě',
    ItemShopService: 'Herní obchod'
  };
  for (var sKey in shopMap) {
    if (Object.prototype.hasOwnProperty.call(shopMap, sKey)) {
      var sPkt = exactClass(sKey);
      if (sPkt) {
        return {
          isPassive: false,
          category: 'shop',
          detail: shopMap[sKey],
          method: sKey + '.' + (sPkt.requestMethod || '')
        };
      }
    }
  }

  return {
    isPassive: false,
    category: 'other',
    detail: (delta > 0 ? 'Příjem: ' : 'Výdej: ') + methodTag,
    method: methodTag
  };
};

PMD.commitActiveBatch = function (newBalance, packets, prePassiveSnapshot) {
  var nowTs = Date.now();
  var curWorld = PMD.getCurrentWorld();

  return PMD.mutateLedger(function (fresh) {
    if (fresh.knownWorlds.indexOf(curWorld) === -1) {
      fresh.knownWorlds.push(curWorld);
    }

    if (fresh.lastBalance === null) {
      fresh.lastBalance = newBalance;
      fresh.initialBalance = newBalance;
      fresh.initializedAt = nowTs;
      fresh.lastUpdatedTs = nowTs;
      fresh.lastWorld = curWorld;
      return true;
    }

    if (prePassiveSnapshot && typeof prePassiveSnapshot.balance === 'number' && fresh.lastBalance !== prePassiveSnapshot.balance) {
      var extDelta = prePassiveSnapshot.balance - fresh.lastBalance;
      if (extDelta !== 0) {
        var extWorld = PMD.bridgeActive ? 'mobil' : curWorld;
        fresh.transactions.unshift({
          id: PMD.makeTxId(extWorld, prePassiveSnapshot.ts, extDelta),
          ts: prePassiveSnapshot.ts,
          world: extWorld,
          delta: extDelta,
          balanceAfter: prePassiveSnapshot.balance,
          category: 'external',
          detail: PMD.bridgeActive ? 'Změna mimo prohlížeč (mobilní aplikace)' : 'Změna mimo toto okno (mobil / jiný svět)',
          method: 'StartupService.sync',
          note: ''
        });
        fresh.lastBalance = prePassiveSnapshot.balance;
      }
    }

    var delta = newBalance - fresh.lastBalance;
    if (delta === 0) return false;

    var info = PMD.classifyBatch(packets, delta);
    var txWorld = info.worldOverride || curWorld;

    fresh.transactions.unshift({
      id: PMD.makeTxId(txWorld, nowTs, delta),
      ts: nowTs,
      world: txWorld,
      delta: delta,
      balanceAfter: newBalance,
      category: info.category,
      detail: info.detail,
      method: info.method,
      note: ''
    });

    fresh.lastBalance = newBalance;
    fresh.lastUpdatedTs = nowTs;
    fresh.lastWorld = curWorld;
    return true;
  });
};

PMD.schedulePassiveCheck = function (newBalance, packets) {
  var detectedTs = Date.now();
  var curWorld = PMD.getCurrentWorld();

  if (PMD.pendingPassive && PMD.pendingPassive.timer) {
    clearTimeout(PMD.pendingPassive.timer);
  }

  var timer = setTimeout(function () {
    PMD.pendingPassive = null;
    PMD.mutateLedger(function (fresh) {
      if (fresh.knownWorlds.indexOf(curWorld) === -1) {
        fresh.knownWorlds.push(curWorld);
      }
      if (fresh.lastBalance === null) {
        fresh.lastBalance = newBalance;
        fresh.initialBalance = newBalance;
        fresh.initializedAt = detectedTs;
        fresh.lastUpdatedTs = detectedTs;
        fresh.lastWorld = curWorld;
        return true;
      }
      if (fresh.lastUpdatedTs > detectedTs) {
        return false;
      }
      var delta = newBalance - fresh.lastBalance;
      if (delta === 0) return false;

      var info = PMD.classifyBatch(packets, delta);
      var txWorld = info.worldOverride || (PMD.bridgeActive ? 'mobil' : curWorld);

      fresh.transactions.unshift({
        id: PMD.makeTxId(txWorld, detectedTs, delta),
        ts: detectedTs,
        world: txWorld,
        delta: delta,
        balanceAfter: newBalance,
        category: 'external',
        detail: info.detail,
        method: info.method,
        note: ''
      });

      fresh.lastBalance = newBalance;
      fresh.lastUpdatedTs = Date.now();
      fresh.lastWorld = txWorld;
      return true;
    });
  }, 650);

  PMD.pendingPassive = { balance: newBalance, ts: detectedTs, timer: timer };
};

PMD.processBatch = function (packets) {
  if (!packets || packets.length === 0) return;
  PMD.updateContextFromBatch(packets);

  var newPremium = PMD.extractPremiumBalance(packets);
  if (newPremium === null) return;

  var previewDelta = (PMD.ledger.lastBalance !== null) ? (newPremium - PMD.ledger.lastBalance) : 0;
  var previewInfo = PMD.classifyBatch(packets, previewDelta);

  if (PMD.ledger.lastBalance === null) {
    PMD.commitActiveBatch(newPremium, packets, null);
    return;
  }

  if (previewInfo.isPassive) {
    if (newPremium !== PMD.ledger.lastBalance) {
      PMD.schedulePassiveCheck(newPremium, packets);
    }
    return;
  }

  var prePassive = null;
  if (PMD.pendingPassive) {
    clearTimeout(PMD.pendingPassive.timer);
    prePassive = { balance: PMD.pendingPassive.balance, ts: PMD.pendingPassive.ts };
    PMD.pendingPassive = null;
  }

  if (newPremium !== PMD.ledger.lastBalance || prePassive) {
    PMD.commitActiveBatch(newPremium, packets, prePassive);
  }
};

PMD.enqueuePacket = function (data, postData) {
  if (!data || typeof data !== 'object') return;
  if (Array.isArray(data)) {
    for (var i = 0; i < data.length; i++) {
      PMD.enqueuePacket(data[i], postData);
    }
    return;
  }
  if (!data.requestClass) return;

  PMD.packetQueue.push({
    requestClass: data.requestClass,
    requestMethod: data.requestMethod || '',
    responseData: data.responseData,
    postData: postData
  });

  if (!PMD.flushScheduled) {
    PMD.flushScheduled = true;
    Promise.resolve().then(function () {
      PMD.flushScheduled = false;
      var batch = PMD.packetQueue.splice(0, PMD.packetQueue.length);
      if (PMD.readyPromise) {
        PMD.readyPromise.then(function () {
          PMD.processBatch(batch);
        });
      } else {
        PMD.processBatch(batch);
      }
    });
  }
};

PMD.installProxyHook = function () {
  if (PMD.proxyHooked) return true;
  if (!globalThis.FH || !FH.proxy || typeof FH.proxy.addHandler !== 'function') return false;

  FH.proxy.addHandler('all', function (data, postData) {
    PMD.enqueuePacket(data, postData);
  });

  if (typeof FH.proxy.addRawWsHandler === 'function') {
    FH.proxy.addRawWsHandler(function (wsData) {
      PMD.enqueuePacket(wsData, null);
    });
  }

  PMD.proxyHooked = true;
  return true;
};

PMD.updateHudCounter = function () {
  var $cnt = globalThis.jQuery ? $('#pm-diamonds-counter') : null;
  if (!$cnt || $cnt.length === 0) return;

  var stats = PMD.getTodayStats();
  var net = stats.net;
  var text = '0';

  if (net > 0) {
    text = net >= 10000 ? ('+' + (net / 1000).toFixed(1) + 'k') : ('+' + net);
  } else if (net < 0) {
    text = net <= -10000 ? ((net / 1000).toFixed(1) + 'k') : String(net);
  }

  $cnt.text(text);
  $cnt.removeClass('pm-cnt-pos pm-cnt-neg');
  if (net > 0) $cnt.addClass('pm-cnt-pos');
  else if (net < 0) $cnt.addClass('pm-cnt-neg');

  var balText = PMD.ledger.lastBalance !== null ? PMD.formatNum(PMD.ledger.lastBalance) : '—';
  $('#pmDiamonds-Btn').attr(
    'data-pmd-summary',
    'Stav: ' + balText + ' | Dnes: +' + stats.income + ' / -' + stats.expense
  );
  PMD.lastCounterDay = PMD.getStartOfDayTs();
};

PMD.registerMenuButton = function () {
  if (PMD.menuHooked) return true;
  if (!globalThis.FH || !FH.menu || !globalThis.jQuery) return false;

  var origBuildItemsData = FH.menu.BuildItemsData;
  FH.menu.BuildItemsData = function () {
    var list = typeof origBuildItemsData === 'function' ? origBuildItemsData.apply(this, arguments) : [];
    if (!list.some(function (x) { return x && x.id === 'pmDiamonds'; })) {
      list.push({
        id: 'pmDiamonds',
        title: 'PM Diamanty (Pokladna)',
        description: 'Společná evidence příjmů a výdajů diamantů ze všech světů. Odznáček ukazuje dnešní bilanci.'
      });
    }
    return list;
  };
  FH.menu.ItemsData = FH.menu.BuildItemsData();

  FH.menu.pmDiamonds_Btn = function () {
    var btn = FH.menu.MakeButton('pmDiamonds');
    var $icon = $('<span class="pm-dia-btn-icon" />').on('click', function () {
      if (typeof PMD.toggleBox === 'function') PMD.toggleBox();
    });
    var $counter = $('<span id="pm-diamonds-counter" class="hud-counter">0</span>');
    btn.append($icon, $counter);
    setTimeout(function () { PMD.updateHudCounter(); }, 0);
    return btn;
  };

  var hiddenRaw = (FH.Storage && typeof FH.Storage.getItem === 'function') ? FH.Storage.getItem('MenuHiddenItems') : null;
  var hiddenArr = [];
  if (hiddenRaw) {
    try { hiddenArr = JSON.parse(hiddenRaw) || []; } catch (e) { hiddenArr = []; }
  }

  if (Array.isArray(FH.menu.Items) && FH.menu.Items.indexOf('pmDiamonds') === -1 && hiddenArr.indexOf('pmDiamonds') === -1) {
    FH.menu.Items.unshift('pmDiamonds');
  }

  window.addEventListener('forgehammer#menu_loaded', function () {
    PMD.updateHudCounter();
  });

  if (($('#forgehammer-hud-slider').length > 0 || $('#menu_boxBody').length > 0) && $('#pmDiamonds-Btn').length === 0) {
    if (hiddenArr.indexOf('pmDiamonds') === -1 && typeof FH.menu.SwitchMenu === 'function') {
      var activeMenu = (FH.Main && FH.Main.SelectedMenu) ? FH.Main.SelectedMenu : (FH.menu.selectedMenu || 'RightBar');
      FH.menu.SwitchMenu(activeMenu);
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

  if (!PMD.installProxyHook() || !PMD.registerMenuButton()) {
    var attempts = 0;
    var timer = setInterval(function () {
      attempts++;
      var pOk = PMD.installProxyHook();
      var mOk = PMD.registerMenuButton();
      if ((pOk && mOk) || attempts > 80) {
        clearInterval(timer);
      }
    }, 250);
  }

  setInterval(function () {
    if (PMD.getStartOfDayTs() !== PMD.lastCounterDay) {
      PMD.updateHudCounter();
      if (typeof PMD.refreshBoxIfOpen === 'function') PMD.refreshBoxIfOpen();
    }
  }, 30000);
};

PMD.boot();
