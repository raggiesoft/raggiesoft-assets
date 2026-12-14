/**
 * @license MIT
 * ============================================================================
 * READ-ALONG TEACHING OVERVIEW: raggiesoft-settings.js
 * Hosted at:  https://assets.raggiesoft.com/common/js/raggiesoft-settings.js
 * Stylesheet: https://assets.raggiesoft.com/common/css/raggiesoft-settings.css
 * Portal:     https://settings.raggiesoft.com
 * Schema API: https://settings.raggiesoft.com/api/v1/schema.json
 * ============================================================================
 * WHAT THIS FILE IS (PLAIN-ENGLISH GUIDE FOR 100-LEVEL DEVELOPERS):
 *   The unified, account-free, zero-database client SDK and Web Component
 *   (`<rs-settings-panel>` + `window.RaggieSoftSettings`) that powers:
 *     1. The central 9-language portal at `https://settings.raggiesoft.com`
 *     2. In-app Settings screens and sheets inside installed PWAs
 *        (`books.raggiesoft.com`, `music.raggiesoft.com`, `backstage.raggiesoft.com`)
 *        so readers and listeners NEVER get kicked out to an external browser!
 *     3. Hybrid Windows desktop apps (`BookReader.exe`, `ListeningRoom.exe`,
 *        `Backstage.exe`) via `window.chrome.webview`
 *
 * HOW AUTOMATIC SYNC WORKS WITHOUT USER ACCOUNTS OR HAND-COPYING FILES:
 *   1. Compact First-Party Parent-Domain Cookie (`rs_prefs_v1` on `.raggiesoft.com`):
 *      Encodes all 30+ preference choices into a compact ~330-byte URL-safe
 *      Base64URL token stored on `Domain=.raggiesoft.com`. Every RaggieSoft
 *      subdomain (`raggiesoft.com`, `settings.`, `books.`, `music.`, `backstage.`,
 *      `valdaura.`, `pieralta.`, `store.`) reads that cookie immediately on load—
 *      completely automatic, zero accounts, zero manual files!
 *   2. Bidirectional Local App Hydration:
 *      Automatically mirrors values to and from each app's native storage keys
 *      (`reader-settings` on Book Reader, `engine_room_settings` /
 *      `engine_room_audio_prefs_v1` / `user_preferred_dsp` on The Listening Room,
 *      `color-scheme` / `bs-wa-theme` / `bs-wa-palette` on Backstage,
 *      `rs_ui_shell_prefs` on the Switchable UI Shell, and `rs_valdaura_locale`
 *      on the Shared Network Bar).
 *   3. One-Click Desktop & Cross-Device Handoff:
 *      - `raggiesoft-settings://apply?s=<token>` sends preferences straight to
 *        installed Mac and Windows RaggieSoft apps on the same computer in one click.
 *      - `https://settings.raggiesoft.com/?sync=<token>` lets someone transfer
 *        all preferences to a second phone or computer with one link tap.
 *      - Optional "Save / Restore Backup File" exports clean UTF-8 JSON for
 *        long-term offline archiving.
 * ============================================================================
 */
