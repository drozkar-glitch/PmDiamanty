// STAVITEL_JS_APP: PmDiamanty
// STAVITEL_JS_OUT: pm-diamanty.js

var PMD = globalThis.__PM_DIAMANTY_NS__ || (globalThis.__PM_DIAMANTY_NS__ = {});

PMD.makeTxId = function (world, ts, delta) {
  return world + '_' + ts + '_' + delta + '_' + Math.random().toString(36).slice(2, 7);
};

PMD.pad2 = function (n) { return n < 10 ? '0' + n : String(n); };

PMD.formatDateTime = function (ts) {
  var d = new Date(ts);
  return PMD.pad2(d.getDate()) + '.' + PMD.pad2(d.getMonth() + 1) + '.' + d.getFullYear() +
    ' ' + PMD.pad2(d.getHours()) + ':' + PMD.pad2(d.getMinutes()) + ':' + PMD.pad2(d.getSeconds());
};

PMD.toDateInputStr = function (ts) {
  var d = new Date(ts);
  return d.getFullYear() + '-' + PMD.pad2(d.getMonth() + 1) + '-' + PMD.pad2(d.getDate());
};

PMD.getStartOfDayTs = function (dateObj) {
  var d = dateObj ? new Date(dateObj) : new Date();
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};

PMD.formatNum = function (num) {
  if (num === null || num === undefined || !isFinite(num)) return '—';
  return Math.round(num).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
};

PMD.formatSigned = function (num) {
  if (num === null || num === undefined || !isFinite(num)) return '0';
  var r = Math.round(num);
  var absStr = Math.abs(r).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return r > 0 ? ('+' + absStr) : (r < 0 ? ('-' + absStr) : '0');
};

PMD.getTxActionLabel = function (tx) {
  var cat = PMD.CATEGORY_MAP[tx.category] || PMD.CATEGORY_MAP.other;
  return (tx.detail && String(tx.detail).trim()) ? String(tx.detail).trim() : cat.label;
};

PMD.getTodayStats = function () {
  var startToday = PMD.getStartOfDayTs();
  var txs = (PMD.ledger && PMD.ledger.transactions) ? PMD.ledger.transactions : [];
  var income = 0, expense = 0, count = 0;

  for (var i = 0; i < txs.length; i++) {
    var tx = txs[i];
    if (tx.ts < startToday) continue;
    if (!PMD.uiState.includeExternal && tx.category === 'external') continue;
    if (!PMD.uiState.includePurchases && tx.category === 'purchase') continue;
    if (tx.delta > 0) income += tx.delta;
    else if (tx.delta < 0) expense += Math.abs(tx.delta);
    count++;
  }
  return { income: income, expense: expense, net: income - expense, count: count };
};

PMD.getPeriodBounds = function (period, dateFrom, dateTo) {
  var now = new Date();
  var todayStart = PMD.getStartOfDayTs(now);
  var fromTs = 0, toTs = Number.MAX_SAFE_INTEGER;

  if (period === 'today') fromTs = todayStart;
  else if (period === 'yesterday') { fromTs = todayStart - 86400000; toTs = todayStart - 1; }
  else if (period === '7d') fromTs = todayStart - (6 * 86400000);
  else if (period === 'cb11d') fromTs = todayStart - (10 * 86400000);
  else if (period === 'month') fromTs = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0).getTime();
  else if (period === 'custom') {
    if (dateFrom) {
      var pF = dateFrom.split('-');
      if (pF.length === 3) fromTs = new Date(Number(pF[0]), Number(pF[1]) - 1, Number(pF[2]), 0, 0, 0, 0).getTime();
    }
    if (dateTo) {
      var pT = dateTo.split('-');
      if (pT.length === 3) toTs = new Date(Number(pT[0]), Number(pT[1]) - 1, Number(pT[2]), 23, 59, 59, 999).getTime();
    }
  }
  return { fromTs: fromTs, toTs: toTs };
};

