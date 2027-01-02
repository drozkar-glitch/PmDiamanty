// STAVITEL_JS_APP: PmDiamanty
// STAVITEL_JS_OUT: pm-diamanty.js

var PMD = globalThis.__PM_DIAMANTY_NS__ || (globalThis.__PM_DIAMANTY_NS__ = {});

PMD.ascendedMenuHooked = false;
PMD.ascendedProxyHooked = false;
PMD.ascendedRefreshTimer = null;
PMD.FIXED_BUILDING_TYPES = ['off_grid', 'impediment', 'outpost_ship', 'hub_main', 'hub_part', 'friends_tavern'];

PMD.ASCENDED_ICON_SVG = [
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">',
  '<defs>',
  '<radialGradient id="pmaGlow" cx="50%" cy="50%" r="50%">',
  '<stop offset="0%" stop-color="#fbbf24" stop-opacity="0.48"/>',
  '<stop offset="100%" stop-color="#b45309" stop-opacity="0"/>',
  '</radialGradient>',
  '<linearGradient id="pmaFrame" x1="0%" y1="0%" x2="100%" y2="100%">',
  '<stop offset="0%" stop-color="#fef3c7"/>',
  '<stop offset="45%" stop-color="#f59e0b"/>',
  '<stop offset="100%" stop-color="#78350f"/>',
  '</linearGradient>',
  '<linearGradient id="pmaGlass" x1="20%" y1="0%" x2="85%" y2="100%">',
  '<stop offset="0%" stop-color="#e0f2fe" stop-opacity="0.92"/>',
  '<stop offset="50%" stop-color="#7dd3fc" stop-opacity="0.42"/>',
  '<stop offset="100%" stop-color="#0369a1" stop-opacity="0.68"/>',
  '</linearGradient>',
  '<linearGradient id="pmaSand" x1="50%" y1="0%" x2="50%" y2="100%">',
  '<stop offset="0%" stop-color="#fef08a"/>',
  '<stop offset="55%" stop-color="#f59e0b"/>',
  '<stop offset="100%" stop-color="#b45309"/>',
  '</linearGradient>',
  '<linearGradient id="pmaArrow" x1="50%" y1="0%" x2="50%" y2="100%">',
  '<stop offset="0%" stop-color="#6ee7b7"/>',
  '<stop offset="50%" stop-color="#10b981"/>',
  '<stop offset="100%" stop-color="#065f46"/>',
  '</linearGradient>',
  '</defs>',
  '<circle cx="32" cy="32" r="29" fill="url(#pmaGlow)"/>',
  '<rect x="13" y="8" width="38" height="6" rx="3" fill="url(#pmaFrame)" stroke="#fde68a" stroke-width="1"/>',
  '<rect x="13" y="50" width="38" height="6" rx="3" fill="url(#pmaFrame)" stroke="#fde68a" stroke-width="1"/>',
  '<path d="M17,14 L17,50" stroke="url(#pmaFrame)" stroke-width="2.6" stroke-linecap="round"/>',
  '<path d="M47,14 L47,50" stroke="url(#pmaFrame)" stroke-width="2.6" stroke-linecap="round"/>',
  '<path d="M19,14 C19,24 27,29 30,32 C27,35 19,40 19,50 L45,50 C45,40 37,35 34,32 C37,29 45,24 45,14 Z" fill="url(#pmaGlass)" stroke="#bae6fd" stroke-width="1.2"/>',
  '<path d="M23,21 C24.5,25.5 28.5,28.5 32,30.5 C35.5,28.5 39.5,25.5 41,21 Z" fill="url(#pmaSand)"/>',
  '<line x1="32" y1="30.5" x2="32" y2="43" stroke="#fde047" stroke-width="2" stroke-linecap="round"/>',
  '<path d="M21,49 C22,43.5 27,40.5 32,40.5 C37,40.5 42,43.5 43,49 Z" fill="url(#pmaSand)"/>',
  '<path d="M22,16 C22,22 26,26 29,29" fill="none" stroke="#ffffff" stroke-width="1.5" stroke-linecap="round" stroke-opacity="0.7"/>',
  '<polygon points="49,6 59,17 53.5,17 53.5,28 44.5,28 44.5,17 39,17" fill="url(#pmaArrow)" stroke="#d1fae5" stroke-width="1.2" stroke-linejoin="round"/>',
  '</svg>'
].join('');

