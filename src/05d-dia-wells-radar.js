// STAVITEL_JS_APP: PmDiamanty
// STAVITEL_JS_OUT: pm-diamanty.js

var PMD = globalThis.__PM_DIAMANTY_NS__ || (globalThis.__PM_DIAMANTY_NS__ = {});

PMD.diaWellsMenuHooked = false;
PMD.diaWellsRadarActive = false;
PMD.diaWellsRaf = null;
PMD.diaWellsItems = [];
PMD.diaWellsNodePool = {};

PMD.DIA_WELLS_ICON_SVG = [
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs>',
  '<radialGradient id="pmdwGlow" cx="50%" cy="42%" r="52%"><stop offset="0%" stop-color="#38bdf8" stop-opacity="0.55"/><stop offset="100%" stop-color="#0369a1" stop-opacity="0"/></radialGradient>',
  '<linearGradient id="pmdwStone" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#fde68a"/><stop offset="50%" stop-color="#d97706"/><stop offset="100%" stop-color="#78350f"/></linearGradient>',
  '<linearGradient id="pmdwWater" x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0%" stop-color="#7dd3fc"/><stop offset="100%" stop-color="#0284c7"/></linearGradient>',
  '<linearGradient id="pmdwGemT" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#ffffff"/><stop offset="100%" stop-color="#38bdf8"/></linearGradient>',
  '<linearGradient id="pmdwGemB" x1="50%" y1="0%" x2="50%" y2="100%"><stop offset="0%" stop-color="#38bdf8"/><stop offset="100%" stop-color="#1d4ed8"/></linearGradient>',
  '</defs><circle cx="32" cy="31" r="29" fill="url(#pmdwGlow)"/>',
  '<path d="M13,34 C7,27 11,17 20,23" fill="none" stroke="#7dd3fc" stroke-width="2.2" stroke-linecap="round"/>',
  '<path d="M51,34 C57,27 53,17 44,23" fill="none" stroke="#7dd3fc" stroke-width="2.2" stroke-linecap="round"/>',
  '<polygon points="24,8 40,8 47,16 32,33 17,16" fill="url(#pmdwGemB)" stroke="#e0f2fe" stroke-width="1.4" stroke-linejoin="round"/>',
  '<polygon points="24,8 40,8 37,16 27,16" fill="url(#pmdwGemT)"/><polyline points="17,16 47,16" fill="none" stroke="#e0f2fe" stroke-width="1"/>',
  '<ellipse cx="32" cy="41" rx="22" ry="6" fill="url(#pmdwWater)" stroke="#bae6fd" stroke-width="1.2"/>',
  '<path d="M10,41 L14,53 C16,57 48,57 50,53 L54,41 C48,46 16,46 10,41 Z" fill="url(#pmdwStone)" stroke="#fef3c7" stroke-width="1.2" stroke-linejoin="round"/>',
  '<rect x="17" y="53" width="30" height="5" rx="2.5" fill="url(#pmdwStone)" stroke="#fde68a" stroke-width="1"/></svg>'
].join('');

PMD.DIA_WELLS_ICON_URI = 'data:image/svg+xml;utf8,' + encodeURIComponent(PMD.DIA_WELLS_ICON_SVG);

