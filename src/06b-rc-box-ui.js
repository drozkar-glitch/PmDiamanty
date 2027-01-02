// STAVITEL_JS_APP: PmDiamanty
// STAVITEL_JS_OUT: pm-diamanty.js

var PMD = globalThis.__PM_DIAMANTY_NS__ || (globalThis.__PM_DIAMANTY_NS__ = {});

PMD.rcBoxEventsBound = false;
PMD.rcLastHeldKey = '';

PMD.injectRcBoxStyles = function () {
  if (document.getElementById('pm-rc-box-styles')) return;
  var css = [
    '#PmRcLegoButton.active { background: linear-gradient(180deg, #b45309, #78350f) !important; color: #fef3c7 !important; box-shadow: inset 0 0 0 1px #fbbf24 !important; }',
    '#PmRcLegoBox { width: 390px; min-width: 320px; }',
    '#PmRcLegoBoxBody { padding: 8px 10px; color: #f1f5f9; font-size: 12px; display: flex; flex-direction: column; gap: 7px; max-height: 68vh; overflow: hidden; }',
    '.pm-rc-toolbar { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }',
    '.pm-rc-btn { background: linear-gradient(180deg, #334155, #1e293b); color: #f8fafc; border: 1px solid #64748b; border-radius: 5px; padding: 4px 9px; font-size: 11.5px; font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; gap: 5px; }',
    '.pm-rc-btn:hover { filter: brightness(1.12); border-color: #94a3b8; }',
    '.pm-rc-btn.is-gold { background: linear-gradient(180deg, #b45309, #78350f); border-color: #fbbf24; color: #fef3c7; }',
    '.pm-rc-btn.is-danger { background: linear-gradient(180deg, #7f1d1d, #450a0a); border-color: #f87171; color: #fee2e2; }',
    '.pm-rc-select, .pm-rc-search { background: rgba(15, 23, 42, 0.85); color: #f8fafc; border: 1px solid #475569; border-radius: 5px; padding: 4px 7px; font-size: 11.5px; }',
    '.pm-rc-search { width: 100%; box-sizing: border-box; }',
    '.pm-rc-progress-card { background: rgba(15, 23, 42, 0.72); border: 1px solid rgba(251, 191, 36, 0.35); border-radius: 7px; padding: 7px 9px; display: flex; flex-direction: column; gap: 5px; }',
    '.pm-rc-prog-top { display: flex; justify-content: space-between; align-items: center; gap: 6px; font-weight: 700; color: #fde68a; }',
    '.pm-rc-bar-bg { height: 7px; background: rgba(51, 65, 85, 0.85); border-radius: 999px; overflow: hidden; }',
    '.pm-rc-bar-fill { height: 100%; background: linear-gradient(90deg, #f59e0b, #10b981); transition: width 0.2s ease; }',
    '.pm-rc-stats-row { display: flex; flex-wrap: wrap; gap: 8px; font-size: 11.5px; color: #cbd5e1; }',
    '.pm-rc-held { border-radius: 7px; padding: 6px 9px; font-size: 12px; font-weight: 700; border: 1px solid #475569; background: rgba(30, 41, 59, 0.85); color: #e2e8f0; line-height: 1.35; }',
    '.pm-rc-held.is-holding { background: rgba(120, 53, 15, 0.75); border-color: #fbbf24; color: #fef3c7; }',
    '.pm-rc-held.is-exact { background: rgba(6, 95, 70, 0.88); border-color: #34d399; color: #ecfdf5; box-shadow: 0 0 10px rgba(16, 185, 129, 0.45); }',
    '.pm-rc-held.is-warn { background: rgba(127, 29, 29, 0.82); border-color: #f87171; color: #fee2e2; }',
    '.pm-rc-pills { display: flex; flex-wrap: wrap; gap: 5px; }',
    '.pm-rc-pill { background: rgba(30, 41, 59, 0.8); color: #cbd5e1; border: 1px solid #475569; border-radius: 999px; padding: 3px 9px; font-size: 11px; font-weight: 700; cursor: pointer; user-select: none; }',
    '.pm-rc-pill.is-on { background: rgba(14, 116, 144, 0.75); color: #e0f2fe; border-color: #38bdf8; }',
    '.pm-rc-misplaced { background: rgba(127, 29, 29, 0.55); border: 1px solid rgba(248, 113, 113, 0.6); border-radius: 6px; padding: 5px 8px; color: #fecaca; font-size: 11px; max-height: 62px; overflow-y: auto; }',
    '.pm-rc-list-wrap { flex: 1 1 auto; min-height: 120px; max-height: 310px; overflow-y: auto; border: 1px solid rgba(71, 85, 105, 0.7); border-radius: 6px; background: rgba(15, 23, 42, 0.55); }',
    '.pm-rc-table { width: 100%; border-collapse: collapse; font-size: 11.5px; }',
    '.pm-rc-table th { position: sticky; top: 0; background: #1e293b; color: #fde68a; text-align: left; padding: 5px 6px; font-size: 11px; border-bottom: 1px solid #475569; z-index: 1; }',
    '.pm-rc-table td { padding: 4px 6px; border-bottom: 1px solid rgba(51, 65, 85, 0.5); vertical-align: middle; }',
    '.pm-rc-row { cursor: pointer; }',
    '.pm-rc-row:hover { background: rgba(251, 191, 36, 0.14); }',
    '.pm-rc-row.is-selected { background: rgba(14, 165, 233, 0.25) !important; box-shadow: inset 3px 0 0 #38bdf8; }',
    '.pm-rc-page-tag { display: inline-block; background: rgba(51, 65, 85, 0.9); color: #fde68a; border: 1px solid rgba(251, 191, 36, 0.4); border-radius: 4px; padding: 1px 5px; font-size: 10.5px; font-weight: 700; white-space: nowrap; }',
    '.pm-rc-page-tag.is-p1 { background: rgba(6, 95, 70, 0.85); color: #a7f3d0; border-color: #34d399; }',
    '.pm-rc-empty { padding: 14px 10px; text-align: center; color: #cbd5e1; line-height: 1.45; }'
  ].join('\n');
  var st = document.createElement('style');
  st.id = 'pm-rc-box-styles';
  st.textContent = css;
  (document.head || document.documentElement).appendChild(st);
};

