// STAVITEL_JS_APP: PmDiamanty
// STAVITEL_JS_OUT: pm-diamanty.js

var PMD = globalThis.__PM_DIAMANTY_NS__ || (globalThis.__PM_DIAMANTY_NS__ = {});

PMD.rowLimit = 300;
PMD.editingCatTxId = null;

PMD.escHtml = function (val) {
  if (val === null || val === undefined) return '';
  return String(val)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
};

PMD.toggleBox = function () {
  if (!globalThis.jQuery) return;
  if ($('#PmDiamondsBox').length > 0) {
    if (globalThis.FH && FH.HTML && typeof FH.HTML.CloseOpenBox === 'function') FH.HTML.CloseOpenBox('PmDiamondsBox');
    else $('#PmDiamondsBox').remove();
    return;
  }
  PMD.openBox();
};

PMD.openBox = function () {
  if (!globalThis.FH || !FH.HTML || typeof FH.HTML.Box !== 'function') return;
  PMD.rowLimit = 300;
  PMD.editingCatTxId = null;
  if (!PMD.uiState.dateFrom) PMD.uiState.dateFrom = PMD.toDateInputStr(Date.now() - 10 * 86400000);
  if (!PMD.uiState.dateTo) PMD.uiState.dateTo = PMD.toDateInputStr(Date.now());
  if ($('#PmDiamondsBox').length < 1) {
    FH.HTML.Box({
      id: 'PmDiamondsBox',
      title: 'PM Diamanty — Společná pokladna účtu',
      auto_close: true,
      dragdrop: true,
      saveCords: true
    });
  }
  PMD.buildBoxSkeleton();
  PMD.renderDynamicSections();
};

PMD.refreshBoxIfOpen = function () {
  if (!globalThis.jQuery || $('#PmDiamondsBoxBody').length === 0) return;
  PMD.syncWorldSelectOptions();
  PMD.renderDynamicSections();
};

PMD.getAllSelectableWorlds = function () {
  var setObj = {}, cur = PMD.getCurrentWorld();
  if (cur) setObj[cur] = true;
  var known = (PMD.ledger && Array.isArray(PMD.ledger.knownWorlds)) ? PMD.ledger.knownWorlds : [];
  for (var i = 0; i < known.length; i++) if (known[i]) setObj[known[i]] = true;
  var txs = (PMD.ledger && Array.isArray(PMD.ledger.transactions)) ? PMD.ledger.transactions : [];
  for (var j = 0; j < txs.length; j++) if (txs[j].world) setObj[txs[j].world] = true;
  return Object.keys(setObj).sort();
};

PMD.syncWorldSelectOptions = function () {
  var $sel = $('#pmd-world-select');
  if ($sel.length === 0) return;
  var worlds = PMD.getAllSelectableWorlds(), currentVal = PMD.uiState.world;
  var html = ['<option value="all">🌍 Všechny světy (' + worlds.length + ')</option>'];
  for (var i = 0; i < worlds.length; i++) {
    var w = worlds[i];
    var label = w === 'mobil' ? '📱 MOBIL (mimo prohlížeč)' : ('🌍 ' + w.toUpperCase());
    html.push('<option value="' + PMD.escHtml(w) + '"' + (currentVal === w ? ' selected' : '') + '>' + PMD.escHtml(label) + '</option>');
  }
  $sel.html(html.join(''));
};

