// STAVITEL_JS_APP: PmDiamanty
// STAVITEL_JS_OUT: pm-diamanty.js

var PMD = globalThis.__PM_DIAMANTY_NS__ || (globalThis.__PM_DIAMANTY_NS__ = {});

PMD.cityTarget = null;
PMD.cityTargetRaf = null;
PMD.cityTargetEventsBound = false;
PMD.cityTargetGroupListHooked = false;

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

  if (FH.ActiveMap === 'OtherPlayer' && typeof CityMap !== 'undefined' && CityMap.OtherPlayer && CityMap.OtherPlayer.mapData) {
    var op = CityMap.OtherPlayer.mapData[buildingId];
    if (op) {
      var opMeta = entities[op.entityId || op.cityentity_id] || {};
      var opX = (op.coords && op.coords.x !== undefined) ? Number(op.coords.x) : Number(op.x || 0);
      var opY = (op.coords && op.coords.y !== undefined) ? Number(op.coords.y) : Number(op.y || 0);
      var opW = Number((op.size && op.size.width) || opMeta.width || (opMeta.components && opMeta.components.AllAge && opMeta.components.AllAge.placement && opMeta.components.AllAge.placement.size && opMeta.components.AllAge.placement.size.x) || 1);
      var opL = Number((op.size && op.size.length) || opMeta.length || (opMeta.components && opMeta.components.AllAge && opMeta.components.AllAge.placement && opMeta.components.AllAge.placement.size && opMeta.components.AllAge.placement.size.y) || 1);
      return { id: buildingId, name: op.name || opMeta.name || ('Budova #' + buildingId), x: opX, y: opY, width: opW, length: opL, sub: '', mapScope: 'OtherPlayer' };
    }
  }

  var raw = FH.Main.CityMapData ? FH.Main.CityMapData[buildingId] : null;
  var bData = (typeof CityMap !== 'undefined' && CityMap.buildingData) ? CityMap.buildingData[buildingId] : null;
  if (!raw && !bData) return null;

  var entityId = (raw && raw.cityentity_id) || (bData && bData.entityId) || '';
  var meta = entities[entityId] || {};
  var x = (raw && raw.x !== undefined) ? Number(raw.x) : Number((bData && bData.coords && bData.coords.x) || 0);
  var y = (raw && raw.y !== undefined) ? Number(raw.y) : Number((bData && bData.coords && bData.coords.y) || 0);
  var placeSize = meta.components && meta.components.AllAge && meta.components.AllAge.placement && meta.components.AllAge.placement.size;
  var width = Number(meta.width || (placeSize && placeSize.x) || (bData && bData.size && bData.size.width) || 1);
  var length = Number(meta.length || (placeSize && placeSize.y) || (bData && bData.size && bData.size.length) || 1);

  var sub = '';
  var fromCollectable = (typeof PMD.getActiveExtraTabId === 'function' && PMD.getActiveExtraTabId() === 'collectable');
  if (fromCollectable && typeof PMD.getCollectableTargetSub === 'function') {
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
    x: x,
    y: y,
    width: width,
    length: length,
    sub: sub,
    fromCollectableTab: fromCollectable,
    mapScope: 'main'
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
      if (s && s._camera && s._parentContainer && s._parentContainer.get_stage()) return s;
    } catch (e) {}
  }
  return null;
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
    '  <polygon class="pm-ct-poly-glow" points="" />',
    '  <polygon class="pm-ct-poly" points="" />',
    '  <line class="pm-ct-beam" x1="0" y1="0" x2="0" y2="0" />',
    '  <circle class="pm-ct-ring" cx="0" cy="0" r="16" />',
    '</svg>',
    '<div class="pm-ct-pin" style="display:none">',
    '  <div class="pm-ct-badge"><span class="pm-ct-name"></span><span class="pm-ct-sub"></span></div>',
    '  <div class="pm-ct-bullseye">🎯</div>',
    '</div>',
    '<div class="pm-ct-edge" style="display:none">',
    '  <span>🎯</span><span class="pm-ct-edge-name"></span><span class="pm-ct-arrow">➤</span>',
    '</div>'
  ].join('');

  var host = document.getElementById('container');
  if (host && host.parentNode) host.parentNode.insertBefore(layer, host.nextSibling);
  else document.body.appendChild(layer);
  return layer;
};

