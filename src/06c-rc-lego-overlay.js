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
    '#pm-rc-lego-layer .pm-rc-poly-street { fill: rgba(56, 189, 248, 0.22); stroke: #38bdf8; stroke-width: 3; stroke-linejoin: round; stroke-dasharray: 7 4; filter: drop-shadow(0 0 6px rgba(56, 189, 248, 0.75)); animation: pmCtDash 1.1s linear infinite; }',
    '#pm-rc-lego-layer .pm-rc-poly-glow { fill: rgba(251, 191, 36, 0.17); stroke: rgba(245, 158, 11, 0.6); stroke-width: 7; stroke-linejoin: round; filter: drop-shadow(0 0 8px rgba(251, 191, 36, 0.85)); }',
    '#pm-rc-lego-layer .pm-rc-poly-target { fill: rgba(254, 240, 138, 0.2); stroke: #fef08a; stroke-width: 2.7; stroke-linejoin: round; stroke-dasharray: 8 4; animation: pmCtDash 1.1s linear infinite; }',
    '#pm-rc-lego-layer .pm-rc-poly-glow.is-exact { fill: rgba(16, 185, 129, 0.28); stroke: rgba(16, 185, 129, 0.82); stroke-width: 8; filter: drop-shadow(0 0 12px rgba(16, 185, 129, 0.95)); }',
    '#pm-rc-lego-layer .pm-rc-poly-target.is-exact, #pm-rc-lego-layer .pm-rc-poly-street.is-exact { fill: rgba(167, 243, 208, 0.32); stroke: #6ee7b7; stroke-width: 3.2; stroke-dasharray: none; animation: none; }',
    '#pm-rc-lego-layer .pm-rc-ring { fill: rgba(239, 68, 68, 0.18); stroke: #ef4444; stroke-width: 2.5; transform-box: fill-box; transform-origin: center; animation: pmCtPulse 1.2s ease-in-out infinite; }',
    '#pm-rc-lego-layer .pm-rc-ring.is-exact { fill: rgba(16, 185, 129, 0.32); stroke: #34d399; stroke-width: 3; }',
    '#pm-rc-lego-layer .pm-rc-pin { position: absolute; transform: translate(-50%, -100%); display: flex; flex-direction: column; align-items: center; gap: 2px; pointer-events: none; }',
    '#pm-rc-lego-layer .pm-rc-badge { background: linear-gradient(180deg, rgba(15, 23, 42, 0.94), rgba(30, 41, 59, 0.94)); color: #fef3c7; border: 1.5px solid #fbbf24; border-radius: 999px; padding: 3px 10px; font-size: 12px; font-weight: 800; white-space: nowrap; box-shadow: 0 4px 12px rgba(0, 0, 0, 0.7), 0 0 10px rgba(251, 191, 36, 0.45); }',
    '#pm-rc-lego-layer .pm-rc-badge.is-exact { background: linear-gradient(180deg, rgba(6, 95, 70, 0.97), rgba(4, 120, 87, 0.97)); color: #ecfdf5; border-color: #6ee7b7; box-shadow: 0 4px 14px rgba(0, 0, 0, 0.75), 0 0 14px rgba(16, 185, 129, 0.8); }',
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
        entityId: eid,
        metaId: meta.id,
        name: meta.name,
        type: meta.type,
        isStreet: meta.isStreet,
        width: meta.width,
        length: meta.length,
        tileX: (pos && pos.x !== undefined) ? Math.round(Number(pos.x)) : null,
        tileY: (pos && pos.y !== undefined) ? Math.round(Number(pos.y)) : null
      };
    } catch (e) {}
  }
  return null;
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
  if (PMD.rcOverlayRaf) {
    cancelAnimationFrame(PMD.rcOverlayRaf);
    PMD.rcOverlayRaf = null;
  }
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
  if (existing && existing.tag === tag) {
    existing.el.style.display = '';
    return existing.el;
  }
  var el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  if (existing && existing.el && existing.el.parentNode === root) {
    root.replaceChild(el, existing.el);
  } else {
    root.appendChild(el);
  }
  PMD.rcSvgPool[idx] = { tag: tag, el: el };
  return el;
};

PMD.getRcPinNode = function (pinsHost, idx) {
  var p = PMD.rcPinPool[idx];
  if (p) {
    p.root.style.display = 'flex';
    return p;
  }
  var root = document.createElement('div');
  root.className = 'pm-rc-pin';
  var badge = document.createElement('div');
  badge.className = 'pm-rc-badge';
  var icon = document.createElement('div');
  icon.className = 'pm-rc-icon';
  root.appendChild(badge);
  root.appendChild(icon);
  pinsHost.appendChild(root);
  p = { root: root, badge: badge, icon: icon };
  PMD.rcPinPool[idx] = p;
  return p;
};