PMD.buildBoxSkeleton = function () {
  var s = PMD.uiState;
  var periods = [
    { id: 'today', label: 'Dnes' }, { id: 'yesterday', label: 'Včera' },
    { id: '7d', label: '7 dní' }, { id: 'cb11d', label: 'CB kolo (11 dní)' },
    { id: 'month', label: 'Tento měsíc' }, { id: 'all', label: 'Vše' }, { id: 'custom', label: 'Od–Do' }
  ];
  var periodBtns = periods.map(function (p) {
    return '<button type="button" class="pmd-pill pmd-period-btn' + (s.period === p.id ? ' active' : '') + '" data-period="' + p.id + '">' + p.label + '</button>';
  }).join('');
  var catOptions = ['<option value="all">🗂️ Všechny kategorie</option>'];
  for (var i = 0; i < PMD.CATEGORIES.length; i++) {
    var c = PMD.CATEGORIES[i];
    catOptions.push('<option value="' + c.id + '"' + (s.category === c.id ? ' selected' : '') + '>' + PMD.escHtml(c.label) + '</option>');
  }
  var html = [
    '<div id="pmd-kpi-area"></div>',
    '<div class="pmd-filter-box">',
    '  <div class="pmd-filter-row">',
    periodBtns,
    '    <span id="pmd-custom-dates" style="' + (s.period === 'custom' ? 'display:inline-flex;' : 'display:none;') + 'gap:4px;align-items:center;">',
    '      <input type="date" id="pmd-date-from" class="pmd-input" value="' + PMD.escHtml(s.dateFrom) + '" />',
    '      <span>–</span>',
    '      <input type="date" id="pmd-date-to" class="pmd-input" value="' + PMD.escHtml(s.dateTo) + '" />',
    '    </span>',
    '  </div>',
    '  <div class="pmd-filter-row">',
    '    <select id="pmd-world-select" class="pmd-select"></select>',
    '    <select id="pmd-dir-select" class="pmd-select">',
    '      <option value="all"' + (s.direction === 'all' ? ' selected' : '') + '>⇅ Příjem i výdej</option>',
    '      <option value="in"' + (s.direction === 'in' ? ' selected' : '') + '>➕ Jen příjem (+)</option>',
    '      <option value="out"' + (s.direction === 'out' ? ' selected' : '') + '>➖ Jen výdej (-)</option>',
    '    </select>',
    '    <select id="pmd-cat-select" class="pmd-select">' + catOptions.join('') + '</select>',
    '    <input type="text" id="pmd-search-input" class="pmd-input" style="flex:1;min-width:120px;" placeholder="Hledat akci / budovu / poznámku..." value="' + PMD.escHtml(s.search) + '" />',
    '    <label style="display:inline-flex;align-items:center;gap:4px;cursor:pointer;font-size:11.5px;color:#cbd5e1;" title="Zahrnout do bilance a filtrů i změny z mobilní aplikace">',
    '      <input type="checkbox" id="pmd-inc-ext"' + (s.includeExternal ? ' checked' : '') + ' /> Mobil',
    '    </label>',
    '    <label style="display:inline-flex;align-items:center;gap:4px;cursor:pointer;font-size:11.5px;color:#cbd5e1;" title="Zahrnout do bilance a filtrů i diamanty koupené za reálné peníze">',
    '      <input type="checkbox" id="pmd-inc-purch"' + (s.includePurchases ? ' checked' : '') + ' /> Nákupy',
    '    </label>',
    '  </div>',
    '</div>',
    '<div id="pmd-manual-area"></div>',
    '<div id="pmd-content-area"></div>',
    '<div class="pmd-footer">',
    '  <span id="pmd-sync-label"></span>',
    '  <div class="pmd-footer-btns">',
    '    <button type="button" class="pmd-pill" id="pmd-btn-csv">📥 Export CSV</button>',
    '    <button type="button" class="pmd-pill" id="pmd-btn-json-out">💾 Záloha JSON</button>',
    '    <button type="button" class="pmd-pill" id="pmd-btn-json-in">📂 Import JSON</button>',
    '    <input type="file" id="pmd-file-import" accept=".json,application/json" style="display:none;" />',
    '    <button type="button" class="pmd-pill" id="pmd-btn-clear" style="border-color:rgba(248,113,113,0.4);color:#fca5a5;">🧹 Reset</button>',
    '  </div>',
    '</div>'
  ].join('');
  $('#PmDiamondsBoxBody').html(html);
  PMD.syncWorldSelectOptions();
  PMD.bindBoxEvents();
  PMD.renderManualForm();
};