PMD.ASCENDED_ICON_DATA_URI = 'data:image/svg+xml;utf8,' + encodeURIComponent(PMD.ASCENDED_ICON_SVG);

PMD.injectAscendedStyles = function () {
  if (document.getElementById('pm-ascended-hud-styles')) return;

  var css = [
    '#pmAscended-Btn > span.pm-asc-btn-icon,',
    '#setting-pmAscended-Btn > span {',
    '  display: block;',
    '  width: 100%;',
    '  height: 100%;',
    '  background-image: url("' + PMD.ASCENDED_ICON_DATA_URI + '") !important;',
    '  background-repeat: no-repeat !important;',
    '  background-position: center center !important;',
    '  background-size: 78% 78% !important;',
    '  cursor: pointer;',
    '}',
    '#pmAscended-Btn:hover > span.pm-asc-btn-icon,',
    '#setting-pmAscended-Btn:hover > span {',
    '  filter: brightness(1.15) drop-shadow(0 0 5px rgba(251, 191, 36, 0.65));',
    '}',
    '#pm-ascended-counter.hud-counter {',
    '  pointer-events: none;',
    '  font-weight: 700;',
    '  letter-spacing: -0.2px;',
    '  padding: 0 4px;',
    '  min-width: 16px;',
    '  text-align: center;',
    '  transition: background-color 0.2s ease, color 0.2s ease;',
    '}',
    '#pm-ascended-counter.pm-asc-cnt-danger {',
    '  background: linear-gradient(180deg, #ef4444, #991b1b) !important;',
    '  color: #ffffff !important;',
    '  border: 1px solid #fca5a5 !important;',
    '}',
    '#pm-ascended-counter.pm-asc-cnt-warn {',
    '  background: linear-gradient(180deg, #f59e0b, #b45309) !important;',
    '  color: #ffffff !important;',
    '  border: 1px solid #fde68a !important;',
    '}',
    '#citymapExtraBody .foe-table tbody tr {',
    '  cursor: pointer;',
    '  transition: background-color 0.14s ease;',
    '}',
    '#citymapExtraBody .foe-table tbody tr.pm-city-target-selected {',
    '  background: rgba(245, 158, 11, 0.26) !important;',
    '  box-shadow: inset 3px 0 0 #fbbf24;',
    '}',
    '#citymapExtraBody .foe-table tbody tr.pm-city-target-selected td:first-child {',
    '  color: #fde68a !important;',
    '  font-weight: 700;',
    '}',
    '#citymapExtraBody .foe-table tbody tr.pm-city-target-selected td:first-child::before {',
    '  content: "🎯 ";',
    '}'
  ].join('\n');

  var styleEl = document.createElement('style');
  styleEl.id = 'pm-ascended-hud-styles';
  styleEl.textContent = css;
  (document.head || document.documentElement).appendChild(styleEl);
};

PMD.isMetaLimitedBuilding = function (meta) {
  var lim = meta && meta.components && meta.components.AllAge && meta.components.AllAge.limited;
  var cfg = lim && lim.config;
  if (!cfg) return false;
  return cfg.expireTime !== undefined || cfg.collectionAmount !== undefined;
};

PMD.getNowUnixSec = function () {
  if (globalThis.FH && FH.GameTime && typeof FH.GameTime.get === 'function') {
    var gt = Number(FH.GameTime.get());
    if (gt > 1000000000) return gt;
  }
  return Math.floor(Date.now() / 1000);
};

