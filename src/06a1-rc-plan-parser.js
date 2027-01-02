// STAVITEL_JS_APP: PmDiamanty
// STAVITEL_JS_OUT: pm-diamanty.js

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