PMD.injectDiaWellsStyles = function () {
  if (document.getElementById('pm-diawells-radar-styles')) return;
  var css = [
    '#pmDiaWells-Btn > span.pm-dw-btn-icon, #setting-pmDiaWells-Btn > span { display: block; width: 100%; height: 100%; background-image: url("' + PMD.DIA_WELLS_ICON_URI + '") !important; background-repeat: no-repeat !important; background-position: center center !important; background-size: 80% 80% !important; cursor: pointer; }',
    '#pmDiaWells-Btn:hover > span.pm-dw-btn-icon, #setting-pmDiaWells-Btn:hover > span { filter: brightness(1.15) drop-shadow(0 0 5px rgba(56, 189, 248, 0.7)); }',
    '#pmDiaWells-Btn.pm-diawells-active { box-shadow: inset 0 0 0 2px #38bdf8, 0 0 10px rgba(56, 189, 248, 0.75) !important; border-radius: 5px; }',
    '#pm-diawells-counter.hud-counter { pointer-events: none; font-weight: 700; padding: 0 4px; min-width: 16px; text-align: center; }',
    '#pm-diawells-counter.pm-dw-cnt-ready { background: linear-gradient(180deg, #10b981, #047857) !important; color: #ffffff !important; border: 1px solid #6ee7b7 !important; }',
    '#pm-diawells-counter.pm-dw-cnt-wait { background: linear-gradient(180deg, #0284c7, #0369a1) !important; color: #ffffff !important; border: 1px solid #7dd3fc !important; }',
    '#pm-diawells-layer { position: fixed; z-index: 100; pointer-events: none; overflow: hidden; }',
    '#pm-diawells-layer .pm-dw-svg { position: absolute; left: 0; top: 0; width: 100%; height: 100%; overflow: visible; }',
    '#pm-diawells-layer .pm-dw-poly-glow { fill: rgba(56, 189, 248, 0.16); stroke: rgba(14, 165, 233, 0.58); stroke-width: 7; stroke-linejoin: round; filter: drop-shadow(0 0 8px rgba(56, 189, 248, 0.85)); }',
    '#pm-diawells-layer .pm-dw-poly-glow.is-ready { fill: rgba(16, 185, 129, 0.18); stroke: rgba(16, 185, 129, 0.62); filter: drop-shadow(0 0 9px rgba(16, 185, 129, 0.9)); }',
    '#pm-diawells-layer .pm-dw-poly { fill: rgba(186, 230, 253, 0.18); stroke: #7dd3fc; stroke-width: 2.6; stroke-linejoin: round; stroke-dasharray: 8 4; animation: pmCtDash 1.1s linear infinite; }',
    '#pm-diawells-layer .pm-dw-poly.is-ready { fill: rgba(167, 243, 208, 0.22); stroke: #6ee7b7; }',
    '#pm-diawells-layer .pm-dw-beam { stroke: #38bdf8; stroke-width: 2.2; stroke-dasharray: 4 3; filter: drop-shadow(0 0 4px rgba(56, 189, 248, 0.9)); }',
    '#pm-diawells-layer .pm-dw-beam.is-ready { stroke: #34d399; filter: drop-shadow(0 0 4px rgba(16, 185, 129, 0.9)); }',
    '#pm-diawells-layer .pm-dw-ring { fill: rgba(239, 68, 68, 0.18); stroke: #ef4444; stroke-width: 2.6; transform-box: fill-box; transform-origin: center; animation: pmCtPulse 1.25s ease-in-out infinite; }',
    '#pm-diawells-layer .pm-dw-pin { position: absolute; transform: translate(-50%, -100%); display: flex; flex-direction: column; align-items: center; gap: 3px; pointer-events: none; }',
    '#pm-diawells-layer .pm-dw-pill { background: linear-gradient(180deg, rgba(15, 23, 42, 0.94), rgba(30, 41, 59, 0.94)); color: #e0f2fe; border: 1.5px solid #38bdf8; border-radius: 999px; padding: 4px 11px; font-size: 12.5px; font-weight: 800; white-space: nowrap; box-shadow: 0 4px 14px rgba(0, 0, 0, 0.7), 0 0 12px rgba(56, 189, 248, 0.45); display: inline-flex; align-items: center; gap: 6px; }',
    '#pm-diawells-layer .pm-dw-pill.is-ready { border-color: #34d399; color: #d1fae5; box-shadow: 0 4px 14px rgba(0, 0, 0, 0.7), 0 0 12px rgba(16, 185, 129, 0.55); }',
    '#pm-diawells-layer .pm-dw-bname { color: #fef3c7; font-weight: 700; }',
    '#pm-diawells-layer .pm-dw-time { font-size: 11px; font-weight: 600; color: #bae6fd; }',
    '#pm-diawells-layer .pm-dw-pill.is-ready .pm-dw-time { color: #6ee7b7; }',
    '#pm-diawells-layer .pm-dw-bg2x { background: rgba(139, 92, 246, 0.35); border: 1px solid #c4b5fd; color: #ede9fe; border-radius: 4px; padding: 0 4px; font-size: 10px; font-weight: 800; }',
    '#pm-diawells-layer .pm-dw-bullseye { font-size: 24px; line-height: 1; filter: drop-shadow(0 2px 6px rgba(0, 0, 0, 0.85)) drop-shadow(0 0 8px rgba(239, 68, 68, 0.75)); animation: pmCtBounce 1.1s ease-in-out infinite; }',
    '#pm-diawells-layer .pm-dw-edge { position: absolute; transform: translate(-50%, -50%); background: linear-gradient(180deg, rgba(8, 47, 73, 0.95), rgba(15, 23, 42, 0.95)); color: #e0f2fe; border: 2px solid #38bdf8; border-radius: 999px; padding: 5px 12px; font-size: 12.5px; font-weight: 800; white-space: nowrap; box-shadow: 0 4px 16px rgba(0, 0, 0, 0.7), 0 0 14px rgba(56, 189, 248, 0.55); display: inline-flex; align-items: center; gap: 7px; }',
    '#pm-diawells-layer .pm-dw-edge.is-ready { border-color: #34d399; color: #d1fae5; }',
    '#pm-diawells-layer .pm-dw-arrow { display: inline-block; font-size: 16px; line-height: 1; color: #fde047; }'
  ].join('\n');
  var styleEl = document.createElement('style');
  styleEl.id = 'pm-diawells-radar-styles';
  styleEl.textContent = css;
  (document.head || document.documentElement).appendChild(styleEl);
};

