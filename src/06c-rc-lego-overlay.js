// STAVITEL_JS_APP: PmDiamanty
// STAVITEL_JS_OUT: pm-diamanty.js

var PMD = globalThis.__PM_DIAMANTY_NS__ || (globalThis.__PM_DIAMANTY_NS__ = {});

PMD.rcOverlayRaf = null;
PMD.rcPinPool = [];
PMD.rcSvgPool = [];

PMD.injectRcOverlayStyles = function () {
  if (document.getElementById('pm-rc-overlay-styles')) return;
  var css = [
    '#pm-rc-lego-layer { position: fixed; z-index: 100; pointer-events: none; overflow: hidden; }',
    '#pm-rc-lego-layer .pm-rc-svg { position: absolute; left: 0; top: 0; width: 100%; height: 100%; overflow: visible; }',
    '#pm-rc-lego-layer .pm-rc-poly-ghost { fill: rgba(148, 163, 184, 0.08); stroke: rgba(226, 232, 240, 0.35); stroke-width: 1.4; stroke-dasharray: 4 4; }',
    '#pm-rc-lego-layer .pm-rc-poly-mis { fill: rgba(239, 68, 68, 0.16); stroke: #f87171; stroke-width: 2.4; stroke-dasharray: 6 4; }',
    '#pm-rc-lego-layer .pm-rc-street-grid { fill: none; stroke: rgba(186, 230, 253, 0.55); stroke-width: 1.3; }',
    '#pm-rc-lego-layer .pm-rc-street-grid.is-focus { stroke: rgba(254, 240, 138, 0.72); stroke-width: 1.6; }',
    '#pm-rc-lego-layer .pm-rc-poly-street { fill: rgba(56, 189, 248, 0.22); stroke: #38bdf8; stroke-width: 2.8; stroke-linejoin: round; stroke-dasharray: 7 4; filter: drop-shadow(0 0 6px rgba(56, 189, 248, 0.75)); animation: pmCtDash 1.1s linear infinite; }',
    '#pm-rc-lego-layer .pm-rc-poly-street.is-focus { fill: rgba(251, 191, 36, 0.24); stroke: #fde047; stroke-width: 3.4; filter: drop-shadow(0 0 10px rgba(251, 191, 36, 0.95)); }',
    '#pm-rc-lego-layer .pm-rc-poly-glow { fill: rgba(251, 191, 36, 0.17); stroke: rgba(245, 158, 11, 0.6); stroke-width: 7; stroke-linejoin: round; filter: drop-shadow(0 0 8px rgba(251, 191, 36, 0.85)); }',
    '#pm-rc-lego-layer .pm-rc-poly-target { fill: rgba(254, 240, 138, 0.2); stroke: #fef08a; stroke-width: 2.7; stroke-linejoin: round; stroke-dasharray: 8 4; animation: pmCtDash 1.1s linear infinite; }',
    '#pm-rc-lego-layer .pm-rc-poly-glow.is-exact { fill: rgba(16, 185, 129, 0.28); stroke: rgba(16, 185, 129, 0.82); stroke-width: 8; filter: drop-shadow(0 0 12px rgba(16, 185, 129, 0.95)); }',
    '#pm-rc-lego-layer .pm-rc-poly-target.is-exact, #pm-rc-lego-layer .pm-rc-poly-street.is-exact { fill: rgba(16, 185, 129, 0.34); stroke: #6ee7b7; stroke-width: 3.4; stroke-dasharray: none; animation: none; filter: drop-shadow(0 0 11px rgba(16, 185, 129, 0.95)); }',
    '#pm-rc-lego-layer .pm-rc-ring { fill: rgba(239, 68, 68, 0.18); stroke: #ef4444; stroke-width: 2.5; transform-box: fill-box; transform-origin: center; animation: pmCtPulse 1.2s ease-in-out infinite; }',
    '#pm-rc-lego-layer .pm-rc-ring.is-exact { fill: rgba(16, 185, 129, 0.32); stroke: #34d399; stroke-width: 3; }',
    '#pm-rc-lego-layer .pm-rc-pin { position: absolute; transform: translate(-50%, -100%); display: flex; flex-direction: column; align-items: center; gap: 2px; pointer-events: none; }',
    '#pm-rc-lego-layer .pm-rc-badge { background: linear-gradient(180deg, rgba(15, 23, 42, 0.95), rgba(30, 41, 59, 0.95)); color: #fef3c7; border: 1.5px solid #fbbf24; border-radius: 999px; padding: 3px 10px; font-size: 12px; font-weight: 800; white-space: nowrap; box-shadow: 0 4px 12px rgba(0, 0, 0, 0.75), 0 0 10px rgba(251, 191, 36, 0.45); }',
    '#pm-rc-lego-layer .pm-rc-badge.is-exact { background: linear-gradient(180deg, rgba(6, 95, 70, 0.97), rgba(4, 120, 87, 0.97)); color: #ecfdf5; border-color: #6ee7b7; box-shadow: 0 4px 14px rgba(0, 0, 0, 0.75), 0 0 14px rgba(16, 185, 129, 0.85); }',
    '#pm-rc-lego-layer .pm-rc-badge.is-street { border-color: #38bdf8; color: #e0f2fe; box-shadow: 0 4px 12px rgba(0, 0, 0, 0.7), 0 0 10px rgba(56, 189, 248, 0.45); }',
    '#pm-rc-lego-layer .pm-rc-badge.is-mis { background: rgba(127, 29, 29, 0.94); border-color: #f87171; color: #fee2e2; font-size: 11px; padding: 2px 8px; }',
    '#pm-rc-lego-layer .pm-rc-icon { font-size: 22px; line-height: 1; filter: drop-shadow(0 2px 5px rgba(0, 0, 0, 0.85)); animation: pmCtBounce 1.1s ease-in-out infinite; }',
    '#pm-rc-lego-layer .pm-rc-edge { position: absolute; transform: translate(-50%, -50%); background: linear-gradient(180deg, rgba(120, 53, 15, 0.96), rgba(69, 26, 3, 0.96)); color: #fef3c7; border: 2px solid #fbbf24; border-radius: 999px; padding: 5px 12px; font-size: 12.5px; font-weight: 800; white-space: nowrap; box-shadow: 0 4px 16px rgba(0, 0, 0, 0.75), 0 0 14px rgba(251, 191, 36, 0.55); display: inline-flex; align-items: center; gap: 7px; }',
    '#pm-rc-lego-layer .pm-rc-arrow { display: inline-block; font-size: 16px; line-height: 1; color: #fde047; }'
  ].join('\n');
  var st = document.createElement('style');
  st.id = 'pm-rc-overlay-styles';
  st.textContent = css;
  (document.head || document.documentElement).appendChild(st);
};

