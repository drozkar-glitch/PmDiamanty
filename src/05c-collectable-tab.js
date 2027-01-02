// STAVITEL_JS_APP: PmDiamanty
// STAVITEL_JS_OUT: pm-diamanty.js

var PMD = globalThis.__PM_DIAMANTY_NS__ || (globalThis.__PM_DIAMANTY_NS__ = {});

PMD.collectableTabHooked = false;
PMD.lastKnownCollectableCount = -1;
PMD.lastKnownDiaTabCount = -1;

PMD.injectCollectableTabStyles = function () {
  if (document.getElementById('pm-collectable-tab-styles')) return;
  var css = [
    '#citymapExtraBody .tabs li.pm-collectable-tab span, #citymapExtraBody .tabs li.pm-diabuildings-tab span { display: inline-flex; align-items: center; gap: 4px; font-weight: 700; }',
    '#citymapExtraBody .tabs li.pm-collectable-tab.has-ready:not(.active) span { color: #6ee7b7; }',
    '#citymapExtraBody .tabs li.pm-diabuildings-tab.has-dia:not(.active) span { color: #38bdf8; }',
    '#citymapExtraBody .pm-col-dur { display: inline-block; padding: 0 5px; margin-left: 5px; border-radius: 4px; background: rgba(56, 189, 248, 0.18); border: 1px solid rgba(56, 189, 248, 0.35); color: #bae6fd; font-size: 10.5px; font-weight: 700; }',
    '#citymapExtraBody .pm-col-reward { color: #fde68a; font-weight: 600; white-space: nowrap; }',
    '#citymapExtraBody .pm-dia-amt { color: #38bdf8; font-weight: 800; white-space: nowrap; }',
    '#citymapExtraBody .pm-dia-ready { color: #34d399; font-weight: 700; white-space: nowrap; }',
    '#citymapExtraBody .pm-dia-wait { color: #cbd5e1; white-space: nowrap; }',
    '#citymapExtraBody .pm-col-mot { width: 20px; text-align: center; color: #fbbf24; }',
    '#citymapExtraBody .pm-col-empty { padding: 14px 10px; text-align: center; color: #94a3b8; font-style: italic; }'
  ].join('\n');
  var styleEl = document.createElement('style');
  styleEl.id = 'pm-collectable-tab-styles';
  styleEl.textContent = css;
  (document.head || document.documentElement).appendChild(styleEl);
};

PMD.formatProdDuration = function (sec) {
  var s = Number(sec || 0);
  if (!(s > 0)) return '';
  if (s < 3600) return Math.round(s / 60) + 'm';
  if (s < 86400) {
    var h = Math.round((s / 3600) * 10) / 10;
    return h + 'h';
  }
  if (s === 86400) return '24h';
  return Math.round((s / 86400) * 10) / 10 + 'd';
};

PMD.getRawProductionDurationSec = function (raw) {
  if (!raw || !raw.state) return 0;
  if (raw.state.current_product && raw.state.current_product.production_time) {
    return Number(raw.state.current_product.production_time) || 0;
  }
  if (raw.state.productionOption && raw.state.productionOption.time) {
    return Number(raw.state.productionOption.time) || 0;
  }
  return 0;
};

PMD.isRawBuildingCollectable = function (raw, bData, nowSec) {
  if (!raw && !bData) return false;
  var metaId = (raw && raw.cityentity_id) || (bData && bData.entityId) || '';
  var entities = (globalThis.FH && FH.Main && FH.Main.CityEntities) ? FH.Main.CityEntities : {};
  var meta = entities[metaId];
  var bType = (meta && meta.type) || (bData && bData.type) || (raw && raw.type) || '';
  if (!bType || bType === 'street' || PMD.FIXED_BUILDING_TYPES.indexOf(bType) !== -1) return false;

  var st = raw && raw.state;
  var stClass = (st && st.__class__) ? String(st.__class__) : '';
  var now = nowSec || PMD.getNowUnixSec();

  if (metaId.indexOf('CastleSystem') !== -1) {
    var castleAt = Number((bData && bData.state && bData.state.times && bData.state.times.at) || 0);
    return castleAt > 0 && castleAt <= now;
  }
  if (stClass) {
    if (stClass === 'ProductionFinishedState') return true;
    if (stClass === 'ProducingState') {
      var rawNextAt = Number(st.next_state_transition_at || 0);
      return rawNextAt > 0 && rawNextAt <= now;
    }
    return false;
  }
  if (bData && bData.state && bData.state.name === 'collectable') return true;
  if (bData && bData.state && bData.state.name === 'producing') {
    var bNextAt = Number((bData.state.times && bData.state.times.at) || 0);
    return bNextAt > 0 && bNextAt <= now;
  }
  return false;
};

