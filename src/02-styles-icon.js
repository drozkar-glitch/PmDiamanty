// STAVITEL_JS_APP: PmDiamanty
// STAVITEL_JS_OUT: pm-diamanty.js

var PMD = globalThis.__PM_DIAMANTY_NS__ || (globalThis.__PM_DIAMANTY_NS__ = {});

PMD.ICON_SVG = [
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">',
  '<defs>',
  '<radialGradient id="gGlow" cx="50%" cy="48%" r="50%">',
  '<stop offset="0%" stop-color="#38bdf8" stop-opacity="0.45"/>',
  '<stop offset="100%" stop-color="#0284c7" stop-opacity="0"/>',
  '</radialGradient>',
  '<linearGradient id="gTopL" x1="0%" y1="0%" x2="100%" y2="100%">',
  '<stop offset="0%" stop-color="#e0f2fe"/>',
  '<stop offset="100%" stop-color="#38bdf8"/>',
  '</linearGradient>',
  '<linearGradient id="gTopM" x1="50%" y1="0%" x2="50%" y2="100%">',
  '<stop offset="0%" stop-color="#ffffff"/>',
  '<stop offset="100%" stop-color="#7dd3fc"/>',
  '</linearGradient>',
  '<linearGradient id="gTopR" x1="0%" y1="0%" x2="100%" y2="100%">',
  '<stop offset="0%" stop-color="#7dd3fc"/>',
  '<stop offset="100%" stop-color="#0284c7"/>',
  '</linearGradient>',
  '<linearGradient id="gBotL" x1="0%" y1="0%" x2="100%" y2="100%">',
  '<stop offset="0%" stop-color="#38bdf8"/>',
  '<stop offset="100%" stop-color="#0369a1"/>',
  '</linearGradient>',
  '<linearGradient id="gBotM" x1="50%" y1="0%" x2="50%" y2="100%">',
  '<stop offset="0%" stop-color="#7dd3fc"/>',
  '<stop offset="55%" stop-color="#0ea5e9"/>',
  '<stop offset="100%" stop-color="#1e3a8a"/>',
  '</linearGradient>',
  '<linearGradient id="gBotR" x1="0%" y1="0%" x2="100%" y2="100%">',
  '<stop offset="0%" stop-color="#0284c7"/>',
  '<stop offset="100%" stop-color="#172554"/>',
  '</linearGradient>',
  '</defs>',
  '<circle cx="32" cy="33" r="29" fill="url(#gGlow)"/>',
  '<polygon points="18,12 46,12 58,25 32,56 6,25" fill="#0c4a6e" stroke="#bae6fd" stroke-width="1.6" stroke-linejoin="round"/>',
  '<polygon points="18,12 24,25 6,25" fill="url(#gTopL)"/>',
  '<polygon points="18,12 46,12 40,25 24,25" fill="url(#gTopM)"/>',
  '<polygon points="46,12 58,25 40,25" fill="url(#gTopR)"/>',
  '<polygon points="6,25 24,25 32,56" fill="url(#gBotL)"/>',
  '<polygon points="24,25 40,25 32,56" fill="url(#gBotM)"/>',
  '<polygon points="40,25 58,25 32,56" fill="url(#gBotR)"/>',
  '<polygon points="18,12 32,12 24,25" fill="#ffffff" fill-opacity="0.45"/>',
  '<polyline points="6,25 58,25" fill="none" stroke="#e0f2fe" stroke-width="1.1" stroke-opacity="0.85"/>',
  '<polygon points="18,12 46,12 58,25 32,56 6,25" fill="none" stroke="#e0f2fe" stroke-width="1.3" stroke-linejoin="round"/>',
  '</svg>'
].join('');

PMD.ICON_DATA_URI = 'data:image/svg+xml;utf8,' + encodeURIComponent(PMD.ICON_SVG);