PMD.polyPointsIso = function (basis, x, y, w, l) {
  var p00 = basis.project(x, y);
  var p10 = basis.project(x + w, y);
  var p11 = basis.project(x + w, y + l);
  var p01 = basis.project(x, y + l);
  var pc = basis.project(x + w * 0.5, y + l * 0.5);
  return {
    pts: p00.x.toFixed(1) + ',' + p00.y.toFixed(1) + ' ' + p10.x.toFixed(1) + ',' + p10.y.toFixed(1) + ' ' +
         p11.x.toFixed(1) + ',' + p11.y.toFixed(1) + ' ' + p01.x.toFixed(1) + ',' + p01.y.toFixed(1),
    cx: pc.x,
    cy: pc.y,
    spanY: Math.abs(p11.y - p00.y),
    diag: Math.hypot(p10.x - p01.x, p11.y - p00.y)
  };
};

PMD.isRcPointOccluded = function (cx, cy, rect) {
  if (cx < 245 && cy > rect.height - 545) return true;
  var box = document.getElementById('PmRcLegoBox');
  if (box && box.style.display !== 'none' && typeof box.getBoundingClientRect === 'function') {
    var br = box.getBoundingClientRect();
    if (br.width > 40 && br.height > 40) {
      var lx = br.left - rect.left, rx = br.right - rect.left, ty = br.top - rect.top, by = br.bottom - rect.top;
      if (cx >= lx - 10 && cx <= rx + 10 && cy >= ty - 10 && cy <= by + 10) return true;
    }
  }
  return false;
};

