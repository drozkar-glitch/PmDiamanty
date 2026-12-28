// STAVITEL_JS_APP: PmDiamanty
// STAVITEL_JS_OUT: pm-diamanty.js

var PMD = globalThis.__PM_DIAMANTY_NS__ || (globalThis.__PM_DIAMANTY_NS__ = {});

PMD.activeContext = { type: null, ts: 0 };

PMD.PURE_NOISE_SERVICES = {
  ResourceService: 1, TimeService: 1, TimerService: 1, TrackingService: 1,
  LogService: 1, MetadataService: 1, StaticDataService: 1, NoticeIndicatorService: 1,
  PerformanceService: 1, AnnouncementsService: 1, RankingService: 1,
  ConversationService: 1, ConversationSettingsService: 1, UnlockableFeatureService: 1,
  EmissaryService: 1, GuildBattlegroundStateService: 1, GuildBattlegroundSignalsService: 1,
  GuildExpeditionNotificationService: 1, FriendService: 1, LeagueService: 1,
  ChampionshipService: 1, TradeService: 1
};

PMD.READONLY_METHODS = {
  ItemStoreService: /^(getConfigs|getStore|updateUnlockConditions)$/,
  ItemShopService: /^getShop$/,
  ItemAuctionService: /^getAuction$/,
  FriendsTavernService: /^(getOtherTavernStates|getOtherTavern|getConfig)$/,
  OtherPlayerService: /^(getEventsPaginated|getNeighborList|getFriendsList|getClanMemberList|getSocialList|getAwaitingFriendRequestCount|getCityProtections|getOtherPlayerCityMapEntity|visitPlayer|newEvent)$/,
  ClanService: /^(getOwnClanData|getTreasury|getTreasuryBag|getTreasuryLogs)$/,
  GuildBattlegroundService: /^(getBattleground|getLeaderboard|getPlayerLeaderboard|getActions|getAction)$/,
  GuildBattlegroundBuildingService: /^getBuildings$/,
  GuildExpeditionService: /^(getOverview|getState|getContributionList|getSection|getUnlockCosts)$/,
  GuildRaidsService: /^(getState|getMemberActivityOverview)$/,
  GuildRaidsMapService: /^(getOverview|getNodeExtendedInfo|updateNodeCurrentProgress|updateState)$/,
  ArmyUnitManagementService: /^getArmyInfo$/,
  BattlefieldService: /^getArmyPreview$/,
  PVPArenaService: /^(getOverview|updateOpponents)$/,
  PvpArenaService: /^(getOverview|updateOpponents)$/,
  GreatBuildingsService: /^(getConstruction|getConstructionRanking|getContributions|getOtherPlayerOverview)$/,
  InventoryService: /^(getItems|getItemsByType|getItem|getItemAmount|getGreatBuildings|updateItem)$/,
  CityMapService: /^(getCityMap|getEntities|showEntityIcons|showAppliedBonus|updateEntity|moveEntities)$/,
  CityReconstructionService: /^getDraft$/,
  BonusService: /^(getBonuses|getLimitedBonuses)$/,
  BoostService: /^getAllBoosts$/,
  AllyService: /^(getAllies|getAssignedAllies)$/,
  HiddenRewardService: /^getOverview$/,
  ChallengeService: /^(getActiveChallenges|getOptions|updateTaskProgress)$/,
  CastleSystemService: /^getOverview$/,
  CampaignService: /^getProvinceData$/,
  OutpostService: /^getAll$/,
  AdvancementService: /^getAll$/,
  ResearchService: /^getProgress$/,
  ResourceShopService: /^getContexts$/,
  EventPassService: /^getPreview$/,
  GrandPrizeService: /^getGrandPrizes$/,
  ChestEventService: /^getOverview$/,
  IdleGameService: /^getState$/,
  PopGameService: /^getOverview$/,
  PresentGameService: /^getOverview$/
};