PMD.clearCityTarget = function () {
  PMD.cityTarget = null;
  if (PMD.cityTargetRaf) {
    cancelAnimationFrame(PMD.cityTargetRaf);
    PMD.cityTargetRaf = null;
  }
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
  if (!updated) {
    PMD.clearCityTarget();
  } else {
    updated.fromCollectableTab = prevFromCollectable;
    PMD.cityTarget = updated;
  }
};

PMD.renderCityTargetFrame = function () {
  if (!PMD.cityTarget) {
    PMD.cityTargetRaf = null;
    return;
  }
  if (!PMD.isExtraBoxStillOpen()) {
    PMD.clearCityTarget();
    return;
  }

  var layer = PMD.ensureCityTargetLayer();
  var canvas = document.querySelector('#openfl-content canvas');
  var rect = canvas ? canvas.getBoundingClientRect() : null;
  var expectedScope = PMD.cityTarget.mapScope || 'main';
  var mapMatches = globalThis.FH && (FH.ActiveMap === expectedScope || (expectedScope === 'main' && FH.ActiveMap === 'reconstruction'));
  var scene = (rect && mapMatches && !PMD.isGameModalOpen()) ? PMD.getActiveIsoScene() : null;

  if (!rect || !scene || rect.width <= 0 || rect.height <= 0) {
    layer.style.display = 'none';
    PMD.cityTargetRaf = requestAnimationFrame(PMD.renderCityTargetFrame);
    return;
  }

  var vpW = (scene._viewPort && scene._viewPort.width) ? scene._viewPort.width : rect.width;
  var ratio = vpW > 0 ? (rect.width / vpW) : 1;
  var t = PMD.cityTarget;

  try {
    var p00 = scene.isoToScreen(t.x, t.y);
    var p10 = scene.isoToScreen(t.x + t.width, t.y);
    var p11 = scene.isoToScreen(t.x + t.width, t.y + t.length);
    var p01 = scene.isoToScreen(t.x, t.y + t.length);
    var pc = scene.isoToScreen(t.x + t.width * 0.5, t.y + t.length * 0.5);

    var x0 = p00.x * ratio, y0 = p00.y * ratio;
    var x1 = p10.x * ratio, y1 = p10.y * ratio;
    var x2 = p11.x * ratio, y2 = p11.y * ratio;
    var x3 = p01.x * ratio, y3 = p01.y * ratio;
    var cx = pc.x * ratio, cy = pc.y * ratio;

    if (!isFinite(cx) || !isFinite(cy)) {
      layer.style.display = 'none';
      PMD.cityTargetRaf = requestAnimationFrame(PMD.renderCityTargetFrame);
      return;
    }

    layer.style.display = 'block';
    layer.style.left = rect.left + 'px';
    layer.style.top = rect.top + 'px';
    layer.style.width = rect.width + 'px';
    layer.style.height = rect.height + 'px';

    var pts = x0.toFixed(1) + ',' + y0.toFixed(1) + ' ' +
              x1.toFixed(1) + ',' + y1.toFixed(1) + ' ' +
              x2.toFixed(1) + ',' + y2.toFixed(1) + ' ' +
              x3.toFixed(1) + ',' + y3.toFixed(1);

    var polyH = Math.max(24, Math.abs(y2 - y0));
    var liftY = Math.min(52, Math.max(18, polyH * 0.36));
    var pinY = cy - liftY;
    var ringR = Math.max(13, Math.min(34, Math.hypot(x1 - x3, y2 - y0) * 0.22));

    var svg = layer.querySelector('.pm-ct-svg');
    var pin = layer.querySelector('.pm-ct-pin');
    var edge = layer.querySelector('.pm-ct-edge');

    var inView = (cx >= 36 && cx <= rect.width - 56 && cy >= 56 && cy <= rect.height - 46);
    if (inView) {
      svg.style.display = 'block';
      edge.style.display = 'none';
      layer.querySelector('.pm-ct-poly-glow').setAttribute('points', pts);
      layer.querySelector('.pm-ct-poly').setAttribute('points', pts);
      var beam = layer.querySelector('.pm-ct-beam');
      beam.setAttribute('x1', cx.toFixed(1));
      beam.setAttribute('y1', cy.toFixed(1));
      beam.setAttribute('x2', cx.toFixed(1));
      beam.setAttribute('y2', pinY.toFixed(1));
      var ring = layer.querySelector('.pm-ct-ring');
      ring.setAttribute('cx', cx.toFixed(1));
      ring.setAttribute('cy', cy.toFixed(1));
      ring.setAttribute('r', ringR.toFixed(1));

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
      edge.style.display = 'inline-flex';

      var midX = rect.width * 0.5, midY = rect.height * 0.5;
      var dx = cx - midX, dy = cy - midY;
      var angleRad = Math.atan2(dy, dx);
      var angleDeg = angleRad * 180 / Math.PI;

      var minX = 95, maxX = Math.max(110, rect.width - 135);
      var minY = 78, maxY = Math.max(95, rect.height - 78);
      var halfW = (maxX - minX) * 0.5, halfH = (maxY - minY) * 0.5;
      var centerBoxX = (minX + maxX) * 0.5, centerBoxY = (minY + maxY) * 0.5;
      var scaleX = Math.abs(dx) > 0.001 ? (halfW / Math.abs(dx)) : 9999;
      var scaleY = Math.abs(dy) > 0.001 ? (halfH / Math.abs(dy)) : 9999;
      var k = Math.min(1, scaleX, scaleY);

      edge.style.left = (centerBoxX + dx * k).toFixed(1) + 'px';
      edge.style.top = (centerBoxY + dy * k).toFixed(1) + 'px';
      var edgeNameEl = edge.querySelector('.pm-ct-edge-name');
      if (edgeNameEl.textContent !== t.name) edgeNameEl.textContent = t.name;
      edge.querySelector('.pm-ct-arrow').style.transform = 'rotate(' + angleDeg.toFixed(1) + 'deg)';
    }
  } catch (e) {
    layer.style.display = 'none';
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

  if (globalThis.FH && FH.ActiveMap !== info.mapScope && FH.HTML && typeof FH.HTML.ShowToastMsg === 'function') {
    FH.HTML.ShowToastMsg({
      head: '🎯 ' + info.name,
      text: 'Přepni se do města — terč se nad budovou okamžitě rozsvítí.',
      type: 'info',
      hideAfter: 3000
    });
  }

  if (!PMD.cityTargetRaf) {
    PMD.cityTargetRaf = requestAnimationFrame(PMD.renderCityTargetFrame);
  }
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
  PMD.hookBuildingGroupList();
  if (PMD.cityTargetEventsBound || !globalThis.jQuery) return false;

  $(document).on('click.pmCityTarget', '#citymapExtraBody .foe-table tbody tr', function (e) {
    if ($(e.target).closest('.alertbutton, .limitedAlert, a, button, input').length > 0) return;
    var bid = PMD.extractRowBuildingId(this);
    if (!bid) return;
    if (PMD.cityTarget && PMD.cityTarget.id === bid) {
      PMD.clearCityTarget();
    } else {
      PMD.setCityTarget(bid);
    }
  });

  window.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && PMD.cityTarget) {
      PMD.clearCityTarget();
    }
  }, true);

  PMD.cityTargetEventsBound = true;
  return true;
};

PMD.bootCityTargetOverlay = function () {
  PMD.injectCityTargetStyles();
  if (!PMD.bindCityTargetEvents() || !PMD.hookBuildingGroupList()) {
    var tries = 0;
    var t = setInterval(function () {
      tries++;
      var ok1 = PMD.bindCityTargetEvents();
      var ok2 = PMD.hookBuildingGroupList();
      if ((ok1 && ok2) || tries > 80) clearInterval(t);
    }, 250);
  }
};

PMD.bootCityTargetOverlay();