PMD.getRcHeldEntity = function () {
  var modes = (globalThis.FH && FH.game && Array.isArray(FH.game.dragModes)) ? FH.game.dragModes : [];
  for (var i = modes.length - 1; i >= 0; i--) {
    try {
      var ent = modes[i] && modes[i]._selectedEntity;
      if (!ent) continue;
      var eid = typeof ent.get_id === 'function' ? ent.get_id() : ent.id;
      var pos = typeof ent.get_tilePosition === 'function' ? ent.get_tilePosition() : ent.tilePosition;
      var raw = (globalThis.FH && FH.Main && FH.Main.CityMapData) ? FH.Main.CityMapData[eid] : null;
      if (!raw || !raw.cityentity_id) continue;
      var fb = (PMD.rcPlan && PMD.rcPlan.fallbackMeta) || {};
      var meta = PMD.resolveRcEntityMeta(raw.cityentity_id, fb);
      return {
        entityId: eid, metaId: meta.id, name: meta.name, type: meta.type, isStreet: meta.isStreet,
        width: meta.width, length: meta.length,
        tileX: (pos && pos.x !== undefined) ? Math.round(Number(pos.x)) : null,
        tileY: (pos && pos.y !== undefined) ? Math.round(Number(pos.y)) : null
      };
    } catch (e) {}
  }
  return null;
};