PMD.isBuildingIdCollectable = function (buildingId) {
  if (!globalThis.FH || !FH.Main || FH.ActiveMap === 'OtherPlayer') return false;
  var raw = FH.Main.CityMapData ? FH.Main.CityMapData[buildingId] : null;
  var bData = (typeof CityMap !== 'undefined' && CityMap.buildingData) ? CityMap.buildingData[buildingId] : null;
  return PMD.isRawBuildingCollectable(raw, bData, PMD.getNowUnixSec());
};

PMD.summarizeCollectableReward = function (bData, raw) {
  var prods = (bData && bData.state && Array.isArray(bData.state.production)) ? bData.state.production : [];
  var fpFactor = 1;
  if (bData && bData.type !== 'greatbuilding' && globalThis.Boosts && Boosts.Sums && Boosts.Sums.forge_points_production) {
    fpFactor = (100 + Number(Boosts.Sums.forge_points_production)) / 100;
  }
  var goodsDict = (globalThis.FH && FH.Goods && FH.Goods.Data) ? FH.Goods.Data : {};
  var fp = 0, goods = 0, guildGoods = 0, units = 0, frags = 0, items = 0, dia = 0, spec = 0, supplies = 0, money = 0, medals = 0, power = 0;

  for (var i = 0; i < prods.length; i++) {
    var p = prods[i];
    if (!p || !p.resources) continue;
    var r = p.resources;
    if (p.type === 'genericReward') {
      var amt = Number(r.amount || 1);
      if (r.subType === 'strategy_points') fp += Math.round(amt * fpFactor);
      else if (r.type === 'forgepoint_package') fp += (parseInt(r.subType, 10) || 0) * amt;
      else if (r.id === 'large_forgepoint_package_40') fp += 10 * amt;
      else if (r.type === 'good') goods += amt;
      else if (r.subType === 'fragment') frags += amt;
      else items += amt;
    } else if (p.type === 'unit') {
      var uKeys = Object.keys(r);
      for (var u = 0; u < uKeys.length; u++) units += Number(r[uKeys[u]] || 0);
    } else if (p.type === 'special_goods') {
      var sKeys = Object.keys(r);
      for (var s = 0; s < sKeys.length; s++) spec += Number(r[sKeys[s]] || 0);
    } else if (p.type === 'guildResources') {
      var gKeys = Object.keys(r);
      for (var g = 0; g < gKeys.length; g++) {
        if (gKeys[g] === 'clan_power') power += Number(r[gKeys[g]] || 0);
        else guildGoods += Number(r[gKeys[g]] || 0);
      }
    } else if (p.type === 'resources') {
      var keys = Object.keys(r);
      for (var k = 0; k < keys.length; k++) {
        var key = keys[k];
        var val = Number(r[key] || 0);
        if (!(val > 0)) continue;
        if (key === 'strategy_points') fp += (bData && bData.type === 'greatbuilding') ? val : Math.round(val * fpFactor);
        else if (key === 'premium') dia += val;
        else if (key === 'supplies') supplies += val;
        else if (key === 'money') money += val;
        else if (key === 'medals') medals += val;
        else if (goodsDict[key] || key.indexOf('good') !== -1) goods += val;
      }
    }
  }

  var chips = [];
  if (dia > 0) chips.push(dia + ' 💎');
  if (fp > 0) chips.push(fp + ' BV');
  if (goods > 0) chips.push(goods + ' zboží');
  if (guildGoods > 0) chips.push(guildGoods + ' cech. zb.');
  if (spec > 0) chips.push(spec + ' spec.');
  if (frags > 0) chips.push(frags + '× úlomek');
  if (items > 0) chips.push(items + '× předmět');
  if (units > 0) chips.push(Math.round(units) + '× jedn.');
  if (chips.length === 0) {
    if (supplies > 0) chips.push('Zásoby');
    if (money > 0) chips.push('Mince');
    if (medals > 0) chips.push('Medaile');
    if (power > 0) chips.push('Síla cechu');
  }
  if (chips.length === 0 && raw && raw.type === 'random_production') chips.push('Náhodná výroba');
  return { label: chips.slice(0, 3).join(' • ') || 'Hotovo', fp: fp, score: dia * 1000 + fp * 10 + goods + guildGoods + frags * 5 + units * 3 };
};