PMD.getAscendedSummary = function () {
  var res = { ready: false, decayedCount: 0, soonCount: 0, limitedCount: 0, nearestName: '', nearestSec: 0 };
  if (!globalThis.FH || !FH.Main || !FH.Main.CityMapData || !FH.Main.CityEntities) return res;
  var entities = FH.Main.CityEntities;
  var mapVals = Object.values(FH.Main.CityMapData);
  if (mapVals.length === 0 || Object.keys(entities).length === 0) return res;

  res.ready = true;
  var nowSec = PMD.getNowUnixSec();
  var soonLimitSec = nowSec + 48 * 3600;

  for (var i = 0; i < mapVals.length; i++) {
    var raw = mapVals[i];
    if (!raw || !raw.cityentity_id) continue;
    var meta = entities[raw.cityentity_id];
    if (!meta || meta.type === 'street' || PMD.FIXED_BUILDING_TYPES.indexOf(meta.type) !== -1) continue;

    if (raw.decayedFromCityEntityId !== undefined) {
      res.decayedCount++;
      continue;
    }
    if (PMD.isMetaLimitedBuilding(meta)) {
      res.limitedCount++;
      var decayAt = (raw.type === 'generic_building' && raw.state && raw.state.decaysAt !== undefined)
        ? Number(raw.state.decaysAt)
        : 0;
      if (decayAt > 0) {
        if (decayAt <= soonLimitSec) res.soonCount++;
        if (res.nearestSec === 0 || decayAt < res.nearestSec) {
          res.nearestSec = decayAt;
          res.nearestName = meta.name || raw.cityentity_id;
        }
      }
    }
  }
  return res;
};

PMD.updateAscendedHudCounter = function () {
  if (!globalThis.jQuery) return;
  var $cnt = $('#pm-ascended-counter');
  if ($cnt.length === 0) return;

  var s = PMD.getAscendedSummary();
  if (!s.ready) {
    $cnt.hide();
    return;
  }

  $cnt.removeClass('pm-asc-cnt-danger pm-asc-cnt-warn');
  if (s.decayedCount > 0) {
    $cnt.text(String(s.decayedCount)).addClass('pm-asc-cnt-danger').show();
  } else if (s.soonCount > 0) {
    $cnt.text(String(s.soonCount)).addClass('pm-asc-cnt-warn').show();
  } else if (s.limitedCount > 0) {
    $cnt.text(String(s.limitedCount)).show();
  } else {
    $cnt.text('0').hide();
  }

  var tipParts = ['Aktivní: ' + s.limitedCount, 'Do 48 h: ' + s.soonCount, 'Spadlé: ' + s.decayedCount];
  if (s.nearestName && s.nearestSec > 0 && typeof globalThis.moment === 'function') {
    tipParts.push('Nejbližší: ' + s.nearestName + ' (' + moment.unix(s.nearestSec).fromNow() + ')');
  }
  $('#pmAscended-Btn').attr('data-pma-summary', tipParts.join(' | '));
};

PMD.prepareCityBuildingData = function () {
  if (typeof CityMap === 'undefined' || typeof CityBuildings === 'undefined') return false;
  if (!globalThis.FH || !FH.Main || !FH.Main.CityEntities || Object.keys(FH.Main.CityEntities).length === 0) return false;

  if (FH.ActiveMap === 'OtherPlayer' && CityMap.OtherPlayer && CityMap.OtherPlayer.mapData && Object.keys(CityMap.OtherPlayer.mapData).length > 0) {
    CityMap.buildingData = CityBuildings.createBuildings(Object.values(CityMap.OtherPlayer.mapData));
    return true;
  }
  if (!FH.Main.CityMapData || Object.keys(FH.Main.CityMapData).length === 0) return false;
  CityMap.buildingData = CityBuildings.createBuildings(Object.values(FH.Main.CityMapData));
  return true;
};

PMD.getActiveExtraTabId = function () {
  if (!globalThis.jQuery) return 'limited';
  var onclickAttr = $('#citymapExtraBody .tabs li.active').attr('onclick') || '';
  var m = String(onclickAttr).match(/buildingGroupList\(['"]([^'"]+)['"]\)/);
  return (m && m[1]) ? m[1] : 'limited';
};

