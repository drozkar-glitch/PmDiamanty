# PmDiamanty (`pm-diamanty.js`) — Projektový deník

- **Autor:** © 2026 Created by Pavel Mareš
- **Typ projektu ve Staviteli:** `js_bundle` (`📜 JS Skript / Doplněk`)
- **Výstupní soubor:** `pm-diamanty.js` (vkládaný do `D:\ForgeHammer\js\pm-diamanty.js` přes `js/inject.js`)

## Co projekt dělá
Samostatný rozšiřující modul pro doplněk **Forge Hammer** ve hře **Forge of Empires**, který v reálném čase sleduje, kategorizuje a sčítá veškeré příjmy (`+`) a výdaje (`-`) diamantů (`resources.premium`) napříč **všemi světy účtu současně**.

- Integruje vlastní tlačítko s **3D ikonou diamantu bez textu** přímo do postranního panelu Forge Hammeru (`FH.menu`) i do mřížky `Nastavení -> Obecné -> Obsah nabídky` (`#setting-pmDiamonds-Btn`).
- V odznáčku (`#pm-diamonds-counter`) přímo na ikoně v liště ukazuje živou **dnešní čistou bilanci** (zeleně `+`, modře `0`, červeně `-`) s automatickým nulováním o půlnoci.
- Přes `window.postMessage` most v `js/inject.js` ukládá data do společného `chrome.storage.local` rozšíření, takže všechny otevřené světy (`cz1`, `cz2`, ...) sdílejí jednu společnou pokladnu v reálném čase bez falešných duplicit. Změny odehrané mimo PC prohlížeč se automaticky označí jako `Mimo prohlížeč (mobil)`.

## Architektura modulů (`src/*.js`)
1. `bundle.json` — Konfigurace spojování do `pm-diamanty.js` s IIFE obálkou a pojistkou `__PM_DIAMANTY_LOADED__`.
2. `src/01-state-bridge.js` — Datový model pokladny, `postMessage` most na `chrome.storage.local` (se zálohou do `localStorage`), živá synchronizace mezi otevřenými panely, filtry období (vč. 11denního kola CB) a výpočty souhrnů.
3. `src/02-styles-icon.js` — Vektorová 3D ikona diamantu (data URI bez textu) a CSS styly pro postranní panel, nastavení i okno `FH.HTML.Box`.
4. `src/03-proxy-menu.js` — Seskupování JSON balíčků z `FH.proxy.addHandler('all', ...)`, čtení `ResourceService.getPlayerResources`, kontextové zařazování akcí (CB, Expedice, QI, Sběr města vč. názvu budovy z `FH.Main.CityMapData` / `BuildingNamesi18n`, Příhody, Úkoly, Hrad/Mapa, Eventy, Boj/Vyjednávání, Obchod/Rozšíření, Mobil) a registrace `pmDiamonds` do `FH.menu`.
5. `src/04-box-ui.js` — Nativní okno `PmDiamondsBox` přes `FH.HTML.Box` (4 KPI karty, rychlé filtry období/světa/směru/kategorie, fulltext, 3 pohledy Historie / Kategorie / Světy, poznámky, ruční zápis, Export CSV s UTF-8 BOM pro Excel, záloha a import JSON).

## Ukládaná data
- `chrome.storage.local` (klíč `PmDiamanty_Ledger_<market>`, např. `PmDiamanty_Ledger_cz`): společná databáze zůstatku, seznamu světů a pole transakcí (až 25 000 záznamů).
- `localStorage` (`PmDiamanty_UiPrefs_<market>`): poslední zvolený filtr období a přepínač započítání mobilu.

## Poslední hotové změny
- **v1.0.0 (2026-12):** Prvotní sestavení kompletního modulu `PmDiamanty` se společnou pokladnou všech světů, tlačítkem v postranní liště Hammeru s odznáčkem denní bilance a oknem statistik.
