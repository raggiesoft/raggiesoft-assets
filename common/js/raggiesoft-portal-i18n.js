/**
 * @license MIT
 * ============================================================================
 * READ-ALONG TEACHING GUIDE (100-LEVEL COURSE EDITION)
 * ============================================================================
 * File: /common/js/raggiesoft-portal-i18n.js
 * Role: Shared 9-Language Consumer Portal UI Chrome Localization Engine
 * Hosted At: https://assets.raggiesoft.com/common/js/raggiesoft-portal-i18n.js
 *
 * WHAT THIS FILE DOES (PLAIN-ENGLISH OVERVIEW):
 *   Synchronizes `<html lang="...">`, Valdauràn `notranslate` protection, and
 *   reversible 9-language UI chrome localization across `raggiesoft.com` inner
 *   pages and all companion `*.raggiesoft.com` consumer & worldbuilding portals
 *   (`updates.`, `greatbeyond.`, `waystation.`, `crossroads.`, `jessica.`,
 *   `engineroom.`, `stardust.`, `lore.`, `corporate.`, `nebulae.`, and
 *   `storetrainer.`):
 *     1. `en-us`       — English (US)
 *     2. `x-valdauran` — Valdauràn (`translate="no"` + `notranslate`)
 *     3. `fr-ca`       — Français (Canada)
 *     4. `en-gb`       — English (UK)
 *     5. `en-ca`       — English (Canada)
 *     6. `de`          — Deutsch
 *     7. `fr`          — Français
 *     8. `cs`          — Čeština
 *     9. `la`          — Latina (Romana)
 *
 *   THREE-TIER MULTILINGUAL CHARTER BOUNDARY:
 *     - Runs ONLY on `raggiesoft.com` and `*.raggiesoft.com` consumer sites.
 *     - Explicitly exits immediately on `raggiesoft.dev`,
 *       `michaelpragsdale.com`, and `raggiesoftstudio.com`.
 *     - Strictly skips authored story prose, Cloudbrook Hollow dispatch prose,
 *       code listings, and self-localized components (`.dispatch-prose`,
 *       `.novel-prose`, `.story-content`, `.markdown-body`, `.bs-article-prose`,
 *       `.er-lore-prose`, `pre`, `code`, `rs-ui-shell`, `rs-settings-panel`,
 *       `.rs-network-bar`).
 * ============================================================================
 */
