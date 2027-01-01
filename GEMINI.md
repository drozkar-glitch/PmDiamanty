# PmDiamanty (`pm-diamanty.js`) — Projektový deník (`GEMINI.md`)

- **Autor:** © 2026 Created by Pavel Mareš
- **Typ projektu ve Staviteli:** `js_bundle` (`📜 JS Skript / Doplněk`)
- **Výstupní soubor:** `pm-diamanty.js` (publikovaný přes GitHub; do `D:\ForgeHammer\js\pm-diamanty.js` jej stahuje automatický aktualizátor `Update-ForgeHammer.ps1` / `forge_hammer_sync.py`)

> **DŮLEŽITÉ PRAVIDLO PROSTŘEDÍ:** Do složky originálního doplňku **`D:\ForgeHammer`** (`[JEN ČÍST] ForgeHammer`) se z VS Code ani z AI skriptů **nikdy nesmí přímo zapisovat** — slouží výhradně ke čtení referenčního kódu Forge Hammeru. Veškeré změny se dělají pouze zde v `d:\VSProjekty\PmDiamanty` a odesílají na GitHub.

## Co projekt dělá
Samostatný rozšiřující modul pro doplněk **Forge Hammer** ve hře **Forge of Empires**, který v reálném čase sleduje, kategorizuje a sčítá veškeré příjmy (`+`) a výdaje (`-`) diamantů (`resources.premium`) napříč **všemi světy účtu současně**.

- Integruje vlastní tlačítko s **3D ikonou diamantu bez textu** přímo do postranního panelu Forge Hammeru (`FH.menu`) i do mřížky `Nastavení -> Obecné -> Obsah nabídky` (`#setting-pmDiamonds-Btn`).
- V odznáčku (`#pm-diamonds-counter`) přímo na ikoně v liště ukazuje živou **dnešní čistou bilanci** (zeleně `+`, modře `0`, červeně `-`) s automatickým nulováním o půlnoci.
- Přes `window.postMessage` most v `js/inject.js` ukládá data do společného `chrome.storage.local` rozšíření, takže všechny otevřené světy (`cz1`–`cz8`, ...) sdílejí jednu společnou pokladnu v reálném čase bez falešných duplicit.

## Architektura modulů (`src/*.js`)
1. `bundle.json` — Konfigurace spojování do `pm-diamanty.js` s IIFE obálkou a pojistkou `__PM_DIAMANTY_LOADED__`.
2. `src/01-state-bridge.js` — Datový model pokladny, kategorie vč. `Velkolepé budovy (VB bonusy)` (`gb`) a `Nákup za peníze` (`purchase`), čištění pasivních odskoků a zpětné dočištění starých záznamů z `Ostatní`.
3. `src/01a-storage-sync.js` — Bezpečný `postMessage` most na `chrome.storage.local` (6s timeout + retry, ochrana proti přepsání společné pokladny starým `window.localStorage` vedlejší domény světa a sledování ručně smazaných `deletedIds`).
4. `src/01b-stats-filters.js` — Časová období, filtry světů (`⭐ Hlavní svět CZ8` / `🌾 Farma`), filtr konkrétní akce (`actionFilter`) a výpočet souhrnů (`byCategory`, `byAction`, `byWorld`).
5. `src/02-styles-icon.js` — Vektorová 3D ikona diamantu (data URI bez textu) a CSS styly pro postranní panel, nastavení i okno `FH.HTML.Box`.
6. `src/03a1-noise-buildings.js` — Filtr šumových a čtecích `get*` paketů FoE, sledování kontextu a přesné čtení českých názvů budov při sběru města z `FH.Main.CityEntities` + `postData[0].requestData`.
7. `src/03a2-classifier.js` — Klasifikátor paketů FoE (`RewardService.collectReward` / `collectRewardSet`, Výzva Rivala a úkoly z `FH.Main.Quests`, `GuildRaids*`, `PVPArenaService`, `ResourceShopService`, kontrola `PlayerMain` u `ResourceService.getPlayerResourceBag` a množství `N×` u `ItemStoreService.purchaseSlot`).
8. `src/03b-proxy-menu.js` — Globální záchyt všech JSON paketů přes `FH.proxy.addHandler('all', 'all', ...)` + `addWsHandler('all', 'all', ...)`, napojení na `ResourcesUpdated` a registrace tlačítka `pmDiamonds` do `FH.menu`.
9. `src/04a-box-tables.js` — HTML tabulky pro 4 záložky (`📜 Historie`, `🔍 Podle akce`, `📊 Podle kategorií`, `🌍 Podle světů`) a export/import CSV + JSON.
10. `src/04b-box-ui.js` — Okno `PmDiamondsBox` přes `FH.HTML.Box`, KPI karty, filtry a obsluha událostí.

## Poslední hotové změny
- **v1.1.4 (2027-01-01):**
  - Odstraněno riziko přepsání společné pokladny `chrome.storage.local` starým `window.localStorage` z vedlejšího světa (`src/01a-storage-sync.js`, `src/03b-proxy-menu.js`): timeout `bridgeRequest` prodloužen z `1,2 s` na `6 s` s automatickým opakováním při načítání hry, při výpadku mostu (`loadedFromFallbackOnly`) je zakázán zápis fallbacku do `chrome.storage.local` i generování falešného rozdílového `MOBIL` záznamu, přidána podpora `deletedIds` pro trvalé ruční mazání napříč otevřenými záložkami, kompenzace pasivního odskoku v `collapsePhantomBounces` omezena přísně na `<= 45 s` (nikdy nemění `delta` samostatného herního nákupu) a doplněna jednorázová obnova 8 přepsaných záznamů z `1. 1. 2027` (vč. `-1 190` *Herní událost: Nákup 100× Dřevěné zvonky*).