PMD.injectStyles = function () {
  if (document.getElementById('pm-diamanty-styles')) return;

  var css = `
    #pmDiamonds-Btn > span.pm-dia-btn-icon,
    #setting-pmDiamonds-Btn > span {
      display: block;
      width: 100%;
      height: 100%;
      background-image: url("${PMD.ICON_DATA_URI}") !important;
      background-repeat: no-repeat !important;
      background-position: center center !important;
      background-size: 76% 76% !important;
      cursor: pointer;
    }

    #pmDiamonds-Btn:hover > span.pm-dia-btn-icon,
    #setting-pmDiamonds-Btn:hover > span {
      filter: brightness(1.14) drop-shadow(0 0 4px rgba(56, 189, 248, 0.55));
    }

    #pm-diamonds-counter.hud-counter {
      pointer-events: none;
      font-weight: 700;
      letter-spacing: -0.2px;
      padding: 0 4px;
      min-width: 18px;
      text-align: center;
      transition: background-color 0.2s ease, color 0.2s ease;
    }

    #pm-diamonds-counter.pm-cnt-pos {
      background: linear-gradient(180deg, #10b981, #047857) !important;
      color: #ffffff !important;
      border: 1px solid #6ee7b7 !important;
    }

    #pm-diamonds-counter.pm-cnt-neg {
      background: linear-gradient(180deg, #ef4444, #991b1b) !important;
      color: #ffffff !important;
      border: 1px solid #fca5a5 !important;
    }

    #PmDiamondsBox {
      width: 850px;
      max-width: 95vw;
    }

    #PmDiamondsBoxBody {
      padding: 10px 12px;
      color: #f1f5f9;
      font-size: 12.5px;
      line-height: 1.4;
      user-select: text;
    }

    .pmd-kpi-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 8px;
      margin-bottom: 10px;
    }

    .pmd-kpi-card {
      background: rgba(15, 23, 42, 0.58);
      border: 1px solid rgba(255, 255, 255, 0.14);
      border-radius: 6px;
      padding: 8px 10px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
    }

    .pmd-kpi-label {
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.4px;
      color: #cbd5e1;
      opacity: 0.9;
    }

    .pmd-kpi-val {
      font-size: 18px;
      font-weight: 800;
      margin: 3px 0 2px;
      font-variant-numeric: tabular-nums;
    }

    .pmd-kpi-sub {
      font-size: 11px;
      color: #94a3b8;
    }

    .pmd-pos { color: #34d399 !important; }
    .pmd-neg { color: #f87171 !important; }
    .pmd-cyan { color: #38bdf8 !important; }
    .pmd-muted { color: #94a3b8 !important; }

    .pmd-filter-box {
      background: rgba(15, 23, 42, 0.45);
      border: 1px solid rgba(255, 255, 255, 0.12);
      border-radius: 6px;
      padding: 8px 10px;
      margin-bottom: 10px;
      display: flex;
      flex-direction: column;
      gap: 7px;
    }

    .pmd-filter-row {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px;
    }

    .pmd-pill {
      background: rgba(30, 41, 59, 0.85);
      color: #e2e8f0;
      border: 1px solid rgba(255, 255, 255, 0.18);
      border-radius: 4px;
      padding: 3px 9px;
      font-size: 11.5px;
      cursor: pointer;
      transition: all 0.15s ease;
    }

    .pmd-pill:hover {
      background: rgba(51, 65, 85, 0.95);
      border-color: rgba(56, 189, 248, 0.55);
    }

    .pmd-pill.active {
      background: linear-gradient(180deg, #0284c7, #0369a1);
      color: #ffffff;
      border-color: #7dd3fc;
      font-weight: 700;
    }

    .pmd-select,
    .pmd-input {
      background: rgba(15, 23, 42, 0.85);
      color: #f8fafc;
      border: 1px solid rgba(255, 255, 255, 0.22);
      border-radius: 4px;
      padding: 3px 7px;
      font-size: 12px;
      outline: none;
    }

    .pmd-select:focus,
    .pmd-input:focus {
      border-color: #38bdf8;
    }

    .pmd-tabs-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      border-bottom: 1px solid rgba(255, 255, 255, 0.15);
      margin-bottom: 8px;
      padding-bottom: 5px;
      gap: 6px;
      flex-wrap: wrap;
    }

    .pmd-tabs-left {
      display: flex;
      gap: 5px;
    }

    .pmd-tab-btn {
      background: rgba(30, 41, 59, 0.65);
      color: #cbd5e1;
      border: 1px solid rgba(255, 255, 255, 0.14);
      border-radius: 5px;
      padding: 4px 11px;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
    }

    .pmd-tab-btn.active {
      background: linear-gradient(180deg, #d97706, #b45309);
      color: #ffffff;
      border-color: #fcd34d;
    }

    .pmd-table-wrap {
      max-height: 350px;
      overflow-y: auto;
      border: 1px solid rgba(255, 255, 255, 0.12);
      border-radius: 5px;
      background: rgba(15, 23, 42, 0.38);
    }

    .pmd-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 12px;
    }

    .pmd-table thead th {
      position: sticky;
      top: 0;
      z-index: 2;
      background: #1e293b;
      color: #e2e8f0;
      text-align: left;
      padding: 6px 8px;
      font-weight: 700;
      border-bottom: 1px solid rgba(255, 255, 255, 0.18);
      white-space: nowrap;
    }

    .pmd-table tbody td {
      padding: 5px 8px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.07);
      vertical-align: middle;
    }

    .pmd-table tbody tr:hover {
      background: rgba(56, 189, 248, 0.09);
    }

    .pmd-num {
      text-align: right !important;
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
    }

    .pmd-world-badge {
      display: inline-block;
      padding: 1px 6px;
      border-radius: 4px;
      background: rgba(56, 189, 248, 0.16);
      border: 1px solid rgba(56, 189, 248, 0.35);
      color: #bae6fd;
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
    }

    .pmd-cat-badge {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 1px 7px;
      border-radius: 4px;
      background: rgba(255, 255, 255, 0.07);
      font-size: 11px;
      white-space: nowrap;
    }

    .pmd-cat-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      display: inline-block;
      flex-shrink: 0;
    }

    .pmd-icon-btn {
      background: transparent;
      border: none;
      color: #94a3b8;
      cursor: pointer;
      padding: 2px 4px;
      font-size: 12px;
      border-radius: 3px;
    }

    .pmd-icon-btn:hover {
      color: #ffffff;
      background: rgba(255, 255, 255, 0.12);
    }

    .pmd-bar-track {
      width: 110px;
      height: 7px;
      background: rgba(255, 255, 255, 0.09);
      border-radius: 4px;
      overflow: hidden;
      display: inline-block;
      vertical-align: middle;
    }

    .pmd-bar-fill {
      height: 100%;
      border-radius: 4px;
    }

    .pmd-manual-bar {
      background: rgba(30, 41, 59, 0.78);
      border: 1px solid rgba(250, 204, 21, 0.35);
      border-radius: 5px;
      padding: 7px 9px;
      margin-bottom: 8px;
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      align-items: center;
    }

    .pmd-footer {
      margin-top: 9px;
      padding-top: 7px;
      border-top: 1px solid rgba(255, 255, 255, 0.12);
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      font-size: 11px;
      color: #94a3b8;
    }

    .pmd-footer-btns {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }

    .pmd-action-filter-chip {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      background: rgba(14, 165, 233, 0.22);
      border: 1px solid #38bdf8;
      color: #e0f2fe;
      border-radius: 999px;
      padding: 2px 9px;
      font-size: 11.5px;
      font-weight: 600;
    }

    .pmd-action-filter-x {
      background: transparent;
      border: none;
      color: #bae6fd;
      cursor: pointer;
      font-weight: 800;
      padding: 0 2px;
      font-size: 12px;
    }

    .pmd-action-filter-x:hover {
      color: #fca5a5;
    }

    .pmd-detail-link {
      cursor: pointer;
      border-bottom: 1px dotted rgba(148, 163, 184, 0.45);
    }

    .pmd-detail-link:hover {
      color: #7dd3fc;
      border-bottom-color: #7dd3fc;
    }
  `;

  var styleEl = document.createElement('style');
  styleEl.id = 'pm-diamanty-styles';
  styleEl.textContent = css;
  (document.head || document.documentElement).appendChild(styleEl);
};
