// STAVITEL_JS_APP: PmDiamanty
// STAVITEL_JS_OUT: pm-diamanty.js

var PMD = globalThis.__PM_DIAMANTY_NS__ || (globalThis.__PM_DIAMANTY_NS__ = {});

PMD.RC_BRIDGE_URL = 'http://127.0.0.1:17580/api/rc_step';
PMD.rcBridgeReady = false;
PMD.rcMouse = { cx: null, cy: null, ts: 0 };
PMD.rcAutoBusy = false;
PMD.rcAutoAbortFlag = false;
PMD.rcLastAutoKey = '';
PMD.rcAutoPlaceStatusText = '';
PMD.rcMouseEventsBound = false;

PMD.getRcViewportOrigin = function () {
  var canvas = document.querySelector('#openfl-content canvas');
  var rect = canvas ? canvas.getBoundingClientRect() : null;
  var innerW = window.innerWidth || 1920, innerH = window.innerHeight || 945;
  var outerW = window.outerWidth || innerW, outerH = window.outerHeight || 1032;
  var wDiff = Math.max(0, outerW - innerW);
  var bLeft = wDiff <= 24 ? Math.round(wDiff / 2) : 0;
  var bBot = wDiff <= 24 ? Math.round(wDiff / 2) : 0;
  var chromeTop = Math.max(0, outerH - innerH - bBot);
  return {
    originScreenX: (window.screenX || 0) + bLeft,
    originScreenY: (window.screenY || 0) + chromeTop,
    rect: rect,
    dpr: Number(window.devicePixelRatio) || 1
  };
};