PMD.isWellNonBoostableByBg = function (metaId, metaType) {
  if (metaType === 'greatbuilding' || metaType === 'main_building') return true;
  var id = String(metaId || '');
  return id.indexOf('CastleSystem') !== -1 ||
         id.indexOf('L_AllAge_EasterBonus1') !== -1 ||
         id.indexOf('L_AllAge_Expedition16') !== -1 ||
         id.indexOf('L_AllAge_ShahBonus17') !== -1;
};

PMD.formatRemainingShort = function (remSec) {
  var s = Math.max(0, Math.floor(Number(remSec || 0)));
  if (s <= 0) return 'Hotovo';
  var h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60);
  if (h > 0) return h + 'h ' + (m < 10 ? '0' + m : m) + 'm';
  if (m > 0) return m + 'm';
  return s + 's';
};

PMD.getBuildingCurrentDiamonds = function (raw, meta) {
  if (!raw || !raw.state) return 0;
  var st = raw.state, stClass = String(st.__class__ || '');
  if (stClass === 'IdleState' || stClass === 'ConstructionState' || stClass === 'UnconnectedState' || stClass === 'PlunderedState') return 0;

  var dia = 0;
  if (st.current_product) {
    var cpArr = Array.isArray(st.current_product.products) ? st.current_product.products : [st.current_product];
    for (var i = 0; i < cpArr.length; i++) {
      var cp = cpArr[i];
      if (!cp) continue;
      if (cp.product && cp.product.resources && Number(cp.product.resources.premium) > 0) dia += Number(cp.product.resources.premium);
      else if (cp.resources && Number(cp.resources.premium) > 0) dia += Number(cp.resources.premium);
      else if (cp.revenue && cp.revenue.resources && Number(cp.revenue.resources.premium) > 0) dia += Number(cp.revenue.resources.premium);
    }
  }

  if (dia === 0 && st.productionOption && Array.isArray(st.productionOption.products)) {
    var eraKey = (typeof Technologies !== 'undefined' && Technologies && typeof Technologies.getEraName === 'function')
      ? Technologies.getEraName(raw.cityentity_id, raw.level)
      : ((globalThis.FH && FH.CurrentEra) || 'AllAge');
    var comp = (meta && meta.components) || {};
    var eraLookup = (comp[eraKey] && comp[eraKey].lookup && comp[eraKey].lookup.rewards) || {};
    var allLookup = (comp.AllAge && comp.AllAge.lookup && comp.AllAge.lookup.rewards) || {};

    var poArr = st.productionOption.products;
    for (var j = 0; j < poArr.length; j++) {
      var po = poArr[j];
      if (!po) continue;
      if (po.playerResources && po.playerResources.resources && Number(po.playerResources.resources.premium) > 0) {
        dia += Number(po.playerResources.resources.premium);
      } else if (po.type === 'genericReward' && po.reward) {
        var lk = eraLookup[po.reward.id] || allLookup[po.reward.id] || po.reward;
        if (lk && (lk.subType === 'premium' || (lk.type === 'resource' && String(lk.id || '').indexOf('premium') !== -1))) {
          dia += Number(lk.totalAmount || lk.amount || po.reward.amount || 0);
        } else if (lk && lk.resources && Number(lk.resources.premium) > 0) {
          dia += Number(lk.resources.premium);
        }
      }
    }
  }

  if (dia === 0 && typeof CityMap !== 'undefined' && CityMap.buildingData && CityMap.buildingData[raw.id]) {
    var bProds = (CityMap.buildingData[raw.id].state && CityMap.buildingData[raw.id].state.production) || [];
    for (var k = 0; k < bProds.length; k++) {
      var bp = bProds[k];
      if (!bp || !bp.resources) continue;
      if (bp.type === 'resources' && Number(bp.resources.premium) > 0) dia += Number(bp.resources.premium);
      else if (bp.type === 'genericReward' && bp.resources.subType === 'premium') dia += Number(bp.resources.amount || 0);
    }
  }
  return Math.round(dia);
};