PMD.getCollectableTargetSub = function (buildingId, raw, bData) {
  var dur = PMD.formatProdDuration(PMD.getRawProductionDurationSec(raw));
  var sum = PMD.summarizeCollectableReward(bData, raw);
  return '✅ ' + (dur ? (dur + ' • ') : '') + sum.label;
};

PMD.getCollectableBuildings = function () {
  if (!globalThis.FH || !FH.Main || FH.ActiveMap === 'OtherPlayer') return [];
  if (typeof CityMap === 'undefined' || !CityMap.buildingData) {
    if (!PMD.prepareCityBuildingData()) return [];
  }
  var bMap = CityMap.buildingData || {};
  var rawMap = FH.Main.CityMapData || {};
  var nowSec = PMD.getNowUnixSec();
  var list = [];

  var ids = Object.keys(bMap);
  for (var i = 0; i < ids.length; i++) {
    var b = bMap[ids[i]];
    if (!b) continue;
    var raw = rawMap[b.id];
    if (!PMD.isRawBuildingCollectable(raw, b, nowSec)) continue;
    var durLabel = PMD.formatProdDuration(PMD.getRawProductionDurationSec(raw));
    var reward = PMD.summarizeCollectableReward(b, raw);
    list.push({
      id: b.id,
      name: b.name || (raw && raw.cityentity_id) || ('#' + b.id),
      isPolivated: b.state ? b.state.isPolivated : undefined,
      durLabel: durLabel,
      rewardLabel: reward.label,
      score: reward.score
    });
  }

  list.sort(function (a, b) {
    if (b.score !== a.score) return b.score - a.score;
    return String(a.name).localeCompare(String(b.name), 'cs');
  });
  return list;
};