PMD.sendRcBridgeStep = async function (payload) {
  var vp = PMD.getRcViewportOrigin();
  var body = Object.assign({
    dpr: vp.dpr,
    originScreenX: vp.originScreenX,
    originScreenY: vp.originScreenY,
    mouseClientX: PMD.rcMouse.cx,
    mouseClientY: PMD.rcMouse.cy,
    anchorFreshMs: PMD.rcMouse.ts ? (Date.now() - PMD.rcMouse.ts) : 99999
  }, payload || {});

  try {
    var ctrl = typeof AbortController === 'function' ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 3500) : null;
    var resp = await fetch(PMD.RC_BRIDGE_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: ctrl ? ctrl.signal : undefined
    });
    if (timer) clearTimeout(timer);
    if (resp && resp.ok) {
      var json = await resp.json();
      if (json && json.ok) PMD.rcBridgeReady = true;
      return json || { ok: false, reason: 'empty' };
    }
  } catch (e) {}

  try {
    var b64 = btoa(unescape(encodeURIComponent(JSON.stringify(body)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    var r2 = await fetch(PMD.RC_BRIDGE_URL + '?d=' + encodeURIComponent(b64));
    if (r2 && r2.ok) {
      var j2 = await r2.json();
      if (j2 && j2.ok) PMD.rcBridgeReady = true;
      return j2 || { ok: false, reason: 'empty' };
    }
  } catch (e2) {}

  PMD.rcBridgeReady = false;
  return { ok: false, reason: 'bridge_unreachable' };
};

PMD.probeRcDispecerBridge = async function () {
  var res = await PMD.sendRcBridgeStep({ op: 'ping' });
  PMD.rcBridgeReady = Boolean(res && res.ok);
  if (document.getElementById('PmRcLegoBox') && typeof PMD.renderRcLegoBoxBody === 'function') {
    PMD.renderRcLegoBoxBody();
  }
  return PMD.rcBridgeReady;
};

PMD.abortRcAutoPlace = function () {
  PMD.rcAutoAbortFlag = true;
  PMD.rcAutoPlaceStatusText = '';
};

PMD.onRcAutoPlaceToggledOn = async function () {
  PMD.rcAutoAbortFlag = false;
  PMD.rcLastAutoKey = '';
  var ok = await PMD.probeRcDispecerBridge();
  if (!ok) {
    PMD.rcViewOpts.autoPlace = false;
    PMD.renderRcLegoBoxBody();
    if (globalThis.FH && FH.HTML && typeof FH.HTML.ShowToastMsg === 'function') {
      FH.HTML.ShowToastMsg({ head: '⚠️ Dispečer neběží', text: 'Spusť nejprve aplikaci PmCbDispecer ve Windows (port 17580), aby mohla ovládat Win32 myš.', type: 'warning', hideAfter: 4500 });
    }
  }
};

PMD.computeRcSafeCanvasPoint = function (rect) {
  var minX = 275, maxX = Math.max(320, rect.width - 90);
  var minY = 95, maxY = Math.max(150, rect.height - 80);
  var box = document.getElementById('PmRcLegoBox');
  if (box && box.style.display !== 'none' && typeof box.getBoundingClientRect === 'function') {
    var br = box.getBoundingClientRect();
    if (br.width > 40 && br.height > 40) {
      var bx1 = br.left - rect.left, bx2 = br.right - rect.left;
      if (bx1 > rect.width * 0.45) maxX = Math.max(minX + 80, Math.min(maxX, bx1 - 30));
      else if (bx2 < rect.width * 0.55) minX = Math.min(maxX - 80, Math.max(minX, bx2 + 30));
    }
  }
  return { minX: minX, maxX: maxX, minY: minY, maxY: maxY, cx: (minX + maxX) * 0.5, cy: (minY + maxY) * 0.5 };
};

PMD.panRcTileIntoSafeView = async function (tx, ty, sessionId, firstDelayMs) {
  for (var stroke = 0; stroke < 4; stroke++) {
    if (PMD.rcAutoAbortFlag || !PMD.isReconstructionModeActive() || !PMD.rcLegoEnabled) return false;
    var canvas = document.querySelector('#openfl-content canvas');
    var rect = canvas ? canvas.getBoundingClientRect() : null;
    var scene = rect ? PMD.getActiveIsoScene() : null;
    var basis = scene ? PMD.computeIsoBasis(scene, rect) : null;
    if (!basis || !rect) return false;

    var pt = basis.project(tx, ty);
    if (!PMD.isRcPointOccluded(pt.x, pt.y, rect)) return true;

    var safe = PMD.computeRcSafeCanvasPoint(rect);
    var needDx = safe.cx - pt.x, needDy = safe.cy - pt.y;
    var maxSpanX = Math.max(90, (safe.maxX - safe.minX) * 0.42);
    var maxSpanY = Math.max(75, (safe.maxY - safe.minY) * 0.42);
    var scale = Math.min(1, maxSpanX / Math.max(1, Math.abs(needDx) * 0.5), maxSpanY / Math.max(1, Math.abs(needDy) * 0.5));
    var dragDx = needDx * scale, dragDy = needDy * scale;
    if (Math.hypot(dragDx, dragDy) < 28) return true;

    var x1 = rect.left + safe.cx - dragDx * 0.5, y1 = rect.top + safe.cy - dragDy * 0.5;
    var x2 = rect.left + safe.cx + dragDx * 0.5, y2 = rect.top + safe.cy + dragDy * 0.5;

    var res = await PMD.sendRcBridgeStep({
      op: 'pan', sessionId: sessionId,
      delayMs: (stroke === 0) ? firstDelayMs : 45,
      x1: x1, y1: y1, x2: x2, y2: y2
    });
    if (!res || !res.ok) return false;
    await new Promise(function (r) { setTimeout(r, 70); });
  }
  return true;
};

PMD.runRcAutoPlaceEntity = async function (initialHeld) {
  if (PMD.rcAutoBusy || !initialHeld || initialHeld.isStreet) return;
  var ev = PMD.rcEval || PMD.evaluateRcLegoState();
  if (!ev) return;
  var slots = ev.unplacedByMeta[initialHeld.metaId] || [];
  if (slots.length === 0) return;

  PMD.rcAutoBusy = true;
  PMD.rcAutoAbortFlag = false;
  var sessionId = 'rc_' + initialHeld.entityId + '_' + Date.now();

  try {
    var canvas = document.querySelector('#openfl-content canvas');
    var rect = canvas ? canvas.getBoundingClientRect() : null;
    var scene = rect ? PMD.getActiveIsoScene() : null;
    var basis = scene ? PMD.computeIsoBasis(scene, rect) : null;
    if (!basis || !rect) return;

    var safe = PMD.computeRcSafeCanvasPoint(rect);
    var chosen = slots[0], bestScore = Infinity;
    for (var i = 0; i < slots.length; i++) {
      var p = basis.project(slots[i].x + slots[i].width * 0.5, slots[i].y + slots[i].length * 0.5);
      var occ = PMD.isRcPointOccluded(p.x, p.y, rect);
      var score = Math.hypot(p.x - safe.cx, p.y - safe.cy) + (occ ? 5000 : 0);
      if (score < bestScore) { bestScore = score; chosen = slots[i]; }
    }

    PMD.rcAutoPlaceStatusText = 'Pokládám ' + chosen.name + ' na [' + chosen.x + ', ' + chosen.y + ']…';
    PMD.updateRcHeldBanner(initialHeld);

    var reactionMs = 265 + Math.floor(Math.random() * 165);
    var midTx = chosen.x + chosen.width * 0.5, midTy = chosen.y + chosen.length * 0.5;
    var firstPt = basis.project(midTx, midTy);
    var didPan = false;

    if (PMD.isRcPointOccluded(firstPt.x, firstPt.y, rect)) {
      didPan = true;
      var panOk = await PMD.panRcTileIntoSafeView(midTx, midTy, sessionId, reactionMs);
      if (!panOk) return;
    }

    var stillHeld = PMD.getRcHeldEntity();
    if (!stillHeld || stillHeld.entityId !== initialHeld.entityId || PMD.rcAutoAbortFlag || !PMD.rcViewOpts.autoPlace) return;

    rect = canvas.getBoundingClientRect();
    scene = PMD.getActiveIsoScene();
    basis = scene ? PMD.computeIsoBasis(scene, rect) : null;
    if (!basis) return;

    var aimPt = basis.project(midTx, midTy);
    var curAimX = rect.left + aimPt.x, curAimY = rect.top + aimPt.y;
    var mvRes = await PMD.sendRcBridgeStep({
      op: 'move', sessionId: sessionId, fine: false,
      delayMs: didPan ? 55 : reactionMs,
      tx: curAimX, ty: curAimY
    });
    if (!mvRes || !mvRes.ok) return;

    for (var nudge = 0; nudge < 3; nudge++) {
      await new Promise(function (r) { setTimeout(r, 42); });
      var hNow = PMD.getRcHeldEntity();
      if (!hNow || hNow.entityId !== initialHeld.entityId || PMD.rcAutoAbortFlag || !PMD.rcViewOpts.autoPlace) return;
      if (hNow.tileX === chosen.x && hNow.tileY === chosen.y) {
        await PMD.sendRcBridgeStep({ op: 'click', sessionId: sessionId });
        return;
      }
      if (hNow.tileX === null || hNow.tileY === null || nudge === 2) break;
      rect = canvas.getBoundingClientRect();
      scene = PMD.getActiveIsoScene();
      basis = scene ? PMD.computeIsoBasis(scene, rect) : null;
      if (!basis) return;
      var dtx = chosen.x - hNow.tileX, dty = chosen.y - hNow.tileY;
      curAimX += dtx * basis.ux + dty * basis.vx;
      curAimY += dtx * basis.uy + dty * basis.vy;
      var nRes = await PMD.sendRcBridgeStep({ op: 'move', sessionId: sessionId, fine: true, delayMs: 35, tx: curAimX, ty: curAimY });
      if (!nRes || !nRes.ok) return;
    }
  } finally {
    PMD.rcAutoPlaceStatusText = '';
    PMD.rcAutoBusy = false;
  }
};

PMD.autoLayRcStreetRun = async function (runKey) {
  if (PMD.rcAutoBusy || !PMD.isReconstructionModeActive() || !PMD.rcLegoEnabled) return;
  var ev = PMD.rcEval || PMD.evaluateRcLegoState();
  if (!ev) return;
  var run = null;
  for (var i = 0; i < ev.streetRuns.length; i++) {
    if (ev.streetRuns[i].key === runKey) { run = ev.streetRuns[i]; break; }
  }
  if (!run) return;

  PMD.rcAutoBusy = true;
  PMD.rcAutoAbortFlag = false;
  var sessionId = 'rc_st_' + Date.now();
  try {
    PMD.rcAutoPlaceStatusText = 'Natahuji Pás #' + run.runNum + ' [' + run.startX + ',' + run.startY + '] ➔ [' + run.endX + ',' + run.endY + ']…';
    PMD.updateRcHeldBanner(null);

    if (!(await PMD.panRcTileIntoSafeView(run.startX + 0.5, run.startY + 0.5, sessionId, 220))) return;
    var canvas = document.querySelector('#openfl-content canvas');
    var rect = canvas.getBoundingClientRect();
    var basis = PMD.computeIsoBasis(PMD.getActiveIsoScene(), rect);
    if (!basis) return;
    var p1 = basis.project(run.startX + 0.5, run.startY + 0.5);
    var m1 = await PMD.sendRcBridgeStep({ op: 'move', sessionId: sessionId, delayMs: 80, tx: rect.left + p1.x, ty: rect.top + p1.y });
    if (!m1 || !m1.ok || PMD.rcAutoAbortFlag) return;
    var c1 = await PMD.sendRcBridgeStep({ op: 'click', sessionId: sessionId });
    if (!c1 || !c1.ok || run.count <= 1) return;

    if (!(await PMD.panRcTileIntoSafeView(run.endX + 0.5, run.endY + 0.5, sessionId, 140))) return;
    rect = canvas.getBoundingClientRect();
    basis = PMD.computeIsoBasis(PMD.getActiveIsoScene(), rect);
    if (!basis) return;
    var p2 = basis.project(run.endX + 0.5, run.endY + 0.5);
    var m2 = await PMD.sendRcBridgeStep({ op: 'move', sessionId: sessionId, delayMs: 90, tx: rect.left + p2.x, ty: rect.top + p2.y });
    if (!m2 || !m2.ok || PMD.rcAutoAbortFlag) return;
    await PMD.sendRcBridgeStep({ op: 'click', sessionId: sessionId });
  } finally {
    PMD.rcAutoPlaceStatusText = '';
    PMD.rcAutoBusy = false;
  }
};

PMD.checkRcAutoPlaceTick = function (held) {
  if (!held) { PMD.rcLastAutoKey = ''; return; }
  if (!PMD.rcViewOpts.autoPlace || PMD.rcAutoBusy || held.isStreet) return;
  var key = String(held.entityId);
  if (key === PMD.rcLastAutoKey) return;
  PMD.rcLastAutoKey = key;
  PMD.runRcAutoPlaceEntity(held);
};

PMD.bindRcMouseTracker = function () {
  if (PMD.rcMouseEventsBound) return;
  window.addEventListener('mousemove', function (e) {
    PMD.rcMouse.cx = e.clientX; PMD.rcMouse.cy = e.clientY; PMD.rcMouse.ts = Date.now();
  }, true);
  window.addEventListener('mousedown', function (e) {
    PMD.rcMouse.cx = e.clientX; PMD.rcMouse.cy = e.clientY; PMD.rcMouse.ts = Date.now();
    if (e.button === 2) { PMD.rcStreetDrag = null; PMD.abortRcAutoPlace(); return; }
    if (e.button !== 0 || !PMD.rcLegoEnabled || !PMD.isReconstructionModeActive()) return;
    if (e.target && e.target.closest && e.target.closest('.window-box, #hammerBar, #forgehammer-hud')) return;
    var ev = PMD.rcEval, t = PMD.rcLastMouseTile;
    if (!ev || !t || PMD.getRcHeldEntity()) return;
    if (PMD.rcStreetDrag) { PMD.rcStreetDrag = null; return; }
    for (var i = 0; i < ev.streetRuns.length; i++) {
      var r = ev.streetRuns[i];
      if (r.count <= 1) continue;
      if (t.tx === r.startX && t.ty === r.startY) {
        PMD.rcStreetDrag = { key: r.key, runNum: r.runNum, startX: r.startX, startY: r.startY, endX: r.endX, endY: r.endY, count: r.count };
        return;
      }
      if (t.tx === r.endX && t.ty === r.endY) {
        PMD.rcStreetDrag = { key: r.key, runNum: r.runNum, startX: r.endX, startY: r.endY, endX: r.startX, endY: r.startY, count: r.count };
        return;
      }
    }
  }, true);
  window.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { PMD.rcStreetDrag = null; PMD.abortRcAutoPlace(); }
  }, true);
  PMD.rcMouseEventsBound = true;
};

PMD.bindRcMouseTracker();
