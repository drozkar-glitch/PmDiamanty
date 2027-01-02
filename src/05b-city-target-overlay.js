// STAVITEL_JS_APP: PmDiamanty
// STAVITEL_JS_OUT: pm-diamanty.js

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