PMD.renderRcLegoFrame = function () {
  if (!PMD.rcLegoEnabled || !PMD.isReconstructionModeActive() || !document.getElementById('PmRcLegoBox')) {
    PMD.rcOverlayRaf = null;
    if (!PMD.isReconstructionModeActive()) {
      PMD.exitReconstructionLegoMode();
    } else {
      PMD.rcLegoEnabled = false;
      PMD.stopRcLegoOverlay();
      if (typeof PMD.syncRcHammerBarButton === 'function') PMD.syncRcHammerBarButton();
    }
    return;
  }

  var held = PMD.getRcHeldEntity();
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
  layer.style.left = rect.left + 'px';
  layer.style.top = rect.top + 'px';
  layer.style.width = rect.width + 'px';
  layer.style.height = rect.height + 'px';

  var svgRoot = layer.querySelector('.pm-rc-svg-root');
  var pinsHost = layer.querySelector('.pm-rc-pins');
  var edgeEl = layer.querySelector('.pm-rc-edge');
  var svgIdx = 0, pinIdx = 0;

  var inView = function (x, y) {
    return x >= -80 && x <= rect.width + 80 && y >= -80 && y <= rect.height + 80;
  };

  if (PMD.rcViewOpts.showGhosts && !(held && held.isStreet)) {
    var ghosts = ev.allRemainingBuildingSlots;
    for (var g = 0; g < ghosts.length; g++) {
      var gs = ghosts[g];
      var gp = PMD.polyPointsIso(basis, gs.x, gs.y, gs.width, gs.length);
      if (!inView(gp.cx, gp.cy)) continue;
      var gEl = PMD.getRcSvgNode(svgRoot, svgIdx++, 'polygon');
      gEl.setAttribute('class', 'pm-rc-poly-ghost');
      gEl.setAttribute('points', gp.pts);
    }
  }

  var misLabels = 0;
  for (var m = 0; m < ev.misplaced.length; m++) {
    var ms = ev.misplaced[m];
    if (held && held.entityId === ms.entityId) continue;
    var mp = PMD.polyPointsIso(basis, ms.x, ms.y, ms.width, ms.length);
    if (!inView(mp.cx, mp.cy)) continue;
    var mEl = PMD.getRcSvgNode(svgRoot, svgIdx++, 'polygon');
    mEl.setAttribute('class', 'pm-rc-poly-mis');
    mEl.setAttribute('points', mp.pts);
    if (misLabels < 6 && !ms.isStreet) {
      misLabels++;
      var mPin = PMD.getRcPinNode(pinsHost, pinIdx++);
      mPin.root.style.left = mp.cx.toFixed(1) + 'px';
      mPin.root.style.top = (mp.cy - 10).toFixed(1) + 'px';
      mPin.badge.className = 'pm-rc-badge is-mis';
      mPin.badge.textContent = '⚠️ Mimo plán: ' + ms.name;
      mPin.icon.textContent = '';
    }
  }

  var arrowCandidates = [];
  var anyTargetVisibleUncovered = false;
  var arrowLabel = '';

  var showStreetMode = Boolean((held && held.isStreet) || PMD.rcViewOpts.showStreets);
  if (showStreetMode && ev.streetRuns.length > 0) {
    for (var r = 0; r < ev.streetRuns.length; r++) {
      var run = ev.streetRuns[r];
      if (held && held.isStreet && run.metaId !== held.metaId) continue;
      var rp = PMD.polyPointsIso(basis, run.x1, run.y1, run.width, run.length);
      arrowCandidates.push({ cx: rp.cx, cy: rp.cy });
      if (!arrowLabel) arrowLabel = '🛣️ ' + run.name + ' (' + ev.streetRuns.length + ' pásů)';

      var onStrip = Boolean(
        held && held.isStreet && held.metaId === run.metaId &&
        held.tileX !== null && held.tileY !== null &&
        held.tileX >= run.x1 && held.tileX <= run.x2 &&
        held.tileY >= run.y1 && held.tileY <= run.y2
      );

      if (inView(rp.cx, rp.cy) || inView(basis.project(run.x1 + 0.5, run.y1 + 0.5).x, basis.project(run.x1 + 0.5, run.y1 + 0.5).y)) {
        if (rp.cx >= 40 && rp.cx <= rect.width - 55 && rp.cy >= 55 && rp.cy <= rect.height - 45 && !PMD.isRcPointOccluded(rp.cx, rp.cy, rect)) {
          anyTargetVisibleUncovered = true;
        }
        var sEl = PMD.getRcSvgNode(svgRoot, svgIdx++, 'polygon');
        sEl.setAttribute('class', 'pm-rc-poly-street' + (onStrip ? ' is-exact' : ''));
        sEl.setAttribute('points', rp.pts);

        var pStart = basis.project(run.x1 + 0.5, run.y1 + 0.5);
        if (inView(pStart.x, pStart.y)) {
          var sp = PMD.getRcPinNode(pinsHost, pinIdx++);
          sp.root.style.left = pStart.x.toFixed(1) + 'px';
          sp.root.style.top = (pStart.y - 12).toFixed(1) + 'px';
          sp.badge.className = 'pm-rc-badge ' + (onStrip ? 'is-exact' : 'is-street');
          sp.badge.textContent = run.count > 1
            ? ((onStrip ? '✅ Pás ' : '🛣️ Od ') + '[' + run.x1 + ',' + run.y1 + '] ➔ [' + run.x2 + ',' + run.y2 + '] (' + run.count + '×)')
            : ('🛣️ [' + run.x1 + ',' + run.y1 + ']');
          sp.icon.textContent = onStrip ? '✅' : '🎯';
        }
        if (run.count > 2) {
          var pEnd = basis.project(run.x2 + 0.5, run.y2 + 0.5);
          if (inView(pEnd.x, pEnd.y)) {
            var ep = PMD.getRcPinNode(pinsHost, pinIdx++);
            ep.root.style.left = pEnd.x.toFixed(1) + 'px';
            ep.root.style.top = (pEnd.y - 10).toFixed(1) + 'px';
            ep.badge.className = 'pm-rc-badge ' + (onStrip ? 'is-exact' : 'is-street');
            ep.badge.textContent = '🏁 Konec [' + run.x2 + ',' + run.y2 + ']';
            ep.icon.textContent = '';
          }
        }
      }
    }
  }

  var activeMetaId = '';
  if (held && !held.isStreet) activeMetaId = held.metaId;
  else if (!held && PMD.rcSelectedMetaId) activeMetaId = PMD.rcSelectedMetaId;
  else if (!held && PMD.rcViewOpts.autoNext && !PMD.rcViewOpts.showStreets && ev.remainingGroups.length > 0) {
    activeMetaId = ev.remainingGroups[0].metaId;
  }

  if (activeMetaId && ev.unplacedByMeta[activeMetaId]) {
    var tSlots = ev.unplacedByMeta[activeMetaId];
    arrowCandidates = [];
    anyTargetVisibleUncovered = false;
    arrowLabel = tSlots[0].name + ' (' + tSlots.length + '×)';

    for (var t = 0; t < tSlots.length; t++) {
      var sl = tSlots[t];
      var tp = PMD.polyPointsIso(basis, sl.x, sl.y, sl.width, sl.length);
      arrowCandidates.push({ cx: tp.cx, cy: tp.cy });
      var isExact = Boolean(held && held.metaId === sl.metaId && held.tileX === sl.x && held.tileY === sl.y);

      if (tp.cx >= 40 && tp.cx <= rect.width - 55 && tp.cy >= 55 && tp.cy <= rect.height - 45 && !PMD.isRcPointOccluded(tp.cx, tp.cy, rect)) {
        anyTargetVisibleUncovered = true;
      }
      if (!inView(tp.cx, tp.cy)) continue;

      var glowEl = PMD.getRcSvgNode(svgRoot, svgIdx++, 'polygon');
      glowEl.setAttribute('class', 'pm-rc-poly-glow' + (isExact ? ' is-exact' : ''));
      glowEl.setAttribute('points', tp.pts);

      var polyEl = PMD.getRcSvgNode(svgRoot, svgIdx++, 'polygon');
      polyEl.setAttribute('class', 'pm-rc-poly-target' + (isExact ? ' is-exact' : ''));
      polyEl.setAttribute('points', tp.pts);

      var ringEl = PMD.getRcSvgNode(svgRoot, svgIdx++, 'circle');
      var ringR = Math.max(12, Math.min(32, tp.diag * 0.22));
      ringEl.setAttribute('class', 'pm-rc-ring' + (isExact ? ' is-exact' : ''));
      ringEl.setAttribute('cx', tp.cx.toFixed(1));
      ringEl.setAttribute('cy', tp.cy.toFixed(1));
      ringEl.setAttribute('r', ringR.toFixed(1));

      var pinY = tp.cy - Math.min(48, Math.max(16, tp.spanY * 0.34));
      var tPin = PMD.getRcPinNode(pinsHost, pinIdx++);
      tPin.root.style.left = tp.cx.toFixed(1) + 'px';
      tPin.root.style.top = pinY.toFixed(1) + 'px';
      tPin.badge.className = 'pm-rc-badge' + (isExact ? ' is-exact' : '');
      tPin.badge.textContent = isExact
        ? ('✅ KLIKNI SEM! [' + sl.x + ', ' + sl.y + ']')
        : (sl.name + ' [' + sl.x + ',' + sl.y + ']');
      tPin.icon.textContent = isExact ? '✅' : '🎯';
    }
  }

  for (var sHide = svgIdx; sHide < PMD.rcSvgPool.length; sHide++) {
    PMD.rcSvgPool[sHide].el.style.display = 'none';
  }
  for (var pHide = pinIdx; pHide < PMD.rcPinPool.length; pHide++) {
    PMD.rcPinPool[pHide].root.style.display = 'none';
  }

  if (arrowCandidates.length > 0 && !anyTargetVisibleUncovered) {
    var minX = 255, maxX = Math.max(280, rect.width - 130);
    var minY = 85, maxY = Math.max(120, rect.height - 85);
    var cbx = (minX + maxX) * 0.5, cby = (minY + maxY) * 0.5;
    var bestC = arrowCandidates[0], bestDist = Infinity;
    for (var ac = 0; ac < arrowCandidates.length; ac++) {
      var d2 = Math.hypot(arrowCandidates[ac].cx - cbx, arrowCandidates[ac].cy - cby);
      if (d2 < bestDist) { bestDist = d2; bestC = arrowCandidates[ac]; }
    }
    var dx = bestC.cx - cbx, dy = bestC.cy - cby;
    var ang = Math.atan2(dy, dx) * 180 / Math.PI;
    var hw = (maxX - minX) * 0.5, hh = (maxY - minY) * 0.5;
    var k = Math.min(1, Math.abs(dx) > 0.001 ? hw / Math.abs(dx) : 9999, Math.abs(dy) > 0.001 ? hh / Math.abs(dy) : 9999);
    edgeEl.style.display = 'inline-flex';
    edgeEl.style.left = (cbx + dx * k).toFixed(1) + 'px';
    edgeEl.style.top = (cby + dy * k).toFixed(1) + 'px';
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
  var ok1 = PMD.bindRcBoxEvents();
  var ok2 = PMD.installRcModeHooks();
  if (!ok1 || !ok2) {
    var tries = 0;
    var t = setInterval(function () {
      tries++;
      var a = PMD.bindRcBoxEvents();
      var b = PMD.installRcModeHooks();
      if ((a && b) || tries > 80) clearInterval(t);
    }, 250);
  }
};

PMD.bootRcLegoGuide();