PMD.syncRcHammerBarButton = function () {
  if (!globalThis.FH || !FH.HammerBar) return;
  if (!PMD.isReconstructionModeActive()) {
    if (typeof FH.HammerBar.removeItem === 'function') FH.HammerBar.removeItem('PmRcLegoButton');
    return;
  }
  var isActive = Boolean(PMD.rcLegoEnabled && document.getElementById('PmRcLegoBox'));
  FH.HammerBar.setItem({
    id: 'PmRcLegoButton',
    maps: ['reconstruction'],
    title: 'Chytrý Lego naváděč přestavby města podle planner.json',
    content: '🏗️ Lego Plán',
    class: isActive ? 'clickable active' : 'clickable',
    onClick: function () { PMD.toggleRcLegoBox(); }
  });
};

PMD.openRcLegoBox = function () {
  if (!PMD.isReconstructionModeActive()) {
    PMD.exitReconstructionLegoMode();
    return false;
  }
  PMD.injectRcBoxStyles();
  if (typeof PMD.injectRcOverlayStyles === 'function') PMD.injectRcOverlayStyles();

  PMD.rcLegoEnabled = true;
  PMD.loadRcPlanFromStorage();
  PMD.evaluateRcLegoState();

  if (!document.getElementById('PmRcLegoBox')) {
    FH.HTML.Box({
      id: 'PmRcLegoBox',
      title: '🏗️ Lego přestavba města',
      auto_close: true,
      dragdrop: true,
      minimize: true,
      resize: true,
      active_maps: 'reconstruction'
    });
  }

  PMD.syncRcHammerBarButton();
  PMD.renderRcLegoBoxBody();
  PMD.refreshRcFhPlanDropdown();
  if (typeof PMD.startRcLegoOverlay === 'function') PMD.startRcLegoOverlay();
  return true;
};

PMD.closeRcLegoBox = function () {
  PMD.rcLegoEnabled = false;
  if (typeof PMD.stopRcLegoOverlay === 'function') PMD.stopRcLegoOverlay();
  if (document.getElementById('PmRcLegoBox')) {
    if (globalThis.FH && FH.HTML && typeof FH.HTML.CloseOpenBox === 'function') FH.HTML.CloseOpenBox('PmRcLegoBox');
    else document.getElementById('PmRcLegoBox').remove();
  }
  PMD.syncRcHammerBarButton();
};