PMD.DIAMOND_FARM_BUILDINGS = [
  ['little_wishing_well', 'Malá studánka přání'],
  ['little_fountain_of_youth', 'Malá fontána mládí'],
  ['wishwell', 'Studánka přání'],
  ['wishing_well', 'Studánka přání'],
  ['wishingwell', 'Studánka přání'],
  ['fountain_of_youth', 'Fontána mládí'],
  ['fountainofyouth', 'Fontána mládí'],
  ['crows_nest', 'Vraní hnízdo'],
  ['crowsnest', 'Vraní hnízdo'],
  ['hedgemaze', 'Bludiště z živého plotu'],
  ['hedge_maze', 'Bludiště z živého plotu']
];

PMD.GB_DIAMOND_BUILDINGS = [
  ['seed_vault', 'Semenná banka'],
  ['seedvault', 'Semenná banka'],
  ['himeji', 'Hrad Himedži'],
  ['space_carrier', 'Vesmírný transportér'],
  ['spacecarrier', 'Vesmírný transportér'],
  ['flying_island', 'Létající ostrov'],
  ['blue_galaxy', 'Modrá galaxie'],
  ['bluegalaxy', 'Modrá galaxie']
];

PMD.readHammerPremium = function () {
  if (!globalThis.FH) return null;
  var stock = FH.RessourceStock || FH.ResourceStock;
  if (!stock || typeof stock !== 'object') return null;
  if (stock.premium !== undefined && stock.premium !== null && stock.premium !== '') {
    var num = Number(stock.premium);
    if (isFinite(num)) return Math.round(num);
  }
  return (typeof stock.money === 'number' && typeof stock.supplies === 'number') ? 0 : null;
};

PMD.setContext = function (type) { PMD.activeContext = { type: type, ts: Date.now() }; };
PMD.getRecentContext = function () {
  return (!PMD.activeContext || !PMD.activeContext.type || Date.now() - PMD.activeContext.ts > 900000) ? null : PMD.activeContext.type;
};

PMD.updateContextFromBatch = function (packets) {
  for (var i = 0; i < packets.length; i++) {
    var cls = packets[i].requestClass || '', mth = packets[i].requestMethod || '';
    if (cls.indexOf('GuildBattleground') === 0) PMD.setContext('cb');
    else if (cls === 'GuildExpeditionService') PMD.setContext('ge');
    else if (cls.indexOf('GuildRaids') === 0 || cls.indexOf('Quantum') === 0) PMD.setContext('qi');
    else if (cls === 'CampaignService' || cls === 'ProvinceService') PMD.setContext('map');
    else if (cls === 'OutpostService' || cls === 'AdvancementService') PMD.setContext('outpost');
    else if (cls === 'PVPArenaService' || cls === 'PvpArenaService') PMD.setContext('pvp');
    else if (cls === 'CityProductionService' && mth === 'pickupProduction') PMD.setContext(null);
  }
};

PMD.getPostReqList = function (pkt) {
  if (!pkt || !pkt.postData) return [];
  return Array.isArray(pkt.postData) ? pkt.postData : [pkt.postData];
};

PMD.findPostRequest = function (packets, predFn) {
  for (var i = 0; i < packets.length; i++) {
    var reqs = PMD.getPostReqList(packets[i]);
    for (var j = 0; j < reqs.length; j++) {
      var r = reqs[j];
      if (r && typeof r === 'object' && predFn(r, packets[i])) return r;
    }
  }
  return null;
};

PMD.isNoisePacket = function (pkt) {
  var cls = pkt.requestClass || '', mth = pkt.requestMethod || '';
  if (PMD.PURE_NOISE_SERVICES[cls]) return true;
  if (cls === 'QuestService' && mth === 'getUpdates') {
    var hasAct = PMD.findPostRequest([pkt], function (r) {
      return r.requestClass === 'QuestService' && /^(advanceQuest|completeQuest|collectReward|finishQuestCondition)$/i.test(r.requestMethod || '');
    });
    return !hasAct;
  }
  var rx = PMD.READONLY_METHODS[cls];
  return Boolean(rx && rx.test(mth));
};

PMD.resolveCityEntityId = function (entityId, cityEntityId) {
  if (cityEntityId) return String(cityEntityId);
  if (entityId != null && globalThis.FH && FH.Main && FH.Main.CityMapData && FH.Main.CityMapData[entityId]) {
    return String(FH.Main.CityMapData[entityId].cityentity_id || '');
  }
  return '';
};

