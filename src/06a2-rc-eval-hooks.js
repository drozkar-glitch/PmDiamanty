// STAVITEL_JS_APP: PmDiamanty
// STAVITEL_JS_OUT: pm-diamanty.js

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