PMD.matchesWorldFilter = function (txWorld, worldFilter) {
  if (!worldFilter || worldFilter === 'all') return true;
  var mainW = PMD.getMainWorldCode();
  if (worldFilter === 'main_h') return txWorld === mainW;
  if (worldFilter === 'farms') return Boolean(txWorld && txWorld !== 'mobil' && txWorld !== mainW);
  return txWorld === worldFilter;
};

PMD.getFilteredTransactions = function () {
  var s = PMD.uiState;
  var bounds = PMD.getPeriodBounds(s.period, s.dateFrom, s.dateTo);
  var q = (s.search || '').trim().toLowerCase();
  var actF = (s.actionFilter || '').trim();
  var txs = (PMD.ledger && PMD.ledger.transactions) ? PMD.ledger.transactions : [];
  var out = [];

  for (var i = 0; i < txs.length; i++) {
    var tx = txs[i];
    if (tx.ts < bounds.fromTs || tx.ts > bounds.toTs) continue;
    if (!s.includeExternal && tx.category === 'external' && s.category !== 'external' && s.world !== 'mobil') continue;
    if (!s.includePurchases && tx.category === 'purchase' && s.category !== 'purchase') continue;
    if (!PMD.matchesWorldFilter(tx.world, s.world)) continue;
    if (s.category !== 'all' && tx.category !== s.category) continue;
    if (s.direction === 'in' && tx.delta <= 0) continue;
    if (s.direction === 'out' && tx.delta >= 0) continue;
    if (actF && PMD.getTxActionLabel(tx) !== actF) continue;
    if (q) {
      var hay = ((tx.detail || '') + ' ' + (tx.note || '') + ' ' + (tx.method || '') + ' ' + (tx.world || '')).toLowerCase();
      if (hay.indexOf(q) === -1) continue;
    }
    out.push(tx);
  }
  return out;
};

PMD.computeSummary = function (txList) {
  var income = 0, expense = 0, inCount = 0, outCount = 0;
  var byCat = {}, byWorld = {}, byAct = {};

  for (var i = 0; i < txList.length; i++) {
    var tx = txList[i];
    var catId = PMD.CATEGORY_MAP[tx.category] ? tx.category : 'other';
    var wId = tx.world || 'neznámý';
    var actLbl = PMD.getTxActionLabel(tx);
    var actKey = catId + '||' + actLbl;

    if (!byCat[catId]) byCat[catId] = { id: catId, income: 0, expense: 0, net: 0, count: 0 };
    if (!byWorld[wId]) byWorld[wId] = { world: wId, income: 0, expense: 0, net: 0, count: 0 };
    if (!byAct[actKey]) byAct[actKey] = { key: actKey, category: catId, detail: actLbl, income: 0, expense: 0, net: 0, count: 0 };

    if (tx.delta > 0) {
      income += tx.delta; inCount++;
      byCat[catId].income += tx.delta;
      byWorld[wId].income += tx.delta;
      byAct[actKey].income += tx.delta;
    } else if (tx.delta < 0) {
      var abs = Math.abs(tx.delta);
      expense += abs; outCount++;
      byCat[catId].expense += abs;
      byWorld[wId].expense += abs;
      byAct[actKey].expense += abs;
    }

    byCat[catId].net = byCat[catId].income - byCat[catId].expense;
    byCat[catId].count++;
    byWorld[wId].net = byWorld[wId].income - byWorld[wId].expense;
    byWorld[wId].count++;
    byAct[actKey].net = byAct[actKey].income - byAct[actKey].expense;
    byAct[actKey].count++;
  }

  return {
    income: income,
    expense: expense,
    net: income - expense,
    inCount: inCount,
    outCount: outCount,
    totalCount: txList.length,
    byCategory: Object.values(byCat).sort(function (a, b) { return (b.income + b.expense) - (a.income + a.expense); }),
    byAction: Object.values(byAct).sort(function (a, b) { return (b.income + b.expense) - (a.income + a.expense); }),
    byWorld: Object.values(byWorld).sort(function (a, b) { return b.net - a.net; })
  };
};