- **v1.1.3 (2027-01-01):**
  - Univerzální odfiltrování všech čtecích `get*` metod a pasivních WebSocket událostí (`PMD.isReadOnlyCall` + čtení skutečné klientské akce přímo z `postData` v `03a1-noise-buildings.js` a `03a2-classifier.js`): čtecí pakety na pozadí (`QuestService.getQuestCategoryTimes`, `GuildBattlegroundService.getProvinces`, `FriendsTavernService.getSittingPlayersCount`, `BlueprintService.newContributionRewards`, `MessageService` aj.) již nikdy nepřebijí název skutečné akce a samy o sobě nikdy nevytvoří falešný herní výdej/příjem.
  - Rozšíření ochrany proti opožděným mezisvětovým ozvěnám cache otevřených záložek na `6 h` (včetně mezistavu `txBefore - 5` při hromadném sběru `CityProductionService.pickupAll` v `isStalePassiveEcho`, `03b-proxy-menu.js`) a automatické odstranění nulových falešných dvojic `+50 / -50` z čtecích metod v `collapsePhantomBounces` (`01-state-bridge.js`).
- **v1.1.2 (2026-12-29):**
  - Ochrana proti falešným pasivním odskokům mezi více současně otevřenými světy (`isStalePassiveEcho` v `src/03b-proxy-menu.js`): při `ResourcesUpdated` (např. přijatý obchod na tržišti přes WebSocket `trade_accepted` ve vedlejším panelu) se již nečte zastaralé `FH.RessourceStock.premium` z paměti a pasivní kontrola ignoruje opožděné ozvěny zůstatků, které už byly v posledních `35 s` zapsány aktivní akcí.
  - Automatické vyčištění existujících falešných dvojic odskoku (`collapsePhantomBounces` v `src/01-state-bridge.js`): pokud pasivní `external` záznam bez poznámky na pár vteřin vrátil zůstatek na předchozí hodnotu a bezprostředně následující herní záznam ho vykompenzoval (např. `-50 MOBIL` + `+100 CZ6` při nákupu `+50` dia), falešný `MOBIL` řádek se automaticky odstraní a navazující záznam se srovná na skutečnou změnu (`+50`).
- **v1.1.1 (2026-12-28):**
  - Přesné vyhodnocení `ResourceShopService.buyOffer` a `buyResources` podle skutečně nakoupené měny (`responseData.gains.resources` + `postData.requestData` + české názvy z `FH.Goods.Data[id].name`), takže nákupy měny v eventech (např. `-1 190` / `-2 995` dia za Dřevěné zvonky) se 100% zařadí do **`Eventy`** (`Herní událost: Nákup N× <měna>`) i tehdy, když bylo těsně předtím otevřené CB.
  - Rychlá 1-klik oprava starších `MOBIL` záznamů v tabulce Historie: při přepnutí kategorie z `Mobil / Mimo` např. na `Eventy` se záznamu automaticky přepíše svět z `MOBIL` na aktuální svět (`CZ8`) a vyčistí se obecný popis; navíc přibyla možnost kliknutím na odznak světa v řádku přímo změnit svět libovolného záznamu.
- **v1.1.0 (2026-12-28):**
  - Globální záchyt všech JSON služeb FoE (`FH.proxy.addHandler('all', 'all')` s přesným odfiltrováním čtecích `get*` dotazů na pozadí) a plné vyhodnocení **`RewardService` (`collectReward` / `collectRewardSet`)** pro 100% rozlišení odměn z CB, Hradu Himedži, Vesmírného transportéru, Létajícího ostrova, Semenné banky, Chrámu relikvií, QI / QI Passu, PvP Arény, Příhod i truhlic z inventáře.
  - Opraveno čtení českých názvů budov při sběru města přes `FH.Main.CityEntities[id].name` a `postData[0].requestData` (Studánka přání, Malá studánka přání, Fontána mládí, Vraní hnízdo aj.), rozlišení **Výzvy Rivala** a názvu úkolu z `FH.Main.Quests`, dvojité rozbalení `PlayerMain` v `ResourceService.getPlayerResourceBag`, množství `N×` v `ItemStoreService.purchaseSlot` a doplnění `GuildRaids*`, `PVPArenaService`, `ResourceShopService`, `ChallengeService`, `AutoAidService`, `OutpostService` a eventových miniher.
  - Přidána kategorie **`Velkolepé budovy (VB bonusy)`**, automatické zpětné přeřazení dřívějších záznamů z `Ostatní` (s respektováním ručně uzamčených kategorií `catLocked`), nová záložka **`🔍 Podle akce`** s proklikem na filtr konkrétní akce a rychlé filtry **`⭐ Hlavní svět (CZ8)`** / **`🌾 Farma (světy mimo CZ8)`**.
- **v1.0.1 (2026-12):** Oprava registrace síťových handlerů, přímé napojení na `FH.RessourceStock.premium` a `ResourcesUpdated`, detekce herních obchodů `ItemStoreService`, kategorie `Nákup za peníze` a rychlá změna kategorie kliknutím na štítek v tabulce Historie.