PMD.getDiamondProducingBuildings = function () {
  if (!globalThis.FH || !FH.Main || !FH.Main.CityMapData || !FH.Main.CityEntities) return [];
  if (PMD.actualIsoGrid === 'OtherPlayer') return [];
  var entities = FH.Main.CityEntities, vals = Object.values(FH.Main.CityMapData);
  var nowSec = PMD.getNowUnixSec(), out = [];

  for (var i = 0; i < vals.length; i++) {
    var raw = vals[i];
    if (!raw || !raw.cityentity_id) continue;
    var meta = entities[raw.cityentity_id];
    if (!meta || meta.type === 'street' || PMD.FIXED_BUILDING_TYPES.indexOf(meta.type) !== -1) continue;
    var dia = PMD.getBuildingCurrentDiamonds(raw, meta);
    if (!(dia > 0)) continue;

    var st = raw.state || {}, nextAt = Number(st.next_state_transition_at || 0);
    var isReady = (st.__class__ === 'ProductionFinishedState') || (st.__class__ === 'ProducingState' && nextAt > 0 && nextAt <= nowSec);
    var remSec = isReady ? 0 : (nextAt > nowSec ? (nextAt - nowSec) : Number(st.next_state_transition_in || 0));
    var placeSize = meta.components && meta.components.AllAge && meta.components.AllAge.placement && meta.components.AllAge.placement.size;
    var width = Number(meta.width || (placeSize && placeSize.x) || 1);
    var length = Number(meta.length || (placeSize && placeSize.y) || 1);
    var bx = (raw.x !== undefined) ? Number(raw.x) : Number((raw.position && raw.position.x) || 0);
    var by = (raw.y !== undefined) ? Number(raw.y) : Number((raw.position && raw.position.y) || 0);

    out.push({
      id: raw.id, name: meta.name || raw.cityentity_id,
      x: bx, y: by, width: width, length: length,
      diamonds: dia, isReady: isReady, nextAt: nextAt, remSec: remSec,
      timeLabel: isReady ? 'Hotovo' : PMD.formatRemainingShort(remSec),
      isBg2x: !PMD.isWellNonBoostableByBg(raw.cityentity_id, meta.type)
    });
  }
  out.sort(function (a, b) {
    if (a.isReady !== b.isReady) return a.isReady ? -1 : 1;
    if (a.remSec !== b.remSec) return a.remSec - b.remSec;
    return b.diamonds - a.diamonds;
  });
  return out;
};