PMD.renderManualForm = function () {
  var $area = $('#pmd-manual-area');
  if ($area.length === 0) return;
  if (!PMD.uiState.showManualForm) { $area.empty(); return; }
  var catOpts = PMD.CATEGORIES.map(function (c) {
    return '<option value="' + c.id + '"' + (c.id === 'manual' ? ' selected' : '') + '>' + PMD.escHtml(c.label) + '</option>';
  }).join('');
  $area.html([
    '<div class="pmd-manual-bar">',
    '  <b style="color:#fde047;">Ruční záznam:</b>',
    '  <input type="number" id="pmd-man-delta" class="pmd-input" style="width:90px;" placeholder="+50 / -50" step="1" />',
    '  <select id="pmd-man-cat" class="pmd-select">' + catOpts + '</select>',
    '  <input type="text" id="pmd-man-detail" class="pmd-input" style="flex:1;min-width:160px;" placeholder="Popis (např. CB Obchod / Korekce)" />',
    '  <button type="button" class="pmd-pill active" id="pmd-man-save">Uložit</button>',
    '  <button type="button" class="pmd-pill" id="pmd-man-cancel">Zrušit</button>',
    '</div>'
  ].join(''));
};

PMD.renderDynamicSections = function () {
  var filtered = PMD.getFilteredTransactions();
  var summary = PMD.computeSummary(filtered);
  var today = PMD.getTodayStats();
  var bal = PMD.ledger.lastBalance;
  var syncInfo = PMD.bridgeActive
    ? ('🟢 Společná pokladna všech světů • Aktuální svět: ' + PMD.getCurrentWorld().toUpperCase())
    : ('🟡 Lokální režim světa ' + PMD.getCurrentWorld().toUpperCase());
  $('#pmd-sync-label').text(syncInfo + ' • © 2026 Created by Pavel Mareš');

  var netCls = summary.net > 0 ? 'pmd-pos' : (summary.net < 0 ? 'pmd-neg' : '');
  var kpiHtml = [
    '<div class="pmd-kpi-grid">',
    '  <div class="pmd-kpi-card"><span class="pmd-kpi-label">Aktuální stav účtu</span><span class="pmd-kpi-val pmd-cyan">' + PMD.formatNum(bal) + ' 💎</span><span class="pmd-kpi-sub">Dnes celkem: <b>' + PMD.formatSigned(today.net) + '</b> dia</span></div>',
    '  <div class="pmd-kpi-card"><span class="pmd-kpi-label">Příjem (filtr)</span><span class="pmd-kpi-val pmd-pos">+' + PMD.formatNum(summary.income) + '</span><span class="pmd-kpi-sub">' + summary.inCount + '× příjmová akce</span></div>',
    '  <div class="pmd-kpi-card"><span class="pmd-kpi-label">Výdej (filtr)</span><span class="pmd-kpi-val pmd-neg">-' + PMD.formatNum(summary.expense) + '</span><span class="pmd-kpi-sub">' + summary.outCount + '× výdajová akce</span></div>',
    '  <div class="pmd-kpi-card"><span class="pmd-kpi-label">Čistá bilance (filtr)</span><span class="pmd-kpi-val ' + netCls + '">' + PMD.formatSigned(summary.net) + '</span><span class="pmd-kpi-sub">Celkem ' + summary.totalCount + ' záznamů</span></div>',
    '</div>'
  ].join('');
  $('#pmd-kpi-area').html(kpiHtml);

  var tab = PMD.uiState.activeTab;
  var tabsHtml = [
    '<div class="pmd-tabs-bar">',
    '  <div class="pmd-tabs-left">',
    '    <button type="button" class="pmd-tab-btn' + (tab === 'history' ? ' active' : '') + '" data-tab="history">📜 Historie (' + filtered.length + ')</button>',
    '    <button type="button" class="pmd-tab-btn' + (tab === 'categories' ? ' active' : '') + '" data-tab="categories">📊 Podle kategorií (' + summary.byCategory.length + ')</button>',
    '    <button type="button" class="pmd-tab-btn' + (tab === 'worlds' ? ' active' : '') + '" data-tab="worlds">🌍 Podle světů (' + summary.byWorld.length + ')</button>',
    '  </div>',
    '  <div><button type="button" class="pmd-pill" id="pmd-btn-toggle-manual">➕ Ruční zápis</button></div>',
    '</div>'
  ].join('');
  var bodyHtml = tab === 'categories'
    ? PMD.buildCategoriesTableHtml(summary)
    : (tab === 'worlds' ? PMD.buildWorldsTableHtml(summary) : PMD.buildHistoryTableHtml(filtered));
  $('#pmd-content-area').html(tabsHtml + bodyHtml);
};