PMD.escapeHtmlText = function (str) {
  return String(str == null ? '' : str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
};

PMD.insertCustomExtraTabs = function (collectCount, diaCount, activeTabId) {
  if (!globalThis.jQuery || !globalThis.FH || FH.ActiveMap === 'OtherPlayer') return;
  var $ul = $('#citymapExtraBody .tabs ul.horizontal');
  if ($ul.length === 0) return;

  $ul.find('li.pm-collectable-tab, li.pm-diabuildings-tab').remove();
  if (activeTabId === 'collectable' || activeTabId === 'pm_diamonds') $ul.find('li').removeClass('active');

  var colCls = 'pm-collectable-tab' + (activeTabId === 'collectable' ? ' active' : '') + (collectCount > 0 ? ' has-ready' : '');
  var $colLi = $('<li class="' + colCls + '" data-original-title="Dokončené výroby ke sběru" onclick="CityMap.buildingGroupList(\'collectable\')"><span>📦 ' + collectCount + '</span></li>');

  var diaCls = 'pm-diabuildings-tab' + (activeTabId === 'pm_diamonds' ? ' active' : '') + (diaCount > 0 ? ' has-dia' : '');
  var $diaLi = $('<li class="' + diaCls + '" data-original-title="Budovy s vylosovanými diamanty (hotové i běžící)" onclick="CityMap.buildingGroupList(\'pm_diamonds\')"><span>💎 ' + diaCount + '</span></li>');

  var $after = $ul.find('li[onclick*="\'decayed\'"], li[onclick*="\'ascendable\'"], li[onclick*="\'limited\'"]').last();
  if ($after.length > 0) {
    $colLi.insertAfter($after);
    $diaLi.insertAfter($colLi);
  } else {
    $ul.prepend($diaLi);
    $ul.prepend($colLi);
  }

  if (typeof $colLi.tooltip === 'function') {
    try { $colLi.tooltip({ container: 'body' }); $diaLi.tooltip({ container: 'body' }); } catch (e) {}
  }
  PMD.lastKnownCollectableCount = collectCount;
  PMD.lastKnownDiaTabCount = diaCount;
};

PMD.renderDiaExtraTable = function (diaItems, savedFilter) {
  if (!globalThis.jQuery) return;
  var totalDia = 0;
  for (var t = 0; t < diaItems.length; t++) totalDia += diaItems[t].diamonds;
  var headExtra = totalDia > 0 ? (' — celkem +' + totalDia + ' 💎') : '';
  $('#citymapExtra .title').text('Budovy s diamanty (' + diaItems.length + headExtra + ')');

  var html = [
    '<table class="foe-table text-smaller"><thead><tr>',
    '<th>Budova</th>',
    '<th class="text-right tdmin">Diamanty</th>',
    '<th class="text-right tdmin">Stav</th>',
    '</tr></thead><tbody>'
  ];

  if (diaItems.length === 0) {
    html.push('<tr><td colspan="3" class="pm-col-empty">Žádná studánka ani jiná budova teď nemá v běžící či hotové výrobě diamanty.</td></tr>');
  } else {
    for (var i = 0; i < diaItems.length; i++) {
      var it = diaItems[i];
      var bgTag = it.isBg2x ? '<span class="pm-col-dur" title="Lze zdvojnásobit Modrou galaxií">2× MG</span>' : '';
      var stText = it.isReady ? '✅ Hotovo' : ('⏳ ' + (it.timeLabel || 'běží'));
      var stCls = it.isReady ? 'pm-dia-ready' : 'pm-dia-wait';
      var searchKey = (it.name + ' ' + it.diamonds + ' ' + stText).toLowerCase();
      html.push(
        '<tr data-pm-bid="' + it.id + '" data-name="' + PMD.escapeHtmlText(searchKey) + '" onmouseenter="CityMap.hoverHighlightBuilding(' + it.id + ', true)" onmouseleave="CityMap.hoverHighlightBuilding(' + it.id + ', false)">' +
        '<td>' + PMD.escapeHtmlText(it.name) + bgTag + '</td>' +
        '<td class="text-right pm-dia-amt">+' + it.diamonds + ' 💎</td>' +
        '<td class="text-right ' + stCls + '">' + PMD.escapeHtmlText(stText) + '</td>' +
        '</tr>'
      );
    }
  }
  html.push('</tbody></table>');

  var $oldTable = $('#citymapExtraBody table.foe-table');
  if ($oldTable.length > 0) $oldTable.replaceWith(html.join(''));
  else $('#citymapExtraBody').append(html.join(''));

  var $rows = $('#citymapExtraBody .foe-table tbody tr[data-pm-bid]');
  var $inp = $('#citymapExtraBody .nameFilter');
  $inp.off('input').val(savedFilter || '').on('input', function () {
    var term = String(this.value || '').toLowerCase();
    $rows.each(function () {
      var dn = this.getAttribute('data-name') || '';
      this.style.display = dn.indexOf(term) !== -1 ? '' : 'none';
    });
  }).trigger('input');
};

PMD.renderCollectableExtraTable = function (items, savedFilter) {
  if (!globalThis.jQuery) return;
  $('#citymapExtra .title').text('Dokončené výroby ke sběru (' + items.length + ')');

  var html = [
    '<table class="foe-table text-smaller"><thead><tr>',
    '<th class="pm-col-mot"></th>',
    '<th>Budova</th>',
    '<th class="text-right tdmin">Ke sběru</th>',
    '</tr></thead><tbody>'
  ];

  if (items.length === 0) {
    html.push('<tr><td colspan="3" class="pm-col-empty">Žádná budova teď nemá dokončenou výrobu ke sběru.</td></tr>');
  } else {
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      var searchKey = (it.name + ' ' + it.durLabel + ' ' + it.rewardLabel).toLowerCase();
      var mot = it.isPolivated === true ? '★' : (it.isPolivated === false ? '☆' : '');
      var durHtml = it.durLabel ? ('<span class="pm-col-dur">' + PMD.escapeHtmlText(it.durLabel) + '</span>') : '';
      html.push(
        '<tr data-pm-bid="' + it.id + '" data-name="' + PMD.escapeHtmlText(searchKey) + '" onmouseenter="CityMap.hoverHighlightBuilding(' + it.id + ', true)" onmouseleave="CityMap.hoverHighlightBuilding(' + it.id + ', false)">' +
        '<td class="pm-col-mot">' + mot + '</td>' +
        '<td>' + PMD.escapeHtmlText(it.name) + durHtml + '</td>' +
        '<td class="text-right pm-col-reward">' + PMD.escapeHtmlText(it.rewardLabel) + '</td>' +
        '</tr>'
      );
    }
  }
  html.push('</tbody></table>');

  var $oldTable = $('#citymapExtraBody table.foe-table');
  if ($oldTable.length > 0) $oldTable.replaceWith(html.join(''));
  else $('#citymapExtraBody').append(html.join(''));

  var $rows = $('#citymapExtraBody .foe-table tbody tr[data-pm-bid]');
  var $inp = $('#citymapExtraBody .nameFilter');
  $inp.off('input').val(savedFilter || '').on('input', function () {
    var term = String(this.value || '').toLowerCase();
    $rows.each(function () {
      var dn = this.getAttribute('data-name') || '';
      this.style.display = dn.indexOf(term) !== -1 ? '' : 'none';
    });
  }).trigger('input');
};