PMD.unprojectIsoTile = function (basis, rect, clientX, clientY) {
  if (!basis || !rect || !isFinite(clientX) || !isFinite(clientY)) return null;
  var sx = clientX - rect.left, sy = clientY - rect.top;
  if (sx < 0 || sy < 0 || sx > rect.width || sy > rect.height) return null;
  var det = basis.ux * basis.vy - basis.uy * basis.vx;
  if (!isFinite(det) || Math.abs(det) < 0.0001) return null;
  var dx = sx - basis.ox, dy = sy - basis.oy;
  return {
    tx: Math.floor((dx * basis.vy - dy * basis.vx) / det),
    ty: Math.floor((basis.ux * dy - basis.uy * dx) / det)
  };
};

PMD.ensureRcLegoLayer = function () {
  var layer = document.getElementById('pm-rc-lego-layer');
  if (layer) return layer;
  layer = document.createElement('div');
  layer.id = 'pm-rc-lego-layer';
  layer.innerHTML = [
    '<svg class="pm-rc-svg" xmlns="http://www.w3.org/2000/svg"><g class="pm-rc-svg-root"></g></svg>',
    '<div class="pm-rc-pins"></div>',
    '<div class="pm-rc-edge" style="display:none"><span>🎯</span><span class="pm-rc-edge-lbl"></span><span class="pm-rc-arrow">➤</span></div>'
  ].join('');
  PMD.rcPinPool = [];
  PMD.rcSvgPool = [];
  var host = document.getElementById('container');
  if (host && host.parentNode) host.parentNode.insertBefore(layer, host.nextSibling);
  else document.body.appendChild(layer);
  return layer;
};

PMD.stopRcLegoOverlay = function () {
  if (PMD.rcOverlayRaf) { cancelAnimationFrame(PMD.rcOverlayRaf); PMD.rcOverlayRaf = null; }
  PMD.rcPinPool = [];
  PMD.rcSvgPool = [];
  var layer = document.getElementById('pm-rc-lego-layer');
  if (layer) layer.remove();
};

PMD.startRcLegoOverlay = function () {
  if (!PMD.rcLegoEnabled || !PMD.isReconstructionModeActive()) return;
  if (!PMD.rcOverlayRaf) PMD.rcOverlayRaf = requestAnimationFrame(PMD.renderRcLegoFrame);
};

PMD.getRcSvgNode = function (root, idx, tag) {
  var existing = PMD.rcSvgPool[idx];
  if (existing && existing.tag === tag) { existing.el.style.display = ''; return existing.el; }
  var el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  if (existing && existing.el && existing.el.parentNode === root) root.replaceChild(el, existing.el);
  else root.appendChild(el);
  PMD.rcSvgPool[idx] = { tag: tag, el: el };
  return el;
};

PMD.getRcPinNode = function (pinsHost, idx) {
  var p = PMD.rcPinPool[idx];
  if (p) { p.root.style.display = 'flex'; return p; }
  var root = document.createElement('div'); root.className = 'pm-rc-pin';
  var badge = document.createElement('div'); badge.className = 'pm-rc-badge';
  var icon = document.createElement('div'); icon.className = 'pm-rc-icon';
  root.appendChild(badge); root.appendChild(icon); pinsHost.appendChild(root);
  p = { root: root, badge: badge, icon: icon };
  PMD.rcPinPool[idx] = p;
  return p;
};

