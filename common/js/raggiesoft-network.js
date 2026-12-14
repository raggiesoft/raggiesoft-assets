/**
 * @license MIT
 * ============================================================================
 * READ-ALONG TEACHING OVERVIEW: raggiesoft-network.js
 * Hosted at: https://assets.raggiesoft.com/common/js/raggiesoft-network.js
 * ============================================================================
 * WHAT THIS FILE IS:
 *   The universal cross-site navigation, accessibility, and seasonal-ribbon
 *   engine shared across all 14 RaggieSoft web properties. Because RaggieSoft's
 *   websites are intentionally built on diverse tech stacks (PHP + DaisyUI,
 *   SvelteKit + Svelte 5, Next.js + React, Astro, Nuxt + Vue, Bootstrap,
 *   Web Awesome Pro, SolidJS, Eleventy v3 + Lit 3, Mithril.js, Vanilla
 *   TypeScript, and Zoneless Angular), they cannot share a single framework
 *   component directly. Instead, every property loads this single zero-dependency
 *   Vanilla JavaScript file, which upgrades the DOM consistently everywhere!
 *
 * WHICH WEBSITES LOAD IT (ALL 14 ECOSYSTEM PROPERTIES):
 *   1. raggiesoft.com (Hub)
 *   2. nebulae.raggiesoft.com (Nebulae Atlas)
 *   3. books.raggiesoft.com (Ocean View Archives + Literary Universes Menu)
 *      └── Flagship Literary Universes & Imprints:
 *          • RaggieSoft Story Crossroads (crossroads.raggiesoft.com)
 *          • Cedar Run (cedarrun.raggiesoft.com & books.raggiesoft.com/cedar-run)
 *          • Escape Velocity (Ad Astra) (books.raggiesoft.com/ad-astra)
 *          • Contemporary Fiction (books.raggiesoft.com/library)
 *          • Project: KNOX (books.raggiesoft.com/knox)
 *          • The Silver Gauntlet of Aethel (books.raggiesoft.com/aethel-saga)
 *   4. crossroads.raggiesoft.com (RaggieSoft Story Crossroads Imprint)
 *   5. cedarrun.raggiesoft.com (Cedar Run — Pacific Northwest Wilderness Guide)
 *   6. backstage.raggiesoft.com (RaggieSoft Backstage — Bonus Features & Dossiers)
 *   7. engineroom.raggiesoft.com (Engine Room Records + Band Roster Menu)
 *      └── Alphabetical Band Roster (A–Z):
 *          • Crimson Node (engineroom.raggiesoft.com/artists/crimson-node)
 *          • Firelight (engineroom.raggiesoft.com/artists/firelight)
 *          • Fractured Prisms (engineroom.raggiesoft.com/artists/fractured-prisms)
 *          • Mana Canvas (engineroom.raggiesoft.com/artists/mana-canvas)
 *          • The Arctic Symphony Project (engineroom.raggiesoft.com/artists/the-arctic-symphony-project)
 *          • The Paper Wall (engineroom.raggiesoft.com/artists/the-paper-wall)
 *          • The Stardust Engine (stardust.raggiesoft.com)
 *   8. music.raggiesoft.com (The Listening Room)
 *   9. stardust.raggiesoft.com (The Stardust Engine)
 *  10. lore.raggiesoft.com (Lore Encyclopedia)
 *  11. corporate.raggiesoft.com (RaggieSoft Media)
 *  12. storetrainer.raggiesoft.com (RaggieSoft StoreTrainer)
 *  13. waystation.raggiesoft.com (The Uncharted Waystation & Universe Compass)
 *  14. michaelpragsdale.com (Engineering Portfolio, Resume PDF & CI/CD Suite Menu)
 *      └── Build & Deployment Scripts (/build-team):
 *          • Workstation Bootstrap — brooke.sh (michaelpragsdale.com/build-team/michael)
 *          • Content & Search Compiler — paige.php (michaelpragsdale.com/build-team/paige)
 *          • Production Linux Host — jessica (michaelpragsdale.com/build-team/jessica)
 *          • FFmpeg Media Pipeline — harper.sh (michaelpragsdale.com/build-team/harper)
 *          • Multi-Repo & CDN Sync — jenna-sync.sh (michaelpragsdale.com/build-team/jenna)
 *          • Non-Root Cron Deployer — sarah-deploy.sh (michaelpragsdale.com/build-team/sarah)
 *          • Front-Controller Router — elara.php (michaelpragsdale.com/build-team/amanda-elara)
 *
 * WHAT INPUTS IT CONSUMES:
 *   - `window.location.hostname`, `pathname`, and `search` (`?holiday=preview`, `?tribute=preview`).
 *   - System clock (`Date.now()`, `Temporal` / `Intl.DateTimeFormat` in `America/New_York`).
 *   - `sessionStorage` (`rs_holiday_preview_mode`, `rs_tribute_preview_mode`).
 *   - OS media queries (`prefers-reduced-motion`, `(hover: hover)`, PWA `display-mode`).
 *   - Existing `.rs-network-bar` and mobile menu containers (`#primary-navigation`,
 *     `#header-navigation-panel`, `#navbarCollapse`, `#music-mobile-navigation`, `#stardust-sidebar`).
 *
 * WHAT VISIBLE UI & METADATA IT PRODUCES:
 *   - Upgrades `.rs-network-bar` on desktop with 5 accessible hover/click/keyboard
 *     dropdown menus (`📚 Ocean View ▾`, `⚙️ Engine Room ▾`, `📦 Products ▾`,
 *     `👔 Portfolio & Resume ▾`, and `⚖️ Governance ▾`).
 *   - Injects a 2-column `.rs-mobile-network-section` switcher + collapsible accordions
 *     into each site's mobile hamburger menu so phones never have double hamburger bars.
 *   - Displays the "Second Star to the Right" Sir Patrick Stewart tribute ribbon:
 *     initially for 30 days through `2026-11-28T23:59:59-05:00`, returning quietly
 *     for 24 hours on `2027-10-28` (1st anniversary) and every summer on `July 13`
 *     (his birthday) as *"Remembering Sir Patrick Stewart (1940–2026)"*.
 *   - Displays the yearly Holiday Season greeting ribbon (`.rs-holiday-bar`, zero snowfall)
 *     from Black Friday (Nov 29 in 2026) through Jan 1.
 *   - Injects `<style id="rs-network-core-css">` and `<script type="application/ld+json" id="rs-ecosystem-jsonld">`.
 *   - Hides cross-site navigation chrome automatically inside installed OS PWAs.
 *
 * 100-LEVEL JAVASCRIPT CONCEPTS TAUGHT IN THIS FILE:
 *   - IIFEs (`(function () { 'use strict'; ... })()`): Private module encapsulation.
 *   - ISO-8601 Timestamp Expiration (`Date.parse`) & Timezone-Locked Dates (`America/New_York`).
 *   - Document-Level Event Delegation (`pointerover`, `mousemove`, `focusout`, `click`, `keydown`).
 *   - WAI-ARIA Disclosure Attributes (`aria-expanded`, `aria-controls`, `aria-current="page"`, `Escape` focus return).
 *   - `MutationObserver`: Reacting automatically when Angular or SPA routers mount new DOM nodes.
 * ============================================================================
 */