PMD.resolveBuildingInfo = function (entityId, cityEntityId) {
  var ceId = PMD.resolveCityEntityId(entityId, cityEntityId);
  var lower = ceId.toLowerCase();
  var i, name = '';

  if (ceId && globalThis.FH && FH.Main) {
    if (FH.Main.CityEntities && FH.Main.CityEntities[ceId] && FH.Main.CityEntities[ceId].name) {
      name = String(FH.Main.CityEntities[ceId].name);
    } else if (FH.Main.BuildingNamesi18n && FH.Main.BuildingNamesi18n[ceId] && FH.Main.BuildingNamesi18n[ceId].name) {
      name = String(FH.Main.BuildingNamesi18n[ceId].name);
    }
  }
  for (i = 0; i < PMD.DIAMOND_FARM_BUILDINGS.length; i++) {
    if (lower.indexOf(PMD.DIAMOND_FARM_BUILDINGS[i][0]) !== -1) {
      return { name: name || PMD.DIAMOND_FARM_BUILDINGS[i][1], isDiamondFarm: true, isGb: false };
    }
  }
  for (i = 0; i < PMD.GB_DIAMOND_BUILDINGS.length; i++) {
    if (lower.indexOf(PMD.GB_DIAMOND_BUILDINGS[i][0]) !== -1) {
      return { name: name || PMD.GB_DIAMOND_BUILDINGS[i][1], isDiamondFarm: false, isGb: true };
    }
  }
  return { name: name, isDiamondFarm: false, isGb: false };
};

PMD.describeCityPickup = function (pkt, delta) {
  var mth = pkt.requestMethod || '';
  var isPickupAll = mth === 'pickupAll' || Boolean(PMD.findPostRequest([pkt], function (r) { return r.requestMethod === 'pickupAll'; }));
  if (isPickupAll || (delta === -5 && mth.toLowerCase().indexOf('pickup') !== -1)) {
    return {
      category: 'city',
      detail: delta === -5 ? 'Hromadný sběr města (5 dia)' : 'Hromadný sběr města (čistý zisk po -5 dia)'
    };
  }
  if (delta < 0) return { category: 'city', detail: 'Okamžité dokončení výroby ve městě' };

  var rd = pkt.responseData || {};
  var entities = Array.isArray(rd.updatedEntities) ? rd.updatedEntities : (Array.isArray(rd.cityEntities) ? rd.cityEntities : []);
  var farmNames = [], gbNames = [], allNames = [];
  var addInfo = function (info) {
    if (!info || !info.name) return;
    if (info.isDiamondFarm && farmNames.indexOf(info.name) === -1) farmNames.push(info.name);
    if (info.isGb && gbNames.indexOf(info.name) === -1) gbNames.push(info.name);
    if (allNames.indexOf(info.name) === -1) allNames.push(info.name);
  };

  for (var i = 0; i < entities.length; i++) {
    var ent = entities[i];
    if (ent && typeof ent === 'object') addInfo(PMD.resolveBuildingInfo(ent.id, ent.cityentity_id));
  }

  var reqs = PMD.getPostReqList(pkt);
  for (var rIdx = 0; rIdx < reqs.length; rIdx++) {
    var req = reqs[rIdx];
    var rawIds = (req && Array.isArray(req.requestData))
      ? (Array.isArray(req.requestData[0]) ? req.requestData[0] : req.requestData)
      : (Array.isArray(req) ? req : []);
    for (var j = 0; j < rawIds.length && j < 15; j++) {
      if (typeof rawIds[j] === 'number' || typeof rawIds[j] === 'string') addInfo(PMD.resolveBuildingInfo(rawIds[j], null));
    }
  }

  if (farmNames.length >= 1) return { category: 'city', detail: 'Sběr produkce: ' + farmNames.slice(0, 2).join(', ') };
  if (gbNames.length === 1 && allNames.length === 1) return { category: 'gb', detail: 'VB: ' + gbNames[0] };
  if (allNames.length >= 1 && allNames.length <= 2) return { category: 'city', detail: 'Sběr produkce: ' + allNames.join(', ') };
  return { category: 'city', detail: 'Sběr produkce ve městě' };
};