PMD.refreshOpenExtraPanel = async function () {
  if (!globalThis.jQuery || $('#citymapExtra').length === 0) return;
  var activeEl = document.activeElement;
  if (activeEl && activeEl.classList && activeEl.classList.contains('nameFilter')) return;
  if (!PMD.prepareCityBuildingData()) return;
  var tabId = PMD.getActiveExtraTabId();
  try {
    await CityMap.buildingGroupList(tabId);
    if (typeof PMD.syncSelectedRowInExtra === 'function') PMD.syncSelectedRowInExtra();
  } catch (e) {}
};

PMD.toggleAscendedPanel = async function () {
  if (!globalThis.jQuery || !globalThis.FH) return;
  if ($('#citymapExtra').length > 0) {
    if (typeof PMD.clearCityTarget === 'function') PMD.clearCityTarget();
    if (FH.HTML && typeof FH.HTML.CloseOpenBox === 'function') FH.HTML.CloseOpenBox('citymapExtra');
    else $('#citymapExtra').remove();
    return;
  }

  if (!PMD.prepareCityBuildingData()) {
    if (FH.HTML && typeof FH.HTML.ShowToastMsg === 'function') {
      FH.HTML.ShowToastMsg({
        head: 'Povznesené budovy',
        text: 'Data města se ještě načítají — zkus kliknout za okamžik.',
        type: 'info',
        hideAfter: 2500
      });
    }
    return;
  }

  if (FH.HTML && typeof FH.HTML.AddCssFile === 'function') {
    FH.HTML.AddCssFile('citymap');
  }
  if ($('#citymapExtra').length === 0 && FH.HTML && typeof FH.HTML.Box === 'function') {
    var boxTitle = (typeof FH.t === 'function') ? FH.t('Boxes.CityMap.limited') : 'Ascended/limited buildings';
    FH.HTML.Box({
      id: 'citymapExtra',
      title: boxTitle,
      dragdrop: true,
      auto_close: true,
      resize: true,
      minimize: true,
      popout: true
    });
  }

  try {
    await CityMap.buildingGroupList('limited');
    PMD.updateAscendedHudCounter();
    if (typeof PMD.syncSelectedRowInExtra === 'function') PMD.syncSelectedRowInExtra();
  } catch (e) {
    console.error('[PM] Chyba při otevírání přehledu povznesených budov:', e);
  }
};

PMD.scheduleAscendedDataRefresh = function (delayMs) {
  if (PMD.ascendedRefreshTimer) clearTimeout(PMD.ascendedRefreshTimer);
  var wait = (typeof delayMs === 'number' && delayMs >= 0) ? delayMs : 650;
  PMD.ascendedRefreshTimer = setTimeout(function () {
    PMD.ascendedRefreshTimer = null;
    PMD.updateAscendedHudCounter();
    if (typeof PMD.updateDiaWellsHudCounter === 'function') PMD.updateDiaWellsHudCounter();
    if (typeof PMD.refreshDiaWellsRadarData === 'function') PMD.refreshDiaWellsRadarData();
    if (typeof PMD.refreshActiveCityTargetData === 'function') PMD.refreshActiveCityTargetData();
    PMD.refreshOpenExtraPanel();
  }, wait);
};

PMD.installAscendedProxyHooks = function () {
  if (PMD.ascendedProxyHooked) return true;
  if (!globalThis.FH || !FH.proxy || typeof FH.proxy.addCustomHandler !== 'function') return false;
  var trigger = function () { PMD.scheduleAscendedDataRefresh(650); };
  var fastTrigger = function () { PMD.scheduleAscendedDataRefresh(220); };
  FH.proxy.addCustomHandler('CityMapUpdated', fastTrigger);
  FH.proxy.addCustomHandler('InventoryUpdated', trigger);
  FH.proxy.addCustomHandler('ActiveMapUpdated', function () { PMD.updateAscendedHudCounter(); });
  if (typeof FH.proxy.addHandler === 'function') {
    FH.proxy.addHandler('StartupService', 'getData', trigger);
    FH.proxy.addHandler('CityMapService', 'all', trigger);
    FH.proxy.addHandler('CityProductionService', 'all', fastTrigger);
  }
  PMD.ascendedProxyHooked = true;
  return true;
};