PMD.polyPointsIso = function (basis, x, y, w, l) {
  var p00 = basis.project(x, y), p10 = basis.project(x + w, y);
  var p11 = basis.project(x + w, y + l), p01 = basis.project(x, y + l);
  var pc = basis.project(x + w * 0.5, y + l * 0.5);
  return {
    pts: p00.x.toFixed(1) + ',' + p00.y.toFixed(1) + ' ' + p10.x.toFixed(1) + ',' + p10.y.toFixed(1) + ' ' +
         p11.x.toFixed(1) + ',' + p11.y.toFixed(1) + ' ' + p01.x.toFixed(1) + ',' + p01.y.toFixed(1),
    cx: pc.x, cy: pc.y,
    minX: Math.min(p00.x, p10.x, p11.x, p01.x), maxX: Math.max(p00.x, p10.x, p11.x, p01.x),
    minY: Math.min(p00.y, p10.y, p11.y, p01.y), maxY: Math.max(p00.y, p10.y, p11.y, p01.y),
    spanY: Math.abs(p11.y - p00.y), diag: Math.hypot(p10.x - p01.x, p11.y - p00.y)
  };
};

PMD.buildRcStreetGridPath = function (basis, run) {
  var segs = [];
  if (run.width > 1 && run.length === 1) {
    for (var ix = run.x1 + 1; ix <= run.x2; ix++) {
      var a = basis.project(ix, run.y1), b = basis.project(ix, run.y1 + 1);
      segs.push('M' + a.x.toFixed(1) + ',' + a.y.toFixed(1) + 'L' + b.x.toFixed(1) + ',' + b.y.toFixed(1));
    }
  } else if (run.length > 1 && run.width === 1) {
    for (var iy = run.y1 + 1; iy <= run.y2; iy++) {
      var c = basis.project(run.x1, iy), d = basis.project(run.x1 + 1, iy);
      segs.push('M' + c.x.toFixed(1) + ',' + c.y.toFixed(1) + 'L' + d.x.toFixed(1) + ',' + d.y.toFixed(1));
    }
  }
  return segs.join('');
};

PMD.isRcPointOccluded = function (cx, cy, rect) {
  if (cx < 250 && cy > rect.height - 550) return true;
  if (cx > rect.width - 58 || cy < 58 || cy > rect.height - 42 || cx < 38) return true;
  if (cx >= rect.width * 0.5 - 95 && cx <= rect.width * 0.5 + 95 && cy < 80) return true;
  var ids = ['PmRcLegoBox', 'ReconstructionList'];
  for (var i = 0; i < ids.length; i++) {
    var box = document.getElementById(ids[i]);
    if (box && box.style.display !== 'none' && typeof box.getBoundingClientRect === 'function') {
      var br = box.getBoundingClientRect();
      if (br.width > 40 && br.height > 30) {
        if (cx >= (br.left - rect.left - 12) && cx <= (br.right - rect.left + 12) &&
            cy >= (br.top - rect.top - 12) && cy <= (br.bottom - rect.top + 12)) return true;
      }
    }
  }
  return false;
};