(function () {
  /* `'use strict'` opts this IIFE into ES5+ Strict Mode, catching accidental
   * undeclared global variables right away instead of silently creating `window.foo`. */
  'use strict';

  /**
   * ==========================================================================
   * SECTION 0: TIME-GATED MEMORIAL RIBBON & YEARLY HOLIDAY SCHEDULE
   * ==========================================================================
   * 1. `MEMORIAM_EXPIRES_ISO`: Fixed ISO-8601 timestamp with `-05:00` (US Eastern
   *    Standard Time) offset marking the end of the initial 30-day mourning window
   *    for Sir Patrick Stewart (July 13, 1940 – October 28, 2026). After
   *    `2026-11-28T23:59:59-05:00`, the "Second Star to the Right" ribbon returns
   *    quietly for 24 hours (`America/New_York`) on:
   *      - `October 28, 2027` (one-time 1st anniversary of his passing), and
   *      - `July 13` every summer (`year >= 2027`, his birthday),
   *    using the softened label *"Remembering Sir Patrick Stewart (1940–2026)"*.
   * 2. `HOLIDAY_PREVIEW_SESSION_KEY` & `TRIBUTE_PREVIEW_SESSION_KEY`: `sessionStorage`
   *    keys letting developers test `?holiday=preview` or `?tribute=preview` in a
   *    single tab without affecting normal tabs.
   */
  var MEMORIAM_EXPIRES_ISO = '2026-11-28T23:59:59-05:00';
  var HOLIDAY_PREVIEW_SESSION_KEY = 'rs_holiday_preview_mode';
  var TRIBUTE_PREVIEW_SESSION_KEY = 'rs_tribute_preview_mode';
  var VALDAURA_LOCALE_COOKIE_KEY = 'rs_valdaura_locale';

  /**
   * Supported languages synchronized across the entire `.raggiesoft.com` network
   * (`raggiesoft.com` Hub, `valdaura.raggiesoft.com`, `pieralta.raggiesoft.com`,
   * and remembered across every RaggieSoft Network property via `rs_valdaura_locale`).
   */
  var NETWORK_FLAG_SVGS = {
    'en-us': '<svg class="rs-net-flag-svg" viewBox="0 0 36 24" width="18" height="12" aria-hidden="true" focusable="false"><rect width="36" height="24" fill="#ffffff"/><g fill="#b22234"><rect width="36" height="1.85" y="0"/><rect width="36" height="1.85" y="3.7"/><rect width="36" height="1.85" y="7.4"/><rect width="36" height="1.85" y="11.1"/><rect width="36" height="1.85" y="14.8"/><rect width="36" height="1.85" y="18.5"/><rect width="36" height="1.85" y="22.15"/></g><rect width="15.5" height="12.95" fill="#3c3b6e"/><g fill="#ffffff"><circle cx="3" cy="2.6" r="0.8"/><circle cx="7.6" cy="2.6" r="0.8"/><circle cx="12.2" cy="2.6" r="0.8"/><circle cx="5.3" cy="6.4" r="0.8"/><circle cx="9.9" cy="6.4" r="0.8"/><circle cx="3" cy="10.2" r="0.8"/><circle cx="7.6" cy="10.2" r="0.8"/><circle cx="12.2" cy="10.2" r="0.8"/></g></svg>',
    'x-valdauran': '<svg class="rs-net-flag-svg" viewBox="0 0 36 24" width="18" height="12" aria-hidden="true" focusable="false"><rect width="36" height="8" y="0" fill="#1d4f91"/><rect width="36" height="8" y="8" fill="#f0b429"/><rect width="36" height="8" y="16" fill="#b81d2a"/><path d="M14,8.5 H22 V13 C22,15.5 18,17.2 18,17.2 C18,17.2 14,15.5 14,13 Z" fill="#163c70" stroke="#ffffff" stroke-width="0.9"/><polygon points="15,13.2 16.8,10 18,12 19.3,9.8 21,13.2" fill="#ffffff"/></svg>',
    /* Both `fr-ca` (Français (CA)) and `en-ca` (English (CA)) use the national Canadian Maple Leaf
     * per ISO 3166-1 / BCP-47 (`-CA` = Canada), paired with visible `FR-CA` / `EN-CA` text labels
     * so Francophones across Québec, Acadia (NB), Ontario, and all of Canada are represented cleanly. */
    'fr-ca': '<svg class="rs-net-flag-svg" viewBox="0 0 36 24" width="18" height="12" aria-hidden="true" focusable="false"><rect width="9" height="24" x="0" fill="#d80621"/><rect width="18" height="24" x="9" fill="#ffffff"/><rect width="9" height="24" x="27" fill="#d80621"/><path d="M18,4.5 L19.4,8.2 L21.4,7.5 L20.5,10.6 L23.5,10.2 L22.6,12 L24.2,13.2 L20.4,14.5 L21,16.2 L18.5,15.8 L18.5,19.5 H17.5 V15.8 L15,16.2 L15.6,14.5 L11.8,13.2 L13.4,12 L12.5,10.2 L15.5,10.6 L14.6,7.5 L16.6,8.2 Z" fill="#d80621"/></svg>',
    'en-gb': '<svg class="rs-net-flag-svg" viewBox="0 0 36 24" width="18" height="12" aria-hidden="true" focusable="false"><rect width="36" height="24" fill="#012169"/><path d="M0,0 L36,24 M36,0 L0,24" stroke="#ffffff" stroke-width="4.5"/><path d="M0,0 L36,24 M36,0 L0,24" stroke="#c8102e" stroke-width="2.2"/><path d="M18,0 V24 M0,12 H36" stroke="#ffffff" stroke-width="7.5"/><path d="M18,0 V24 M0,12 H36" stroke="#c8102e" stroke-width="4.5"/></svg>',
    'en-ca': '<svg class="rs-net-flag-svg" viewBox="0 0 36 24" width="18" height="12" aria-hidden="true" focusable="false"><rect width="9" height="24" x="0" fill="#d80621"/><rect width="18" height="24" x="9" fill="#ffffff"/><rect width="9" height="24" x="27" fill="#d80621"/><path d="M18,4.5 L19.4,8.2 L21.4,7.5 L20.5,10.6 L23.5,10.2 L22.6,12 L24.2,13.2 L20.4,14.5 L21,16.2 L18.5,15.8 L18.5,19.5 H17.5 V15.8 L15,16.2 L15.6,14.5 L11.8,13.2 L13.4,12 L12.5,10.2 L15.5,10.6 L14.6,7.5 L16.6,8.2 Z" fill="#d80621"/></svg>',
    'de': '<svg class="rs-net-flag-svg" viewBox="0 0 36 24" width="18" height="12" aria-hidden="true" focusable="false"><rect width="36" height="8" y="0" fill="#111111"/><rect width="36" height="8" y="8" fill="#dd0000"/><rect width="36" height="8" y="16" fill="#ffce00"/></svg>',
    'fr': '<svg class="rs-net-flag-svg" viewBox="0 0 36 24" width="18" height="12" aria-hidden="true" focusable="false"><rect width="12" height="24" x="0" fill="#002395"/><rect width="12" height="24" x="12" fill="#ffffff"/><rect width="12" height="24" x="24" fill="#ed2939"/></svg>',
    'cs': '<svg class="rs-net-flag-svg" viewBox="0 0 36 24" width="18" height="12" aria-hidden="true" focusable="false"><rect width="36" height="12" y="0" fill="#ffffff"/><rect width="36" height="12" y="12" fill="#d7141a"/><polygon points="0,0 18,12 0,24" fill="#11457e"/></svg>',
    'la': '<svg class="rs-net-flag-svg" viewBox="0 0 36 24" width="18" height="12" aria-hidden="true" focusable="false"><rect width="36" height="24" fill="#8b1a20"/><rect x="1.5" y="1.5" width="33" height="21" rx="1" fill="none" stroke="#e5b53a" stroke-width="1.4"/><text x="18" y="15.2" text-anchor="middle" fill="#f7d56e" font-family="Georgia,serif" font-size="8.4" font-weight="700">SPQR</text></svg>'
  };

  var NETWORK_LOCALE_ORDER = ['en-us', 'x-valdauran', 'fr-ca', 'en-gb', 'en-ca', 'de', 'fr', 'cs', 'la'];

  var SYNCED_VALDAURA_LOCALES = {
    'en-us': { code: 'en-us', shortCode: 'EN-US', nativeName: 'English (US)', htmlLang: 'en-US', hubPrefix: '', portalPrefix: '/en-us', portalSynced: true },
    'x-valdauran': { code: 'x-valdauran', shortCode: 'VA', nativeName: 'Valdauràn', htmlLang: 'x-valdauran', hubPrefix: '/x-valdauran', portalPrefix: '/x-valdauran', portalSynced: true, suppressTranslate: true },
    'fr-ca': { code: 'fr-ca', shortCode: 'FR-CA', nativeName: 'Français (CA)', htmlLang: 'fr-CA', hubPrefix: '/fr-ca', portalPrefix: '/fr-ca', portalSynced: true },
    'en-gb': { code: 'en-gb', shortCode: 'EN-GB', nativeName: 'English (UK)', htmlLang: 'en-GB', hubPrefix: '/en-gb', portalPrefix: '/en-gb', portalSynced: true },
    'en-ca': { code: 'en-ca', shortCode: 'EN-CA', nativeName: 'English (CA)', htmlLang: 'en-CA', hubPrefix: '/en-ca', portalPrefix: '/en-ca', portalSynced: true },
    'de': { code: 'de', shortCode: 'DE', nativeName: 'Deutsch', htmlLang: 'de-DE', hubPrefix: '/de', portalPrefix: '/de', portalSynced: true },
    'fr': { code: 'fr', shortCode: 'FR', nativeName: 'Français', htmlLang: 'fr-FR', hubPrefix: '/fr', portalPrefix: '/fr', portalSynced: true },
    'cs': { code: 'cs', shortCode: 'CS', nativeName: 'Čeština', htmlLang: 'cs-CZ', hubPrefix: '/cs', portalPrefix: '', portalSynced: false },
    'la': { code: 'la', shortCode: 'LA', nativeName: 'Latina (Romana)', htmlLang: 'la', hubPrefix: '/la', portalPrefix: '/la', portalSynced: true }
  };

  /**
   * Domain-Scope Guardrail:
   *   - `raggiesoft.dev` and `michaelpragsdale.com` are strictly `en-US` ONLY (zero language picker).
   *   - `raggiesoftstudio.com` omits `.rs-network-bar` and reserves future localization strictly
   *     for real-world languages (never fictional `x-valdauran` or `la` Latin).
   *   - `raggiesoft.com` and all `*.raggiesoft.com` consumer subdomains support all 9 languages!
   */
  function isEnUsOnlyHost(host) {
    var h = String(host || '').toLowerCase().replace(/^www\./, '');
    return h === 'raggiesoft.dev' || h === 'michaelpragsdale.com' || h === 'raggiesoftstudio.com';
  }

  /**
   * 9-Language Dictionary for the Shared `.rs-network-bar`, Mobile Ecosystem Drawer,
   * Seasonal Holiday Ribbon, and Sir Patrick Stewart Remembrance Ribbon across `*.raggiesoft.com`.
   */
  var NETWORK_BAR_I18N = {
    'en-us': {
      netLabel: '+ RAGGIESOFT NETWORK:',
      hub: 'Hub', updates: 'Updates', beyond: 'Great Beyond', jessica: 'Jessica', nebulae: 'Nebulae',
      oceanView: 'Ocean View', engineRoom: 'Engine Room', corporate: 'Corporate', products: 'Products',
      directory: 'Directory', portfolio: 'Portfolio', governance: 'Governance', settings: 'Settings', tribute: 'Tribute',
      langHeader: '✦ Network Language (Remembered Everywhere)',
      portalsHeader: '✦ Multilingual Portals',
      langNote: 'Saved automatically across RaggieSoft.com and *.raggiesoft.com.',
      mobSwitchTitle: '✦ Switch RaggieSoft Property',
      mobLangPrefix: 'Network Language',
      holidayTitle: 'Happy Holidays from RaggieSoft',
      holidayMsg: 'Wishing you and your family a warm, peaceful holiday season and a wonderful New Year.',
      holidayStoreMsg: 'Wishing you a warm holiday season — Quantum OS 98 Holiday Desktop Edition is active below.',
      memRemember: 'Remembering Sir Patrick Stewart (1940–2026)',
      memInitial: 'In Memoriam: Sir Patrick Stewart (1940–2026)',
      memCta: 'Read Creator’s Tribute', memReading: 'Reading Creator’s Tribute'
    },
    'x-valdauran': {
      netLabel: '+ RÈT RAGGIESOFT:',
      hub: 'Portàl', updates: 'Novèlas', beyond: 'Grànd Al-Delà', jessica: 'Jessica', nebulae: 'Nebulae',
      oceanView: 'Ocean View', engineRoom: 'Engine Room', corporate: 'Ostàl', products: 'Prodùits',
      directory: 'Directòri', portfolio: 'Portafòli', governance: 'Governànza', settings: 'Preferèncias', tribute: 'Omenàtge',
      langHeader: '✦ Lèngua de la Rèt (Memorizada Partòt)',
      portalsHeader: '✦ Portàls Multilèngues',
      langNote: 'Gardàt automaticamènt sus RaggieSoft.com e *.raggiesoft.com.',
      mobSwitchTitle: '✦ Cambiàr de Portàl RaggieSoft',
      mobLangPrefix: 'Lèngua de la Rèt',
      holidayTitle: 'Bònas Fèstas de RaggieSoft',
      holidayMsg: 'Vos desiram a vos e a vòstra familha una sasòn de fèstas doza e pacifica e un bèl Àn Nòu.',
      holidayStoreMsg: 'Vos desiram de bònas fèstas — l’ediziòn d’ivèrn Quantum OS 98 es activa çai-jos.',
      memRemember: 'En Memòria de Sir Patrick Stewart (1940–2026)',
      memInitial: 'In Memoriam: Sir Patrick Stewart (1940–2026)',
      memCta: 'Legìr l’Omenàtge', memReading: 'Omenàtge del Creatòr'
    },
    'fr-ca': {
      netLabel: '+ RÉSEAU RAGGIESOFT :',
      hub: 'Accueil', updates: 'Nouvelles', beyond: 'Grand Au-Delà', jessica: 'Jessica', nebulae: 'Nebulae',
      oceanView: 'Ocean View', engineRoom: 'Engine Room', corporate: 'Maison', products: 'Produits',
      directory: 'Répertoire', portfolio: 'Portfolio', governance: 'Gouvernance', settings: 'Paramètres', tribute: 'Hommage',
      langHeader: '✦ Langue du réseau (mémorisée partout)',
      portalsHeader: '✦ Portails multilingues',
      langNote: 'Mémorisée automatiquement sur RaggieSoft.com et *.raggiesoft.com.',
      mobSwitchTitle: '✦ Changer d’espace RaggieSoft',
      mobLangPrefix: 'Langue du réseau',
      holidayTitle: 'Joyeuses Fêtes de la part de RaggieSoft',
      holidayMsg: 'Nous vous souhaitons, à vous et à votre famille, un temps des Fêtes chaleureux et paisible ainsi qu’une merveilleuse nouvelle année.',
      holidayStoreMsg: 'Joyeux temps des Fêtes — l’édition hivernale Quantum OS 98 est active ci-dessous.',
      memRemember: 'À la mémoire de Sir Patrick Stewart (1940–2026)',
      memInitial: 'In Memoriam : Sir Patrick Stewart (1940–2026)',
      memCta: 'Lire l’hommage', memReading: 'Lecture de l’hommage'
    },
    'en-gb': {
      netLabel: '+ RAGGIESOFT NETWORK:',
      hub: 'Hub', updates: 'Updates', beyond: 'Great Beyond', jessica: 'Jessica', nebulae: 'Nebulae',
      oceanView: 'Ocean View', engineRoom: 'Engine Room', corporate: 'Corporate', products: 'Products',
      directory: 'Directory', portfolio: 'Portfolio', governance: 'Governance', settings: 'Settings', tribute: 'Tribute',
      langHeader: '✦ Network Language (Remembered Everywhere)',
      portalsHeader: '✦ Multilingual Portals',
      langNote: 'Saved automatically across RaggieSoft.com and *.raggiesoft.com.',
      mobSwitchTitle: '✦ Switch RaggieSoft Property',
      mobLangPrefix: 'Network Language',
      holidayTitle: 'Happy Holidays from RaggieSoft',
      holidayMsg: 'Wishing you and your family a warm, peaceful festive season and a wonderful New Year.',
      holidayStoreMsg: 'Wishing you a warm festive season — Quantum OS 98 Holiday Desktop Edition is active below.',
      memRemember: 'Remembering Sir Patrick Stewart (1940–2026)',
      memInitial: 'In Memoriam: Sir Patrick Stewart (1940–2026)',
      memCta: 'Read Creator’s Tribute', memReading: 'Reading Creator’s Tribute'
    },
    'en-ca': {
      netLabel: '+ RAGGIESOFT NETWORK:',
      hub: 'Hub', updates: 'Updates', beyond: 'Great Beyond', jessica: 'Jessica', nebulae: 'Nebulae',
      oceanView: 'Ocean View', engineRoom: 'Engine Room', corporate: 'Corporate', products: 'Products',
      directory: 'Directory', portfolio: 'Portfolio', governance: 'Governance', settings: 'Settings', tribute: 'Tribute',
      langHeader: '✦ Network Language (Remembered Everywhere)',
      portalsHeader: '✦ Multilingual Portals',
      langNote: 'Saved automatically across RaggieSoft.com and *.raggiesoft.com.',
      mobSwitchTitle: '✦ Switch RaggieSoft Property',
      mobLangPrefix: 'Network Language',
      holidayTitle: 'Happy Holidays from RaggieSoft',
      holidayMsg: 'Wishing you and your family a warm, peaceful holiday season and a wonderful New Year.',
      holidayStoreMsg: 'Wishing you a warm holiday season — Quantum OS 98 Holiday Desktop Edition is active below.',
      memRemember: 'Remembering Sir Patrick Stewart (1940–2026)',
      memInitial: 'In Memoriam: Sir Patrick Stewart (1940–2026)',
      memCta: 'Read Creator’s Tribute', memReading: 'Reading Creator’s Tribute'
    },
    'de': {
      netLabel: '+ RAGGIESOFT-NETZWERK:',
      hub: 'Portal', updates: 'Neuigkeiten', beyond: 'Great Beyond', jessica: 'Jessica', nebulae: 'Nebulae',
      oceanView: 'Ocean View', engineRoom: 'Engine Room', corporate: 'Unternehmen', products: 'Produkte',
      directory: 'Verzeichnis', portfolio: 'Portfolio', governance: 'Richtlinien', settings: 'Einstellungen', tribute: 'Würdigung',
      langHeader: '✦ Netzwerksprache (überall gespeichert)',
      portalsHeader: '✦ Mehrsprachige Portale',
      langNote: 'Automatisch auf RaggieSoft.com und *.raggiesoft.com gespeichert.',
      mobSwitchTitle: '✦ RaggieSoft-Bereich wechseln',
      mobLangPrefix: 'Netzwerksprache',
      holidayTitle: 'Frohe Feiertage von RaggieSoft',
      holidayMsg: 'Wir wünschen Ihnen und Ihrer Familie eine warme, friedliche Weihnachtszeit und ein wunderbares neues Jahr.',
      holidayStoreMsg: 'Frohe Feiertage — die Quantum OS 98 Winter-Edition ist unten aktiv.',
      memRemember: 'In Erinnerung an Sir Patrick Stewart (1940–2026)',
      memInitial: 'In Memoriam: Sir Patrick Stewart (1940–2026)',
      memCta: 'Würdigung lesen', memReading: 'Würdigung wird gelesen'
    },
    'fr': {
      netLabel: '+ RÉSEAU RAGGIESOFT :',
      hub: 'Accueil', updates: 'Actualités', beyond: 'Grand Au-Delà', jessica: 'Jessica', nebulae: 'Nebulae',
      oceanView: 'Ocean View', engineRoom: 'Engine Room', corporate: 'Maison', products: 'Produits',
      directory: 'Annuaire', portfolio: 'Portfolio', governance: 'Gouvernance', settings: 'Paramètres', tribute: 'Hommage',
      langHeader: '✦ Langue du réseau (mémorisée partout)',
      portalsHeader: '✦ Portails multilingues',
      langNote: 'Mémorisée automatiquement sur RaggieSoft.com et *.raggiesoft.com.',
      mobSwitchTitle: '✦ Changer d’espace RaggieSoft',
      mobLangPrefix: 'Langue du réseau',
      holidayTitle: 'Joyeuses Fêtes de la part de RaggieSoft',
      holidayMsg: 'Nous vous souhaitons, à vous et à vos proches, de chaleureuses et paisibles fêtes de fin d’année ainsi qu’une belle nouvelle année.',
      holidayStoreMsg: 'Belles fêtes de fin d’année — l’édition hivernale Quantum OS 98 est active ci-dessous.',
      memRemember: 'En mémoire de Sir Patrick Stewart (1940–2026)',
      memInitial: 'In Memoriam : Sir Patrick Stewart (1940–2026)',
      memCta: 'Lire l’hommage', memReading: 'Lecture de l’hommage'
    },
    'cs': {
      netLabel: '+ SÍŤ RAGGIESOFT:',
      hub: 'Portál', updates: 'Novinky', beyond: 'Great Beyond', jessica: 'Jessica', nebulae: 'Nebulae',
      oceanView: 'Ocean View', engineRoom: 'Engine Room', corporate: 'Společnost', products: 'Produkty',
      directory: 'Rozcestník', portfolio: 'Portfolio', governance: 'Zásady', settings: 'Nastavení', tribute: 'Pocta',
      langHeader: '✦ Jazyk sítě (zapamatován všude)',
      portalsHeader: '✦ Vícejazyčné portály',
      langNote: 'Automaticky uloženo napříč RaggieSoft.com a *.raggiesoft.com.',
      mobSwitchTitle: '✦ Přepnout web RaggieSoft',
      mobLangPrefix: 'Jazyk sítě',
      holidayTitle: 'Krásné svátky přeje RaggieSoft',
      holidayMsg: 'Přejeme vám i vaší rodině klidné, hřejivé sváteční dny a šťastný nový rok.',
      holidayStoreMsg: 'Krásné svátky — zimní edice Quantum OS 98 je aktivní níže.',
      memRemember: 'Vzpomínka na Sira Patricka Stewarta (1940–2026)',
      memInitial: 'In Memoriam: Sir Patrick Stewart (1940–2026)',
      memCta: 'Číst poctu autora', memReading: 'Čtení pocty autora'
    },
    'la': {
      netLabel: '+ RETE RAGGIESOFT:',
      hub: 'Vestibulum', updates: 'Nuntii', beyond: 'Ultra Magnum', jessica: 'Jessica', nebulae: 'Nebulae',
      oceanView: 'Ocean View', engineRoom: 'Engine Room', corporate: 'Domus', products: 'Opera',
      directory: 'Index', portfolio: 'Tabularium', governance: 'Leges', settings: 'Temperamenta', tribute: 'Memoria',
      langHeader: '✦ Lingua Retis (Ubique Servata)',
      portalsHeader: '✦ Portae Multilingues',
      langNote: 'Sponte servatur per RaggieSoft.com et *.raggiesoft.com.',
      mobSwitchTitle: '✦ Muta Sedem RaggieSoft',
      mobLangPrefix: 'Lingua Retis',
      holidayTitle: 'Fausta Festa ex RaggieSoft',
      holidayMsg: 'Tibi familiaeque tuae placidum ac felix tempus festum novumque annum faustum optamus.',
      holidayStoreMsg: 'Fausta festa — editio hiemalis Quantum OS 98 infra viget.',
      memRemember: 'In Memoriam Equitis Patricii Stewart (1940–2026)',
      memInitial: 'In Memoriam: Eques Patricius Stewart (1940–2026)',
      memCta: 'Lege Laudationem', memReading: 'Laudatio Auctoris'
    }
  };

  function netUiText(key) {
    var host = getCurrentHost();
    var code = isEnUsOnlyHost(host) ? 'en-us' : getEffectiveNetworkLocale();
    var dict = NETWORK_BAR_I18N[code] || NETWORK_BAR_I18N['en-us'];
    return dict[key] || NETWORK_BAR_I18N['en-us'][key] || '';
  }

  /**
   * 9-Language Phrase Table for Dropdown Sub-Items & Mobile Grid Labels in `.rs-network-bar`
   * (Proper brand titles like `Ocean View Archives`, `Engine Room Records`, `Republica de Valdaura`,
   * and band names stay in their canonical titles while descriptive UI labels localize cleanly).
   */
  var NETWORK_SUBMENU_PHRASES = {
    'x-valdauran': {
      'Ocean View Archives Hub': 'Portàl Ocean View Archives',
      'Backstage &amp; Bonus Features': 'Backstage e Contenguts Bonus',
      '✦ Flagship Literary Universes': '✦ Univèrs Literaris',
      'Contemporary Fiction (Library)': 'Romans Contemporanèus (Bibliotèca)',
      'RaggieSoft Lore Encyclopedia': 'Enciclopèdia Lore RaggieSoft',
      'Engine Room Records Hub': 'Portàl Engine Room Records',
      'All Artists Directory (7)': 'Totes los Artistas (7)',
      '✦ Band Roster (A–Z)': '✦ Gropes e Artistas (A–Z)',
      'Engineering Portfolio (Michael P. Ragsdale)': 'Portafòli d’Engenhariá (Michael P. Ragsdale)',
      'Open-Source &amp; AI Hub (raggiesoft.dev)': 'Còde Dubèrt e IA (raggiesoft.dev)',
      'Download Resume (PDF)': 'Telecargar lo CV (PDF)',
      'Resume (PDF)': 'CV (PDF)',
      'CI/CD &amp; Build Suite Overview': 'Aisinas de Compilacion',
      '✦ Build &amp; Deployment Scripts': '✦ Scripts d’Automatizacion',
      'Everyday Reading, Music &amp; Games': 'Lectura, Musica e Jòcs de Cada Jorn',
      'Developer, Compliance &amp; Creator Suite': 'Aisinas per Desvolopaires e Creators',
      '✦ RaggieSoft Governance': '✦ Governànza RaggieSoft',
      '✦ Licensing &amp; Trust': '✦ Licéncias e Fisança',
      'Privacy Policy': 'Politica de Vida Privada',
      'Terms of Service': 'Condicions d’Utilizacion',
      'AI & Creative Process': 'IA e Procèssus Creatiu',
      'AI & Process': 'IA e Creacion',
      'Master & Commercial Licensing': 'Licéncias e Dreches Comercials',
      'Careers & Scam Alert': 'Carrièras e Alèrta Anti-Frauda',
      'Contact RaggieSoft': 'Contactar RaggieSoft',
      'Contact': 'Contacte',
      'RaggieSoft Hub': 'Portàl RaggieSoft',
      'RaggieSoft Settings': 'Preferèncias RaggieSoft',
      'RaggieSoft Store': 'Botiga RaggieSoft',
      'Store': 'Botiga',
      'Desktop Launcher': 'Lançador d’Aplicacions',
      'Global Directory': 'Directòri Global',
      'Studio Updates': 'Novèlas de Vaeloria'
    },
    'fr-ca': {
      'Ocean View Archives Hub': 'Accueil Ocean View Archives',
      'Backstage &amp; Bonus Features': 'Backstage et suppléments',
      '✦ Flagship Literary Universes': '✦ Univers littéraires phares',
      'Contemporary Fiction (Library)': 'Romans contemporains (Bibliothèque)',
      'RaggieSoft Lore Encyclopedia': 'Encyclopédie narrative RaggieSoft',
      'Engine Room Records Hub': 'Accueil Engine Room Records',
      'All Artists Directory (7)': 'Répertoire des artistes (7)',
      '✦ Band Roster (A–Z)': '✦ Groupes et artistes (A–Z)',
      'Engineering Portfolio (Michael P. Ragsdale)': 'Portfolio d’ingénierie (Michael P. Ragsdale)',
      'Open-Source &amp; AI Hub (raggiesoft.dev)': 'Code libre et IA (raggiesoft.dev)',
      'Download Resume (PDF)': 'Télécharger le CV (PDF)',
      'Resume (PDF)': 'CV (PDF)',
      'CI/CD &amp; Build Suite Overview': 'Aperçu des outils de déploiement',
      '✦ Build &amp; Deployment Scripts': '✦ Scripts de compilation',
      'Everyday Reading, Music &amp; Games': 'Lecture, musique et jeux au quotidien',
      'Developer, Compliance &amp; Creator Suite': 'Suite pour développeurs et créateurs',
      '✦ RaggieSoft Governance': '✦ Gouvernance RaggieSoft',
      '✦ Licensing &amp; Trust': '✦ Licences et confiance',
      'Privacy Policy': 'Politique de confidentialité',
      'Terms of Service': 'Conditions d’utilisation',
      'AI & Creative Process': 'IA et démarche créative',
      'AI & Process': 'IA et création',
      'Master & Commercial Licensing': 'Licences et droits commerciaux',
      'Careers & Scam Alert': 'Carrières et alerte aux fraudes',
      'Contact RaggieSoft': 'Contacter RaggieSoft',
      'Contact': 'Contact',
      'RaggieSoft Hub': 'Accueil RaggieSoft',
      'RaggieSoft Settings': 'Paramètres RaggieSoft',
      'RaggieSoft Store': 'Boutique RaggieSoft',
      'Store': 'Boutique',
      'Desktop Launcher': 'Lanceur d’applications',
      'Global Directory': 'Répertoire global',
      'Studio Updates': 'Nouvelles du studio'
    },
    'fr': {
      'Ocean View Archives Hub': 'Accueil Ocean View Archives',
      'Backstage &amp; Bonus Features': 'Backstage et bonus',
      '✦ Flagship Literary Universes': '✦ Univers littéraires phares',
      'Contemporary Fiction (Library)': 'Romans contemporains (Bibliothèque)',
      'RaggieSoft Lore Encyclopedia': 'Encyclopédie narrative RaggieSoft',
      'Engine Room Records Hub': 'Accueil Engine Room Records',
      'All Artists Directory (7)': 'Annuaire des artistes (7)',
      '✦ Band Roster (A–Z)': '✦ Groupes et artistes (A–Z)',
      'Engineering Portfolio (Michael P. Ragsdale)': 'Portfolio d’ingénierie (Michael P. Ragsdale)',
      'Open-Source &amp; AI Hub (raggiesoft.dev)': 'Open source et IA (raggiesoft.dev)',
      'Download Resume (PDF)': 'Télécharger le CV (PDF)',
      'Resume (PDF)': 'CV (PDF)',
      'CI/CD &amp; Build Suite Overview': 'Suite d’intégration et déploiement',
      '✦ Build &amp; Deployment Scripts': '✦ Scripts de déploiement',
      'Everyday Reading, Music &amp; Games': 'Lecture, musique et jeux au quotidien',
      'Developer, Compliance &amp; Creator Suite': 'Suite pour développeurs et créateurs',
      '✦ RaggieSoft Governance': '✦ Gouvernance RaggieSoft',
      '✦ Licensing &amp; Trust': '✦ Licences et confiance',
      'Privacy Policy': 'Politique de confidentialité',
      'Terms of Service': 'Conditions d’utilisation',
      'AI & Creative Process': 'IA et démarche créative',
      'AI & Process': 'IA et création',
      'Master & Commercial Licensing': 'Licences et droits commerciaux',
      'Careers & Scam Alert': 'Carrières et alerte anti-fraude',
      'Contact RaggieSoft': 'Contacter RaggieSoft',
      'Contact': 'Contact',
      'RaggieSoft Hub': 'Accueil RaggieSoft',
      'RaggieSoft Settings': 'Paramètres RaggieSoft',
      'RaggieSoft Store': 'Boutique RaggieSoft',
      'Store': 'Boutique',
      'Desktop Launcher': 'Lanceur d’applications',
      'Global Directory': 'Annuaire global',
      'Studio Updates': 'Actualités du studio'
    },
    'de': {
      'Ocean View Archives Hub': 'Ocean View Archives Übersicht',
      'Backstage &amp; Bonus Features': 'Backstage & Bonusmaterial',
      '✦ Flagship Literary Universes': '✦ Literarische Welten',
      'Contemporary Fiction (Library)': 'Zeitgenössische Romane (Bibliothek)',
      'RaggieSoft Lore Encyclopedia': 'RaggieSoft Lore-Enzyklopädie',
      'Engine Room Records Hub': 'Engine Room Records Übersicht',
      'All Artists Directory (7)': 'Alle Künstlerinnen & Künstler (7)',
      '✦ Band Roster (A–Z)': '✦ Bands & Projekte (A–Z)',
      'Engineering Portfolio (Michael P. Ragsdale)': 'Engineering-Portfolio (Michael P. Ragsdale)',
      'Open-Source &amp; AI Hub (raggiesoft.dev)': 'Open Source & KI (raggiesoft.dev)',
      'Download Resume (PDF)': 'Lebenslauf herunterladen (PDF)',
      'Resume (PDF)': 'Lebenslauf (PDF)',
      'CI/CD &amp; Build Suite Overview': 'Build- & Deployment-Übersicht',
      '✦ Build &amp; Deployment Scripts': '✦ Build- & Deployment-Skripte',
      'Everyday Reading, Music &amp; Games': 'Lesen, Musik & Spiele für jeden Tag',
      'Developer, Compliance &amp; Creator Suite': 'Entwickler-, Compliance- & Creator-Suite',
      '✦ RaggieSoft Governance': '✦ RaggieSoft Richtlinien',
      '✦ Licensing &amp; Trust': '✦ Lizenzen & Vertrauen',
      'Privacy Policy': 'Datenschutzerklärung',
      'Terms of Service': 'Nutzungsbedingungen',
      'AI & Creative Process': 'KI & kreativer Prozess',
      'AI & Process': 'KI & Prozess',
      'Master & Commercial Licensing': 'Lizenzierung & kommerzielle Rechte',
      'Careers & Scam Alert': 'Karriere & Betrugswarnung',
      'Contact RaggieSoft': 'Kontakt zu RaggieSoft',
      'Contact': 'Kontakt',
      'RaggieSoft Hub': 'RaggieSoft Portal',
      'RaggieSoft Settings': 'RaggieSoft Einstellungen',
      'RaggieSoft Store': 'RaggieSoft Shop',
      'Store': 'Shop',
      'Desktop Launcher': 'Desktop-Starter',
      'Global Directory': 'Gesamtverzeichnis',
      'Studio Updates': 'Studio-Neuigkeiten'
    },
    'cs': {
      'Ocean View Archives Hub': 'Přehled Ocean View Archives',
      'Backstage &amp; Bonus Features': 'Backstage a bonusové materiály',
      '✦ Flagship Literary Universes': '✦ Hlavní literární světy',
      'Contemporary Fiction (Library)': 'Současná próza (Knihovna)',
      'RaggieSoft Lore Encyclopedia': 'Encyklopedie světa RaggieSoft',
      'Engine Room Records Hub': 'Přehled Engine Room Records',
      'All Artists Directory (7)': 'Přehled všech interpretů (7)',
      '✦ Band Roster (A–Z)': '✦ Kapely a projekty (A–Z)',
      'Engineering Portfolio (Michael P. Ragsdale)': 'Inženýrské portfolio (Michael P. Ragsdale)',
      'Open-Source &amp; AI Hub (raggiesoft.dev)': 'Open-source a AI (raggiesoft.dev)',
      'Download Resume (PDF)': 'Stáhnout životopis (PDF)',
      'Resume (PDF)': 'Životopis (PDF)',
      'CI/CD &amp; Build Suite Overview': 'Přehled sestavení a nasazení',
      '✦ Build &amp; Deployment Scripts': '✦ Skripty sestavení a nasazení',
      'Everyday Reading, Music &amp; Games': 'Čtení, hudba a hry pro každý den',
      'Developer, Compliance &amp; Creator Suite': 'Sada pro vývojáře a tvůrce',
      '✦ RaggieSoft Governance': '✦ Zásady RaggieSoft',
      '✦ Licensing &amp; Trust': '✦ Licence a důvěra',
      'Privacy Policy': 'Ochrana soukromí',
      'Terms of Service': 'Podmínky užití',
      'AI & Creative Process': 'AI a tvůrčí proces',
      'AI & Process': 'AI a tvorba',
      'Master & Commercial Licensing': 'Licence a komerční práva',
      'Careers & Scam Alert': 'Kariéra a varování před podvody',
      'Contact RaggieSoft': 'Kontaktovat RaggieSoft',
      'Contact': 'Kontakt',
      'RaggieSoft Hub': 'Portál RaggieSoft',
      'RaggieSoft Settings': 'Nastavení RaggieSoft',
      'RaggieSoft Store': 'Obchod RaggieSoft',
      'Store': 'Obchod',
      'Desktop Launcher': 'Spouštěč aplikací',
      'Global Directory': 'Celkový rozcestník',
      'Studio Updates': 'Novinky ze studia'
    },
    'la': {
      'Ocean View Archives Hub': 'Sedes Ocean View Archives',
      'Backstage &amp; Bonus Features': 'Backstage et Additamenta',
      '✦ Flagship Literary Universes': '✦ Orbes Litterarii Primarii',
      'Contemporary Fiction (Library)': 'Fabulae Nostrae Aetatis (Bibliotheca)',
      'RaggieSoft Lore Encyclopedia': 'Encyclopaedia Fabularum RaggieSoft',
      'Engine Room Records Hub': 'Sedes Engine Room Records',
      'All Artists Directory (7)': 'Index Omnium Artificum (7)',
      '✦ Band Roster (A–Z)': '✦ Greges Musici (A–Z)',
      'Engineering Portfolio (Michael P. Ragsdale)': 'Tabularium Artis (Michael P. Ragsdale)',
      'Open-Source &amp; AI Hub (raggiesoft.dev)': 'Fons Apertus et Ars (raggiesoft.dev)',
      'Download Resume (PDF)': 'Sume Curriculum Vitae (PDF)',
      'Resume (PDF)': 'Curriculum (PDF)',
      'CI/CD &amp; Build Suite Overview': 'Conspectus Instrumentorum',
      '✦ Build &amp; Deployment Scripts': '✦ Scripta Fabricationis',
      'Everyday Reading, Music &amp; Games': 'Lectio, Musica et Ludi Cotidiani',
      'Developer, Compliance &amp; Creator Suite': 'Instrumenta Auctorum et Artificum',
      '✦ RaggieSoft Governance': '✦ Leges RaggieSoft',
      '✦ Licensing &amp; Trust': '✦ Licentiae et Fides',
      'Privacy Policy': 'Lex Secreti',
      'Terms of Service': 'Leges Usus',
      'AI & Creative Process': 'Ars Machinalis et Ratio Fingendi',
      'AI & Process': 'Ratio Fingendi',
      'Master & Commercial Licensing': 'Licentiae et Iura',
      'Careers & Scam Alert': 'Munera et Monitum',
      'Contact RaggieSoft': 'Alloquere RaggieSoft',
      'Contact': 'Alloquium',
      'RaggieSoft Hub': 'Vestibulum RaggieSoft',
      'RaggieSoft Settings': 'Temperamenta RaggieSoft',
      'RaggieSoft Store': 'Taberna RaggieSoft',
      'Store': 'Taberna',
      'Desktop Launcher': 'ductor Instrumentorum',
      'Global Directory': 'Index Universalis',
      'Studio Updates': 'Nuntii ex Vaeloria'
    }
  };

  function netPhrase(englishStr) {
    var host = getCurrentHost();
    if (isEnUsOnlyHost(host)) return englishStr;
    var code = getEffectiveNetworkLocale();
    var map = NETWORK_SUBMENU_PHRASES[code];
    return (map && map[englishStr]) ? map[englishStr] : englishStr;
  }

  function purgeLegacySubdomainHostCookie() {
    try {
      var host = getCurrentHost();
      if (/\.raggiesoft\.com$/.test(host)) {
        document.cookie = VALDAURA_LOCALE_COOKIE_KEY + '=; Path=/; Max-Age=0; expires=Thu, 01 Jan 1970 00:00:00 GMT';
        document.cookie = VALDAURA_LOCALE_COOKIE_KEY + '=; Path=/; Max-Age=0; expires=Thu, 01 Jan 1970 00:00:00 GMT; Secure';
      }
    } catch (e0) {}
  }

  function persistNetworkLocalePreference(code) {
    var normalized = String(code || '').toLowerCase();
    if (!SYNCED_VALDAURA_LOCALES[normalized]) return;
    purgeLegacySubdomainHostCookie();
    try { localStorage.setItem(VALDAURA_LOCALE_COOKIE_KEY, normalized); } catch (e) {}
    try {
      var host = getCurrentHost();
      var domAttr = (host === 'raggiesoft.com' || /\.raggiesoft\.com$/.test(host)) ? '; Domain=.raggiesoft.com' : '';
      var secAttr = window.location.protocol === 'https:' ? '; Secure' : '';
      document.cookie =
        VALDAURA_LOCALE_COOKIE_KEY + '=' + encodeURIComponent(normalized) +
        domAttr + '; Path=/; Max-Age=31536000; SameSite=Lax' + secAttr;
    } catch (e2) {}
  }

  /**
   * Reads, normalizes, and mirrors the visitor's active Valdaura-ecosystem language
   * across `document.cookie` (`Domain=.raggiesoft.com`) and `window.localStorage`.
   *
   * Priority Order (prevents stale `/<locale>` URL slugs from overwriting a newer
   * network-wide `.raggiesoft.com` language choice):
   *   1. Explicit `?lang=<code>` / `?locale=<code>` query parameter (intentional switch)
   *   2. Shared `.raggiesoft.com` cookie (`rs_valdaura_locale`)
   *   3. URL path prefix or `<html data-site-locale>` (first-time visitor initialization)
   *   4. Per-origin `localStorage` fallback
   */
  function resolveAndMirrorSyncedLocale() {
    purgeLegacySubdomainHostCookie();
    var host = getCurrentHost();
    var pathname = getCurrentPathname();
    var queryDetected = '';
    var pathDetected = '';

    if (
      host === 'raggiesoft.com' ||
      host === 'music.raggiesoft.com' ||
      host === 'settings.raggiesoft.com' ||
      host === 'valdaura.raggiesoft.com' ||
      host === 'pieralta.raggiesoft.com' ||
      host === 'store.raggiesoft.com'
    ) {
      try {
        var qp = new URLSearchParams(window.location.search || '');
        var qLang = (qp.get('lang') || qp.get('locale') || '').toLowerCase();
        if (qLang && SYNCED_VALDAURA_LOCALES[qLang]) {
          queryDetected = qLang;
        }
      } catch (e0) {}

      var segMatch = pathname.match(/^\/([a-z]{2}(?:-[a-z]{2})?|x-valdauran)(?:\/|$)/i);
      if (segMatch && SYNCED_VALDAURA_LOCALES[segMatch[1].toLowerCase()]) {
        pathDetected = segMatch[1].toLowerCase();
      } else if (document.documentElement.getAttribute('data-is-root-default') !== 'true') {
        var domSiteLoc = (document.documentElement.getAttribute('data-site-locale') || '').toLowerCase();
        if (domSiteLoc && SYNCED_VALDAURA_LOCALES[domSiteLoc]) {
          pathDetected = domSiteLoc;
        }
      }
    }

    /* Check shared `.raggiesoft.com` cookie (`rs_valdaura_locale`) */
    var cookieVal = '';
    try {
      var parts = (document.cookie || '').split(';');
      for (var i = 0; i < parts.length; i++) {
        var kv = parts[i].trim();
        if (kv.indexOf(VALDAURA_LOCALE_COOKIE_KEY + '=') === 0) {
          var candidate = decodeURIComponent(kv.slice(VALDAURA_LOCALE_COOKIE_KEY.length + 1)).toLowerCase();
          if (SYNCED_VALDAURA_LOCALES[candidate]) {
            cookieVal = candidate;
            break;
          }
        }
      }
    } catch (e) {}

    /* Check `localStorage['rs_valdaura_locale']` on the current origin */
    var storageVal = '';
    try {
      var rawStored = (localStorage.getItem(VALDAURA_LOCALE_COOKIE_KEY) || '').toLowerCase();
      if (SYNCED_VALDAURA_LOCALES[rawStored]) storageVal = rawStored;
    } catch (e2) {}

    var active = queryDetected || cookieVal || pathDetected || storageVal;
    if (!active || !SYNCED_VALDAURA_LOCALES[active]) return '';

    /* Mirror into both `localStorage` and `Domain=.raggiesoft.com` cookie if either side was missing/stale */
    if (storageVal !== active || cookieVal !== active) {
      persistNetworkLocalePreference(active);
    }
    return active;
  }

  function getEffectiveNetworkLocale() {
    var host = getCurrentHost();
    if (isEnUsOnlyHost(host)) {
      return 'en-us';
    }
    var saved = resolveAndMirrorSyncedLocale();
    if (saved && SYNCED_VALDAURA_LOCALES[saved]) return saved;
    if (host === 'valdaura.raggiesoft.com' || host === 'pieralta.raggiesoft.com') {
      return 'x-valdauran';
    }
    return 'en-us';
  }

  function stripKnownLocalePrefix(pathStr) {
    var clean = pathStr || '';
    var m = clean.match(/^\/([a-z]{2}(?:-[a-z]{2})?|x-valdauran)(\/.*)?$/i);
    if (m && SYNCED_VALDAURA_LOCALES[m[1].toLowerCase()]) {
      return m[2] || '';
    }
    return clean === '/' ? '' : clean;
  }

  function rewriteMultilingualHref(rawHref) {
    if (!rawHref) return rawHref;
    try {
      var u = new URL(rawHref, window.location.origin);
      var h = u.hostname.toLowerCase().replace(/^www\./, '');
      if (h === 'raggiesoft.com' || h === 'settings.raggiesoft.com' || h === 'valdaura.raggiesoft.com' || h === 'pieralta.raggiesoft.com') {
        var p = u.pathname || '/';
        if (p.indexOf('/api/') === 0 || p.indexOf('/assets/') === 0 || p === '/sw.js' || p === '/404.html' || p === '/sitemap.xml' || p === '/robots.txt') {
          return rawHref;
        }
        var cleanSub = stripKnownLocalePrefix(p);
        u.pathname = cleanSub || '/';
        return u.toString();
      }
    } catch (e) {}
    return rawHref;
  }

  /**
   * Keeps all cross-domain links to `raggiesoft.com`, `valdaura.raggiesoft.com`,
   * and `pieralta.raggiesoft.com` clean and slug-free (since PHP and Nginx resolve
   * the active language directly from the shared `.raggiesoft.com` cookie!).
   */
  function syncValdauraCrossPortalLinks() {
    resolveAndMirrorSyncedLocale();
    var links = document.querySelectorAll(
      'a[href^="https://raggiesoft.com"], a[href^="https://valdaura.raggiesoft.com"], a[href^="https://pieralta.raggiesoft.com"]'
    );
    for (var i = 0; i < links.length; i++) {
      var a = links[i];
      if (
        a.hasAttribute('data-set-locale') ||
        a.hasAttribute('data-switch-locale') ||
        a.hasAttribute('data-rs-net-lang')
      ) {
        continue;
      }
      var rawHref = a.getAttribute('href') || '';
      var nextHref = rewriteMultilingualHref(rawHref);
      if (nextHref && nextHref !== rawHref) {
        a.setAttribute('href', nextHref);
      }
    }
  }

  function buildNetworkLocaleTargetHref(targetCode, currentHost, currentPath) {
    var spec = SYNCED_VALDAURA_LOCALES[targetCode] || SYNCED_VALDAURA_LOCALES['en-us'];
    var cleanBase = stripKnownLocalePrefix(currentPath) || '/';
    if (currentHost === 'raggiesoft.com') {
      return cleanBase + '?lang=' + encodeURIComponent(targetCode);
    }
    if (currentHost === 'valdaura.raggiesoft.com' || currentHost === 'pieralta.raggiesoft.com') {
      if (!spec.portalSynced) {
        return 'https://valdaura.raggiesoft.com/learn/lexicon?lang=' + encodeURIComponent(targetCode);
      }
      return cleanBase + '?lang=' + encodeURIComponent(targetCode);
    }
    return '#rs-lang-' + targetCode;
  }

  function ensureGlobalNetworkLocaleHandlers() {
    if (window.__rsNetworkLocaleBound) return;
    window.__rsNetworkLocaleBound = true;

    /* 1. Capture any `[data-set-locale]` click across any site to persist `rs_valdaura_locale` */
    function handleSetLocaleClick(ev) {
      var target = ev.target;
      if (!target || typeof target.closest !== 'function') return;

      var settingsTrigger = target.closest('[data-rs-open-settings]');
      if (settingsTrigger && isStandalonePwa()) {
        ev.preventDefault();
        if (window.RaggieSoftSettings && typeof window.RaggieSoftSettings.openModal === 'function') {
          window.RaggieSoftSettings.openModal();
        } else {
          var sEl = document.createElement('script');
          sEl.src = 'https://assets.raggiesoft.com/common/js/raggiesoft-settings.js?v=20261213b';
          sEl.onload = function () {
            if (window.RaggieSoftSettings && typeof window.RaggieSoftSettings.openModal === 'function') {
              window.RaggieSoftSettings.openModal();
            }
          };
          document.head.appendChild(sEl);
        }
        return;
      }

      var directTrigger = target.closest('[data-set-locale]');
      if (directTrigger) {
        var directCode = (directTrigger.getAttribute('data-set-locale') || '').toLowerCase();
        if (SYNCED_VALDAURA_LOCALES[directCode]) {
          persistNetworkLocalePreference(directCode);
        }
      }

      var netBtn = target.closest('[data-rs-net-lang]');
      if (netBtn) {
        var chosen = (netBtn.getAttribute('data-rs-net-lang') || '').toLowerCase();
        if (!SYNCED_VALDAURA_LOCALES[chosen]) return;
        persistNetworkLocalePreference(chosen);
        try {
          window.dispatchEvent(
            new CustomEvent('rs:locale-change', { detail: { locale: chosen } })
          );
        } catch (eCustom) {}

        var host = getCurrentHost();
        var needsHardServerNavigation =
          host === 'raggiesoft.com' ||
          host === 'valdaura.raggiesoft.com' ||
          host === 'pieralta.raggiesoft.com' ||
          host === 'store.raggiesoft.com';

        if (!needsHardServerNavigation) {
          /* On client-reactive properties (including `settings.raggiesoft.com`, `books.`,
           * `music.`, `backstage.`, `launcher.`, etc.), update in-place immediately with
           * zero hash jump and zero unwanted redirect! */
          ev.preventDefault();
          if (window.RaggieSoftI18n && typeof window.RaggieSoftI18n.applyHtmlLang === 'function') {
            window.RaggieSoftI18n.applyHtmlLang(chosen);
          }
          forceRefreshNetworkChrome();
        }
      }
    }

    document.addEventListener('click', handleSetLocaleClick, true);
    document.addEventListener('auxclick', handleSetLocaleClick, true);

    function forceRefreshNetworkChrome() {
      var linksLists = document.querySelectorAll('.rs-network-links[data-rs-state]');
      for (var i = 0; i < linksLists.length; i++) {
        linksLists[i].removeAttribute('data-rs-state');
      }
      var mobSects = document.querySelectorAll('.rs-mobile-network-section');
      for (var m = 0; m < mobSects.length; m++) {
        if (mobSects[m].parentNode) mobSects[m].parentNode.removeChild(mobSects[m]);
      }
      initRaggieSoftNetworkMenu();
    }

    window.addEventListener('rs:locale-change', function (ev) {
      var code = ev && ev.detail && ev.detail.locale ? String(ev.detail.locale).toLowerCase() : getEffectiveNetworkLocale();
      lastBroadcastLocale = code;
      if (window.RaggieSoftI18n && typeof window.RaggieSoftI18n.applyHtmlLang === 'function') {
        window.RaggieSoftI18n.applyHtmlLang(code);
      }
      forceRefreshNetworkChrome();
    });

    /* Refresh the Network Bar language badge, cross-portal links, and live SPA listeners on swaps or tab focus */
    var lastBroadcastLocale = getEffectiveNetworkLocale();
    function checkAndBroadcastLocaleSync() {
      var latest = getEffectiveNetworkLocale();
      if (latest !== lastBroadcastLocale) {
        lastBroadcastLocale = latest;
        try {
          window.dispatchEvent(new CustomEvent('rs:locale-change', { detail: { locale: latest } }));
        } catch (eSync) {}
      }
      initRaggieSoftNetworkMenu();
    }
    document.addEventListener('elara:loaded', checkAndBroadcastLocaleSync);
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'visible') {
        checkAndBroadcastLocaleSync();
      }
    });

    /* 2. Dynamic SPA hover link safeguard (`pointerover`) */
    document.addEventListener('pointerover', function (ev) {
      var target = ev.target;
      if (!target || typeof target.closest !== 'function') return;
      var a = target.closest('a[href*="raggiesoft.com"]');
      if (
        !a ||
        a.hasAttribute('data-set-locale') ||
        a.hasAttribute('data-switch-locale') ||
        a.hasAttribute('data-rs-net-lang')
      ) {
        return;
      }
      var active = resolveAndMirrorSyncedLocale();
      if (!active) return;
      var cur = a.getAttribute('href') || '';
      var next = rewriteMultilingualHref(cur, active);
      if (next && next !== cur) {
        a.setAttribute('href', next);
      }
    });
  }

  /**
   * Developer / Creator Preview Override for the 24-hour Remembrance Ribbon (`?tribute=preview`):
   *   - Visiting `?tribute=preview` (or `?memoriam=preview`) stores `'on'` in `sessionStorage`
   *     for the current tab so the softened *"Remembering Sir Patrick Stewart (1940–2026)"*
   *     ribbon can be previewed on any day of the year.
   *   - Visiting `?tribute=off` clears `sessionStorage` and restores normal calendar rules.
   */
  function getTributePreviewOverride() {
    try {
      var params = new URLSearchParams(window.location.search || '');
      var raw = (params.get('tribute') || params.get('memoriam') || '').toLowerCase();
      if (raw === '1' || raw === 'true' || raw === 'on' || raw === 'preview') {
        try { sessionStorage.setItem(TRIBUTE_PREVIEW_SESSION_KEY, 'on'); } catch (e) {}
        return true;
      }
      if (raw === '0' || raw === 'false' || raw === 'off' || raw === 'normal') {
        try { sessionStorage.removeItem(TRIBUTE_PREVIEW_SESSION_KEY); } catch (e2) {}
        return false;
      }
      var saved = sessionStorage.getItem(TRIBUTE_PREVIEW_SESSION_KEY);
      if (saved === 'on') return true;
    } catch (e3) {}
    return null;
  }

  /**
   * Resolves the active Sir Patrick Stewart tribute phase (`'initial'`, `'remembrance'`, or `null`)
   * strictly in `America/New_York` Eastern Time:
   *   - `'initial'`:     Initial 30-day mourning period (`<= 2026-11-28T23:59:59-05:00`).
   *   - `'remembrance'`: Quiet 24-hour return on `2027-10-28` (one-time 1st anniversary)
   *                      and every summer on `July 13` (`year >= 2027`, his birthday),
   *                      or when previewing via `?tribute=preview`.
   *   - `null`:          Inactive (all other days; `/in-memoriam` stays permanently in the archive).
   */
  function getMemoriamPhase(customDate) {
    if (!(customDate instanceof Date)) {
      var preview = getTributePreviewOverride();
      if (preview === true) return 'remembrance';
      if (preview === false) return null;
    }

    try {
      var expiryMs = Date.parse(MEMORIAM_EXPIRES_ISO);
      var checkMs = customDate instanceof Date ? customDate.getTime() : Date.now();
      if (!isNaN(expiryMs) && checkMs <= expiryMs) {
        return 'initial';
      }
    } catch (e) {}

    var cal = getEasternCalendarDate(customDate);
    /* One-time 24-hour 1st anniversary of passing: October 28, 2027 (Eastern Time) */
    if (cal.year === 2027 && cal.month === 10 && cal.day === 28) {
      return 'remembrance';
    }
    /* Permanent annual 24-hour summer birthday celebration: July 13 every year (2027+) */
    if (cal.year >= 2027 && cal.month === 7 && cal.day === 13) {
      return 'remembrance';
    }
    return null;
  }

  /**
   * Returns `true` whenever either the initial 30-day tribute or a 24-hour annual
   * remembrance day (`Oct 28, 2027` or `July 13`) is active.
   */
  function isMemoriamActive(customDate) {
    return getMemoriamPhase(customDate) !== null;
  }

  /**
   * Resolves today's `{ year, month, day }` calendar numbers strictly in New York
   * time (`America/New_York`), regardless of whether the visitor is in Tokyo,
   * London, California, or Virginia.
   *
   * Three-tier progressive fallback:
   *   1. Modern `Temporal.Instant` API (newest JS standard, zero quirks).
   *   2. `Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York' }).formatToParts()`
   *      (supported in every evergreen browser—extracts numeric `year`, `month`, `day`).
   *   3. Local `Date` getters (`getFullYear()`, `getMonth() + 1` since JS months
   *      are 0-indexed `0..11`, and `getDate()`).
   */
  function getEasternCalendarDate(customDate) {
    var targetDate = customDate instanceof Date && !isNaN(customDate.getTime()) ? customDate : new Date();
    try {
      if (typeof Temporal !== 'undefined' && Temporal.Instant) {
        var instant = Temporal.Instant.fromEpochMilliseconds(targetDate.getTime());
        var zdt = instant.toZonedDateTimeISO('America/New_York');
        return { year: zdt.year, month: zdt.month, day: zdt.day };
      }
    } catch (e) {}

    try {
      var fmt = new Intl.DateTimeFormat('en-US', {
        timeZone: 'America/New_York',
        year: 'numeric',
        month: 'numeric',
        day: 'numeric'
      });
      var parts = fmt.formatToParts(targetDate);
      var year = 0;
      var month = 0;
      var day = 0;
      for (var i = 0; i < parts.length; i++) {
        if (parts[i].type === 'year') year = parseInt(parts[i].value, 10);
        else if (parts[i].type === 'month') month = parseInt(parts[i].value, 10);
        else if (parts[i].type === 'day') day = parseInt(parts[i].value, 10);
      }
      if (year > 0 && month > 0 && day > 0) {
        return { year: year, month: month, day: day };
      }
    } catch (e2) {}

    return {
      year: targetDate.getFullYear(),
      month: targetDate.getMonth() + 1,
      day: targetDate.getDate()
    };
  }

  /**
   * Computes which day-of-month in November is Black Friday for any given `year`.
   * Step-by-step calendar math:
   *   1. `Date.UTC(year, 10, 1)` creates November 1st (remember JS months start at `0`,
   *      so `10` = November!). `.getUTCDay()` returns `0` (Sun) through `6` (Sat),
   *      where `4` = Thursday.
   *   2. `1 + ((4 - nov1Dow + 7) % 7)` advances from Nov 1st to the FIRST Thursday of November.
   *   3. `+ 21` (3 full weeks) lands on the FOURTH Thursday of November (US Thanksgiving).
   *   4. `+ 1` lands on Black Friday! (For example, in 2026: Nov 26 is Thanksgiving -> returns `27`.)
   */
  function getBlackFridayDay(year) {
    var nov1Dow = new Date(Date.UTC(year, 10, 1)).getUTCDay(); /* 0=Sun .. 4=Thu .. 6=Sat */
    var firstThursday = 1 + ((4 - nov1Dow + 7) % 7);
    var thanksgivingDay = firstThursday + 21;
    return thanksgivingDay + 1;
  }

  /**
   * Developer / QA Preview Override via URL Query Parameter (`?holiday=preview`):
   *   - Visiting `?holiday=on` or `?holiday=preview` stores `'on'` in `sessionStorage`
   *     (which lasts only until this browser tab closes) and forces Holiday Mode on.
   *   - Visiting `?holiday=off` clears `sessionStorage` and forces Holiday Mode off.
   *   - Returns `null` when no preview override is active so normal calendar rules run.
   */
  function getHolidayPreviewOverride() {
    try {
      var params = new URLSearchParams(window.location.search || '');
      var raw = (params.get('holiday') || params.get('rs_holiday') || '').toLowerCase();
      if (raw === '1' || raw === 'true' || raw === 'on' || raw === 'preview') {
        try { sessionStorage.setItem(HOLIDAY_PREVIEW_SESSION_KEY, 'on'); } catch (e) {}
        return true;
      }
      if (raw === '0' || raw === 'false' || raw === 'off' || raw === 'normal') {
        try { sessionStorage.removeItem(HOLIDAY_PREVIEW_SESSION_KEY); } catch (e2) {}
        return false;
      }
      var saved = sessionStorage.getItem(HOLIDAY_PREVIEW_SESSION_KEY);
      if (saved === 'on') return true;
    } catch (e3) {}
    return null;
  }

  /**
   * Determines whether the annual Holiday Season greeting ribbon should display:
   *   1. Honors `?holiday=preview|off` when testing interactively.
   *   2. Respectful Tribute Rule: NEVER overlaps with Sir Patrick Stewart's 30-day
   *      In Memoriam window (so in November 2026, Holiday Mode waits until `00:00:00 EST`
   *      on Sunday, November 29, 2026).
   *   3. Otherwise active from Black Friday (`month === 11 && day >= BlackFriday`),
   *      all of December (`month === 12`), and New Year's Day (`month === 1 && day === 1`),
   *      packing away automatically on January 2!
   */
  function isHolidaySeasonActive(customDate) {
    if (!(customDate instanceof Date)) {
      var preview = getHolidayPreviewOverride();
      if (preview !== null) return preview;
    }

    /* Out of respect to the 2026 Sir Patrick Stewart tribute, never overlap with In Memoriam */
    if (isMemoriamActive(customDate)) {
      return false;
    }

    var cal = getEasternCalendarDate(customDate);
    if (cal.month === 12) {
      return true;
    }
    if (cal.month === 1) {
      return cal.day === 1;
    }
    if (cal.month === 11) {
      return cal.day >= getBlackFridayDay(cal.year);
    }
    return false;
  }

  /**
   * Top-level RaggieSoft properties for the Mobile Network Switcher (7x2 balanced 14-item grid).
   */
  var NETWORK_SITES = [
    { id: 'hub', href: 'https://raggiesoft.com', host: 'raggiesoft.com', icon: '🌐', label: 'RaggieSoft Hub' },
    { id: 'launcher', href: 'https://launcher.raggiesoft.com', host: 'launcher.raggiesoft.com', icon: '🚀', label: 'Desktop Launcher' },
    { id: 'delivery-studio', href: 'https://raggiesoftstudio.com', host: 'raggiesoftstudio.com', icon: '🧰', label: 'RaggieSoft Studio' },
    { id: 'dev-hub', href: 'https://raggiesoft.dev', host: 'raggiesoft.dev', icon: '💻', label: 'Developer Hub' },
    { id: 'nebulae', href: 'https://nebulae.raggiesoft.com', host: 'nebulae.raggiesoft.com', icon: '🌌', label: 'Nebulae Atlas' },
    { id: 'books', href: 'https://books.raggiesoft.com', host: 'books.raggiesoft.com', icon: '📚', label: 'Ocean View Archives' },
    { id: 'greatbeyond', href: 'https://greatbeyond.raggiesoft.com', host: 'greatbeyond.raggiesoft.com', icon: '🚂', label: 'The Great Beyond' },
    { id: 'crossroads', href: 'https://crossroads.raggiesoft.com', host: 'crossroads.raggiesoft.com', icon: '🧭', label: 'Story Crossroads' },
    { id: 'cedarrun', href: 'https://cedarrun.raggiesoft.com', host: 'cedarrun.raggiesoft.com', icon: '🌲', label: 'Cedar Run' },
    { id: 'valdaura', href: 'https://valdaura.raggiesoft.com', host: 'valdaura.raggiesoft.com', icon: '🏔️', label: 'Republica de Valdaura' },
    { id: 'pieralta', href: 'https://pieralta.raggiesoft.com', host: 'pieralta.raggiesoft.com', icon: '🏰', label: 'Castèld de Pieralta' },
    { id: 'backstage', href: 'https://backstage.raggiesoft.com', host: 'backstage.raggiesoft.com', icon: '🎬', label: 'RaggieSoft Backstage' },
    { id: 'music', href: 'https://music.raggiesoft.com', host: 'music.raggiesoft.com', icon: '🎧', label: 'The Listening Room' },
    { id: 'engineroom', href: 'https://engineroom.raggiesoft.com', host: 'engineroom.raggiesoft.com', icon: '⚙️', label: 'Engine Room' },
    { id: 'corporate', href: 'https://corporate.raggiesoft.com', host: 'corporate.raggiesoft.com', icon: '🏢', label: 'Corporate Media' },
    { id: 'storetrainer', href: 'https://storetrainer.raggiesoft.com', host: 'storetrainer.raggiesoft.com', icon: '💾', label: 'StoreTrainer' },
    { id: 'waystation', href: 'https://waystation.raggiesoft.com', host: 'waystation.raggiesoft.com', icon: '🔮', label: 'Global Directory' },
    { id: 'jessica', href: 'https://jessica.raggiesoft.com', host: 'jessica.raggiesoft.com', icon: '🛡️', label: 'Jessica (Stories)' },
    { id: 'updates', href: 'https://updates.raggiesoft.com', host: 'updates.raggiesoft.com', icon: '📰', label: 'Studio Updates' },
    { id: 'settings', href: 'https://settings.raggiesoft.com', host: 'settings.raggiesoft.com', icon: '🎛️', label: 'RaggieSoft Settings' },
    { id: 'portfolio', href: 'https://michaelpragsdale.com', host: 'michaelpragsdale.com', icon: '👔', label: 'Portfolio & Resume' }
  ];

  /**
   * Ocean View Archives, Story Crossroads & Lore Universes (`books.raggiesoft.com`, `crossroads`, `cedarrun`, `lore`).
   */
  var OCEAN_VIEW_ITEMS = [
    {
      id: 'story-crossroads',
      name: 'RaggieSoft Story Crossroads',
      href: 'https://crossroads.raggiesoft.com',
      pathPrefix: '/story-crossroads',
      icon: '🧭'
    },
    {
      id: 'cedar-run',
      name: 'Cedar Run (Story Crossroads)',
      href: 'https://cedarrun.raggiesoft.com',
      pathPrefix: '/cedar-run',
      icon: '🌲'
    },
    {
      id: 'valdaura',
      name: 'Republica de Valdaura (Civic & Language Portal)',
      href: 'https://valdaura.raggiesoft.com',
      pathPrefix: '/pieralta',
      icon: '🏔️'
    },
    {
      id: 'pieralta',
      name: 'Castèld de Pieralta & Checkpoint Delta Museum',
      href: 'https://pieralta.raggiesoft.com',
      pathPrefix: '/pieralta',
      icon: '🏰'
    },
    {
      id: 'ad-astra',
      name: 'Escape Velocity (Ad Astra)',
      href: 'https://books.raggiesoft.com/ad-astra',
      pathPrefix: '/ad-astra',
      icon: '🚀'
    },
    {
      id: 'contemporary',
      name: 'Contemporary Fiction (Library)',
      href: 'https://books.raggiesoft.com/library',
      pathPrefix: '/library',
      icon: '🌊'
    },
    {
      id: 'knox',
      name: 'Project: KNOX (Quantum Directive)',
      href: 'https://books.raggiesoft.com/knox',
      pathPrefix: '/knox',
      icon: '🕵️'
    },
    {
      id: 'aethel',
      name: 'The Silver Gauntlet of Aethel',
      href: 'https://books.raggiesoft.com/aethel-saga',
      pathPrefix: '/aethel',
      icon: '⚔️'
    },
    {
      id: 'great-beyond',
      name: 'The Great Beyond (Grand Concourse Zero)',
      href: 'https://greatbeyond.raggiesoft.com',
      pathPrefix: '/great-beyond',
      icon: '🚂'
    },
    {
      id: 'lore-archive',
      name: 'RaggieSoft Lore Encyclopedia',
      href: 'https://lore.raggiesoft.com',
      pathPrefix: '/',
      icon: '📖'
    }
  ];

  /**
   * Official Engine Room Records Band Roster in strict alphabetical order (A–Z).
   */
  var ENGINE_ROOM_BANDS = [
    {
      slug: 'crimson-node',
      name: 'Crimson Node',
      href: 'https://engineroom.raggiesoft.com/artists/crimson-node',
      icon: '🔴'
    },
    {
      slug: 'firelight',
      name: 'Firelight',
      href: 'https://engineroom.raggiesoft.com/artists/firelight',
      icon: '🔥'
    },
    {
      slug: 'fractured-prisms',
      name: 'Fractured Prisms',
      href: 'https://engineroom.raggiesoft.com/artists/fractured-prisms',
      icon: '💎'
    },
    {
      slug: 'mana-canvas',
      name: 'Mana Canvas',
      href: 'https://engineroom.raggiesoft.com/artists/mana-canvas',
      icon: '🎨'
    },
    {
      slug: 'the-arctic-symphony-project',
      name: 'The Arctic Symphony Project',
      href: 'https://engineroom.raggiesoft.com/artists/the-arctic-symphony-project',
      icon: '❄️'
    },
    {
      slug: 'the-paper-wall',
      name: 'The Paper Wall',
      href: 'https://engineroom.raggiesoft.com/artists/the-paper-wall',
      icon: '🧱'
    },
    {
      slug: 'the-stardust-engine',
      name: 'The Stardust Engine',
      href: 'https://stardust.raggiesoft.com',
      icon: '🚀'
    }
  ];

  /**
   * Engineering Portfolio CI/CD & Automation Scripts (`michaelpragsdale.com/build-team/*`).
   */
  var BUILD_TEAM_MEMBERS = [
    {
      slug: 'michael',
      name: 'Workstation Bootstrap (brooke.sh)',
      mobileLabel: 'brooke.sh (Bootstrap)',
      href: 'https://michaelpragsdale.com/build-team/michael',
      icon: '💻'
    },
    {
      slug: 'paige',
      name: 'Content & Search Compiler (paige.php)',
      mobileLabel: 'paige.php (Compiler)',
      href: 'https://michaelpragsdale.com/build-team/paige',
      icon: '📚'
    },
    {
      slug: 'jessica',
      name: 'Production Linux Host (jessica)',
      mobileLabel: 'Linux VPS (Nginx)',
      href: 'https://michaelpragsdale.com/build-team/jessica',
      icon: '🖥️'
    },
    {
      slug: 'harper',
      name: 'FFmpeg Media Pipeline (harper.sh)',
      mobileLabel: 'harper.sh (Media)',
      href: 'https://michaelpragsdale.com/build-team/harper',
      icon: '🎧'
    },
    {
      slug: 'jenna',
      name: 'Multi-Repo & CDN Sync (jenna-sync.sh)',
      mobileLabel: 'jenna-sync.sh (CDN)',
      href: 'https://michaelpragsdale.com/build-team/jenna',
      icon: '🚀'
    },
    {
      slug: 'sarah',
      name: 'Non-Root Cron Deployer (sarah-deploy.sh)',
      mobileLabel: 'sarah-deploy.sh (CD)',
      href: 'https://michaelpragsdale.com/build-team/sarah',
      icon: '🛡️'
    },
    {
      slug: 'amanda-elara',
      name: 'Front-Controller Router (elara.php)',
      mobileLabel: 'elara.php (Router)',
      href: 'https://michaelpragsdale.com/build-team/amanda-elara',
      icon: '🔀'
    }
  ];

  /**
   * 1. RaggieSoft Home (`RAGGIESOFT_HOME_ITEMS`):
   *    Everyday consumer applications for reading books, listening to albums,
   *    exploring behind-the-scenes extras, playing classic PC games, and tidy
   *    shared-computer cleanup — intentionally free of version numbers and developer jargon!
   */
  var RAGGIESOFT_HOME_ITEMS = [
    {
      id: 'launcher',
      name: 'RaggieSoft Launcher',
      mobileLabel: 'RaggieSoft Launcher',
      href: 'https://launcher.raggiesoft.com',
      icon: '🚀'
    },
    {
      id: 'book-reader-app',
      name: 'RaggieSoft Book Reader',
      mobileLabel: 'Book Reader',
      href: 'https://books.raggiesoft.com',
      icon: '📚'
    },
    {
      id: 'listening-room-app',
      name: 'The Listening Room',
      mobileLabel: 'The Listening Room',
      href: 'https://music.raggiesoft.com',
      icon: '🎧'
    },
    {
      id: 'backstage-app',
      name: 'RaggieSoft Backstage',
      mobileLabel: 'RaggieSoft Backstage',
      href: 'https://backstage.raggiesoft.com',
      icon: '🎬'
    },
    {
      id: 'storetrainer-app',
      name: 'RaggieSoft StoreTrainer',
      mobileLabel: 'StoreTrainer',
      href: 'https://storetrainer.raggiesoft.com',
      icon: '💾'
    },
    {
      id: 'cleanup-utility',
      name: 'RaggieSoft Cleanup',
      mobileLabel: 'RaggieSoft Cleanup',
      href: 'https://launcher.raggiesoft.com/cleanup',
      icon: '🧹'
    },
    {
      id: 'signal-decryptor',
      name: 'Signal Decryptor',
      mobileLabel: 'Signal Decryptor',
      href: 'https://raggiesoft.com/apps/cipher',
      icon: '🔐'
    }
  ];

  /**
   * 2. RaggieSoft Studio (`RAGGIESOFT_STUDIO_ITEMS`):
   *    The 8 individual products inside the **RaggieSoft Studio** umbrella suite
   *    (`https://raggiesoftstudio.com` — organized in a balanced 4 x 2 pillar
   *    layout: 6 Enterprise B2B workstations + 2 Free MIT Creator IDEs).
   */
  var RAGGIESOFT_STUDIO_ITEMS = [
    {
      id: 'delivery-studio',
      name: 'Delivery Studio',
      mobileLabel: 'Delivery Studio',
      href: 'https://raggiesoftstudio.com/delivery-studio',
      icon: '🧰'
    },
    {
      id: 'help-studio',
      name: 'Help Studio',
      mobileLabel: 'Help Studio',
      href: 'https://raggiesoftstudio.com/help-studio',
      icon: '📖'
    },
    {
      id: 'a11y-studio',
      name: 'Accessibility Studio',
      mobileLabel: 'Accessibility Studio',
      href: 'https://raggiesoftstudio.com/accessibility-studio',
      icon: '♿'
    },
    {
      id: 'document-studio',
      name: 'Document Studio',
      mobileLabel: 'Document Studio',
      href: 'https://raggiesoftstudio.com/document-studio',
      icon: '📄'
    },
    {
      id: 'training-studio',
      name: 'Training Studio',
      mobileLabel: 'Training Studio',
      href: 'https://raggiesoftstudio.com/training-studio',
      icon: '🎓'
    },
    {
      id: 'localization-studio',
      name: 'Localization Studio',
      mobileLabel: 'Localization Studio',
      href: 'https://raggiesoftstudio.com/localization-studio',
      icon: '🌐'
    },
    {
      id: 'publishing-studio',
      name: 'Publishing Studio',
      mobileLabel: 'Publishing Studio',
      href: 'https://raggiesoftstudio.com/publishing-studio',
      icon: '🖋️'
    },
    {
      id: 'audio-studio',
      name: 'Audio Studio',
      mobileLabel: 'Audio Studio',
      href: 'https://raggiesoftstudio.com/audio-studio',
      icon: '🎚️'
    }
  ];

  /**
   * 3. Cross-Suite Downloads & Open-Source Web Engine (`RAGGIESOFT_PLATFORM_ITEMS`):
   *    Rendered in the bottom footer bar of `📦 Products ▾` on desktop and inside
   *    the Studio accordion on mobile.
   */
  var RAGGIESOFT_PLATFORM_ITEMS = [
    {
      id: 'studio-downloads',
      name: 'Studio Downloads Hub',
      mobileLabel: 'Studio Downloads',
      href: 'https://raggiesoftstudio.com/download',
      icon: '📥'
    },
    {
      id: 'stardust-cms',
      name: 'Stardust Engine CMS',
      mobileLabel: 'Stardust Engine CMS',
      href: 'https://corporate.raggiesoft.com/projects/stardust-engine-cms',
      icon: '⚡'
    }
  ];

  /**
   * Official RaggieSoft Governance, Legal Policies & AI Transparency Links (`⚖️ Governance ▾`).
   * Surfaces direct 1-click access to Privacy Policy, Terms of Service, AI & Creative Process,
   * Master/Commercial Licensing, Recruitment Scam Alert, and Contact across every property.
   */
  var GOVERNANCE_ITEMS = [
    {
      id: 'privacy-policy',
      name: 'Privacy Policy',
      mobileLabel: 'Privacy Policy',
      href: 'https://raggiesoft.com/about/privacy',
      hostMatch: 'raggiesoft.com',
      pathMatch: '/about/privacy',
      icon: '🔒'
    },
    {
      id: 'terms-of-service',
      name: 'Terms of Service',
      mobileLabel: 'Terms of Service',
      href: 'https://raggiesoft.com/about/terms',
      hostMatch: 'raggiesoft.com',
      pathMatch: '/about/terms',
      icon: '📜'
    },
    {
      id: 'ai-disclaimer',
      name: 'AI & Creative Process',
      mobileLabel: 'AI & Process',
      href: 'https://raggiesoft.com/about/ai-disclaimer',
      hostMatch: 'raggiesoft.com',
      pathMatch: '/about/ai-disclaimer',
      icon: '🤖'
    },
    {
      id: 'master-licensing',
      name: 'Master & Commercial Licensing',
      mobileLabel: 'Licensing (MIT/CC)',
      href: 'https://corporate.raggiesoft.com/licensing',
      hostMatch: 'corporate.raggiesoft.com',
      pathMatch: '/licensing',
      icon: '⚖️'
    },
    {
      id: 'careers-scam-alert',
      name: 'Careers & Scam Alert',
      mobileLabel: 'Scam Alert',
      href: 'https://corporate.raggiesoft.com/careers',
      hostMatch: 'corporate.raggiesoft.com',
      pathMatch: '/careers',
      icon: '🛡️'
    },
    {
      id: 'network-contact',
      name: 'Contact RaggieSoft',
      mobileLabel: 'Contact',
      href: 'https://raggiesoft.com/contact',
      hostMatch: 'raggiesoft.com',
      pathMatch: '/contact',
      icon: '✉️'
    }
  ];

  /* ==========================================================================
   * SECTION 1: URL ROUTE MATCHERS & STANDALONE PWA IMMERSION GUARDS
   * ========================================================================== */

  /* Returns lowercase hostname stripped of any leading `www.` (e.g. `'books.raggiesoft.com'`). */
  function getCurrentHost() {
    try {
      return (window.location.hostname || '').toLowerCase().replace(/^www\./, '');
    } catch (e) {
      return '';
    }
  }

  /* Returns normalized URL pathname stripped of trailing slashes (so `'/knox/'` === `'/knox'`, while root stays `'/'`). */
  function getCurrentPathname() {
    try {
      return (window.location.pathname || '/').replace(/\/+$/, '') || '/';
    } catch (e) {
      return '/';
    }
  }

  /* Checks whether the visitor is currently viewing a specific Engine Room band's page
   * (handling The Stardust Engine's dedicated `stardust.raggiesoft.com` domain as well!). */
  function isBandActive(band, currentHost, currentPath) {
    if (band.slug === 'the-stardust-engine') {
      return (
        currentHost === 'stardust.raggiesoft.com' ||
        (currentHost === 'engineroom.raggiesoft.com' &&
          (currentPath.indexOf('/artists/the-stardust-engine') === 0 ||
            currentPath.indexOf('/artists/stardust-engine') === 0))
      );
    }
    return (
      currentHost === 'engineroom.raggiesoft.com' &&
      currentPath.indexOf('/artists/' + band.slug) === 0
    );
  }

  /* Checks whether the visitor is inside one of Ocean View Archives' or Story Crossroads' flagship literary universes. */
  function isOceanViewItemActive(item, currentHost, currentPath) {
    if (item.id === 'story-crossroads') {
      return currentHost === 'crossroads.raggiesoft.com';
    }
    if (item.id === 'lore-archive') {
      return currentHost === 'lore.raggiesoft.com';
    }
    if (item.id === 'valdaura') {
      return currentHost === 'valdaura.raggiesoft.com';
    }
    if (item.id === 'pieralta') {
      return currentHost === 'pieralta.raggiesoft.com';
    }
    if (item.id === 'great-beyond') {
      return currentHost === 'greatbeyond.raggiesoft.com';
    }
    if (item.id === 'cedar-run') {
      return (
        currentHost === 'cedarrun.raggiesoft.com' ||
        (currentHost === 'books.raggiesoft.com' &&
          (currentPath === '/cedar-run' || currentPath.indexOf('/cedar-run/') === 0))
      );
    }
    if (currentHost !== 'books.raggiesoft.com') return false;
    if (item.id === 'ad-astra') {
      return currentPath === '/ad-astra' || currentPath.indexOf('/ad-astra/') === 0;
    }
    if (item.id === 'contemporary') {
      return currentPath === '/library' || currentPath === '/catalog';
    }
    if (item.id === 'knox') {
      return currentPath === '/knox' || currentPath.indexOf('/quantum-directive') === 0;
    }
    if (item.id === 'aethel') {
      return currentPath === '/aethel-saga' || currentPath.indexOf('/aethel') === 0;
    }
    return false;
  }

  /* Checks whether the visitor is viewing a specific CI/CD persona dossier on `michaelpragsdale.com/build-team/*`. */
  function isBuildTeamMemberActive(member, currentHost, currentPath) {
    return (
      currentHost === 'michaelpragsdale.com' &&
      currentPath === '/build-team/' + member.slug
    );
  }

  /* Checks whether the visitor is currently viewing one of the software products in RaggieSoft Home or RaggieSoft Studio. */
  function isProductItemActive(product, currentHost, currentPath) {
    if (product.id === 'launcher') {
      return currentHost === 'launcher.raggiesoft.com' && currentPath.indexOf('/cleanup') !== 0;
    }
    if (product.id === 'cleanup-utility') {
      return currentHost === 'launcher.raggiesoft.com' && currentPath.indexOf('/cleanup') === 0;
    }
    if (product.id === 'studio-downloads') {
      return currentHost === 'raggiesoftstudio.com' && currentPath.indexOf('/download') === 0;
    }
    if (product.id === 'delivery-studio') {
      return currentHost === 'raggiesoftstudio.com' && currentPath.indexOf('/delivery-studio') === 0;
    }
    if (product.id === 'a11y-studio') {
      return (
        currentHost === 'a11y.raggiesoft.com' ||
        (currentHost === 'raggiesoftstudio.com' && currentPath.indexOf('/accessibility-studio') === 0)
      );
    }
    if (product.id === 'training-studio') {
      return currentHost === 'raggiesoftstudio.com' && currentPath.indexOf('/training-studio') === 0;
    }
    if (product.id === 'help-studio') {
      return currentHost === 'raggiesoftstudio.com' && currentPath.indexOf('/help-studio') === 0;
    }
    if (product.id === 'document-studio') {
      return currentHost === 'raggiesoftstudio.com' && currentPath.indexOf('/document-studio') === 0;
    }
    if (product.id === 'localization-studio') {
      return currentHost === 'raggiesoftstudio.com' && currentPath.indexOf('/localization-studio') === 0;
    }
    if (product.id === 'publishing-studio') {
      return currentHost === 'raggiesoftstudio.com' && currentPath.indexOf('/publishing-studio') === 0;
    }
    if (product.id === 'audio-studio') {
      return currentHost === 'raggiesoftstudio.com' && currentPath.indexOf('/audio-studio') === 0;
    }
    if (product.id === 'backstage-app') return currentHost === 'backstage.raggiesoft.com';
    if (product.id === 'book-reader-app') return currentHost === 'books.raggiesoft.com';
    if (product.id === 'storetrainer-app') return currentHost === 'storetrainer.raggiesoft.com';
    if (product.id === 'listening-room-app') return currentHost === 'music.raggiesoft.com';
    if (product.id === 'stardust-cms') {
      return (
        currentHost === 'corporate.raggiesoft.com' &&
        currentPath.indexOf('/projects/stardust-engine-cms') === 0
      );
    }
    if (product.id === 'signal-decryptor') {
      return currentHost === 'raggiesoft.com' && currentPath.indexOf('/apps/cipher') === 0;
    }
    return false;
  }

  /* Checks whether the visitor is currently viewing one of the legal/governance pages in `GOVERNANCE_ITEMS`. */
  function isGovernanceItemActive(item, currentHost, currentPath) {
    return (
      currentHost === item.hostMatch &&
      (currentPath === item.pathMatch || currentPath.indexOf(item.pathMatch + '/') === 0)
    );
  }

  /**
   * Detects whether the current property is running inside an installed native
   * Progressive Web App (PWA) window across all major OS platforms:
   *   - iOS Safari Home Screen WebClips: `window.navigator.standalone === true`
   *   - Android Trusted Web Activities (TWA): `document.referrer` starts with `'android-app://'`
   *   - Desktop & Android Chrome/Edge/Safari PWAs: `matchMedia('(display-mode: standalone)...')`
   */
  function isStandalonePwa() {
    try {
      if (window.navigator && window.navigator.standalone === true) {
        return true;
      }
      if (document.referrer && document.referrer.indexOf('android-app://') === 0) {
        return true;
      }
      if (typeof window.matchMedia === 'function') {
        if (
          window.matchMedia(
            '(display-mode: standalone), (display-mode: window-controls-overlay), (display-mode: minimal-ui), (display-mode: fullscreen)'
          ).matches
        ) {
          return true;
        }
      }
    } catch (e) {}
    return false;
  }

  /**
   * Capture-Phase External Link Router for Installed PWAs:
   * Notice the `true` 3rd argument passed to `document.addEventListener('click', ..., true)`!
   * In the DOM event model:
   *   1. CAPTURE PHASE (`true`): Travels TOP-DOWN from `document` -> `<body>` -> `<a>` FIRST.
   *   2. BUBBLE PHASE (`false`): Travels BOTTOM-UP from `<a>` -> `<body>` -> `document` SECOND.
   * Running in the capture phase guarantees that if a user inside an installed PWA
   * (e.g. RaggieSoft Book Reader) clicks a link to another hostname (`music.raggiesoft.com`),
   * we stamp `target="_blank" rel="noopener noreferrer"` BEFORE the click finishes so the
   * OS opens their system web browser instead of trapping them in an out-of-scope popup!
   */
  function ensureStandaloneExternalLinkRouting() {
    if (window.__rsPwaExternalLinkRoutingBound) return;
    window.__rsPwaExternalLinkRoutingBound = true;

    document.addEventListener(
      'click',
      function (e) {
        if (!isStandalonePwa()) return;
        var target = e.target;
        if (!target || typeof target.closest !== 'function') return;
        var anchor = target.closest('a[href]');
        if (!anchor) return;
        var rawHref = anchor.getAttribute('href') || '';
        if (!rawHref || rawHref.charAt(0) === '#' || rawHref.indexOf('javascript:') === 0) return;

        try {
          var parsedUrl = new URL(anchor.href, window.location.href);
          if (
            (parsedUrl.protocol === 'http:' || parsedUrl.protocol === 'https:') &&
            parsedUrl.hostname.toLowerCase() !== (window.location.hostname || '').toLowerCase()
          ) {
            anchor.setAttribute('target', '_blank');
            anchor.setAttribute('rel', 'noopener noreferrer');
          }
        } catch (err) {}
      },
      true
    );
  }

  /**
   * Injects `<style id="rs-network-core-css">` directly into `<head>` once per tab.
   * Why embed core CSS inside JS when `raggiesoft-network.css` also exists?
   * Defense-in-depth! Static SSG sites or CDN caches might briefly serve an older
   * stylesheet version during deployments; injecting these core layout, contrast,
   * iOS `100dvh` scroll, and PWA hiding rules guarantees zero broken dropdowns.
   */
  function ensureNetworkStylesInjected() {
    if (!document.head || document.getElementById('rs-network-core-css')) return;
    var style = document.createElement('style');
    style.id = 'rs-network-core-css';
    style.textContent = [
      '[slot="banner"], .bs-banner-slot { display: flex !important; flex-direction: column !important; align-items: stretch !important; width: 100% !important; max-width: 100% !important; position: relative !important; z-index: 10 !important; overflow: visible !important; }',
      '.rs-network-bar { display: block !important; width: 100% !important; max-width: 100% !important; box-sizing: border-box !important; flex: 0 0 100% !important; position: relative; z-index: 10 !important; overflow: visible !important; background-color: #060913 !important; color: #f8fafc !important; border-bottom: 1px solid rgba(148, 163, 184, 0.32) !important; font-size: 0.72rem; line-height: 1.2; }',
      '.rs-network-bar:hover, .rs-network-bar:focus-within, .rs-network-bar.is-open, .rs-network-bar:has(.rs-network-dropdown.is-open), [slot="banner"]:hover, [slot="banner"]:focus-within, [slot="banner"]:has(.rs-network-dropdown.is-open), .bs-banner-slot:hover, .bs-banner-slot:focus-within, .bs-banner-slot:has(.rs-network-dropdown.is-open) { z-index: 1038 !important; }',
      'html:has([aria-modal="true"]:not([hidden]):not([aria-hidden="true"])) .rs-network-bar, html:has([aria-modal="true"]:not([hidden]):not([aria-hidden="true"])) .rs-memoriam-bar, html:has([aria-modal="true"]:not([hidden]):not([aria-hidden="true"])) .rs-holiday-bar, html:has([aria-modal="true"]:not([hidden]):not([aria-hidden="true"])) [slot="banner"], html:has([aria-modal="true"]:not([hidden]):not([aria-hidden="true"])) .bs-banner-slot, html:has(dialog[open]) .rs-network-bar, html:has(dialog[open]) .rs-memoriam-bar, html:has(dialog[open]) .rs-holiday-bar, html:has(dialog[open]) [slot="banner"], html:has(dialog[open]) .bs-banner-slot, html:has(wa-dialog[open]) .rs-network-bar, html:has(wa-dialog[open]) .rs-memoriam-bar, html:has(wa-dialog[open]) .rs-holiday-bar, html:has(wa-dialog[open]) [slot="banner"], html:has(wa-dialog[open]) .bs-banner-slot, html:has(wa-drawer[open]) .rs-network-bar, html:has(wa-drawer[open]) .rs-memoriam-bar, html:has(wa-drawer[open]) .rs-holiday-bar, html:has(wa-drawer[open]) [slot="banner"], html:has(wa-drawer[open]) .bs-banner-slot, html:has(.modal.show) .rs-network-bar, html:has(.modal.show) .rs-memoriam-bar, html:has(.modal.show) .rs-holiday-bar, html:has(.offcanvas.show) .rs-network-bar, html:has(.offcanvas.show) .rs-memoriam-bar, html:has(.offcanvas.show) .rs-holiday-bar, html:has(.reader-sidebar.open) .rs-network-bar, html:has(.reader-sidebar.open) .rs-memoriam-bar, html:has(.reader-sidebar.open) .rs-holiday-bar, html:has(.rs-sidebar.open) .rs-network-bar, html:has(.rs-sidebar.open) .rs-memoriam-bar, html:has(.rs-sidebar.open) .rs-holiday-bar { z-index: 0 !important; pointer-events: none !important; }',
      'html[data-bs-theme="light"] .rs-network-bar, html[data-theme="light"] .rs-network-bar, html[data-color-scheme="light"] .rs-network-bar { background-color: #0b1120 !important; color: #f8fafc !important; border-bottom: 1px solid #1e293b !important; }',
      '.rs-network-bar-inner, .rs-network-bar > div { width: 100% !important; max-width: none !important; box-sizing: border-box !important; margin: 0 !important; min-height: 28px; padding: 0.18rem 0.75rem !important; display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 0.18rem 0.45rem; }',
      '.rs-network-bar-inner, .rs-network-links, .rs-network-bar > div, .rs-network-bar > div > ul { overflow: visible !important; }',
      '.rs-network-label, .rs-network-bar > div > span:first-child { color: #fbbf24 !important; font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-weight: 700; font-size: 0.66rem; text-transform: uppercase; letter-spacing: 0.05em; white-space: nowrap; }',
      '@media (min-width: 768px) and (max-width: 1460px) { .rs-network-label, .rs-network-bar > div > span:first-child { display: none !important; } .rs-network-bar-inner, .rs-network-bar > div { justify-content: center; } }',
      '.rs-network-links, .rs-network-bar > div > ul:not(.rs-network-dropdown-menu) { display: flex; align-items: center; justify-content: center; flex-wrap: wrap; gap: 0.16rem 0.12rem; list-style: none; margin: 0; padding: 0; }',
      '.rs-network-links > li > a, .rs-network-bar > div > ul > li > a { display: inline-flex; align-items: center; gap: 0.22rem; padding: 0.12rem 0.42rem; border-radius: 0.3rem; background-color: transparent !important; color: #f1f5f9 !important; text-decoration: none !important; font-weight: 600; font-size: 0.72rem; line-height: 1.2; border: 1px solid transparent !important; white-space: nowrap; }',
      '.rs-network-links > li > a:hover, .rs-network-links > li > a:focus-visible, .rs-network-bar > div > ul > li > a:hover, .rs-network-bar > div > ul > li > a:focus-visible { background-color: #1e293b !important; color: #38bdf8 !important; border-color: rgba(56, 189, 248, 0.55) !important; }',
      '.rs-network-links > li > a[aria-current="page"], .rs-network-links > li > a.is-active, .rs-network-bar > div > ul > li > a[aria-current="page"], .rs-network-bar > div > ul > li > a.is-active { background-color: rgba(56, 189, 248, 0.2) !important; color: #38bdf8 !important; border-color: rgba(56, 189, 248, 0.65) !important; font-weight: 700; }',
      '.rs-network-dropdown { position: relative; display: inline-flex; align-items: center; }',
      '.rs-network-dropdown-toggle { display: inline-flex; align-items: center; gap: 0.22rem; padding: 0.12rem 0.42rem; border-radius: 0.3rem; background: transparent !important; color: #f1f5f9 !important; font-family: inherit; font-weight: 600; font-size: 0.72rem; line-height: 1.2; border: 1px solid transparent !important; cursor: pointer; white-space: nowrap; transition: background-color 0.15s ease, color 0.15s ease, border-color 0.15s ease; }',
      '.rs-network-dropdown-toggle:hover, .rs-network-dropdown-toggle:focus-visible, .rs-network-dropdown.is-open .rs-network-dropdown-toggle { background-color: #1e293b !important; color: #38bdf8 !important; border-color: rgba(56, 189, 248, 0.55) !important; }',
      '.rs-network-dropdown-toggle.is-active { background-color: rgba(56, 189, 248, 0.2) !important; color: #38bdf8 !important; border-color: rgba(56, 189, 248, 0.65) !important; font-weight: 700; }',
      '.rs-network-caret { font-size: 0.65rem; opacity: 0.85; transition: transform 0.15s ease; }',
      '.rs-network-dropdown.is-open .rs-network-caret { transform: rotate(180deg); }',
      '.rs-network-bar .rs-network-dropdown-menu, .rs-network-dropdown-menu { display: none; position: absolute; top: calc(100% + 0.2rem); left: 0; min-width: 255px; box-sizing: border-box !important; background-color: #0b1120 !important; color: #f8fafc !important; border: 1px solid rgba(56, 189, 248, 0.45) !important; border-radius: 0.55rem; padding: 0.4rem; box-shadow: 0 16px 36px rgba(0, 0, 0, 0.65); list-style: none !important; margin: 0 !important; z-index: 2000; }',
      '@media (min-width: 768px) { .rs-network-bar .rs-network-dropdown-menu.rs-network-dropdown-menu--split, .rs-network-dropdown-menu.rs-network-dropdown-menu--split { min-width: 500px; width: max-content; max-width: calc(100vw - 2rem); padding: 0.5rem 0.55rem; } }',
      '.rs-network-dropdown-columns { display: grid; grid-template-columns: 1fr; gap: 0.5rem; }',
      '@media (min-width: 640px) { .rs-network-dropdown-columns { grid-template-columns: repeat(2, minmax(220px, 1fr)); gap: 0.55rem; } .rs-network-dropdown-col + .rs-network-dropdown-col { border-left: 1px solid rgba(148, 163, 184, 0.24); padding-left: 0.55rem; } }',
      '.rs-network-dropdown-col { display: flex; flex-direction: column; min-width: 0; box-sizing: border-box; }',
      '.rs-network-dropdown-list { list-style: none !important; margin: 0 !important; padding: 0 !important; display: flex; flex-direction: column; gap: 0.06rem; }',
      '.rs-network-dropdown-list > li { list-style: none !important; margin: 0 !important; padding: 0 !important; }',
      '.rs-network-dropdown-sub { font-size: 0.67rem; font-weight: 500; color: #cbd5e1 !important; padding: 0 0.55rem 0.3rem; line-height: 1.25; white-space: nowrap; }',
      '.rs-network-dropdown-footer { margin-top: 0.4rem; padding-top: 0.35rem; border-top: 1px solid rgba(148, 163, 184, 0.24); display: grid; grid-template-columns: 1fr; gap: 0.2rem; }',
      '@media (min-width: 640px) { .rs-network-dropdown-footer { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.55rem; } }',
      '@media (min-width: 768px) { .rs-network-bar .rs-network-dropdown:last-child > .rs-network-dropdown-menu, .rs-network-bar .rs-network-dropdown[data-rs-dropdown="portfolio"] > .rs-network-dropdown-menu, .rs-network-bar .rs-network-dropdown[data-rs-dropdown="products"] > .rs-network-dropdown-menu, .rs-network-bar .rs-network-dropdown[data-rs-dropdown="governance"] > .rs-network-dropdown-menu, .rs-network-bar .rs-network-dropdown[data-rs-dropdown="language"] > .rs-network-dropdown-menu, .rs-network-dropdown:last-child > .rs-network-dropdown-menu, .rs-network-dropdown[data-rs-dropdown="portfolio"] > .rs-network-dropdown-menu, .rs-network-dropdown[data-rs-dropdown="products"] > .rs-network-dropdown-menu, .rs-network-dropdown[data-rs-dropdown="governance"] > .rs-network-dropdown-menu, .rs-network-dropdown[data-rs-dropdown="language"] > .rs-network-dropdown-menu { left: auto !important; right: 0 !important; } }',
      '.rs-net-flag-svg { display: inline-block; vertical-align: middle; border-radius: 2px; box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.25); flex-shrink: 0; }',
      '.rs-network-lang-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.22rem; list-style: none !important; margin: 0 !important; padding: 0.2rem 0.15rem !important; }',
      '.rs-network-lang-note { font-size: 0.68rem !important; line-height: 1.35 !important; color: #cbd5e1 !important; padding: 0.35rem 0.5rem 0.2rem !important; border-top: 1px solid rgba(148, 163, 184, 0.22); margin-top: 0.2rem; }',
      '.rs-network-dropdown-menu::before { content: ""; position: absolute; top: -0.65rem; left: -0.75rem; right: -0.75rem; height: 0.75rem; background: transparent; }',
      '.rs-network-bar .rs-network-dropdown.is-open > .rs-network-dropdown-menu, .rs-network-dropdown.is-open > .rs-network-dropdown-menu { display: block !important; }',
      '@media (hover: hover) and (pointer: fine) { .rs-network-bar .rs-network-dropdown:hover > .rs-network-dropdown-menu, .rs-network-dropdown:hover > .rs-network-dropdown-menu { display: block !important; } }',
      '.rs-network-dropdown-menu > li { list-style: none !important; margin: 0 !important; padding: 0 !important; }',
      '.rs-network-dropdown-header { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-size: 0.64rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.08em; color: #fbbf24 !important; padding: 0.35rem 0.55rem 0.2rem; }',
      '.rs-network-dropdown-divider { height: 1px; background-color: rgba(148, 163, 184, 0.25); margin: 0.3rem 0.25rem; }',
      '.rs-network-dropdown-menu a { display: flex !important; align-items: center; gap: 0.45rem; width: 100%; box-sizing: border-box !important; padding: 0.38rem 0.6rem !important; border-radius: 0.38rem; font-size: 0.76rem !important; font-weight: 600; color: #f1f5f9 !important; background-color: transparent !important; text-decoration: none !important; border: 1px solid transparent !important; white-space: nowrap; }',
      '.rs-network-dropdown-menu a:hover, .rs-network-dropdown-menu a:focus-visible { background-color: #1e293b !important; color: #38bdf8 !important; border-color: rgba(56, 189, 248, 0.45) !important; }',
      '.rs-network-dropdown-menu a.is-active, .rs-network-dropdown-menu a[aria-current="page"] { background-color: rgba(56, 189, 248, 0.2) !important; color: #38bdf8 !important; border-color: rgba(56, 189, 248, 0.6) !important; font-weight: 700; }',
      '.rs-network-dropdown-menu a.rs-network-dropdown-brand-link { justify-content: space-between; font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace !important; font-size: 0.66rem !important; font-weight: 800 !important; text-transform: uppercase; letter-spacing: 0.07em; color: #fbbf24 !important; padding: 0.34rem 0.55rem 0.22rem !important; }',
      '.rs-network-dropdown-menu a.rs-network-dropdown-brand-link:hover, .rs-network-dropdown-menu a.rs-network-dropdown-brand-link:focus-visible { background-color: rgba(251, 191, 36, 0.14) !important; color: #fde68a !important; border-color: rgba(251, 191, 36, 0.5) !important; }',
      '.rs-network-dropdown-menu a.rs-network-dropdown-brand-link.is-active, .rs-network-dropdown-menu a.rs-network-dropdown-brand-link[aria-current="page"] { background-color: rgba(251, 191, 36, 0.18) !important; color: #fde68a !important; border-color: rgba(251, 191, 36, 0.65) !important; }',
      '.rs-mobile-network-section { display: none; width: 100%; margin-top: 0.75rem; padding-top: 0.75rem; padding-bottom: 0.5rem; border-top: 1px solid rgba(148, 163, 184, 0.28); }',
      '.rs-mobile-network-title { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-size: 0.68rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.08em; color: #fbbf24; margin-bottom: 0.5rem; padding: 0 0.25rem; display: flex; align-items: center; gap: 0.35rem; }',
      '[data-bs-theme="light"] .rs-mobile-network-title, [data-theme="light"] .rs-mobile-network-title, [data-color-scheme="light"] .rs-mobile-network-title, html.light .rs-mobile-network-title { color: #854d0e !important; }',
      '.rs-mobile-network-grid { display: grid !important; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.35rem; list-style: none !important; margin: 0 !important; padding: 0 !important; }',
      '.rs-mobile-network-grid > li { list-style: none !important; margin: 0 !important; padding: 0 !important; min-width: 0; }',
      '.rs-mobile-network-link { display: flex; align-items: center; gap: 0.38rem; padding: 0.38rem 0.55rem; min-height: 38px; border-radius: 0.45rem; font-size: 0.75rem; font-weight: 600; text-decoration: none !important; color: #e2e8f0; background-color: rgba(15, 23, 42, 0.78); border: 1px solid rgba(148, 163, 184, 0.24); line-height: 1.2; min-width: 0; }',
      '[data-bs-theme="light"] .rs-mobile-network-link, [data-theme="light"] .rs-mobile-network-link, [data-color-scheme="light"] .rs-mobile-network-link, html.light .rs-mobile-network-link { color: #0f172a !important; background-color: #f1f5f9 !important; border-color: #64748b !important; }',
      '.rs-mobile-network-link.is-active, .rs-mobile-network-link[aria-current="page"] { background-color: rgba(56, 189, 248, 0.18); color: #38bdf8; border-color: rgba(56, 189, 248, 0.6); font-weight: 700; }',
      '[data-bs-theme="light"] .rs-mobile-network-link.is-active, [data-bs-theme="light"] .rs-mobile-network-link[aria-current="page"], [data-theme="light"] .rs-mobile-network-link.is-active, [data-theme="light"] .rs-mobile-network-link[aria-current="page"], [data-color-scheme="light"] .rs-mobile-network-link.is-active, [data-color-scheme="light"] .rs-mobile-network-link[aria-current="page"] { background-color: #e0f2fe !important; color: #0c4a6e !important; border-color: #0284c7 !important; }',
      '.rs-mobile-network-text { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }',
      '.rs-mobile-submenus { display: flex; flex-direction: column; gap: 0.4rem; margin-top: 0.55rem; }',
      '.rs-mobile-submenu { border: 1px solid rgba(148, 163, 184, 0.28); border-radius: 0.5rem; background-color: rgba(15, 23, 42, 0.55); overflow: hidden; }',
      '.rs-mobile-submenu-summary { appearance: none; width: 100%; border: 0; background: transparent; text-align: left; list-style: none; display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; padding: 0.48rem 0.65rem; font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-size: 0.7rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.05em; color: #fbbf24; cursor: pointer; user-select: none; }',
      '.rs-mobile-submenu-summary::-webkit-details-marker { display: none; }',
      '.rs-mobile-submenu-summary:focus-visible { outline: 2px solid #38bdf8; outline-offset: -2px; }',
      '.rs-mobile-submenu-caret { font-size: 0.75rem; transition: transform 0.15s ease; }',
      '.rs-mobile-submenu[open] .rs-mobile-submenu-caret, .rs-mobile-submenu.is-open .rs-mobile-submenu-caret, .rs-mobile-submenu-summary[aria-expanded="true"] .rs-mobile-submenu-caret { transform: rotate(180deg); }',
      '.rs-mobile-submenu-body { padding: 0.2rem 0.5rem 0.55rem; border-top: 1px solid rgba(148, 163, 184, 0.2); }',
      '.rs-mobile-submenu-body[hidden] { display: none !important; }',
      '[data-bs-theme="light"] .rs-mobile-submenu, [data-theme="light"] .rs-mobile-submenu, [data-color-scheme="light"] .rs-mobile-submenu, html.light .rs-mobile-submenu { background-color: #f8fafc !important; border-color: #94a3b8 !important; }',
      '[data-bs-theme="light"] .rs-mobile-submenu-summary, [data-theme="light"] .rs-mobile-submenu-summary, [data-color-scheme="light"] .rs-mobile-submenu-summary, html.light .rs-mobile-submenu-summary { color: #854d0e !important; }',
      '.rs-mobile-header-toggle { display: none !important; }',
      '@media (max-width: 1120px) { body.rs-has-primary-nav .rs-network-bar { display: none !important; } .rs-mobile-network-section[data-rs-breakpoint="1120"] { display: block !important; } #primary-navigation { max-height: calc(100vh - 4.5rem) !important; max-height: calc(100dvh - 4.5rem - env(safe-area-inset-top, 0px)) !important; overflow-y: auto !important; overflow-x: hidden !important; -webkit-overflow-scrolling: touch; overscroll-behavior: contain; padding-bottom: calc(3.25rem + env(safe-area-inset-bottom, 0px)) !important; } }',
      '@media (max-width: 767.98px) { body.rs-has-md-nav .rs-network-bar { display: none !important; } .rs-mobile-network-section[data-rs-breakpoint="768"] { display: block !important; } *:has(> .rs-mobile-header-toggle) > a:first-child { flex: 1 1 0%; min-width: 0; } .rs-mobile-header-toggle { display: inline-flex !important; align-items: center; justify-content: center; flex: 0 0 auto; width: 2.75rem; height: 2.75rem; min-width: 44px; min-height: 44px; padding: 0; border-radius: 0.5rem; border: 1px solid rgba(148, 163, 184, 0.45); background-color: rgba(15, 23, 42, 0.08); color: inherit; cursor: pointer; appearance: none; } .rs-mobile-header-toggle .rs-icon-close { display: none; } .rs-mobile-header-toggle[aria-expanded="true"] .rs-icon-bars { display: none; } .rs-mobile-header-toggle[aria-expanded="true"] .rs-icon-close { display: block; } #header-navigation-panel[data-rs-collapsible="true"]:not(.is-open) { display: none !important; } #header-navigation-panel[data-rs-collapsible="true"].is-open { display: flex !important; flex-direction: column !important; align-items: stretch !important; gap: 0.65rem !important; width: 100% !important; flex: 0 0 100% !important; margin-top: 0.45rem !important; padding-top: 0.7rem !important; border-top: 1px solid rgba(148, 163, 184, 0.3) !important; } #header-navigation-panel, #navbarCollapse, #music-mobile-navigation, .rs-standalone-network-bar.is-open .rs-network-links { max-height: calc(100vh - 4.5rem) !important; max-height: calc(100dvh - 4.5rem - env(safe-area-inset-top, 0px)) !important; overflow-y: auto !important; overflow-x: hidden !important; -webkit-overflow-scrolling: touch; overscroll-behavior: contain; padding-bottom: calc(3.25rem + env(safe-area-inset-bottom, 0px)) !important; } .rs-standalone-network-bar { position: sticky !important; top: 0 !important; z-index: 1035 !important; } .rs-standalone-network-bar .rs-network-mobile-toggle { display: inline-flex !important; } .rs-standalone-network-bar .rs-network-links { display: none !important; width: 100%; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.4rem; padding-top: 0.5rem; margin-top: 0.35rem; border-top: 1px solid rgba(148, 163, 184, 0.28); } .rs-standalone-network-bar.is-open .rs-network-links { display: grid !important; } .rs-standalone-network-bar .rs-network-links > li > a, .rs-standalone-network-bar .rs-network-dropdown-toggle { width: 100% !important; min-height: 38px; padding: 0.4rem 0.6rem !important; background-color: rgba(30, 41, 59, 0.75) !important; border-color: rgba(148, 163, 184, 0.3) !important; justify-content: flex-start; } .rs-standalone-network-bar .rs-network-dropdown { display: flex !important; flex-direction: column; align-items: stretch; } .rs-standalone-network-bar .rs-network-dropdown.is-open { grid-column: 1 / -1; } .rs-standalone-network-bar .rs-network-dropdown-menu { position: static !important; width: 100% !important; margin-top: 0.35rem !important; box-shadow: none !important; } }',
      '.rs-mobile-network-section[data-rs-breakpoint="always"] { display: block !important; }',
      '.rs-memoriam-bar { display: block !important; width: 100% !important; max-width: 100% !important; box-sizing: border-box !important; flex: 0 0 100% !important; background: linear-gradient(90deg, #040711 0%, #0b132b 50%, #040711 100%) !important; color: #f8fafc !important; border-bottom: 1px solid rgba(251, 191, 36, 0.45) !important; font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; font-size: 0.78rem; line-height: 1.45; z-index: 9; position: relative; }',
      'html[data-bs-theme="light"] .rs-memoriam-bar, html[data-theme="light"] .rs-memoriam-bar, html[data-color-scheme="light"] .rs-memoriam-bar { background: linear-gradient(90deg, #0b1120 0%, #172554 50%, #0b1120 100%) !important; color: #f8fafc !important; border-bottom: 1px solid #d97706 !important; }',
      '.rs-memoriam-inner { width: 100% !important; max-width: none !important; box-sizing: border-box !important; margin: 0 !important; padding: 0.4rem 1.25rem !important; display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 0.4rem 1rem; }',
      '.rs-memoriam-text { margin: 0 !important; padding: 0 !important; color: #f1f5f9 !important; font-size: 0.78rem; line-height: 1.45; text-wrap: pretty; }',
      '.rs-memoriam-star { color: #fbbf24 !important; margin-right: 0.35rem; font-size: 0.85rem; }',
      '.rs-memoriam-label { color: #fde68a !important; font-weight: 700; letter-spacing: 0.02em; }',
      '.rs-memoriam-sep { color: #94a3b8 !important; margin: 0 0.35rem; }',
      '.rs-memoriam-quote { color: #e2e8f0 !important; }',
      '.rs-memoriam-link { display: inline-flex; align-items: center; gap: 0.3rem; min-block-size: 26px; padding: 0.2rem 0.65rem; border-radius: 999px; background-color: rgba(251, 191, 36, 0.14) !important; color: #fde68a !important; border: 1px solid rgba(251, 191, 36, 0.55) !important; font-size: 0.74rem; font-weight: 700; text-decoration: none !important; white-space: nowrap; transition: background-color 0.15s ease, color 0.15s ease, border-color 0.15s ease; }',
      '.rs-memoriam-link:hover, .rs-memoriam-link:focus-visible { background-color: #fbbf24 !important; color: #090d16 !important; border-color: #fbbf24 !important; }',
      '.rs-memoriam-link:focus-visible { outline: 3px solid #38bdf8 !important; outline-offset: 2px !important; }',
      '@media (max-width: 767.98px) { .rs-memoriam-inner { flex-direction: row; align-items: center; justify-content: space-between; flex-wrap: nowrap; gap: 0.5rem; padding: 0.3rem 0.75rem !important; } .rs-memoriam-text { font-size: 0.72rem; line-height: 1.25; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0; } .rs-memoriam-sep, .rs-memoriam-quote { display: none !important; } .rs-memoriam-link { padding: 0.16rem 0.55rem; min-block-size: 24px; font-size: 0.7rem; flex-shrink: 0; } }',
      '.rs-holiday-bar { display: block !important; width: 100% !important; max-width: 100% !important; box-sizing: border-box !important; flex: 0 0 100% !important; background: linear-gradient(90deg, #062217 0%, #0f3926 52%, #4c0d19 100%) !important; color: #f8fafc !important; border-bottom: 1px solid rgba(251, 191, 36, 0.45) !important; font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; font-size: 0.76rem; line-height: 1.4; z-index: 9; position: relative; }',
      'html[data-bs-theme="light"] .rs-holiday-bar, html[data-theme="light"] .rs-holiday-bar, html[data-color-scheme="light"] .rs-holiday-bar { background: linear-gradient(90deg, #07291b 0%, #11422c 52%, #59101e 100%) !important; color: #f8fafc !important; border-bottom: 1px solid #b45309 !important; }',
      '.rs-holiday-inner { width: 100% !important; max-width: none !important; box-sizing: border-box !important; margin: 0 !important; padding: 0.32rem 1.25rem !important; display: flex; align-items: center; justify-content: center; flex-wrap: wrap; gap: 0.35rem 0.75rem; text-align: center; }',
      '.rs-holiday-text { margin: 0 !important; padding: 0 !important; color: #f8fafc !important; font-size: 0.76rem; line-height: 1.4; text-wrap: pretty; }',
      '.rs-holiday-icon { margin-right: 0.35rem; font-size: 0.85rem; }',
      '.rs-holiday-label { color: #fde68a !important; font-weight: 700; letter-spacing: 0.02em; }',
      '.rs-holiday-sep { color: #cbd5e1 !important; margin: 0 0.35rem; }',
      '.rs-holiday-message { color: #f1f5f9 !important; }',
      '@media (max-width: 767.98px) { .rs-holiday-inner { padding: 0.26rem 0.75rem !important; flex-wrap: nowrap; } .rs-holiday-text { font-size: 0.72rem; line-height: 1.25; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0; } .rs-holiday-sep, .rs-holiday-message { display: none !important; } }',
      '@media (forced-colors: active) { .rs-memoriam-bar, .rs-holiday-bar { background: Canvas !important; color: CanvasText !important; border-bottom: 2px solid CanvasText !important; } .rs-memoriam-link { background: ButtonFace !important; color: ButtonText !important; border: 1px solid ButtonText !important; } }',
      '.rs-snowfall-layer, .rs-snowflake, .rs-holiday-snow-btn, .rs-pwa-snow-fab { display: none !important; }',
      'html[data-bs-theme="dark"] .btn-ghost:not(.btn-primary):not(.btn-warning):not(.btn-info):not(.btn-success):not(.btn-danger) { color: #f1f5f9 !important; }',
      'html[data-bs-theme="light"] .btn-ghost:not(.btn-primary):not(.btn-warning):not(.btn-info):not(.btn-success):not(.btn-danger) { color: #0f172a !important; }',
      '[data-bs-theme="dark"] .btn-outline-light, [data-theme="dark"] .btn-outline-light, .memoriam-hero .btn-outline-light { color: #ffffff !important; background-color: rgba(15, 23, 42, 0.88) !important; border: 1.5px solid rgba(248, 250, 252, 0.85) !important; }',
      '[data-bs-theme="dark"] .btn-outline-light:hover, [data-bs-theme="dark"] .btn-outline-light:focus-visible, [data-theme="dark"] .btn-outline-light:hover, [data-theme="dark"] .btn-outline-light:focus-visible, .memoriam-hero .btn-outline-light:hover, .memoriam-hero .btn-outline-light:focus-visible { color: #090d16 !important; background-color: #ffffff !important; border-color: #ffffff !important; }',
      '.rs-network-links > li > a.rs-network-memoriam-pill { background-color: rgba(251, 191, 36, 0.14) !important; color: #fde68a !important; border: 1px solid rgba(251, 191, 36, 0.55) !important; font-weight: 700; }',
      '.rs-network-links > li > a.rs-network-memoriam-pill:hover, .rs-network-links > li > a.rs-network-memoriam-pill:focus-visible { background-color: #fbbf24 !important; color: #090d16 !important; border-color: #fbbf24 !important; }',
      '@media print { .rs-memoriam-bar, .rs-holiday-bar, .rs-pwa-snow-fab, .rs-snowfall-layer, .rs-network-bar, .rs-mobile-network-section { display: none !important; } }',
      'html:not(.rs-holiday-season) [data-rs-holiday-only="true"] { display: none !important; }',
      '@media (display-mode: standalone), (display-mode: window-controls-overlay), (display-mode: minimal-ui), (display-mode: fullscreen) { .rs-memoriam-bar, .rs-holiday-bar, .rs-network-bar, .rs-mobile-network-section { display: none !important; } }',
      'html.is-pwa-standalone .rs-memoriam-bar, html.is-pwa-standalone .rs-holiday-bar, html.is-pwa-standalone .rs-network-bar, html.is-pwa-standalone .rs-mobile-network-section, body.is-pwa-standalone .rs-memoriam-bar, body.is-pwa-standalone .rs-holiday-bar, body.is-pwa-standalone .rs-network-bar, body.is-pwa-standalone .rs-mobile-network-section { display: none !important; }'
    ].join('\n');
    document.head.appendChild(style);
  }

  /**
   * ==========================================================================
   * SECTION 2: DESKTOP OMNIBAR HTML BUILDERS & ACCESSIBLE DROPDOWN ENGINE
   * ==========================================================================
   * Accessibility Anatomy of Every Dropdown Built Below:
   *   - `<button type="button" aria-expanded="false" aria-controls="rs-dropdown-...">`:
   *     Tells screen readers this button expands a specific `<ul>` menu by ID.
   *   - `<span aria-hidden="true">📚</span>`: Hides decorative emoji icons from
   *     screen readers so VoiceOver doesn't announce `"Open Book Ocean View Black Down-Pointing Small Triangle"`.
   *   - `aria-current="page"`: Standard WAI-ARIA attribute marking the currently active URL.
   *   - `data-no-spa="true"`: Tells local SPA routers not to hijack cross-domain links.
   *
   * 1. Builds the HTML for the `📚 Ocean View ▾` dropdown `<li>` item on `.rs-network-bar`.
   */
  function buildOceanViewDropdownLiHtml(currentHost, currentPath) {
    var isOceanViewGroupActive =
      currentHost === 'books.raggiesoft.com' ||
      currentHost === 'crossroads.raggiesoft.com' ||
      currentHost === 'cedarrun.raggiesoft.com' ||
      currentHost === 'backstage.raggiesoft.com' ||
      currentHost === 'lore.raggiesoft.com';
    var isImprintHomeActive =
      currentHost === 'books.raggiesoft.com' &&
      (currentPath === '/' || currentPath === '/home');
    var isBackstageActive = currentHost === 'backstage.raggiesoft.com';

    var universesHtml = OCEAN_VIEW_ITEMS.map(function (item) {
      var active = isOceanViewItemActive(item, currentHost, currentPath);
      return (
        '<li>' +
        '<a href="' + item.href + '"' +
        (active ? ' class="is-active" aria-current="page"' : '') +
        ' data-no-spa="true">' +
        '<span aria-hidden="true">' + item.icon + '</span>' +
        '<span>' + netPhrase(item.name) + '</span>' +
        '</a>' +
        '</li>'
      );
    }).join('');

    return (
      '<li class="rs-network-dropdown" data-rs-dropdown="oceanview">' +
      '<button type="button" class="rs-network-dropdown-toggle' +
      (isOceanViewGroupActive ? ' is-active' : '') +
      '" aria-expanded="false" aria-controls="rs-dropdown-oceanview">' +
      '<span aria-hidden="true">📚</span>' +
      '<span>' + netUiText('oceanView') + '</span>' +
      '<span class="rs-network-caret" aria-hidden="true">▾</span>' +
      '</button>' +
      '<ul id="rs-dropdown-oceanview" class="rs-network-dropdown-menu" aria-label="Ocean View Archives & Literary Universes">' +
      '<li>' +
      '<a href="https://books.raggiesoft.com"' +
      (isImprintHomeActive ? ' class="is-active" aria-current="page"' : '') +
      ' data-no-spa="true">' +
      '<span aria-hidden="true">📚</span>' +
      '<span>' + netPhrase('Ocean View Archives Hub') + '</span>' +
      '</a>' +
      '</li>' +
      '<li>' +
      '<a href="https://backstage.raggiesoft.com"' +
      (isBackstageActive ? ' class="is-active" aria-current="page"' : '') +
      ' data-no-spa="true">' +
      '<span aria-hidden="true">🎬</span>' +
      '<span>' + netPhrase('Backstage &amp; Bonus Features') + '</span>' +
      '</a>' +
      '</li>' +
      '<li class="rs-network-dropdown-divider" aria-hidden="true"></li>' +
      '<li class="rs-network-dropdown-header" aria-hidden="true">' + netPhrase('✦ Flagship Literary Universes') + '</li>' +
      universesHtml +
      '</ul>' +
      '</li>'
    );
  }

  /**
   * 2. Builds the HTML for the `⚙️ Engine Room ▾` dropdown `<li>` item on `.rs-network-bar`.
   */
  function buildEngineRoomDropdownLiHtml(currentHost, currentPath) {
    var isEngineRoomGroupActive =
      currentHost === 'engineroom.raggiesoft.com' ||
      currentHost === 'stardust.raggiesoft.com' ||
      currentHost === 'music.raggiesoft.com';
    var isImprintHomeActive =
      currentHost === 'engineroom.raggiesoft.com' &&
      currentPath.indexOf('/artists') !== 0;
    var isListeningRoomActive = currentHost === 'music.raggiesoft.com';
    var isArtistsDirActive =
      currentHost === 'engineroom.raggiesoft.com' && currentPath === '/artists';

    var bandsHtml = ENGINE_ROOM_BANDS.map(function (band) {
      var active = isBandActive(band, currentHost, currentPath);
      return (
        '<li>' +
        '<a href="' + band.href + '"' +
        (active ? ' class="is-active" aria-current="page"' : '') +
        ' data-no-spa="true">' +
        '<span aria-hidden="true">' + band.icon + '</span>' +
        '<span>' + band.name + '</span>' +
        '</a>' +
        '</li>'
      );
    }).join('');

    return (
      '<li class="rs-network-dropdown" data-rs-dropdown="engineroom">' +
      '<button type="button" class="rs-network-dropdown-toggle' +
      (isEngineRoomGroupActive ? ' is-active' : '') +
      '" aria-expanded="false" aria-controls="rs-dropdown-engineroom">' +
      '<span aria-hidden="true">⚙️</span>' +
      '<span>' + netUiText('engineRoom') + '</span>' +
      '<span class="rs-network-caret" aria-hidden="true">▾</span>' +
      '</button>' +
      '<ul id="rs-dropdown-engineroom" class="rs-network-dropdown-menu" aria-label="Engine Room Records & Band Roster">' +
      '<li>' +
      '<a href="https://engineroom.raggiesoft.com"' +
      (isImprintHomeActive ? ' class="is-active" aria-current="page"' : '') +
      ' data-no-spa="true">' +
      '<span aria-hidden="true">⚙️</span>' +
      '<span>' + netPhrase('Engine Room Records Hub') + '</span>' +
      '</a>' +
      '</li>' +
      '<li>' +
      '<a href="https://music.raggiesoft.com"' +
      (isListeningRoomActive ? ' class="is-active" aria-current="page"' : '') +
      ' data-no-spa="true">' +
      '<span aria-hidden="true">🎧</span>' +
      '<span>The Listening Room</span>' +
      '</a>' +
      '</li>' +
      '<li>' +
      '<a href="https://engineroom.raggiesoft.com/artists"' +
      (isArtistsDirActive ? ' class="is-active" aria-current="page"' : '') +
      ' data-no-spa="true">' +
      '<span aria-hidden="true">🎸</span>' +
      '<span>' + netPhrase('All Artists Directory (7)') + '</span>' +
      '</a>' +
      '</li>' +
      '<li class="rs-network-dropdown-divider" aria-hidden="true"></li>' +
      '<li class="rs-network-dropdown-header" aria-hidden="true">' + netPhrase('✦ Band Roster (A–Z)') + '</li>' +
      bandsHtml +
      '</ul>' +
      '</li>'
    );
  }

  /**
   * 3. Builds the HTML for the `👔 Portfolio & Resume ▾` dropdown `<li>` item on `.rs-network-bar`.
   */
  function buildPortfolioDropdownLiHtml(currentHost, currentPath) {
    var isPortfolioGroupActive =
      currentHost === 'michaelpragsdale.com' || currentHost === 'raggiesoft.dev';
    var isDevHubActive = currentHost === 'raggiesoft.dev';
    var isDossierHomeActive =
      currentHost === 'michaelpragsdale.com' &&
      currentPath.indexOf('/build-team') !== 0;
    var isBuildTeamOverviewActive =
      currentHost === 'michaelpragsdale.com' && currentPath === '/build-team';

    var membersHtml = BUILD_TEAM_MEMBERS.map(function (member) {
      var active = isBuildTeamMemberActive(member, currentHost, currentPath);
      return (
        '<li>' +
        '<a href="' + member.href + '"' +
        (active ? ' class="is-active" aria-current="page"' : '') +
        ' data-no-spa="true">' +
        '<span aria-hidden="true">' + member.icon + '</span>' +
        '<span>' + member.name + '</span>' +
        '</a>' +
        '</li>'
      );
    }).join('');

    return (
      '<li class="rs-network-dropdown" data-rs-dropdown="portfolio">' +
      '<button type="button" class="rs-network-dropdown-toggle' +
      (isPortfolioGroupActive ? ' is-active' : '') +
      '" aria-expanded="false" aria-controls="rs-dropdown-portfolio">' +
      '<span aria-hidden="true">👔</span>' +
      '<span>' + netUiText('portfolio') + '</span>' +
      '<span class="rs-network-caret" aria-hidden="true">▾</span>' +
      '</button>' +
      '<ul id="rs-dropdown-portfolio" class="rs-network-dropdown-menu" aria-label="Michael P. Ragsdale Portfolio, Resume & Build Suite">' +
      '<li>' +
      '<a href="https://michaelpragsdale.com"' +
      (isDossierHomeActive ? ' class="is-active" aria-current="page"' : '') +
      ' data-no-spa="true">' +
      '<span aria-hidden="true">👔</span>' +
      '<span>' + netPhrase('Engineering Portfolio (Michael P. Ragsdale)') + '</span>' +
      '</a>' +
      '</li>' +
      '<li>' +
      '<a href="https://raggiesoft.dev"' +
      (isDevHubActive ? ' class="is-active" aria-current="page"' : '') +
      ' data-no-spa="true">' +
      '<span aria-hidden="true">💻</span>' +
      '<span>' + netPhrase('Open-Source &amp; AI Hub (raggiesoft.dev)') + '</span>' +
      '</a>' +
      '</li>' +
      '<li>' +
      '<a href="https://assets.raggiesoft.com/portfolio/documents/resume/mragsdale-resume.pdf" target="_blank" rel="noopener" data-no-spa="true">' +
      '<span aria-hidden="true">📄</span>' +
      '<span>' + netPhrase('Download Resume (PDF)') + '</span>' +
      '</a>' +
      '</li>' +
      '<li>' +
      '<a href="https://michaelpragsdale.com/build-team"' +
      (isBuildTeamOverviewActive ? ' class="is-active" aria-current="page"' : '') +
      ' data-no-spa="true">' +
      '<span aria-hidden="true">⚙️</span>' +
      '<span>' + netPhrase('CI/CD &amp; Build Suite Overview') + '</span>' +
      '</a>' +
      '</li>' +
      '<li class="rs-network-dropdown-divider" aria-hidden="true"></li>' +
      '<li class="rs-network-dropdown-header" aria-hidden="true">' + netPhrase('✦ Build &amp; Deployment Scripts') + '</li>' +
      membersHtml +
      '</ul>' +
      '</li>'
    );
  }

  /**
   * 4. Builds the HTML for the Two-Column `📦 Products ▾` dropdown `<li>` item on `.rs-network-bar`:
   *    - Left Column (`🏠 RaggieSoft Home`): Everyday consumer apps for reading, music,
   *      behind-the-scenes bonus features, classic PC gaming, and portable cleanup.
   *    - Right Column (`🛠️ RaggieSoft Studio`): Complete 8-tool developer, compliance,
   *      and independent publisher suite (`https://raggiesoftstudio.com`).
   *    - Bottom Footer Strip: Studio Downloads Hub + Stardust Engine CMS.
   */
  function buildProductsDropdownLiHtml(currentHost, currentPath) {
    var isProductsGroupActive =
      currentHost === 'launcher.raggiesoft.com' ||
      currentHost === 'raggiesoftstudio.com' ||
      currentHost === 'a11y.raggiesoft.com' ||
      currentHost === 'storetrainer.raggiesoft.com' ||
      (currentHost === 'corporate.raggiesoft.com' &&
        currentPath.indexOf('/projects/stardust-engine-cms') === 0) ||
      (currentHost === 'raggiesoft.com' && currentPath.indexOf('/apps/cipher') === 0);

    var isStudioUmbrellaHomeActive =
      currentHost === 'raggiesoftstudio.com' &&
      (currentPath === '/' || currentPath === '/editions' || currentPath === '/raggiescript');

    var renderProductLiList = function (items) {
      return items
        .map(function (prod) {
          var active = isProductItemActive(prod, currentHost, currentPath);
          return (
            '<li>' +
            '<a href="' +
            prod.href +
            '"' +
            (active ? ' class="is-active" aria-current="page"' : '') +
            ' data-no-spa="true">' +
            '<span aria-hidden="true">' +
            prod.icon +
            '</span>' +
            '<span>' +
            prod.name +
            '</span>' +
            '</a>' +
            '</li>'
          );
        })
        .join('');
    };

    var footerLinksHtml = RAGGIESOFT_PLATFORM_ITEMS.map(function (item) {
      var active = isProductItemActive(item, currentHost, currentPath);
      return (
        '<a href="' +
        item.href +
        '"' +
        (active ? ' class="is-active" aria-current="page"' : '') +
        ' data-no-spa="true">' +
        '<span aria-hidden="true">' +
        item.icon +
        '</span>' +
        '<span>' +
        item.name +
        '</span>' +
        '</a>'
      );
    }).join('');

    return (
      '<li class="rs-network-dropdown" data-rs-dropdown="products">' +
      '<button type="button" class="rs-network-dropdown-toggle' +
      (isProductsGroupActive ? ' is-active' : '') +
      '" aria-expanded="false" aria-controls="rs-dropdown-products">' +
      '<span aria-hidden="true">📦</span>' +
      '<span>' + netUiText('products') + '</span>' +
      '<span class="rs-network-caret" aria-hidden="true">▾</span>' +
      '</button>' +
      '<div id="rs-dropdown-products" class="rs-network-dropdown-menu rs-network-dropdown-menu--split" role="region" aria-label="RaggieSoft Home and RaggieSoft Studio Products">' +
      '<div class="rs-network-dropdown-columns">' +
      '<div class="rs-network-dropdown-col">' +
      '<a href="https://launcher.raggiesoft.com" class="rs-network-dropdown-brand-link" data-no-spa="true">' +
      '<span>🏠 RaggieSoft Home</span><span aria-hidden="true">&rarr;</span>' +
      '</a>' +
      '<div class="rs-network-dropdown-sub">' + netPhrase('Everyday Reading, Music &amp; Games') + '</div>' +
      '<ul class="rs-network-dropdown-list" aria-label="RaggieSoft Home Products">' +
      renderProductLiList(RAGGIESOFT_HOME_ITEMS) +
      '</ul>' +
      '</div>' +
      '<div class="rs-network-dropdown-col">' +
      '<a href="https://raggiesoftstudio.com" class="rs-network-dropdown-brand-link' +
      (isStudioUmbrellaHomeActive ? ' is-active' : '') +
      '"' +
      (isStudioUmbrellaHomeActive ? ' aria-current="page"' : '') +
      ' data-no-spa="true">' +
      '<span>🛠️ RaggieSoft Studio</span><span aria-hidden="true">&rarr;</span>' +
      '</a>' +
      '<div class="rs-network-dropdown-sub">' + netPhrase('Developer, Compliance &amp; Creator Suite') + '</div>' +
      '<ul class="rs-network-dropdown-list" aria-label="RaggieSoft Studio Products">' +
      renderProductLiList(RAGGIESOFT_STUDIO_ITEMS) +
      '</ul>' +
      '</div>' +
      '</div>' +
      '<div class="rs-network-dropdown-footer">' +
      footerLinksHtml +
      '</div>' +
      '</div>' +
      '</li>'
    );
  }

  /**
   * 5. Builds the HTML for the `⚖️ Governance ▾` dropdown `<li>` item on `.rs-network-bar`:
   *    - Direct 1-click access to Privacy Policy (`/about/privacy`), Terms of Service
   *      (`/about/terms`), and AI & Creative Process (`/about/ai-disclaimer`)
   *    - Separator followed by Master & Commercial Licensing, Careers & Scam Alert, and Contact
   */
  function buildGovernanceDropdownLiHtml(currentHost, currentPath) {
    var isGovernanceGroupActive = GOVERNANCE_ITEMS.some(function (item) {
      return isGovernanceItemActive(item, currentHost, currentPath);
    });

    var primaryPolicyItems = GOVERNANCE_ITEMS.slice(0, 3);
    var secondaryGovItems = GOVERNANCE_ITEMS.slice(3);

    var renderGovListHtml = function (list) {
      return list
        .map(function (item) {
          var active = isGovernanceItemActive(item, currentHost, currentPath);
          return (
            '<li>' +
            '<a href="' +
            item.href +
            '"' +
            (active ? ' class="is-active" aria-current="page"' : '') +
            ' data-no-spa="true">' +
            '<span aria-hidden="true">' +
            item.icon +
            '</span>' +
            '<span>' +
            netPhrase(item.name) +
            '</span>' +
            '</a>' +
            '</li>'
          );
        })
        .join('');
    };

    return (
      '<li class="rs-network-dropdown" data-rs-dropdown="governance">' +
      '<button type="button" class="rs-network-dropdown-toggle' +
      (isGovernanceGroupActive ? ' is-active' : '') +
      '" aria-expanded="false" aria-controls="rs-dropdown-governance">' +
      '<span aria-hidden="true">⚖️</span>' +
      '<span>' + netUiText('governance') + '</span>' +
      '<span class="rs-network-caret" aria-hidden="true">▾</span>' +
      '</button>' +
      '<ul id="rs-dropdown-governance" class="rs-network-dropdown-menu" aria-label="RaggieSoft Governance, Privacy, Terms &amp; AI Transparency">' +
      '<li class="rs-network-dropdown-header" aria-hidden="true">' + netPhrase('✦ RaggieSoft Governance') + '</li>' +
      renderGovListHtml(primaryPolicyItems) +
      '<li class="rs-network-dropdown-divider" aria-hidden="true"></li>' +
      '<li class="rs-network-dropdown-header" aria-hidden="true">' + netPhrase('✦ Licensing &amp; Trust') + '</li>' +
      renderGovListHtml(secondaryGovItems) +
      '</ul>' +
      '</li>'
    );
  }

  /**
   * 6. Builds the Network-Wide Language Memory Dropdown (`[Flag] EN-US ▾`) on `.rs-network-bar`:
   *    Remembers the visitor's preferred language across ALL `.raggiesoft.com` properties,
   *    switches in-place on single-language sites, and navigates directly on `raggiesoft.com`,
   *    `valdaura.raggiesoft.com`, and `pieralta.raggiesoft.com`.
   */
  function buildLanguageDropdownLiHtml(currentHost, currentPath) {
    if (isEnUsOnlyHost(currentHost)) {
      return '';
    }
    var activeCode = getEffectiveNetworkLocale();
    var activeSpec = SYNCED_VALDAURA_LOCALES[activeCode] || SYNCED_VALDAURA_LOCALES['en-us'];
    var hasSavedPref = !!resolveAndMirrorSyncedLocale();

    var langItemsHtml = NETWORK_LOCALE_ORDER.map(function (code) {
      var spec = SYNCED_VALDAURA_LOCALES[code];
      var isCurrent = code === activeCode;
      var href = buildNetworkLocaleTargetHref(code, currentHost, currentPath);
      var noTrans = spec.suppressTranslate ? ' lang="x-valdauran" translate="no"' : '';
      return (
        '<li>' +
        '<a href="' + href + '" data-rs-net-lang="' + code + '"' +
        (isCurrent ? ' class="is-active" aria-current="true"' : '') +
        ' data-no-spa="true"' + noTrans + '>' +
        (NETWORK_FLAG_SVGS[code] || '') +
        '<span>' + spec.nativeName + '</span>' +
        '</a>' +
        '</li>'
      );
    }).join('');

    var hubDest = rewriteMultilingualHref('https://raggiesoft.com/');
    var valdauraDest = rewriteMultilingualHref('https://valdaura.raggiesoft.com/');
    var pieraltaDest = rewriteMultilingualHref('https://pieralta.raggiesoft.com/');

    return (
      '<li class="rs-network-dropdown" data-rs-dropdown="language">' +
      '<button type="button" class="rs-network-dropdown-toggle' +
      (hasSavedPref && activeCode !== 'en-us' ? ' is-active' : '') +
      '" aria-expanded="false" aria-controls="rs-dropdown-language" aria-label="' +
      netUiText('mobLangPrefix') + ': ' + activeSpec.nativeName + '">' +
      (NETWORK_FLAG_SVGS[activeCode] || '') +
      '<span>' + activeSpec.shortCode + '</span>' +
      '<span class="rs-network-caret" aria-hidden="true">▾</span>' +
      '</button>' +
      '<div id="rs-dropdown-language" class="rs-network-dropdown-menu" style="min-width: 310px;" role="region" aria-label="' + netUiText('mobLangPrefix') + '">' +
      '<div class="rs-network-dropdown-header" aria-hidden="true">' + netUiText('langHeader') + '</div>' +
      '<ul class="rs-network-lang-grid">' +
      langItemsHtml +
      '</ul>' +
      '<div class="rs-network-dropdown-divider" aria-hidden="true"></div>' +
      '<div class="rs-network-dropdown-header" aria-hidden="true">' + netUiText('portalsHeader') + '</div>' +
      /* Quick-jump roster of 9-language portals synchronized via `rs_valdaura_locale`
       * across `.raggiesoft.com` (including The Listening Room at `music.raggiesoft.com`,
       * which switches UI chrome live across all 9 languages without interrupting audio). */
      '<ul style="list-style:none;margin:0;padding:0;">' +
      '<li><a href="' + hubDest + '" data-no-spa="true"><span aria-hidden="true">🌐</span><span>' + netPhrase('RaggieSoft Hub') + '</span></a></li>' +
      '<li><a href="https://music.raggiesoft.com/" data-no-spa="true"><span aria-hidden="true">🎧</span><span>' + netPhrase('The Listening Room') + '</span></a></li>' +
      '<li><a href="https://settings.raggiesoft.com/" data-rs-open-settings="true" data-no-spa="true"><span aria-hidden="true">🎛️</span><span>' + netPhrase('RaggieSoft Settings') + '</span></a></li>' +
      '<li><a href="https://store.raggiesoft.com/" data-no-spa="true"><span aria-hidden="true">🛍️</span><span>' + netPhrase('RaggieSoft Store') + '</span></a></li>' +
      '<li><a href="' + valdauraDest + '" data-no-spa="true"><span aria-hidden="true">🏔️</span><span lang="x-valdauran" translate="no">Republica de Valdaura</span></a></li>' +
      '<li><a href="' + pieraltaDest + '" data-no-spa="true"><span aria-hidden="true">🏰</span><span lang="x-valdauran" translate="no">Castèld de Pieralta</span></a></li>' +
      '</ul>' +
      '<div class="rs-network-lang-note">' + netUiText('langNote') + '</div>' +
      '</div>' +
      '</li>'
    );
  }

  /**
   * Builds the complete canonical `<ul>` innerHTML for `.rs-network-links`.
   */
  function buildDesktopNetworkLinksHtml(currentHost, currentPath) {
    var isGovernanceRoute = GOVERNANCE_ITEMS.some(function (item) {
      return isGovernanceItemActive(item, currentHost, currentPath);
    });
    var isHubActive =
      currentHost === 'raggiesoft.com' &&
      !isGovernanceRoute &&
      currentPath !== '/in-memoriam' &&
      currentPath !== '/about/in-memoriam' &&
      currentPath.indexOf('/apps/cipher') !== 0;
    var isMemoriamPage = currentHost === 'raggiesoft.com' && (currentPath === '/in-memoriam' || currentPath === '/about/in-memoriam');
    var isNebulaeActive = currentHost === 'nebulae.raggiesoft.com';
    var isCorporateActive =
      currentHost === 'corporate.raggiesoft.com' &&
      !isGovernanceRoute &&
      currentPath.indexOf('/projects/stardust-engine-cms') !== 0;
    var isWaystationActive = currentHost === 'waystation.raggiesoft.com';
    var isJessicaActive = currentHost === 'jessica.raggiesoft.com';
    var isUpdatesActive = currentHost === 'updates.raggiesoft.com';
    var isGreatBeyondActive = currentHost === 'greatbeyond.raggiesoft.com';

    var isStoreActive = currentHost === 'store.raggiesoft.com';

    var links = [
      '<li><a href="https://raggiesoft.com"' +
        (isHubActive ? ' aria-current="page" class="is-active"' : '') +
        ' data-no-spa="true">🌐 ' + netUiText('hub') + '</a></li>',
      isStoreActive
        ? '<li><a href="https://store.raggiesoft.com" aria-current="page" class="is-active" data-no-spa="true">🛍️ ' + netPhrase('Store') + '</a></li>'
        : '',
      '<li><a href="https://updates.raggiesoft.com"' +
        (isUpdatesActive ? ' aria-current="page" class="is-active"' : '') +
        ' data-no-spa="true">📰 ' + netUiText('updates') + '</a></li>',
      '<li><a href="https://greatbeyond.raggiesoft.com"' +
        (isGreatBeyondActive ? ' aria-current="page" class="is-active"' : '') +
        ' data-no-spa="true">🚂 ' + netUiText('beyond') + '</a></li>',
      '<li><a href="https://jessica.raggiesoft.com"' +
        (isJessicaActive ? ' aria-current="page" class="is-active"' : '') +
        ' data-no-spa="true">🛡️ ' + netUiText('jessica') + '</a></li>',
      '<li><a href="https://nebulae.raggiesoft.com"' +
        (isNebulaeActive ? ' aria-current="page" class="is-active"' : '') +
        ' data-no-spa="true">🌌 ' + netUiText('nebulae') + '</a></li>',
      buildOceanViewDropdownLiHtml(currentHost, currentPath),
      buildEngineRoomDropdownLiHtml(currentHost, currentPath),
      '<li><a href="https://corporate.raggiesoft.com"' +
        (isCorporateActive ? ' aria-current="page" class="is-active"' : '') +
        ' data-no-spa="true">🏢 ' + netUiText('corporate') + '</a></li>',
      buildProductsDropdownLiHtml(currentHost, currentPath),
      '<li><a href="https://waystation.raggiesoft.com"' +
        (isWaystationActive ? ' aria-current="page" class="is-active"' : '') +
        ' data-no-spa="true">🔮 ' + netUiText('directory') + '</a></li>',
      buildPortfolioDropdownLiHtml(currentHost, currentPath),
      buildGovernanceDropdownLiHtml(currentHost, currentPath),
      !isEnUsOnlyHost(currentHost)
        ? '<li><a href="https://settings.raggiesoft.com"' +
          (currentHost === 'settings.raggiesoft.com' ? ' aria-current="page" class="is-active"' : '') +
          ' data-rs-open-settings="true" data-no-spa="true">🎛️ ' + netUiText('settings') + '</a></li>'
        : '',
      buildLanguageDropdownLiHtml(currentHost, currentPath)
    ];

    var memoriamPhase = getMemoriamPhase();
    if (memoriamPhase) {
      var memoriamHref = currentHost === 'raggiesoft.com' ? '/in-memoriam' : 'https://raggiesoft.com/in-memoriam';
      var memoriamPillText = memoriamPhase === 'initial' ? '✦ In Memoriam' : ('✦ ' + netUiText('tribute'));
      links.push(
        '<li><a href="' +
          memoriamHref +
          '" class="rs-network-memoriam-pill' +
          (isMemoriamPage ? ' is-active' : '') +
          '"' +
          (isMemoriamPage ? ' aria-current="page"' : '') +
          ' data-no-spa="true">' +
          memoriamPillText +
          '</a></li>'
      );
    }

    return links.join('');
  }

  /**
   * ==========================================================================
   * SECTION 3: GLOBAL DELEGATED DROPDOWN CONTROLLER (`ensureGlobalDropdownDelegation`)
   * ==========================================================================
   * Why manage all 3 desktop dropdowns (`📚 Ocean View ▾`, `⚙️ Engine Room ▾`,
   * `👔 Portfolio & Resume ▾`) from ONE set of document-level listeners?
   *   1. Mutual Exclusion: Opening `Engine Room` automatically closes `Ocean View`!
   *   2. SPA Resilience: Even when `upgradeDesktopNetworkBar()` rebuilds `linksList.innerHTML`
   *      after a route change, `document` listeners keep working with zero re-binding!
   *   3. Dual Pointer + Keyboard Accessibility:
   *      - Mouse hover opens on `pointerover`/`mousemove` with a 220ms close grace timer
   *        so diagonal mouse movement from button -> menu never snaps shut prematurely.
   *      - Clicking pins the menu open (`dropdownPinnedByClick = true`) for touch/trackpad/keyboard.
   *      - `Tab`bing past the last menu link triggers `focusout` (`!openLi.contains(related)`) and closes it cleanly.
   *      - Pressing `Escape` closes the open menu AND restores `.focus()` back to its toggle `<button>`!
   */
  var dropdownCloseTimer = null;
  var dropdownPinnedByClick = false;

  /* Closes every `.rs-network-dropdown` and resets `aria-expanded="false"` on its toggle button. */
  function closeAllDropdowns() {
    var allDropdowns = document.querySelectorAll('.rs-network-dropdown');
    for (var i = 0; i < allDropdowns.length; i++) {
      allDropdowns[i].classList.remove('is-open');
      var btn = allDropdowns[i].querySelector('.rs-network-dropdown-toggle');
      if (btn) btn.setAttribute('aria-expanded', 'false');
    }
  }

  /* Opens `targetDropdownLi` (`aria-expanded="true"`) while closing all sibling dropdowns (`aria-expanded="false"`). */
  function openSingleDropdown(targetDropdownLi) {
    if (!targetDropdownLi) return;
    var allDropdowns = document.querySelectorAll('.rs-network-dropdown');
    for (var i = 0; i < allDropdowns.length; i++) {
      var li = allDropdowns[i];
      var btn = li.querySelector('.rs-network-dropdown-toggle');
      if (li === targetDropdownLi) {
        li.classList.add('is-open');
        if (btn) btn.setAttribute('aria-expanded', 'true');
      } else {
        li.classList.remove('is-open');
        if (btn) btn.setAttribute('aria-expanded', 'false');
      }
    }
  }

  function ensureGlobalDropdownDelegation() {
    /* Singleton guard on `window` so we attach these 5 `document` listeners at most ONCE per tab. */
    if (window.__rsNetworkDropdownBound) return;
    window.__rsNetworkDropdownBound = true;

    /* 1. HOVER ENTER (`pointerover`): Ignores touch taps (`e.pointerType === 'touch'`) so
     *    mobile taps go exclusively through the `click` handler below instead of double-firing. */
    document.addEventListener('pointerover', function (e) {
      if (e.pointerType === 'touch') return;
      try {
        if (window.matchMedia && !window.matchMedia('(hover: hover)').matches) return;
      } catch (err) {}
      var target = e.target;
      if (!target || typeof target.closest !== 'function') return;
      var hoveredDropdown = target.closest('.rs-network-dropdown');
      if (hoveredDropdown) {
        if (dropdownCloseTimer) {
          clearTimeout(dropdownCloseTimer);
          dropdownCloseTimer = null;
        }
        if (!dropdownPinnedByClick) {
          openSingleDropdown(hoveredDropdown);
        }
      }
    });

    /* 2. HOVER GRACE PERIOD (`mousemove`): Starts a 220ms `setTimeout` when the mouse leaves
     *    `.rs-network-dropdown` (unless pinned open by a click). If the cursor re-enters the
     *    menu within 220ms, `clearTimeout` cancels the close! */
    document.addEventListener('mousemove', function (e) {
      try {
        if (window.matchMedia && !window.matchMedia('(hover: hover)').matches) return;
      } catch (err) {}
      var target = e.target;
      if (!target || typeof target.closest !== 'function') return;
      var hoveredDropdown = target.closest('.rs-network-dropdown');
      if (hoveredDropdown) {
        if (dropdownCloseTimer) {
          clearTimeout(dropdownCloseTimer);
          dropdownCloseTimer = null;
        }
        if (!dropdownPinnedByClick) {
          openSingleDropdown(hoveredDropdown);
        }
      } else if (!dropdownPinnedByClick) {
        var openLi = document.querySelector('.rs-network-dropdown.is-open');
        if (openLi && !dropdownCloseTimer) {
          dropdownCloseTimer = setTimeout(function () {
            dropdownCloseTimer = null;
            if (!dropdownPinnedByClick) {
              closeAllDropdowns();
            }
          }, 220);
        }
      }
    });

    /* 3. KEYBOARD TAB EXIT (`focusout`): `e.relatedTarget` is the NEW element receiving focus
     *    when the user presses `Tab` or `Shift+Tab`. Once focus leaves `openLi`, close the menu! */
    document.addEventListener('focusout', function (e) {
      var related = e.relatedTarget;
      if (!related) return;
      var openLi = document.querySelector('.rs-network-dropdown.is-open');
      if (openLi && !openLi.contains(related)) {
        dropdownPinnedByClick = false;
        closeAllDropdowns();
      }
    });

    /* 4. CLICK PINNING & OUTSIDE-CLICK DISMISSAL (`click`):
     *    - Clicking a `.rs-network-dropdown-toggle` pins that dropdown open (or closes it if already pinned).
     *    - Clicking a destination link inside the menu or clicking anywhere outside closes all dropdowns. */
    document.addEventListener('click', function (e) {
      var target = e.target;
      if (!target || typeof target.closest !== 'function') return;
      var toggleBtn = target.closest('.rs-network-dropdown-toggle');
      var clickedDropdown = target.closest('.rs-network-dropdown');

      if (toggleBtn && clickedDropdown) {
        e.stopPropagation();
        if (dropdownCloseTimer) {
          clearTimeout(dropdownCloseTimer);
          dropdownCloseTimer = null;
        }
        if (clickedDropdown.classList.contains('is-open') && dropdownPinnedByClick) {
          dropdownPinnedByClick = false;
          closeAllDropdowns();
        } else {
          dropdownPinnedByClick = true;
          openSingleDropdown(clickedDropdown);
        }
        return;
      }

      /* Clicking any menu link or clicking outside closes all dropdowns */
      if (document.querySelector('.rs-network-dropdown.is-open')) {
        dropdownPinnedByClick = false;
        closeAllDropdowns();
      }
    });

    /* 5. KEYBOARD `Escape` DISMISSAL (`keydown`):
     *    WAI-ARIA Menu Button Pattern: Pressing `Escape` closes the open submenu AND
     *    returns keyboard focus (`toggleBtn.focus()`) to the button that opened it! */
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        var openLi = document.querySelector('.rs-network-dropdown.is-open');
        if (openLi) {
          var toggleBtn = openLi.querySelector('.rs-network-dropdown-toggle');
          dropdownPinnedByClick = false;
          closeAllDropdowns();
          if (toggleBtn) toggleBtn.focus();
        }
      }
    });
  }

  /**
   * Normalizes and upgrades `.rs-network-bar` on any property:
   *   - Adds missing `.rs-network-bar-inner`, `.rs-network-label`, and `.rs-network-links` classes
   *     (`:scope > div` selects ONLY direct children of `bar`, never deeper nested `<div>`s!).
   *   - Stamps `data-rs-state="<host>::<path>"` on `<ul>` so repeated calls on the exact
   *     same route are fast no-ops, while SPA route changes rebuild active `aria-current` highlights!
   */
  function upgradeDesktopNetworkBar() {
    ensureGlobalDropdownDelegation();

    var bar = document.querySelector('.rs-network-bar');
    if (!bar) return;

    /* Web Component Shadow-Slot Escape Guard (`<wa-page>`):
     * If `.rs-network-bar` was placed inside `<div slot="banner">` inside `<wa-page>`,
     * `<wa-page>`'s `[part="banner"]` flex container splits `.rs-network-bar` and
     * `.rs-memoriam-bar` side-by-side AND traps open dropdown menus underneath
     * `<wa-page>`'s sticky `[part="header"]` stacking context! Hoisting `.rs-network-bar`
     * directly before `<wa-page>` in `<body>` heals even cached HTML pages instantly. */
    if (typeof bar.closest === 'function') {
      var bannerSlot = bar.closest('[slot="banner"], .bs-banner-slot');
      var waPageHost = bannerSlot ? bannerSlot.closest('wa-page') : null;
      if (waPageHost && waPageHost.parentNode) {
        waPageHost.style.position = 'relative';
        waPageHost.style.zIndex = '1';
        waPageHost.parentNode.insertBefore(bar, waPageHost);
        if (bannerSlot.children.length === 0 && bannerSlot.parentNode) {
          bannerSlot.parentNode.removeChild(bannerSlot);
        }
      }
    }

    var innerDiv = bar.querySelector('.rs-network-bar-inner') || bar.querySelector(':scope > div');
    if (innerDiv && !innerDiv.classList.contains('rs-network-bar-inner')) {
      innerDiv.classList.add('rs-network-bar-inner');
    }

    var labelSpan = bar.querySelector('.rs-network-label') || (innerDiv ? innerDiv.querySelector(':scope > span') : null);
    if (labelSpan) {
      if (!labelSpan.classList.contains('rs-network-label')) {
        labelSpan.classList.add('rs-network-label');
      }
      labelSpan.textContent = netUiText('netLabel');
    }

    var linksList = bar.querySelector('.rs-network-links') || bar.querySelector('ul');
    if (!linksList) return;
    if (!linksList.classList.contains('rs-network-links')) {
      linksList.classList.add('rs-network-links');
    }

    var currentHost = getCurrentHost();
    var currentPath = getCurrentPathname();
    var stateKey =
      currentHost +
      '::' +
      currentPath +
      '::' +
      (getMemoriamPhase() || 'none') +
      '::' +
      getEffectiveNetworkLocale();

    var dropdownCount = linksList.querySelectorAll(':scope > li.rs-network-dropdown').length;
    if (dropdownCount < 6 || linksList.getAttribute('data-rs-state') !== stateKey) {
      linksList.setAttribute('data-rs-upgraded', 'true');
      linksList.setAttribute('data-rs-state', stateKey);
      linksList.innerHTML = buildDesktopNetworkLinksHtml(currentHost, currentPath);
    }
  }

  /* ==========================================================================
   * SECTION 4: MOBILE SINGLE-HAMBURGER GRID & ACCORDION INJECTOR
   * ==========================================================================
   * On mobile/tablet screens, we inject `.rs-mobile-network-section` directly
   * inside each site's existing mobile drawer.
   * `ensureMobileAccordionBehavior()` attaches ONE delegated click listener that:
   *   1. Toggles `aria-expanded` (`"true"` <-> `"false"`) and `body.hidden` (`false` <-> `true`)
   *      on the clicked `.rs-mobile-submenu` accordion.
   *   2. Automatically collapses sibling accordions so the mobile menu stays compact!
   */
  var mobileAccordionListenerAttached = false;
  var mobileSubmenuSeq = 0;

  function ensureMobileAccordionBehavior() {
    if (mobileAccordionListenerAttached || typeof document === 'undefined') return;
    mobileAccordionListenerAttached = true;

    document.addEventListener('click', function (event) {
      var target = event.target;
      if (!target || typeof target.closest !== 'function') return;
      var btn = target.closest('button.rs-mobile-submenu-summary');
      if (!btn) return;
      var submenu = btn.closest('.rs-mobile-submenu');
      if (!submenu) return;
      var body = submenu.querySelector('.rs-mobile-submenu-body');
      if (!body) return;

      var willOpen = btn.getAttribute('aria-expanded') !== 'true';
      var parent = submenu.parentElement;
      /* Accordion mutual exclusion: close any open sibling `.rs-mobile-submenu` first. */
      if (willOpen && parent) {
        var siblings = parent.querySelectorAll('.rs-mobile-submenu');
        for (var i = 0; i < siblings.length; i++) {
          if (siblings[i] !== submenu) {
            siblings[i].classList.remove('is-open');
            var sibBtn = siblings[i].querySelector('button.rs-mobile-submenu-summary');
            var sibBody = siblings[i].querySelector('.rs-mobile-submenu-body');
            if (sibBtn) sibBtn.setAttribute('aria-expanded', 'false');
            if (sibBody) sibBody.hidden = true;
          }
        }
      }

      submenu.classList.toggle('is-open', willOpen);
      btn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
      body.hidden = !willOpen;
    });
  }

  /**
   * Builds the HTML for `.rs-mobile-network-section` (top 2-column property grid +
   * 3 collapsible sub-menu accordions with unique `uid` IDs for `aria-controls`).
   */
  function buildMobileGridHtml(breakpointAttr) {
    var currentHost = getCurrentHost();
    var currentPath = getCurrentPathname();
    mobileSubmenuSeq += 1;
    var uid = String(mobileSubmenuSeq);

    var itemsHtml = NETWORK_SITES.map(function (site) {
      var isActive = currentHost === site.host;
      return (
        '<li>' +
        '<a href="' + site.href + '" class="rs-mobile-network-link' + (isActive ? ' is-active' : '') + '"' +
        (isActive ? ' aria-current="page"' : '') +
        ' data-no-spa="true">' +
        '<span class="rs-mobile-network-icon" aria-hidden="true">' + site.icon + '</span>' +
        '<span class="rs-mobile-network-text">' + netPhrase(site.label) + '</span>' +
        '</a>' +
        '</li>'
      );
    }).join('');

    var oceanViewHtml = OCEAN_VIEW_ITEMS.map(function (item) {
      var active = isOceanViewItemActive(item, currentHost, currentPath);
      return (
        '<li>' +
        '<a href="' + item.href + '" class="rs-mobile-network-link' + (active ? ' is-active' : '') + '"' +
        (active ? ' aria-current="page"' : '') +
        ' data-no-spa="true">' +
        '<span class="rs-mobile-network-icon" aria-hidden="true">' + item.icon + '</span>' +
        '<span class="rs-mobile-network-text">' + item.name + '</span>' +
        '</a>' +
        '</li>'
      );
    }).join('');

    var isListeningRoomActive = currentHost === 'music.raggiesoft.com';
    var listeningRoomMobileItem =
      '<li>' +
      '<a href="https://music.raggiesoft.com" class="rs-mobile-network-link' + (isListeningRoomActive ? ' is-active' : '') + '"' +
      (isListeningRoomActive ? ' aria-current="page"' : '') +
      ' data-no-spa="true">' +
      '<span class="rs-mobile-network-icon" aria-hidden="true">🎧</span>' +
      '<span class="rs-mobile-network-text">The Listening Room</span>' +
      '</a>' +
      '</li>';

    var isEngineRoomHubActive =
      currentHost === 'engineroom.raggiesoft.com' &&
      (currentPath === '/' || currentPath === '/index.html');
    var engineRoomHubMobileItem =
      '<li>' +
      '<a href="https://engineroom.raggiesoft.com" class="rs-mobile-network-link' + (isEngineRoomHubActive ? ' is-active' : '') + '"' +
      (isEngineRoomHubActive ? ' aria-current="page"' : '') +
      ' data-no-spa="true">' +
      '<span class="rs-mobile-network-icon" aria-hidden="true">⚙️</span>' +
      '<span class="rs-mobile-network-text">Engine Room Hub</span>' +
      '</a>' +
      '</li>';

    var bandsHtml = ENGINE_ROOM_BANDS.map(function (band) {
      var active = isBandActive(band, currentHost, currentPath);
      return (
        '<li>' +
        '<a href="' + band.href + '" class="rs-mobile-network-link' + (active ? ' is-active' : '') + '"' +
        (active ? ' aria-current="page"' : '') +
        ' data-no-spa="true">' +
        '<span class="rs-mobile-network-icon" aria-hidden="true">' + band.icon + '</span>' +
        '<span class="rs-mobile-network-text">' + band.name + '</span>' +
        '</a>' +
        '</li>'
      );
    }).join('');

    var resumeMobileItem =
      '<li>' +
      '<a href="https://assets.raggiesoft.com/portfolio/documents/resume/mragsdale-resume.pdf" target="_blank" rel="noopener" class="rs-mobile-network-link" data-no-spa="true">' +
      '<span class="rs-mobile-network-icon" aria-hidden="true">📄</span>' +
      '<span class="rs-mobile-network-text">Resume (PDF)</span>' +
      '</a>' +
      '</li>';

    var isBuildTeamOverviewActive =
      currentHost === 'michaelpragsdale.com' && currentPath === '/build-team';
    var buildTeamOverviewItem =
      '<li>' +
      '<a href="https://michaelpragsdale.com/build-team" class="rs-mobile-network-link' + (isBuildTeamOverviewActive ? ' is-active' : '') + '"' +
      (isBuildTeamOverviewActive ? ' aria-current="page"' : '') +
      ' data-no-spa="true">' +
      '<span class="rs-mobile-network-icon" aria-hidden="true">⚙️</span>' +
      '<span class="rs-mobile-network-text">CI/CD Suite Overview</span>' +
      '</a>' +
      '</li>';

    var buildTeamHtml = BUILD_TEAM_MEMBERS.map(function (member) {
      var active = isBuildTeamMemberActive(member, currentHost, currentPath);
      return (
        '<li>' +
        '<a href="' + member.href + '" class="rs-mobile-network-link' + (active ? ' is-active' : '') + '"' +
        (active ? ' aria-current="page"' : '') +
        ' data-no-spa="true">' +
        '<span class="rs-mobile-network-icon" aria-hidden="true">' + member.icon + '</span>' +
        '<span class="rs-mobile-network-text">' + member.mobileLabel + '</span>' +
        '</a>' +
        '</li>'
      );
    }).join('');

    var renderMobileProductList = function (items) {
      return items
        .map(function (prod) {
          var active = isProductItemActive(prod, currentHost, currentPath);
          return (
            '<li>' +
            '<a href="' + prod.href + '" class="rs-mobile-network-link' + (active ? ' is-active' : '') + '"' +
            (active ? ' aria-current="page"' : '') +
            ' data-no-spa="true">' +
            '<span class="rs-mobile-network-icon" aria-hidden="true">' + prod.icon + '</span>' +
            '<span class="rs-mobile-network-text">' + prod.mobileLabel + '</span>' +
            '</a>' +
            '</li>'
          );
        })
        .join('');
    };

    var homeProductsMobileHtml = renderMobileProductList(RAGGIESOFT_HOME_ITEMS);
    var studioProductsMobileHtml =
      renderMobileProductList(RAGGIESOFT_STUDIO_ITEMS) +
      renderMobileProductList(RAGGIESOFT_PLATFORM_ITEMS);

    var governanceMobileHtml = GOVERNANCE_ITEMS.map(function (gov) {
      var active = isGovernanceItemActive(gov, currentHost, currentPath);
      return (
        '<li>' +
        '<a href="' + gov.href + '" class="rs-mobile-network-link' + (active ? ' is-active' : '') + '"' +
        (active ? ' aria-current="page"' : '') +
        ' data-no-spa="true">' +
        '<span class="rs-mobile-network-icon" aria-hidden="true">' + gov.icon + '</span>' +
        '<span class="rs-mobile-network-text">' + netPhrase(gov.mobileLabel) + '</span>' +
        '</a>' +
        '</li>'
      );
    }).join('');

    var activeMobCode = getEffectiveNetworkLocale();
    var activeMobSpec = SYNCED_VALDAURA_LOCALES[activeMobCode] || SYNCED_VALDAURA_LOCALES['en-us'];
    var hasDedicatedMobileLangUi =
      isEnUsOnlyHost(currentHost) ||
      currentHost === 'raggiesoft.com' ||
      currentHost === 'valdaura.raggiesoft.com' ||
      currentHost === 'pieralta.raggiesoft.com';

    var mobileLangBlockHtml = '';
    if (!hasDedicatedMobileLangUi) {
      var mobLangLinks = NETWORK_LOCALE_ORDER.map(function (code) {
        var spec = SYNCED_VALDAURA_LOCALES[code];
        var isCur = code === activeMobCode;
        var href = buildNetworkLocaleTargetHref(code, currentHost, currentPath);
        var noTrans = spec.suppressTranslate ? ' lang="x-valdauran" translate="no"' : '';
        return (
          '<li>' +
          '<a href="' + href + '" data-rs-net-lang="' + code + '" class="rs-mobile-network-link' +
          (isCur ? ' is-active' : '') + '"' +
          (isCur ? ' aria-current="true"' : '') +
          ' data-no-spa="true"' + noTrans + '>' +
          '<span class="rs-mobile-network-icon" aria-hidden="true">' + (NETWORK_FLAG_SVGS[code] || '') + '</span>' +
          '<span class="rs-mobile-network-text">' + spec.nativeName + '</span>' +
          '</a>' +
          '</li>'
        );
      }).join('');

      mobileLangBlockHtml =
        '<div class="rs-mobile-submenu">' +
        '<button type="button" class="rs-mobile-submenu-summary" aria-expanded="false" aria-controls="rs-mob-lang-' + uid + '">' +
        '<span>' + (NETWORK_FLAG_SVGS[activeMobCode] || '🌐') + ' ' + netUiText('mobLangPrefix') + ' — ' + activeMobSpec.nativeName + '</span>' +
        '<span class="rs-mobile-submenu-caret" aria-hidden="true">▾</span>' +
        '</button>' +
        '<div id="rs-mob-lang-' + uid + '" class="rs-mobile-submenu-body" hidden>' +
        '<ul class="rs-mobile-network-grid">' +
        mobLangLinks +
        '</ul>' +
        '</div>' +
        '</div>';
    }

    return (
      '<div class="rs-mobile-network-section" data-rs-breakpoint="' + breakpointAttr + '" role="region" aria-label="RaggieSoft Ecosystem Switcher">' +
      '<div class="rs-mobile-network-title"><span>' + netUiText('mobSwitchTitle') + '</span></div>' +
      '<ul class="rs-mobile-network-grid">' +
      itemsHtml +
      '</ul>' +
      '<div class="rs-mobile-submenus">' +
      '<div class="rs-mobile-submenu">' +
      '<button type="button" class="rs-mobile-submenu-summary" aria-expanded="false" aria-controls="rs-mob-home-' + uid + '">' +
      '<span>🏠 RaggieSoft Home — Reading, Music &amp; Games</span>' +
      '<span class="rs-mobile-submenu-caret" aria-hidden="true">▾</span>' +
      '</button>' +
      '<div id="rs-mob-home-' + uid + '" class="rs-mobile-submenu-body" hidden>' +
      '<ul class="rs-mobile-network-grid">' +
      homeProductsMobileHtml +
      '</ul>' +
      '</div>' +
      '</div>' +
      '<div class="rs-mobile-submenu">' +
      '<button type="button" class="rs-mobile-submenu-summary" aria-expanded="false" aria-controls="rs-mob-studio-' + uid + '">' +
      '<span>🛠️ RaggieSoft Studio — All 8 Products</span>' +
      '<span class="rs-mobile-submenu-caret" aria-hidden="true">▾</span>' +
      '</button>' +
      '<div id="rs-mob-studio-' + uid + '" class="rs-mobile-submenu-body" hidden>' +
      '<ul class="rs-mobile-network-grid">' +
      studioProductsMobileHtml +
      '</ul>' +
      '</div>' +
      '</div>' +
      '<div class="rs-mobile-submenu">' +
      '<button type="button" class="rs-mobile-submenu-summary" aria-expanded="false" aria-controls="rs-mob-ocean-' + uid + '">' +
      '<span>📚 Ocean View Archives — Universes &amp; Lore</span>' +
      '<span class="rs-mobile-submenu-caret" aria-hidden="true">▾</span>' +
      '</button>' +
      '<div id="rs-mob-ocean-' + uid + '" class="rs-mobile-submenu-body" hidden>' +
      '<ul class="rs-mobile-network-grid">' +
      oceanViewHtml +
      '</ul>' +
      '</div>' +
      '</div>' +
      '<div class="rs-mobile-submenu">' +
      '<button type="button" class="rs-mobile-submenu-summary" aria-expanded="false" aria-controls="rs-mob-err-' + uid + '">' +
      '<span>⚙️ Engine Room Records — Bands (A–Z)</span>' +
      '<span class="rs-mobile-submenu-caret" aria-hidden="true">▾</span>' +
      '</button>' +
      '<div id="rs-mob-err-' + uid + '" class="rs-mobile-submenu-body" hidden>' +
      '<ul class="rs-mobile-network-grid">' +
      listeningRoomMobileItem +
      engineRoomHubMobileItem +
      bandsHtml +
      '</ul>' +
      '</div>' +
      '</div>' +
      '<div class="rs-mobile-submenu">' +
      '<button type="button" class="rs-mobile-submenu-summary" aria-expanded="false" aria-controls="rs-mob-port-' + uid + '">' +
      '<span>👔 Portfolio, Resume &amp; Build Scripts</span>' +
      '<span class="rs-mobile-submenu-caret" aria-hidden="true">▾</span>' +
      '</button>' +
      '<div id="rs-mob-port-' + uid + '" class="rs-mobile-submenu-body" hidden>' +
      '<ul class="rs-mobile-network-grid">' +
      resumeMobileItem +
      buildTeamOverviewItem +
      buildTeamHtml +
      '</ul>' +
      '</div>' +
      '</div>' +
      '<div class="rs-mobile-submenu">' +
      '<button type="button" class="rs-mobile-submenu-summary" aria-expanded="false" aria-controls="rs-mob-gov-' + uid + '">' +
      '<span>⚖️ RaggieSoft Governance — Privacy, Terms &amp; AI</span>' +
      '<span class="rs-mobile-submenu-caret" aria-hidden="true">▾</span>' +
      '</button>' +
      '<div id="rs-mob-gov-' + uid + '" class="rs-mobile-submenu-body" hidden>' +
      '<ul class="rs-mobile-network-grid">' +
      governanceMobileHtml +
      '</ul>' +
      '</div>' +
      '</div>' +
      mobileLangBlockHtml +
      '</div>' +
      '</div>'
    );
  }

  /* Injects (or refreshes in-place) `.rs-mobile-network-section` at the bottom of `container`
   * (or inside a dedicated `.rs-vdom-slot` child if the host uses Preact/Mithril Virtual DOM!). */
  function injectIntoContainer(container, breakpointAttr) {
    if (!container) return false;
    ensureMobileAccordionBehavior();
    ensureUniversalMobileHeaderToggle();
    var targetHost = container.querySelector('.rs-vdom-slot') || container;
    var existing = targetHost.querySelector('.rs-mobile-network-section');
    if (existing) {
      existing.outerHTML = buildMobileGridHtml(breakpointAttr);
      return true;
    }
    targetHost.insertAdjacentHTML('beforeend', buildMobileGridHtml(breakpointAttr));
    return true;
  }

  /**
   * Universal Delegated Mobile Header Controller (`[data-rs-mobile-toggle]` -> `#header-navigation-panel`):
   * Gives static SSG sites (Next.js Server Components, Eleventy, PHP, Web Awesome, Vanilla TS)
   * and client-side SPAs identical, accessible mobile hamburger behavior matching `michaelpragsdale.com`:
   *   1. Toggles `.is-open` on `#header-navigation-panel[data-rs-collapsible="true"]` and updates `aria-expanded`.
   *   2. Automatically collapses the drawer when a visitor taps any `<a href>` link inside it.
   *   3. Collapses on `Escape` key and returns keyboard focus to `[data-rs-mobile-toggle]`.
   *   4. Collapses on outside tap (`pointerdown` / `click` outside the open header/window).
   */
  function closeUniversalMobilePanel(restoreFocus) {
    var panel = document.getElementById('header-navigation-panel');
    if (!panel || panel.getAttribute('data-rs-collapsible') !== 'true') return;
    if (!panel.classList.contains('is-open')) return;
    panel.classList.remove('is-open');
    var toggles = document.querySelectorAll('[data-rs-mobile-toggle]');
    for (var i = 0; i < toggles.length; i++) {
      toggles[i].setAttribute('aria-expanded', 'false');
      var openLbl = toggles[i].getAttribute('data-open-label') || 'Open navigation menu';
      toggles[i].setAttribute('aria-label', openLbl);
    }
    if (restoreFocus && toggles.length > 0 && typeof toggles[0].focus === 'function') {
      toggles[0].focus();
    }
  }

  function ensureUniversalMobileHeaderToggle() {
    if (window.__rsUniversalMobileHeaderBound) return;
    window.__rsUniversalMobileHeaderBound = true;

    document.addEventListener('click', function (e) {
      var target = e.target;
      if (!target || typeof target.closest !== 'function') return;

      var toggleBtn = target.closest('[data-rs-mobile-toggle]');
      if (toggleBtn) {
        e.preventDefault();
        var panelId = toggleBtn.getAttribute('aria-controls') || 'header-navigation-panel';
        var panel = document.getElementById(panelId);
        if (!panel) return;
        var willOpen = !panel.classList.contains('is-open');
        panel.classList.toggle('is-open', willOpen);
        toggleBtn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
        var openLbl = toggleBtn.getAttribute('data-open-label') || 'Open navigation menu';
        var closeLbl = toggleBtn.getAttribute('data-close-label') || 'Close navigation menu';
        toggleBtn.setAttribute('aria-label', willOpen ? closeLbl : openLbl);
        return;
      }

      var openPanel = document.getElementById('header-navigation-panel');
      if (
        openPanel &&
        openPanel.getAttribute('data-rs-collapsible') === 'true' &&
        openPanel.classList.contains('is-open')
      ) {
        /* Auto-close when clicking any navigation link inside the mobile drawer */
        var clickedLink = target.closest('a[href]');
        if (clickedLink && openPanel.contains(clickedLink)) {
          setTimeout(function () {
            closeUniversalMobilePanel(false);
          }, 30);
          return;
        }
        /* Light-dismiss when tapping outside the containing `<header>` or `.netscape-window` */
        var hostHeader = openPanel.closest('header, .bs-header, .netscape-window');
        if (hostHeader && !hostHeader.contains(target)) {
          closeUniversalMobilePanel(false);
        }
      }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' || e.key === 'Esc') {
        closeUniversalMobilePanel(true);
      }
    });
  }

  /**
   * Group C Fallback (`setupStandaloneNetworkBar`):
   * Used on full-screen app views (`books.raggiesoft.com` & `lore.raggiesoft.com`)
   * that don't have a traditional sitewide Bootstrap/DaisyUI navbar. Adds a compact
   * `<button class="rs-network-mobile-toggle">` right inside `.rs-network-bar` so
   * mobile readers can expand/collapse `.rs-network-links` on phones.
   */
  function setupStandaloneNetworkBar() {
    var bar = document.querySelector('.rs-network-bar');
    if (!bar) return;
    bar.classList.add('rs-standalone-network-bar');
    var inner = bar.querySelector('.rs-network-bar-inner');
    var linksList = bar.querySelector('.rs-network-links');
    if (!inner || !linksList) return;

    if (!inner.querySelector('.rs-network-mobile-toggle')) {
      if (!linksList.id) {
        linksList.id = 'rs-standalone-network-links';
      }
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'rs-network-mobile-toggle';
      btn.setAttribute('aria-expanded', 'false');
      btn.setAttribute('aria-controls', linksList.id);
      btn.setAttribute('aria-label', 'Toggle RaggieSoft Network menu');
      btn.innerHTML =
        '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
        '<line x1="3" y1="6" x2="21" y2="6"></line>' +
        '<line x1="3" y1="12" x2="21" y2="12"></line>' +
        '<line x1="3" y1="18" x2="21" y2="18"></line>' +
        '</svg>' +
        '<span>Network</span>';

      btn.addEventListener('click', function () {
        var isOpen = bar.classList.toggle('is-open');
        btn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      });

      inner.insertBefore(btn, linksList);
    }
  }

  /**
   * ==========================================================================
   * SECTION 5: "SECOND STAR TO THE RIGHT" TRIBUTE & HOLIDAY GREETING RIBBONS
   * ==========================================================================
   * `syncMemoriamRibbon()`:
   *   - Active during the initial 30-day window (`<= 2026-11-28T23:59:59-05:00`),
   *     then returns quietly for 24 hours (`America/New_York`) on `2027-10-28`
   *     (1st anniversary) and every summer on `July 13` (his birthday, `2027+`)
   *     with the softened label *"Remembering Sir Patrick Stewart (1940–2026)"*.
   *   - Outside those dates, in Holiday Preview (`?holiday=preview`), or inside a
   *     standalone PWA, removes any `.rs-memoriam-bar` from the DOM immediately.
   *   - Enforces canonical vertical DOM order: `.rs-network-bar` -> `.rs-memoriam-bar` -> `<header>`.
   */
  function syncMemoriamRibbon() {
    if (!document.body) return;
    var existingBars = document.querySelectorAll('.rs-memoriam-bar');
    var memoriamPhase = getMemoriamPhase();

    if (!memoriamPhase || getHolidayPreviewOverride() === true || isStandalonePwa()) {
      for (var i = 0; i < existingBars.length; i++) {
        if (existingBars[i] && existingBars[i].parentNode) {
          existingBars[i].parentNode.removeChild(existingBars[i]);
        }
      }
      return;
    }

    var currentHost = getCurrentHost();
    var currentPath = getCurrentPathname();
    var isTributePage =
      currentHost === 'raggiesoft.com' &&
      (currentPath === '/in-memoriam' || currentPath === '/about/in-memoriam');
    var tributeHref =
      currentHost === 'raggiesoft.com' ? '/in-memoriam' : 'https://raggiesoft.com/in-memoriam';
    var headingLabel =
      memoriamPhase === 'initial'
        ? netUiText('memInitial')
        : netUiText('memRemember');

    var innerHtml =
      '<div class="rs-memoriam-inner">' +
      '<p class="rs-memoriam-text">' +
      '<span class="rs-memoriam-star" aria-hidden="true">✦</span>' +
      '<strong class="rs-memoriam-label">' + headingLabel + '</strong>' +
      '<span class="rs-memoriam-sep" aria-hidden="true">—</span>' +
      '<span class="rs-memoriam-quote">&ldquo;Thank you for teaching a kid watching weeknight television with his family to look up at the cosmos and wonder what is out there. <em>Ad Astra.</em>&rdquo;</span>' +
      '</p>' +
      '<a href="' +
      tributeHref +
      '" class="rs-memoriam-link"' +
      (isTributePage ? ' aria-current="page"' : '') +
      (currentHost === 'raggiesoft.com' ? '' : ' data-no-spa="true"') +
      '>' +
      '<span>' +
      (isTributePage ? netUiText('memReading') : netUiText('memCta')) +
      '</span>' +
      '<span aria-hidden="true">' +
      (isTributePage ? '✦' : '→') +
      '</span>' +
      '</a>' +
      '</div>';

    var networkBar = document.querySelector('.rs-network-bar');

    /* On Angular / SPA properties (`michaelpragsdale.com` `<mpr-root>`), wait until
       the root component mounts `.rs-network-bar` so `.rs-memoriam-bar` NEVER renders
       above `.rs-network-bar`. */
    if (!networkBar && document.querySelector('mpr-root, app-root')) {
      return;
    }

    var ribbon;
    if (existingBars.length > 0) {
      for (var j = 1; j < existingBars.length; j++) {
        if (existingBars[j] && existingBars[j].parentNode) {
          existingBars[j].parentNode.removeChild(existingBars[j]);
        }
      }
      ribbon = existingBars[0];
    } else {
      ribbon = document.createElement('div');
      ribbon.className = 'rs-memoriam-bar';
    }
    ribbon.setAttribute('role', 'region');
    ribbon.setAttribute('aria-label', headingLabel);
    ribbon.setAttribute('data-rs-memoriam-phase', memoriamPhase);
    ribbon.innerHTML = innerHtml;

    /* Always enforce canonical top-of-page order:
       1. `.rs-network-bar` (Top Network Switcher)
       2. `.rs-memoriam-bar` (Immediately below `.rs-network-bar`)
       3. Site Header (`<header>`) */
    if (networkBar && networkBar.parentNode) {
      if (networkBar.nextElementSibling !== ribbon) {
        if (networkBar.nextSibling) {
          networkBar.parentNode.insertBefore(ribbon, networkBar.nextSibling);
        } else {
          networkBar.parentNode.appendChild(ribbon);
        }
      }
    } else if (!ribbon.parentNode) {
      if (document.body.firstChild) {
        document.body.insertBefore(ribbon, document.body.firstChild);
      } else {
        document.body.appendChild(ribbon);
      }
    }
  }

  /**
   * Synchronizes the yearly Holiday Season greeting ribbon across RaggieSoft web properties:
   * - Toggles `html.rs-holiday-season` + `data-rs-holiday="active"` and dispatches
   *   `raggiesoft:holidaychange` so host apps (like StoreTrainer's Quantum OS 98)
   *   can activate seasonal themes in lockstep.
   * - Renders the slim `.rs-holiday-bar` seasonal greeting message directly beneath
   *   `.rs-network-bar` (with zero falling snow overlay and zero promotional clutter).
   * - Defensively removes any legacy `#rs-snowfall-layer` or `#rs-pwa-snow-fab` elements.
   * - Automatically packs everything away on January 2 (`America/New_York`).
   */
  function syncHolidaySeason() {
    var root = document.documentElement;
    if (!root) return;

    /* Clean up any legacy snow classes from cached SPA states */
    root.classList.remove('rs-snow-paused', 'rs-snow-force-play');

    var active = isHolidaySeasonActive();
    var wasActive = root.classList.contains('rs-holiday-season');
    root.classList.toggle('rs-holiday-season', active);
    if (active) {
      root.setAttribute('data-rs-holiday', 'active');
    } else {
      root.removeAttribute('data-rs-holiday');
    }

    if (wasActive !== active && typeof window.CustomEvent === 'function') {
      try {
        window.dispatchEvent(new CustomEvent('raggiesoft:holidaychange', { detail: { active: active } }));
      } catch (e) {}
    }

    if (!document.body) return;

    /* Defensively remove any legacy snowfall overlay or standalone snow FAB nodes */
    var legacySnowLayer = document.getElementById('rs-snowfall-layer');
    if (legacySnowLayer && legacySnowLayer.parentNode) {
      legacySnowLayer.parentNode.removeChild(legacySnowLayer);
    }
    var legacySnowFab = document.getElementById('rs-pwa-snow-fab');
    if (legacySnowFab && legacySnowFab.parentNode) {
      legacySnowFab.parentNode.removeChild(legacySnowFab);
    }

    var existingBars = document.querySelectorAll('.rs-holiday-bar');
    if (!active || isStandalonePwa()) {
      for (var k = 0; k < existingBars.length; k++) {
        if (existingBars[k] && existingBars[k].parentNode) {
          existingBars[k].parentNode.removeChild(existingBars[k]);
        }
      }
      return;
    }

    var networkBar = document.querySelector('.rs-network-bar');
    /* On SPA root hosts, wait until `.rs-network-bar` mounts so `.rs-holiday-bar` never renders above it */
    if (!networkBar && document.querySelector('mpr-root, app-root')) {
      return;
    }

    var currentHost = getCurrentHost();
    var greetingLabel = netUiText('holidayTitle');
    var greetingMessage = netUiText('holidayMsg');
    if (currentHost === 'storetrainer.raggiesoft.com') {
      greetingMessage = netUiText('holidayStoreMsg');
    }

    var ribbon;
    if (existingBars.length > 0) {
      for (var m = 1; m < existingBars.length; m++) {
        if (existingBars[m] && existingBars[m].parentNode) {
          existingBars[m].parentNode.removeChild(existingBars[m]);
        }
      }
      ribbon = existingBars[0];
    } else {
      ribbon = document.createElement('div');
      ribbon.className = 'rs-holiday-bar';
      ribbon.setAttribute('role', 'region');
      ribbon.setAttribute('aria-label', 'Seasonal Holiday Greeting');
    }

    ribbon.innerHTML =
      '<div class="rs-holiday-inner">' +
      '<p class="rs-holiday-text">' +
      '<span class="rs-holiday-icon" aria-hidden="true">🎄</span>' +
      '<strong class="rs-holiday-label">' + greetingLabel + '</strong>' +
      '<span class="rs-holiday-sep" aria-hidden="true">—</span>' +
      '<span class="rs-holiday-message">' + greetingMessage + '</span>' +
      '</p>' +
      '</div>';

    if (networkBar && networkBar.parentNode) {
      if (networkBar.nextElementSibling !== ribbon) {
        if (networkBar.nextSibling) {
          networkBar.parentNode.insertBefore(ribbon, networkBar.nextSibling);
        } else {
          networkBar.parentNode.appendChild(ribbon);
        }
      }
    } else if (!ribbon.parentNode) {
      if (document.body.firstChild) {
        document.body.insertBefore(ribbon, document.body.firstChild);
      } else {
        document.body.appendChild(ribbon);
      }
    }
  }

  /**
   * ==========================================================================
   * SECTION 6: SCHEMA.ORG JSON-LD GRAPH, MASTER ORCHESTRATOR & LIFECYCLE HOOKS
   * ==========================================================================
   * `ensureEcosystemJsonLdInjected()` appends a `<script type="application/ld+json">`
   * structured-data graph into `<head>` describing the RaggieSoft organization,
   * founder Michael P. Ragsdale, the permanent Sir Patrick Stewart tribute article,
   * and all ecosystem navigation URLs for search engines.
   */
  function ensureEcosystemJsonLdInjected() {
    if (!document.head || document.getElementById('rs-ecosystem-jsonld') || document.getElementById('raggiesoft-head-jsonld')) return;
    try {
      var script = document.createElement('script');
      script.type = 'application/ld+json';
      script.id = 'rs-ecosystem-jsonld';
      var currentUrl = window.location ? window.location.origin + window.location.pathname : 'https://raggiesoft.com/';
      var graphData = {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'Organization',
            '@id': 'https://raggiesoft.com/#organization',
            name: 'RaggieSoft',
            alternateName: [
              'RaggieSoft Home',
              'RaggieSoft Studio',
              'RaggieSoft Media',
              'Engine Room Records',
              'Ocean View Archives'
            ],
            url: 'https://raggiesoft.com',
            logo: 'https://assets.raggiesoft.com/raggiesoft-corporate/images/logo/raggiesoft-logo.png',
            founder: {
              '@type': 'Person',
              '@id': 'https://michaelpragsdale.com/#michael-ragsdale',
              name: 'Michael P. Ragsdale',
              url: 'https://michaelpragsdale.com'
            },
            sameAs: [
              'https://raggiesoft.com',
              'https://launcher.raggiesoft.com',
              'https://raggiesoftstudio.com',
              'https://raggiesoft.dev',
              'https://nebulae.raggiesoft.com',
              'https://books.raggiesoft.com',
              'https://greatbeyond.raggiesoft.com',
              'https://crossroads.raggiesoft.com',
              'https://cedarrun.raggiesoft.com',
              'https://valdaura.raggiesoft.com',
              'https://pieralta.raggiesoft.com',
              'https://waystation.raggiesoft.com',
              'https://jessica.raggiesoft.com',
              'https://updates.raggiesoft.com',
              'https://lore.raggiesoft.com',
              'https://backstage.raggiesoft.com',
              'https://music.raggiesoft.com',
              'https://stardust.raggiesoft.com',
              'https://engineroom.raggiesoft.com',
              'https://corporate.raggiesoft.com',
              'https://storetrainer.raggiesoft.com',
              'https://michaelpragsdale.com',
              'https://github.com/raggiesoft'
            ],
            subjectOf: {
              '@type': 'Article',
              '@id': 'https://raggiesoft.com/in-memoriam#article',
              headline: 'In Memoriam: Sir Patrick Stewart (July 13, 1940 – October 28, 2026) — Second Star to the Right',
              url: 'https://raggiesoft.com/in-memoriam',
              about: {
                '@type': 'Person',
                '@id': 'https://raggiesoft.com/in-memoriam#sir-patrick-stewart',
                name: 'Sir Patrick Stewart',
                birthDate: '1940-07-13',
                deathDate: '2026-10-28'
              }
            }
          },
          {
            '@type': 'SiteNavigationElement',
            '@id': currentUrl + '#rs-network-navigation',
            name: 'RaggieSoft Ecosystem Network Navigation',
            hasPart: [
              { '@type': 'WebPage', name: 'RaggieSoft Hub', url: 'https://raggiesoft.com/' },
              { '@type': 'WebPage', name: 'RaggieSoft Home — Launcher & Everyday Apps', url: 'https://launcher.raggiesoft.com/' },
              { '@type': 'WebPage', name: 'RaggieSoft Studio — 8-Tool Developer, Compliance & Creator Suite', url: 'https://raggiesoftstudio.com/' },
              { '@type': 'WebPage', name: 'RaggieSoft Delivery Studio', url: 'https://raggiesoftstudio.com/delivery-studio' },
              { '@type': 'WebPage', name: 'RaggieSoft Developer Hub', url: 'https://raggiesoft.dev/' },
              { '@type': 'WebPage', name: 'RaggieSoft Accessibility Studio', url: 'https://raggiesoftstudio.com/accessibility-studio' },
              { '@type': 'WebPage', name: 'RaggieSoft Privacy Policy', url: 'https://raggiesoft.com/about/privacy' },
              { '@type': 'WebPage', name: 'RaggieSoft Terms of Service', url: 'https://raggiesoft.com/about/terms' },
              { '@type': 'WebPage', name: 'AI & Creative Process | RaggieSoft Governance', url: 'https://raggiesoft.com/about/ai-disclaimer' },
              { '@type': 'WebPage', name: 'In Memoriam: Sir Patrick Stewart', url: 'https://raggiesoft.com/in-memoriam' },
              { '@type': 'WebPage', name: 'RaggieSoft Nebulae (Caelum-IV Survey)', url: 'https://nebulae.raggiesoft.com/' },
              { '@type': 'WebPage', name: 'RaggieSoft Book Reader (Ocean View Archives)', url: 'https://books.raggiesoft.com/' },
              { '@type': 'WebPage', name: 'The Great Beyond — Grand Concourse Zero (The Timekeeper)', url: 'https://greatbeyond.raggiesoft.com/' },
              { '@type': 'WebPage', name: 'RaggieSoft Story Crossroads Imprint', url: 'https://crossroads.raggiesoft.com/' },
              { '@type': 'WebPage', name: 'Cedar Run (Story Crossroads Wilderness Launchpad)', url: 'https://cedarrun.raggiesoft.com/' },
              { '@type': 'WebPage', name: 'Republica de Valdaura — Civic & Language Portal', url: 'https://valdaura.raggiesoft.com/' },
              { '@type': 'WebPage', name: 'Castèld de Pieralta & Checkpoint Delta Cold War Museum', url: 'https://pieralta.raggiesoft.com/' },
              { '@type': 'WebPage', name: 'The Uncharted Waystation (Global RaggieSoft Directory)', url: 'https://waystation.raggiesoft.com/' },
              { '@type': 'WebPage', name: 'Jessica — Stories Behind Every RaggieSoft Project', url: 'https://jessica.raggiesoft.com/' },
              { '@type': 'WebPage', name: 'RaggieSoft Studio Updates — Cloudbrook Hollow Dispatch Desk', url: 'https://updates.raggiesoft.com/' },
              { '@type': 'WebPage', name: 'Escape Velocity: Ad Astra Book Series', url: 'https://books.raggiesoft.com/ad-astra' },
              { '@type': 'WebPage', name: 'RaggieSoft Lore Graph', url: 'https://lore.raggiesoft.com/' },
              { '@type': 'WebPage', name: 'RaggieSoft Backstage', url: 'https://backstage.raggiesoft.com/' },
              { '@type': 'WebPage', name: 'The Listening Room', url: 'https://music.raggiesoft.com/' },
              { '@type': 'WebPage', name: 'The Stardust Engine', url: 'https://stardust.raggiesoft.com/' },
              { '@type': 'WebPage', name: 'Engine Room Records', url: 'https://engineroom.raggiesoft.com/' },
              { '@type': 'WebPage', name: 'RaggieSoft Media (Corporate & Licensing)', url: 'https://corporate.raggiesoft.com/' },
              { '@type': 'WebPage', name: 'RaggieSoft StoreTrainer', url: 'https://storetrainer.raggiesoft.com/' },
              { '@type': 'WebPage', name: 'Michael P. Ragsdale Portfolio', url: 'https://michaelpragsdale.com/' }
            ]
          }
        ]
      };
      script.textContent = JSON.stringify(graphData);
      document.head.appendChild(script);
    } catch (e) {}
  }

  /**
   * Master idempotent bootstrapper (`initRaggieSoftNetworkMenu`):
   * Safe to run on `DOMContentLoaded`, `window.load`, `elara:loaded`, `popstate`,
   * and `MutationObserver` callbacks. Detects which of the 3 mobile navigation
   * architectures the current property uses and injects the matching switcher!
   */
  function initRaggieSoftNetworkMenu() {
    ensureNetworkStylesInjected();
    ensureEcosystemJsonLdInjected();
    ensureStandaloneExternalLinkRouting();
    ensureGlobalNetworkLocaleHandlers();
    /* Bind `[data-rs-mobile-toggle]` -> `#header-navigation-panel` BEFORE the standalone
       PWA early-return below so every installed Home Screen / Desktop PWA (`books.`,
       `backstage.`, `launcher.`, `storetrainer.`, etc.) still opens its own in-app
       mobile drawer cleanly when tapped! */
    ensureUniversalMobileHeaderToggle();
    if (!document.body) return;

    /* Native PWA Immersion Guard: hide network bar & skip mobile network grid when running as an installed PWA */
    if (isStandalonePwa()) {
      document.documentElement.classList.add('is-pwa-standalone');
      document.body.classList.add('is-pwa-standalone');
      syncMemoriamRibbon();
      syncHolidaySeason();
      var pwaBar = document.querySelector('.rs-network-bar');
      if (pwaBar) {
        pwaBar.hidden = true;
        pwaBar.setAttribute('aria-hidden', 'true');
        pwaBar.style.setProperty('display', 'none', 'important');
      }
      var existingMobileSections = document.querySelectorAll('.rs-mobile-network-section');
      for (var i = 0; i < existingMobileSections.length; i++) {
        existingMobileSections[i].hidden = true;
        existingMobileSections[i].setAttribute('aria-hidden', 'true');
        existingMobileSections[i].style.setProperty('display', 'none', 'important');
      }
      return;
    }

    upgradeDesktopNetworkBar();
    syncMemoriamRibbon();
    syncHolidaySeason();

    /* 1. Group A: Properties using #primary-navigation (1120px mobile breakpoint) */
    var primaryNav = document.getElementById('primary-navigation');
    if (primaryNav) {
      document.body.classList.add('rs-has-primary-nav');
      injectIntoContainer(primaryNav, '1120');
      syncValdauraCrossPortalLinks();
      return;
    }

    /* 2. Group B: Properties using 768px mobile hamburger containers */
    var dossierPanel = document.getElementById('header-navigation-panel');
    var bootstrapCollapse = document.getElementById('navbarCollapse');
    var musicMobileNav = document.getElementById('music-mobile-navigation');

    if (dossierPanel || bootstrapCollapse || musicMobileNav) {
      document.body.classList.add('rs-has-md-nav');
      if (dossierPanel) injectIntoContainer(dossierPanel, '768');
      if (bootstrapCollapse) injectIntoContainer(bootstrapCollapse, '768');
      if (musicMobileNav) injectIntoContainer(musicMobileNav, '768');
      syncValdauraCrossPortalLinks();
      return;
    }

    document.body.classList.remove('rs-has-md-nav');

    /* 3. Group C: Full-Screen Book Chapter Reader Views (books.raggiesoft.com/#stardust-sidebar) */
    var bookSidebar = document.getElementById('stardust-sidebar');
    if (bookSidebar) {
      injectIntoContainer(bookSidebar, 'always');
    }
    setupStandaloneNetworkBar();
    syncValdauraCrossPortalLinks();
  }

  /* Expose public hooks on `window` so SPA routers and seasonal widgets can call them directly.
   * Snowfall helpers remain safe no-op stubs so any cached SPA script never throws a `TypeError`. */
  if (typeof window !== 'undefined') {
    window.initRaggieSoftNetworkMenu = initRaggieSoftNetworkMenu;
    window.RaggieSoftI18n = {
      cookieKey: VALDAURA_LOCALE_COOKIE_KEY,
      order: NETWORK_LOCALE_ORDER.slice(),
      locales: SYNCED_VALDAURA_LOCALES,
      flags: NETWORK_FLAG_SVGS,
      isEnUsOnlyHost: function () { return isEnUsOnlyHost(getCurrentHost()); },
      getLocale: getEffectiveNetworkLocale,
      setLocale: function (code, options) {
        var opts = options || {};
        var curHost = getCurrentHost();
        var normalized = String(code || '').toLowerCase();
        if (!SYNCED_VALDAURA_LOCALES[normalized] || isEnUsOnlyHost(curHost)) return;
        persistNetworkLocalePreference(normalized);
        this.applyHtmlLang(normalized);

        var linksLists = document.querySelectorAll('.rs-network-links[data-rs-state]');
        for (var i = 0; i < linksLists.length; i++) {
          linksLists[i].removeAttribute('data-rs-state');
        }
        var mobSects = document.querySelectorAll('.rs-mobile-network-section');
        for (var m = 0; m < mobSects.length; m++) {
          if (mobSects[m].parentNode) mobSects[m].parentNode.removeChild(mobSects[m]);
        }

        try {
          window.dispatchEvent(new CustomEvent('rs:locale-change', { detail: { locale: normalized } }));
        } catch (e) {}
        initRaggieSoftNetworkMenu();

        if (opts.reloadIfSupported &&
            (curHost === 'raggiesoft.com' ||
             curHost === 'valdaura.raggiesoft.com' ||
             curHost === 'pieralta.raggiesoft.com' ||
             curHost === 'store.raggiesoft.com')) {
          var cleanBase = stripKnownLocalePrefix(getCurrentPathname()) || '/';
          window.location.href = cleanBase + '?lang=' + encodeURIComponent(normalized);
        }
      },
      applyHtmlLang: function (code) {
        if (isEnUsOnlyHost(getCurrentHost())) return;
        var active = SYNCED_VALDAURA_LOCALES[code] ? code : getEffectiveNetworkLocale();
        var spec = SYNCED_VALDAURA_LOCALES[active] || SYNCED_VALDAURA_LOCALES['en-us'];
        var root = document.documentElement;
        if (!root) return;
        root.setAttribute('lang', spec.htmlLang || 'en-US');
        root.setAttribute('data-site-locale', active);
        var existingMeta = document.head ? document.head.querySelector('meta[name="google"][content="notranslate"]') : null;
        if (spec.suppressTranslate) {
          root.setAttribute('translate', 'no');
          root.classList.add('notranslate');
          if (!existingMeta && document.head) {
            var m = document.createElement('meta');
            m.setAttribute('name', 'google');
            m.setAttribute('content', 'notranslate');
            document.head.appendChild(m);
          }
        } else {
          root.removeAttribute('translate');
          root.classList.remove('notranslate');
          if (existingMeta && existingMeta.parentNode) {
            existingMeta.parentNode.removeChild(existingMeta);
          }
        }
      }
    };
    window.RaggieSoftTribute = {
      isActive: isMemoriamActive,
      getPhase: getMemoriamPhase,
      sync: syncMemoriamRibbon
    };
    window.RaggieSoftHoliday = {
      isActive: isHolidaySeasonActive,
      getBlackFridayDay: getBlackFridayDay,
      isSnowPaused: function () { return true; },
      setSnowPaused: function () {},
      toggleSnow: function () {},
      sync: syncHolidaySeason
    };
  }

  /* Check `document.readyState`: if HTML is still parsing (`'loading'`), wait for
   * `DOMContentLoaded`; if already `'interactive'` or `'complete'`, run right now! */
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initRaggieSoftNetworkMenu);
  } else {
    initRaggieSoftNetworkMenu();
    setTimeout(initRaggieSoftNetworkMenu, 300);
  }

  /* Re-run on window load and after SPA route transitions (Elara CMS, Stardust Book Reader SPA & History API Back/Forward) */
  window.addEventListener('load', initRaggieSoftNetworkMenu);
  document.addEventListener('elara:loaded', initRaggieSoftNetworkMenu);
  document.addEventListener('stardust:loaded', initRaggieSoftNetworkMenu);
  window.addEventListener('popstate', function () {
    setTimeout(initRaggieSoftNetworkMenu, 100);
  });

  /* 100-Level DOM Concept — `MutationObserver`:
   * When RaggieSoft Book Reader (`#stardust-app`) swaps `#stardust-sidebar` via AJAX,
   * `MutationObserver` fires automatically as soon as child DOM nodes are inserted! */
  var stardustApp = document.getElementById('stardust-app');
  if (stardustApp && typeof MutationObserver !== 'undefined') {
    var obs = new MutationObserver(function () {
      if (isStandalonePwa()) {
        syncHolidaySeason();
        return;
      }
      initRaggieSoftNetworkMenu();
    });
    obs.observe(stardustApp, { childList: true });
  }

  /* Observe Angular `<mpr-root>` / `<app-root>` on michaelpragsdale.com so the instant
     `.rs-network-bar` mounts, `initRaggieSoftNetworkMenu()` upgrades it and places
     `.rs-memoriam-bar` directly below it, then disconnects (`ngObs.disconnect()`) to save CPU. */
  var angularRoot = document.querySelector('mpr-root, app-root');
  if (angularRoot && typeof MutationObserver !== 'undefined') {
    var ngObs = new MutationObserver(function () {
      var bar = angularRoot.querySelector('.rs-network-bar');
      if (bar) {
        initRaggieSoftNetworkMenu();
        ngObs.disconnect();
      }
    });
    ngObs.observe(angularRoot, { childList: true, subtree: true });
  }
})();