PMD.updateDiaWellsHudCounter = function () {
  if (!globalThis.jQuery) return;
  var $cnt = $('#pm-diawells-counter'), $btn = $('#pmDiaWells-Btn');
  if ($cnt.length === 0) return;
  if (!globalThis.FH || !FH.Main || !FH.Main.CityEntities || Object.keys(FH.Main.CityEntities).length === 0) {
    $cnt.hide(); return;
  }
  var list = PMD.getDiamondProducingBuildings(), readyCnt = 0, totalDia = 0;
  for (var i = 0; i < list.length; i++) { totalDia += list[i].diamonds; if (list[i].isReady) readyCnt++; }
  $cnt.removeClass('pm-dw-cnt-ready pm-dw-cnt-wait');
  if (list.length > 0) $cnt.text(String(list.length)).addClass(readyCnt > 0 ? 'pm-dw-cnt-ready' : 'pm-dw-cnt-wait').show();
  else $cnt.text('0').show();
  $btn.toggleClass('pm-diawells-active', Boolean(PMD.diaWellsRadarActive));
  $btn.attr('data-pmdw-summary', 'Budovy s dia: ' + list.length + ' (+' + totalDia + ' 💎) | Hotovo: ' + readyCnt);
};

PMD.ensureDiaWellsLayer = function () {
  var layer = document.getElementById('pm-diawells-layer');
  if (layer) return layer;
  layer = document.createElement('div');
  layer.id = 'pm-diawells-layer';
  layer.innerHTML = '<svg class="pm-dw-svg" xmlns="http://www.w3.org/2000/svg"></svg><div class="pm-dw-pins"></div><div class="pm-dw-edges"></div>';
  var host = document.getElementById('container');
  if (host && host.parentNode) host.parentNode.insertBefore(layer, host.nextSibling);
  else document.body.appendChild(layer);
  return layer;
};

PMD.stopDiaWellsRadar = function () {
  PMD.diaWellsRadarActive = false;
  if (PMD.diaWellsRaf) { cancelAnimationFrame(PMD.diaWellsRaf); PMD.diaWellsRaf = null; }
  PMD.diaWellsNodePool = {};
  var layer = document.getElementById('pm-diawells-layer');
  if (layer) layer.remove();
  PMD.updateDiaWellsHudCounter();
};

PMD.refreshDiaWellsRadarData = function () {
  PMD.diaWellsItems = PMD.getDiamondProducingBuildings();
  if (PMD.diaWellsRadarActive && PMD.diaWellsItems.length === 0) PMD.stopDiaWellsRadar();
};

PMD.makeSvgEl = function (tag, cls) {
  var el = document.createElementNS ? document.createElementNS('http://www.w3.org/2000/svg', tag) : document.createElement(tag);
  if (cls) el.setAttribute('class', cls);
  return el;
};

PMD.getOrCreateDiaWellNodes = function (layer, item) {
  var key = String(item.id);
  if (PMD.diaWellsNodePool[key]) return PMD.diaWellsNodePool[key];
  var grp = PMD.makeSvgEl('g', 'pm-dw-grp');
  var polyGlow = PMD.makeSvgEl('polygon', 'pm-dw-poly-glow');
  var poly = PMD.makeSvgEl('polygon', 'pm-dw-poly');
  var beam = PMD.makeSvgEl('line', 'pm-dw-beam');
  var ring = PMD.makeSvgEl('circle', 'pm-dw-ring');
  grp.appendChild(polyGlow); grp.appendChild(poly); grp.appendChild(beam); grp.appendChild(ring);
  layer.querySelector('.pm-dw-svg').appendChild(grp);

  var pin = document.createElement('div');
  pin.className = 'pm-dw-pin';
  pin.innerHTML = '<div class="pm-dw-pill"><span class="pm-dw-bname"></span><span class="pm-dw-amt"></span><span class="pm-dw-bg2x" style="display:none">2×</span><span class="pm-dw-time"></span></div><div class="pm-dw-bullseye">🎯</div>';
  layer.querySelector('.pm-dw-pins').appendChild(pin);

  var edge = document.createElement('div');
  edge.className = 'pm-dw-edge';
  edge.innerHTML = '<span>🎯</span><span class="pm-dw-eamt"></span><span class="pm-dw-ename"></span><span class="pm-dw-arrow">➤</span>';
  layer.querySelector('.pm-dw-edges').appendChild(edge);

  PMD.diaWellsNodePool[key] = { grp: grp, polyGlow: polyGlow, poly: poly, beam: beam, ring: ring, pin: pin, edge: edge };
  return PMD.diaWellsNodePool[key];
};