(function () {
  'use strict';

  // Option 2 Network Language Policy:
  // Every RaggieSoft property except the two *Keys to Pieralta* worldbuilding portals
  // (`valdaura.raggiesoft.com` and `pieralta.raggiesoft.com`) operates strictly in `en-US`.
  // Enforce `<html lang="en-US">`, clear any stale `notranslate` protection left over from
  // earlier cookies, and exit immediately with zero DOM mutation overhead!
  var host = '';
  try {
    host = String((window.location && window.location.hostname) || '').toLowerCase().replace(/^www\./, '');
  } catch (e) {}
  if (host !== 'valdaura.raggiesoft.com' && host !== 'pieralta.raggiesoft.com') {
    try {
      if (document && document.documentElement) {
        document.documentElement.setAttribute('lang', 'en-US');
        document.documentElement.removeAttribute('translate');
        document.documentElement.classList.remove('notranslate');
      }
    } catch (_e0) {}
    return;
  }
  return;

  var SUPPORTED = {
    'en-us': 'en-US',
    'x-valdauran': 'x-valdauran',
    'fr-ca': 'fr-CA',
    'en-gb': 'en-GB',
    'en-ca': 'en-CA',
    'de': 'de',
    'fr': 'fr',
    'cs': 'cs',
    'la': 'la'
  };

  function normalizeLocale(raw) {
    if (!raw || typeof raw !== 'string') return 'en-us';
    var cleaned = raw.trim().toLowerCase().replace(/_/g, '-');
    if (SUPPORTED[cleaned]) return cleaned;
    if (cleaned === 'valdauran') return 'x-valdauran';
    return 'en-us';
  }

  function detectActiveLocale() {
    try {
      if (window.RaggieSoftI18n && typeof window.RaggieSoftI18n.getLocale === 'function') {
        return normalizeLocale(window.RaggieSoftI18n.getLocale());
      }
    } catch (e) {}
    try {
      var m = (document.cookie || '').match(/(?:^|;\s*)rs_valdaura_locale=([^;]+)/);
      if (m && m[1]) return normalizeLocale(decodeURIComponent(m[1]));
    } catch (e2) {}
    try {
      var ls = window.localStorage ? window.localStorage.getItem('rs_valdaura_locale') : '';
      if (ls) return normalizeLocale(ls);
    } catch (e3) {}
    return 'en-us';
  }

  function syncDocumentLangMeta(locale) {
    var root = document.documentElement;
    if (!root) return;
    var bcp = SUPPORTED[locale] || 'en-US';
    root.setAttribute('lang', bcp);
    root.setAttribute('data-site-locale', locale);
    var existingMeta = document.querySelector('meta[name="google"][data-rs-valdauran-notranslate]');
    if (locale === 'x-valdauran') {
      root.setAttribute('translate', 'no');
      root.classList.add('notranslate');
      if (!existingMeta && document.head) {
        var meta = document.createElement('meta');
        meta.setAttribute('name', 'google');
        meta.setAttribute('content', 'notranslate');
        meta.setAttribute('data-rs-valdauran-notranslate', '1');
        document.head.appendChild(meta);
      }
    } else {
      if (root.getAttribute('translate') === 'no') root.removeAttribute('translate');
      root.classList.remove('notranslate');
      if (existingMeta && existingMeta.parentNode) {
        existingMeta.parentNode.removeChild(existingMeta);
      }
    }
  }

  // Apply `<html lang>` and Valdauràn `notranslate` immediately before body rendering completes!
  syncDocumentLangMeta(detectActiveLocale());

  // Master UI Chrome Dictionary across all Tier B portals and Hub inner pages
  var PHRASES = {
    'x-valdauran': {
      // Universal Skip Links, Menu Toggles, Themes & Legal Footer
      'Skip to main content': 'Saltar al contengut principau',
      "Skip to Jessica's welcome guide": 'Saltar al guida d’acuèlh de Jessica',
      'Open menu': 'Dobrir lo menut',
      'Close menu': 'Tampar lo menut',
      'Open navigation menu': 'Dobrir lo menut de navigacion',
      'Close navigation menu': 'Tampar lo menut de navigacion',
      'Toggle navigation menu': 'Alternar lo menut de navigacion',
      'Toggle navigation': 'Alternar la navigacion',
      'Open Lore sections menu': 'Dobrir lo menut de Lore',
      'Close Lore sections menu': 'Tampar lo menut de Lore',
      'Home': 'Acuèlh',
      'Hub': 'Portau',
      'About': 'A Prepaus',
      '📜 About': '📜 A Prepaus',
      'Contact': 'Contacte',
      '✉️ Contact': '✉️ Contacte',
      'Auto': 'Auto',
      'Daylight': 'Lutz del Jorn',
      '☀️ Daylight': '☀️ Jorn',
      '🕯️ Lamp': '🕯️ Lampa',
      'Evening': 'Serada',
      'Starlight': 'Estelat',
      'Night Lamp': 'Lampa de Nuèch',
      'Daylight Page': 'Pagina de Jorn',
      '◐ Theme': '◐ Tèma',
      '🪐 Theme': '🪐 Tèma',
      '⏸ Motion': '⏸ Movement',
      '▶ Motion': '▶ Movement',
      '🎧 Listen ↗': '🎧 Escotar ↗',
      'Portfolio ↗': 'Pòrtfòlio ↗',
      'Privacy Policy': 'Politica de Confidencialitat',
      'Privacy Policy ↗': 'Politica de Confidencialitat ↗',
      '🔒 Privacy': '🔒 Confidencialitat',
      'RaggieSoft Privacy Policy': 'Politica de Confidencialitat RaggieSoft',
      'Terms of Service': 'Condicions d’Utilizacion',
      'Terms of Service ↗': 'Condicions d’Utilizacion ↗',
      'Terms & Licensing': 'Condicions & Licéncias',
      '⚖️ Terms': '⚖️ Condicions',
      'RaggieSoft Terms': 'Condicions RaggieSoft',
      'AI & Creative Process | RaggieSoft Governance': 'IA & Procès Creatiu | Governança RaggieSoft',
      'AI & Creative Process | RaggieSoft Governance ↗': 'IA & Procès Creatiu | Governança RaggieSoft ↗',
      'AI & Creative Process': 'IA & Procès Creatiu',
      'Fictitious Persons & Entities Disclaimer': 'Avís de Personas e Entitats Fictivas',
      'RaggieSoft Hub': 'Portau RaggieSoft',
      'RaggieSoft Home': 'Acuèlh RaggieSoft',
      'RaggieSoft Book Reader': 'Lector de Libres RaggieSoft',
      'RaggieSoft Book Reader ↗': 'Lector de Libres RaggieSoft ↗',
      'The Listening Room': 'La Sala d’Escota',
      'The Listening Room ↗': 'La Sala d’Escota ↗',
      'Backstage Archives ↗': 'Archivas Backstage ↗',
      'Ocean View Archives': 'Ocean View Archives',
      'Story Crossroads': 'Story Crossroads',
      'The Uncharted Waystation': 'The Uncharted Waystation',
      'Lore Encyclopedia': 'Enciclopèdia Lore',
      'RaggieSoft Ecosystem Directory': 'Annuari de l’Ecosistèma RaggieSoft',

      // Hub Sub-Headers (`raggiesoft.com/www`)
      'Explore Network': 'Explorar la Ret',
      'Stories, Music & Apps': 'Istòrias, Musica & Aplicacions',
      'Read Novels (Book Reader)': 'Legir los Romans (Lector de Libres)',
      'Stream Music (Listening Room)': 'Escotar la Musica (Sala d’Escota)',
      'Desktop Apps (Launcher)': 'Aplicacions (Lançador)',
      'Portfolio, Licensing & Safety': 'Pòrtfòlio, Licéncias & Seguretat',
      'Creator Portfolio & Hiring Hub': 'Pòrtfòlio del Creator',
      'Licensing & Commercial Sync': 'Licéncias & Sincronizacion Comerciala',
      'Job Scam Warning': 'Alèrta contra las Fraudas d’Emplec',
      'Governance': 'Governança',
      'Licenses (MIT/CC)': 'Licéncias (MIT/CC)',
      'Network Profiles': 'Perfils de la Ret',
      'The Core': 'Lo Còr',
      'The Architect (Portfolio)': 'L’Arquitècte (Pòrtfòlio)',
      'The Family (DevOps)': 'La Familha (Equipa)',
      'The Projects': 'Los Projèctes',
      'Case Studies': 'Estudis de Cas',
      'Operational Archives Overview': 'Vista d’Ensemble de las Archivas',
      'The Architect': 'L’Arquitècte',
      'Overview': 'Vista d’Ensemble',
      'Resume / CV': 'Curriculum / CV',
      'B2B Operations': 'Operacions & Licéncias',
      'Corporate Hub': 'Portau RaggieSoft Media',
      'Master Licensing': 'Licéncias Mèstras',
      'Commercial Portal': 'Portau Comerciau',
      'Infrastructure & Software': 'Infrastructura & Logiciaus',
      'Open Source Projects Hub': 'Projèctes de Còdi Dubèrt',

      // Updates (`updates.raggiesoft.com`)
      'Latest Dispatches': 'Darrièrs Despaches',
      'Full Chronological Ledger': 'Registre Cronologic Complet',
      'Meet Hallie & Jonah': 'Rencontrar Hallie & Jonah',
      'Newest Dispatch': 'Darrièr Despach',
      'Reset Filter': 'Reïnicializar lo Filtre',
      '← Newer': '← Mai Recents',
      'Older →': 'Mai Ancians →',
      'Back to Card Stream': 'Tornar al Flus de Cartas',
      'Atom XML Feed': 'Flus Atom XML',
      'JSON Feed': 'Flus JSON',
      'No.': 'N°',
      'Date & Time (Eastern)': 'Data & Ora (Èst)',
      'Release Dispatch': 'Despach de Publicacion',
      'Areas': 'Domenis',
      'Close ×': 'Tampar ×',
      'Expand Plate': 'Agrandir l’Imatge',
      'Read the Latest Dispatches': 'Legir los Darrièrs Despaches',
      'Visit The Uncharted Waystation': 'Visitar The Uncharted Waystation',
      'Visit Ocean View Archives': 'Visitar Ocean View Archives',
      'Go to Latest Studio Dispatches': 'Anar als Darrièrs Despaches',
      'Browse Full Ledger': 'Percórrer lo Registre Complet',
      'Open The Uncharted Waystation': 'Dobrir The Uncharted Waystation',

      // Great Beyond (`greatbeyond.raggiesoft.com`)
      'Grand Concourse Zero': 'Grand Concourse Zero',
      'Celestial Transit': 'Transpòrt Celèst',
      'Celestial Transit Network': 'Malhum de Transpòrt Celèst',
      'Sanctuary Districts': 'Quartièrs Santuaris',
      'The Great Beyond Library': 'Bibliotèca del Great Beyond',
      'Stationmaster’s Ledger': 'Registre del Cap de Gara',
      'The Stationmaster’s Ledger': 'Lo Registre del Cap de Gara',
      'Welcome to the Cathedral of Transit': 'Benvenguda a la Catedrala del Transpòrt',
      'Arrivals & District Departures': 'Arribadas & Partidas dels Quartièrs',
      'All Lines (6)': 'Totas las Linhas (6)',
      'Outer Arrivals (2)': 'Arribadas Exterioras (2)',
      'District Departures (4)': 'Partidas dels Quartièrs (4)',
      'Update Split-Flap Status': 'Actualizar lo Tablèu',
      'Bay / Track': 'Cai / Via',
      'Transit Line': 'Linha',
      'Corridor': 'Corredor',
      'Comfort & Access': 'Confort & Acès',
      'Status': 'Estat',
      'Read in Book Reader': 'Legir dins lo Lector de Libres',
      'Explore The Great Beyond Library': 'Explorar la Bibliotèca del Great Beyond',
      'Tour the Sanctuary Districts': 'Visitar los Quartièrs Santuaris',
      'Open Shelf in Book Reader': 'Dobrir lo Rai dins lo Lector de Libres',
      'Explore Where the Lines Lead': 'Explorar Ont Menan las Linhas',
      'Read Stationmaster Notes': 'Legir las Nòtas del Cap de Gara',
      'Return to Grand Concourse Zero': 'Tornar a Grand Concourse Zero',
      'Open The Great Beyond Library': 'Dobrir la Bibliotèca del Great Beyond',
      'Visit Network Waystation': 'Visitar la Halta de la Ret',

      // Waystation (`waystation.raggiesoft.com`)
      'Courtyard Astrolabe': 'Astrolabi de la Cort',
      'Keepers & Cast': 'Gardians & Personatges',
      'Two-World Story': 'Istòria dels Dos Monds',
      'All 16 Archways': 'Las 16 Arcadas',
      'Novels & Crossroads': 'Romans & Crossroads',
      'Music & Bands': 'Musica & Gropes',
      'Lore, Space & Backstage': 'Lore, Espaci & Backstage',
      'Home, Apps & Stories Behind': 'Acuèlh, Aplicacions & Colissas',
      'Astrolabe Role:': 'Ròtle d’Astrolabi :',
      'Everyday Stride & Gear:': 'Pas & Equipament :',
      'Full Keepers & Cast Dossier →': 'Dossièr Complet dels Gardians →',
      'Explore the 7-Act Three-Book Story →': 'Explorar l’Istòria en 7 Actes →',

      // Crossroads (`crossroads.raggiesoft.com`)
      'Interactive Branching Novels • Coequal Routes': 'Romans Interactius • Rotas d’Egala Valor',
      'Signpost Home': 'Acuèlh del Panèu',
      'Rowan & Iris': 'Rowan & Iris',
      'How It Works': 'Cossí Fonciona',
      '2-, 3- & 4-Way Seals': 'Sagèls a 2, 3 & 4 Vias',
      'Bookshelf': 'Bibliotèca',
      'Try a Crossroads': 'Ensajar una Crosada',

      // Jessica (`jessica.raggiesoft.com`)
      'Jessica • Keeper of the House': 'Jessica • Gardiana de l’Ostau',
      'Welcome Study': 'Burèu d’Acuèlh',
      'The Seed Story': 'L’Istòria Fondatritz',
      'Bear & Bug': 'Bear & Bug',
      'Kristin’s Origin': 'L’Origina de Kristin',
      'Project Stories': 'Istòrias dels Projèctes',
      'Books & Songs': 'Libres & Cançons',
      'Books & Interactive Stories': 'Libres & Istòrias Interactivas',
      'Front Door, Lore & Classics': 'Acuèlh, Lore & Classics',
      'Licensing & Media': 'Licéncias & Mèdias',

      // Engine Room & Stardust (`engineroom.` & `stardust.`)
      'Imprint of Michael P. Ragsdale': 'Marca Creativa de Michael P. Ragsdale',
      'Artists (7)': 'Artistas (7)',
      'Studio': 'Estudi',
      'Corporate': 'RaggieSoft Media',
      'Trust': ' Fiducia',
      'Miller Center': 'Centre Miller',
      'Licensing': 'Licéncias',
      '⚖️ Licensing': '⚖️ Licéncias',
      'ISRC (QTAHP)': 'ISRC (QTAHP)',
      'DSP': 'Plataformas',
      'The Band': 'Lo Grope',
      'Discography': 'Discografia',
      'Lore': 'Univèrs',
      'Story (64)': 'Istòria (64)',
      '🗂️ 64 Story Dossiers': '🗂️ 64 Dossièrs Narratius',
      'Fleet': 'Flòta',
      'Novel': 'Roman',
      'Closed Submission Policy': 'Politica de Non-Sollicitacion',
      'Real-World Imprint Disclosure': 'Mencion de Marca Reala',
      'Commercial Licensing': 'Licéncias Comercialas',
      '🏢 Commercial Sync Licensing': '🏢 Licéncias de Sincronizacion Comerciala',

      // Lore (`lore.raggiesoft.com`)
      '✦ Constellation Map': '✦ Carta de las Constellacions',
      'Constellation Map': 'Carta de las Constellacions',
      '● Characters': '● Personatges',
      'Characters': 'Personatges',
      '◆ Bands & Music': '◆ Gropes & Musica',
      'Bands & Discography': 'Gropes & Discografia',
      '■ Books': '■ Libres',
      'Ocean View Archives Books': 'Libres Ocean View Archives',
      '▲ Places & Transit': '▲ Lòcs & Transpòrts',
      'Places & Transit': 'Lòcs & Transpòrts',
      '⬡ Organizations': '⬡ Organizacions',
      'In-Universe Organizations': 'Organizacions de l’Univèrs',
      '⏳ Timeline': '⏳ Cronologia',
      'Universe Timeline': 'Cronologia de l’Univèrs',

      // Corporate (`corporate.raggiesoft.com`)
      'Sync Portal': 'Portau Sync',
      'Projects': 'Projèctes',
      'Stardust CMS': 'Stardust CMS',
      'Careers Notice': 'Avís d’Emplec',
      'Operations & Ecosystem Directory': 'Operacions & Annuari de l’Ecosistèma',
      'Security & Employment Notice': 'Avís de Seguretat & d’Emplec',
      'Single-Person Entity Notice': 'Entitat Individuala Unica',
      'Read Recruitment Scam Warning': 'Legir l’Alèrta contra las Fraudas de Recrutament',

      // Nebulae (`nebulae.raggiesoft.com`)
      '1996 Short Film & Caelum-IV Planetary Survey': 'Cortmetratge de 1996 & Exploracion de Caelum-IV',
      '01. Hatch Sensor Scan': '01. Captors de Sostà',
      '02. 4-Act Short Film': '02. Filme en 4 Actes',
      '03. Caelum-IV Lore': '03. Univèrs Caelum-IV',
      '04. Ad Astra Tribute': '04. Omenatge Ad Astra',
      'Theme: Cosmic Void (Dark)': 'Tèma : Vuèg Cosmic (Escur)',
      'Theme: LCARS Parchment (Light)': 'Tèma : Pergamin Clar',
      '🌌 Open Caelum-IV Planetary Survey': '🌌 Dobrir l’Exploracion de Caelum-IV',

      // StoreTrainer (`storetrainer.raggiesoft.com`)
      '🏠 Home & 1998 Story': '🏠 Acuèlh & Istòria de 1998',
      '🖼️ Screenshots & Tour': '🖼️ Capturas & Visita',
      '💾 Source Archive (v1.0 • v1.1 • v2.0)': '💾 Archiva del Còdi (v1.0 • v1.1 • v2.0)',
      '📦 Downloads & Upgrade Guide': '📦 Telecargaments & Guida'
    },

    'fr-ca': {
      'Skip to main content': 'Passer au contenu principal',
      "Skip to Jessica's welcome guide": 'Passer au guide d’accueil de Jessica',
      'Open menu': 'Ouvrir le menu',
      'Close menu': 'Fermer le menu',
      'Open navigation menu': 'Ouvrir le menu de navigation',
      'Close navigation menu': 'Fermer le menu de navigation',
      'Toggle navigation menu': 'Afficher ou masquer la navigation',
      'Toggle navigation': 'Afficher ou masquer la navigation',
      'Open Lore sections menu': 'Ouvrir le menu des sections Lore',
      'Close Lore sections menu': 'Fermer le menu des sections Lore',
      'Home': 'Accueil',
      'Hub': 'Portail',
      'About': 'À propos',
      '📜 About': '📜 À propos',
      'Contact': 'Contact',
      '✉️ Contact': '✉️ Contact',
      'Auto': 'Auto',
      'Daylight': 'Jour',
      '☀️ Daylight': '☀️ Jour',
      '🕯️ Lamp': '🕯️ Lampe',
      'Evening': 'Soirée',
      'Starlight': 'Nuit étoilée',
      'Night Lamp': 'Lampe de nuit',
      'Daylight Page': 'Page de jour',
      '◐ Theme': '◐ Thème',
      '🪐 Theme': '🪐 Thème',
      '⏸ Motion': '⏸ Mouvement',
      '▶ Motion': '▶ Mouvement',
      '🎧 Listen ↗': '🎧 Écouter ↗',
      'Portfolio ↗': 'Portfolio ↗',
      'Privacy Policy': 'Politique de confidentialité',
      'Privacy Policy ↗': 'Politique de confidentialité ↗',
      '🔒 Privacy': '🔒 Confidentialité',
      'RaggieSoft Privacy Policy': 'Politique de confidentialité RaggieSoft',
      'Terms of Service': 'Conditions d’utilisation',
      'Terms of Service ↗': 'Conditions d’utilisation ↗',
      'Terms & Licensing': 'Conditions et licences',
      '⚖️ Terms': '⚖️ Conditions',
      'RaggieSoft Terms': 'Conditions RaggieSoft',
      'AI & Creative Process | RaggieSoft Governance': 'IA et démarche créative | Gouvernance RaggieSoft',
      'AI & Creative Process | RaggieSoft Governance ↗': 'IA et démarche créative | Gouvernance RaggieSoft ↗',
      'AI & Creative Process': 'IA et démarche créative',
      'Fictitious Persons & Entities Disclaimer': 'Avis relatif aux personnes et entités fictives',
      'RaggieSoft Hub': 'Portail RaggieSoft',
      'RaggieSoft Home': 'Accueil RaggieSoft',
      'RaggieSoft Book Reader': 'Lecteur de livres RaggieSoft',
      'RaggieSoft Book Reader ↗': 'Lecteur de livres RaggieSoft ↗',
      'The Listening Room': 'La Salle d’écoute',
      'The Listening Room ↗': 'La Salle d’écoute ↗',
      'Backstage Archives ↗': 'Archives Backstage ↗',
      'Lore Encyclopedia': 'Encyclopédie Lore',
      'RaggieSoft Ecosystem Directory': 'Répertoire de l’écosystème RaggieSoft',

      'Explore Network': 'Explorer le réseau',
      'Stories, Music & Apps': 'Histoires, musique et applis',
      'Read Novels (Book Reader)': 'Lire les romans (Lecteur de livres)',
      'Stream Music (Listening Room)': 'Écouter la musique (Salle d’écoute)',
      'Desktop Apps (Launcher)': 'Applis de bureau (Lanceur)',
      'Portfolio, Licensing & Safety': 'Portfolio, licences et sécurité',
      'Creator Portfolio & Hiring Hub': 'Portfolio du créateur',
      'Licensing & Commercial Sync': 'Licences et synchronisation commerciale',
      'Job Scam Warning': 'Alerte aux fraudes d’emploi',
      'Governance': 'Gouvernance',
      'Licenses (MIT/CC)': 'Licences (MIT/CC)',
      'Network Profiles': 'Profils du réseau',
      'The Core': 'Le cœur',
      'The Architect (Portfolio)': 'L’Architecte (Portfolio)',
      'The Family (DevOps)': 'La Famille (Équipe)',
      'The Projects': 'Les projets',
      'Case Studies': 'Études de cas',
      'Operational Archives Overview': 'Aperçu des archives opérationnelles',
      'The Architect': 'L’Architecte',
      'Overview': 'Aperçu',
      'Resume / CV': 'Curriculum / CV',
      'B2B Operations': 'Opérations et licences',
      'Corporate Hub': 'Portail RaggieSoft Media',
      'Master Licensing': 'Licences maîtresses',
      'Commercial Portal': 'Portail commercial',
      'Infrastructure & Software': 'Infrastructure et logiciels',
      'Open Source Projects Hub': 'Projets à code ouvert',

      'Latest Dispatches': 'Dernières dépêches',
      'Full Chronological Ledger': 'Registre chronologique complet',
      'Meet Hallie & Jonah': 'Rencontrer Hallie et Jonah',
      'Newest Dispatch': 'Dernière dépêche',
      'Reset Filter': 'Réinitialiser le filtre',
      '← Newer': '← Plus récentes',
      'Older →': 'Plus anciennes →',
      'Back to Card Stream': 'Retour au fil des cartes',
      'Atom XML Feed': 'Flux Atom XML',
      'JSON Feed': 'Flux JSON',
      'No.': 'N°',
      'Date & Time (Eastern)': 'Date et heure (Est)',
      'Release Dispatch': 'Dépêche de publication',
      'Areas': 'Domaines',
      'Close ×': 'Fermer ×',
      'Expand Plate': 'Agrandir l’image',
      'Read the Latest Dispatches': 'Lire les dernières dépêches',
      'Visit The Uncharted Waystation': 'Visiter The Uncharted Waystation',
      'Visit Ocean View Archives': 'Visiter Ocean View Archives',
      'Go to Latest Studio Dispatches': 'Aller aux dernières dépêches',
      'Browse Full Ledger': 'Parcourir le registre complet',
      'Open The Uncharted Waystation': 'Ouvrir The Uncharted Waystation',

      'Celestial Transit': 'Transport céleste',
      'Celestial Transit Network': 'Réseau de transport céleste',
      'Sanctuary Districts': 'Quartiers sanctuaires',
      'The Great Beyond Library': 'Bibliothèque du Great Beyond',
      'Stationmaster’s Ledger': 'Registre du chef de gare',
      'The Stationmaster’s Ledger': 'Le registre du chef de gare',
      'Welcome to the Cathedral of Transit': 'Bienvenue dans la Cathédrale du transport',
      'Arrivals & District Departures': 'Arrivées et départs des quartiers',
      'All Lines (6)': 'Toutes les lignes (6)',
      'Outer Arrivals (2)': 'Arrivées extérieures (2)',
      'District Departures (4)': 'Départs des quartiers (4)',
      'Update Split-Flap Status': 'Actualiser le tableau',
      'Bay / Track': 'Quai / Voie',
      'Transit Line': 'Ligne',
      'Corridor': 'Corridor',
      'Comfort & Access': 'Confort et accès',
      'Status': 'État',
      'Read in Book Reader': 'Lire dans le Lecteur de livres',
      'Explore The Great Beyond Library': 'Explorer la Bibliothèque du Great Beyond',
      'Tour the Sanctuary Districts': 'Visiter les quartiers sanctuaires',
      'Open Shelf in Book Reader': 'Ouvrir le rayon dans le Lecteur de livres',
      'Explore Where the Lines Lead': 'Découvrir où mènent les lignes',
      'Read Stationmaster Notes': 'Lire les notes du chef de gare',
      'Return to Grand Concourse Zero': 'Retourner à Grand Concourse Zero',
      'Open The Great Beyond Library': 'Ouvrir la Bibliothèque du Great Beyond',
      'Visit Network Waystation': 'Visiter le Relais du réseau',

      'Courtyard Astrolabe': 'Astrolabe de la cour',
      'Keepers & Cast': 'Gardiens et personnages',
      'Two-World Story': 'Récit des deux mondes',
      'All 16 Archways': 'Les 16 arches',
      'Novels & Crossroads': 'Romans et Crossroads',
      'Music & Bands': 'Musique et groupes',
      'Lore, Space & Backstage': 'Lore, espace et Backstage',
      'Home, Apps & Stories Behind': 'Accueil, applis et coulisses',
      'Astrolabe Role:': 'Rôle de l’astrolabe :',
      'Everyday Stride & Gear:': 'Démarche et équipement :',
      'Full Keepers & Cast Dossier →': 'Dossier complet des gardiens →',
      'Explore the 7-Act Three-Book Story →': 'Explorer le récit en 7 actes →',

      'Interactive Branching Novels • Coequal Routes': 'Romans interactifs • Routes d’égale valeur',
      'Signpost Home': 'Accueil du carrefour',
      'Rowan & Iris': 'Rowan et Iris',
      'How It Works': 'Fonctionnement',
      '2-, 3- & 4-Way Seals': 'Sceaux à 2, 3 et 4 voies',
      'Bookshelf': 'Bibliothèque',
      'Try a Crossroads': 'Essayer un carrefour',

      'Jessica • Keeper of the House': 'Jessica • Gardienne de la maison',
      'Welcome Study': 'Bureau d’accueil',
      'The Seed Story': 'L’histoire fondatrice',
      'Bear & Bug': 'Bear et Bug',
      'Kristin’s Origin': 'L’origine de Kristin',
      'Project Stories': 'Histoires des projets',
      'Books & Songs': 'Livres et chansons',
      'Books & Interactive Stories': 'Livres et récits interactifs',
      'Front Door, Lore & Classics': 'Accueil, Lore et classiques',
      'Licensing & Media': 'Licences et médias',

      'Imprint of Michael P. Ragsdale': 'Marque créative de Michael P. Ragsdale',
      'Artists (7)': 'Artistes (7)',
      'Studio': 'Studio',
      'Corporate': 'RaggieSoft Media',
      'Trust': 'Fiducie',
      'Miller Center': 'Centre Miller',
      'Licensing': 'Licences',
      '⚖️ Licensing': '⚖️ Licences',
      'DSP': 'Plateformes',
      'The Band': 'Le groupe',
      'Discography': 'Discographie',
      'Lore': 'Univers',
      'Story (64)': 'Histoire (64)',
      '🗂️ 64 Story Dossiers': '🗂️ 64 dossiers narratifs',
      'Fleet': 'Flotte',
      'Novel': 'Roman',
      'Closed Submission Policy': 'Politique de non-sollicitation',
      'Real-World Imprint Disclosure': 'Mention de marque réelle',
      'Commercial Licensing': 'Licences commerciales',
      '🏢 Commercial Sync Licensing': '🏢 Licences de synchronisation commerciale',

      '✦ Constellation Map': '✦ Carte des constellations',
      'Constellation Map': 'Carte des constellations',
      '● Characters': '● Personnages',
      'Characters': 'Personnages',
      '◆ Bands & Music': '◆ Groupes et musique',
      'Bands & Discography': 'Groupes et discographie',
      '■ Books': '■ Livres',
      'Ocean View Archives Books': 'Livres Ocean View Archives',
      '▲ Places & Transit': '▲ Lieux et transports',
      'Places & Transit': 'Lieux et transports',
      '⬡ Organizations': '⬡ Organisations',
      'In-Universe Organizations': 'Organisations de l’univers',
      '⏳ Timeline': '⏳ Chronologie',
      'Universe Timeline': 'Chronologie de l’univers',

      'Sync Portal': 'Portail Sync',
      'Projects': 'Projets',
      'Careers Notice': 'Avis d’emploi',
      'Operations & Ecosystem Directory': 'Opérations et répertoire de l’écosystème',
      'Security & Employment Notice': 'Avis de sécurité et d’emploi',
      'Single-Person Entity Notice': 'Avis d’entité individuelle',
      'Read Recruitment Scam Warning': 'Lire l’alerte aux fraudes de recrutement',

      '1996 Short Film & Caelum-IV Planetary Survey': 'Court métrage de 1996 et relevé de Caelum-IV',
      '01. Hatch Sensor Scan': '01. Capteurs de soute',
      '02. 4-Act Short Film': '02. Film en 4 actes',
      '03. Caelum-IV Lore': '03. Univers Caelum-IV',
      '04. Ad Astra Tribute': '04. Hommage Ad Astra',
      'Theme: Cosmic Void (Dark)': 'Thème : Vide cosmique (Sombre)',
      'Theme: LCARS Parchment (Light)': 'Thème : Parchemin clair',
      '🌌 Open Caelum-IV Planetary Survey': '🌌 Ouvrir le relevé de Caelum-IV',

      '🏠 Home & 1998 Story': '🏠 Accueil et histoire de 1998',
      '🖼️ Screenshots & Tour': '🖼️ Captures et visite',
      '💾 Source Archive (v1.0 • v1.1 • v2.0)': '💾 Archive du code (v1.0 • v1.1 • v2.0)',
      '📦 Downloads & Upgrade Guide': '📦 Téléchargements et guide'
    },

    'en-gb': {
      'Toggle color scheme between light and dark mode': 'Toggle colour scheme between light and dark mode',
      '⬡ Organizations': '⬡ Organisations',
      'In-Universe Organizations': 'In-Universe Organisations'
    },

    'en-ca': {
      'Toggle color scheme between light and dark mode': 'Toggle colour scheme between light and dark mode'
    },

    'de': {
      'Skip to main content': 'Zum Hauptinhalt springen',
      "Skip to Jessica's welcome guide": 'Zu Jessicas Willkommensführer springen',
      'Open menu': 'Menü öffnen',
      'Close menu': 'Menü schließen',
      'Open navigation menu': 'Navigationsmenü öffnen',
      'Close navigation menu': 'Navigationsmenü schließen',
      'Toggle navigation menu': 'Navigationsmenü umschalten',
      'Toggle navigation': 'Navigation umschalten',
      'Open Lore sections menu': 'Lore-Bereichsmenü öffnen',
      'Close Lore sections menu': 'Lore-Bereichsmenü schließen',
      'Home': 'Startseite',
      'Hub': 'Übersicht',
      'About': 'Über uns',
      '📜 About': '📜 Über uns',
      'Contact': 'Kontakt',
      '✉️ Contact': '✉️ Kontakt',
      'Auto': 'Auto',
      'Daylight': 'Tageslicht',
      '☀️ Daylight': '☀️ Tageslicht',
      '🕯️ Lamp': '🕯️ Lampe',
      'Evening': 'Abendlicht',
      'Starlight': 'Sternenlicht',
      'Night Lamp': 'Nachtlampe',
      'Daylight Page': 'Tagesseite',
      '◐ Theme': '◐ Design',
      '🪐 Theme': '🪐 Design',
      '⏸ Motion': '⏸ Bewegung',
      '▶ Motion': '▶ Bewegung',
      '🎧 Listen ↗': '🎧 Anhören ↗',
      'Portfolio ↗': 'Portfolio ↗',
      'Privacy Policy': 'Datenschutz',
      'Privacy Policy ↗': 'Datenschutz ↗',
      '🔒 Privacy': '🔒 Datenschutz',
      'RaggieSoft Privacy Policy': 'RaggieSoft-Datenschutz',
      'Terms of Service': 'Nutzungsbedingungen',
      'Terms of Service ↗': 'Nutzungsbedingungen ↗',
      'Terms & Licensing': 'Bedingungen & Lizenzen',
      '⚖️ Terms': '⚖️ Bedingungen',
      'RaggieSoft Terms': 'RaggieSoft-Bedingungen',
      'AI & Creative Process | RaggieSoft Governance': 'KI & Kreativprozess | RaggieSoft-Richtlinien',
      'AI & Creative Process | RaggieSoft Governance ↗': 'KI & Kreativprozess | RaggieSoft-Richtlinien ↗',
      'AI & Creative Process': 'KI & Kreativprozess',
      'Fictitious Persons & Entities Disclaimer': 'Hinweis zu fiktiven Personen und Organisationen',
      'RaggieSoft Hub': 'RaggieSoft-Portal',
      'RaggieSoft Home': 'RaggieSoft-Startseite',
      'RaggieSoft Book Reader': 'RaggieSoft Buchleser',
      'RaggieSoft Book Reader ↗': 'RaggieSoft Buchleser ↗',
      'The Listening Room': 'Der Hörraum',
      'The Listening Room ↗': 'Der Hörraum ↗',
      'Backstage Archives ↗': 'Backstage-Archiv ↗',
      'Lore Encyclopedia': 'Lore-Enzyklopädie',
      'RaggieSoft Ecosystem Directory': 'RaggieSoft-Gesamtverzeichnis',

      'Explore Network': 'Netzwerk entdecken',
      'Stories, Music & Apps': 'Geschichten, Musik & Apps',
      'Read Novels (Book Reader)': 'Romane lesen (Buchleser)',
      'Stream Music (Listening Room)': 'Musik hören (Hörraum)',
      'Desktop Apps (Launcher)': 'Desktop-Apps (Launcher)',
      'Portfolio, Licensing & Safety': 'Portfolio, Lizenzen & Sicherheit',
      'Creator Portfolio & Hiring Hub': 'Entwickler-Portfolio',
      'Licensing & Commercial Sync': 'Lizenzen & kommerzielle Nutzung',
      'Job Scam Warning': 'Warnung vor Stellenbetrug',
      'Governance': 'Richtlinien',
      'Licenses (MIT/CC)': 'Lizenzen (MIT/CC)',
      'Network Profiles': 'Netzwerkprofile',
      'The Core': 'Der Kern',
      'The Architect (Portfolio)': 'Der Architekt (Portfolio)',
      'The Family (DevOps)': 'Die Familie (Team)',
      'The Projects': 'Die Projekte',
      'Case Studies': 'Fallstudien',
      'Operational Archives Overview': 'Übersicht der Betriebsarchive',
      'The Architect': 'Der Architekt',
      'Overview': 'Übersicht',
      'Resume / CV': 'Lebenslauf / CV',
      'B2B Operations': 'Betrieb & Lizenzen',
      'Corporate Hub': 'RaggieSoft Media-Portal',
      'Master Licensing': 'Hauptlizenzen',
      'Commercial Portal': 'Kommerzielles Portal',
      'Infrastructure & Software': 'Infrastruktur & Software',
      'Open Source Projects Hub': 'Open-Source-Projekte',

      'Latest Dispatches': 'Neueste Mitteilungen',
      'Full Chronological Ledger': 'Vollständiges chronologisches Verzeichnis',
      'Meet Hallie & Jonah': 'Hallie & Jonah kennenlernen',
      'Newest Dispatch': 'Neueste Mitteilung',
      'Reset Filter': 'Filter zurücksetzen',
      '← Newer': '← Neuer',
      'Older →': 'Älter →',
      'Back to Card Stream': 'Zurück zur Kartenansicht',
      'Atom XML Feed': 'Atom-XML-Feed',
      'JSON Feed': 'JSON-Feed',
      'No.': 'Nr.',
      'Date & Time (Eastern)': 'Datum & Uhrzeit (Ostküste)',
      'Release Dispatch': 'Veröffentlichung',
      'Areas': 'Bereiche',
      'Close ×': 'Schließen ×',
      'Expand Plate': 'Bild vergrößern',
      'Read the Latest Dispatches': 'Neueste Mitteilungen lesen',
      'Visit The Uncharted Waystation': 'The Uncharted Waystation besuchen',
      'Visit Ocean View Archives': 'Ocean View Archives besuchen',
      'Go to Latest Studio Dispatches': 'Zu den neuesten Mitteilungen',
      'Browse Full Ledger': 'Gesamtes Verzeichnis durchsuchen',
      'Open The Uncharted Waystation': 'The Uncharted Waystation öffnen',

      'Celestial Transit': 'Himmlischer Verkehr',
      'Celestial Transit Network': 'Himmlisches Verkehrsnetz',
      'Sanctuary Districts': 'Zufluchtsbezirke',
      'The Great Beyond Library': 'Bibliothek von The Great Beyond',
      'Stationmaster’s Ledger': 'Buch des Bahnhofsvorstehers',
      'The Stationmaster’s Ledger': 'Das Buch des Bahnhofsvorstehers',
      'Welcome to the Cathedral of Transit': 'Willkommen in der Kathedrale des Reisens',
      'Arrivals & District Departures': 'Ankünfte & Bezirksabfahrten',
      'All Lines (6)': 'Alle Linien (6)',
      'Outer Arrivals (2)': 'Ankünfte außen (2)',
      'District Departures (4)': 'Bezirksabfahrten (4)',
      'Update Split-Flap Status': 'Anzeigetafel aktualisieren',
      'Bay / Track': 'Steig / Gleis',
      'Transit Line': 'Linie',
      'Corridor': 'Strecke',
      'Comfort & Access': 'Komfort & Zugang',
      'Status': 'Status',
      'Read in Book Reader': 'Im Buchleser lesen',
      'Explore The Great Beyond Library': 'Bibliothek von The Great Beyond entdecken',
      'Tour the Sanctuary Districts': 'Zufluchtsbezirke erkunden',
      'Open Shelf in Book Reader': 'Regal im Buchleser öffnen',
      'Explore Where the Lines Lead': 'Entdecken, wohin die Linien führen',
      'Read Stationmaster Notes': 'Notizen des Bahnhofsvorstehers lesen',
      'Return to Grand Concourse Zero': 'Zurück zum Grand Concourse Zero',
      'Open The Great Beyond Library': 'Bibliothek von The Great Beyond öffnen',
      'Visit Network Waystation': 'Wegstation des Netzwerks besuchen',

      'Courtyard Astrolabe': 'Hof-Astrolabium',
      'Keepers & Cast': 'Hüter & Figuren',
      'Two-World Story': 'Zwei-Welten-Geschichte',
      'All 16 Archways': 'Alle 16 Torbögen',
      'Novels & Crossroads': 'Romane & Crossroads',
      'Music & Bands': 'Musik & Bands',
      'Lore, Space & Backstage': 'Lore, Kosmos & Backstage',
      'Home, Apps & Stories Behind': 'Start, Apps & Hintergründe',
      'Astrolabe Role:': 'Astrolabium-Rolle:',
      'Everyday Stride & Gear:': 'Alltag & Ausrüstung:',
      'Full Keepers & Cast Dossier →': 'Vollständiges Hüter- & Figuren-Dossier →',
      'Explore the 7-Act Three-Book Story →': 'Die 7-Akt-Geschichte entdecken →',

      'Interactive Branching Novels • Coequal Routes': 'Interaktive verzweigte Romane • Gleichwertige Wege',
      'Signpost Home': 'Wegweiser-Start',
      'Rowan & Iris': 'Rowan & Iris',
      'How It Works': 'So funktioniert es',
      '2-, 3- & 4-Way Seals': '2-, 3- & 4-Wege-Siegel',
      'Bookshelf': 'Bücherregal',
      'Try a Crossroads': 'Wegkreuzung ausprobieren',

      'Jessica • Keeper of the House': 'Jessica • Hüterin des Hauses',
      'Welcome Study': 'Willkommenszimmer',
      'The Seed Story': 'Die Gründungsgeschichte',
      'Bear & Bug': 'Bear & Bug',
      'Kristin’s Origin': 'Kristins Ursprung',
      'Project Stories': 'Projektgeschichten',
      'Books & Songs': 'Bücher & Lieder',
      'Books & Interactive Stories': 'Bücher & interaktive Geschichten',
      'Front Door, Lore & Classics': 'Start, Lore & Klassiker',
      'Licensing & Media': 'Lizenzen & Medien',

      'Imprint of Michael P. Ragsdale': 'Kreativmarke von Michael P. Ragsdale',
      'Artists (7)': 'Künstler (7)',
      'Studio': 'Studio',
      'Corporate': 'RaggieSoft Media',
      'Trust': 'Stiftung',
      'Miller Center': 'Miller-Zentrum',
      'Licensing': 'Lizenzen',
      '⚖️ Licensing': '⚖️ Lizenzen',
      'DSP': 'Plattformen',
      'The Band': 'Die Band',
      'Discography': 'Diskografie',
      'Lore': 'Hintergrund',
      'Story (64)': 'Geschichte (64)',
      '🗂️ 64 Story Dossiers': '🗂️ 64 Geschichten-Dossiers',
      'Fleet': 'Flotte',
      'Novel': 'Roman',
      'Closed Submission Policy': 'Keine unverlangten Einsendungen',
      'Real-World Imprint Disclosure': 'Hinweis zur realen Marke',
      'Commercial Licensing': 'Kommerzielle Lizenzen',
      '🏢 Commercial Sync Licensing': '🏢 Kommerzielle Sync-Lizenzen',

      '✦ Constellation Map': '✦ Sternbildkarte',
      'Constellation Map': 'Sternbildkarte',
      '● Characters': '● Figuren',
      'Characters': 'Figuren',
      '◆ Bands & Music': '◆ Bands & Musik',
      'Bands & Discography': 'Bands & Diskografie',
      '■ Books': '■ Bücher',
      'Ocean View Archives Books': 'Bücher der Ocean View Archives',
      '▲ Places & Transit': '▲ Orte & Verkehr',
      'Places & Transit': 'Orte & Verkehr',
      '⬡ Organizations': '⬡ Organisationen',
      'In-Universe Organizations': 'Organisationen der Geschichtenwelt',
      '⏳ Timeline': '⏳ Zeitleiste',
      'Universe Timeline': 'Zeitleiste des Universums',

      'Sync Portal': 'Sync-Portal',
      'Projects': 'Projekte',
      'Careers Notice': 'Stellenhinweis',
      'Operations & Ecosystem Directory': 'Betrieb & Ökosystem-Verzeichnis',
      'Security & Employment Notice': 'Sicherheits- & Stellenhinweis',
      'Single-Person Entity Notice': 'Ein-Personen-Unternehmen',
      'Read Recruitment Scam Warning': 'Warnung vor Bewerbungsbetrug lesen',

      '1996 Short Film & Caelum-IV Planetary Survey': 'Kurzfilm von 1996 & Planetenvermessung Caelum-IV',
      '01. Hatch Sensor Scan': '01. Luken-Sensorscan',
      '02. 4-Act Short Film': '02. Kurzfilm in 4 Akten',
      '03. Caelum-IV Lore': '03. Caelum-IV-Hintergrund',
      '04. Ad Astra Tribute': '04. Ad-Astra-Widmung',
      'Theme: Cosmic Void (Dark)': 'Design: Kosmische Tiefe (Dunkel)',
      'Theme: LCARS Parchment (Light)': 'Design: Helles Pergament',
      '🌌 Open Caelum-IV Planetary Survey': '🌌 Planetenvermessung Caelum-IV öffnen',

      '🏠 Home & 1998 Story': '🏠 Start & Geschichte von 1998',
      '🖼️ Screenshots & Tour': '🖼️ Bildschirmfotos & Rundgang',
      '💾 Source Archive (v1.0 • v1.1 • v2.0)': '💾 Quelltext-Archiv (v1.0 • v1.1 • v2.0)',
      '📦 Downloads & Upgrade Guide': '📦 Downloads & Umstiegshilfe'
    },

    'cs': {
      'Skip to main content': 'Přeskočit na hlavní obsah',
      "Skip to Jessica's welcome guide": 'Přeskočit na uvítacího průvodce Jessicy',
      'Open menu': 'Otevřít nabídku',
      'Close menu': 'Zavřít nabídku',
      'Open navigation menu': 'Otevřít navigační nabídku',
      'Close navigation menu': 'Zavřít navigační nabídku',
      'Toggle navigation menu': 'Přepnout navigační nabídku',
      'Toggle navigation': 'Přepnout navigaci',
      'Open Lore sections menu': 'Otevřít nabídku sekcí Lore',
      'Close Lore sections menu': 'Zavřít nabídku sekcí Lore',
      'Home': 'Domů',
      'Hub': 'Přehled',
      'About': 'O projektu',
      '📜 About': '📜 O projektu',
      'Contact': 'Kontakt',
      '✉️ Contact': '✉️ Kontakt',
      'Auto': 'Auto',
      'Daylight': 'Denní světlo',
      '☀️ Daylight': '☀️ Den',
      '🕯️ Lamp': '🕯️ Lampa',
      'Evening': 'Večer',
      'Starlight': 'Hvězdný svit',
      'Night Lamp': 'Noční lampa',
      'Daylight Page': 'Denní stránka',
      '◐ Theme': '◐ Motiv',
      '🪐 Theme': '🪐 Motiv',
      '⏸ Motion': '⏸ Pohyb',
      '▶ Motion': '▶ Pohyb',
      '🎧 Listen ↗': '🎧 Poslouchat ↗',
      'Portfolio ↗': 'Portfolio ↗',
      'Privacy Policy': 'Zásady ochrany soukromí',
      'Privacy Policy ↗': 'Zásady ochrany soukromí ↗',
      '🔒 Privacy': '🔒 Soukromí',
      'RaggieSoft Privacy Policy': 'Ochrana soukromí RaggieSoft',
      'Terms of Service': 'Podmínky užití',
      'Terms of Service ↗': 'Podmínky užití ↗',
      'Terms & Licensing': 'Podmínky a licence',
      '⚖️ Terms': '⚖️ Podmínky',
      'RaggieSoft Terms': 'Podmínky RaggieSoft',
      'AI & Creative Process | RaggieSoft Governance': 'AI a tvůrčí proces | Správa RaggieSoft',
      'AI & Creative Process | RaggieSoft Governance ↗': 'AI a tvůrčí proces | Správa RaggieSoft ↗',
      'AI & Creative Process': 'AI a tvůrčí proces',
      'Fictitious Persons & Entities Disclaimer': 'Prohlášení o fiktivních osobách a subjektech',
      'RaggieSoft Hub': 'Portál RaggieSoft',
      'RaggieSoft Home': 'Úvod RaggieSoft',
      'RaggieSoft Book Reader': 'Čtečka knih RaggieSoft',
      'RaggieSoft Book Reader ↗': 'Čtečka knih RaggieSoft ↗',
      'The Listening Room': 'Poslechová místnost',
      'The Listening Room ↗': 'Poslechová místnost ↗',
      'Backstage Archives ↗': 'Archiv Backstage ↗',
      'Lore Encyclopedia': 'Encyklopedie Lore',
      'RaggieSoft Ecosystem Directory': 'Katalog ekosystému RaggieSoft',

      'Explore Network': 'Prozkoumat síť',
      'Stories, Music & Apps': 'Příběhy, hudba a aplikace',
      'Read Novels (Book Reader)': 'Číst romány (Čtečka knih)',
      'Stream Music (Listening Room)': 'Poslouchat hudbu (Poslechová místnost)',
      'Desktop Apps (Launcher)': 'Počítačové aplikace (Spouštěč)',
      'Portfolio, Licensing & Safety': 'Portfolio, licence a bezpečí',
      'Creator Portfolio & Hiring Hub': 'Portfolio autora',
      'Licensing & Commercial Sync': 'Licence a komerční užití',
      'Job Scam Warning': 'Varování před podvodnými nabídkami práce',
      'Governance': 'Správa a zásady',
      'Licenses (MIT/CC)': 'Licence (MIT/CC)',
      'Network Profiles': 'Profily sítě',
      'The Core': 'Jádro',
      'The Architect (Portfolio)': 'Architekt (Portfolio)',
      'The Family (DevOps)': 'Rodina (Tým)',
      'The Projects': 'Projekty',
      'Case Studies': 'Případové studie',
      'Operational Archives Overview': 'Přehled provozních archivů',
      'The Architect': 'Architekt',
      'Overview': 'Přehled',
      'Resume / CV': 'Životopis / CV',
      'B2B Operations': 'Provoz a licence',
      'Corporate Hub': 'Portál RaggieSoft Media',
      'Master Licensing': 'Hlavní licence',
      'Commercial Portal': 'Komerční portál',
      'Infrastructure & Software': 'Infrastruktura a software',
      'Open Source Projects Hub': 'Otevřené projekty',

      'Latest Dispatches': 'Nejnovější zprávy',
      'Full Chronological Ledger': 'Úplná chronologická kniha',
      'Meet Hallie & Jonah': 'Poznejte Hallie a Jonaha',
      'Newest Dispatch': 'Nejnovější zpráva',
      'Reset Filter': 'Zrušit filtr',
      '← Newer': '← Novější',
      'Older →': 'Starší →',
      'Back to Card Stream': 'Zpět na přehled karet',
      'Atom XML Feed': 'Kanál Atom XML',
      'JSON Feed': 'Kanál JSON',
      'No.': 'Č.',
      'Date & Time (Eastern)': 'Datum a čas (východní)',
      'Release Dispatch': 'Zpráva o vydání',
      'Areas': 'Oblasti',
      'Close ×': 'Zavřít ×',
      'Expand Plate': 'Zvětšit snímek',
      'Read the Latest Dispatches': 'Číst nejnovější zprávy',
      'Visit The Uncharted Waystation': 'Navštívit The Uncharted Waystation',
      'Visit Ocean View Archives': 'Navštívit Ocean View Archives',
      'Go to Latest Studio Dispatches': 'Přejít na nejnovější zprávy',
      'Browse Full Ledger': 'Procházet celou knihu',
      'Open The Uncharted Waystation': 'Otevřít The Uncharted Waystation',

      'Celestial Transit': 'Nebeská doprava',
      'Celestial Transit Network': 'Síť nebeské dopravy',
      'Sanctuary Districts': 'Útočištní čtvrti',
      'The Great Beyond Library': 'Knihovna The Great Beyond',
      'Stationmaster’s Ledger': 'Kniha přednosty stanice',
      'The Stationmaster’s Ledger': 'Kniha přednosty stanice',
      'Welcome to the Cathedral of Transit': 'Vítejte v Katedrále dopravy',
      'Arrivals & District Departures': 'Příjezdy a odjezdy do čtvrtí',
      'All Lines (6)': 'Všechny linky (6)',
      'Outer Arrivals (2)': 'Vnější příjezdy (2)',
      'District Departures (4)': 'Odjezdy do čtvrtí (4)',
      'Update Split-Flap Status': 'Obnovit odjezdovou tabuli',
      'Bay / Track': 'Stání / Kolej',
      'Transit Line': 'Linka',
      'Corridor': 'Trasa',
      'Comfort & Access': 'Pohodlí a přístup',
      'Status': 'Stav',
      'Read in Book Reader': 'Číst ve Čtečce knih',
      'Explore The Great Beyond Library': 'Prozkoumat Knihovnu The Great Beyond',
      'Tour the Sanctuary Districts': 'Projít útočištní čtvrti',
      'Open Shelf in Book Reader': 'Otevřít polici ve Čtečce knih',
      'Explore Where the Lines Lead': 'Zjistit, kam vedou linky',
      'Read Stationmaster Notes': 'Číst zápisky přednosty stanice',
      'Return to Grand Concourse Zero': 'Zpět na Grand Concourse Zero',
      'Open The Great Beyond Library': 'Otevřít Knihovnu The Great Beyond',
      'Visit Network Waystation': 'Navštívit rozcestník sítě',

      'Courtyard Astrolabe': 'Nádvorní astroláb',
      'Keepers & Cast': 'Strážci a postavy',
      'Two-World Story': 'Příběh dvou světů',
      'All 16 Archways': 'Všech 16 bran',
      'Novels & Crossroads': 'Romány a Crossroads',
      'Music & Bands': 'Hudba a kapely',
      'Lore, Space & Backstage': 'Lore, vesmír a Backstage',
      'Home, Apps & Stories Behind': 'Domov, aplikace a zákulisí',
      'Astrolabe Role:': 'Role u astrolábu:',
      'Everyday Stride & Gear:': 'Každodenní krok a výbava:',
      'Full Keepers & Cast Dossier →': 'Celý spis strážců a postav →',
      'Explore the 7-Act Three-Book Story →': 'Prozkoumat příběh v 7 dějstvích →',

      'Interactive Branching Novels • Coequal Routes': 'Interaktivní větvené romány • Rovnocenné cesty',
      'Signpost Home': 'Úvod rozcestníku',
      'Rowan & Iris': 'Rowan a Iris',
      'How It Works': 'Jak to funguje',
      '2-, 3- & 4-Way Seals': 'Pečetě 2, 3 a 4 cest',
      'Bookshelf': 'Knihovnička',
      'Try a Crossroads': 'Vyzkoušet rozcestí',

      'Jessica • Keeper of the House': 'Jessica • Strážkyně domu',
      'Welcome Study': 'Uvítací pracovna',
      'The Seed Story': 'Příběh začátku',
      'Bear & Bug': 'Bear a Bug',
      'Kristin’s Origin': 'Původ Kristin',
      'Project Stories': 'Příběhy projektů',
      'Books & Songs': 'Knihy a písně',
      'Books & Interactive Stories': 'Knihy a interaktivní příběhy',
      'Front Door, Lore & Classics': 'Úvod, Lore a klasika',
      'Licensing & Media': 'Licence a média',

      'Imprint of Michael P. Ragsdale': 'Tvůrčí značka Michaela P. Ragsdala',
      'Artists (7)': 'Umělci (7)',
      'Studio': 'Studio',
      'Corporate': 'RaggieSoft Media',
      'Trust': 'Svěřenský fond',
      'Miller Center': 'Millerovo centrum',
      'Licensing': 'Licence',
      '⚖️ Licensing': '⚖️ Licence',
      'DSP': 'Platformy',
      'The Band': 'Kapela',
      'Discography': 'Diskografie',
      'Lore': 'Svět',
      'Story (64)': 'Příběh (64)',
      '🗂️ 64 Story Dossiers': '🗂️ 64 příběhových spisů',
      'Fleet': 'Flotila',
      'Novel': 'Román',
      'Closed Submission Policy': 'Zásada nepřijímání nahrávek',
      'Real-World Imprint Disclosure': 'Informace o skutečné značce',
      'Commercial Licensing': 'Komerční licence',
      '🏢 Commercial Sync Licensing': '🏢 Komerční synchronizační licence',

      '✦ Constellation Map': '✦ Mapa souhvězdí',
      'Constellation Map': 'Mapa souhvězdí',
      '● Characters': '● Postavy',
      'Characters': 'Postavy',
      '◆ Bands & Music': '◆ Kapely a hudba',
      'Bands & Discography': 'Kapely a diskografie',
      '■ Books': '■ Knihy',
      'Ocean View Archives Books': 'Knihy Ocean View Archives',
      '▲ Places & Transit': '▲ Místa a doprava',
      'Places & Transit': 'Místa a doprava',
      '⬡ Organizations': '⬡ Organizace',
      'In-Universe Organizations': 'Organizace příběhového světa',
      '⏳ Timeline': '⏳ Časová osa',
      'Universe Timeline': 'Časová osa světa',

      'Sync Portal': 'Portál Sync',
      'Projects': 'Projekty',
      'Careers Notice': 'Upozornění o zaměstnání',
      'Operations & Ecosystem Directory': 'Provoz a katalog ekosystému',
      'Security & Employment Notice': 'Bezpečnostní a pracovní upozornění',
      'Single-Person Entity Notice': 'Oznámení o jednočlenném subjektu',
      'Read Recruitment Scam Warning': 'Přečíst varování před podvodným náborem',

      '1996 Short Film & Caelum-IV Planetary Survey': 'Krátký film z roku 1996 a průzkum Caelum-IV',
      '01. Hatch Sensor Scan': '01. Průzkum z paluby',
      '02. 4-Act Short Film': '02. Film o 4 dějstvích',
      '03. Caelum-IV Lore': '03. Svět Caelum-IV',
      '04. Ad Astra Tribute': '04. Pocta Ad Astra',
      'Theme: Cosmic Void (Dark)': 'Motiv: Kosmická tma (Tmavý)',
      'Theme: LCARS Parchment (Light)': 'Motiv: Světlý pergamen',
      '🌌 Open Caelum-IV Planetary Survey': '🌌 Otevřít průzkum Caelum-IV',

      '🏠 Home & 1998 Story': '🏠 Úvod a příběh roku 1998',
      '🖼️ Screenshots & Tour': '🖼️ Snímky a prohlídka',
      '💾 Source Archive (v1.0 • v1.1 • v2.0)': '💾 Archiv zdrojů (v1.0 • v1.1 • v2.0)',
      '📦 Downloads & Upgrade Guide': '📦 Stažení a průvodce přechodem'
    },

    'la': {
      'Skip to main content': 'Transi ad materiam principalem',
      "Skip to Jessica's welcome guide": 'Transi ad ducem salutatorium Iessicae',
      'Open menu': 'Aperi indicem',
      'Close menu': 'Claude indicem',
      'Open navigation menu': 'Aperi indicem navigationis',
      'Close navigation menu': 'Claude indicem navigationis',
      'Toggle navigation menu': 'Permuta indicem navigationis',
      'Toggle navigation': 'Permuta navigationem',
      'Open Lore sections menu': 'Aperi indicem partium Lore',
      'Close Lore sections menu': 'Claude indicem partium Lore',
      'Home': 'Domus',
      'Hub': 'Vestibulum',
      'About': 'De Opere',
      '📜 About': '📜 De Opere',
      'Contact': 'Alloquium',
      '✉️ Contact': '✉️ Alloquium',
      'Auto': 'Sponte',
      'Daylight': 'Lux Diei',
      '☀️ Daylight': '☀️ Dies',
      '🕯️ Lamp': '🕯️ Lucerna',
      'Evening': 'Vesper',
      'Starlight': 'Lumen Siderum',
      'Night Lamp': 'Lucerna Noctis',
      'Daylight Page': 'Pagina Diurna',
      '◐ Theme': '◐ Species',
      '🪐 Theme': '🪐 Species',
      '⏸ Motion': '⏸ Motus',
      '▶ Motion': '▶ Motus',
      '🎧 Listen ↗': '🎧 Audi ↗',
      'Portfolio ↗': 'Index Operum ↗',
      'Privacy Policy': 'Ratio Secreti',
      'Privacy Policy ↗': 'Ratio Secreti ↗',
      '🔒 Privacy': '🔒 Secretum',
      'RaggieSoft Privacy Policy': 'Ratio Secreti RaggieSoft',
      'Terms of Service': 'Leges Usus',
      'Terms of Service ↗': 'Leges Usus ↗',
      'Terms & Licensing': 'Leges et Licentiae',
      '⚖️ Terms': '⚖️ Leges',
      'RaggieSoft Terms': 'Leges RaggieSoft',
      'AI & Creative Process | RaggieSoft Governance': 'IA et Ars Creandi | Regimen RaggieSoft',
      'AI & Creative Process | RaggieSoft Governance ↗': 'IA et Ars Creandi | Regimen RaggieSoft ↗',
      'AI & Creative Process': 'IA et Ars Creandi',
      'Fictitious Persons & Entities Disclaimer': 'Monitum de Personis et Societatibus Fictis',
      'RaggieSoft Hub': 'Vestibulum RaggieSoft',
      'RaggieSoft Home': 'Domus RaggieSoft',
      'RaggieSoft Book Reader': 'Lector Librorum RaggieSoft',
      'RaggieSoft Book Reader ↗': 'Lector Librorum RaggieSoft ↗',
      'The Listening Room': 'Conclave Auditionis',
      'The Listening Room ↗': 'Conclave Auditionis ↗',
      'Backstage Archives ↗': 'Tabularium Backstage ↗',
      'Lore Encyclopedia': 'Encyclopaedia Lore',
      'RaggieSoft Ecosystem Directory': 'Index Universus RaggieSoft',

      'Explore Network': 'Explora Rete',
      'Stories, Music & Apps': 'Fabulae, Musica et Programmata',
      'Read Novels (Book Reader)': 'Lege Libros (Lector Librorum)',
      'Stream Music (Listening Room)': 'Audi Musicam (Conclave Auditionis)',
      'Desktop Apps (Launcher)': 'Programmata (Emissorium)',
      'Portfolio, Licensing & Safety': 'Opera, Licentiae et Tutela',
      'Creator Portfolio & Hiring Hub': 'Index Auctoris',
      'Licensing & Commercial Sync': 'Licentiae et Usus Mercatorius',
      'Job Scam Warning': 'Monitum contra Fraudes Munerum',
      'Governance': 'Regimen',
      'Licenses (MIT/CC)': 'Licentiae (MIT/CC)',
      'Network Profiles': ' Conspectus Retis',
      'The Core': 'Cor',
      'The Architect (Portfolio)': 'Architectus (Index Operum)',
      'The Family (DevOps)': 'Familia (Sodales)',
      'The Projects': 'Opera',
      'Case Studies': 'Exempla Operum',
      'Operational Archives Overview': 'Conspectus Tabularii Operum',
      'The Architect': 'Architectus',
      'Overview': 'Conspectus',
      'Resume / CV': 'Curriculum Vitae',
      'B2B Operations': 'Administratio et Licentiae',
      'Corporate Hub': 'Vestibulum RaggieSoft Media',
      'Master Licensing': 'Licentiae Principales',
      'Commercial Portal': 'Vestibulum Mercatorium',
      'Infrastructure & Software': 'Structura et Programmata',
      'Open Source Projects Hub': 'Opera Codicis Aperti',

      'Latest Dispatches': 'Nuntii Recentissimi',
      'Full Chronological Ledger': 'Codex Temporum Integer',
      'Meet Hallie & Jonah': 'Cognosce Hallie et Ionam',
      'Newest Dispatch': 'Nuntius Novissimus',
      'Reset Filter': 'Restitue Colum',
      '← Newer': '← Recentiora',
      'Older →': 'Vetustiora →',
      'Back to Card Stream': 'Redi ad Seriem Chartarum',
      'Atom XML Feed': 'Flumen Atom XML',
      'JSON Feed': 'Flumen JSON',
      'No.': 'Num.',
      'Date & Time (Eastern)': 'Dies et Hora',
      'Release Dispatch': 'Nuntius Editionis',
      'Areas': 'Partes',
      'Close ×': 'Claude ×',
      'Expand Plate': 'Amplifica Tabulam',
      'Read the Latest Dispatches': 'Lege Nuntios Recentissimos',
      'Visit The Uncharted Waystation': 'Visita The Uncharted Waystation',
      'Visit Ocean View Archives': 'Visita Ocean View Archives',
      'Go to Latest Studio Dispatches': 'Abi ad Nuntios Recentissimos',
      'Browse Full Ledger': 'Lustra Codicem Integrum',
      'Open The Uncharted Waystation': 'Aperi The Uncharted Waystation',

      'Celestial Transit': 'Cursus Caelestis',
      'Celestial Transit Network': 'Rete Cursus Caelestis',
      'Sanctuary Districts': 'Regiones Sanctuarii',
      'The Great Beyond Library': 'Bibliotheca Ulterioris Orbis',
      'Stationmaster’s Ledger': 'Codex Magistri Stationis',
      'The Stationmaster’s Ledger': 'Codex Magistri Stationis',
      'Welcome to the Cathedral of Transit': 'Salve in Basilica Transitus',
      'Arrivals & District Departures': 'Adventus et Profectiones Regionum',
      'All Lines (6)': 'Omnes Viae (6)',
      'Outer Arrivals (2)': 'Adventus Exteriores (2)',
      'District Departures (4)': 'Profectiones Regionum (4)',
      'Update Split-Flap Status': 'Renova Tabulam',
      'Bay / Track': 'Statio / Orbita',
      'Transit Line': 'Via',
      'Corridor': 'Trames',
      'Comfort & Access': 'Commoditas et Aditus',
      'Status': 'Status',
      'Read in Book Reader': 'Lege in Lectore Librorum',
      'Explore The Great Beyond Library': 'Explora Bibliothecam Ulterioris Orbis',
      'Tour the Sanctuary Districts': 'Lustra Regiones Sanctuarii',
      'Open Shelf in Book Reader': 'Aperi Pluteum in Lectore Librorum',
      'Explore Where the Lines Lead': 'Explora Quo Viae Ducant',
      'Read Stationmaster Notes': 'Lege Notas Magistri Stationis',
      'Return to Grand Concourse Zero': 'Redi ad Grand Concourse Zero',
      'Open The Great Beyond Library': 'Aperi Bibliothecam Ulterioris Orbis',
      'Visit Network Waystation': 'Visita Stationem Retis',

      'Courtyard Astrolabe': 'Astrolabium Atrii',
      'Keepers & Cast': 'Custodes et Personae',
      'Two-World Story': 'Historia Duorum Mundorum',
      'All 16 Archways': 'Omnes XVI Fornices',
      'Novels & Crossroads': 'Libri et Bivia',
      'Music & Bands': 'Musica et Greges',
      'Lore, Space & Backstage': 'Doctrina, Caelum et Post Aulaea',
      'Home, Apps & Stories Behind': 'Domus, Programmata et Origines',
      'Astrolabe Role:': 'Munus Astrolabii:',
      'Everyday Stride & Gear:': 'Incessus et Instrumenta:',
      'Full Keepers & Cast Dossier →': 'Fasciculus Integer Custodum →',
      'Explore the 7-Act Three-Book Story →': 'Explora Fabulam Septem Actuum →',

      'Interactive Branching Novels • Coequal Routes': 'Libri Bivii • Viae Aequales',
      'Signpost Home': 'Domus Signi Vialis',
      'Rowan & Iris': 'Rowan et Iris',
      'How It Works': 'Quomodo Agatur',
      '2-, 3- & 4-Way Seals': 'Signa II, III et IV Viarum',
      'Bookshelf': 'Pluteus Librorum',
      'Try a Crossroads': 'Experire Bivium',

      'Jessica • Keeper of the House': 'Iessica • Custos Domus',
      'Welcome Study': 'Conclave Salutatorium',
      'The Seed Story': 'Historia Seminis',
      'Bear & Bug': 'Bear et Bug',
      'Kristin’s Origin': 'Origo Christinae',
      'Project Stories': 'Historiae Operum',
      'Books & Songs': 'Libri et Carmina',
      'Books & Interactive Stories': 'Libri et Fabulae Biviae',
      'Front Door, Lore & Classics': 'Ianua, Doctrina et Classica',
      'Licensing & Media': 'Licentiae et Opera',

      'Imprint of Michael P. Ragsdale': 'Insigne Artis Michaelis P. Ragsdale',
      'Artists (7)': 'Artifices (7)',
      'Studio': 'Officina',
      'Corporate': 'RaggieSoft Media',
      'Trust': 'Fideicommissum',
      'Miller Center': ' sedes Milleriana',
      'Licensing': 'Licentiae',
      '⚖️ Licensing': '⚖️ Licentiae',
      'DSP': ' suggestus',
      'The Band': 'Grex Musicus',
      'Discography': 'Index Alborum',
      'Lore': 'Mundus',
      'Story (64)': 'Historia (64)',
      '🗂️ 64 Story Dossiers': '🗂️ LXIV Fasciculi Historiae',
      'Fleet': 'Classis',
      'Novel': 'Liber',
      'Closed Submission Policy': 'Lex Nullius Oblationis',
      'Real-World Imprint Disclosure': 'Indicium Veri Insignis',
      'Commercial Licensing': 'Licentiae Mercatoriae',
      '🏢 Commercial Sync Licensing': '🏢 Licentiae Mercatoriae Musicae',

      '✦ Constellation Map': '✦ Tabula Siderum',
      'Constellation Map': 'Tabula Siderum',
      '● Characters': '● Personae',
      'Characters': 'Personae',
      '◆ Bands & Music': '◆ Greges et Musica',
      'Bands & Discography': 'Greges et Alba',
      '■ Books': '■ Libri',
      'Ocean View Archives Books': 'Libri Ocean View Archives',
      '▲ Places & Transit': '▲ Loca et Cursus',
      'Places & Transit': 'Loca et Cursus',
      '⬡ Organizations': '⬡ Societates',
      'In-Universe Organizations': 'Societates Intra Fabulas',
      '⏳ Timeline': '⏳ Ordo Temporum',
      'Universe Timeline': 'Ordo Temporum Universi',

      'Sync Portal': 'Vestibulum Sync',
      'Projects': 'Opera',
      'Careers Notice': 'Monitum de Muneribus',
      'Operations & Ecosystem Directory': 'Administratio et Index Universus',
      'Security & Employment Notice': 'Monitum Tutelae et Munerum',
      'Single-Person Entity Notice': 'Indicium Unius Auctoris',
      'Read Recruitment Scam Warning': 'Lege Monitum contra Fraudes Munerum',

      '1996 Short Film & Caelum-IV Planetary Survey': 'Pellicula MCMXCVI et Inspectio Caelum-IV',
      '01. Hatch Sensor Scan': '01. Inspectio Foraminis',
      '02. 4-Act Short Film': '02. Pellicula IV Actuum',
      '03. Caelum-IV Lore': '03. Doctrina Caelum-IV',
      '04. Ad Astra Tribute': '04. Memoria Ad Astra',
      'Theme: Cosmic Void (Dark)': 'Species: Inane Caeleste (Obscura)',
      'Theme: LCARS Parchment (Light)': 'Species: Charta Clara',
      '🌌 Open Caelum-IV Planetary Survey': '🌌 Aperi Inspectionem Caelum-IV',

      '🏠 Home & 1998 Story': '🏠 Domus et Historia MCMXCVIII',
      '🖼️ Screenshots & Tour': '🖼️ Imagines et Lustratio',
      '💾 Source Archive (v1.0 • v1.1 • v2.0)': '💾 Tabularium Fontium (v1.0 • v1.1 • v2.0)',
      '📦 Downloads & Upgrade Guide': '📦 Recepta et Dux Renovationis'
    }
  };

  // European French inherits from Canadian French with Metropolitan vocabulary tweaks
  PHRASES.fr = Object.assign({}, PHRASES['fr-ca'], {
    'Stories, Music & Apps': 'Histoires, musique et applications',
    'Desktop Apps (Launcher)': 'Applications de bureau (Lanceur)',
    'Home, Apps & Stories Behind': 'Accueil, applications et coulisses'
  });

  var DYNAMIC_PATTERNS = {
    'x-valdauran': {
      updateNum: 'Mesa a Jorn #{n}',
      permLink: 'Ligam Permanent (#{n})',
      allAreas: 'Tots los Domenis ({n})',
      allRooms: 'Totas las Salas ({n})',
      allDispatches: '← Tots los Despaches ({n} al Totau)',
      fullLedgerCount: 'Registre Cronologic Complet ({n} Despaches)',
      showingRange: 'Afichatge de las Mesas a Jorn #{a}–#{b} sus {c} (Pagina {p} de {t})',
      plates: '{n} Imatges',
      plateOne: '1 Imatge',
      plateOf: 'Imatge {a} de {b}'
    },
    'fr-ca': {
      updateNum: 'Mise à jour n° {n}',
      permLink: 'Lien permanent (n° {n})',
      allAreas: 'Tous les domaines ({n})',
      allRooms: 'Toutes les salles ({n})',
      allDispatches: '← Toutes les dépêches ({n} au total)',
      fullLedgerCount: 'Registre chronologique complet ({n} dépêches)',
      showingRange: 'Affichage des mises à jour n° {a} à n° {b} sur {c} (page {p} sur {t})',
      plates: '{n} planches',
      plateOne: '1 planche',
      plateOf: 'Planche {a} sur {b}'
    },
    'de': {
      updateNum: 'Update #{n}',
      permLink: 'Dauerhafter Link (#{n})',
      allAreas: 'Alle Bereiche ({n})',
      allRooms: 'Alle Räume ({n})',
      allDispatches: '← Alle Mitteilungen ({n} gesamt)',
      fullLedgerCount: 'Vollständiges chronologisches Verzeichnis ({n} Mitteilungen)',
      showingRange: 'Updates #{a}–#{b} von {c} angezeigt (Seite {p} von {t})',
      plates: '{n} Tafeln',
      plateOne: '1 Tafel',
      plateOf: 'Tafel {a} von {b}'
    },
    'fr': {
      updateNum: 'Mise à jour n° {n}',
      permLink: 'Lien permanent (n° {n})',
      allAreas: 'Tous les domaines ({n})',
      allRooms: 'Toutes les salles ({n})',
      allDispatches: '← Toutes les dépêches ({n} au total)',
      fullLedgerCount: 'Registre chronologique complet ({n} dépêches)',
      showingRange: 'Affichage des mises à jour n° {a} à n° {b} sur {c} (page {p} sur {t})',
      plates: '{n} planches',
      plateOne: '1 planche',
      plateOf: 'Planche {a} sur {b}'
    },
    'cs': {
      updateNum: 'Aktualizace č. {n}',
      permLink: 'Trvalý odkaz (č. {n})',
      allAreas: 'Všechny oblasti ({n})',
      allRooms: 'Všechny místnosti ({n})',
      allDispatches: '← Všechny zprávy ({n} celkem)',
      fullLedgerCount: 'Úplná chronologická kniha ({n} zpráv)',
      showingRange: 'Zobrazeny aktualizace č. {a}–{b} z {c} (strana {p} z {t})',
      plates: '{n} snímků',
      plateOne: '1 snímek',
      plateOf: 'Snímek {a} z {b}'
    },
    'la': {
      updateNum: 'Nuntius #{n}',
      permLink: 'Nexus Perpetuus (#{n})',
      allAreas: 'Omnes Partes ({n})',
      allRooms: 'Omnia Conclavia ({n})',
      allDispatches: '← Omnes Nuntii ({n} Summa)',
      fullLedgerCount: 'Codex Temporum Integer ({n} Nuntii)',
      showingRange: 'Ostenduntur Nuntii #{a}–#{b} ex {c} (Pagina {p} ex {t})',
      plates: '{n} Tabulae',
      plateOne: 'I Tabula',
      plateOf: 'Tabula {a} ex {b}'
    }
  };

  var AREA_LABELS = {
    'x-valdauran': {
      'Websites': 'Sits Web',
      'Websites & Portals': 'Sits & Portaus',
      'Books & Crossroads': 'Libres & Crossroads',
      'Music & Engine Room': 'Musica & Engine Room',
      'Backstage': 'Backstage',
      'Desktop Apps': 'Aplicacions'
    },
    'fr-ca': {
      'Websites': 'Sites Web',
      'Websites & Portals': 'Sites et portails',
      'Books & Crossroads': 'Livres et Crossroads',
      'Music & Engine Room': 'Musique et Engine Room',
      'Backstage': 'Backstage',
      'Desktop Apps': 'Applis de bureau'
    },
    'de': {
      'Websites': 'Websites',
      'Websites & Portals': 'Websites & Portale',
      'Books & Crossroads': 'Bücher & Crossroads',
      'Music & Engine Room': 'Musik & Engine Room',
      'Backstage': 'Backstage',
      'Desktop Apps': 'Desktop-Apps'
    },
    'fr': {
      'Websites': 'Sites Web',
      'Websites & Portals': 'Sites et portails',
      'Books & Crossroads': 'Livres et Crossroads',
      'Music & Engine Room': 'Musique et Engine Room',
      'Backstage': 'Backstage',
      'Desktop Apps': 'Applications de bureau'
    },
    'cs': {
      'Websites': 'Weby',
      'Websites & Portals': 'Weby a portály',
      'Books & Crossroads': 'Knihy a Crossroads',
      'Music & Engine Room': 'Hudba a Engine Room',
      'Backstage': 'Backstage',
      'Desktop Apps': 'Aplikace'
    },
    'la': {
      'Websites': 'Sedes',
      'Websites & Portals': 'Sedes et Vestibula',
      'Books & Crossroads': 'Libri et Crossroads',
      'Music & Engine Room': 'Musica et Engine Room',
      'Backstage': 'Backstage',
      'Desktop Apps': 'Programmata'
    }
  };

  function translateText(orig, locale) {
    if (!orig || locale === 'en-us') return orig;
    var trimmed = orig.replace(/^[\s\u00A0]+|[\s\u00A0]+$/g, '');
    if (!trimmed) return orig;

    var leadMatch = orig.match(/^[\s\u00A0]*/);
    var trailMatch = orig.match(/[\s\u00A0]*$/);
    var lead = leadMatch ? leadMatch[0] : '';
    var trail = trailMatch ? trailMatch[0] : '';

    var dict = PHRASES[locale];
    if (dict && Object.prototype.hasOwnProperty.call(dict, trimmed)) {
      return lead + dict[trimmed].trim() + trail;
    }

    var areas = AREA_LABELS[locale];
    if (areas) {
      if (Object.prototype.hasOwnProperty.call(areas, trimmed)) {
        return lead + areas[trimmed] + trail;
      }
      var areaCountMatch = trimmed.match(/^(.+?)\s*\((\d+)\)$/);
      if (areaCountMatch && Object.prototype.hasOwnProperty.call(areas, areaCountMatch[1])) {
        return lead + areas[areaCountMatch[1]] + ' (' + areaCountMatch[2] + ')' + trail;
      }
    }

    var dyn = DYNAMIC_PATTERNS[locale];
    if (!dyn) return orig;

    var m;
    m = trimmed.match(/^Update #(\d+)$/);
    if (m) return lead + dyn.updateNum.replace('{n}', m[1]) + trail;

    m = trimmed.match(/^Permanent Link \(#(\d+)\)$/);
    if (m) return lead + dyn.permLink.replace('{n}', m[1]) + trail;

    m = trimmed.match(/^All Areas \((\d+)\)$/);
    if (m) return lead + dyn.allAreas.replace('{n}', m[1]) + trail;

    m = trimmed.match(/^All Rooms \((\d+)\)$/);
    if (m) return lead + dyn.allRooms.replace('{n}', m[1]) + trail;

    m = trimmed.match(/^(?:←|&larr;)\s*All Studio Dispatches \((\d+) Total\)$/);
    if (m) return lead + dyn.allDispatches.replace('{n}', m[1]) + trail;

    m = trimmed.match(/^Full Chronological Ledger \((\d+) Dispatches\)$/);
    if (m) return lead + dyn.fullLedgerCount.replace('{n}', m[1]) + trail;

    m = trimmed.match(/^Showing Updates #(\d+)[–-]#(\d+) of (\d+) \(Page (\d+) of (\d+)\)$/);
    if (m) {
      return (
        lead +
        dyn.showingRange
          .replace('{a}', m[1])
          .replace('{b}', m[2])
          .replace('{c}', m[3])
          .replace('{p}', m[4])
          .replace('{t}', m[5]) +
        trail
      );
    }

    if (trimmed === '1 Plate') return lead + dyn.plateOne + trail;
    m = trimmed.match(/^(\d+) Plates$/);
    if (m) return lead + dyn.plates.replace('{n}', m[1]) + trail;

    m = trimmed.match(/^Plate (\d+) of (\d+)$/);
    if (m) return lead + dyn.plateOf.replace('{a}', m[1]).replace('{b}', m[2]) + trail;

    return orig;
  }

  function isExcludedElement(el) {
    if (!el || el.nodeType !== 1) return false;
    var tag = el.tagName;
    if (
      tag === 'SCRIPT' ||
      tag === 'STYLE' ||
      tag === 'CODE' ||
      tag === 'PRE' ||
      tag === 'TEXTAREA' ||
      tag === 'RS-UI-SHELL' ||
      tag === 'RS-SETTINGS-PANEL'
    ) {
      return true;
    }
    if (el.hasAttribute && el.hasAttribute('data-authored-prose')) return true;
    var cls = el.classList;
    if (
      cls &&
      (cls.contains('dispatch-prose') ||
        cls.contains('novel-prose') ||
        cls.contains('story-content') ||
        cls.contains('markdown-body') ||
        cls.contains('br-prose') ||
        cls.contains('bs-article-prose') ||
        cls.contains('er-lore-prose') ||
        cls.contains('rs-network-bar') ||
        cls.contains('rs-holiday-bar') ||
        cls.contains('rs-memoriam-bar') ||
        cls.contains('rs-hub-locale-picker'))
    ) {
      return true;
    }
    if (el.id === 'chapter-prose' || el.id === 'bs-preview-body') return true;
    return false;
  }

  var ATTRS = ['aria-label', 'title', 'data-open-label', 'data-close-label'];
  var isApplying = false;

  function applyPortalLocalization(rawLocale) {
    var locale = normalizeLocale(rawLocale || detectActiveLocale());
    if (isApplying) return;
    isApplying = true;
    try {
      syncDocumentLangMeta(locale);
      if (!document.body) return;

      var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
        acceptNode: function (node) {
          var p = node.parentElement;
          while (p && p !== document.body) {
            if (isExcludedElement(p)) return NodeFilter.FILTER_REJECT;
            p = p.parentElement;
          }
          return NodeFilter.FILTER_ACCEPT;
        }
      });

      var textNode;
      while ((textNode = walker.nextNode())) {
        var cur = textNode.nodeValue || '';
        if (!cur.trim()) continue;

        if (typeof textNode.__rsPortalOrig !== 'string') {
          textNode.__rsPortalOrig = cur;
        } else if (textNode.__rsPortalLast !== cur) {
          // A reactive framework or theme button updated this DOM node in English!
          textNode.__rsPortalOrig = cur;
        }

        var nextVal =
          locale === 'en-us'
            ? textNode.__rsPortalOrig
            : translateText(textNode.__rsPortalOrig, locale);
        if (nextVal !== cur) {
          textNode.nodeValue = nextVal;
        }
        textNode.__rsPortalLast = nextVal;
      }

      var els = document.body.querySelectorAll(
        'nav, button, a.skip-link, a.cr-skip-link, a.js-skip-link, a.fl-skip-link, [data-rs-mobile-toggle]'
      );
      for (var i = 0; i < els.length; i++) {
        var el = els[i];
        if (
          el.closest(
            '.dispatch-prose, .novel-prose, .story-content, .markdown-body, .bs-article-prose, .er-lore-prose, rs-ui-shell, rs-settings-panel, .rs-network-bar'
          )
        ) {
          continue;
        }
        if (!el.__rsPortalAttrs) el.__rsPortalAttrs = {};
        for (var a = 0; a < ATTRS.length; a++) {
          var attr = ATTRS[a];
          if (!el.hasAttribute(attr)) continue;
          var curAttr = el.getAttribute(attr) || '';
          if (typeof el.__rsPortalAttrs[attr] !== 'string') {
            el.__rsPortalAttrs[attr] = curAttr;
          }
          var nextAttr =
            locale === 'en-us'
              ? el.__rsPortalAttrs[attr]
              : translateText(el.__rsPortalAttrs[attr], locale);
          if (nextAttr !== curAttr) {
            el.setAttribute(attr, nextAttr);
          }
        }
      }
    } finally {
      isApplying = false;
    }
  }

  var obsTimer = null;
  function scheduleApply() {
    if (isApplying) return;
    if (obsTimer) clearTimeout(obsTimer);
    obsTimer = setTimeout(function () {
      obsTimer = null;
      applyPortalLocalization();
    }, 50);
  }

  function boot() {
    applyPortalLocalization();
    if (typeof MutationObserver !== 'undefined' && document.body) {
      var obs = new MutationObserver(function (mutations) {
        if (isApplying) return;
        for (var i = 0; i < mutations.length; i++) {
          var t = mutations[i].target;
          var el = t && t.nodeType === 1 ? t : t && t.parentElement;
          if (el && !isExcludedElement(el)) {
            scheduleApply();
            break;
          }
        }
      });
      obs.observe(document.body, { childList: true, subtree: true, characterData: true });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }

  window.addEventListener('rs:locale-change', function (ev) {
    var code = ev && ev.detail && ev.detail.locale ? ev.detail.locale : detectActiveLocale();
    applyPortalLocalization(code);
  });

  document.addEventListener('elara:loaded', function () {
    scheduleApply();
  });
})();