PMD.toggleRcLegoBox = function () {
  if (!PMD.isReconstructionModeActive()) {
    PMD.exitReconstructionLegoMode();
    return false;
  }
  if (PMD.rcLegoEnabled && document.getElementById('PmRcLegoBox')) {
    PMD.closeRcLegoBox();
    return false;
  }
  return PMD.openRcLegoBox();
};

PMD.refreshRcFhPlanDropdown = function () {
  if (!globalThis.FH || !FH.Main || typeof FH.Main.sendExtMessage !== 'function') return;
  FH.Main.sendExtMessage({ type: 'Planner.getPlanList' }).then(function (plans) {
    PMD.rcFhPlansCache = Array.isArray(plans) ? plans : [];
    var sel = document.getElementById('pm-rc-fhplan-select');
    if (!sel) return;
    if (PMD.rcFhPlansCache.length === 0) {
      sel.style.display = 'none';
      return;
    }
    var esc = PMD.escapeHtml || function (v) { return String(v || '').replace(/[&<>"']/g, ''); };
    var opts = ['<option value="">📥 Nebo plán z Hammeru…</option>'];
    for (var i = 0; i < PMD.rcFhPlansCache.length; i++) {
      var p = PMD.rcFhPlansCache[i];
      opts.push('<option value="' + esc(p.id) + '">' + esc(p.name || ('Plán #' + p.id)) + '</option>');
    }
    sel.innerHTML = opts.join('');
    sel.style.display = '';
  }).catch(function () {});
};

PMD.buildRcHeldBannerInfo = function (held) {
  if (!PMD.rcPlan || !PMD.rcEval) {
    return { cls: '', html: '📂 Nahraj soubor <b>planner.json</b> tlačítkem výše (nebo ho sem přetáhni myší).' };
  }
  var esc = PMD.escapeHtml || function (v) { return String(v || ''); };
  var ev = PMD.rcEval;

  if (held) {
    var slots = ev.unplacedByMeta[held.metaId] || [];
    if (slots.length === 0) {
      return {
        cls: 'is-warn',
        html: '⚠️ Držíš <b>' + esc(held.name) + '</b> — v plánu už pro tuto budovu není žádné volné místo (ulož ji do skladu)!'
      };
    }
    var exact = false;
    for (var i = 0; i < slots.length; i++) {
      if (held.tileX === slots[i].x && held.tileY === slots[i].y) { exact = true; break; }
    }
    if (exact) {
      return {
        cls: 'is-exact',
        html: '✅ <b>PŘESNĚ NA MÍSTĚ [' + held.tileX + ', ' + held.tileY + ']</b> — KLIKNI PRO POLOŽENÍ! (' + esc(held.name) + ', zbývá ' + slots.length + '×)'
      };
    }
    var first = slots[0];
    return {
      cls: 'is-holding',
      html: '🖐️ Držíš: <b>' + esc(held.name) + '</b> (' + held.length + '×' + held.width + ') • zbývá <b>' + slots.length + '×</b> — táhni do terče 🎯 [' + first.x + ', ' + first.y + ']'
    };
  }

  if (ev.remainingBuildings === 0 && ev.remainingStreets === 0 && ev.misplaced.length === 0) {
    return { cls: 'is-exact', html: '🎉 <b>Celé město je 100% poskládané podle plánu!</b> Zkontroluj a vlevo potvrď změny.' };
  }
  if (PMD.rcSelectedMetaId && ev.unplacedByMeta[PMD.rcSelectedMetaId]) {
    var selList = ev.unplacedByMeta[PMD.rcSelectedMetaId];
    return {
      cls: 'is-holding',
      html: '🎯 Vybráno: <b>' + esc(selList[0].name) + '</b> (zbývá ' + selList.length + '×) — vezmi ji vlevo tlačítkem <b>[Stavba]</b>.'
    };
  }
  return {
    cls: '',
    html: '💡 Klikni vlevo v <b>Nabídce rekonstrukce</b> na <b>[Stavba]</b> u libovolné budovy — na mapě se okamžitě rozsvítí její přesné místo 🎯.'
  };
};

PMD.updateRcHeldBanner = function (held) {
  var key = held ? (held.metaId + '|' + held.tileX + '|' + held.tileY) : ('none|' + PMD.rcSelectedMetaId + '|' + (PMD.rcPlan ? '1' : '0'));
  if (key === PMD.rcLastHeldKey) return;
  PMD.rcLastHeldKey = key;
  var el = document.getElementById('pm-rc-held-banner');
  if (!el) return;
  var info = PMD.buildRcHeldBannerInfo(held);
  el.className = 'pm-rc-held' + (info.cls ? (' ' + info.cls) : '');
  el.innerHTML = info.html;
};

PMD.renderRcLegoBoxBody = function () {
  var body = document.getElementById('PmRcLegoBoxBody');
  if (!body) return;
  var esc = PMD.escapeHtml || function (v) {
    return String(v === null || v === undefined ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  };

  var prevWrap = body.querySelector('.pm-rc-list-wrap');
  var prevScroll = prevWrap ? prevWrap.scrollTop : 0;
  var hadSearchFocus = (document.activeElement && document.activeElement.id === 'pm-rc-search-input');
  var selStart = hadSearchFocus ? document.activeElement.selectionStart : 0;

  var ev = PMD.rcEval || PMD.evaluateRcLegoState();
  var html = [];

  html.push('<div class="pm-rc-toolbar">');
  html.push('<label class="pm-rc-btn is-gold">📂 Načíst planner.json<input type="file" id="pm-rc-file-input" accept=".json,application/json" style="display:none" /></label>');
  html.push('<select id="pm-rc-fhplan-select" class="pm-rc-select" style="display:none"></select>');
  if (PMD.rcPlan) {
    html.push('<button type="button" id="pm-rc-clear-btn" class="pm-rc-btn is-danger" title="Odebrat načtený plán">🗑️ Smazat</button>');
  }
  html.push('</div>');

  var heldNow = (typeof PMD.getRcHeldEntity === 'function') ? PMD.getRcHeldEntity() : null;
  var banner = PMD.buildRcHeldBannerInfo(heldNow);
  PMD.rcLastHeldKey = '';
  html.push('<div id="pm-rc-held-banner" class="pm-rc-held' + (banner.cls ? (' ' + banner.cls) : '') + '">' + banner.html + '</div>');

  if (!PMD.rcPlan || !ev) {
    html.push('<div class="pm-rc-empty">Nemáš načtený žádný plán přestavby.<br>Klikni na <b>📂 Načíst planner.json</b> a vyber exportovaný <code>.json</code> z plánovače města.</div>');
    body.innerHTML = html.join('');
    PMD.refreshRcFhPlanDropdown();
    return;
  }

  var totalAll = Math.max(1, ev.totalBuildings + ev.totalStreets);
  var doneAll = ev.placedBuildings + ev.placedStreets;
  var pct = Math.min(100, Math.round((doneAll * 100) / totalAll));

  html.push('<div class="pm-rc-progress-card">');
  html.push('<div class="pm-rc-prog-top"><span>📋 ' + esc(PMD.rcPlan.name) + '</span><span>' + pct + ' % (' + doneAll + ' / ' + (ev.totalBuildings + ev.totalStreets) + ')</span></div>');
  html.push('<div class="pm-rc-bar-bg"><div class="pm-rc-bar-fill" style="width:' + pct + '%"></div></div>');
  html.push('<div class="pm-rc-stats-row">');
  html.push('<span>🏛️ Budovy: <b>' + ev.placedBuildings + '/' + ev.totalBuildings + '</b> (zbývá ' + ev.remainingBuildings + ')</span>');
  html.push('<span>🛣️ Cesty: <b>' + ev.placedStreets + '/' + ev.totalStreets + '</b> (' + ev.streetRuns.length + ' pásů)</span>');
  if (ev.misplaced.length > 0) html.push('<span style="color:#fca5a5">⚠️ Mimo plán: <b>' + ev.misplaced.length + '</b></span>');
  html.push('</div></div>');

  html.push('<div class="pm-rc-pills">');
  html.push('<span class="pm-rc-pill' + (PMD.rcViewOpts.autoNext ? ' is-on' : '') + '" data-rc-opt="autoNext" title="Když nic nedržíš na myši, ukazuje terč pro první budovu ze seznamu">🎯 Auto-další</span>');
  html.push('<span class="pm-rc-pill' + (PMD.rcViewOpts.showStreets ? ' is-on' : '') + '" data-rc-opt="showStreets" title="Trvale zvýraznit rovné pásy zbývajících cest (' + ev.streetRuns.length + '×)">🛣️ Pásy cest (' + ev.streetRuns.length + ')</span>');
  html.push('<span class="pm-rc-pill' + (PMD.rcViewOpts.showGhosts ? ' is-on' : '') + '" data-rc-opt="showGhosts" title="Jemně vykreslit půdorysy všech zbývajících budov na mapě">👻 Obrysy všech</span>');
  html.push('</div>');

  if (ev.misplaced.length > 0) {
    var misNames = [];
    for (var m = 0; m < Math.min(5, ev.misplaced.length); m++) {
      var ms = ev.misplaced[m];
      misNames.push(esc(ms.name) + ' [' + ms.x + ',' + ms.y + ']');
    }
    html.push('<div class="pm-rc-misplaced">⚠️ <b>Stojí mimo plán (' + ev.misplaced.length + '× — ulož nebo přesuň):</b> ' + misNames.join(', ') + (ev.misplaced.length > 5 ? '…' : '') + '</div>');
  }

  html.push('<input type="text" id="pm-rc-search-input" class="pm-rc-search" placeholder="🔍 Hledat zbývající budovu nebo rozměr (např. 4x6)…" value="' + esc(PMD.rcViewOpts.search) + '" />');

  var q = String(PMD.rcViewOpts.search || '').trim().toLowerCase();
  var rows = [];
  for (var g = 0; g < ev.remainingGroups.length; g++) {
    var grp = ev.remainingGroups[g];
    var sizeStr = grp.width + 'x' + grp.length;
    var sizeAlt = grp.length + 'x' + grp.width;
    if (q && grp.name.toLowerCase().indexOf(q) === -1 && sizeStr.indexOf(q) === -1 && sizeAlt.indexOf(q) === -1) continue;

    var loc = grp.menuLoc;
    var locHtml = loc.page
      ? ('<span class="pm-rc-page-tag' + (loc.page === 1 ? ' is-p1' : '') + '" title="' + esc(loc.tabLabel) + ' — strana ' + loc.page + ', pozice ' + loc.slot + '">' + esc(loc.tabLabel.split(' ')[0]) + ' str.' + loc.page + ' #' + loc.slot + '</span>')
      : ('<span class="pm-rc-page-tag">' + (grp.storedInInv > 0 ? ('Sklad ' + grp.storedInInv + '×') : 'Na mapě / chybí') + '</span>');

    var isSel = (PMD.rcSelectedMetaId === grp.metaId);
    rows.push(
      '<tr class="pm-rc-row' + (isSel ? ' is-selected' : '') + '" data-rc-meta="' + esc(grp.metaId) + '">' +
      '<td><b>' + esc(grp.name) + '</b></td>' +
      '<td style="white-space:nowrap;text-align:center"><b>' + grp.remaining + '×</b></td>' +
      '<td style="white-space:nowrap;color:#cbd5e1">' + grp.length + '×' + grp.width + '</td>' +
      '<td style="text-align:right">' + locHtml + '</td>' +
      '</tr>'
    );
  }

  html.push('<div class="pm-rc-list-wrap">');
  if (rows.length > 0) {
    html.push('<table class="pm-rc-table"><thead><tr><th>Zbývající budova</th><th style="text-align:center">Kusů</th><th>Rozměr</th><th style="text-align:right">V nabídce</th></tr></thead><tbody>');
    html.push(rows.join(''));
    html.push('</tbody></table>');
  } else {
    html.push('<div class="pm-rc-empty">' + (ev.remainingBuildings === 0 ? '✅ Všechny budovy (mimo cest) jsou umístěné!' : 'Žádná budova neodpovídá filtru.') + '</div>');
  }
  html.push('</div>');

  body.innerHTML = html.join('');
  var newWrap = body.querySelector('.pm-rc-list-wrap');
  if (newWrap && prevScroll > 0) newWrap.scrollTop = prevScroll;
  if (hadSearchFocus) {
    var inp = document.getElementById('pm-rc-search-input');
    if (inp) { inp.focus(); try { inp.setSelectionRange(selStart, selStart); } catch (e) {} }
  }
  PMD.refreshRcFhPlanDropdown();
};

PMD.handleRcFileObject = function (file) {
  if (!file || !PMD.isReconstructionModeActive()) return;
  var reader = new FileReader();
  reader.onload = function () {
    try {
      var parsed = JSON.parse(String(reader.result || ''));
      var cleanName = String(file.name || 'planner.json').replace(/\.json$/i, '');
      var res = PMD.parseRcPlannerJson(parsed, cleanName);
      if (!res.ok) {
        if (globalThis.FH && FH.HTML && typeof FH.HTML.ShowToastMsg === 'function') {
          FH.HTML.ShowToastMsg({ head: '⚠️ Chyba plánu', text: res.error, type: 'error', hideAfter: 4500 });
        }
        return;
      }
      PMD.rcSelectedMetaId = '';
      PMD.setRcPlan(res.plan, true);
      if (globalThis.FH && FH.HTML && typeof FH.HTML.ShowToastMsg === 'function') {
        FH.HTML.ShowToastMsg({ head: '🏗️ Plán načten', text: res.plan.name + ' (' + res.plan.entries.length + ' položek)', type: 'success', hideAfter: 3000 });
      }
    } catch (err) {
      if (globalThis.FH && FH.HTML && typeof FH.HTML.ShowToastMsg === 'function') {
        FH.HTML.ShowToastMsg({ head: '⚠️ Neplatný JSON', text: 'Soubor nelze přečíst jako JSON.', type: 'error', hideAfter: 4000 });
      }
    }
  };
  reader.readAsText(file, 'utf-8');
};

PMD.bindRcBoxEvents = function () {
  if (PMD.rcBoxEventsBound || !globalThis.jQuery) return false;

  $(document).on('change.pmRcLego', '#pm-rc-file-input', function () {
    var f = this.files && this.files[0];
    if (f) PMD.handleRcFileObject(f);
    this.value = '';
  });

  $(document).on('change.pmRcLego', '#pm-rc-fhplan-select', function () {
    var pid = $(this).val();
    var pname = $(this).find('option:selected').text();
    if (pid) PMD.loadRcPlanFromFhDb(pid, pname);
  });

  $(document).on('click.pmRcLego', '#pm-rc-clear-btn', function () {
    PMD.clearRcPlan();
  });

  $(document).on('click.pmRcLego', '#PmRcLegoBox .pm-rc-pill[data-rc-opt]', function () {
    var opt = $(this).attr('data-rc-opt');
    if (opt && Object.prototype.hasOwnProperty.call(PMD.rcViewOpts, opt)) {
      PMD.rcViewOpts[opt] = !PMD.rcViewOpts[opt];
      PMD.renderRcLegoBoxBody();
    }
  });

  $(document).on('input.pmRcLego', '#pm-rc-search-input', function () {
    PMD.rcViewOpts.search = $(this).val() || '';
    PMD.renderRcLegoBoxBody();
  });

  $(document).on('click.pmRcLego', '#PmRcLegoBox .pm-rc-row[data-rc-meta]', function () {
    var mid = $(this).attr('data-rc-meta') || '';
    PMD.rcSelectedMetaId = (PMD.rcSelectedMetaId === mid) ? '' : mid;
    PMD.renderRcLegoBoxBody();
  });

  $(document).on('dragover.pmRcLego', '#PmRcLegoBox', function (e) {
    e.preventDefault();
  });

  $(document).on('drop.pmRcLego', '#PmRcLegoBox', function (e) {
    e.preventDefault();
    var dt = e.originalEvent && e.originalEvent.dataTransfer;
    if (dt && dt.files && dt.files[0]) PMD.handleRcFileObject(dt.files[0]);
  });

  $(document).on('click.pmRcLego', '#PmRcLegoBox .window-close', function () {
    PMD.rcLegoEnabled = false;
    if (typeof PMD.stopRcLegoOverlay === 'function') PMD.stopRcLegoOverlay();
    setTimeout(function () { PMD.syncRcHammerBarButton(); }, 250);
  });

  PMD.rcBoxEventsBound = true;
  return true;
};