PMD.renderDiaWellsFrame = function () {
  if (!PMD.diaWellsRadarActive) { PMD.diaWellsRaf = null; return; }
  var items = PMD.diaWellsItems;
  if (!items || items.length === 0) { PMD.stopDiaWellsRadar(); return; }

  var layer = PMD.ensureDiaWellsLayer();
  var canvas = document.querySelector('#openfl-content canvas');
  var rect = canvas ? canvas.getBoundingClientRect() : null;
  var mapOk = typeof PMD.isMainCityVisualActive === 'function' ? PMD.isMainCityVisualActive() : true;
  var scene = (rect && mapOk && !PMD.isGameModalOpen()) ? PMD.getActiveIsoScene() : null;
  var basis = (scene && typeof PMD.computeIsoBasis === 'function') ? PMD.computeIsoBasis(scene, rect) : null;

  if (!basis) {
    layer.style.display = 'none';
    PMD.diaWellsRaf = requestAnimationFrame(PMD.renderDiaWellsFrame);
    return;
  }

  layer.style.display = 'block';
  layer.style.left = rect.left + 'px'; layer.style.top = rect.top + 'px';
  layer.style.width = rect.width + 'px'; layer.style.height = rect.height + 'px';

  var nowSec = PMD.getNowUnixSec(), activeKeys = {}, offIdx = 0;

  for (var i = 0; i < items.length; i++) {
    var it = items[i];
    activeKeys[String(it.id)] = 1;
    var nodes = PMD.getOrCreateDiaWellNodes(layer, it);
    var isReadyNow = it.isReady || (it.nextAt > 0 && it.nextAt <= nowSec);
    var remNow = isReadyNow ? 0 : (it.nextAt > nowSec ? (it.nextAt - nowSec) : it.remSec);
    var timeTxt = '• ' + (isReadyNow ? '✅ Hotovo' : ('⏳ ' + PMD.formatRemainingShort(remNow)));

    var p00 = basis.project(it.x, it.y), p10 = basis.project(it.x + it.width, it.y);
    var p11 = basis.project(it.x + it.width, it.y + it.length), p01 = basis.project(it.x, it.y + it.length);
    var pc = basis.project(it.x + it.width * 0.5, it.y + it.length * 0.5);
    var cx = pc.x, cy = pc.y;
    var bounds = PMD.getSafeEdgeBounds ? PMD.getSafeEdgeBounds(rect, offIdx) : { minX: 95, maxX: Math.max(110, rect.width - 135), minY: 78, maxY: Math.max(98, rect.height - 78), extraRect: null };
    var inView = isFinite(cx) && isFinite(cy) && cx >= 34 && cx <= rect.width - 54 && cy >= 52 && cy <= rect.height - 42;
    var covered = inView && PMD.isPointCoveredByExtra && PMD.isPointCoveredByExtra(cx, cy, bounds.extraRect);

    if (inView) {
      var pts = p00.x.toFixed(1) + ',' + p00.y.toFixed(1) + ' ' + p10.x.toFixed(1) + ',' + p10.y.toFixed(1) + ' ' +
                p11.x.toFixed(1) + ',' + p11.y.toFixed(1) + ' ' + p01.x.toFixed(1) + ',' + p01.y.toFixed(1);
      var polyH = Math.max(24, Math.abs(p11.y - p00.y));
      var pinY = cy - Math.min(52, Math.max(18, polyH * 0.36));
      var ringR = Math.max(13, Math.min(34, Math.hypot(p10.x - p01.x, p11.y - p00.y) * 0.22));
      var rSuffix = isReadyNow ? ' is-ready' : '';

      nodes.grp.style.display = '';
      nodes.polyGlow.setAttribute('class', 'pm-dw-poly-glow' + rSuffix);
      nodes.polyGlow.setAttribute('points', pts);
      nodes.poly.setAttribute('class', 'pm-dw-poly' + rSuffix);
      nodes.poly.setAttribute('points', pts);
      nodes.beam.setAttribute('class', 'pm-dw-beam' + rSuffix);
      nodes.beam.setAttribute('x1', cx.toFixed(1)); nodes.beam.setAttribute('y1', cy.toFixed(1));
      nodes.beam.setAttribute('x2', cx.toFixed(1)); nodes.beam.setAttribute('y2', pinY.toFixed(1));
      nodes.ring.setAttribute('cx', cx.toFixed(1)); nodes.ring.setAttribute('cy', cy.toFixed(1));
      nodes.ring.setAttribute('r', ringR.toFixed(1));

      nodes.pin.style.display = 'flex';
      nodes.pin.style.left = cx.toFixed(1) + 'px'; nodes.pin.style.top = pinY.toFixed(1) + 'px';
      nodes.pin.querySelector('.pm-dw-pill').className = 'pm-dw-pill' + rSuffix;
      var bnEl = nodes.pin.querySelector('.pm-dw-bname');
      if (bnEl.textContent !== it.name) bnEl.textContent = it.name;
      var amtEl = nodes.pin.querySelector('.pm-dw-amt'), amtTxt = '• 💎 +' + it.diamonds;
      if (amtEl.textContent !== amtTxt) amtEl.textContent = amtTxt;
      nodes.pin.querySelector('.pm-dw-bg2x').style.display = it.isBg2x ? '' : 'none';
      var tmEl = nodes.pin.querySelector('.pm-dw-time');
      if (tmEl.textContent !== timeTxt) tmEl.textContent = timeTxt;
    } else {
      nodes.grp.style.display = 'none';
      nodes.pin.style.display = 'none';
    }

    if (!inView || covered) {
      offIdx++;
      nodes.edge.style.display = 'inline-flex';
      nodes.edge.className = 'pm-dw-edge' + (isReadyNow ? ' is-ready' : '');
      var cbx = (bounds.minX + bounds.maxX) * 0.5, cby = (bounds.minY + bounds.maxY) * 0.5;
      var dx = cx - cbx, dy = cy - cby, ang = Math.atan2(dy, dx) * 180 / Math.PI;
      var halfW = (bounds.maxX - bounds.minX) * 0.5, halfH = (bounds.maxY - bounds.minY) * 0.5;
      var k = Math.min(1, Math.abs(dx) > 0.001 ? halfW / Math.abs(dx) : 9999, Math.abs(dy) > 0.001 ? halfH / Math.abs(dy) : 9999);
      nodes.edge.style.left = (cbx + dx * k).toFixed(1) + 'px';
      nodes.edge.style.top = (cby + dy * k).toFixed(1) + 'px';
      nodes.edge.querySelector('.pm-dw-eamt').textContent = '💎 +' + it.diamonds;
      nodes.edge.querySelector('.pm-dw-ename').textContent = it.name + (covered ? ' (pod oknem)' : '') + (isReadyNow ? ' ✅' : '');
      nodes.edge.querySelector('.pm-dw-arrow').style.transform = 'rotate(' + ang.toFixed(1) + 'deg)';
    } else {
      nodes.edge.style.display = 'none';
    }
  }

  var poolKeys = Object.keys(PMD.diaWellsNodePool);
  for (var p = 0; p < poolKeys.length; p++) {
    if (!activeKeys[poolKeys[p]]) {
      var stale = PMD.diaWellsNodePool[poolKeys[p]];
      stale.grp.remove(); stale.pin.remove(); stale.edge.remove();
      delete PMD.diaWellsNodePool[poolKeys[p]];
    }
  }

  PMD.diaWellsRaf = requestAnimationFrame(PMD.renderDiaWellsFrame);
};