PMD.tickCollectableTabBadge = function () {
  if (!globalThis.jQuery || $('#citymapExtra').length === 0 || FH.ActiveMap === 'OtherPlayer') return;
  var items = PMD.getCollectableBuildings();
  var diaItems = (typeof PMD.getDiamondProducingBuildings === 'function') ? PMD.getDiamondProducingBuildings() : [];
  if (items.length === PMD.lastKnownCollectableCount && diaItems.length === PMD.lastKnownDiaTabCount) return;
  var activeId = PMD.getActiveExtraTabId();
  if (activeId === 'collectable' || activeId === 'pm_diamonds') {
    PMD.refreshOpenExtraPanel();
  } else {
    PMD.insertCustomExtraTabs(items.length, diaItems.length, activeId);
  }
};

PMD.installCollectableTabHook = function () {
  if (PMD.collectableTabHooked) return true;
  if (typeof CityMap === 'undefined' || typeof CityMap.buildingGroupList !== 'function') return false;

  var baseFn = CityMap.buildingGroupList;
  CityMap.buildingGroupList = async function (type) {
    var ownCity = Boolean(globalThis.FH && FH.ActiveMap !== 'OtherPlayer');
    if ((type === 'collectable' || type === 'pm_diamonds') && ownCity) {
      var savedFilter = globalThis.jQuery ? ($('#citymapExtraBody .nameFilter').val() || '') : '';
      PMD.prepareCityBuildingData();
      var readyItems = PMD.getCollectableBuildings();
      var diaItems = (typeof PMD.getDiamondProducingBuildings === 'function') ? PMD.getDiamondProducingBuildings() : [];
      var res = await baseFn.call(this, 'all');
      PMD.insertCustomExtraTabs(readyItems.length, diaItems.length, type);
      if (type === 'pm_diamonds') PMD.renderDiaExtraTable(diaItems, savedFilter);
      else PMD.renderCollectableExtraTable(readyItems, savedFilter);
      if (typeof PMD.syncSelectedRowInExtra === 'function') PMD.syncSelectedRowInExtra();
      return res;
    }

    var out = await baseFn.apply(this, arguments);
    if (ownCity) {
      var list = PMD.getCollectableBuildings();
      var dList = (typeof PMD.getDiamondProducingBuildings === 'function') ? PMD.getDiamondProducingBuildings() : [];
      PMD.insertCustomExtraTabs(list.length, dList.length, type || 'limited');
    }
    if (typeof PMD.syncSelectedRowInExtra === 'function') PMD.syncSelectedRowInExtra();
    return out;
  };

  PMD.collectableTabHooked = true;
  return true;
};

PMD.bootCollectableTab = function () {
  PMD.injectCollectableTabStyles();
  if (!PMD.installCollectableTabHook()) {
    var tries = 0;
    var t = setInterval(function () {
      tries++;
      if (PMD.installCollectableTabHook() || tries > 80) clearInterval(t);
    }, 250);
  }
};

PMD.bootCollectableTab();
