# PmDiamanty (`pm-diamanty.js`) — Projektový deník

- **Autor:** © 2026 Created by Pavel Mareš
- **Typ projektu ve Staviteli:** `js_bundle` (`📜 JS Skript / Doplněk`)
- **Výstupní soubor:** `pm-diamanty.js` (vkládaný do `D:\ForgeHammer\js\pm-diamanty.js` přes `js/inject.js` a `Install-ForgeHammerUpdater.ps1`)

## Co projekt dělá
Samostatný rozšiřující modul pro doplněk **Forge Hammer** ve hře **Forge of Empires**, který v reálném čase sleduje, kategorizuje a sčítá veškeré příjmy (`+`) a výdaje (`-`) diamantů (`resources.premium`) napříč **všemi světy účtu současně**.

- Integruje vlastní tlačítko s **3D ikonou diamantu bez textu** přímo do postranního panelu Forge Hammeru (`FH.menu`) i do mřížky `Nastavení -> Obecné -> Obsah nabídky` (`#setting-pmDiamonds-Btn`).
- V odznáčku (`#pm-diamonds-counter`) přímo na ikoně v liště ukazuje živou **dnešní čistou bilanci** (zeleně `+`, modře `0`, červeně `-`) s automatickým nulováním o půlnoci.
- Přes `window.postMessage` most v `js/inject.js` ukládá data do společného `chrome.storage.local` rozšíření, takže všechny otevřené světy (`cz1`, `cz2`, `cz8`, ...) sdílejí jednu společnou pokladnu v reálném čase bez falešných duplicit.

## Architektura modulů (`src/*.js`)
1. `bundle.json` — Konfigurace spojování do `pm-diamanty.js` s IIFE obálkou a pojistkou `__PM_DIAMANTY_LOADED__`.
2. `src/01-state-bridge.js` — Datový model pokladny, `postMessage` most na `chrome.storage.local`, živá synchronizace mezi panely, kategorie vč. `Nákup za peníze` (`purchase`) a filtry (`includeExternal`, `includePurchases`).
3. `src/02-styles-icon.js` — Vektorová 3D ikona diamantu (data URI bez textu) a CSS styly pro postranní panel, nastavení i okno `FH.HTML.Box`.
4. `src/03-proxy-menu.js` — Vícevrstvé čtení diamantů (`FH.RessourceStock.premium` + `ResourcesUpdated`, `StartupService.getData`, `ResourceService`, `addRawHandler`, `addRawWsHandler` a explicitní `FH.proxy.addHandler(service, 'all', ...)`), přesná klasifikace `ItemStoreService.purchaseSlot` (CB obchod, QI, Expedice, Eventy) a registrace `pmDiamonds` do `FH.menu`.
5. `src/04-box-ui.js` — Nativní okno `PmDiamondsBox` přes `FH.HTML.Box` (4 KPI karty, rychlé filtry období/světa/směru/kategorie, přepínače `Mobil` a `Nákupy`, klikací změna kategorie přímo v tabulce Historie, poznámky, ruční zápis, Export CSV s UTF-8 BOM, záloha a import JSON).

## Poslední hotové změny
- **v1.0.1 (2026-12):** Oprava registrace síťových handlerů na dvoupaměťové `FH.proxy.addHandler(service, 'all', ...)` + přímé napojení na `FH.RessourceStock.premium` a `ResourcesUpdated` pro okamžité načtení stavu hned po `F5`; přidána přesná detekce herních obchodů `ItemStoreService` (CB obchod atd.), kategorie `Nákup za peníze` s přepínačem `Nákupy` a rychlá změna kategorie kliknutím na štítek v tabulce Historie.