(function () {
  'use strict';

  if (typeof window !== 'undefined' && window.RaggieSoftSettings && window.RaggieSoftSettings.__loaded) {
    return;
  }

  /* ------------------------------------------------------------------------
   * SECTION 1: STORAGE KEYS, VALID ENUMS & CANONICAL DEFAULTS
   * ------------------------------------------------------------------------ */
  var PREFS_COOKIE_KEY = 'rs_prefs_v1';
  var PREFS_STORAGE_KEY = 'rs_unified_preferences_v1';
  var LOCALE_COOKIE_KEY = 'rs_valdaura_locale';
  var UI_SHELL_COOKIE_KEY = 'rs_ui_shell_prefs';
  var UI_SHELL_STORAGE_KEY = 'rs_ui_shell_prefs_v1';
  var SETTINGS_CSS_URL = 'https://assets.raggiesoft.com/common/css/raggiesoft-settings.css?v=20261214a';

  var VALID_LOCALES = ['en-us'];
  var VALID_GENERAL_COLORS = ['auto', 'light', 'dark', 'sepia'];
  var VALID_MOTION = ['auto', 'reduce'];
  var VALID_UI_MODES = ['workstation_classic', 'fluent_compact', 'tabbed_ribbon'];

  var VALID_BOOK_THEMES = ['auto', 'sepia-system', 'light', 'sepia', 'dark', 'dark-sepia'];
  var VALID_BOOK_FONTS = ['system', 'georgia', 'lora', 'inter', 'atkinson', 'opendyslexic'];
  var VALID_BOOK_LINE_HEIGHTS = ['1.4', '1.6', '1.8', '2.0'];
  var VALID_BOOK_FLOWS = ['paged', 'scroll'];
  var VALID_BOOK_SPREADS = ['auto', 'single'];
  var VALID_BOOK_FOCUS = ['off', 'narrow', 'wide'];
  var VALID_BOOK_FOOTER = ['pages', 'time', 'minimal'];
  var VALID_BOOK_WIDTHS = ['default', 'wide', 'full'];
  var VALID_BOOK_TRANS = ['original', 'translated'];
  var VALID_BOOK_LAUNCH = ['home', 'resume'];

  var VALID_MUSIC_DSPS = ['spotify', 'apple', 'amazon', 'youtube'];
  var VALID_MUSIC_COLORS = ['auto', 'light', 'dark'];
  var VALID_MUSIC_THEMES = ['studio', 'industrial', 'sepia', 'stardust', 'solstice'];
  var VALID_MUSIC_QUALITY = ['auto', 'high', 'saver'];
  var VALID_MUSIC_PRESETS = ['studio', 'vinyl', 'vocals', 'night'];
  var VALID_MUSIC_FADES = [0, 2, 4, 6];

  var VALID_BS_SCHEMES = ['system', 'light', 'dark'];
  var VALID_BS_STYLES = ['default', 'awesome', 'glossy', 'mellow', 'premium'];
  var VALID_BS_PALETTES = ['default', 'elegant', 'natural', 'vogue'];

  var FONT_STACKS = {
    system: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    georgia: '"Georgia", serif',
    lora: '"Lora", "Georgia", serif',
    inter: '"Inter", system-ui, -apple-system, sans-serif',
    atkinson: '"Atkinson Hyperlegible", system-ui, -apple-system, sans-serif',
    opendyslexic: '"OpenDyslexic", "Comic Sans MS", sans-serif'
  };

  function detectDefaultDsp() {
    if (typeof navigator === 'undefined') return 'spotify';
    var combined = (navigator.userAgent || '') + ' ' + (navigator.platform || '');
    if (/Android|CrOS/i.test(combined)) return 'youtube';
    if (/Macintosh|MacIntel|iPhone|iPad|iPod/i.test(combined)) return 'apple';
    return 'spotify';
  }

  function createDefaultPreferences() {
    return {
      schemaVersion: 1,
      updatedAt: 0,
      general: {
        locale: 'en-us',
        colorMode: 'auto',
        reducedMotion: 'auto'
      },
      layout: {
        consumerDefaultUiMode: 'workstation_classic',
        ribbonExpanded: false,
        ribbonShowMenuBar: false
      },
      books: {
        theme: 'auto',
        fontFamily: 'system',
        fontSize: 1.15,
        lineHeight: '1.8',
        readingFlow: 'paged',
        pageSpread: 'auto',
        lineFocusMode: 'off',
        footerStatusMode: 'pages',
        width: 'default',
        translationMode: 'original',
        autoPlayAudio: false,
        customThemeEnabled: true,
        eveningWindDown: false,
        showOfflineCta: true,
        launchBehavior: 'home'
      },
      music: {
        preferredDsp: detectDefaultDsp(),
        autoplayDeepLinks: false,
        colorMode: 'auto',
        theme: 'studio',
        streamingQuality: 'auto',
        soundPreset: 'studio',
        crossfadeSeconds: 0
      },
      backstage: {
        colorScheme: 'system',
        visualStyle: 'default',
        palette: 'default'
      }
    };
  }

  /* ------------------------------------------------------------------------
   * SECTION 2: GEOMETRIC INLINE SVG ICONS (ZERO BANNED SPARKLE GLYPHS!)
   * ------------------------------------------------------------------------ */
  var ICONS = {
    sliders: '<line x1="4" y1="6" x2="20" y2="6"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="18" x2="20" y2="18"/><circle cx="9" cy="6" r="2.2"/><circle cx="15" cy="12" r="2.2"/><circle cx="10" cy="18" r="2.2"/>',
    globe: '<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><line x1="3.5" y1="12" x2="20.5" y2="12"/>',
    layout: '<rect x="3" y="4" width="18" height="16" rx="2.5"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="9" y1="9" x2="9" y2="20"/>',
    book: '<path d="M3 5.5A2.5 2.5 0 0 1 5.5 3H12v17H5.5A2.5 2.5 0 0 0 3 22V5.5z"/><path d="M21 5.5A2.5 2.5 0 0 0 18.5 3H12v17h6.5A2.5 2.5 0 0 1 21 22V5.5z"/>',
    music: '<path d="M9 18V6l11-2v12"/><circle cx="6.5" cy="18" r="2.8"/><circle cx="17.5" cy="16" r="2.8"/>',
    compass: '<circle cx="12" cy="12" r="9"/><polygon points="15.8,8.2 13.4,13.4 8.2,15.8 10.6,10.6"/>',
    sync: '<polyline points="17 2 21 6 17 10"/><path d="M3 11V9a3 3 0 0 1 3-3h15"/><polyline points="7 22 3 18 7 14"/><path d="M21 13v2a3 3 0 0 1-3 3H3"/>',
    close: '<line x1="6" y1="6" x2="18" y2="18"/><line x1="18" y1="6" x2="6" y2="18"/>',
    desktop: '<rect x="3" y="4" width="18" height="12" rx="2"/><line x1="8" y1="20" x2="16" y2="20"/><line x1="12" y1="16" x2="12" y2="20"/>',
    download: '<path d="M12 4v11"/><polyline points="7.5 11 12 15.5 16.5 11"/><line x1="4" y1="19.5" x2="20" y2="19.5"/>',
    upload: '<path d="M12 15.5V4.5"/><polyline points="7.5 9 12 4.5 16.5 9"/><line x1="4" y1="19.5" x2="20" y2="19.5"/>'
  };

  function iconSvg(name, size) {
    var px = size || 18;
    var body = ICONS[name] || ICONS.sliders;
    return (
      '<svg width="' + px + '" height="' + px + '" viewBox="0 0 24 24" fill="none" ' +
      'stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" ' +
      'aria-hidden="true" focusable="false">' + body + '</svg>'
    );
  }

  function escapeHtml(val) {
    return String(val == null ? '' : val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /* ------------------------------------------------------------------------
   * SECTION 3: 9-LANGUAGE CONSUMER DICTIONARY (ZERO JARGON!)
   * ------------------------------------------------------------------------ */
  var FLAG_SVGS = {
    'en-us': '<svg viewBox="0 0 36 24" width="24" height="16" aria-hidden="true" focusable="false"><rect width="36" height="24" fill="#ffffff"/><g fill="#b22234"><rect width="36" height="1.85" y="0"/><rect width="36" height="1.85" y="3.7"/><rect width="36" height="1.85" y="7.4"/><rect width="36" height="1.85" y="11.1"/><rect width="36" height="1.85" y="14.8"/><rect width="36" height="1.85" y="18.5"/><rect width="36" height="1.85" y="22.15"/></g><rect width="15.5" height="12.95" fill="#3c3b6e"/><g fill="#ffffff"><circle cx="3" cy="2.6" r="0.8"/><circle cx="7.6" cy="2.6" r="0.8"/><circle cx="12.2" cy="2.6" r="0.8"/><circle cx="5.3" cy="6.4" r="0.8"/><circle cx="9.9" cy="6.4" r="0.8"/><circle cx="3" cy="10.2" r="0.8"/><circle cx="7.6" cy="10.2" r="0.8"/><circle cx="12.2" cy="10.2" r="0.8"/></g></svg>',
    'x-valdauran': '<svg viewBox="0 0 36 24" width="24" height="16" aria-hidden="true" focusable="false"><rect width="36" height="8" y="0" fill="#1d4f91"/><rect width="36" height="8" y="8" fill="#f0b429"/><rect width="36" height="8" y="16" fill="#b81d2a"/><path d="M14,8.5 H22 V13 C22,15.5 18,17.2 18,17.2 C18,17.2 14,15.5 14,13 Z" fill="#163c70" stroke="#ffffff" stroke-width="0.9"/><polygon points="15,13.2 16.8,10 18,12 19.3,9.8 21,13.2" fill="#ffffff"/></svg>',
    /* Both `fr-ca` (Français (Canada)) and `en-ca` (English (Canada)) share the national Canadian
     * Maple Leaf flag (`-CA` = Canada in BCP-47) alongside explicit language names. */
    'fr-ca': '<svg viewBox="0 0 36 24" width="24" height="16" aria-hidden="true" focusable="false"><rect width="9" height="24" x="0" fill="#d80621"/><rect width="18" height="24" x="9" fill="#ffffff"/><rect width="9" height="24" x="27" fill="#d80621"/><path d="M18,4.5 L19.4,8.2 L21.4,7.5 L20.5,10.6 L23.5,10.2 L22.6,12 L24.2,13.2 L20.4,14.5 L21,16.2 L18.5,15.8 L18.5,19.5 H17.5 V15.8 L15,16.2 L15.6,14.5 L11.8,13.2 L13.4,12 L12.5,10.2 L15.5,10.6 L14.6,7.5 L16.6,8.2 Z" fill="#d80621"/></svg>',
    'en-gb': '<svg viewBox="0 0 36 24" width="24" height="16" aria-hidden="true" focusable="false"><rect width="36" height="24" fill="#012169"/><path d="M0,0 L36,24 M36,0 L0,24" stroke="#ffffff" stroke-width="4.5"/><path d="M0,0 L36,24 M36,0 L0,24" stroke="#c8102e" stroke-width="2.2"/><path d="M18,0 V24 M0,12 H36" stroke="#ffffff" stroke-width="7.5"/><path d="M18,0 V24 M0,12 H36" stroke="#c8102e" stroke-width="4.5"/></svg>',
    'en-ca': '<svg viewBox="0 0 36 24" width="24" height="16" aria-hidden="true" focusable="false"><rect width="9" height="24" x="0" fill="#d80621"/><rect width="18" height="24" x="9" fill="#ffffff"/><rect width="9" height="24" x="27" fill="#d80621"/><path d="M18,4.5 L19.4,8.2 L21.4,7.5 L20.5,10.6 L23.5,10.2 L22.6,12 L24.2,13.2 L20.4,14.5 L21,16.2 L18.5,15.8 L18.5,19.5 H17.5 V15.8 L15,16.2 L15.6,14.5 L11.8,13.2 L13.4,12 L12.5,10.2 L15.5,10.6 L14.6,7.5 L16.6,8.2 Z" fill="#d80621"/></svg>',
    'de': '<svg viewBox="0 0 36 24" width="24" height="16" aria-hidden="true" focusable="false"><rect width="36" height="8" y="0" fill="#111111"/><rect width="36" height="8" y="8" fill="#dd0000"/><rect width="36" height="8" y="16" fill="#ffce00"/></svg>',
    'fr': '<svg viewBox="0 0 36 24" width="24" height="16" aria-hidden="true" focusable="false"><rect width="12" height="24" x="0" fill="#002395"/><rect width="12" height="24" x="12" fill="#ffffff"/><rect width="12" height="24" x="24" fill="#ed2939"/></svg>',
    'cs': '<svg viewBox="0 0 36 24" width="24" height="16" aria-hidden="true" focusable="false"><rect width="36" height="12" y="0" fill="#ffffff"/><rect width="36" height="12" y="12" fill="#d7141a"/><polygon points="0,0 18,12 0,24" fill="#11457e"/></svg>',
    'la': '<svg viewBox="0 0 36 24" width="24" height="16" aria-hidden="true" focusable="false"><rect width="36" height="24" fill="#8b1a20"/><rect x="1.5" y="1.5" width="33" height="21" rx="1" fill="none" stroke="#e5b53a" stroke-width="1.4"/><text x="18" y="15.2" text-anchor="middle" fill="#f7d56e" font-family="Georgia,serif" font-size="8.4" font-weight="700">SPQR</text></svg>'
  };

  var LOCALE_META = [
    { code: 'en-us', label: 'English (US)', sub: 'United States' },
    { code: 'x-valdauran', label: 'Valdauràn', sub: 'Republica de Valdaura' },
    { code: 'fr-ca', label: 'Français (Canada)', sub: 'Québec & Canada' },
    { code: 'en-gb', label: 'English (UK)', sub: 'United Kingdom' },
    { code: 'en-ca', label: 'English (Canada)', sub: 'Canada' },
    { code: 'de', label: 'Deutsch', sub: 'Alpenraum' },
    { code: 'fr', label: 'Français', sub: 'Europe' },
    { code: 'cs', label: 'Čeština', sub: 'Puorta d’Orient' },
    { code: 'la', label: 'Latina (Romana)', sub: 'Petra Alta' }
  ];

  var I18N = {
    'en-us': {
      modalTitle: 'RaggieSoft Settings',
      closeBtn: 'Done',
      savedToast: 'Saved automatically across RaggieSoft on this device.',
      syncedFromLinkToast: 'Preferences applied from your Sync Link.',
      resetConfirm: 'Reset all RaggieSoft preferences to their original defaults?',
      resetDone: 'All preferences have been restored to their defaults.',
      activeBadge: 'Active',
      tabs: {
        general: 'General & Language',
        appearance: 'Appearance & Layout',
        books: 'Book Reader',
        music: 'The Listening Room',
        backstage: 'Backstage & Worlds',
        sync: 'Devices & Backup'
      },
      general: {
        eyebrow: 'Language & Correspondence',
        title: 'English (US) Across RaggieSoft',
        desc: 'All RaggieSoft websites, desktop apps, and direct email correspondence operate in English (US). Readers exploring The Keys to Pieralta can toggle the constructed Valdauràn language directly on Republica de Valdaura and Castèld de Pieralta.',
        motionTitle: 'Animation & Motion Comfort',
        motionDesc: 'Choose gentle instant transitions if screen motion or sliding effects feel uncomfortable.',
        motionAuto: 'Follow Device Motion Setting (Default)',
        motionReduce: 'Prefer Gentle Still Transitions',
        applyAllColorsBtn: 'Match Reading, Music & Backstage to My Overall Brightness Mode'
      },
      appearance: {
        eyebrow: 'Brightness & Top Bar',
        colorTitle: 'Overall Brightness & Contrast',
        colorDesc: 'Controls the default daylight, evening dark, or warm reading-lamp appearance across RaggieSoft websites.',
        colorAuto: 'Match Device (Auto)',
        colorAutoSub: 'Follows your phone or computer day/night schedule.',
        colorLight: 'Daylight',
        colorLightSub: 'Crisp bright surfaces for daytime reading.',
        colorDark: 'Evening Dark',
        colorDarkSub: 'Deep low-glare slate for dim rooms.',
        colorSepia: 'Warm Reading Lamp',
        colorSepiaSub: 'Soft archival paper tone gentle on tired eyes.',
        layoutTitle: 'App Top Bar Style',
        layoutDesc: 'Pick how menus and action buttons appear at the top of RaggieSoft Book Reader, The Listening Room, Backstage, and Launcher.',
        modeClassic: 'Classic Toolbar',
        modeClassicSub: 'Familiar top menus paired with a clean row of icon buttons.',
        modeCompact: 'Compact Bar',
        modeCompactSub: 'Saves vertical space for stories and lyrics with quick search.',
        modeTabs: 'Category Tabs',
        modeTabsSub: 'Groups reading, audio, and view tools under clear tabs.',
        ribbonExpanded: 'Show large labeled buttons inside Category Tabs',
        ribbonMenu: 'Keep classic menu bar visible above Category Tabs'
      },
      books: {
        eyebrow: 'Ocean View Archives & Story Crossroads',
        title: 'RaggieSoft Book Reader',
        desc: 'Tailor novel typography, page turning, and evening comfort across Book Reader.',
        previewLabel: 'Live Reading Preview',
        previewSample: 'Warm afternoon light filtered through the limestone arches of Bennett Hall, casting quiet shadows across the courtyard as a new semester began.',
        fontSize: 'Text Size',
        theme: 'Reading Page Tone',
        fontFamily: 'Typeface',
        lineHeight: 'Line Spacing',
        readingFlow: 'Page Turning Style',
        pageSpread: 'Wide-Screen Book Spread',
        lineFocus: 'Guided Line Focus Strip',
        footerStatus: 'Bottom Progress Counter',
        width: 'Reading Margin Width',
        translation: 'Multilingual Story Phrases',
        launch: 'When Opening Book Reader',
        audioToggle: 'Enable Chapter Background Soundtrack',
        narrativeToggle: 'Allow Chapter-Specific Atmospheric Themes',
        windDownToggle: 'Evening Wind-Down (Warm Night from 7:30 PM to 6:30 AM)',
        offlineCtaToggle: 'Show "Take This Story Offline" Download Prompt'
      },
      music: {
        eyebrow: 'Engine Room Records',
        title: 'The Listening Room',
        desc: 'Choose your favorite music service, sound shaping preset, streaming quality, and studio color palette.',
        dspTitle: 'Favorite Streaming Service',
        qualityTitle: 'Streaming Audio Quality',
        presetTitle: 'Sound Shaping Preset',
        fadeTitle: 'Playlist Song Transitions (Rock Operas Stay Pure Gapless)',
        paletteTitle: 'Listening Room Color Palette',
        colorModeTitle: 'Listening Room Brightness',
        autoplayToggle: 'Autoplay When Opening a Direct Shared Song Link'
      },
      backstage: {
        eyebrow: 'Dossiers & Bonus Archives',
        title: 'RaggieSoft Backstage',
        desc: 'Customize lighting, editorial style, and color tones for behind-the-scenes dossiers and story-arc playlists.',
        schemeTitle: 'Backstage Lighting',
        styleTitle: 'Editorial Visual Style',
        paletteTitle: 'Color Palette'
      },
      sync: {
        eyebrow: 'Automatic & Private',
        autoTitle: 'How Your Settings Stay in Sync (Zero Accounts Needed)',
        autoDesc: 'Within this web browser, every change you make saves automatically across RaggieSoft websites and installed web apps — you never have to copy a file. Use the one-click tools below only when sending your setup to installed desktop apps or a second phone or computer.',
        desktopBtn: 'Apply to Installed Apps on This Computer',
        desktopHint: 'Sends your current settings directly to RaggieSoft apps on this Mac or PC in one click.',
        copyLinkBtn: 'Copy Sync Link for Another Device',
        copyLinkDone: 'Sync Link copied! Open it on your other phone, tablet, or computer.',
        backupTitle: 'Optional Offline Backup File',
        backupDesc: 'If you ever move to a brand-new computer offline, you can optionally save a small personal backup file and restore it anytime.',
        exportBtn: 'Save Backup File',
        importBtn: 'Restore Backup File',
        resetBtn: 'Reset All Preferences to Defaults'
      }
    },
    'x-valdauran': {
      modalTitle: 'Preferèncias RaggieSoft',
      closeBtn: 'Fait',
      savedToast: ' Gardat automaticament tras tot RaggieSoft su cist aparelh.',
      syncedFromLinkToast: 'Preferèncias aplicadas da vòstre ligam de sincronizacion.',
      resetConfirm: 'Tornar totas las preferèncias RaggieSoft a las valors d’origina?',
      resetDone: 'Totas las preferèncias son tornadas a las valors d’origina.',
      activeBadge: 'Actiu',
      tabs: {
        general: 'Lenga & General',
        appearance: 'Aparéncia & Barra',
        books: 'Lector de Libres',
        music: 'Sala d’Escota',
        backstage: 'Backstage & Monds',
        sync: 'Aparelhs & Còpia'
      },
      general: {
        eyebrow: 'Lenga de la Ret',
        title: 'Causissètz Vòstra Lenga',
        desc: 'Vòstra causida es memorizada automaticament tras RaggieSoft Hub, Republica de Valdaura, Castèld de Pieralta, Botiga e Preferèncias — sens cap de compte.',
        motionTitle: 'Confort de Movement',
        motionDesc: 'Causissètz de transicions doças sens movement se las animacions vos gèinan.',
        motionAuto: 'Seguir l’Aparelh (Predefinit)',
        motionReduce: 'Preferir de Transicions Calmas',
        applyAllColorsBtn: 'Aplicar Cista Luminositat ai Libres, Musica & Backstage'
      },
      appearance: {
        eyebrow: 'Luminositat & Barra Superiora',
        colorTitle: 'Luminositat e Contraste',
        colorDesc: 'Regla l’aparéncia de jorn, de nuèit o de lampa cauda tras los sites RaggieSoft.',
        colorAuto: 'Seguir l’Aparelh (Auto)',
        colorAutoSub: 'S’adapta a l’orari jorn/nuèit.',
        colorLight: 'Lutz de Jorn',
        colorLightSub: 'Superfícias claras per legir de jorn.',
        colorDark: 'Nuèit Doça',
        colorDarkSub: 'Ardoisa escura sens esbleugiment.',
        colorSepia: 'Lampa de Lectura',
        colorSepiaSub: 'Ton de papièr caud repausant.',
        layoutTitle: 'Estil de la Barra Superiora',
        layoutDesc: 'Causissètz cossí los menús e botons apareisson amont dins las aplicacions RaggieSoft.',
        modeClassic: 'Barra Classica',
        modeClassicSub: 'Menús familiars amb una linha d’icònas.',
        modeCompact: 'Barra Compacta',
        modeCompactSub: 'Ganha d’espaci vertical amb recèrca rapida.',
        modeTabs: 'Onglets per Categoria',
        modeTabsSub: 'Recampa las aisinas sota d’onglets clars.',
        ribbonExpanded: 'Mostrar de grands botons dins los Onglets',
        ribbonMenu: 'Gardar la barra de menús amont dels Onglets'
      },
      books: {
        eyebrow: 'Ocean View Archives & Story Crossroads',
        title: 'RaggieSoft Book Reader',
        desc: 'Personalizatz la tipografia, lo virar de paginas e lo confort vesperal.',
        previewLabel: 'Apercebut de Lectura en Dirècte',
        previewSample: 'La lutz cauda de l’après-miègjorn filtrava pels arcs de pèira de Pieralta, pausant d’ombras suavas sus la cort.',
        fontSize: 'Talha del Tèxte',
        theme: 'Ton de Pagina',
        fontFamily: 'Polissa de Caractèrs',
        lineHeight: 'Espaçament de Linhas',
        readingFlow: 'Mòde de Lectura',
        pageSpread: 'Dobla Pagina sus Grand Ecran',
        lineFocus: 'Regleta de Lectura Guidada',
        footerStatus: 'Comptador de Bassa Pagina',
        width: 'Largor de Marges',
        translation: 'Frasas Multilingüas dins lo Rècit',
        launch: 'A l’Obertura del Lector',
        audioToggle: 'Activar la Banda Sonora dels Capítols',
        narrativeToggle: 'Autorizar las Ambianças pròprias al Libre',
        windDownToggle: 'Repaus Vesperal (Nuèit Cauda de 19h30 a 06h30)',
        offlineCtaToggle: 'Mostrar la Carta de Lectura Fòra Linha'
      },
      music: {
        eyebrow: 'Engine Room Records',
        title: 'The Listening Room',
        desc: 'Causissètz vòstre servici musical preferit, lo son, la qualitat audio e la paleta.',
        dspTitle: 'Servici Musical Preferit',
        qualityTitle: 'Qualitat Audio en Linha',
        presetTitle: ' Perfil Sonòr',
        fadeTitle: 'Transicions entre Cançons',
        paletteTitle: 'Paleta de Colors',
        colorModeTitle: 'Luminositat de la Sala d’Escota',
        autoplayToggle: 'Lectura Automatica suls Ligams Dirèctes de Cançons'
      },
      backstage: {
        eyebrow: 'Archius & Coulissas',
        title: 'RaggieSoft Backstage',
        desc: 'Reglatz la lutz, l’estil editorial e la paleta dels dossièrs.',
        schemeTitle: 'Eclairatge Backstage',
        styleTitle: 'Estil Editorial',
        paletteTitle: 'Paleta de Colors'
      },
      sync: {
        eyebrow: 'Automatic & Privat',
        autoTitle: 'Sincronizacion Automatica (Sens Cap de Compte)',
        autoDesc: 'Dins cist navigador, cada cambiament es gardat automaticament tras los sites e aplicacions RaggieSoft — cal jamai copiar cap de fichièr.',
        desktopBtn: 'Aplicar a las Aplicacions d’Aquest Ordinator',
        desktopHint: 'Manda vòstras preferèncias en un clic a las aplicacions Mac o Windows.',
        copyLinkBtn: 'Copiar un Ligam per un Autre Aparelh',
        copyLinkDone: 'Ligam copiat! Dobrissètz-lo sus vòstre autre telefòn o ordinator.',
        backupTitle: 'Fichièr de Salvagarda Fòra Linha (Opcional)',
        backupDesc: 'Gardatz se volètz un pichon fichièr de salvagarda personal.',
        exportBtn: 'Gardar un Fichièr de Salvagarda',
        importBtn: 'Restaurar una Salvagarda',
        resetBtn: 'Tornar Tot a las Valors Predefinidas'
      }
    },
    'fr-ca': {
      modalTitle: 'Paramètres RaggieSoft',
      closeBtn: 'Terminé',
      savedToast: 'Enregistré automatiquement sur tout RaggieSoft sur cet appareil.',
      syncedFromLinkToast: 'Préférences appliquées depuis votre lien de synchronisation.',
      resetConfirm: 'Réinitialiser toutes les préférences RaggieSoft aux valeurs par défaut?',
      resetDone: 'Toutes les préférences ont été rétablies.',
      activeBadge: 'Actif',
      tabs: {
        general: 'Langue et général',
        appearance: 'Apparence et barre',
        books: 'Lecteur de livres',
        music: 'Salle d’écoute',
        backstage: 'Backstage et mondes',
        sync: 'Appareils et sauvegarde'
      },
      general: {
        eyebrow: 'Langue sur tout le réseau',
        title: 'Choisissez votre langue',
        desc: 'Votre choix est mémorisé automatiquement sur RaggieSoft Hub, Republica de Valdaura, Castèld de Pieralta, la Boutique et les Paramètres — aucun compte requis.',
        motionTitle: 'Confort visuel et animations',
        motionDesc: 'Choisissez des transitions calmes si les mouvements à l’écran vous incommodent.',
        motionAuto: 'Suivre le réglage de l’appareil (Défaut)',
        motionReduce: 'Préférer des transitions sans mouvement',
        applyAllColorsBtn: 'Appliquer cette luminosité aux livres, à la musique et à Backstage'
      },
      appearance: {
        eyebrow: 'Luminosité et barre supérieure',
        colorTitle: 'Luminosité et contraste',
        colorDesc: 'Définit l’éclairage de jour, le mode sombre ou la lampe chaude sur les sites RaggieSoft.',
        colorAuto: 'Suivre l’appareil (Auto)',
        colorAutoSub: 'Suit l’horaire jour et nuit de votre appareil.',
        colorLight: 'Lumière du jour',
        colorLightSub: 'Surfaces claires et nettes.',
        colorDark: 'Mode sombre',
        colorDarkSub: 'Ardoise reposante pour la soirée.',
        colorSepia: 'Lampe de lecture chaude',
        colorSepiaSub: 'Teinte papier doux pour reposer les yeux.',
        layoutTitle: 'Disposition de la barre supérieure',
        layoutDesc: 'Choisissez comment les menus et boutons s’affichent en haut des applications RaggieSoft.',
        modeClassic: 'Barre classique',
        modeClassicSub: 'Menus familiers et rangée de boutons.',
        modeCompact: 'Barre compacte',
        modeCompactSub: 'Libère de l’espace avec recherche rapide.',
        modeTabs: 'Onglets par catégorie',
        modeTabsSub: 'Regroupe les outils sous des onglets clairs.',
        ribbonExpanded: 'Afficher de grands boutons illustrés dans les onglets',
        ribbonMenu: 'Garder la barre de menus visible au-dessus des onglets'
      },
      books: {
        eyebrow: 'Ocean View Archives et Story Crossroads',
        title: 'RaggieSoft Book Reader',
        desc: 'Ajustez la police, la taille du texte, le mode pages et le confort du soir.',
        previewLabel: 'Aperçu de lecture en direct',
        previewSample: 'La lumière dorée de l’après-midi traversait les arches de pierre de Bennett Hall, dessinant des ombres paisibles sur la cour.',
        fontSize: 'Taille du texte',
        theme: 'Teinte des pages',
        fontFamily: 'Police d’écriture',
        lineHeight: 'Interligne',
        readingFlow: 'Mode de lecture',
        pageSpread: 'Double page sur grand écran',
        lineFocus: 'Bande de lecture guidée',
        footerStatus: 'Compteur en bas de page',
        width: 'Largeur de page',
        translation: 'Phrases en langue étrangère',
        launch: 'À l’ouverture de l’application',
        audioToggle: 'Activer l’ambiance sonore des chapitres',
        narrativeToggle: 'Autoriser les thèmes visuels propres aux romans',
        windDownToggle: 'Détente du soir (Nuit chaude de 19 h 30 à 6 h 30)',
        offlineCtaToggle: 'Afficher la carte de téléchargement hors ligne'
      },
      music: {
        eyebrow: 'Engine Room Records',
        title: 'The Listening Room',
        desc: 'Choisissez votre service musical préféré, le profil sonore, la qualité audio et la palette.',
        dspTitle: 'Service d’écoute préféré',
        qualityTitle: 'Qualité audio en continu',
        presetTitle: 'Profil sonore',
        fadeTitle: 'Transitions entre chansons',
        paletteTitle: 'Palette de couleurs',
        colorModeTitle: 'Luminosité de la Salle d’écoute',
        autoplayToggle: 'Lecture automatique sur les liens directs de chansons'
      },
      backstage: {
        eyebrow: 'Dossiers et coulisses',
        title: 'RaggieSoft Backstage',
        desc: 'Personnalisez l’éclairage, le style éditorial et les couleurs des dossiers.',
        schemeTitle: 'Éclairage Backstage',
        styleTitle: 'Style visuel',
        paletteTitle: 'Palette de couleurs'
      },
      sync: {
        eyebrow: 'Automatique et privé',
        autoTitle: 'Synchronisation automatique (sans compte)',
        autoDesc: 'Dans ce navigateur, vos choix sont mémorisés automatiquement sur tous les sites et applications Web RaggieSoft — aucun fichier à copier.',
        desktopBtn: 'Appliquer aux applications installées sur cet ordinateur',
        desktopHint: 'Transmet vos réglages en un clic aux applications Mac ou Windows sur cet appareil.',
        copyLinkBtn: 'Copier un lien de synchronisation pour un autre appareil',
        copyLinkDone: 'Lien copié! Ouvrez-le sur votre autre téléphone, tablette ou ordinateur.',
        backupTitle: 'Fichier de sauvegarde hors ligne (facultatif)',
        backupDesc: 'Conservez si vous le souhaitez une copie de sauvegarde personnelle.',
        exportBtn: 'Enregistrer un fichier de sauvegarde',
        importBtn: 'Restaurer une sauvegarde',
        resetBtn: 'Rétablir tous les réglages par défaut'
      }
    }
  };

  /* Share base English / French templates cleanly and customize regional titles */
  I18N['en-gb'] = Object.assign({}, I18N['en-us'], {
    appearance: Object.assign({}, I18N['en-us'].appearance, {
      colorTitle: 'Overall Brightness & Colour Contrast'
    }),
    music: Object.assign({}, I18N['en-us'].music, {
      dspTitle: 'Favourite Streaming Service',
      paletteTitle: 'Listening Room Colour Palette'
    }),
    backstage: Object.assign({}, I18N['en-us'].backstage, {
      paletteTitle: 'Colour Palette'
    })
  });
  I18N['en-ca'] = Object.assign({}, I18N['en-gb']);
  I18N['fr'] = Object.assign({}, I18N['fr-ca']);

  I18N['de'] = {
    modalTitle: 'RaggieSoft Einstellungen',
    closeBtn: 'Fertig',
    savedToast: 'Automatisch für ganz RaggieSoft auf diesem Gerät gespeichert.',
    syncedFromLinkToast: 'Einstellungen über Ihren Synchronisations-Link übernommen.',
    resetConfirm: 'Alle RaggieSoft-Einstellungen auf die ursprünglichen Standardwerte zurücksetzen?',
    resetDone: 'Alle Einstellungen wurden auf die Standardwerte zurückgesetzt.',
    activeBadge: 'Aktiv',
    tabs: {
      general: 'Sprache & Allgemein',
      appearance: 'Darstellung & Leiste',
      books: 'Book Reader',
      music: 'The Listening Room',
      backstage: 'Backstage & Welten',
      sync: 'Geräte & Sicherung'
    },
    general: {
      eyebrow: 'Netzwerkweite Sprache',
      title: 'Sprache auswählen',
      desc: 'Ihre Auswahl wird automatisch auf RaggieSoft Hub, Republica de Valdaura, Castèld de Pieralta, Store und Einstellungen gespeichert — ganz ohne Konto.',
      motionTitle: 'Bewegung & Animationen',
      motionDesc: 'Wählen Sie sanfte Übergänge ohne Bewegung, wenn Bildschirmanimationen unangenehm wirken.',
      motionAuto: 'Geräteeinstellung folgen (Standard)',
      motionReduce: 'Ruhige Übergänge ohne Bewegung bevorzugen',
      applyAllColorsBtn: 'Helligkeitsmodus auf Bücher, Musik & Backstage übertragen'
    },
    appearance: {
      eyebrow: 'Helligkeit & obere Leiste',
      colorTitle: 'Helligkeit & Kontrast',
      colorDesc: 'Steuert die Tageslicht-, Abend- oder warme Leselampen-Darstellung auf den RaggieSoft-Websites.',
      colorAuto: 'Gerät folgen (Auto)',
      colorAutoSub: 'Folgt dem Tag-/Nachtrhythmus Ihres Geräts.',
      colorLight: 'Tageslicht',
      colorLightSub: 'Klare helle Oberflächen für das Lesen am Tag.',
      colorDark: 'Abenddunkel',
      colorDarkSub: 'Blendfreies dunkles Schiefergrau für ruhige Räume.',
      colorSepia: 'Warme Leselampe',
      colorSepiaSub: 'Sanfter Papierton zur Entlastung müder Augen.',
      layoutTitle: 'Stil der oberen Anwendungsleiste',
      layoutDesc: 'Wählen Sie, wie Menüs und Schaltflächen oben in Book Reader, The Listening Room, Backstage und Launcher erscheinen.',
      modeClassic: 'Klassische Symbolleiste',
      modeClassicSub: 'Vertraute Menüs oben mit einer klaren Symbolreihe.',
      modeCompact: 'Kompakte Leiste',
      modeCompactSub: 'Spart Platz für Geschichten und Liedtexte mit Schnellsuche.',
      modeTabs: 'Kategorie-Registerkarten',
      modeTabsSub: 'Ordnet Lese-, Audio- und Ansichtswerkzeuge unter klaren Registern.',
      ribbonExpanded: 'Große beschriftete Schaltflächen in den Registerkarten zeigen',
      ribbonMenu: 'Klassische Menüleiste über den Registerkarten sichtbar halten'
    },
    books: {
      eyebrow: 'Ocean View Archives & Story Crossroads',
      title: 'RaggieSoft Book Reader',
      desc: 'Passen Sie Romanschrift, Umblättern und Abendkomfort im Book Reader an.',
      previewLabel: 'Live-Lesevorschau',
      previewSample: 'Warmes Nachmittagslicht fiel durch die Kalksteinbögen von Bennett Hall und zeichnete ruhige Schatten über den Innenhof.',
      fontSize: 'Textgröße',
      theme: 'Seitenfarbton',
      fontFamily: 'Schriftart',
      lineHeight: 'Zeilenabstand',
      readingFlow: 'Blättermodus',
      pageSpread: 'Doppelseite auf breiten Bildschirmen',
      lineFocus: 'Lesefokus-Streifen',
      footerStatus: 'Fortschrittsanzeige unten',
      width: 'Seitenrandbreite',
      translation: 'Mehrsprachige Romanpassagen',
      launch: 'Beim Öffnen des Book Readers',
      audioToggle: 'Kapitel-Hintergrundmusik aktivieren',
      narrativeToggle: 'Kapitelspezifische Stimmungsfarben erlauben',
      windDownToggle: 'Abendruhe (Warmes Nachtlicht von 19:30 bis 06:30 Uhr)',
      offlineCtaToggle: 'Hinweis „Geschichte offline speichern“ anzeigen'
    },
    music: {
      eyebrow: 'Engine Room Records',
      title: 'The Listening Room',
      desc: 'Wählen Sie Ihren bevorzugten Musikdienst, das Klangprofil, die Audioqualität und die Farbpalette.',
      dspTitle: 'Bevorzugter Musikdienst',
      qualityTitle: 'Audio-Streaming-Qualität',
      presetTitle: 'Klangprofil',
      fadeTitle: 'Liedübergänge in Wiedergabelisten (Rockopern bleiben lückenlos)',
      paletteTitle: 'Farbpalette für The Listening Room',
      colorModeTitle: 'Helligkeit in The Listening Room',
      autoplayToggle: 'Direkt geteilte Lied-Links automatisch abspielen'
    },
    backstage: {
      eyebrow: 'Dossiers & Bonusarchive',
      title: 'RaggieSoft Backstage',
      desc: 'Passen Sie Beleuchtung, Stil und Farbpalette für Hintergrunddossiers und Handlungsbögen an.',
      schemeTitle: 'Backstage-Beleuchtung',
      styleTitle: 'Redaktioneller Stil',
      paletteTitle: 'Farbpalette'
    },
    sync: {
      eyebrow: 'Automatisch & privat',
      autoTitle: 'Automatische Synchronisation (Ohne Konto)',
      autoDesc: 'In diesem Browser wird jede Änderung automatisch über alle RaggieSoft-Websites und Web-Apps gespeichert — ganz ohne Dateikopie.',
      desktopBtn: 'Auf installierte Apps auf diesem Computer anwenden',
      desktopHint: 'Überträgt Ihre aktuellen Einstellungen mit einem Klick an installierte Mac- oder PC-Apps.',
      copyLinkBtn: 'Sync-Link für ein weiteres Gerät kopieren',
      copyLinkDone: 'Sync-Link kopiert! Öffnen Sie ihn auf Ihrem anderen Smartphone, Tablet oder Computer.',
      backupTitle: 'Optionale Offline-Sicherungsdatei',
      backupDesc: 'Für einen neuen Offline-Computer können Sie bei Bedarf eine kleine persönliche Sicherungsdatei speichern und jederzeit laden.',
      exportBtn: 'Sicherungsdatei speichern',
      importBtn: 'Sicherungsdatei laden',
      resetBtn: 'Alle Einstellungen zurücksetzen'
    }
  };

  I18N['cs'] = {
    modalTitle: 'Nastavení RaggieSoft',
    closeBtn: 'Hotovo',
    savedToast: 'Automaticky uloženo napříč sítí RaggieSoft na tomto zařízení.',
    syncedFromLinkToast: 'Nastavení byla použita z vašeho odkazu.',
    resetConfirm: 'Obnovit všechna nastavení RaggieSoft na původní výchozí hodnoty?',
    resetDone: 'Všechna nastavení byla obnovena na výchozí hodnoty.',
    activeBadge: 'Aktivní',
    tabs: {
      general: 'Jazyk a obecné',
      appearance: 'Vzhled a lišta',
      books: 'Čtečka knih',
      music: 'Poslechová místnost',
      backstage: 'Backstage a světy',
      sync: 'Zařízení a záloha'
    },
    general: {
      eyebrow: 'Jazyk celé sítě',
      title: 'Vyberte si jazyk',
      desc: 'Vaše volba se automaticky zapamatuje napříč portály RaggieSoft Hub, Republica de Valdaura, Castèld de Pieralta, Obchod a Nastavení — bez nutnosti účtu.',
      motionTitle: 'Pohyb a animace',
      motionDesc: 'Zvolte klidné přechody bez pohybu, pokud vám posuvné animace nejsou příjemné.',
      motionAuto: 'Podle nastavení zařízení (Výchozí)',
      motionReduce: 'Upřednostnit klidné přechody bez pohybu',
      applyAllColorsBtn: 'Sjednotit tento jas pro knihy, hudbu i Backstage'
    },
    appearance: {
      eyebrow: 'Jas a horní lišta',
      colorTitle: 'Celkový jas a kontrast',
      colorDesc: 'Nastavuje denní, večerní tmavý nebo teplý papírový vzhled na webech RaggieSoft.',
      colorAuto: 'Podle zařízení (Auto)',
      colorAutoSub: 'Sleduje denní a noční režim telefonu či počítače.',
      colorLight: 'Denní světlo',
      colorLightSub: 'Jasné a čitelné plochy pro denní čtení.',
      colorDark: 'Večerní tmavý',
      colorDarkSub: 'Klidný tmavý odstín bez oslnění.',
      colorSepia: 'Teplá čtecí lampa',
      colorSepiaSub: 'Jemný tón archivního papíru šetrný k očím.',
      layoutTitle: 'Styl horní lišty aplikací',
      layoutDesc: 'Zvolte, jak se budou v horní části aplikací zobrazovat nabídky a tlačítka.',
      modeClassic: 'Klasická lišta',
      modeClassicSub: 'Přehledné horní nabídky s řadou ikon.',
      modeCompact: 'Kompaktní lišta',
      modeCompactSub: 'Šetří místo pro příběhy a texty s rychlým hledáním.',
      modeTabs: 'Karty kategorií',
      modeTabsSub: 'Seskupuje nástroje čtení, zvuku a vzhledu do karet.',
      ribbonExpanded: 'Zobrazovat velká popsaná tlačítka na kartách kategorií',
      ribbonMenu: 'Ponechat klasickou lištu nabídek nad kartami kategorií'
    },
    books: {
      eyebrow: 'Ocean View Archives a Story Crossroads',
      title: 'RaggieSoft Book Reader',
      desc: 'Přizpůsobte si písmo románů, otáčení stránek a večerní pohodlí ve čtečce knih.',
      previewLabel: 'Živý náhled čtení',
      previewSample: 'Teplé odpolední světlo pronikalo vápencovými oblouky Bennett Hall a vrhalo tiché stíny na nádvoří.',
      fontSize: 'Velikost písma',
      theme: 'Odstín stránky',
      fontFamily: 'Rodina písma',
      lineHeight: 'Řádkování',
      readingFlow: 'Styl otáčení stránek',
      pageSpread: 'Dvojstrana na širokých obrazovkách',
      lineFocus: 'Vodicí pás pro soustředěné čtení',
      footerStatus: 'Spodní ukazatel postupu',
      width: 'Šířka okrajů stránky',
      translation: 'Vícejazyčné věty v příběhu',
      launch: 'Při otevření čtečky knih',
      audioToggle: 'Povolit hudební podkres kapitol',
      narrativeToggle: 'Povolit atmosférické motivy jednotlivých kapitol',
      windDownToggle: 'Večerní zklidnění (Teplá noc od 19:30 do 6:30)',
      offlineCtaToggle: 'Zobrazovat výzvu ke stažení příběhu offline'
    },
    music: {
      eyebrow: 'Engine Room Records',
      title: 'The Listening Room',
      desc: 'Vyberte si oblíbenou hudební službu, zvukový profil, kvalitu poslechu a barevnou paletu.',
      dspTitle: 'Oblíbená streamovací služba',
      qualityTitle: 'Kvalita streamovaného zvuku',
      presetTitle: 'Zvukový profil',
      fadeTitle: 'Přechody mezi skladbami (rockové opery zůstávají bez mezer)',
      paletteTitle: 'Barevná paleta Poslechové místnosti',
      colorModeTitle: 'Jas Poslechové místnosti',
      autoplayToggle: 'Automaticky přehrát při otevření přímého odkazu na skladbu'
    },
    backstage: {
      eyebrow: 'Spisy a bonusové archivy',
      title: 'RaggieSoft Backstage',
      desc: 'Upravte osvětlení, redakční styl a barvy zákulisních spisů a příběhových oblouků.',
      schemeTitle: 'Osvětlení Backstage',
      styleTitle: 'Redakční vizuální styl',
      paletteTitle: 'Barevná paleta'
    },
    sync: {
      eyebrow: 'Automaticky a soukromě',
      autoTitle: 'Automatická synchronizace (bez účtu)',
      autoDesc: 'V tomto prohlížeči se každá změna ukládá automaticky napříč weby a aplikacemi RaggieSoft — nemusíte kopírovat žádný soubor.',
      desktopBtn: 'Použít v nainstalovaných aplikacích na tomto počítači',
      desktopHint: 'Jedním kliknutím odešle nastavení do aplikací RaggieSoft na tomto Macu nebo PC.',
      copyLinkBtn: 'Zkopírovat odkaz pro jiné zařízení',
      copyLinkDone: 'Odkaz zkopírován! Otevřete jej na svém druhém telefonu, tabletu nebo počítači.',
      backupTitle: 'Volitelný záložní soubor offline',
      backupDesc: 'Pro přenos na nový offline počítač si můžete volitelně uložit malý záložní soubor a kdykoli jej obnovit.',
      exportBtn: 'Uložit záložní soubor',
      importBtn: 'Obnovit ze zálohy',
      resetBtn: 'Obnovit výchozí nastavení'
    }
  };

  I18N['la'] = {
    modalTitle: 'Temperamenta RaggieSoft',
    closeBtn: 'Factum',
    savedToast: 'Sponte servatum per omnia RaggieSoft in hoc instrumento.',
    syncedFromLinkToast: 'Temperamenta ex nexu tuo recepta sunt.',
    resetConfirm: 'Omnia temperamenta RaggieSoft ad formam pristinam revocare vis?',
    resetDone: 'Omnia temperamenta ad formam pristinam restituta sunt.',
    activeBadge: 'Electum',
    tabs: {
      general: 'Lingua & Communia',
      appearance: 'Species & Regula',
      books: 'Lector Librorum',
      music: 'Conclave Auditionis',
      backstage: 'Tabularium & Mundi',
      sync: 'Instrumenta & Tutela'
    },
    general: {
      eyebrow: 'Lingua Totius Retis',
      title: 'Elige Linguam Tuam',
      desc: 'Electio tua sponte memoria tenetur per RaggieSoft Hub, Republicam Valdaurae, Castellum Petra Alta, Tabernam et Temperamenta — sine ratione.',
      motionTitle: 'Quietus Motus Oculorum',
      motionDesc: 'Elige transitus placidos sine motu si imagines mobiles oculos fatigant.',
      motionAuto: 'Sequere Modum Instrumenti (Solitum)',
      motionReduce: 'Praefer Transitus Quiete Stantes',
      applyAllColorsBtn: 'Adhibe Hanc Lucem ad Libros, Musicam & Backstage'
    },
    appearance: {
      eyebrow: 'Lumen & Regula Superior',
      colorTitle: 'Lumen & Contentio Colorum',
      colorDesc: 'Temperat speciem diurnam, nocturnam aut lucernae calidae per sedes RaggieSoft.',
      colorAuto: 'Sequere Instrumentum (Sponte)',
      colorAutoSub: 'Sequitur horas diei ac noctis.',
      colorLight: 'Lux Diurna',
      colorLightSub: 'Tabulae clarae ad legendum interdiu.',
      colorDark: 'Nox Placida',
      colorDarkSub: 'Color obscurus oculis lenis.',
      colorSepia: 'Lucerna Lectionis',
      colorSepiaSub: 'Color chartae antiquae oculis gratus.',
      layoutTitle: 'Genus Regulae Superioris',
      layoutDesc: 'Elige quomodo indices et tesserae in summo appareant.',
      modeClassic: 'Regula Classica',
      modeClassicSub: 'Indices consueti cum ordine signorum.',
      modeCompact: 'Regula Brevis',
      modeCompactSub: 'Spatium fabulis servat cum inquisitione celeri.',
      modeTabs: 'Ordines Generum',
      modeTabsSub: 'Instrumenta sub ordinibus dilucidis colligit.',
      ribbonExpanded: 'Ostende tesseras maiores inscriptas intra ordines',
      ribbonMenu: 'Serva indicem classicum supra ordines'
    },
    books: {
      eyebrow: 'Ocean View Archives & Story Crossroads',
      title: 'RaggieSoft Book Reader',
      desc: 'Constitue litteras, modum vertendi paginas et quietem vespertinam.',
      previewLabel: 'Specimen Lectionis Vivum',
      previewSample: 'Lux pomeridiana tepida per arcus lapideos aulae Bennett manabat, umbras quietas in atrium mittens.',
      fontSize: 'Magnitudo Litterarum',
      theme: 'Color Paginae',
      fontFamily: 'Forma Litterarum',
      lineHeight: 'Intervallum Versuum',
      readingFlow: 'Modus Vertendi Paginas',
      pageSpread: 'Pagina Duplex in Amplo Albo',
      lineFocus: 'Fascia Lectionis Ductae',
      footerStatus: 'Index Progressus Inferior',
      width: 'Latitudo Marginum',
      translation: 'Sententiae Multilingues in Fabula',
      launch: 'Cum Lector Aperitur',
      audioToggle: 'Sine Concentu Musico Capitum',
      narrativeToggle: 'Sine Coloribus Propriis Singulorum Librorum',
      windDownToggle: 'Quies Vespertina (Nox Calida ab 19:30 ad 06:30)',
      offlineCtaToggle: 'Ostende Monitum Servandi Sine Nexu'
    },
    music: {
      eyebrow: 'Engine Room Records',
      title: 'The Listening Room',
      desc: 'Elige ministerium musicum dilectum, habitum soni, gradum auditionis et colores.',
      dspTitle: 'Ministerium Musicum Dilectum',
      qualityTitle: 'Gradus Soni Fluentis',
      presetTitle: 'Habitus Soni',
      fadeTitle: 'Transitus Inter Carmina',
      paletteTitle: 'Colores Conclavis Auditionis',
      colorModeTitle: 'Lumen Conclavis Auditionis',
      autoplayToggle: 'Sponte Canere Cum Vinculum Directum Aperitur'
    },
    backstage: {
      eyebrow: 'Commentarii & Tabularia',
      title: 'RaggieSoft Backstage',
      desc: 'Tempera lumen, genus editionis et colores tabularum.',
      schemeTitle: 'Lumen Backstage',
      styleTitle: 'Genus Editionis',
      paletteTitle: 'Ratio Colorum'
    },
    sync: {
      eyebrow: 'Sponte & Secreto',
      autoTitle: 'Concordia Spontanea (Sine Ratione)',
      autoDesc: 'In hoc navigatro omnis mutatio sponte per omnes sedes RaggieSoft servatur — nullus fasciculus manu transferendus est.',
      desktopBtn: 'Adhibe ad Programmata Huius Computatri',
      desktopHint: 'Uno ictu temperamenta ad programmata Mac vel Windows transmittit.',
      copyLinkBtn: 'Exscribe Nexum ad Aliud Instrumentum',
      copyLinkDone: 'Nexus exscriptus! Aperi eum in altero telephono vel computatro.',
      backupTitle: 'Fasciculus Tutelae Sine Nexu (Voluntarius)',
      backupDesc: 'Si vis, parvum fasciculum tutelae servare et quovis tempore restituere potes.',
      exportBtn: 'Serva Fasciculum Tutelae',
      importBtn: 'Restitue Fasciculum Tutelae',
      resetBtn: 'Revoca Omnia ad Pristinum'
    }
  };

  /**
   * 9-Language Lookup Table for `<select>` `<option>` labels, country subtitles,
   * palette names, and accessible button labels inside `<rs-settings-panel>`.
   */
  var OPTION_PHRASES_I18N = {
    'x-valdauran': {
      'United States': 'Estats Units', 'United Kingdom': 'Reialme Unit', 'Europe': 'Euròpa',
      'Decrease text size': 'Reduire la talha del tèxte', 'Increase text size': 'Aumentar la talha del tèxte', 'Sync Link': 'Ligam de sincronizacion',
      'Auto (Match Device)': 'Auto (Seguir l’aparelh)', 'Adaptive Warm Sepia': 'Sèpia caud adaptatiu',
      'Crisp Light': 'Clar net', 'Classic Sepia': 'Sèpia classic', 'True Dark': 'Escur prigond', 'Warm Night': 'Nuèit cauda',
      'Default Clean Sans': 'Sans neta predefinida', 'Georgia (Book Serif)': 'Georgia (Serif de libre)',
      'Lora (Classic Literary)': 'Lora (Literari classic)', 'Inter (Modern Sans)': 'Inter (Sans modèrna)',
      'Compact (1.4)': 'Compacte (1.4)', 'Normal (1.6)': 'Normal (1.6)', 'Relaxed (1.8)': 'Aerat (1.8)', 'Spacious (2.0)': 'Espaciós (2.0)',
      'Book Pages (Arrow Keys, Swipe, or Tap)': 'Paginas de libre (fletchas o glissar)',
      'Continuous Vertical Scroll': 'Desfilament vertical continú',
      'Two Pages Side by Side on Wide Screens': 'Doas paginas còsta a còsta sus grand ecran',
      'Single Centered Page': 'Una sola pagina centrada',
      'Off (Default)': 'Desactivat (Predefinit)', 'Focused Band (1–2 Lines)': 'Banda fina (1–2 linhas)', 'Paragraph Band (3–5 Lines)': 'Banda larga (3–5 linhas)',
      'Page Numbers & Percent': 'Numèros de pagina e percentatge', 'Estimated Time Left in Chapter & Book': 'Temps restant estimat', 'Minimal Quiet Percent': 'Percentatge discret',
      'Standard Book Margin': 'Marge de libre classic', 'Wide Reading Margin': 'Marge larg', 'Full Window Width': 'Largor completa',
      'Original Phrase (Tap to Translate)': 'Frasa originala (tocar per traduire)', 'Translated Phrase (Tap for Original)': 'Frasa traducha (tocar per l’original)',
      'Open Library Shelf': 'Dobrir l’estancièr', 'Resume Last Read Chapter': 'Reprendre lo darrièr capítol legit',
      'Match Device (Auto)': 'Seguir l’aparelh (Auto)', 'Always Light Mode': 'Totjorn mòde clar', 'Always Dark Mode': 'Totjorn mòde escur',
      'Auto Smart Quality (High Quality on Wi-Fi)': 'Qualitat intelligenta (nauta en Wi-Fi)', 'Always High Quality (320 kbps)': 'Totjorn nauta qualitat (320 kbps)', 'Data Saver (128 kbps)': 'Economia de donadas (128 kbps)',
      'Studio Original': 'Estúdio original', 'Warm Vinyl': 'Vinil caud', 'Clear Vocals': 'Voses claras', 'Late-Night Soft': 'Doçor de nuèit',
      'Off (Pure Gapless)': 'Desactivat (sens pausa)', 'Gentle (2 Seconds)': 'Doç (2 segondas)', 'Smooth (4 Seconds)': 'Fluid (4 segondas)', 'Radio Blend (6 Seconds)': 'Fondu ràdio (6 segondas)',
      'Light': 'Clar', 'Dark': 'Escur',
      'Default — Crisp Archival': 'Predefinit — Archiu net', 'Expressive Playbill': 'Programa de scèna', 'Screening Room': 'Sala de projeccion', 'Warm Reading Lamp': 'Lampa cauda', 'Editorial Press': 'Edicion de premsa',
      'Slate & Crimson': 'Ardoisa e cremesin', 'Ivory & Charcoal': 'Evòri e carbon', 'Botanical Stone': 'Pèira botanica', 'Theatrical Noir': 'Negre de teatre'
    },
    'fr-ca': {
      'United States': 'États-Unis', 'United Kingdom': 'Royaume-Uni', 'Europe': 'Europe',
      'Decrease text size': 'Réduire la taille du texte', 'Increase text size': 'Augmenter la taille du texte', 'Sync Link': 'Lien de synchronisation',
      'Auto (Match Device)': 'Auto (suivre l’appareil)', 'Adaptive Warm Sepia': 'Sépia chaud adaptatif',
      'Crisp Light': 'Clair net', 'Classic Sepia': 'Sépia classique', 'True Dark': 'Sombre profond', 'Warm Night': 'Nuit chaude',
      'Default Clean Sans': 'Sans-empattement nette (défaut)', 'Georgia (Book Serif)': 'Georgia (sérif de livre)',
      'Lora (Classic Literary)': 'Lora (littéraire classique)', 'Inter (Modern Sans)': 'Inter (sans moderne)',
      'Compact (1.4)': 'Compact (1,4)', 'Normal (1.6)': 'Normal (1,6)', 'Relaxed (1.8)': 'Aéré (1,8)', 'Spacious (2.0)': 'Spacieux (2,0)',
      'Book Pages (Arrow Keys, Swipe, or Tap)': 'Pages de livre (flèches, glisser ou toucher)',
      'Continuous Vertical Scroll': 'Défilement vertical continu',
      'Two Pages Side by Side on Wide Screens': 'Deux pages côte à côte sur grand écran',
      'Single Centered Page': 'Une seule page centrée',
      'Off (Default)': 'Désactivé (défaut)', 'Focused Band (1–2 Lines)': 'Bande étroite (1–2 lignes)', 'Paragraph Band (3–5 Lines)': 'Bande paragraphe (3–5 lignes)',
      'Page Numbers & Percent': 'Numéros de page et pourcentage', 'Estimated Time Left in Chapter & Book': 'Temps de lecture restant estimé', 'Minimal Quiet Percent': 'Pourcentage discret',
      'Standard Book Margin': 'Marge de livre standard', 'Wide Reading Margin': 'Marge large', 'Full Window Width': 'Pleine largeur',
      'Original Phrase (Tap to Translate)': 'Phrase originale (toucher pour traduire)', 'Translated Phrase (Tap for Original)': 'Phrase traduite (toucher pour l’original)',
      'Open Library Shelf': 'Ouvrir les rayons de la bibliothèque', 'Resume Last Read Chapter': 'Reprendre le dernier chapitre lu',
      'Match Device (Auto)': 'Suivre l’appareil (Auto)', 'Always Light Mode': 'Toujours clair', 'Always Dark Mode': 'Toujours sombre',
      'Auto Smart Quality (High Quality on Wi-Fi)': 'Qualité intelligente (haute sur Wi-Fi)', 'Always High Quality (320 kbps)': 'Toujours haute qualité (320 kb/s)', 'Data Saver (128 kbps)': 'Économie de données (128 kb/s)',
      'Studio Original': 'Studio original', 'Warm Vinyl': 'Vinyle chaleureux', 'Clear Vocals': 'Voix claires', 'Late-Night Soft': 'Douceur nocturne',
      'Off (Pure Gapless)': 'Désactivé (sans coupure)', 'Gentle (2 Seconds)': 'Doux (2 secondes)', 'Smooth (4 Seconds)': 'Fluide (4 secondes)', 'Radio Blend (6 Seconds)': 'Fondu radio (6 secondes)',
      'Light': 'Clair', 'Dark': 'Sombre',
      'Default — Crisp Archival': 'Défaut — Archive nette', 'Expressive Playbill': 'Programme de scène', 'Screening Room': 'Salle de projection', 'Warm Reading Lamp': 'Lampe de lecture', 'Editorial Press': 'Presse éditoriale',
      'Slate & Crimson': 'Ardoise et cramoisi', 'Ivory & Charcoal': 'Ivoire et fusain', 'Botanical Stone': 'Pierre botanique', 'Theatrical Noir': 'Noir théâtral'
    },
    'de': {
      'United States': 'Vereinigte Staaten', 'United Kingdom': 'Vereinigtes Königreich', 'Canada': 'Kanada', 'Europe': 'Europa',
      'Decrease text size': 'Text verkleinern', 'Increase text size': 'Text vergrößern', 'Sync Link': 'Synchronisations-Link',
      'Auto (Match Device)': 'Auto (Gerät folgen)', 'Adaptive Warm Sepia': 'Adaptives warmes Sepia',
      'Crisp Light': 'Klares Hell', 'Classic Sepia': 'Klassisches Sepia', 'True Dark': 'Tiefes Dunkel', 'Warm Night': 'Warme Nacht',
      'Default Clean Sans': 'Klare Standard-Sans', 'Georgia (Book Serif)': 'Georgia (Buch-Serife)',
      'Lora (Classic Literary)': 'Lora (Literarisch klassisch)', 'Inter (Modern Sans)': 'Inter (Moderne Sans)',
      'Compact (1.4)': 'Kompakt (1,4)', 'Normal (1.6)': 'Normal (1,6)', 'Relaxed (1.8)': 'Entspannt (1,8)', 'Spacious (2.0)': 'Großzügig (2,0)',
      'Book Pages (Arrow Keys, Swipe, or Tap)': 'Buchseiten (Pfeiltasten, Wischen oder Tippen)',
      'Continuous Vertical Scroll': 'Fortlaufender vertikaler Bildlauf',
      'Two Pages Side by Side on Wide Screens': 'Zwei Seiten nebeneinander auf breiten Bildschirmen',
      'Single Centered Page': 'Einzelne zentrierte Seite',
      'Off (Default)': 'Aus (Standard)', 'Focused Band (1–2 Lines)': 'Schmales Band (1–2 Zeilen)', 'Paragraph Band (3–5 Lines)': 'Absatzband (3–5 Zeilen)',
      'Page Numbers & Percent': 'Seitenzahlen & Prozent', 'Estimated Time Left in Chapter & Book': 'Geschätzte verbleibende Lesezeit', 'Minimal Quiet Percent': 'Ruhige Prozentanzeige',
      'Standard Book Margin': 'Klassischer Buchrand', 'Wide Reading Margin': 'Breiter Leserand', 'Full Window Width': 'Volle Fensterbreite',
      'Original Phrase (Tap to Translate)': 'Originalsprache (Tippen zum Übersetzen)', 'Translated Phrase (Tap for Original)': 'Übersetzung (Tippen für Original)',
      'Open Library Shelf': 'Bibliotheksregal öffnen', 'Resume Last Read Chapter': 'Zuletzt gelesenes Kapitel fortsetzen',
      'Match Device (Auto)': 'Gerät folgen (Auto)', 'Always Light Mode': 'Immer heller Modus', 'Always Dark Mode': 'Immer dunkler Modus',
      'Auto Smart Quality (High Quality on Wi-Fi)': 'Automatisch (Hohe Qualität im WLAN)', 'Always High Quality (320 kbps)': 'Immer hohe Qualität (320 kbit/s)', 'Data Saver (128 kbps)': 'Datensparmodus (128 kbit/s)',
      'Studio Original': 'Studio-Original', 'Warm Vinyl': 'Warmes Vinyl', 'Clear Vocals': 'Klare Stimmen', 'Late-Night Soft': 'Sanfter Nachtklang',
      'Off (Pure Gapless)': 'Aus (lückenlos)', 'Gentle (2 Seconds)': 'Sanft (2 Sekunden)', 'Smooth (4 Seconds)': 'Weich (4 Sekunden)', 'Radio Blend (6 Seconds)': 'Radio-Überblendung (6 Sekunden)',
      'Light': 'Hell', 'Dark': 'Dunkel',
      'Default — Crisp Archival': 'Standard — Klares Archiv', 'Expressive Playbill': 'Theaterprogramm', 'Screening Room': 'Vorführraum', 'Warm Reading Lamp': 'Warme Leselampe', 'Editorial Press': 'Redaktionsdruck',
      'Slate & Crimson': 'Schiefer & Karminrot', 'Ivory & Charcoal': 'Elfenbein & Anthrazit', 'Botanical Stone': 'Naturstein', 'Theatrical Noir': 'Bühnen-Noir'
    },
    'cs': {
      'United States': 'Spojené státy', 'United Kingdom': 'Spojené království', 'Canada': 'Kanada', 'Europe': 'Evropa',
      'Decrease text size': 'Zmenšit písmo', 'Increase text size': 'Zvětšit písmo', 'Sync Link': 'Synchronizační odkaz',
      'Auto (Match Device)': 'Auto (podle zařízení)', 'Adaptive Warm Sepia': 'Adaptivní teplá sépie',
      'Crisp Light': 'Jasný světlý', 'Classic Sepia': 'Klasická sépie', 'True Dark': 'Čistý tmavý', 'Warm Night': 'Teplá noc',
      'Default Clean Sans': 'Výchozí čisté bezpatkové', 'Georgia (Book Serif)': 'Georgia (knižní patkové)',
      'Lora (Classic Literary)': 'Lora (klasické literární)', 'Inter (Modern Sans)': 'Inter (moderní bezpatkové)',
      'Compact (1.4)': 'Kompaktní (1,4)', 'Normal (1.6)': 'Normální (1,6)', 'Relaxed (1.8)': 'Volnější (1,8)', 'Spacious (2.0)': 'Vzdušné (2,0)',
      'Book Pages (Arrow Keys, Swipe, or Tap)': 'Stránky knihy (šipky, přejetí nebo klepnutí)',
      'Continuous Vertical Scroll': 'Plynulý svislý posun',
      'Two Pages Side by Side on Wide Screens': 'Dvě stránky vedle sebe na široké obrazovce',
      'Single Centered Page': 'Jedna vycentrovaná stránka',
      'Off (Default)': 'Vypnuto (výchozí)', 'Focused Band (1–2 Lines)': 'Úzký pás (1–2 řádky)', 'Paragraph Band (3–5 Lines)': 'Odstavcový pás (3–5 řádků)',
      'Page Numbers & Percent': 'Čísla stránek a procenta', 'Estimated Time Left in Chapter & Book': 'Odhadovaný zbývající čas čtení', 'Minimal Quiet Percent': 'Tichá procenta',
      'Standard Book Margin': 'Klasický knižní okraj', 'Wide Reading Margin': 'Široký čtecí okraj', 'Full Window Width': 'Plná šířka okna',
      'Original Phrase (Tap to Translate)': 'Původní znění (klepnutím přeložit)', 'Translated Phrase (Tap for Original)': 'Překlad (klepnutím původní znění)',
      'Open Library Shelf': 'Otevřít knihovnu', 'Resume Last Read Chapter': 'Pokračovat v naposledy čtené kapitole',
      'Match Device (Auto)': 'Podle zařízení (Auto)', 'Always Light Mode': 'Vždy světlý režim', 'Always Dark Mode': 'Vždy tmavý režim',
      'Auto Smart Quality (High Quality on Wi-Fi)': 'Chytrá kvalita (vysoká na Wi-Fi)', 'Always High Quality (320 kbps)': 'Vždy vysoká kvalita (320 kb/s)', 'Data Saver (128 kbps)': 'Úspora dat (128 kb/s)',
      'Studio Original': 'Studiový originál', 'Warm Vinyl': 'Hřejivý vinyl', 'Clear Vocals': 'Čisté vokály', 'Late-Night Soft': 'Jemný noční poslech',
      'Off (Pure Gapless)': 'Vypnuto (bez mezer)', 'Gentle (2 Seconds)': 'Jemný (2 sekundy)', 'Smooth (4 Seconds)': 'Plynulý (4 sekundy)', 'Radio Blend (6 Seconds)': 'Rádiové prolínání (6 sekund)',
      'Light': 'Světlé', 'Dark': 'Tmavé',
      'Default — Crisp Archival': 'Výchozí — Čistý archiv', 'Expressive Playbill': 'Divadelní program', 'Screening Room': 'Promítací sál', 'Warm Reading Lamp': 'Teplá čtecí lampa', 'Editorial Press': 'Redakční tisk',
      'Slate & Crimson': 'Břidlice a karmín', 'Ivory & Charcoal': 'Slonovina a uhel', 'Botanical Stone': 'Přírodní kámen', 'Theatrical Noir': 'Divadelní noir'
    },
    'la': {
      'United States': 'Civitates Foederatae', 'United Kingdom': 'Regnum Unitum', 'Canada': 'Canada', 'Europe': 'Europa',
      'Decrease text size': 'Minue litteras', 'Increase text size': 'Auge litteras', 'Sync Link': 'Nexus concordiae',
      'Auto (Match Device)': 'Sponte (secundum instrumentum)', 'Adaptive Warm Sepia': 'Sepia tepida aptabilis',
      'Crisp Light': 'Lux candida', 'Classic Sepia': 'Sepia classica', 'True Dark': 'Obscurum sincerum', 'Warm Night': 'Nox tepida',
      'Default Clean Sans': 'Litterae simplices', 'Georgia (Book Serif)': 'Georgia (litterae librariae)',
      'Lora (Classic Literary)': 'Lora (litterae classicae)', 'Inter (Modern Sans)': 'Inter (novae simplices)',
      'Compact (1.4)': 'Arctum (1.4)', 'Normal (1.6)': 'Medium (1.6)', 'Relaxed (1.8)': 'Laxum (1.8)', 'Spacious (2.0)': 'Amplissimum (2.0)',
      'Book Pages (Arrow Keys, Swipe, or Tap)': 'Paginae libri (sagittis aut tactu)',
      'Continuous Vertical Scroll': 'Volumen continuum',
      'Two Pages Side by Side on Wide Screens': 'Duae paginae iuxta positae',
      'Single Centered Page': 'Una pagina media',
      'Off (Default)': 'Remotum (solitum)', 'Focused Band (1–2 Lines)': 'Fascia angusta (1–2 versus)', 'Paragraph Band (3–5 Lines)': 'Fascia latior (3–5 versus)',
      'Page Numbers & Percent': 'Numeri paginarum et partes', 'Estimated Time Left in Chapter & Book': 'Tempus legendi reliquum', 'Minimal Quiet Percent': 'Partes tacitae',
      'Standard Book Margin': 'Margo consuetus', 'Wide Reading Margin': 'Margo latior', 'Full Window Width': 'Tota latitudo fenestrae',
      'Original Phrase (Tap to Translate)': 'Verba nativa (tange ut vertas)', 'Translated Phrase (Tap for Original)': 'Verba versa (tange ad nativum)',
      'Open Library Shelf': 'Aperi pluteum librorum', 'Resume Last Read Chapter': 'Perge a capite nuper lecto',
      'Match Device (Auto)': 'Sequere instrumentum (Sponte)', 'Always Light Mode': 'Semper lucidum', 'Always Dark Mode': 'Semper obscurum',
      'Auto Smart Quality (High Quality on Wi-Fi)': 'Gradus prudens (summus in Wi-Fi)', 'Always High Quality (320 kbps)': 'Semper summus gradus (320 kbps)', 'Data Saver (128 kbps)': 'Modus parcus (128 kbps)',
      'Studio Original': 'Sonus archetypus', 'Warm Vinyl': 'Orbis tepidus', 'Clear Vocals': 'Voces clarae', 'Late-Night Soft': 'Lenitas nocturna',
      'Off (Pure Gapless)': 'Nullus (sine intervallo)', 'Gentle (2 Seconds)': 'Lenis (2 sec.)', 'Smooth (4 Seconds)': 'Aequabilis (4 sec.)', 'Radio Blend (6 Seconds)': 'Coniunctio (6 sec.)',
      'Light': 'Lucidum', 'Dark': 'Obscurum',
      'Default — Crisp Archival': 'Solitum — Tabularium nitidum', 'Expressive Playbill': 'Libellus scaenicus', 'Screening Room': 'Aedes spectaculorum', 'Warm Reading Lamp': 'Lucerna tepida', 'Editorial Press': 'Typographia classica',
      'Slate & Crimson': 'Ardesia & purpura', 'Ivory & Charcoal': 'Ebur & carbo', 'Botanical Stone': 'Lapis virens', 'Theatrical Noir': 'Umbra scaenica'
    }
  };
  OPTION_PHRASES_I18N['fr'] = OPTION_PHRASES_I18N['fr-ca'];
  OPTION_PHRASES_I18N['en-gb'] = {
    'Single Centered Page': 'Single Centred Page'
  };
  OPTION_PHRASES_I18N['en-ca'] = OPTION_PHRASES_I18N['en-gb'];

  function trOpt(localeCode, rawLabel) {
    var code = String(localeCode || currentPrefs.general.locale || 'en-us').toLowerCase();
    var map = OPTION_PHRASES_I18N[code];
    return (map && map[rawLabel]) ? map[rawLabel] : rawLabel;
  }

  /* ------------------------------------------------------------------------
   * SECTION 4: NORMALIZATION & COMPACT BASE64URL `.raggiesoft.com` COOKIE CODEC
   * ------------------------------------------------------------------------ */
  function pickEnum(val, list, fallback) {
    return list.indexOf(val) !== -1 ? val : fallback;
  }

  function clampFontSize(val) {
    var num = parseFloat(val);
    if (isNaN(num)) return 1.15;
    if (num < 0.85) return 0.85;
    if (num > 2.5) return 2.5;
    return Math.round(num * 100) / 100;
  }

  function normalizePreferences(raw) {
    var d = createDefaultPreferences();
    if (!raw || typeof raw !== 'object') return d;

    d.updatedAt = typeof raw.updatedAt === 'number' && raw.updatedAt > 0 ? Math.floor(raw.updatedAt) : 0;

    if (raw.general && typeof raw.general === 'object') {
      var loc = String(raw.general.locale || '').toLowerCase();
      d.general.locale = pickEnum(loc, VALID_LOCALES, d.general.locale);
      d.general.colorMode = pickEnum(raw.general.colorMode, VALID_GENERAL_COLORS, d.general.colorMode);
      d.general.reducedMotion = pickEnum(raw.general.reducedMotion, VALID_MOTION, d.general.reducedMotion);
    }

    if (raw.layout && typeof raw.layout === 'object') {
      d.layout.consumerDefaultUiMode = pickEnum(
        raw.layout.consumerDefaultUiMode,
        VALID_UI_MODES,
        d.layout.consumerDefaultUiMode
      );
      d.layout.ribbonExpanded = Boolean(raw.layout.ribbonExpanded);
      d.layout.ribbonShowMenuBar = Boolean(raw.layout.ribbonShowMenuBar);
    }

    if (raw.books && typeof raw.books === 'object') {
      d.books.theme = pickEnum(raw.books.theme, VALID_BOOK_THEMES, d.books.theme);
      d.books.fontFamily = pickEnum(String(raw.books.fontFamily || '').toLowerCase(), VALID_BOOK_FONTS, d.books.fontFamily);
      d.books.fontSize = clampFontSize(raw.books.fontSize);
      d.books.lineHeight = pickEnum(String(raw.books.lineHeight || ''), VALID_BOOK_LINE_HEIGHTS, d.books.lineHeight);
      d.books.readingFlow = pickEnum(raw.books.readingFlow, VALID_BOOK_FLOWS, d.books.readingFlow);
      d.books.pageSpread = pickEnum(raw.books.pageSpread, VALID_BOOK_SPREADS, d.books.pageSpread);
      d.books.lineFocusMode = pickEnum(raw.books.lineFocusMode, VALID_BOOK_FOCUS, d.books.lineFocusMode);
      d.books.footerStatusMode = pickEnum(raw.books.footerStatusMode, VALID_BOOK_FOOTER, d.books.footerStatusMode);
      d.books.width = pickEnum(raw.books.width, VALID_BOOK_WIDTHS, d.books.width);
      d.books.translationMode = pickEnum(raw.books.translationMode, VALID_BOOK_TRANS, d.books.translationMode);
      d.books.autoPlayAudio = raw.books.autoPlayAudio === true || raw.books.autoPlayAudio === 'true';
      d.books.customThemeEnabled = raw.books.customThemeEnabled !== false;
      d.books.eveningWindDown = Boolean(raw.books.eveningWindDown);
      d.books.showOfflineCta = raw.books.showOfflineCta !== false;
      d.books.launchBehavior = pickEnum(raw.books.launchBehavior, VALID_BOOK_LAUNCH, d.books.launchBehavior);
    }

    if (raw.music && typeof raw.music === 'object') {
      d.music.preferredDsp = pickEnum(raw.music.preferredDsp, VALID_MUSIC_DSPS, d.music.preferredDsp);
      d.music.autoplayDeepLinks = Boolean(raw.music.autoplayDeepLinks);
      d.music.colorMode = pickEnum(raw.music.colorMode, VALID_MUSIC_COLORS, d.music.colorMode);
      d.music.theme = pickEnum(raw.music.theme, VALID_MUSIC_THEMES, d.music.theme);
      d.music.streamingQuality = pickEnum(raw.music.streamingQuality, VALID_MUSIC_QUALITY, d.music.streamingQuality);
      d.music.soundPreset = pickEnum(raw.music.soundPreset, VALID_MUSIC_PRESETS, d.music.soundPreset);
      var fadeNum = Number(raw.music.crossfadeSeconds);
      d.music.crossfadeSeconds = pickEnum(fadeNum, VALID_MUSIC_FADES, d.music.crossfadeSeconds);
    }

    if (raw.backstage && typeof raw.backstage === 'object') {
      d.backstage.colorScheme = pickEnum(raw.backstage.colorScheme, VALID_BS_SCHEMES, d.backstage.colorScheme);
      d.backstage.visualStyle = pickEnum(raw.backstage.visualStyle, VALID_BS_STYLES, d.backstage.visualStyle);
      d.backstage.palette = pickEnum(raw.backstage.palette, VALID_BS_PALETTES, d.backstage.palette);
    }

    return d;
  }

  function toBase64Url(utf8Str) {
    try {
      var bytes = new TextEncoder().encode(utf8Str);
      var bin = '';
      for (var i = 0; i < bytes.length; i++) {
        bin += String.fromCharCode(bytes[i]);
      }
      return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    } catch (_e) {
      return '';
    }
  }

  function fromBase64Url(token) {
    try {
      if (!token || typeof token !== 'string') return '';
      var b64 = token.replace(/-/g, '+').replace(/_/g, '/');
      while (b64.length % 4 !== 0) b64 += '=';
      var bin = atob(b64);
      var bytes = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) {
        bytes[i] = bin.charCodeAt(i);
      }
      return new TextDecoder().decode(bytes);
    } catch (_e) {
      return '';
    }
  }

  function encodeCompactToken(prefs) {
    var p = normalizePreferences(prefs);
    var compact = {
      v: 1,
      t: p.updatedAt || Math.floor(Date.now() / 1000),
      g: [p.general.locale, p.general.colorMode, p.general.reducedMotion],
      u: [p.layout.consumerDefaultUiMode, p.layout.ribbonExpanded ? 1 : 0, p.layout.ribbonShowMenuBar ? 1 : 0],
      b: [
        p.books.theme,
        p.books.fontFamily,
        p.books.fontSize,
        p.books.lineHeight,
        p.books.readingFlow,
        p.books.pageSpread,
        p.books.lineFocusMode,
        p.books.footerStatusMode,
        p.books.width,
        p.books.translationMode,
        p.books.autoPlayAudio ? 1 : 0,
        p.books.customThemeEnabled ? 1 : 0,
        p.books.eveningWindDown ? 1 : 0,
        p.books.showOfflineCta ? 1 : 0,
        p.books.launchBehavior
      ],
      m: [
        p.music.preferredDsp,
        p.music.autoplayDeepLinks ? 1 : 0,
        p.music.colorMode,
        p.music.theme,
        p.music.streamingQuality,
        p.music.soundPreset,
        p.music.crossfadeSeconds
      ],
      s: [p.backstage.colorScheme, p.backstage.visualStyle, p.backstage.palette]
    };
    return toBase64Url(JSON.stringify(compact));
  }

  function decodeCompactToken(token) {
    var jsonStr = fromBase64Url(token);
    if (!jsonStr) return null;
    try {
      var c = JSON.parse(jsonStr);
      if (!c || typeof c !== 'object') return null;
      /* Accept either full Preferences JSON OR compact array envelope */
      if (c.general && c.books && c.music) {
        return normalizePreferences(c);
      }
      if (c.v !== 1) return null;
      var g = Array.isArray(c.g) ? c.g : [];
      var u = Array.isArray(c.u) ? c.u : [];
      var b = Array.isArray(c.b) ? c.b : [];
      var m = Array.isArray(c.m) ? c.m : [];
      var s = Array.isArray(c.s) ? c.s : [];
      return normalizePreferences({
        schemaVersion: 1,
        updatedAt: Number(c.t) || 0,
        general: {
          locale: g[0],
          colorMode: g[1],
          reducedMotion: g[2]
        },
        layout: {
          consumerDefaultUiMode: u[0],
          ribbonExpanded: Boolean(u[1]),
          ribbonShowMenuBar: Boolean(u[2])
        },
        books: {
          theme: b[0],
          fontFamily: b[1],
          fontSize: b[2],
          lineHeight: b[3],
          readingFlow: b[4],
          pageSpread: b[5],
          lineFocusMode: b[6],
          footerStatusMode: b[7],
          width: b[8],
          translationMode: b[9],
          autoPlayAudio: Boolean(b[10]),
          customThemeEnabled: b[11] === undefined ? true : Boolean(b[11]),
          eveningWindDown: Boolean(b[12]),
          showOfflineCta: b[13] === undefined ? true : Boolean(b[13]),
          launchBehavior: b[14]
        },
        music: {
          preferredDsp: m[0],
          autoplayDeepLinks: Boolean(m[1]),
          colorMode: m[2],
          theme: m[3],
          streamingQuality: m[4],
          soundPreset: m[5],
          crossfadeSeconds: m[6]
        },
        backstage: {
          colorScheme: s[0],
          visualStyle: s[1],
          palette: s[2]
        }
      });
    } catch (_e) {
      return null;
    }
  }

  /* ------------------------------------------------------------------------
   * SECTION 5: COOKIE, LOCALSTORAGE & BIDIRECTIONAL APP MIRRORING
   * ------------------------------------------------------------------------ */
  function readCookieRaw(name) {
    try {
      if (typeof document === 'undefined' || !document.cookie) return '';
      var parts = document.cookie.split(';');
      for (var i = 0; i < parts.length; i++) {
        var kv = parts[i].trim();
        if (kv.indexOf(name + '=') === 0) {
          return decodeURIComponent(kv.slice(name.length + 1));
        }
      }
    } catch (_e) {}
    return '';
  }

  function writeParentDomainCookie(name, rawVal) {
    try {
      if (typeof document === 'undefined' || typeof location === 'undefined') return;
      var host = String(location.hostname || '').toLowerCase();
      var dom = host === 'raggiesoft.com' || /\.raggiesoft\.com$/.test(host) ? '; Domain=.raggiesoft.com' : '';
      var sec = location.protocol === 'https:' ? '; Secure' : '';
      document.cookie = name + '=' + rawVal + '; Path=/; Max-Age=31536000; SameSite=Lax' + dom + sec;
    } catch (_e) {}
  }

  function safeGetLocal(key) {
    try {
      return typeof localStorage !== 'undefined' ? localStorage.getItem(key) : null;
    } catch (_e) {
      return null;
    }
  }

  function safeSetLocal(key, val) {
    try {
      if (typeof localStorage === 'undefined') return;
      if (val === null) localStorage.removeItem(key);
      else localStorage.setItem(key, val);
    } catch (_e) {}
  }

  /**
   * Harvests existing legacy per-app keys on the current subdomain so a reader
   * or listener who previously customized `books.` or `music.` keeps 100% of
   * their existing settings automatically on day one!
   */
  function harvestLegacyOriginKeys(base) {
    var p = normalizePreferences(base);

    /* 1. Retire any legacy shared `rs_valdaura_locale` cookie and lock UI chrome to `en-us` */
    p.general.locale = 'en-us';

    /* 2. Switchable UI Shell (`rs_ui_shell_prefs`) */
    try {
      var shellRaw = safeGetLocal(UI_SHELL_STORAGE_KEY) || readCookieRaw(UI_SHELL_COOKIE_KEY);
      if (shellRaw) {
        var sh = JSON.parse(shellRaw);
        if (sh && VALID_UI_MODES.indexOf(sh.consumerDefaultUiMode) !== -1) {
          p.layout.consumerDefaultUiMode = sh.consumerDefaultUiMode;
        }
        if (sh && typeof sh.ribbonExpanded === 'boolean') p.layout.ribbonExpanded = sh.ribbonExpanded;
        if (sh && typeof sh.ribbonShowMenuBar === 'boolean') p.layout.ribbonShowMenuBar = sh.ribbonShowMenuBar;
      }
    } catch (_e1) {}

    /* 3. Hub Contrast (`raggiesoft-site-settings`) */
    try {
      var hubRaw = safeGetLocal('raggiesoft-site-settings');
      if (hubRaw) {
        var hs = JSON.parse(hubRaw);
        if (hs && VALID_GENERAL_COLORS.indexOf(hs.theme) !== -1) p.general.colorMode = hs.theme;
      }
    } catch (_e2) {}

    /* 4. Book Reader (`reader-settings`, `rs-line-height`, `rs-launch-behavior`) */
    try {
      var brRaw = safeGetLocal('reader-settings');
      if (brRaw) {
        var br = JSON.parse(brRaw);
        if (br && typeof br === 'object') {
          if (VALID_BOOK_THEMES.indexOf(br.theme) !== -1) p.books.theme = br.theme;
          if (br.fontFamily) p.books.fontFamily = pickEnum(String(br.fontFamily).toLowerCase(), VALID_BOOK_FONTS, p.books.fontFamily);
          if (br.fontSize) p.books.fontSize = clampFontSize(br.fontSize);
          if (VALID_BOOK_FLOWS.indexOf(br.readingFlow) !== -1) p.books.readingFlow = br.readingFlow;
          if (VALID_BOOK_SPREADS.indexOf(br.pageSpread) !== -1) p.books.pageSpread = br.pageSpread;
          if (VALID_BOOK_FOCUS.indexOf(br.lineFocusMode) !== -1) p.books.lineFocusMode = br.lineFocusMode;
          if (VALID_BOOK_FOOTER.indexOf(br.footerStatusMode) !== -1) p.books.footerStatusMode = br.footerStatusMode;
          if (VALID_BOOK_WIDTHS.indexOf(br.width) !== -1) p.books.width = br.width;
          if (VALID_BOOK_TRANS.indexOf(br.translationMode) !== -1) p.books.translationMode = br.translationMode;
          p.books.autoPlayAudio = String(br.autoPlayAudio) === 'true';
          p.books.customThemeEnabled = br.customThemeEnabled !== false;
          p.books.eveningWindDown = Boolean(br.eveningWindDown);
          p.books.showOfflineCta = br.showOfflineCta !== false;
        }
      }
      var lh = safeGetLocal('rs-line-height');
      if (lh && VALID_BOOK_LINE_HEIGHTS.indexOf(lh) !== -1) p.books.lineHeight = lh;
      var lb = safeGetLocal('rs-launch-behavior');
      if (lb && VALID_BOOK_LAUNCH.indexOf(lb) !== -1) p.books.launchBehavior = lb;
    } catch (_e3) {}

    /* 5. The Listening Room (`engine_room_settings`, `user_preferred_dsp`, `engine_room_audio_prefs_v1`) */
    try {
      var erRaw = safeGetLocal('engine_room_settings');
      if (erRaw) {
        var er = JSON.parse(erRaw);
        if (er && VALID_MUSIC_THEMES.indexOf(er.theme) !== -1) p.music.theme = er.theme;
        if (er && VALID_MUSIC_COLORS.indexOf(er.colorMode) !== -1) p.music.colorMode = er.colorMode;
      }
      var dsp = safeGetLocal('user_preferred_dsp');
      if (dsp && VALID_MUSIC_DSPS.indexOf(dsp) !== -1) p.music.preferredDsp = dsp;
      var ap = safeGetLocal('raggiesoft_music_autoplay_deeplinks_v1');
      if (ap !== null) p.music.autoplayDeepLinks = ap === 'true' || ap === '1';
      var audRaw = safeGetLocal('engine_room_audio_prefs_v1');
      if (audRaw) {
        var aud = JSON.parse(audRaw);
        if (aud && VALID_MUSIC_QUALITY.indexOf(aud.streamingQuality) !== -1) p.music.streamingQuality = aud.streamingQuality;
        if (aud && VALID_MUSIC_PRESETS.indexOf(aud.soundPreset) !== -1) p.music.soundPreset = aud.soundPreset;
        if (aud && VALID_MUSIC_FADES.indexOf(Number(aud.crossfadeSeconds)) !== -1) {
          p.music.crossfadeSeconds = Number(aud.crossfadeSeconds);
        }
      }
    } catch (_e4) {}

    /* 6. Backstage (`color-scheme`, `bs-wa-theme`, `bs-wa-palette`) */
    var bsScheme = safeGetLocal('color-scheme');
    if (bsScheme === 'light' || bsScheme === 'dark') p.backstage.colorScheme = bsScheme;
    var bsTheme = safeGetLocal('bs-wa-theme');
    if (bsTheme && VALID_BS_STYLES.indexOf(bsTheme) !== -1) p.backstage.visualStyle = bsTheme;
    var bsPal = safeGetLocal('bs-wa-palette');
    if (bsPal && VALID_BS_PALETTES.indexOf(bsPal) !== -1) p.backstage.palette = bsPal;

    return p;
  }

  function loadEffectivePreferences() {
    var fromCookie = decodeCompactToken(readCookieRaw(PREFS_COOKIE_KEY));
    var fromLocal = null;
    try {
      var raw = safeGetLocal(PREFS_STORAGE_KEY);
      if (raw) fromLocal = normalizePreferences(JSON.parse(raw));
    } catch (_e) {}

    var base = harvestLegacyOriginKeys(createDefaultPreferences());
    var chosen = base;

    if (fromCookie && fromLocal) {
      chosen = (fromCookie.updatedAt >= fromLocal.updatedAt) ? fromCookie : fromLocal;
    } else if (fromCookie) {
      chosen = fromCookie;
    } else if (fromLocal) {
      chosen = fromLocal;
    }

    /* Always enforce `en-us` for shared UI chrome across RaggieSoft properties */
    chosen.general.locale = 'en-us';

    return normalizePreferences(chosen);
  }

  /**
   * Mirrors the unified preferences object out to all per-app `localStorage` keys
   * and live DOM hooks on whichever RaggieSoft site or PWA is currently open!
   */
  function mirrorPreferencesToOriginAndDom(prefs, options) {
    var opts = options || {};
    var p = normalizePreferences(prefs);
    var host = (typeof location !== 'undefined' && location.hostname) ? location.hostname.toLowerCase() : '';

    /* 1. Expire any legacy `.raggiesoft.com` `rs_valdaura_locale` cookie so Valdauràn stays host-quarantined */
    try {
      if (typeof document !== 'undefined') {
        document.cookie = LOCALE_COOKIE_KEY + '=; Path=/; Max-Age=0; expires=Thu, 01 Jan 1970 00:00:00 GMT';
        if (host === 'raggiesoft.com' || /\.raggiesoft\.com$/.test(host)) {
          document.cookie = LOCALE_COOKIE_KEY + '=; Domain=.raggiesoft.com; Path=/; Max-Age=0; expires=Thu, 01 Jan 1970 00:00:00 GMT; Secure';
        }
      }
      if (typeof localStorage !== 'undefined') localStorage.removeItem(LOCALE_COOKIE_KEY);
    } catch (_eLoc) {}

    /* 2. Switchable UI Shell */
    var existingShell = { schemaVersion: 2, suiteDefaultUiMode: 'workstation_classic', perToolOverrides: {} };
    try {
      var rawSh = safeGetLocal(UI_SHELL_STORAGE_KEY) || readCookieRaw(UI_SHELL_COOKIE_KEY);
      if (rawSh) existingShell = Object.assign(existingShell, JSON.parse(rawSh));
    } catch (_e0) {}
    existingShell.consumerDefaultUiMode = p.layout.consumerDefaultUiMode;
    existingShell.ribbonExpanded = p.layout.ribbonExpanded;
    existingShell.ribbonShowMenuBar = p.layout.ribbonShowMenuBar;
    safeSetLocal(UI_SHELL_STORAGE_KEY, JSON.stringify(existingShell));
    writeParentDomainCookie(UI_SHELL_COOKIE_KEY, encodeURIComponent(JSON.stringify(existingShell)));
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        var shBc = new BroadcastChannel('rs-ui-shell-sync');
        shBc.postMessage({ type: 'prefs-updated', prefs: existingShell });
        shBc.close();
      }
    } catch (_e1) {}

    /* 3. Hub & Settings Portal Display Contrast */
    safeSetLocal('raggiesoft-site-settings', JSON.stringify({ theme: p.general.colorMode }));
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-rs-motion', p.general.reducedMotion);
      if (host === 'raggiesoft.com' || host === 'www.raggiesoft.com' || host === 'settings.raggiesoft.com' || host === 'localhost' || host === '') {
        var html = document.documentElement;
        var sysDark = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
        html.classList.remove('theme-auto', 'theme-sepia');
        if (p.general.colorMode === 'sepia') {
          html.classList.add('theme-sepia');
          html.setAttribute('data-theme', 'light');
          html.setAttribute('data-bs-theme', 'light');
        } else if (p.general.colorMode === 'dark') {
          html.setAttribute('data-theme', 'dark');
          html.setAttribute('data-bs-theme', 'dark');
        } else if (p.general.colorMode === 'light') {
          html.setAttribute('data-theme', 'light');
          html.setAttribute('data-bs-theme', 'light');
        } else {
          html.classList.add('theme-auto');
          html.setAttribute('data-theme', sysDark ? 'dark' : 'light');
          html.setAttribute('data-bs-theme', sysDark ? 'dark' : 'light');
        }
      }
    }

    /* 4. Book Reader (`reader-settings`, `rs-line-height`, `rs-launch-behavior`) */
    var existingBr = {};
    try {
      var rawBr = safeGetLocal('reader-settings');
      if (rawBr) existingBr = JSON.parse(rawBr) || {};
    } catch (_e2) {}
    var nextBr = Object.assign({}, existingBr, {
      theme: p.books.theme,
      fontFamily: p.books.fontFamily,
      fontSize: p.books.fontSize,
      readingFlow: p.books.readingFlow,
      pageSpread: p.books.pageSpread,
      lineFocusMode: p.books.lineFocusMode,
      footerStatusMode: p.books.footerStatusMode,
      width: p.books.width,
      translationMode: p.books.translationMode,
      autoPlayAudio: p.books.autoPlayAudio ? 'true' : 'false',
      customThemeEnabled: p.books.customThemeEnabled,
      eveningWindDown: p.books.eveningWindDown,
      showOfflineCta: p.books.showOfflineCta
    });
    safeSetLocal('reader-settings', JSON.stringify(nextBr));
    safeSetLocal('rs-line-height', p.books.lineHeight);
    safeSetLocal('rs-launch-behavior', p.books.launchBehavior);

    if (host.indexOf('books.') === 0 && typeof document !== 'undefined') {
      var cssFont = FONT_STACKS[p.books.fontFamily] || FONT_STACKS.system;
      document.documentElement.style.setProperty('--rs-font-family', cssFont);
      document.documentElement.style.setProperty('--rs-font-size', p.books.fontSize + 'rem');
      document.documentElement.style.setProperty('--rs-line-height', p.books.lineHeight);
      document.documentElement.setAttribute('data-reading-flow', p.books.readingFlow);
      document.documentElement.setAttribute('data-page-spread', p.books.pageSpread);
      if (document.body) {
        document.body.classList.remove('theme-auto', 'theme-light', 'theme-sepia', 'theme-dark', 'theme-dark-sepia', 'theme-sepia-system');
        document.body.classList.add('theme-' + p.books.theme);
      }
      if (typeof window.applyReaderTheme === 'function') window.applyReaderTheme(p.books.theme);
      if (typeof window.applyFontFamily === 'function') window.applyFontFamily(p.books.fontFamily);
      if (typeof window.applyLineHeight === 'function') window.applyLineHeight(p.books.lineHeight);
      if (typeof window.applyWidth === 'function') window.applyWidth(p.books.width);
      if (typeof window.applyReadingFlow === 'function') window.applyReadingFlow(p.books.readingFlow, false);
      if (typeof window.applyPageSpread === 'function') window.applyPageSpread(p.books.pageSpread, false);
      if (typeof window.rsApplyLineFocusMode === 'function') window.rsApplyLineFocusMode(p.books.lineFocusMode);
      if (typeof window.applyTranslationMode === 'function') window.applyTranslationMode(p.books.translationMode);
      if (typeof window.applyOfflineCtaSetting === 'function') window.applyOfflineCtaSetting(p.books.showOfflineCta, false);
    }

    /* 5. The Listening Room (`engine_room_settings`, `user_preferred_dsp`, `engine_room_audio_prefs_v1`) */
    safeSetLocal('engine_room_settings', JSON.stringify({
      theme: p.music.theme,
      colorMode: p.music.colorMode
    }));
    safeSetLocal('user_preferred_dsp', p.music.preferredDsp);
    safeSetLocal('preferredMusicStore', p.music.preferredDsp);
    safeSetLocal('raggiesoft_music_autoplay_deeplinks_v1', p.music.autoplayDeepLinks ? 'true' : 'false');
    safeSetLocal('engine_room_audio_prefs_v1', JSON.stringify({
      streamingQuality: p.music.streamingQuality,
      soundPreset: p.music.soundPreset,
      crossfadeSeconds: p.music.crossfadeSeconds
    }));

    /* 6. Backstage (`color-scheme`, `bs-wa-theme`, `bs-wa-palette`) */
    safeSetLocal('color-scheme', p.backstage.colorScheme === 'system' ? null : p.backstage.colorScheme);
    safeSetLocal('bs-wa-theme', p.backstage.visualStyle);
    safeSetLocal('bs-wa-palette', p.backstage.palette);
    safeSetLocal('rs_bs_scheme', p.backstage.colorScheme);
    safeSetLocal('rs_bs_theme', p.backstage.visualStyle);
    safeSetLocal('rs_bs_palette', p.backstage.palette);

    if (host.indexOf('backstage.') === 0 && typeof document !== 'undefined') {
      var root = document.documentElement;
      var classes = Array.prototype.slice.call(root.classList);
      for (var ci = 0; ci < classes.length; ci++) {
        if (classes[ci].indexOf('wa-theme-') === 0 || classes[ci].indexOf('wa-palette-') === 0 || classes[ci] === 'wa-dark') {
          root.classList.remove(classes[ci]);
        }
      }
      var bsDark = p.backstage.colorScheme === 'dark' ||
        (p.backstage.colorScheme === 'system' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
      root.classList.add('wa-theme-' + p.backstage.visualStyle);
      root.classList.add('wa-palette-' + p.backstage.palette);
      if (bsDark) root.classList.add('wa-dark');
      root.setAttribute('data-theme', bsDark ? 'dark' : 'light');
    }

    if (opts.dispatchEvents !== false && typeof window !== 'undefined') {
      try {
        window.dispatchEvent(new CustomEvent('rs:preferences-change', { detail: p }));
      } catch (_e5) {}
    }
  }

  /* ------------------------------------------------------------------------
   * SECTION 6: REACTIVE STORE, CROSS-TAB BROADCAST & WEBVIEW2 HOST BRIDGE
   * ------------------------------------------------------------------------ */
  var currentPrefs = loadEffectivePreferences();
  var subscribers = [];
  var mountedPanels = [];

  var prefsChannel = null;
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      prefsChannel = new BroadcastChannel('rs-unified-preferences-sync');
    }
  } catch (_e) {}

  function notifyAllSubscribers() {
    for (var i = 0; i < subscribers.length; i++) {
      try { subscribers[i](currentPrefs); } catch (_e) {}
    }
    for (var j = 0; j < mountedPanels.length; j++) {
      try { mountedPanels[j]._refreshUi(false); } catch (_e2) {}
    }
  }

  function savePreferences(nextPrefs, options) {
    var opts = options || {};
    var prevLocale = currentPrefs.general.locale;
    var clean = normalizePreferences(nextPrefs);
    clean.updatedAt = Math.floor(Date.now() / 1000);
    currentPrefs = clean;

    safeSetLocal(PREFS_STORAGE_KEY, JSON.stringify(clean));
    var token = encodeCompactToken(clean);
    if (token) {
      writeParentDomainCookie(PREFS_COOKIE_KEY, token);
    }

    mirrorPreferencesToOriginAndDom(clean, { dispatchEvents: true });

    if (prefsChannel && opts.broadcast !== false) {
      try { prefsChannel.postMessage({ type: 'rs-prefs-updated', prefs: clean }); } catch (_e) {}
    }

    /* Forward to Windows C++20 `WebView2` host (`%APPDATA%\RaggieSoft\preferences.json` + `HWND_BROADCAST`) */
    if (
      opts.notifyNativeHost !== false &&
      typeof window !== 'undefined' &&
      window.chrome &&
      window.chrome.webview &&
      typeof window.chrome.webview.postMessage === 'function'
    ) {
      try {
        window.chrome.webview.postMessage({
          type: 'rs-settings:save-prefs',
          prefs: clean,
          compactToken: token
        });
      } catch (_e2) {}
    }

    notifyAllSubscribers();

    /* If the user changed language, notify `RaggieSoftI18n` so `.rs-network-bar` & multilingual portals update! */
    if (opts.handleLocaleSwitch && prevLocale !== clean.general.locale && typeof window !== 'undefined') {
      if (window.RaggieSoftI18n && typeof window.RaggieSoftI18n.setLocale === 'function') {
        var host = (location.hostname || '').toLowerCase();
        var needsServerReload =
          host === 'raggiesoft.com' ||
          host === 'www.raggiesoft.com' ||
          host === 'settings.raggiesoft.com' ||
          host === 'valdaura.raggiesoft.com' ||
          host === 'pieralta.raggiesoft.com';
        window.RaggieSoftI18n.setLocale(clean.general.locale, { reloadIfSupported: needsServerReload });
      }
    }

    return clean;
  }

  if (prefsChannel) {
    prefsChannel.onmessage = function (ev) {
      if (ev && ev.data && ev.data.type === 'rs-prefs-updated' && ev.data.prefs) {
        currentPrefs = normalizePreferences(ev.data.prefs);
        safeSetLocal(PREFS_STORAGE_KEY, JSON.stringify(currentPrefs));
        mirrorPreferencesToOriginAndDom(currentPrefs, { dispatchEvents: true });
        notifyAllSubscribers();
      }
    };
  }

  /* Re-check `.raggiesoft.com` cookie when switching back to a background tab or PWA window! */
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'visible') {
        var fromCookie = decodeCompactToken(readCookieRaw(PREFS_COOKIE_KEY));
        if (fromCookie && fromCookie.updatedAt > currentPrefs.updatedAt) {
          currentPrefs = fromCookie;
          safeSetLocal(PREFS_STORAGE_KEY, JSON.stringify(currentPrefs));
          mirrorPreferencesToOriginAndDom(currentPrefs, { dispatchEvents: true });
          notifyAllSubscribers();
        }
      }
    });
  }

  /* Receive live `HWND_BROADCAST` updates from C++20 `WebView2` desktop hosts */
  if (
    typeof window !== 'undefined' &&
    window.chrome &&
    window.chrome.webview &&
    typeof window.chrome.webview.addEventListener === 'function'
  ) {
    window.chrome.webview.addEventListener('message', function (ev) {
      var data = ev && ev.data;
      if (typeof data === 'string') {
        try { data = JSON.parse(data); } catch (_e) { return; }
      }
      if (data && data.type === 'rs-settings:prefs-updated' && data.prefs) {
        savePreferences(data.prefs, { notifyNativeHost: false, broadcast: true });
      }
    });
  }

  /* Auto-import `?sync=<compact-token>` query parameter if present on page load! */
  var syncedFromQueryOnBoot = false;
  if (typeof window !== 'undefined' && window.location && window.location.search) {
    try {
      var qp = new URLSearchParams(window.location.search);
      var syncToken = qp.get('sync');
      if (syncToken) {
        var imported = decodeCompactToken(syncToken);
        if (imported) {
          savePreferences(imported, { handleLocaleSwitch: false });
          syncedFromQueryOnBoot = true;
          qp.delete('sync');
          var cleanQuery = qp.toString();
          var nextUrl = window.location.pathname + (cleanQuery ? '?' + cleanQuery : '') + (window.location.hash || '');
          window.history.replaceState(null, '', nextUrl);
        }
      }
    } catch (_e) {}
  }

  /* Also listen for external `rs:locale-change` events (e.g. when the visitor picks a language from `.rs-network-bar`) */
  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener('rs:locale-change', function (ev) {
      var nextLoc = ev && ev.detail && ev.detail.locale ? String(ev.detail.locale).toLowerCase() : '';
      if (nextLoc && VALID_LOCALES.indexOf(nextLoc) !== -1 && currentPrefs.general.locale !== nextLoc) {
        var next = normalizePreferences(currentPrefs);
        next.general.locale = nextLoc;
        savePreferences(next, { handleLocaleSwitch: false });
      }
    });
  }

  /* Apply saved preferences immediately on load so every host stays synchronized */
  mirrorPreferencesToOriginAndDom(currentPrefs, { dispatchEvents: false });

  function ensureStylesheetLoaded() {
    if (typeof document === 'undefined') return;
    if (document.querySelector('link[href*="raggiesoft-settings.css"]')) return;
    var link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = SETTINGS_CSS_URL;
    document.head.appendChild(link);
  }

  function isStandalonePwa() {
    if (typeof window === 'undefined') return false;
    if (window.navigator && window.navigator.standalone === true) return true;
    if (window.chrome && window.chrome.webview) return true;
    if (window.matchMedia) {
      return window.matchMedia(
        '(display-mode: standalone), (display-mode: window-controls-overlay), (display-mode: minimal-ui), (display-mode: fullscreen)'
      ).matches;
    }
    return false;
  }

  function getUiCopy(localeCode) {
    var code = String(localeCode || currentPrefs.general.locale || 'en-us').toLowerCase();
    return I18N[code] || I18N['en-us'];
  }

  /* ------------------------------------------------------------------------
   * SECTION 7: `<rs-settings-panel>` CUSTOM ELEMENT (WORKS INLINE & IN MODALS)
   * ------------------------------------------------------------------------ */
  var TAB_IDS = ['general', 'appearance', 'books', 'music', 'backstage', 'sync'];

  function resolveInitialTab(attrTab) {
    if (attrTab && TAB_IDS.indexOf(attrTab) !== -1) return attrTab;
    if (typeof location !== 'undefined') {
      var h = (location.hash || '').replace(/^#/, '').toLowerCase();
      if (TAB_IDS.indexOf(h) !== -1) return h;
      try {
        var qTab = (new URLSearchParams(location.search || '').get('section') || '').toLowerCase();
        if (TAB_IDS.indexOf(qTab) !== -1) return qTab;
      } catch (_e) {}
    }
    return 'general';
  }

  function renderSelectOptions(options, selectedVal, localeCode) {
    var html = '';
    for (var i = 0; i < options.length; i++) {
      var opt = options[i];
      var sel = String(opt.value) === String(selectedVal) ? ' selected' : '';
      html += '<option value="' + escapeHtml(opt.value) + '"' + sel + '>' + escapeHtml(trOpt(localeCode, opt.label)) + '</option>';
    }
    return html;
  }

  function resolvePreviewColors(bookTheme) {
    var sysDark = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    var t = bookTheme;
    if (t === 'auto') t = sysDark ? 'dark' : 'light';
    if (t === 'sepia-system') t = sysDark ? 'dark-sepia' : 'sepia';
    if (t === 'dark') return { bg: '#0c1017', fg: '#e2e8f0', border: '#334155' };
    if (t === 'sepia') return { bg: '#f6eedb', fg: '#2d2215', border: '#cbbba0' };
    if (t === 'dark-sepia') return { bg: '#1c1510', fg: '#efe2d0', border: '#4d3c2e' };
    return { bg: '#ffffff', fg: '#0f172a', border: '#cbd5e1' };
  }

  if (typeof HTMLElement !== 'undefined' && typeof customElements !== 'undefined' && !customElements.get('rs-settings-panel')) {
    class RaggieSoftSettingsPanel extends HTMLElement {
      constructor() {
        super();
        this._activeTab = 'general';
        this._toastTimer = null;
        this._statusText = '';
      }

      connectedCallback() {
        ensureStylesheetLoaded();
        this._activeTab = resolveInitialTab(this.getAttribute('default-tab'));
        if (mountedPanels.indexOf(this) === -1) mountedPanels.push(this);
        if (syncedFromQueryOnBoot) {
          this._statusText = getUiCopy().syncedFromLinkToast;
          syncedFromQueryOnBoot = false;
        }
        this._render();
      }

      disconnectedCallback() {
        var idx = mountedPanels.indexOf(this);
        if (idx !== -1) mountedPanels.splice(idx, 1);
      }

      setActiveTab(tabId) {
        if (TAB_IDS.indexOf(tabId) === -1) return;
        this._activeTab = tabId;
        this._render();
      }

      _showToast(msg) {
        this._statusText = msg;
        var banner = this.querySelector('[data-rss-toast]');
        if (banner) {
          banner.textContent = msg;
          banner.hidden = !msg;
        }
        if (this._toastTimer) clearTimeout(this._toastTimer);
        var self = this;
        this._toastTimer = setTimeout(function () {
          self._statusText = '';
          var b = self.querySelector('[data-rss-toast]');
          if (b) b.hidden = true;
        }, 4200);
      }

      _refreshUi(keepToast) {
        if (!keepToast) this._statusText = this._statusText || '';
        this._render();
      }

      _render() {
        var p = currentPrefs;
        var t = getUiCopy(p.general.locale);
        var activeTab = this._activeTab;
        var isValdauranUi = p.general.locale === 'x-valdauran';
        var noTransAttr = isValdauranUi ? ' lang="x-valdauran" translate="no"' : '';

        /* 1. Left / Top Tab Bar */
        var tabIcons = {
          general: 'globe',
          appearance: 'layout',
          books: 'book',
          music: 'music',
          backstage: 'compass',
          sync: 'sync'
        };
        var tabsHtml = '';
        for (var ti = 0; ti < TAB_IDS.length; ti++) {
          var tid = TAB_IDS[ti];
          var isSel = tid === activeTab;
          tabsHtml +=
            '<button type="button" role="tab" class="rss-tab-btn" data-rss-tab="' + tid + '" ' +
            'aria-selected="' + (isSel ? 'true' : 'false') + '">' +
            '<span class="rss-tab-icon">' + iconSvg(tabIcons[tid], 18) + '</span>' +
            '<span>' + escapeHtml(t.tabs[tid]) + '</span>' +
            '</button>';
        }

        /* 2. English (US) Standard Card + Worldbuilding Valdauràn Lore Links */
        var langCardsHtml =
          '<div class="rss-choice-card" style="cursor:default;">' +
            '<div class="rss-choice-top">' +
              '<span class="rss-lang-label-row">' +
                '<span class="rss-flag-badge" aria-hidden="true">' + FLAG_SVGS['en-us'] + '</span>' +
                '<span class="rss-choice-title">English (US)</span>' +
              '</span>' +
              '<span class="rss-badge" style="flex-shrink:0;">Active</span>' +
            '</div>' +
            '<span class="rss-choice-sub">Standard interface language &amp; email support language across all RaggieSoft properties.</span>' +
          '</div>' +
          '<a href="https://valdaura.raggiesoft.com/" class="rss-choice-card" style="text-decoration:none;color:inherit;">' +
            '<div class="rss-choice-top">' +
              '<span class="rss-lang-label-row">' +
                '<span class="rss-flag-badge" aria-hidden="true">' + FLAG_SVGS['x-valdauran'] + '</span>' +
                '<span class="rss-choice-title" lang="x-valdauran" translate="no">Republica de Valdaura</span>' +
              '</span>' +
            '</div>' +
            '<span class="rss-choice-sub">Explore the constructed Valdaur&agrave;n worldbuilding toggle &amp; lexicon.</span>' +
          '</a>' +
          '<a href="https://pieralta.raggiesoft.com/" class="rss-choice-card" style="text-decoration:none;color:inherit;">' +
            '<div class="rss-choice-top">' +
              '<span class="rss-lang-label-row">' +
                '<span class="rss-flag-badge" aria-hidden="true">' + FLAG_SVGS['x-valdauran'] + '</span>' +
                '<span class="rss-choice-title" lang="x-valdauran" translate="no">Cast&egrave;ld de Pieralta</span>' +
              '</span>' +
            '</div>' +
            '<span class="rss-choice-sub">Visit the alpine sanctuary guide with optional Valdaur&agrave;n toggle.</span>' +
          '</a>';

        /* 3. Overall Brightness Cards */
        var colorDefs = [
          { id: 'auto', title: t.appearance.colorAuto, sub: t.appearance.colorAutoSub },
          { id: 'light', title: t.appearance.colorLight, sub: t.appearance.colorLightSub },
          { id: 'dark', title: t.appearance.colorDark, sub: t.appearance.colorDarkSub },
          { id: 'sepia', title: t.appearance.colorSepia, sub: t.appearance.colorSepiaSub }
        ];
        var colorCardsHtml = '';
        for (var ci = 0; ci < colorDefs.length; ci++) {
          var cd = colorDefs[ci];
          var isCol = p.general.colorMode === cd.id;
          colorCardsHtml +=
            '<button type="button" class="rss-choice-card" data-rss-general-color="' + cd.id + '" ' +
            'aria-pressed="' + (isCol ? 'true' : 'false') + '">' +
            '<div class="rss-choice-top">' +
            '<span class="rss-choice-title">' + escapeHtml(cd.title) + '</span>' +
            (isCol ? '<span class="rss-badge">' + escapeHtml(t.activeBadge) + '</span>' : '') +
            '</div>' +
            '<span class="rss-choice-sub">' + escapeHtml(cd.sub) + '</span>' +
            '</button>';
        }

        /* 4. Top Bar Layout Cards */
        var layoutDefs = [
          { id: 'workstation_classic', title: t.appearance.modeClassic, sub: t.appearance.modeClassicSub },
          { id: 'fluent_compact', title: t.appearance.modeCompact, sub: t.appearance.modeCompactSub },
          { id: 'tabbed_ribbon', title: t.appearance.modeTabs, sub: t.appearance.modeTabsSub }
        ];
        var layoutCardsHtml = '';
        for (var ui = 0; ui < layoutDefs.length; ui++) {
          var ud = layoutDefs[ui];
          var isUi = p.layout.consumerDefaultUiMode === ud.id;
          layoutCardsHtml +=
            '<button type="button" class="rss-choice-card" data-rss-ui-mode="' + ud.id + '" ' +
            'aria-pressed="' + (isUi ? 'true' : 'false') + '">' +
            '<div class="rss-choice-top">' +
            '<span class="rss-choice-title">' + escapeHtml(ud.title) + '</span>' +
            (isUi ? '<span class="rss-badge">' + escapeHtml(t.activeBadge) + '</span>' : '') +
            '</div>' +
            '<span class="rss-choice-sub">' + escapeHtml(ud.sub) + '</span>' +
            '</button>';
        }

        /* 5. Book Reader Live Preview */
        var pv = resolvePreviewColors(p.books.theme);
        var pvFont = FONT_STACKS[p.books.fontFamily] || FONT_STACKS.system;
        var fontPct = Math.round((p.books.fontSize / 1.15) * 100) + '%';

        /* 6. Music Streaming Service Cards & Color Swatches */
        var dspDefs = [
          { id: 'spotify', title: 'Spotify', dot: '#1DB954' },
          { id: 'apple', title: 'Apple Music', dot: '#FA243C' },
          { id: 'amazon', title: 'Amazon Music', dot: '#00A8E1' },
          { id: 'youtube', title: 'YouTube Music', dot: '#FF0000' }
        ];
        var dspHtml = '';
        for (var di = 0; di < dspDefs.length; di++) {
          var dd = dspDefs[di];
          var isDsp = p.music.preferredDsp === dd.id;
          dspHtml +=
            '<button type="button" class="rss-choice-card" data-rss-music-dsp="' + dd.id + '" ' +
            'aria-pressed="' + (isDsp ? 'true' : 'false') + '">' +
            '<div class="rss-choice-top">' +
            '<span style="display:inline-flex;align-items:center;gap:0.5rem;">' +
            '<span class="rss-swatch-dot" style="background:' + dd.dot + ';"></span>' +
            '<span class="rss-choice-title">' + escapeHtml(dd.title) + '</span>' +
            '</span>' +
            (isDsp ? '<span class="rss-badge">' + escapeHtml(t.activeBadge) + '</span>' : '') +
            '</div>' +
            '</button>';
        }

        var musicPalettes = [
          { id: 'studio', title: 'Studio Cobalt', l: '#2563eb', d: '#0f172a' },
          { id: 'industrial', title: 'Engine Room Industrial', l: '#c82333', d: '#14171c' },
          { id: 'sepia', title: 'Analog Vinyl', l: '#b45309', d: '#211b15' },
          { id: 'stardust', title: 'Stardust Violet', l: '#7c3aed', d: '#130d26' },
          { id: 'solstice', title: 'Arctic Aurora', l: '#059669', d: '#09221c' }
        ];
        var musicPaletteHtml = '';
        for (var mpi = 0; mpi < musicPalettes.length; mpi++) {
          var mp = musicPalettes[mpi];
          var isMp = p.music.theme === mp.id;
          musicPaletteHtml +=
            '<button type="button" class="rss-choice-card" data-rss-music-theme="' + mp.id + '" ' +
            'aria-pressed="' + (isMp ? 'true' : 'false') + '">' +
            '<div class="rss-choice-top">' +
            '<span class="rss-choice-title">' + escapeHtml(mp.title) + '</span>' +
            (isMp ? '<span class="rss-badge">' + escapeHtml(t.activeBadge) + '</span>' : '') +
            '</div>' +
            '<div class="rss-swatch-row">' +
            '<span class="rss-swatch-dot" style="background:' + mp.l + ';"></span>' +
            '<span class="rss-swatch-dot" style="background:' + mp.d + ';"></span>' +
            '</div>' +
            '</button>';
        }

        var desktopDeepLink = 'raggiesoft-settings://apply?s=' + encodeCompactToken(p);

        this.innerHTML =
          '<div class="rss-wrap"' + noTransAttr + '>' +
            '<div class="rss-status-banner" data-rss-toast role="status" aria-live="polite"' +
            (this._statusText ? '' : ' hidden') + '>' +
              escapeHtml(this._statusText) +
            '</div>' +
            '<div class="rss-layout">' +
              '<div class="rss-tablist" role="tablist" aria-label="' + escapeHtml(t.modalTitle) + '">' +
                tabsHtml +
              '</div>' +
              '<div class="rss-panel-stack">' +

                /* TAB 1: LANGUAGE & GENERAL */
                '<section class="rss-section" data-rss-section="general"' + (activeTab === 'general' ? '' : ' hidden') + '>' +
                  '<div class="rss-card">' +
                    '<div class="rss-card-header">' +
                      '<span class="rss-eyebrow">' + escapeHtml(t.general.eyebrow) + '</span>' +
                      '<h2 class="rss-card-title">' + escapeHtml(t.general.title) + '</h2>' +
                      '<p class="rss-card-desc">' + escapeHtml(t.general.desc) + '</p>' +
                    '</div>' +
                    '<div class="rss-lang-grid">' + langCardsHtml + '</div>' +
                  '</div>' +
                  '<div class="rss-card">' +
                    '<div class="rss-card-header">' +
                      '<h2 class="rss-card-title">' + escapeHtml(t.general.motionTitle) + '</h2>' +
                      '<p class="rss-card-desc">' + escapeHtml(t.general.motionDesc) + '</p>' +
                    '</div>' +
                    '<div class="rss-field">' +
                      '<label class="rss-label" for="rss-motion-select">' + escapeHtml(t.general.motionTitle) + '</label>' +
                      '<select id="rss-motion-select" class="rss-select" data-rss-field="general.reducedMotion">' +
                        renderSelectOptions([
                          { value: 'auto', label: t.general.motionAuto },
                          { value: 'reduce', label: t.general.motionReduce }
                        ], p.general.reducedMotion) +
                      '</select>' +
                    '</div>' +
                  '</div>' +
                '</section>' +

                /* TAB 2: APPEARANCE & TOP BAR LAYOUT */
                '<section class="rss-section" data-rss-section="appearance"' + (activeTab === 'appearance' ? '' : ' hidden') + '>' +
                  '<div class="rss-card">' +
                    '<div class="rss-card-header">' +
                      '<span class="rss-eyebrow">' + escapeHtml(t.appearance.eyebrow) + '</span>' +
                      '<h2 class="rss-card-title">' + escapeHtml(t.appearance.colorTitle) + '</h2>' +
                      '<p class="rss-card-desc">' + escapeHtml(t.appearance.colorDesc) + '</p>' +
                    '</div>' +
                    '<div class="rss-choice-grid">' + colorCardsHtml + '</div>' +
                    '<div class="rss-actions" style="margin-top:1rem;">' +
                      '<button type="button" class="rss-btn" data-rss-unify-colors="true">' +
                        escapeHtml(t.general.applyAllColorsBtn) +
                      '</button>' +
                    '</div>' +
                  '</div>' +
                  '<div class="rss-card">' +
                    '<div class="rss-card-header">' +
                      '<h2 class="rss-card-title">' + escapeHtml(t.appearance.layoutTitle) + '</h2>' +
                      '<p class="rss-card-desc">' + escapeHtml(t.appearance.layoutDesc) + '</p>' +
                    '</div>' +
                    '<div class="rss-choice-grid">' + layoutCardsHtml + '</div>' +
                    '<div class="rss-toggle-list">' +
                      '<label class="rss-toggle-row">' +
                        '<span class="rss-label">' + escapeHtml(t.appearance.ribbonExpanded) + '</span>' +
                        '<input type="checkbox" class="rss-checkbox" data-rss-check="layout.ribbonExpanded"' +
                          (p.layout.ribbonExpanded ? ' checked' : '') + ' />' +
                      '</label>' +
                      '<label class="rss-toggle-row">' +
                        '<span class="rss-label">' + escapeHtml(t.appearance.ribbonMenu) + '</span>' +
                        '<input type="checkbox" class="rss-checkbox" data-rss-check="layout.ribbonShowMenuBar"' +
                          (p.layout.ribbonShowMenuBar ? ' checked' : '') + ' />' +
                      '</label>' +
                    '</div>' +
                  '</div>' +
                '</section>' +

                /* TAB 3: RAGGIESOFT BOOK READER */
                '<section class="rss-section" data-rss-section="books"' + (activeTab === 'books' ? '' : ' hidden') + '>' +
                  '<div class="rss-card">' +
                    '<div class="rss-card-header">' +
                      '<span class="rss-eyebrow">' + escapeHtml(t.books.eyebrow) + '</span>' +
                      '<h2 class="rss-card-title">' + escapeHtml(t.books.title) + '</h2>' +
                      '<p class="rss-card-desc">' + escapeHtml(t.books.desc) + '</p>' +
                    '</div>' +
                    '<div class="rss-reading-preview" style="background:' + pv.bg + ';color:' + pv.fg + ';border-color:' + pv.border + ';">' +
                      '<div class="rss-reading-preview-label">' + escapeHtml(t.books.previewLabel) + '</div>' +
                      '<p style="margin:0;font-family:' + escapeHtml(pvFont) + ';font-size:' + p.books.fontSize + 'rem;line-height:' + p.books.lineHeight + ';">' +
                        escapeHtml(t.books.previewSample) +
                      '</p>' +
                    '</div>' +
                    '<div class="rss-form-grid">' +
                      '<div class="rss-field">' +
                        '<span class="rss-label">' + escapeHtml(t.books.fontSize) + '</span>' +
                        '<div class="rss-stepper">' +
                          '<button type="button" class="rss-btn" style="flex:1;" data-rss-font-step="-0.1" aria-label="' + escapeHtml(trOpt(p.general.locale, 'Decrease text size')) + '">A-</button>' +
                          '<button type="button" class="rss-btn" style="min-width:5.5rem;" data-rss-font-reset="true">' + fontPct + '</button>' +
                          '<button type="button" class="rss-btn" style="flex:1;" data-rss-font-step="0.1" aria-label="' + escapeHtml(trOpt(p.general.locale, 'Increase text size')) + '">A+</button>' +
                        '</div>' +
                      '</div>' +
                      '<div class="rss-field">' +
                        '<label class="rss-label" for="rss-book-theme">' + escapeHtml(t.books.theme) + '</label>' +
                        '<select id="rss-book-theme" class="rss-select" data-rss-field="books.theme">' +
                          renderSelectOptions([
                            { value: 'auto', label: 'Auto (Match Device)' },
                            { value: 'sepia-system', label: 'Adaptive Warm Sepia' },
                            { value: 'light', label: 'Crisp Light' },
                            { value: 'sepia', label: 'Classic Sepia' },
                            { value: 'dark', label: 'True Dark' },
                            { value: 'dark-sepia', label: 'Warm Night' }
                          ], p.books.theme) +
                        '</select>' +
                      '</div>' +
                      '<div class="rss-field">' +
                        '<label class="rss-label" for="rss-book-font">' + escapeHtml(t.books.fontFamily) + '</label>' +
                        '<select id="rss-book-font" class="rss-select" data-rss-field="books.fontFamily">' +
                          renderSelectOptions([
                            { value: 'system', label: 'Default Clean Sans' },
                            { value: 'georgia', label: 'Georgia (Book Serif)' },
                            { value: 'lora', label: 'Lora (Classic Literary)' },
                            { value: 'inter', label: 'Inter (Modern Sans)' },
                            { value: 'atkinson', label: 'Atkinson Hyperlegible' },
                            { value: 'opendyslexic', label: 'OpenDyslexic' }
                          ], p.books.fontFamily) +
                        '</select>' +
                      '</div>' +
                      '<div class="rss-field">' +
                        '<label class="rss-label" for="rss-book-lh">' + escapeHtml(t.books.lineHeight) + '</label>' +
                        '<select id="rss-book-lh" class="rss-select" data-rss-field="books.lineHeight">' +
                          renderSelectOptions([
                            { value: '1.4', label: 'Compact (1.4)' },
                            { value: '1.6', label: 'Normal (1.6)' },
                            { value: '1.8', label: 'Relaxed (1.8)' },
                            { value: '2.0', label: 'Spacious (2.0)' }
                          ], p.books.lineHeight) +
                        '</select>' +
                      '</div>' +
                      '<div class="rss-field">' +
                        '<label class="rss-label" for="rss-book-flow">' + escapeHtml(t.books.readingFlow) + '</label>' +
                        '<select id="rss-book-flow" class="rss-select" data-rss-field="books.readingFlow">' +
                          renderSelectOptions([
                            { value: 'paged', label: 'Book Pages (Arrow Keys, Swipe, or Tap)' },
                            { value: 'scroll', label: 'Continuous Vertical Scroll' }
                          ], p.books.readingFlow) +
                        '</select>' +
                      '</div>' +
                      '<div class="rss-field">' +
                        '<label class="rss-label" for="rss-book-spread">' + escapeHtml(t.books.pageSpread) + '</label>' +
                        '<select id="rss-book-spread" class="rss-select" data-rss-field="books.pageSpread">' +
                          renderSelectOptions([
                            { value: 'auto', label: 'Two Pages Side by Side on Wide Screens' },
                            { value: 'single', label: 'Single Centered Page' }
                          ], p.books.pageSpread) +
                        '</select>' +
                      '</div>' +
                      '<div class="rss-field">' +
                        '<label class="rss-label" for="rss-book-focus">' + escapeHtml(t.books.lineFocus) + '</label>' +
                        '<select id="rss-book-focus" class="rss-select" data-rss-field="books.lineFocusMode">' +
                          renderSelectOptions([
                            { value: 'off', label: 'Off (Default)' },
                            { value: 'narrow', label: 'Focused Band (1–2 Lines)' },
                            { value: 'wide', label: 'Paragraph Band (3–5 Lines)' }
                          ], p.books.lineFocusMode) +
                        '</select>' +
                      '</div>' +
                      '<div class="rss-field">' +
                        '<label class="rss-label" for="rss-book-footer">' + escapeHtml(t.books.footerStatus) + '</label>' +
                        '<select id="rss-book-footer" class="rss-select" data-rss-field="books.footerStatusMode">' +
                          renderSelectOptions([
                            { value: 'pages', label: 'Page Numbers & Percent' },
                            { value: 'time', label: 'Estimated Time Left in Chapter & Book' },
                            { value: 'minimal', label: 'Minimal Quiet Percent' }
                          ], p.books.footerStatusMode) +
                        '</select>' +
                      '</div>' +
                      '<div class="rss-field">' +
                        '<label class="rss-label" for="rss-book-width">' + escapeHtml(t.books.width) + '</label>' +
                        '<select id="rss-book-width" class="rss-select" data-rss-field="books.width">' +
                          renderSelectOptions([
                            { value: 'default', label: 'Standard Book Margin' },
                            { value: 'wide', label: 'Wide Reading Margin' },
                            { value: 'full', label: 'Full Window Width' }
                          ], p.books.width) +
                        '</select>' +
                      '</div>' +
                      '<div class="rss-field">' +
                        '<label class="rss-label" for="rss-book-trans">' + escapeHtml(t.books.translation) + '</label>' +
                        '<select id="rss-book-trans" class="rss-select" data-rss-field="books.translationMode">' +
                          renderSelectOptions([
                            { value: 'original', label: 'Original Phrase (Tap to Translate)' },
                            { value: 'translated', label: 'Translated Phrase (Tap for Original)' }
                          ], p.books.translationMode) +
                        '</select>' +
                      '</div>' +
                      '<div class="rss-field">' +
                        '<label class="rss-label" for="rss-book-launch">' + escapeHtml(t.books.launch) + '</label>' +
                        '<select id="rss-book-launch" class="rss-select" data-rss-field="books.launchBehavior">' +
                          renderSelectOptions([
                            { value: 'home', label: 'Open Library Shelf' },
                            { value: 'resume', label: 'Resume Last Read Chapter' }
                          ], p.books.launchBehavior) +
                        '</select>' +
                      '</div>' +
                    '</div>' +
                    '<div class="rss-toggle-list">' +
                      '<label class="rss-toggle-row"><span class="rss-label">' + escapeHtml(t.books.audioToggle) + '</span>' +
                        '<input type="checkbox" class="rss-checkbox" data-rss-check="books.autoPlayAudio"' + (p.books.autoPlayAudio ? ' checked' : '') + ' /></label>' +
                      '<label class="rss-toggle-row"><span class="rss-label">' + escapeHtml(t.books.narrativeToggle) + '</span>' +
                        '<input type="checkbox" class="rss-checkbox" data-rss-check="books.customThemeEnabled"' + (p.books.customThemeEnabled ? ' checked' : '') + ' /></label>' +
                      '<label class="rss-toggle-row"><span class="rss-label">' + escapeHtml(t.books.windDownToggle) + '</span>' +
                        '<input type="checkbox" class="rss-checkbox" data-rss-check="books.eveningWindDown"' + (p.books.eveningWindDown ? ' checked' : '') + ' /></label>' +
                      '<label class="rss-toggle-row"><span class="rss-label">' + escapeHtml(t.books.offlineCtaToggle) + '</span>' +
                        '<input type="checkbox" class="rss-checkbox" data-rss-check="books.showOfflineCta"' + (p.books.showOfflineCta ? ' checked' : '') + ' /></label>' +
                    '</div>' +
                  '</div>' +
                '</section>' +

                /* TAB 4: THE LISTENING ROOM */
                '<section class="rss-section" data-rss-section="music"' + (activeTab === 'music' ? '' : ' hidden') + '>' +
                  '<div class="rss-card">' +
                    '<div class="rss-card-header">' +
                      '<span class="rss-eyebrow">' + escapeHtml(t.music.eyebrow) + '</span>' +
                      '<h2 class="rss-card-title">' + escapeHtml(t.music.title) + '</h2>' +
                      '<p class="rss-card-desc">' + escapeHtml(t.music.desc) + '</p>' +
                    '</div>' +
                    '<span class="rss-label" style="display:block;margin-bottom:0.55rem;">' + escapeHtml(t.music.dspTitle) + '</span>' +
                    '<div class="rss-choice-grid rss-choice-grid-compact" style="margin-bottom:1.25rem;">' + dspHtml + '</div>' +
                    '<span class="rss-label" style="display:block;margin-bottom:0.55rem;">' + escapeHtml(t.music.paletteTitle) + '</span>' +
                    '<div class="rss-choice-grid rss-choice-grid-compact" style="margin-bottom:1.25rem;">' + musicPaletteHtml + '</div>' +
                    '<div class="rss-form-grid">' +
                      '<div class="rss-field">' +
                        '<label class="rss-label" for="rss-music-color">' + escapeHtml(t.music.colorModeTitle) + '</label>' +
                        '<select id="rss-music-color" class="rss-select" data-rss-field="music.colorMode">' +
                          renderSelectOptions([
                            { value: 'auto', label: 'Match Device (Auto)' },
                            { value: 'light', label: 'Always Light Mode' },
                            { value: 'dark', label: 'Always Dark Mode' }
                          ], p.music.colorMode) +
                        '</select>' +
                      '</div>' +
                      '<div class="rss-field">' +
                        '<label class="rss-label" for="rss-music-quality">' + escapeHtml(t.music.qualityTitle) + '</label>' +
                        '<select id="rss-music-quality" class="rss-select" data-rss-field="music.streamingQuality">' +
                          renderSelectOptions([
                            { value: 'auto', label: 'Auto Smart Quality (High Quality on Wi-Fi)' },
                            { value: 'high', label: 'Always High Quality (320 kbps)' },
                            { value: 'saver', label: 'Data Saver (128 kbps)' }
                          ], p.music.streamingQuality) +
                        '</select>' +
                      '</div>' +
                      '<div class="rss-field">' +
                        '<label class="rss-label" for="rss-music-preset">' + escapeHtml(t.music.presetTitle) + '</label>' +
                        '<select id="rss-music-preset" class="rss-select" data-rss-field="music.soundPreset">' +
                          renderSelectOptions([
                            { value: 'studio', label: 'Studio Original' },
                            { value: 'vinyl', label: 'Warm Vinyl' },
                            { value: 'vocals', label: 'Clear Vocals' },
                            { value: 'night', label: 'Late-Night Soft' }
                          ], p.music.soundPreset) +
                        '</select>' +
                      '</div>' +
                      '<div class="rss-field">' +
                        '<label class="rss-label" for="rss-music-fade">' + escapeHtml(t.music.fadeTitle) + '</label>' +
                        '<select id="rss-music-fade" class="rss-select" data-rss-field="music.crossfadeSeconds">' +
                          renderSelectOptions([
                            { value: '0', label: 'Off (Pure Gapless)' },
                            { value: '2', label: 'Gentle (2 Seconds)' },
                            { value: '4', label: 'Smooth (4 Seconds)' },
                            { value: '6', label: 'Radio Blend (6 Seconds)' }
                          ], String(p.music.crossfadeSeconds)) +
                        '</select>' +
                      '</div>' +
                    '</div>' +
                    '<div class="rss-toggle-list">' +
                      '<label class="rss-toggle-row"><span class="rss-label">' + escapeHtml(t.music.autoplayToggle) + '</span>' +
                        '<input type="checkbox" class="rss-checkbox" data-rss-check="music.autoplayDeepLinks"' + (p.music.autoplayDeepLinks ? ' checked' : '') + ' /></label>' +
                    '</div>' +
                  '</div>' +
                '</section>' +

                /* TAB 5: BACKSTAGE & COMPANION WORLDS */
                '<section class="rss-section" data-rss-section="backstage"' + (activeTab === 'backstage' ? '' : ' hidden') + '>' +
                  '<div class="rss-card">' +
                    '<div class="rss-card-header">' +
                      '<span class="rss-eyebrow">' + escapeHtml(t.backstage.eyebrow) + '</span>' +
                      '<h2 class="rss-card-title">' + escapeHtml(t.backstage.title) + '</h2>' +
                      '<p class="rss-card-desc">' + escapeHtml(t.backstage.desc) + '</p>' +
                    '</div>' +
                    '<div class="rss-form-grid">' +
                      '<div class="rss-field">' +
                        '<label class="rss-label" for="rss-bs-scheme">' + escapeHtml(t.backstage.schemeTitle) + '</label>' +
                        '<select id="rss-bs-scheme" class="rss-select" data-rss-field="backstage.colorScheme">' +
                          renderSelectOptions([
                            { value: 'system', label: 'Match Device (Auto)' },
                            { value: 'light', label: 'Light' },
                            { value: 'dark', label: 'Dark' }
                          ], p.backstage.colorScheme) +
                        '</select>' +
                      '</div>' +
                      '<div class="rss-field">' +
                        '<label class="rss-label" for="rss-bs-style">' + escapeHtml(t.backstage.styleTitle) + '</label>' +
                        '<select id="rss-bs-style" class="rss-select" data-rss-field="backstage.visualStyle">' +
                          renderSelectOptions([
                            { value: 'default', label: 'Default — Crisp Archival' },
                            { value: 'awesome', label: 'Expressive Playbill' },
                            { value: 'glossy', label: 'Screening Room' },
                            { value: 'mellow', label: 'Warm Reading Lamp' },
                            { value: 'premium', label: 'Editorial Press' }
                          ], p.backstage.visualStyle) +
                        '</select>' +
                      '</div>' +
                      '<div class="rss-field">' +
                        '<label class="rss-label" for="rss-bs-palette">' + escapeHtml(t.backstage.paletteTitle) + '</label>' +
                        '<select id="rss-bs-palette" class="rss-select" data-rss-field="backstage.palette">' +
                          renderSelectOptions([
                            { value: 'default', label: 'Slate & Crimson' },
                            { value: 'elegant', label: 'Ivory & Charcoal' },
                            { value: 'natural', label: 'Botanical Stone' },
                            { value: 'vogue', label: 'Theatrical Noir' }
                          ], p.backstage.palette) +
                        '</select>' +
                      '</div>' +
                    '</div>' +
                  '</div>' +
                '</section>' +

                /* TAB 6: DEVICES, DESKTOP HANDOFF & OPTIONAL BACKUP */
                '<section class="rss-section" data-rss-section="sync"' + (activeTab === 'sync' ? '' : ' hidden') + '>' +
                  '<div class="rss-card">' +
                    '<div class="rss-card-header">' +
                      '<span class="rss-eyebrow">' + escapeHtml(t.sync.eyebrow) + '</span>' +
                      '<h2 class="rss-card-title">' + escapeHtml(t.sync.autoTitle) + '</h2>' +
                      '<p class="rss-card-desc">' + escapeHtml(t.sync.autoDesc) + '</p>' +
                    '</div>' +
                    '<div class="rss-actions">' +
                      '<a class="rss-btn rss-btn-primary" href="' + escapeHtml(desktopDeepLink) + '" data-rss-desktop-sync="true">' +
                        iconSvg('desktop', 18) +
                        '<span>' + escapeHtml(t.sync.desktopBtn) + '</span>' +
                      '</a>' +
                      '<button type="button" class="rss-btn" data-rss-copy-sync-link="true">' +
                        iconSvg('sync', 18) +
                        '<span>' + escapeHtml(t.sync.copyLinkBtn) + '</span>' +
                      '</button>' +
                    '</div>' +
                    '<p class="rss-hint" style="margin:0.65rem 0 0;">' + escapeHtml(t.sync.desktopHint) + '</p>' +
                    '<div class="rss-sync-box" data-rss-sync-link-box hidden>' +
                      '<input type="text" class="rss-input" data-rss-sync-link-input readonly aria-label="' + escapeHtml(trOpt(p.general.locale, 'Sync Link')) + '" />' +
                    '</div>' +
                  '</div>' +
                  '<div class="rss-card">' +
                    '<div class="rss-card-header">' +
                      '<h2 class="rss-card-title">' + escapeHtml(t.sync.backupTitle) + '</h2>' +
                      '<p class="rss-card-desc">' + escapeHtml(t.sync.backupDesc) + '</p>' +
                    '</div>' +
                    '<div class="rss-actions">' +
                      '<button type="button" class="rss-btn" data-rss-export="true">' +
                        iconSvg('download', 18) +
                        '<span>' + escapeHtml(t.sync.exportBtn) + '</span>' +
                      '</button>' +
                      '<button type="button" class="rss-btn" data-rss-import-btn="true">' +
                        iconSvg('upload', 18) +
                        '<span>' + escapeHtml(t.sync.importBtn) + '</span>' +
                      '</button>' +
                      '<input type="file" accept=".json,application/json" data-rss-import-file hidden />' +
                      '<button type="button" class="rss-btn rss-btn-danger" data-rss-reset="true" style="margin-left:auto;">' +
                        escapeHtml(t.sync.resetBtn) +
                      '</button>' +
                    '</div>' +
                  '</div>' +
                '</section>' +

              '</div>' +
            '</div>' +
          '</div>';

        this._bindEvents();
      }

      _bindEvents() {
        var self = this;

        /* Tab Buttons */
        var tabBtns = this.querySelectorAll('[data-rss-tab]');
        for (var i = 0; i < tabBtns.length; i++) {
          tabBtns[i].addEventListener('click', function () {
            var nextTab = this.getAttribute('data-rss-tab');
            self._activeTab = nextTab;
            if (typeof location !== 'undefined' && location.hostname === 'settings.raggiesoft.com') {
              try { history.replaceState(null, '', '#' + nextTab); } catch (_e) {}
            }
            self._render();
          });
        }

        /* Language Cards */
        var locBtns = this.querySelectorAll('[data-rss-set-locale]');
        for (var li = 0; li < locBtns.length; li++) {
          locBtns[li].addEventListener('click', function () {
            var code = this.getAttribute('data-rss-set-locale');
            var next = normalizePreferences(currentPrefs);
            next.general.locale = code;
            self._showToast(getUiCopy(code).savedToast);
            savePreferences(next, { handleLocaleSwitch: true });
          });
        }

        /* Overall Brightness Cards */
        var colBtns = this.querySelectorAll('[data-rss-general-color]');
        for (var ci = 0; ci < colBtns.length; ci++) {
          colBtns[ci].addEventListener('click', function () {
            var mode = this.getAttribute('data-rss-general-color');
            var next = normalizePreferences(currentPrefs);
            next.general.colorMode = mode;
            self._showToast(getUiCopy().savedToast);
            savePreferences(next);
          });
        }

        /* Unify Brightness Across Apps Button */
        var unifyBtn = this.querySelector('[data-rss-unify-colors]');
        if (unifyBtn) {
          unifyBtn.addEventListener('click', function () {
            var next = normalizePreferences(currentPrefs);
            var m = next.general.colorMode;
            next.books.theme = m === 'sepia' ? 'sepia' : m;
            next.music.colorMode = m === 'sepia' ? 'auto' : m;
            if (m === 'sepia') next.music.theme = 'sepia';
            next.backstage.colorScheme = (m === 'light' || m === 'dark') ? m : 'system';
            if (m === 'sepia') next.backstage.visualStyle = 'mellow';
            self._showToast(getUiCopy().savedToast);
            savePreferences(next);
          });
        }

        /* Top Bar Layout Cards */
        var uiBtns = this.querySelectorAll('[data-rss-ui-mode]');
        for (var ui = 0; ui < uiBtns.length; ui++) {
          uiBtns[ui].addEventListener('click', function () {
            var m = this.getAttribute('data-rss-ui-mode');
            var next = normalizePreferences(currentPrefs);
            next.layout.consumerDefaultUiMode = m;
            self._showToast(getUiCopy().savedToast);
            savePreferences(next);
          });
        }

        /* Music DSP & Palette Cards */
        var dspBtns = this.querySelectorAll('[data-rss-music-dsp]');
        for (var di = 0; di < dspBtns.length; di++) {
          dspBtns[di].addEventListener('click', function () {
            var dsp = this.getAttribute('data-rss-music-dsp');
            var next = normalizePreferences(currentPrefs);
            next.music.preferredDsp = dsp;
            self._showToast(getUiCopy().savedToast);
            savePreferences(next);
          });
        }

        var mpBtns = this.querySelectorAll('[data-rss-music-theme]');
        for (var mi = 0; mi < mpBtns.length; mi++) {
          mpBtns[mi].addEventListener('click', function () {
            var th = this.getAttribute('data-rss-music-theme');
            var next = normalizePreferences(currentPrefs);
            next.music.theme = th;
            self._showToast(getUiCopy().savedToast);
            savePreferences(next);
          });
        }

        /* Font Size Stepper */
        var stepBtns = this.querySelectorAll('[data-rss-font-step]');
        for (var si = 0; si < stepBtns.length; si++) {
          stepBtns[si].addEventListener('click', function () {
            var delta = parseFloat(this.getAttribute('data-rss-font-step')) || 0;
            var next = normalizePreferences(currentPrefs);
            next.books.fontSize = clampFontSize(next.books.fontSize + delta);
            self._showToast(getUiCopy().savedToast);
            savePreferences(next);
          });
        }

        var resetFontBtn = this.querySelector('[data-rss-font-reset]');
        if (resetFontBtn) {
          resetFontBtn.addEventListener('click', function () {
            var next = normalizePreferences(currentPrefs);
            next.books.fontSize = 1.15;
            self._showToast(getUiCopy().savedToast);
            savePreferences(next);
          });
        }

        /* `<select data-rss-field="group.key">` */
        var selects = this.querySelectorAll('[data-rss-field]');
        for (var fi = 0; fi < selects.length; fi++) {
          selects[fi].addEventListener('change', function () {
            var parts = (this.getAttribute('data-rss-field') || '').split('.');
            if (parts.length !== 2) return;
            var next = normalizePreferences(currentPrefs);
            var val = this.value;
            if (parts[0] === 'music' && parts[1] === 'crossfadeSeconds') val = Number(val);
            next[parts[0]][parts[1]] = val;
            self._showToast(getUiCopy().savedToast);
            savePreferences(next);
          });
        }

        /* `<input type="checkbox" data-rss-check="group.key">` */
        var checks = this.querySelectorAll('[data-rss-check]');
        for (var chi = 0; chi < checks.length; chi++) {
          checks[chi].addEventListener('change', function () {
            var parts = (this.getAttribute('data-rss-check') || '').split('.');
            if (parts.length !== 2) return;
            var next = normalizePreferences(currentPrefs);
            next[parts[0]][parts[1]] = Boolean(this.checked);
            self._showToast(getUiCopy().savedToast);
            savePreferences(next);
          });
        }

        /* Copy Cross-Device Sync Link */
        var copyBtn = this.querySelector('[data-rss-copy-sync-link]');
        if (copyBtn) {
          copyBtn.addEventListener('click', function () {
            var url = buildSyncUrl(currentPrefs);
            var box = self.querySelector('[data-rss-sync-link-box]');
            var inp = self.querySelector('[data-rss-sync-link-input]');
            if (box && inp) {
              inp.value = url;
              box.hidden = false;
              inp.select();
            }
            if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
              navigator.clipboard.writeText(url).catch(function () {});
            }
            self._showToast(getUiCopy().sync.copyLinkDone);
          });
        }

        /* Export Backup File */
        var exportBtn = this.querySelector('[data-rss-export]');
        if (exportBtn) {
          exportBtn.addEventListener('click', function () {
            exportPreferencesFile();
            self._showToast(getUiCopy().savedToast);
          });
        }

        /* Import Backup File */
        var importBtn = this.querySelector('[data-rss-import-btn]');
        var importInput = this.querySelector('[data-rss-import-file]');
        if (importBtn && importInput) {
          importBtn.addEventListener('click', function () { importInput.click(); });
          importInput.addEventListener('change', function () {
            var file = importInput.files && importInput.files[0];
            if (!file) return;
            var reader = new FileReader();
            reader.onload = function () {
              try {
                var parsed = JSON.parse(String(reader.result || ''));
                savePreferences(parsed, { handleLocaleSwitch: true });
                self._showToast(getUiCopy().savedToast);
              } catch (_e) {}
            };
            reader.readAsText(file);
          });
        }

        /* Factory Reset */
        var resetBtn = this.querySelector('[data-rss-reset]');
        if (resetBtn) {
          resetBtn.addEventListener('click', function () {
            var copy = getUiCopy();
            if (typeof window !== 'undefined' && window.confirm(copy.resetConfirm)) {
              var fresh = createDefaultPreferences();
              fresh.general.locale = currentPrefs.general.locale;
              savePreferences(fresh);
              self._showToast(copy.resetDone);
            }
          });
        }
      }
    }

    customElements.define('rs-settings-panel', RaggieSoftSettingsPanel);
  }

  /* ------------------------------------------------------------------------
   * SECTION 8: IN-PWA MODAL DIALOG LAUNCHER & PUBLIC `window.RaggieSoftSettings` API
   * ------------------------------------------------------------------------ */
  var activeDialog = null;

  function openSettingsModal(options) {
    if (typeof document === 'undefined') return;
    ensureStylesheetLoaded();
    var opts = options || {};
    var tab = opts.tab || opts.section || 'general';
    var t = getUiCopy();

    if (!activeDialog || !document.body.contains(activeDialog)) {
      activeDialog = document.createElement('dialog');
      activeDialog.className = 'rss-modal-dialog';
      activeDialog.setAttribute('aria-label', t.modalTitle);
      activeDialog.innerHTML =
        '<div class="rss-modal-header">' +
          '<h2 class="rss-modal-title">' + escapeHtml(t.modalTitle) + '</h2>' +
          '<button type="button" class="rss-btn" data-rss-modal-close="true">' +
            iconSvg('close', 16) +
            '<span>' + escapeHtml(t.closeBtn) + '</span>' +
          '</button>' +
        '</div>' +
        '<div class="rss-modal-body">' +
          '<rs-settings-panel default-tab="' + escapeHtml(tab) + '"></rs-settings-panel>' +
        '</div>';
      document.body.appendChild(activeDialog);

      var closeBtn = activeDialog.querySelector('[data-rss-modal-close]');
      if (closeBtn) {
        closeBtn.addEventListener('click', function () {
          try { activeDialog.close(); } catch (_e) { activeDialog.open = false; }
        });
      }
      activeDialog.addEventListener('click', function (ev) {
        if (ev.target === activeDialog) {
          try { activeDialog.close(); } catch (_e) { activeDialog.open = false; }
        }
      });
    } else {
      var panel = activeDialog.querySelector('rs-settings-panel');
      if (panel && typeof panel.setActiveTab === 'function') {
        panel.setActiveTab(tab);
      }
    }

    try {
      if (!activeDialog.open) activeDialog.showModal();
    } catch (_e) {
      activeDialog.setAttribute('open', 'open');
    }
  }

  function buildSyncUrl(prefs) {
    return 'https://settings.raggiesoft.com/?sync=' + encodeCompactToken(prefs || currentPrefs);
  }

  function buildDesktopDeepLink(prefs) {
    return 'raggiesoft-settings://apply?s=' + encodeCompactToken(prefs || currentPrefs);
  }

  function exportPreferencesFile() {
    if (typeof document === 'undefined') return;
    var payload = JSON.stringify(currentPrefs, null, 2);
    var blob = new Blob([payload], { type: 'application/json;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'raggiesoft-preferences.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  if (typeof window !== 'undefined') {
    window.RaggieSoftSettings = {
      __loaded: true,
      get: function () { return normalizePreferences(currentPrefs); },
      set: function (partialOrFull, options) {
        var base = normalizePreferences(currentPrefs);
        if (partialOrFull && typeof partialOrFull === 'object') {
          if (partialOrFull.general) Object.assign(base.general, partialOrFull.general);
          if (partialOrFull.layout) Object.assign(base.layout, partialOrFull.layout);
          if (partialOrFull.books) Object.assign(base.books, partialOrFull.books);
          if (partialOrFull.music) Object.assign(base.music, partialOrFull.music);
          if (partialOrFull.backstage) Object.assign(base.backstage, partialOrFull.backstage);
        }
        return savePreferences(base, options);
      },
      subscribe: function (fn) {
        if (typeof fn !== 'function') return function () {};
        subscribers.push(fn);
        return function () {
          var idx = subscribers.indexOf(fn);
          if (idx !== -1) subscribers.splice(idx, 1);
        };
      },
      openModal: openSettingsModal,
      isStandalonePwa: isStandalonePwa,
      encodeCompactToken: encodeCompactToken,
      decodeCompactToken: decodeCompactToken,
      buildSyncUrl: buildSyncUrl,
      buildDesktopDeepLink: buildDesktopDeepLink,
      exportFile: exportPreferencesFile
    };
  }
})();