PMD.buildHistoryTableHtml = function (list) {
  if (list.length === 0) {
    return '<div class="pmd-table-wrap" style="padding:24px;text-align:center;color:#94a3b8;">Žádné diamantové pohyby pro zvolený filtr. Jakmile ve hře získáš nebo utratíš diamanty, záznam se sem okamžitě připíše.</div>';
  }
  var max = Math.min(list.length, PMD.rowLimit), rows = [];
  for (var i = 0; i < max; i++) {
    var tx = list[i], cat = PMD.CATEGORY_MAP[tx.category] || PMD.CATEGORY_MAP.other;
    var dCls = tx.delta > 0 ? 'pmd-pos' : 'pmd-neg';
    var noteHtml = tx.note ? (' <span style="color:#fde047;">[' + PMD.escHtml(tx.note) + ']</span>') : '';
    var methodTip = tx.method ? (' title="Služba FoE: ' + PMD.escHtml(tx.method) + '"') : '';
    var catCell = '';
    if (PMD.editingCatTxId === tx.id) {
      var opts = PMD.CATEGORIES.map(function (c) {
        return '<option value="' + c.id + '"' + (c.id === tx.category ? ' selected' : '') + '>' + PMD.escHtml(c.short) + '</option>';
      }).join('');
      catCell = '<select class="pmd-select pmd-inline-cat" style="padding:1px 4px;font-size:11px;">' + opts + '</select>';
    } else {
      catCell = '<span class="pmd-cat-badge pmd-change-cat" style="cursor:pointer;" title="Kliknutím změníš kategorii (např. na Nákup za peníze)"><span class="pmd-cat-dot" style="background:' + cat.color + ';"></span>' + PMD.escHtml(cat.short) + '</span>';
    }
    rows.push(
      '<tr data-txid="' + PMD.escHtml(tx.id) + '">' +
      '<td style="white-space:nowrap;color:#cbd5e1;">' + PMD.formatDateTime(tx.ts) + '</td>' +
      '<td><span class="pmd-world-badge">' + PMD.escHtml(tx.world || '—') + '</span></td>' +
      '<td>' + catCell + '</td>' +
      '<td' + methodTip + '>' + PMD.escHtml(tx.detail || cat.label) + noteHtml + '</td>' +
      '<td class="pmd-num ' + dCls + '" style="font-weight:700;">' + PMD.formatSigned(tx.delta) + '</td>' +
      '<td class="pmd-num pmd-muted">' + (tx.balanceAfter !== null ? PMD.formatNum(tx.balanceAfter) : '—') + '</td>' +
      '<td style="white-space:nowrap;text-align:right;">' +
        '<button type="button" class="pmd-icon-btn pmd-edit-note" title="Upravit poznámku">✏️</button>' +
        '<button type="button" class="pmd-icon-btn pmd-del-tx" title="Smazat záznam">🗑️</button>' +
      '</td></tr>'
    );
  }
  var moreBtn = list.length > max
    ? '<div style="padding:8px;text-align:center;"><button type="button" class="pmd-pill" id="pmd-load-more">Zobrazit další (' + (list.length - max) + ' zbývá)</button></div>'
    : '';
  return '<div class="pmd-table-wrap"><table class="pmd-table"><thead><tr><th>Datum a čas</th><th>Svět</th><th>Kategorie</th><th>Detail akce</th><th class="pmd-num">Změna</th><th class="pmd-num">Zůstatek</th><th></th></tr></thead><tbody>' + rows.join('') + '</tbody></table>' + moreBtn + '</div>';
};