PMD.registerAscendedMenuButton = function () {
  if (PMD.ascendedMenuHooked) return true;
  if (!globalThis.FH || !FH.menu || !globalThis.jQuery) return false;

  var prevBuild = FH.menu.BuildItemsData;
  FH.menu.BuildItemsData = function () {
    var list = typeof prevBuild === 'function' ? prevBuild.apply(this, arguments) : [];
    if (!list.some(function (x) { return x && x.id === 'pmAscended'; })) {
      list.push({
        id: 'pmAscended',
        title: 'Povznesené a limitované budovy',
        description: 'Přímé otevření přehledu povznesených/limitovaných budov bez velké mapy města. Kliknutí na řádek rozsvítí terč 🎯 přímo nad budovou ve městě.'
      });
    }
    return list;
  };
  FH.menu.ItemsData = FH.menu.BuildItemsData();

  FH.menu.pmAscended_Btn = function () {
    var btn = FH.menu.MakeButton('pmAscended');
    var $icon = $('<span class="pm-asc-btn-icon" />').on('click', function () {
      PMD.toggleAscendedPanel();
    });
    btn.append($icon, $('<span id="pm-ascended-counter" class="hud-counter" style="display:none">0</span>'));
    setTimeout(function () { PMD.updateAscendedHudCounter(); }, 0);
    return btn;
  };

  var hiddenRaw = (FH.Storage && typeof FH.Storage.getItem === 'function') ? FH.Storage.getItem('MenuHiddenItems') : null;
  var hiddenArr = [];
  if (hiddenRaw) { try { hiddenArr = JSON.parse(hiddenRaw) || []; } catch (e) { hiddenArr = []; } }

  if (Array.isArray(FH.menu.Items) && FH.menu.Items.indexOf('pmAscended') === -1 && hiddenArr.indexOf('pmAscended') === -1) {
    var diaIdx = FH.menu.Items.indexOf('pmDiamonds');
    if (diaIdx !== -1) FH.menu.Items.splice(diaIdx + 1, 0, 'pmAscended');
    else FH.menu.Items.unshift('pmAscended');
  }

  window.addEventListener('forgehammer#menu_loaded', function () { PMD.updateAscendedHudCounter(); });
  window.addEventListener('forgehammer#StartUpDone', function () { PMD.scheduleAscendedDataRefresh(); });
  window.addEventListener('forgehammer#loaded', function () { PMD.scheduleAscendedDataRefresh(); });

  if (($('#forgehammer-hud-slider').length > 0 || $('#menu_boxBody').length > 0) && $('#pmAscended-Btn').length === 0) {
    if (hiddenArr.indexOf('pmAscended') === -1 && typeof FH.menu.SwitchMenu === 'function') {
      FH.menu.SwitchMenu((FH.Main && FH.Main.SelectedMenu) ? FH.Main.SelectedMenu : (FH.menu.selectedMenu || 'RightBar'));
    }
  }

  PMD.ascendedMenuHooked = true;
  PMD.updateAscendedHudCounter();
  return true;
};

PMD.bootAscendedHudButton = function () {
  PMD.injectAscendedStyles();
  if (!PMD.installAscendedProxyHooks() || !PMD.registerAscendedMenuButton()) {
    var tries = 0;
    var t = setInterval(function () {
      tries++;
      if ((PMD.installAscendedProxyHooks() && PMD.registerAscendedMenuButton()) || tries > 80) {
        clearInterval(t);
      }
    }, 250);
  }
  setTimeout(function () { PMD.updateAscendedHudCounter(); }, 2500);
  setInterval(function () {
    PMD.updateAscendedHudCounter();
    if (typeof PMD.tickCollectableTabBadge === 'function') PMD.tickCollectableTabBadge();
  }, 15000);
};

PMD.bootAscendedHudButton();
