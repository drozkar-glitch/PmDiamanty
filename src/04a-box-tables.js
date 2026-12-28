// STAVITEL_JS_APP: PmDiamanty
// STAVITEL_JS_OUT: pm-diamanty.js

var PMD = globalThis.__PM_DIAMANTY_NS__ || (globalThis.__PM_DIAMANTY_NS__ = {});

PMD.rowLimit = 300;
PMD.editingCatTxId = null;
PMD.editingWorldTxId = null;

PMD.escHtml = function (val) {
  if (val === null || val === undefined) return '';
  return String(val)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
};

PMD.buildHistoryTableHtml = function (list) {
  if (list.length === 0) {
    return '<div class="pmd-table-wrap" style="padding:24px;text-align:center;color:#94a3b8;">Žádné diamantové pohyby pro zvolený filtr. Jakmile ve hře získáš nebo utratíš diamanty, záznam se sem okamžitě připíše.</div>';
  }
  var max = Math.min(list.length, PMD.rowLimit), rows = [];
  for (var i = 0; i < max; i++) {
    var tx = list[i], cat = PMD.CATEGORY_MAP[tx.category] || PMD.CATEGORY_MAP.other;
    var dCls = tx.delta > 0 ? 'pmd-pos' : 'pmd-neg';
    var actLbl = PMD.getTxActionLabel(tx);
    var noteHtml = tx.note ? (' <span style="color:#fde047;">[' + PMD.escHtml(tx.note) + ']</span>') : '';
    var methodTip = 'Kliknutím vyfiltruješ jen tuto akci' + (tx.method ? (' • Služba FoE: ' + tx.method) : '');
    var catCell = '';
    if (PMD.editingCatTxId === tx.id) {
      var opts = PMD.CATEGORIES.map(function (c) {
        return '<option value="' + c.id + '"' + (c.id === tx.category ? ' selected' : '') + '>' + PMD.escHtml(c.short) + '</option>';
      }).join('');
      catCell = '<select class="pmd-select pmd-inline-cat" style="padding:1px 4px;font-size:11px;">' + opts + '</select>';
    } else {
      catCell = '<span class="pmd-cat-badge pmd-change-cat" style="cursor:pointer;" title="Kliknutím změníš kategorii (u MOBIL záznamu se automaticky nastaví i aktuální svět)"><span class="pmd-cat-dot" style="background:' + cat.color + ';"></span>' + PMD.escHtml(cat.short) + '</span>';
    }
    var worldCell = '';
    if (PMD.editingWorldTxId === tx.id) {
      var wList = PMD.getAllSelectableWorlds();
      if (wList.indexOf('mobil') === -1) wList.push('mobil');
      var wOpts = wList.map(function (w) {
        return '<option value="' + PMD.escHtml(w) + '"' + (w === tx.world ? ' selected' : '') + '>' + PMD.escHtml(w.toUpperCase()) + '</option>';
      }).join('');
      worldCell = '<select class="pmd-select pmd-inline-world" style="padding:1px 4px;font-size:11px;">' + wOpts + '</select>';
    } else {
      worldCell = '<span class="pmd-world-badge pmd-change-world" style="cursor:pointer;" title="Kliknutím změníš svět záznamu (např. MOBIL → CZ8)">' + PMD.escHtml(tx.world || '—') + '</span>';
    }
    rows.push(
      '<tr data-txid="' + PMD.escHtml(tx.id) + '">' +
      '<td style="white-space:nowrap;color:#cbd5e1;">' + PMD.formatDateTime(tx.ts) + '</td>' +
      '<td>' + worldCell + '</td>' +
      '<td>' + catCell + '</td>' +
      '<td><span class="pmd-detail-link pmd-jump-action" data-action="' + PMD.escHtml(actLbl) + '" title="' + PMD.escHtml(methodTip) + '">' + PMD.escHtml(actLbl) + '</span>' + noteHtml + '</td>' +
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

PMD.buildActionsTableHtml = function (summary) {
  var list = summary.byAction || [];
  if (list.length === 0) return '<div class="pmd-table-wrap" style="padding:24px;text-align:center;color:#94a3b8;">V tomto období zatím nejsou žádná data podle akcí.</div>';
  var maxVolume = 1;
  for (var i = 0; i < list.length; i++) {
    var vol = list[i].income + list[i].expense;
    if (vol > maxVolume) maxVolume = vol;
  }
  var rows = list.map(function (item) {
    var cat = PMD.CATEGORY_MAP[item.category] || PMD.CATEGORY_MAP.other;
    var pct = Math.max(4, Math.round(((item.income + item.expense) / maxVolume) * 100));
    var nCls = item.net > 0 ? 'pmd-pos' : (item.net < 0 ? 'pmd-neg' : '');
    return '<tr class="pmd-jump-action" data-action="' + PMD.escHtml(item.detail) + '" data-cat="' + PMD.escHtml(item.category) + '" style="cursor:pointer;" title="Kliknutím vyfiltruješ v Historii pouze tuto konkrétní akci">' +
      '<td><span class="pmd-cat-badge"><span class="pmd-cat-dot" style="background:' + cat.color + ';"></span>' + PMD.escHtml(cat.short) + '</span></td>' +
      '<td><b>' + PMD.escHtml(item.detail) + '</b></td>' +
      '<td><span class="pmd-bar-track"><span class="pmd-bar-fill" style="width:' + pct + '%;background:' + cat.color + ';"></span></span></td>' +
      '<td class="pmd-num">' + item.count + '×</td>' +
      '<td class="pmd-num pmd-pos">+' + PMD.formatNum(item.income) + '</td>' +
      '<td class="pmd-num pmd-neg">-' + PMD.formatNum(item.expense) + '</td>' +
      '<td class="pmd-num ' + nCls + '" style="font-weight:700;">' + PMD.formatSigned(item.net) + '</td></tr>';
  });
  return '<div class="pmd-table-wrap"><table class="pmd-table"><thead><tr><th>Kategorie</th><th>Konkrétní akce / zdroj</th><th>Objem</th><th class="pmd-num">Počet</th><th class="pmd-num">Příjem</th><th class="pmd-num">Výdej</th><th class="pmd-num">Čistá bilance</th></tr></thead><tbody>' + rows.join('') + '</tbody></table></div>';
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
  var mainW = PMD.getMainWorldCode();
  var rows = list.map(function (w) {
    var nCls = w.net > 0 ? 'pmd-pos' : (w.net < 0 ? 'pmd-neg' : '');
    var label = w.world === 'mobil'
      ? 'MOBIL (mimo prohlížeč)'
      : (w.world === mainW ? (w.world.toUpperCase() + ' ⭐ (Hlavní)') : w.world.toUpperCase());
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