PMD.renderRcLegoFrame = function () {
  if (!PMD.rcLegoEnabled || !PMD.isReconstructionModeActive() || !document.getElementById('PmRcLegoBox')) {
    PMD.rcOverlayRaf = null;
    if (!PMD.isReconstructionModeActive()) PMD.exitReconstructionLegoMode();
    else { PMD.rcLegoEnabled = false; PMD.stopRcLegoOverlay(); if (typeof PMD.syncRcHammerBarButton === 'function') PMD.syncRcHammerBarButton(); }
    return;
  }

  var held = PMD.getRcHeldEntity();
  if (typeof PMD.checkRcAutoPlaceTick === 'function') PMD.checkRcAutoPlaceTick(held);
  if (typeof PMD.updateRcHeldBanner === 'function') PMD.updateRcHeldBanner(held);

  var layer = PMD.ensureRcLegoLayer();
  var ev = PMD.rcEval || PMD.evaluateRcLegoState();
  var canvas = document.querySelector('#openfl-content canvas');
  var rect = canvas ? canvas.getBoundingClientRect() : null;
  var scene = (ev && rect && !PMD.isGameModalOpen()) ? PMD.getActiveIsoScene() : null;
  var basis = scene ? PMD.computeIsoBasis(scene, rect) : null;

  if (!ev || !basis) {
    layer.style.display = 'none';
    PMD.rcOverlayRaf = requestAnimationFrame(PMD.renderRcLegoFrame);
    return;
  }

  layer.style.display = 'block';
  layer.style.left = rect.left + 'px'; layer.style.top = rect.top + 'px';
  layer.style.width = rect.width + 'px'; layer.style.height = rect.height + 'px';

  var mouseTile = (PMD.rcMouse && (Date.now() - PMD.rcMouse.ts) < 12000)
    ? PMD.unprojectIsoTile(basis, rect, PMD.rcMouse.cx, PMD.rcMouse.cy) : null;
  if (held && held.tileX !== null && held.tileY !== null) mouseTile = { tx: held.tileX, ty: held.tileY };
  PMD.rcLastBasis = basis; PMD.rcLastRect = rect; PMD.rcLastMouseTile = mouseTile;

  var svgRoot = layer.querySelector('.pm-rc-svg-root');
  var pinsHost = layer.querySelector('.pm-rc-pins');
  var edgeEl = layer.querySelector('.pm-rc-edge');
  var svgIdx = 0, pinIdx = 0;

  var inViewPt = function (x, y) { return x >= -70 && x <= rect.width + 70 && y >= -70 && y <= rect.height + 70; };
  var inViewBox = function (p) { return p.maxX >= -40 && p.minX <= rect.width + 40 && p.maxY >= -40 && p.minY <= rect.height + 40; };

  if (PMD.rcViewOpts.showGhosts && !(held && held.isStreet)) {
    for (var g = 0; g < ev.allRemainingBuildingSlots.length; g++) {
      var gs = ev.allRemainingBuildingSlots[g];
      var gp = PMD.polyPointsIso(basis, gs.x, gs.y, gs.width, gs.length);
      if (!inViewBox(gp)) continue;
      var gEl = PMD.getRcSvgNode(svgRoot, svgIdx++, 'polygon');
      gEl.setAttribute('class', 'pm-rc-poly-ghost'); gEl.setAttribute('points', gp.pts);
    }
  }

  var misLabels = 0;
  for (var m = 0; m < ev.misplaced.length; m++) {
    var ms = ev.misplaced[m];
    if (held && held.entityId === ms.entityId) continue;
    var mp = PMD.polyPointsIso(basis, ms.x, ms.y, ms.width, ms.length);
    if (!inViewBox(mp)) continue;
    var mEl = PMD.getRcSvgNode(svgRoot, svgIdx++, 'polygon');
    mEl.setAttribute('class', 'pm-rc-poly-mis'); mEl.setAttribute('points', mp.pts);
    if (misLabels < 6 && !ms.isStreet && inViewPt(mp.cx, mp.cy)) {
      misLabels++;
      var mPin = PMD.getRcPinNode(pinsHost, pinIdx++);
      mPin.root.style.left = mp.cx.toFixed(1) + 'px'; mPin.root.style.top = (mp.cy - 10).toFixed(1) + 'px';
      mPin.badge.className = 'pm-rc-badge is-mis'; mPin.badge.textContent = '⚠️ Mimo plán: ' + ms.name; mPin.icon.textContent = '';
    }
  }

  var holdingNonStreet = Boolean(held && !held.isStreet);
  var streetsPhasePrimary = Boolean(!holdingNonStreet && !PMD.rcSelectedMetaId && ev.remainingStreets > 0 && PMD.rcViewOpts.showStreets);
  var showStreetsNow = Boolean(!holdingNonStreet && ev.streetRuns.length > 0 && (PMD.rcViewOpts.showStreets || (held && held.isStreet)));
  var arrowCandidates = [], anyTargetUncovered = false, arrowLabel = '';

  if (showStreetsNow) {
    var focusKey = (PMD.rcStreetDrag && PMD.rcStreetDrag.key) || PMD.rcSelectedRunKey || (ev.streetRuns[0] ? ev.streetRuns[0].key : '');
    for (var r = 0; r < ev.streetRuns.length; r++) {
      var run = ev.streetRuns[r];
      if (held && held.isStreet && run.metaId !== held.metaId) continue;
      var isFocus = (run.key === focusKey);
      var rp = PMD.polyPointsIso(basis, run.x1, run.y1, run.width, run.length);
      var onStart1 = Boolean(mouseTile && mouseTile.tx === run.startX && mouseTile.ty === run.startY);
      var onEnd2 = Boolean(mouseTile && mouseTile.tx === run.endX && mouseTile.ty === run.endY);
      var onAnyTile = Boolean(mouseTile && mouseTile.tx >= run.x1 && mouseTile.tx <= run.x2 && mouseTile.ty >= run.y1 && mouseTile.ty <= run.y2);
      var draggingThis = Boolean(PMD.rcStreetDrag && PMD.rcStreetDrag.key === run.key);

      var pS = basis.project(run.startX + 0.5, run.startY + 0.5);
      var pE = basis.project(run.endX + 0.5, run.endY + 0.5);
      if (streetsPhasePrimary && isFocus) {
        var aimPt = draggingThis ? basis.project(PMD.rcStreetDrag.endX + 0.5, PMD.rcStreetDrag.endY + 0.5) : pS;
        arrowCandidates = [{ cx: aimPt.x, cy: aimPt.y }];
        anyTargetUncovered = !PMD.isRcPointOccluded(aimPt.x, aimPt.y, rect);
        arrowLabel = draggingThis
          ? ('🏁 Konec Pásu #' + run.runNum + ' [' + PMD.rcStreetDrag.endX + ',' + PMD.rcStreetDrag.endY + ']')
          : ('🛣️ Pás #' + run.runNum + ' [' + run.startX + ',' + run.startY + '] (' + run.count + '×)');
      }

      if (!inViewBox(rp)) continue;
      var gridD = PMD.buildRcStreetGridPath(basis, run);
      if (gridD) {
        var grEl = PMD.getRcSvgNode(svgRoot, svgIdx++, 'path');
        grEl.setAttribute('class', 'pm-rc-street-grid' + (isFocus ? ' is-focus' : ''));
        grEl.setAttribute('d', gridD);
      }
      var sEl = PMD.getRcSvgNode(svgRoot, svgIdx++, 'polygon');
      sEl.setAttribute('class', 'pm-rc-poly-street' + ((onStart1 || onEnd2 || draggingThis) ? ' is-exact' : (isFocus ? ' is-focus' : '')));
      sEl.setAttribute('points', rp.pts);

      if (draggingThis && mouseTile && onAnyTile) {
        var dx1 = Math.min(PMD.rcStreetDrag.startX, mouseTile.tx), dx2 = Math.max(PMD.rcStreetDrag.startX, mouseTile.tx);
        var dy1 = Math.min(PMD.rcStreetDrag.startY, mouseTile.ty), dy2 = Math.max(PMD.rcStreetDrag.startY, mouseTile.ty);
        var dp = PMD.polyPointsIso(basis, dx1, dy1, dx2 - dx1 + 1, dy2 - dy1 + 1);
        var dEl = PMD.getRcSvgNode(svgRoot, svgIdx++, 'polygon');
        dEl.setAttribute('class', 'pm-rc-poly-target is-exact'); dEl.setAttribute('points', dp.pts);
      }

      var startVis = inViewPt(pS.x, pS.y), endVis = (run.count > 1) && inViewPt(pE.x, pE.y);
      if (startVis && (isFocus || r < 5)) {
        var sp = PMD.getRcPinNode(pinsHost, pinIdx++);
        sp.root.style.left = pS.x.toFixed(1) + 'px'; sp.root.style.top = (pS.y - 12).toFixed(1) + 'px';
        sp.badge.className = 'pm-rc-badge ' + ((onStart1 || draggingThis) ? 'is-exact' : (isFocus ? '' : 'is-street'));
        sp.badge.textContent = onStart1
          ? ('✅ 1. KLIKNI ZAČÁTEK [' + run.startX + ',' + run.startY + '] (' + run.count + '×)')
          : ('🛣️ #' + run.runNum + ' Začátek [' + run.startX + ',' + run.startY + '] (' + run.count + '×)');
        sp.icon.textContent = (onStart1 || draggingThis) ? '✅' : (isFocus ? '🎯' : '');
      }
      if (endVis && (isFocus || run.count > 2)) {
        var ep = PMD.getRcPinNode(pinsHost, pinIdx++);
        ep.root.style.left = pE.x.toFixed(1) + 'px'; ep.root.style.top = (pE.y - 12).toFixed(1) + 'px';
        var endHit = (draggingThis && mouseTile && mouseTile.tx === PMD.rcStreetDrag.endX && mouseTile.ty === PMD.rcStreetDrag.endY) || (!draggingThis && onEnd2);
        ep.badge.className = 'pm-rc-badge ' + (endHit ? 'is-exact' : (isFocus ? '' : 'is-street'));
        ep.badge.textContent = endHit
          ? (draggingThis ? ('✅ 2. KLIKNI KONEC! [' + run.endX + ',' + run.endY + ']') : ('✅ KLIKNI ZAČÁTEK [' + run.endX + ',' + run.endY + ']'))
          : ('🏁 #' + run.runNum + ' Konec [' + run.endX + ',' + run.endY + ']');
        ep.icon.textContent = endHit ? '✅' : (draggingThis ? '🎯' : '');
      }
      if (!startVis && !endVis && isFocus) {
        var midX = Math.max(80, Math.min(rect.width - 80, rp.cx)), midY = Math.max(80, Math.min(rect.height - 60, rp.cy));
        var mpPin = PMD.getRcPinNode(pinsHost, pinIdx++);
        mpPin.root.style.left = midX.toFixed(1) + 'px'; mpPin.root.style.top = midY.toFixed(1) + 'px';
        mpPin.badge.className = 'pm-rc-badge';
        mpPin.badge.textContent = '🛣️ Pás #' + run.runNum + ' [' + run.startX + ',' + run.startY + ']➔[' + run.endX + ',' + run.endY + '] (' + run.count + '×)';
        mpPin.icon.textContent = '';
      }
    }
  }

  var activeMetaId = '';
  if (holdingNonStreet) activeMetaId = held.metaId;
  else if (!held && PMD.rcSelectedMetaId) activeMetaId = PMD.rcSelectedMetaId;
  else if (!held && !streetsPhasePrimary && PMD.rcViewOpts.autoNext && ev.remainingGroups.length > 0) {
    activeMetaId = ev.remainingGroups[0].metaId;
  }

  if (activeMetaId && ev.unplacedByMeta[activeMetaId]) {
    var tSlots = ev.unplacedByMeta[activeMetaId];
    arrowCandidates = []; anyTargetUncovered = false;
    arrowLabel = tSlots[0].name + ' (' + tSlots.length + '×)';
    for (var t = 0; t < tSlots.length; t++) {
      var sl = tSlots[t];
      var tp = PMD.polyPointsIso(basis, sl.x, sl.y, sl.width, sl.length);
      arrowCandidates.push({ cx: tp.cx, cy: tp.cy });
      var isExact = Boolean(held && held.metaId === sl.metaId && held.tileX === sl.x && held.tileY === sl.y);
      if (!PMD.isRcPointOccluded(tp.cx, tp.cy, rect)) anyTargetUncovered = true;
      if (!inViewBox(tp)) continue;

      var glowEl = PMD.getRcSvgNode(svgRoot, svgIdx++, 'polygon');
      glowEl.setAttribute('class', 'pm-rc-poly-glow' + (isExact ? ' is-exact' : '')); glowEl.setAttribute('points', tp.pts);
      var polyEl = PMD.getRcSvgNode(svgRoot, svgIdx++, 'polygon');
      polyEl.setAttribute('class', 'pm-rc-poly-target' + (isExact ? ' is-exact' : '')); polyEl.setAttribute('points', tp.pts);
      var ringEl = PMD.getRcSvgNode(svgRoot, svgIdx++, 'circle');
      ringEl.setAttribute('class', 'pm-rc-ring' + (isExact ? ' is-exact' : ''));
      ringEl.setAttribute('cx', tp.cx.toFixed(1)); ringEl.setAttribute('cy', tp.cy.toFixed(1));
      ringEl.setAttribute('r', Math.max(12, Math.min(32, tp.diag * 0.22)).toFixed(1));

      var tPin = PMD.getRcPinNode(pinsHost, pinIdx++);
      tPin.root.style.left = tp.cx.toFixed(1) + 'px';
      tPin.root.style.top = (tp.cy - Math.min(48, Math.max(16, tp.spanY * 0.34))).toFixed(1) + 'px';
      tPin.badge.className = 'pm-rc-badge' + (isExact ? ' is-exact' : '');
      tPin.badge.textContent = isExact ? ('✅ KLIKNI SEM! [' + sl.x + ', ' + sl.y + ']') : (sl.name + ' [' + sl.x + ',' + sl.y + ']');
      tPin.icon.textContent = isExact ? '✅' : '🎯';
    }
  }

  for (var sHide = svgIdx; sHide < PMD.rcSvgPool.length; sHide++) PMD.rcSvgPool[sHide].el.style.display = 'none';
  for (var pHide = pinIdx; pHide < PMD.rcPinPool.length; pHide++) PMD.rcPinPool[pHide].root.style.display = 'none';

  if (arrowCandidates.length > 0 && !anyTargetUncovered) {
    var minX = 260, maxX = Math.max(285, rect.width - 130), minY = 88, maxY = Math.max(120, rect.height - 85);
    var cbx = (minX + maxX) * 0.5, cby = (minY + maxY) * 0.5;
    var bestC = arrowCandidates[0], bestDist = Infinity;
    for (var ac = 0; ac < arrowCandidates.length; ac++) {
      var d2 = Math.hypot(arrowCandidates[ac].cx - cbx, arrowCandidates[ac].cy - cby);
      if (d2 < bestDist) { bestDist = d2; bestC = arrowCandidates[ac]; }
    }
    var dx = bestC.cx - cbx, dy = bestC.cy - cby, ang = Math.atan2(dy, dx) * 180 / Math.PI;
    var hw = (maxX - minX) * 0.5, hh = (maxY - minY) * 0.5;
    var k = Math.min(1, Math.abs(dx) > 0.001 ? hw / Math.abs(dx) : 9999, Math.abs(dy) > 0.001 ? hh / Math.abs(dy) : 9999);
    edgeEl.style.display = 'inline-flex';
    edgeEl.style.left = (cbx + dx * k).toFixed(1) + 'px'; edgeEl.style.top = (cby + dy * k).toFixed(1) + 'px';
    edgeEl.querySelector('.pm-rc-edge-lbl').textContent = arrowLabel;
    edgeEl.querySelector('.pm-rc-arrow').style.transform = 'rotate(' + ang.toFixed(1) + 'deg)';
  } else {
    edgeEl.style.display = 'none';
  }

  PMD.rcOverlayRaf = requestAnimationFrame(PMD.renderRcLegoFrame);
};

PMD.bootRcLegoGuide = function () {
  PMD.injectRcBoxStyles();
  PMD.injectRcOverlayStyles();
  var ok1 = PMD.bindRcBoxEvents(), ok2 = PMD.installRcModeHooks();
  if (!ok1 || !ok2) {
    var tries = 0, t = setInterval(function () {
      tries++;
      if ((PMD.bindRcBoxEvents() && PMD.installRcModeHooks()) || tries > 80) clearInterval(t);
    }, 250);
  }
};

PMD.bootRcLegoGuide();