PMD.buildCategoriesTableHtml = function (summary) {
  var list = summary.byCategory;
  if (list.length === 0) return '<div class="pmd-table-wrap" style="padding:24px;text-align:center;color:#94a3b8;">V tomto období zatím nejsou žádná data.</div>';
  var maxVolume = 1;
  for (var i = 0; i < list.length; i++) {
    var vol = list[i].income + list[i].expense;
    if (vol > maxVolume) maxVolume = vol;
  }
  var rows = list.map(function (item) {
    var cat = PMD.CATEGORY_MAP[item.id] || PMD.CATEGORY_MAP.other;
    var pct = Math.max(4, Math.round(((item.income + item.expense) / maxVolume) * 100));
    var nCls = item.net > 0 ? 'pmd-pos' : (item.net < 0 ? 'pmd-neg' : '');
    return '<tr class="pmd-jump-cat" data-cat="' + PMD.escHtml(item.id) + '" style="cursor:pointer;" title="Kliknutím vyfiltruješ historii této kategorie">' +
      '<td><span class="pmd-cat-badge"><span class="pmd-cat-dot" style="background:' + cat.color + ';"></span><b>' + PMD.escHtml(cat.label) + '</b></span></td>' +
      '<td><span class="pmd-bar-track"><span class="pmd-bar-fill" style="width:' + pct + '%;background:' + cat.color + ';"></span></span></td>' +
      '<td class="pmd-num">' + item.count + '×</td>' +
      '<td class="pmd-num pmd-pos">+' + PMD.formatNum(item.income) + '</td>' +
      '<td class="pmd-num pmd-neg">-' + PMD.formatNum(item.expense) + '</td>' +
      '<td class="pmd-num ' + nCls + '" style="font-weight:700;">' + PMD.formatSigned(item.net) + '</td></tr>';
  });
  return '<div class="pmd-table-wrap"><table class="pmd-table"><thead><tr><th>Kategorie</th><th>Objem</th><th class="pmd-num">Počet</th><th class="pmd-num">Příjem</th><th class="pmd-num">Výdej</th><th class="pmd-num">Čistá bilance</th></tr></thead><tbody>' + rows.join('') + '</tbody></table></div>';
};

PMD.buildWorldsTableHtml = function (summary) {
  var list = summary.byWorld;
  if (list.length === 0) return '<div class="pmd-table-wrap" style="padding:24px;text-align:center;color:#94a3b8;">V tomto období zatím nejsou žádná data po světech.</div>';
  var rows = list.map(function (w) {
    var nCls = w.net > 0 ? 'pmd-pos' : (w.net < 0 ? 'pmd-neg' : '');
    var label = w.world === 'mobil' ? 'MOBIL (mimo prohlížeč)' : w.world.toUpperCase();
    return '<tr class="pmd-jump-world" data-world="' + PMD.escHtml(w.world) + '" style="cursor:pointer;" title="Kliknutím zobrazíš pohyby tohoto světa">' +
      '<td><span class="pmd-world-badge">' + PMD.escHtml(label) + '</span></td>' +
      '<td class="pmd-num">' + w.count + '×</td>' +
      '<td class="pmd-num pmd-pos">+' + PMD.formatNum(w.income) + '</td>' +
      '<td class="pmd-num pmd-neg">-' + PMD.formatNum(w.expense) + '</td>' +
      '<td class="pmd-num ' + nCls + '" style="font-weight:700;">' + PMD.formatSigned(w.net) + '</td></tr>';
  });
  return '<div class="pmd-table-wrap"><table class="pmd-table"><thead><tr><th>Svět</th><th class="pmd-num">Počet akcí</th><th class="pmd-num">Příjem</th><th class="pmd-num">Výdej</th><th class="pmd-num">Čistá bilance</th></tr></thead><tbody>' + rows.join('') + '</tbody></table></div>';
};

PMD.downloadBlob = function (blob, filename) {
  if (globalThis.FH && FH.Main && typeof FH.Main.ExportFile === 'function') {
    FH.Main.ExportFile(blob, filename);
    return;
  }
  var url = URL.createObjectURL(blob), a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click();
  setTimeout(function () { a.remove(); URL.revokeObjectURL(url); }, 500);
};