PMD.toggleDiaWellsRadar = function () {
  if (PMD.diaWellsRadarActive) {
    PMD.stopDiaWellsRadar();
    return;
  }
  PMD.diaWellsItems = PMD.getDiamondProducingBuildings();
  if (PMD.diaWellsItems.length === 0) {
    PMD.updateDiaWellsHudCounter();
    if (globalThis.FH && FH.HTML && typeof FH.HTML.ShowToastMsg === 'function') {
      FH.HTML.ShowToastMsg({
        head: '💎 Studánky a budovy s diamanty',
        text: 'V tomto městě teď žádná studánka, fontána ani jiná budova nemá v běžící či hotové výrobě diamanty.',
        type: 'info',
        hideAfter: 3200
      });
    }
    return;
  }
  PMD.diaWellsRadarActive = true;
  PMD.updateDiaWellsHudCounter();
  if (!PMD.diaWellsRaf) {
    PMD.diaWellsRaf = requestAnimationFrame(PMD.renderDiaWellsFrame);
  }
};

PMD.registerDiaWellsMenuButton = function () {
  if (PMD.diaWellsMenuHooked) return true;
  if (!globalThis.FH || !FH.menu || !globalThis.jQuery) return false;

  var prevBuild = FH.menu.BuildItemsData;
  FH.menu.BuildItemsData = function () {
    var list = typeof prevBuild === 'function' ? prevBuild.apply(this, arguments) : [];
    if (!list.some(function (x) { return x && x.id === 'pmDiaWells'; })) {
      list.push({
        id: 'pmDiaWells',
        title: 'Studánky a budovy s diamanty (Radar)',
        description: 'Zobrazí přímo v živém městě terčem 🎯 studánky, fontány a další budovy, kde v aktuálním cyklu padnou diamanty (i před dokončením výroby).'
      });
    }
    return list;
  };
  FH.menu.ItemsData = FH.menu.BuildItemsData();

  FH.menu.pmDiaWells_Btn = function () {
    var btn = FH.menu.MakeButton('pmDiaWells');
    var $icon = $('<span class="pm-dw-btn-icon" />').on('click', function () { PMD.toggleDiaWellsRadar(); });
    btn.append($icon, $('<span id="pm-diawells-counter" class="hud-counter" style="display:none">0</span>'));
    setTimeout(function () { PMD.updateDiaWellsHudCounter(); }, 0);
    return btn;
  };

  var hiddenRaw = (FH.Storage && typeof FH.Storage.getItem === 'function') ? FH.Storage.getItem('MenuHiddenItems') : null;
  var hiddenArr = [];
  if (hiddenRaw) { try { hiddenArr = JSON.parse(hiddenRaw) || []; } catch (e) { hiddenArr = []; } }

  if (Array.isArray(FH.menu.Items) && FH.menu.Items.indexOf('pmDiaWells') === -1 && hiddenArr.indexOf('pmDiaWells') === -1) {
    var ascIdx = FH.menu.Items.indexOf('pmAscended'), diaIdx = FH.menu.Items.indexOf('pmDiamonds');
    var insAt = ascIdx !== -1 ? (ascIdx + 1) : (diaIdx !== -1 ? (diaIdx + 1) : 0);
    FH.menu.Items.splice(insAt, 0, 'pmDiaWells');
  }

  window.addEventListener('forgehammer#menu_loaded', function () { PMD.updateDiaWellsHudCounter(); });
  window.addEventListener('forgehammer#StartUpDone', function () { PMD.updateDiaWellsHudCounter(); });
  window.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && PMD.diaWellsRadarActive && !PMD.cityTarget) PMD.stopDiaWellsRadar();
  }, true);

  if (($('#forgehammer-hud-slider').length > 0 || $('#menu_boxBody').length > 0) && $('#pmDiaWells-Btn').length === 0) {
    if (hiddenArr.indexOf('pmDiaWells') === -1 && typeof FH.menu.SwitchMenu === 'function') {
      FH.menu.SwitchMenu((FH.Main && FH.Main.SelectedMenu) ? FH.Main.SelectedMenu : (FH.menu.selectedMenu || 'RightBar'));
    }
  }

  PMD.diaWellsMenuHooked = true;
  PMD.updateDiaWellsHudCounter();
  return true;
};

PMD.bootDiaWellsRadar = function () {
  PMD.injectDiaWellsStyles();
  if (!PMD.registerDiaWellsMenuButton()) {
    var tries = 0, t = setInterval(function () {
      tries++;
      if (PMD.registerDiaWellsMenuButton() || tries > 80) clearInterval(t);
    }, 250);
  }
  setTimeout(function () { PMD.updateDiaWellsHudCounter(); }, 2500);
  setInterval(function () {
    PMD.updateDiaWellsHudCounter();
    if (PMD.diaWellsRadarActive) PMD.refreshDiaWellsRadarData();
  }, 15000);
};

PMD.bootDiaWellsRadar();