PMD.exportCsv = function () {
  var list = PMD.getFilteredTransactions();
  var lines = ['Datum a cas;Svet;Kategorie;Detail;Poznamka;Zmena;Zustatek;Sluzba FoE'];
  var cleanCell = function (s) { return '"' + String(s || '').replace(/"/g, '""') + '"'; };
  for (var i = 0; i < list.length; i++) {
    var tx = list[i], cat = PMD.CATEGORY_MAP[tx.category] || PMD.CATEGORY_MAP.other;
    lines.push([cleanCell(PMD.formatDateTime(tx.ts)), cleanCell((tx.world || '').toUpperCase()), cleanCell(cat.label), cleanCell(tx.detail), cleanCell(tx.note), tx.delta, tx.balanceAfter !== null ? tx.balanceAfter : '', cleanCell(tx.method)].join(';'));
  }
  PMD.downloadBlob(new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' }), 'pm-diamanty-' + PMD.toDateInputStr(Date.now()) + '.csv');
};

PMD.exportJson = function () {
  PMD.downloadBlob(new Blob([JSON.stringify(PMD.ledger, null, 2)], { type: 'application/json;charset=utf-8' }), 'pm-diamanty-zaloha-' + PMD.toDateInputStr(Date.now()) + '.json');
};

PMD.importJsonFile = function (file) {
  if (!file) return;
  var reader = new FileReader();
  reader.onload = function (evt) {
    try {
      var incoming = PMD.normalizeLedger(JSON.parse(evt.target.result));
      PMD.mutateLedger(function (fresh) {
        var existingIds = new Set(fresh.transactions.map(function (t) { return t.id; })), added = 0;
        for (var i = 0; i < incoming.transactions.length; i++) {
          var tx = incoming.transactions[i];
          if (!existingIds.has(tx.id)) { fresh.transactions.push(tx); existingIds.add(tx.id); added++; }
        }
        for (var w = 0; w < incoming.knownWorlds.length; w++) {
          if (fresh.knownWorlds.indexOf(incoming.knownWorlds[w]) === -1) fresh.knownWorlds.push(incoming.knownWorlds[w]);
        }
        if (fresh.lastBalance === null && incoming.lastBalance !== null) fresh.lastBalance = incoming.lastBalance;
        alert('Import dokončen. Přidáno nových záznamů: ' + added);
        return true;
      });
    } catch (e) { alert('Soubor se nepodařilo načíst — neplatný JSON formát.'); }
  };
  reader.readAsText(file, 'UTF-8');
};

PMD.bindBoxEvents = function () {
  var $box = $('#PmDiamondsBoxBody');
  $box.off('.pmd');
  $box.on('click.pmd', '.pmd-period-btn', function () {
    var p = $(this).data('period');
    PMD.uiState.period = p; PMD.rowLimit = 300; PMD.saveUiPrefs();
    $box.find('.pmd-period-btn').removeClass('active'); $(this).addClass('active');
    $('#pmd-custom-dates').css('display', p === 'custom' ? 'inline-flex' : 'none');
    PMD.renderDynamicSections();
  });
  $box.on('change.pmd', '#pmd-date-from, #pmd-date-to', function () {
    PMD.uiState.dateFrom = $('#pmd-date-from').val() || '';
    PMD.uiState.dateTo = $('#pmd-date-to').val() || '';
    PMD.renderDynamicSections();
  });
  $box.on('change.pmd', '#pmd-world-select', function () { PMD.uiState.world = $(this).val(); PMD.rowLimit = 300; PMD.renderDynamicSections(); });
  $box.on('change.pmd', '#pmd-dir-select', function () { PMD.uiState.direction = $(this).val(); PMD.rowLimit = 300; PMD.renderDynamicSections(); });
  $box.on('change.pmd', '#pmd-cat-select', function () { PMD.uiState.category = $(this).val(); PMD.rowLimit = 300; PMD.renderDynamicSections(); });
  $box.on('input.pmd', '#pmd-search-input', function () { PMD.uiState.search = $(this).val(); PMD.rowLimit = 300; PMD.renderDynamicSections(); });
  $box.on('change.pmd', '#pmd-inc-ext', function () {
    PMD.uiState.includeExternal = $(this).prop('checked');
    PMD.saveUiPrefs(); PMD.updateHudCounter(); PMD.renderDynamicSections();
  });
  $box.on('change.pmd', '#pmd-inc-purch', function () {
    PMD.uiState.includePurchases = $(this).prop('checked');
    PMD.saveUiPrefs(); PMD.updateHudCounter(); PMD.renderDynamicSections();
  });
  $box.on('click.pmd', '.pmd-tab-btn', function () { PMD.uiState.activeTab = $(this).data('tab'); PMD.renderDynamicSections(); });
  $box.on('click.pmd', '#pmd-load-more', function () { PMD.rowLimit += 300; PMD.renderDynamicSections(); });
  $box.on('click.pmd', '.pmd-jump-cat', function () {
    var catId = $(this).data('cat');
    PMD.uiState.category = catId; PMD.uiState.activeTab = 'history';
    $('#pmd-cat-select').val(catId); PMD.renderDynamicSections();
  });
  $box.on('click.pmd', '.pmd-jump-world', function () {
    var wId = $(this).data('world');
    PMD.uiState.world = wId; PMD.uiState.activeTab = 'history';
    $('#pmd-world-select').val(wId); PMD.renderDynamicSections();
  });
  $box.on('click.pmd', '.pmd-change-cat', function () {
    PMD.editingCatTxId = $(this).closest('tr').data('txid');
    PMD.renderDynamicSections();
    setTimeout(function () { $('#PmDiamondsBoxBody .pmd-inline-cat').trigger('focus'); }, 0);
  });
  $box.on('change.pmd', '.pmd-inline-cat', function () {
    var txId = $(this).closest('tr').data('txid'), newCat = $(this).val();
    PMD.editingCatTxId = null;
    PMD.mutateLedger(function (fresh) {
      var target = fresh.transactions.find(function (t) { return t.id === txId; });
      if (!target || !PMD.CATEGORY_MAP[newCat]) return false;
      target.category = newCat;
      return true;
    });
  });
  $box.on('blur.pmd', '.pmd-inline-cat', function () {
    if (PMD.editingCatTxId !== null) { PMD.editingCatTxId = null; PMD.renderDynamicSections(); }
  });
  $box.on('click.pmd', '#pmd-btn-toggle-manual', function () { PMD.uiState.showManualForm = !PMD.uiState.showManualForm; PMD.renderManualForm(); });
  $box.on('click.pmd', '#pmd-man-cancel', function () { PMD.uiState.showManualForm = false; PMD.renderManualForm(); });
  $box.on('click.pmd', '#pmd-man-save', function () {
    var delta = Math.round(Number($('#pmd-man-delta').val()) || 0);
    if (!delta) { alert('Zadej nenulovou změnu diamantů (např. 50 nebo -50).'); return; }
    var cat = $('#pmd-man-cat').val() || 'manual';
    var detail = ($('#pmd-man-detail').val() || '').trim() || 'Ruční záznam';
    var curWorld = PMD.getCurrentWorld(), ts = Date.now();
    PMD.uiState.showManualForm = false; PMD.renderManualForm();
    PMD.mutateLedger(function (fresh) {
      fresh.transactions.unshift({ id: PMD.makeTxId(curWorld, ts, delta), ts: ts, world: curWorld, delta: delta, balanceAfter: fresh.lastBalance, category: cat, detail: detail, method: 'Manual.entry', note: '' });
      return true;
    });
  });
  $box.on('click.pmd', '.pmd-edit-note', function () {
    var txId = $(this).closest('tr').data('txid');
    var found = PMD.ledger.transactions.find(function (t) { return t.id === txId; });
    if (!found) return;
    var nextNote = window.prompt('Poznámka k záznamu:', found.note || '');
    if (nextNote === null) return;
    PMD.mutateLedger(function (fresh) {
      var target = fresh.transactions.find(function (t) { return t.id === txId; });
      if (!target) return false;
      target.note = nextNote.trim();
      return true;
    });
  });
  $box.on('click.pmd', '.pmd-del-tx', function () {
    var txId = $(this).closest('tr').data('txid');
    if (!window.confirm('Opravdu smazat tento záznam z historie?')) return;
    PMD.mutateLedger(function (fresh) {
      var before = fresh.transactions.length;
      fresh.transactions = fresh.transactions.filter(function (t) { return t.id !== txId; });
      return fresh.transactions.length !== before;
    });
  });
  $box.on('click.pmd', '#pmd-btn-csv', function () { PMD.exportCsv(); });
  $box.on('click.pmd', '#pmd-btn-json-out', function () { PMD.exportJson(); });
  $box.on('click.pmd', '#pmd-btn-json-in', function () { $('#pmd-file-import').trigger('click'); });
  $box.on('change.pmd', '#pmd-file-import', function () {
    var f = this.files && this.files[0];
    if (f) PMD.importJsonFile(f);
    $(this).val('');
  });
  $box.on('click.pmd', '#pmd-btn-clear', function () {
    if (!window.confirm('Opravdu chceš vymazat celou uloženou historii diamantových pohybů? (Aktuální zůstatek účtu zůstane nastavený.)')) return;
    PMD.mutateLedger(function (fresh) { fresh.transactions = []; return true; });
  });
};
