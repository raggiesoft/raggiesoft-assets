/**
 * @license MIT
 * ============================================================================
 * READ-ALONG TEACHING OVERVIEW: books-ui-i18n.js
 * Hosted at: https://assets.raggiesoft.com/raggiesoft-books/js/books-ui-i18n.js
 * Desktop Lockstep: desktop-apps/book-reader/WebApp/books-ui-i18n.js
 * ============================================================================
 * WHAT THIS FILE IS (PLAIN-ENGLISH GUIDE FOR 100-LEVEL DEVELOPERS):
 *   The zero-dependency 9-language UI Chrome Localization Engine shared in 1:1
 *   lockstep between `https://books.raggiesoft.com` (RaggieSoft Book Reader Web
 *   & PWA) and `desktop-apps/book-reader/WebApp/` (Windows WebView2 offline app).
 *
 * WHY WE TRANSLATE UI CHROME ONLY — NEVER LITERARY MANUSCRIPT PROSE:
 *   1. Novels, chapters, book titles, character names, and inline `<lang>` spans
 *      inside `.story-content` / `.markdown-body` are authored works of literary
 *      art and MUST always remain in their authored prose!
 *   2. Meanwhile, the surrounding application chrome — navigation headers,
 *      bottom tab bars, reader toolbars (`Book Pages`, `Scroll Mode`, `Menu`),
 *      chapter sidebars, search boxes, bookmark/highlight dialogs, and discovery
 *      shelf buttons — adapts seamlessly across all 9 RaggieSoft languages:
 *        `en-us`, `x-valdauran`, `fr-ca`, `en-gb`, `en-ca`, `de`, `fr`, `cs`, `la`
 *
 * HOW REVERSIBLE DOM TRANSLATION WORKS (`__rsOrigText` MEMORY):
 *   1. A `TreeWalker` visits text nodes inside UI chrome while strictly skipping
 *      novel prose containers (`.story-content`, `.markdown-body`, `#chapter-prose`,
 *      `code`, `pre`, `rs-settings-panel`, `rs-ui-shell`, `.rs-network-bar`).
 *   2. Before translating a matched English UI string for the first time, we
 *      stash its exact original `en-US` text on `node.__rsOrigText` (and original
 *      `placeholder` / `title` / `aria-label` on `data-rs-orig-*`).
 *   3. Because we always look up from `__rsOrigText`, switching languages live
 *      (`en-us` -> `x-valdauran` -> `fr-ca` -> `de` -> `en-us`) via `rs:locale-change`
 *      or navigating chapters via `stardust-spa.js` (`stardust:loaded`) works
 *      instantly in both directions with zero page reload!
 * ============================================================================
 */
(function () {
  'use strict';

  var SUPPORTED = ['en-us', 'x-valdauran', 'fr-ca', 'en-gb', 'en-ca', 'de', 'fr', 'cs', 'la'];

  /**
   * CSS selector matching elements whose subtree MUST NEVER be translated by the
   * UI chrome localizer (authored novel prose, code blocks, and self-localized
   * Web Components).
   */
  var EXCLUDED_SUBTREE_SELECTOR =
    '.story-content, .markdown-body, #chapter-prose, .br-chapter-prose, .br-prose, ' +
    'pre, code, script, style, textarea, svg, rs-settings-panel, rs-ui-shell, .rs-network-bar';

  function normalizeLocale(raw) {
    var c = String(raw || '').trim().toLowerCase();
    if (!c) return 'en-us';
    if (SUPPORTED.indexOf(c) !== -1) return c;
    if (c === 'valdauran') return 'x-valdauran';
    if (c.indexOf('fr-ca') === 0) return 'fr-ca';
    if (c.indexOf('en-gb') === 0 || c.indexOf('en-uk') === 0) return 'en-gb';
    if (c.indexOf('en-ca') === 0) return 'en-ca';
    if (c.indexOf('de') === 0) return 'de';
    if (c.indexOf('fr') === 0) return 'fr';
    if (c.indexOf('cs') === 0) return 'cs';
    if (c === 'la' || c.indexOf('la-') === 0) return 'la';
    return 'en-us';
  }

  function detectActiveLocale() {
    try {
      if (window.RaggieSoftI18n && typeof window.RaggieSoftI18n.getLocale === 'function') {
        var fromHub = window.RaggieSoftI18n.getLocale();
        if (fromHub) return normalizeLocale(fromHub);
      }
    } catch (_e0) {}
    try {
      var qp = new URLSearchParams(window.location.search || '');
      var qLang = qp.get('lang') || qp.get('locale');
      if (qLang) return normalizeLocale(qLang);
    } catch (_e1) {}
    try {
      var parts = (document.cookie || '').split(';');
      for (var i = 0; i < parts.length; i++) {
        var kv = parts[i].trim();
        if (kv.indexOf('rs_valdaura_locale=') === 0) {
          return normalizeLocale(decodeURIComponent(kv.slice(19)));
        }
      }
    } catch (_e2) {}
    try {
      var ls = localStorage.getItem('rs_valdaura_locale');
      if (ls) return normalizeLocale(ls);
    } catch (_e3) {}
    return 'en-us';
  }

  /**
   * 9-Language Book Reader UI Chrome Dictionary (`en-US` exact string -> localized string).
   */
  var BOOKS_UI_PHRASES = {
    'en-gb': {
      'Color Theme': 'Colour Theme',
      'Color:': 'Colour:',
      'Highlight colors': 'Highlight colours',
      'Favorites': 'Favourites'
    },
    'en-ca': {
      'Color Theme': 'Colour Theme',
      'Color:': 'Colour:',
      'Highlight colors': 'Highlight colours',
      'Favorites': 'Favourites'
    },
    'x-valdauran': {
      'Skip to main content': 'Anar al contengut principal',
      'by Ocean View Archives': 'per Ocean View Archives',
      'Home': 'Acuèlh', 'Library': 'Bibliotèca', 'Crossroads': 'Crossroads',
      'Story Crossroads': 'Story Crossroads', 'The Great Beyond': 'The Great Beyond',
      'Story Arcs': 'Arcs narratius', 'Illustrations': 'Illustracions',
      'Stats': 'Totaus', 'Library Totals': 'Totaus de la bibliotèca',
      'Bookmarks': 'Marca-paginas', 'Settings': 'Preferèncias',
      'Comfort Guide': 'Confòrt', 'About': 'A prepaus', 'Listening Room': 'Sala d’escota',
      'Open menu': 'Dobrir lo menú', 'Close menu': 'Tampar lo menú',
      'Menu': 'Menú', 'Chapters': 'Capítols', 'Bookshelf': 'Estancièr',
      'Save': 'Gardar', 'Saved': 'Gardat',
      'Search This Book': 'Cercar dins cist libre', 'Search Book': 'Cercar dins lo libre',
      'Spoiler-Safe': 'Sens spoilers', 'Notes': 'Nòtas', 'Journal': 'Jornal',
      'Sleep Timer': 'Minutador', 'Controls (?)': 'Comandas (?)',
      'Search all books...': 'Cercar dins totes los libres...',
      'Series Overview': 'Apercebut del libre', 'Book Overview': 'Apercebut del libre',
      'Table of Contents': 'Taula dels capítols',
      'Table of Illustrations': 'Taula de las illustracions',
      'Full Story Map': 'Mapa completa del rècit',
      'Switch Story Path': 'Cambiar de camin narratiu',
      'Saved Walkthroughs': 'Percorses gardats', 'Slots': 'Plassas',
      'Prev Part': 'Part precedenta', 'Next Part': 'Part seguenta',
      'Prev in Arc': 'Precedent dins l’arc', 'Next in Arc': 'Seguent dins l’arc',
      'Previous': 'Precedent', 'Next': 'Seguent',
      'E-Book': 'Libre numeric', 'Text-Only:': 'Tèxte sol :',
      'Line Guide': 'Guida de linha', 'Book Pages': 'Paginas de libre',
      'Scroll Mode': 'Desfilament', 'Continuous Scroll': 'Desfilament continú',
      'Who / Where?': 'Qui / Ont ?', 'Note': 'Nòta', 'Quote Card': 'Carta citacion',
      'Read Here': 'Legir aicí', 'Read Aloud': 'Lectura a vòtz nauta', 'Ready': 'Prèst',
      'Choose Play to listen to this chapter aloud.': 'Clicatz sus Legir per escotar cist capítol.',
      'Personal Marginalia': 'Nòtas personalas', 'My Notes & Highlights': 'Mas nòtas e surlinhatges',
      'Export Notes': 'Exportar las nòtas', 'Close': 'Tampar',
      'This Book': 'Cist libre', 'All Books': 'Totes los libres',
      'Filter highlights or notes…': 'Filtrar las nòtas…', 'Color:': 'Color :',
      'Cancel': 'Anullar', 'Save Highlight & Note': 'Gardar la nòta',
      'Spoiler-Safe Scene Guide': 'Guida de scèna sens spoilers',
      'Who & Where in This Scene': 'Personatges e luòcs de la scèna',
      'Shareable Literary Excerpt': 'Extrach literari de partatjar',
      'Create Quote Postcard': 'Crear una carta de citacion',
      'Card Shape': 'Format de carta', 'Card Backdrop': 'Fons de carta', 'Passage Text': 'Tèxte de l’extrach',
      'Copy Text': 'Copiar lo tèxte', 'Copy Image': 'Copiar l’imatge', 'Save Postcard (.png)': 'Gardar (.png)',
      'Personal Reading Milestones': 'Estapas de lectura', 'My Reading Journal': 'Mon jornal de lectura',
      'Comfort & Navigation Guide': 'Guida de confòrt e navigacion',
      'Keyboard, Mouse & Trackpad Controls': 'Comandas de clavièr e rat',
      'Spoiler-Safe Quick Look': 'Apercebut sens spoilers', 'Story Refresher': 'Memòria del rècit',
      'Saved Story Walkthroughs': 'Percorses narratius gardats',
      'Back to Reading': 'Tornar a la lectura', 'RaggieSoft Preferences': 'Preferèncias RaggieSoft',
      'Reading & Network Settings': 'Preferèncias de lectura e de la ret',
      'Reading Progress, Notes & Story Crossroads Backup': 'Salvagarda de lectura, nòtas e Story Crossroads',
      'Save Reading Backup': 'Gardar la salvagarda de lectura',
      'Restore Reading Backup': 'Restaurar una salvagarda',
      'Offline Reading & Bookshelf Visibility': 'Lectura fòra linha e visibilitat dels libres',
      'Legal & Policies': 'Mencions legalas e politicas',
      'Book Reader App': 'Aplicacion de lectura', 'Publishing Imprint': 'Ostal d’edicion',
      'Welcome Back • Active Reading Session': 'Benvenguda • Lectura en cors',
      'Pick up right where you left off': 'Reprenètz exactament ont vos èretz arrestat',
      'Resume Reading': 'Reprendre la lectura', 'Full Library': 'Tota la bibliotèca',
      'Story Crossroads Library': 'Bibliotèca Story Crossroads',
      'The Great Beyond Library': 'Bibliotèca The Great Beyond',
      'Library-Wide Table of Illustrations': ' Totas las illustracions dels romans',
      'Complete Archive Catalog': 'Catalòg complet dels archius',
      'Enter the Ocean View Library': 'Intrar dins la bibliotèca Ocean View',
      'Open the Library': 'Dobrir la bibliotèca',
      'Story Crossroads Shelf': 'Estancièr Story Crossroads',
      'The Great Beyond Shelf': 'Estancièr The Great Beyond',
      'All-Novel Illustrations': 'Illustracions dels romans',
      'Word Count & Scale Stats': 'Nombre de mots e estatisticas',
      'Word Counts & Scale': 'Nombre de mots',
      'Notes & Highlights': 'Nòtas e surlinhatges', 'Reading Journal': 'Jornal de lectura',
      'Reader Settings': 'Preferèncias de lectura',
      'Switch to Companion RaggieSoft Experiences': 'Passar a las aplicacions companhonas RaggieSoft',
      'Open The Listening Room': 'Dobrir The Listening Room', 'Radio': 'Ràdio',
      'Story Playlists': 'Listas narrativas', 'Open Backstage': 'Dobrir Backstage',
      'Bonus Dossiers': 'Dossièrs bonus',
      'Story Manuscripts': 'Manuscrits dels romans', 'Curated Lore & Liner Notes': 'Archius e nòtas',
      'Combined Corpus': 'Corpus complet', 'Done': 'Fait',
      'Install the App': 'Installar l’aplicacion', 'Install Now': 'Installar ara',
      'Saved Books': 'Libres gardats', 'Aa Appearance': 'Aa Aparéncia', 'Full Screen': 'Plen ecran',
      'Chapter Soundtrack': 'Banda sonora del capítol', 'Lyrics': 'Paraulas',
      'Open in The Listening Room': 'Dobrir dins The Listening Room',
      'Appearance & Reading Comfort': 'Aparéncia e confòrt de lectura', 'Color Theme': 'Tèma de colors'
    },
    'fr-ca': {
      'Skip to main content': 'Passer au contenu principal',
      'by Ocean View Archives': 'par Ocean View Archives',
      'Home': 'Accueil', 'Library': 'Bibliothèque', 'Crossroads': 'Crossroads',
      'Story Crossroads': 'Story Crossroads', 'The Great Beyond': 'The Great Beyond',
      'Story Arcs': 'Arcs narratifs', 'Illustrations': 'Illustrations',
      'Stats': 'Statistiques', 'Library Totals': 'Totaux de la bibliothèque',
      'Bookmarks': 'Signets', 'Settings': 'Paramètres',
      'Comfort Guide': 'Confort', 'About': 'À propos', 'Listening Room': 'Salle d’écoute',
      'Open menu': 'Ouvrir le menu', 'Close menu': 'Fermer le menu',
      'Menu': 'Menu', 'Chapters': 'Chapitres', 'Bookshelf': 'Rayons',
      'Save': 'Enregistrer', 'Saved': 'Enregistré',
      'Search This Book': 'Chercher dans ce livre', 'Search Book': 'Chercher dans le livre',
      'Spoiler-Safe': 'Sans divulgâcheur', 'Notes': 'Notes', 'Journal': 'Journal',
      'Sleep Timer': 'Minuterie', 'Controls (?)': 'Commandes (?)',
      'Search all books...': 'Rechercher dans tous les livres...',
      'Series Overview': 'Aperçu du roman', 'Book Overview': 'Aperçu du roman',
      'Table of Contents': 'Table des matières',
      'Table of Illustrations': 'Table des illustrations',
      'Full Story Map': 'Carte complète des parcours',
      'Switch Story Path': 'Changer de parcours narratif',
      'Saved Walkthroughs': 'Parcours enregistrés', 'Slots': 'Emplacements',
      'Prev Part': 'Partie préc.', 'Next Part': 'Partie suiv.',
      'Prev in Arc': 'Préc. dans l’arc', 'Next in Arc': 'Suiv. dans l’arc',
      'Previous': 'Précédent', 'Next': 'Suivant',
      'E-Book': 'Livre numérique', 'Text-Only:': 'Texte seul :',
      'Line Guide': 'Guide-ligne', 'Book Pages': 'Mode pages',
      'Scroll Mode': 'Défilement', 'Continuous Scroll': 'Défilement continu',
      'Who / Where?': 'Qui / Où?', 'Note': 'Note', 'Quote Card': 'Carte citation',
      'Read Here': 'Lire d’ici', 'Read Aloud': 'Lecture à voix haute', 'Ready': 'Prêt',
      'Choose Play to listen to this chapter aloud.': 'Appuyez sur Lecture pour écouter ce chapitre à voix haute.',
      'Personal Marginalia': 'Notes personnelles', 'My Notes & Highlights': 'Mes notes et surlignages',
      'Export Notes': 'Exporter les notes', 'Close': 'Fermer',
      'This Book': 'Ce livre', 'All Books': 'Tous les livres',
      'Filter highlights or notes…': 'Filtrer les surlignages ou notes…', 'Color:': 'Couleur :',
      'Cancel': 'Annuler', 'Save Highlight & Note': 'Enregistrer la note',
      'Spoiler-Safe Scene Guide': 'Guide de scène sans divulgâcheur',
      'Who & Where in This Scene': 'Personnages et lieux de la scène',
      'Shareable Literary Excerpt': 'Extrait littéraire à partager',
      'Create Quote Postcard': 'Créer une carte citation',
      'Card Shape': 'Format de la carte', 'Card Backdrop': 'Fond de la carte', 'Passage Text': 'Texte du passage',
      'Copy Text': 'Copier le texte', 'Copy Image': 'Copier l’image', 'Save Postcard (.png)': 'Enregistrer (.png)',
      'Personal Reading Milestones': 'Repères de lecture', 'My Reading Journal': 'Mon journal de lecture',
      'Comfort & Navigation Guide': 'Guide de confort et de navigation',
      'Keyboard, Mouse & Trackpad Controls': 'Raccourcis clavier, souris et pavé tactile',
      'Spoiler-Safe Quick Look': 'Aperçu sans divulgâcheur', 'Story Refresher': 'Aide-mémoire du récit',
      'Saved Story Walkthroughs': 'Parcours narratifs enregistrés',
      'Back to Reading': 'Retour à la lecture', 'RaggieSoft Preferences': 'Préférences RaggieSoft',
      'Reading & Network Settings': 'Paramètres de lecture et du réseau',
      'Reading Progress, Notes & Story Crossroads Backup': 'Sauvegarde de progression, notes et Story Crossroads',
      'Save Reading Backup': 'Enregistrer une sauvegarde de lecture',
      'Restore Reading Backup': 'Restaurer une sauvegarde',
      'Offline Reading & Bookshelf Visibility': 'Lecture hors ligne et rayons visibles',
      'Legal & Policies': 'Mentions légales et politiques',
      'Book Reader App': 'Lecteur de livres', 'Publishing Imprint': 'Maison d’édition',
      'Welcome Back • Active Reading Session': 'Bon retour • Lecture en cours',
      'Pick up right where you left off': 'Reprenez exactement là où vous étiez rendu',
      'Resume Reading': 'Reprendre la lecture', 'Full Library': 'Toute la bibliothèque',
      'Story Crossroads Library': 'Bibliothèque Story Crossroads',
      'The Great Beyond Library': 'Bibliothèque The Great Beyond',
      'Library-Wide Table of Illustrations': 'Table générale des illustrations',
      'Complete Archive Catalog': 'Catalogue complet des archives',
      'Enter the Ocean View Library': 'Entrer dans la bibliothèque Ocean View',
      'Open the Library': 'Ouvrir la bibliothèque',
      'Story Crossroads Shelf': 'Rayon Story Crossroads',
      'The Great Beyond Shelf': 'Rayon The Great Beyond',
      'All-Novel Illustrations': 'Illustrations de tous les romans',
      'Word Count & Scale Stats': 'Nombre de mots et statistiques',
      'Word Counts & Scale': 'Nombre de mots',
      'Notes & Highlights': 'Notes et surlignages', 'Reading Journal': 'Journal de lecture',
      'Reader Settings': 'Paramètres de lecture',
      'Switch to Companion RaggieSoft Experiences': 'Découvrir les applications liées RaggieSoft',
      'Open The Listening Room': 'Ouvrir The Listening Room', 'Radio': 'Radio',
      'Story Playlists': 'Listes musicales narratives', 'Open Backstage': 'Ouvrir Backstage',
      'Bonus Dossiers': 'Dossiers bonus',
      'Story Manuscripts': 'Manuscrits des romans', 'Curated Lore & Liner Notes': 'Archives et notes',
      'Combined Corpus': 'Corpus combiné', 'Done': 'Terminé',
      'Install the App': 'Installer l’application', 'Install Now': 'Installer maintenant',
      'Saved Books': 'Livres hors ligne', 'Aa Appearance': 'Aa Apparence', 'Full Screen': 'Plein écran',
      'Chapter Soundtrack': 'Trame sonore du chapitre', 'Lyrics': 'Paroles',
      'Open in The Listening Room': 'Ouvrir dans The Listening Room',
      'Appearance & Reading Comfort': 'Apparence et confort de lecture', 'Color Theme': 'Thème de couleurs'
    },
    'de': {
      'Skip to main content': 'Zum Hauptinhalt springen',
      'by Ocean View Archives': 'von Ocean View Archives',
      'Home': 'Start', 'Library': 'Bibliothek', 'Crossroads': 'Crossroads',
      'Story Crossroads': 'Story Crossroads', 'The Great Beyond': 'The Great Beyond',
      'Story Arcs': 'Handlungsbögen', 'Illustrations': 'Illustrationen',
      'Stats': 'Umfang', 'Library Totals': 'Bibliotheksumfang',
      'Bookmarks': 'Lesezeichen', 'Settings': 'Einstellungen',
      'Comfort Guide': 'Lesekomfort', 'About': 'Über', 'Listening Room': 'Listening Room',
      'Open menu': 'Menü öffnen', 'Close menu': 'Menü schließen',
      'Menu': 'Menü', 'Chapters': 'Kapitel', 'Bookshelf': 'Bücherregal',
      'Save': 'Merken', 'Saved': 'Gemerkt',
      'Search This Book': 'Dieses Buch durchsuchen', 'Search Book': 'Buch durchsuchen',
      'Spoiler-Safe': 'Spoilerfrei', 'Notes': 'Notizen', 'Journal': 'Tagebuch',
      'Sleep Timer': 'Schlummerzeit', 'Controls (?)': 'Steuerung (?)',
      'Search all books...': 'Alle Bücher durchsuchen...',
      'Series Overview': 'Buchübersicht', 'Book Overview': 'Buchübersicht',
      'Table of Contents': 'Inhaltsverzeichnis',
      'Table of Illustrations': 'Illustrationsverzeichnis',
      'Full Story Map': 'Vollständige Erzählkarte',
      'Switch Story Path': 'Erzählpfad wechseln',
      'Saved Walkthroughs': 'Gespeicherte Durchgänge', 'Slots': 'Plätze',
      'Prev Part': 'Vorh. Teil', 'Next Part': 'Nächst. Teil',
      'Prev in Arc': 'Zurück im Bogen', 'Next in Arc': 'Weiter im Bogen',
      'Previous': 'Zurück', 'Next': 'Weiter',
      'E-Book': 'E-Book', 'Text-Only:': 'Nur Text:',
      'Line Guide': 'Zeilenfokus', 'Book Pages': 'Buchseiten',
      'Scroll Mode': 'Bildlauf', 'Continuous Scroll': 'Fortlaufender Bildlauf',
      'Who / Where?': 'Wer / Wo?', 'Note': 'Notiz', 'Quote Card': 'Zitatkarte',
      'Read Here': 'Ab hier vorlesen', 'Read Aloud': 'Vorlesen', 'Ready': 'Bereit',
      'Choose Play to listen to this chapter aloud.': 'Wählen Sie Start, um dieses Kapitel vorlesen zu lassen.',
      'Personal Marginalia': 'Persönliche Randnotizen', 'My Notes & Highlights': 'Meine Notizen & Markierungen',
      'Export Notes': 'Notizen exportieren', 'Close': 'Schließen',
      'This Book': 'Dieses Buch', 'All Books': 'Alle Bücher',
      'Filter highlights or notes…': 'Markierungen oder Notizen filtern…', 'Color:': 'Farbe:',
      'Cancel': 'Abbrechen', 'Save Highlight & Note': 'Markierung & Notiz speichern',
      'Spoiler-Safe Scene Guide': 'Spoilerfreier Szenenbegleiter',
      'Who & Where in This Scene': 'Figuren & Orte dieser Szene',
      'Shareable Literary Excerpt': 'Teilbares Romanzitat',
      'Create Quote Postcard': 'Zitat-Postkarte erstellen',
      'Card Shape': 'Kartenformat', 'Card Backdrop': 'Kartenhintergrund', 'Passage Text': 'Zitattext',
      'Copy Text': 'Text kopieren', 'Copy Image': 'Bild kopieren', 'Save Postcard (.png)': 'Postkarte speichern (.png)',
      'Personal Reading Milestones': 'Persönliche Lesemeilensteine', 'My Reading Journal': 'Mein Lesetagebuch',
      'Comfort & Navigation Guide': 'Komfort- & Navigationshilfe',
      'Keyboard, Mouse & Trackpad Controls': 'Tastatur-, Maus- & Trackpad-Steuerung',
      'Spoiler-Safe Quick Look': 'Spoilerfreier Schnellblick', 'Story Refresher': 'Handlungsrückblick',
      'Saved Story Walkthroughs': 'Gespeicherte Erzählpfade',
      'Back to Reading': 'Zurück zum Lesen', 'RaggieSoft Preferences': 'RaggieSoft Einstellungen',
      'Reading & Network Settings': 'Lese- & Netzwerkeinstellungen',
      'Reading Progress, Notes & Story Crossroads Backup': 'Lesefortschritt, Notizen & Story-Crossroads-Sicherung',
      'Save Reading Backup': 'Lesesicherung speichern',
      'Restore Reading Backup': 'Lesesicherung laden',
      'Offline Reading & Bookshelf Visibility': 'Offline-Lesen & Bücherregal-Auswahl',
      'Legal & Policies': 'Rechtliches & Richtlinien',
      'Book Reader App': 'Book-Reader-App', 'Publishing Imprint': 'Edition',
      'Welcome Back • Active Reading Session': 'Willkommen zurück • Aktuelle Lektüre',
      'Pick up right where you left off': 'Lesen Sie genau dort weiter, wo Sie aufgehört haben',
      'Resume Reading': 'Weiterlesen', 'Full Library': 'Gesamte Bibliothek',
      'Story Crossroads Library': 'Story-Crossroads-Bibliothek',
      'The Great Beyond Library': 'The-Great-Beyond-Bibliothek',
      'Library-Wide Table of Illustrations': 'Gesamtes Illustrationsverzeichnis',
      'Complete Archive Catalog': 'Vollständiger Archivkatalog',
      'Enter the Ocean View Library': 'Ocean-View-Bibliothek öffnen',
      'Open the Library': 'Bibliothek öffnen',
      'Story Crossroads Shelf': 'Story-Crossroads-Regal',
      'The Great Beyond Shelf': 'The-Great-Beyond-Regal',
      'All-Novel Illustrations': 'Alle Romanillustrationen',
      'Word Count & Scale Stats': 'Wortanzahl & Umfang',
      'Word Counts & Scale': 'Wortanzahl & Umfang',
      'Notes & Highlights': 'Notizen & Markierungen', 'Reading Journal': 'Lesetagebuch',
      'Reader Settings': 'Leseeinstellungen',
      'Switch to Companion RaggieSoft Experiences': 'Zu begleitenden RaggieSoft-Erlebnissen wechseln',
      'Open The Listening Room': 'The Listening Room öffnen', 'Radio': 'Radio',
      'Story Playlists': 'Story-Wiedergabelisten', 'Open Backstage': 'Backstage öffnen',
      'Bonus Dossiers': 'Bonus-Dossiers',
      'Story Manuscripts': 'Romanmanuskripte', 'Curated Lore & Liner Notes': 'Hintergrundtexte & Begleitnotizen',
      'Combined Corpus': 'Gesamtwerk', 'Done': 'Fertig',
      'Install the App': 'App installieren', 'Install Now': 'Jetzt installieren',
      'Saved Books': 'Offline-Bücher', 'Aa Appearance': 'Aa Darstellung', 'Full Screen': 'Vollbild',
      'Chapter Soundtrack': 'Kapitel-Soundtrack', 'Lyrics': 'Liedtexte',
      'Open in The Listening Room': 'In The Listening Room öffnen',
      'Appearance & Reading Comfort': 'Darstellung & Lesekomfort', 'Color Theme': 'Farbthema'
    },
    'cs': {
      'Skip to main content': 'Přeskočit na hlavní obsah',
      'by Ocean View Archives': 'od Ocean View Archives',
      'Home': 'Domů', 'Library': 'Knihovna', 'Crossroads': 'Crossroads',
      'Story Crossroads': 'Story Crossroads', 'The Great Beyond': 'The Great Beyond',
      'Story Arcs': 'Příběhové oblouky', 'Illustrations': 'Ilustrace',
      'Stats': 'Statistiky', 'Library Totals': 'Rozsah knihovny',
      'Bookmarks': 'Záložky', 'Settings': 'Nastavení',
      'Comfort Guide': 'Pohodlí', 'About': 'O projektu', 'Listening Room': 'Poslechová místnost',
      'Open menu': 'Otevřít nabídku', 'Close menu': 'Zavřít nabídku',
      'Menu': 'Nabídka', 'Chapters': 'Kapitoly', 'Bookshelf': 'Knihovna',
      'Save': 'Uložit', 'Saved': 'Uloženo',
      'Search This Book': 'Hledat v této knize', 'Search Book': 'Hledat v knize',
      'Spoiler-Safe': 'Bez spoilerů', 'Notes': 'Poznámky', 'Journal': 'Deník',
      'Sleep Timer': 'Časovač', 'Controls (?)': 'Ovládání (?)',
      'Search all books...': 'Hledat ve všech knihách...',
      'Series Overview': 'Přehled knihy', 'Book Overview': 'Přehled knihy',
      'Table of Contents': 'Obsah kapitol',
      'Table of Illustrations': 'Seznam ilustrací',
      'Full Story Map': 'Úplná mapa příběhu',
      'Switch Story Path': 'Změnit příběhovou trasu',
      'Saved Walkthroughs': 'Uložené průchody', 'Slots': 'Pozice',
      'Prev Part': 'Předch. část', 'Next Part': 'Další část',
      'Prev in Arc': 'Předch. v oblouku', 'Next in Arc': 'Další v oblouku',
      'Previous': 'Předchozí', 'Next': 'Další',
      'E-Book': 'E-kniha', 'Text-Only:': 'Pouze text:',
      'Line Guide': 'Vodicí řádek', 'Book Pages': 'Stránky knihy',
      'Scroll Mode': 'Posun', 'Continuous Scroll': 'Plynulý posun',
      'Who / Where?': 'Kdo / Kde?', 'Note': 'Poznámka', 'Quote Card': 'Karta s citátem',
      'Read Here': 'Předčítat odsud', 'Read Aloud': 'Předčítání', 'Ready': 'Připraveno',
      'Choose Play to listen to this chapter aloud.': 'Zvolte Přehrát pro hlasité předčítání této kapitoly.',
      'Personal Marginalia': 'Osobní poznámky', 'My Notes & Highlights': 'Moje poznámky a zvýraznění',
      'Export Notes': 'Exportovat poznámky', 'Close': 'Zavřít',
      'This Book': 'Tato kniha', 'All Books': 'Všechny knihy',
      'Filter highlights or notes…': 'Filtrovat zvýraznění či poznámky…', 'Color:': 'Barva:',
      'Cancel': 'Zrušit', 'Save Highlight & Note': 'Uložit zvýraznění a poznámku',
      'Spoiler-Safe Scene Guide': 'Průvodce scénou bez spoilerů',
      'Who & Where in This Scene': 'Postavy a místa v této scéně',
      'Shareable Literary Excerpt': 'Literární úryvek ke sdílení',
      'Create Quote Postcard': 'Vytvořit pohlednici s citátem',
      'Card Shape': 'Tvar karty', 'Card Backdrop': 'Pozadí karty', 'Passage Text': 'Text úryvku',
      'Copy Text': 'Kopírovat text', 'Copy Image': 'Kopírovat obrázek', 'Save Postcard (.png)': 'Uložit pohlednici (.png)',
      'Personal Reading Milestones': 'Čtenářské milníky', 'My Reading Journal': 'Můj čtenářský deník',
      'Comfort & Navigation Guide': 'Průvodce pohodlím a ovládáním',
      'Keyboard, Mouse & Trackpad Controls': 'Ovládání klávesnicí, myší a trackpadem',
      'Spoiler-Safe Quick Look': 'Rychlý přehled bez spoilerů', 'Story Refresher': 'Připomenutí děje',
      'Saved Story Walkthroughs': 'Uložené průchody příběhem',
      'Back to Reading': 'Zpět ke čtení', 'RaggieSoft Preferences': 'Nastavení RaggieSoft',
      'Reading & Network Settings': 'Nastavení čtení a sítě',
      'Reading Progress, Notes & Story Crossroads Backup': 'Záloha postupu čtení, poznámek a Story Crossroads',
      'Save Reading Backup': 'Uložit zálohu čtení',
      'Restore Reading Backup': 'Obnovit zálohu čtení',
      'Offline Reading & Bookshelf Visibility': 'Čtení offline a viditelnost knih',
      'Legal & Policies': 'Právní informace a zásady',
      'Book Reader App': 'Čtečka knih', 'Publishing Imprint': 'Knižní edice',
      'Welcome Back • Active Reading Session': 'Vítejte zpět • Rozčtená kapitola',
      'Pick up right where you left off': 'Pokračujte přesně tam, kde jste skončili',
      'Resume Reading': 'Pokračovat ve čtení', 'Full Library': 'Celá knihovna',
      'Story Crossroads Library': 'Knihovna Story Crossroads',
      'The Great Beyond Library': 'Knihovna The Great Beyond',
      'Library-Wide Table of Illustrations': 'Celkový seznam ilustrací',
      'Complete Archive Catalog': 'Úplný katalog archivu',
      'Enter the Ocean View Library': 'Vstoupit do knihovny Ocean View',
      'Open the Library': 'Otevřít knihovnu',
      'Story Crossroads Shelf': 'Police Story Crossroads',
      'The Great Beyond Shelf': 'Police The Great Beyond',
      'All-Novel Illustrations': 'Ilustrace ze všech románů',
      'Word Count & Scale Stats': 'Počty slov a rozsah',
      'Word Counts & Scale': 'Počty slov a rozsah',
      'Notes & Highlights': 'Poznámky a zvýraznění', 'Reading Journal': 'Čtenářský deník',
      'Reader Settings': 'Nastavení čtení',
      'Switch to Companion RaggieSoft Experiences': 'Přejít na doprovodné aplikace RaggieSoft',
      'Open The Listening Room': 'Otevřít The Listening Room', 'Radio': 'Rádio',
      'Story Playlists': 'Příběhové seznamy skladeb', 'Open Backstage': 'Otevřít Backstage',
      'Bonus Dossiers': 'Bonusové spisy',
      'Story Manuscripts': 'Rukopisy příběhů', 'Curated Lore & Liner Notes': 'Doprovodné texty a poznámky',
      'Combined Corpus': 'Celkový rozsah díla', 'Done': 'Hotovo',
      'Install the App': 'Nainstalovat aplikaci', 'Install Now': 'Instalovat nyní',
      'Saved Books': 'Offline knihy', 'Aa Appearance': 'Aa Vzhled', 'Full Screen': 'Celá obrazovka',
      'Chapter Soundtrack': 'Hudební doprovod kapitoly', 'Lyrics': 'Texty',
      'Open in The Listening Room': 'Otevřít v The Listening Room',
      'Appearance & Reading Comfort': 'Vzhled a pohodlí čtení', 'Color Theme': 'Barevný motiv'
    },
    'la': {
      'Skip to main content': 'Transi ad caput rei',
      'by Ocean View Archives': 'ab Ocean View Archives',
      'Home': 'Domus', 'Library': 'Bibliotheca', 'Crossroads': 'Crossroads',
      'Story Crossroads': 'Story Crossroads', 'The Great Beyond': 'The Great Beyond',
      'Story Arcs': 'Cursus fabularum', 'Illustrations': 'Imagines',
      'Stats': 'Summae', 'Library Totals': 'Summae bibliothecae',
      'Bookmarks': 'Signacula', 'Settings': 'Temperamenta',
      'Comfort Guide': 'Commoditas', 'About': 'De opere', 'Listening Room': 'Auditorium',
      'Open menu': 'Aperi indicem', 'Close menu': 'Claude indicem',
      'Menu': 'Index', 'Chapters': 'Capita', 'Bookshelf': 'Pluteus',
      'Save': 'Serva', 'Saved': 'Servatum',
      'Search This Book': 'Quaere in hoc libro', 'Search Book': 'Quaere in libro',
      'Spoiler-Safe': 'Sine praenuntio', 'Notes': 'Adnotationes', 'Journal': 'Commentarii',
      'Sleep Timer': 'Quies', 'Controls (?)': 'Moderamina (?)',
      'Search all books...': 'Quaere per omnes libros...',
      'Series Overview': 'Conspectus libri', 'Book Overview': 'Conspectus libri',
      'Table of Contents': 'Index capitum',
      'Table of Illustrations': 'Index imaginum',
      'Full Story Map': 'Tabula omnium viarum',
      'Switch Story Path': 'Muta viam fabulae',
      'Saved Walkthroughs': 'Cursus servati', 'Slots': 'Loci',
      'Prev Part': 'Pars prior', 'Next Part': 'Pars proxima',
      'Prev in Arc': 'Prior in cursu', 'Next in Arc': 'Proxima in cursu',
      'Previous': 'Prior', 'Next': 'Proxima',
      'E-Book': 'Liber digitalis', 'Text-Only:': 'Verba tantum:',
      'Line Guide': 'Regula versus', 'Book Pages': 'Paginae libri',
      'Scroll Mode': 'Volumen', 'Continuous Scroll': 'Volumen continuum',
      'Who / Where?': 'Quis / Ubi?', 'Note': 'Nota', 'Quote Card': 'Tabella sententiae',
      'Read Here': 'Recita hinc', 'Read Aloud': 'Recitatio clara', 'Ready': 'Paratum',
      'Choose Play to listen to this chapter aloud.': 'Preme Recitare ut hoc caput clara voce audias.',
      'Personal Marginalia': 'Adnotationes propriae', 'My Notes & Highlights': 'Adnotationes et lumina mea',
      'Export Notes': 'Educere adnotationes', 'Close': 'Claudere',
      'This Book': 'Hic liber', 'All Books': 'Omnes libri',
      'Filter highlights or notes…': 'Excerpere adnotationes…', 'Color:': 'Color:',
      'Cancel': 'Omittatur', 'Save Highlight & Note': 'Serva adnotationem',
      'Spoiler-Safe Scene Guide': 'Index scaenae tutus',
      'Who & Where in This Scene': 'Personae et loca scaenae',
      'Shareable Literary Excerpt': 'Sententia excerpta',
      'Create Quote Postcard': 'Finge tabellam sententiae',
      'Card Shape': 'Forma tabellae', 'Card Backdrop': 'Color fundi', 'Passage Text': 'Verba loci',
      'Copy Text': 'Exscribe verba', 'Copy Image': 'Exscribe imaginem', 'Save Postcard (.png)': 'Serva tabellam (.png)',
      'Personal Reading Milestones': ' Memoriae lectionis', 'My Reading Journal': 'Commentarii lectionis meae',
      'Comfort & Navigation Guide': 'Ratio commodae lectionis',
      'Keyboard, Mouse & Trackpad Controls': 'Moderamina clavium et muris',
      'Spoiler-Safe Quick Look': 'Conspectus tutus', 'Story Refresher': 'Memoria fabulae',
      'Saved Story Walkthroughs': 'Cursus fabulae servati',
      'Back to Reading': 'Redi ad lectionem', 'RaggieSoft Preferences': 'Temperamenta RaggieSoft',
      'Reading & Network Settings': 'Temperamenta lectionis et retis',
      'Reading Progress, Notes & Story Crossroads Backup': 'Tutela progressus, adnotationum et Story Crossroads',
      'Save Reading Backup': 'Serva tutelam lectionis',
      'Restore Reading Backup': 'Restitue tutelam lectionis',
      'Offline Reading & Bookshelf Visibility': 'Lectio sine nexu et pluteus librorum',
      'Legal & Policies': 'Leges et praecepta',
      'Book Reader App': 'Lector librorum', 'Publishing Imprint': 'Domus editoria',
      'Welcome Back • Active Reading Session': 'Salve iterum • Lectio incepta',
      'Pick up right where you left off': 'Perge inde ubi nuper substitisti',
      'Resume Reading': 'Perge legere', 'Full Library': 'Tota bibliotheca',
      'Story Crossroads Library': 'Bibliotheca Story Crossroads',
      'The Great Beyond Library': 'Bibliotheca The Great Beyond',
      'Library-Wide Table of Illustrations': 'Index universalis imaginum',
      'Complete Archive Catalog': 'Index plenus tabularii',
      'Enter the Ocean View Library': 'Intra bibliothecam Ocean View',
      'Open the Library': 'Aperi bibliothecam',
      'Story Crossroads Shelf': 'Pluteus Story Crossroads',
      'The Great Beyond Shelf': 'Pluteus The Great Beyond',
      'All-Novel Illustrations': 'Imagines omnium librorum',
      'Word Count & Scale Stats': 'Summae verborum',
      'Word Counts & Scale': 'Summae verborum',
      'Notes & Highlights': 'Adnotationes et lumina', 'Reading Journal': 'Commentarii lectionis',
      'Reader Settings': 'Temperamenta lectionis',
      'Switch to Companion RaggieSoft Experiences': 'Transi ad opera socia RaggieSoft',
      'Open The Listening Room': 'Aperi The Listening Room', 'Radio': 'Radiophonia',
      'Story Playlists': 'Ordines carminum', 'Open Backstage': 'Aperi Backstage',
      'Bonus Dossiers': 'Commentarii additi',
      'Story Manuscripts': 'Volumina fabularum', 'Curated Lore & Liner Notes': 'Tabularia et adnotationes',
      'Combined Corpus': 'Summa omnium verborum', 'Done': 'Factum',
      'Install the App': 'Institue instrumentum', 'Install Now': 'Institue nunc',
      'Saved Books': 'Libri servati', 'Aa Appearance': 'Aa Species', 'Full Screen': 'Plenum album',
      'Chapter Soundtrack': 'Concentus capitis', 'Lyrics': 'Verba',
      'Open in The Listening Room': 'Aperi in The Listening Room',
      'Appearance & Reading Comfort': 'Species et commoditas lectionis', 'Color Theme': 'Colores'
    }
  };
  BOOKS_UI_PHRASES['fr'] = Object.assign({}, BOOKS_UI_PHRASES['fr-ca'], {
    'Bookmarks': 'Marque-pages',
    'Spoiler-Safe': 'Sans spoiler',
    'Spoiler-Safe Scene Guide': 'Guide de scène sans spoiler',
    'Spoiler-Safe Quick Look': 'Aperçu sans spoiler',
    'Reading Journal': 'Carnet de lecture',
    'My Reading Journal': 'Mon carnet de lecture'
  });

  function lookupUiPhrase(locale, rawTrimmed) {
    if (!rawTrimmed || locale === 'en-us') return rawTrimmed;
    var dict = BOOKS_UI_PHRASES[locale];
    if (dict && dict[rawTrimmed]) return dict[rawTrimmed];
    return null;
  }

  function isExcludedElement(el) {
    if (!el || typeof el.closest !== 'function') return true;
    return Boolean(el.closest(EXCLUDED_SUBTREE_SELECTOR));
  }

  var isApplying = false;

  function applyBooksUiLocalization(rootNode) {
    if (isApplying || typeof document === 'undefined') return;
    isApplying = true;
    try {
      var locale = detectActiveLocale();
      if (window.RaggieSoftI18n && typeof window.RaggieSoftI18n.applyHtmlLang === 'function') {
        window.RaggieSoftI18n.applyHtmlLang(locale);
      }

      var scope = rootNode && rootNode.nodeType === 1 ? rootNode : document.body;
      if (!scope) return;

      /* 1. Translate UI chrome text nodes while strictly skipping `.story-content` novel prose */
      var walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT, null);
      var tNode;
      while ((tNode = walker.nextNode())) {
        var parent = tNode.parentElement;
        if (!parent || isExcludedElement(parent)) continue;

        var currentVal = tNode.nodeValue || '';
        var trimmed = currentVal.trim();
        if (!trimmed) continue;

        /* Detect dynamic toggle buttons like `#rs-nav-flow-label` (`Book Pages` <-> `Scroll Mode`):
         * If `reader.js` wrote a brand-new English label (`Book Pages` or `Scroll Mode`) over an
         * existing translated node, refresh `__rsOrigText` cleanly! */
        if (tNode.__rsOrigText && tNode.__rsLastApplied && trimmed !== tNode.__rsLastApplied) {
          tNode.__rsOrigText = trimmed;
        }
        var baseEng = tNode.__rsOrigText || trimmed;

        if (locale === 'en-us') {
          if (tNode.__rsOrigText && trimmed !== tNode.__rsOrigText) {
            var lead0 = currentVal.match(/^\s*/)[0];
            var trail0 = currentVal.match(/\s*$/)[0];
            tNode.nodeValue = lead0 + tNode.__rsOrigText + trail0;
            tNode.__rsLastApplied = tNode.__rsOrigText;
          }
          continue;
        }

        var translated = lookupUiPhrase(locale, baseEng);
        if (translated) {
          if (!tNode.__rsOrigText) tNode.__rsOrigText = baseEng;
          var lead = currentVal.match(/^\s*/)[0];
          var trail = currentVal.match(/\s*$/)[0];
          var nextVal = lead + translated + trail;
          if (tNode.nodeValue !== nextVal) {
            tNode.nodeValue = nextVal;
          }
          tNode.__rsLastApplied = translated;
        }
      }

      /* 2. Translate UI input placeholders and button tooltips/labels */
      var attrTargets = scope.querySelectorAll('[placeholder], [title], [aria-label]');
      for (var i = 0; i < attrTargets.length; i++) {
        var el = attrTargets[i];
        if (isExcludedElement(el)) continue;
        var attrs = ['placeholder', 'title', 'aria-label'];
        for (var a = 0; a < attrs.length; a++) {
          var attrName = attrs[a];
          var val = el.getAttribute(attrName);
          if (!val) continue;
          var origKey = 'data-rs-orig-' + attrName;
          var origVal = el.getAttribute(origKey) || val.trim();
          if (locale === 'en-us') {
            if (el.hasAttribute(origKey) && val !== origVal) {
              el.setAttribute(attrName, origVal);
            }
          } else {
            var trAttr = lookupUiPhrase(locale, origVal);
            if (trAttr) {
              if (!el.hasAttribute(origKey)) el.setAttribute(origKey, origVal);
              if (val !== trAttr) el.setAttribute(attrName, trAttr);
            }
          }
        }
      }
    } finally {
      isApplying = false;
    }
  }

  /* Run on initial load, after Stardust SPA route swaps, and on live `rs:locale-change`! */
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { applyBooksUiLocalization(); });
  } else {
    applyBooksUiLocalization();
  }
  window.addEventListener('load', function () { applyBooksUiLocalization(); });
  document.addEventListener('stardust:loaded', function () { applyBooksUiLocalization(); });
  window.addEventListener('rs:locale-change', function () { applyBooksUiLocalization(); });

  /* Lightweight debounced `MutationObserver` so dynamically toggled buttons (`Book Pages` <-> `Scroll Mode`) stay localized */
  var mutTimer = null;
  if (typeof MutationObserver !== 'undefined') {
    var bindObserver = function () {
      if (!document.body) return;
      var obs = new MutationObserver(function () {
        if (isApplying) return;
        if (mutTimer) clearTimeout(mutTimer);
        mutTimer = setTimeout(function () { applyBooksUiLocalization(); }, 60);
      });
      obs.observe(document.body, { childList: true, subtree: true, characterData: true });
    };
    if (document.body) bindObserver();
    else document.addEventListener('DOMContentLoaded', bindObserver);
  }

  window.RaggieSoftBooksUiI18n = {
    apply: applyBooksUiLocalization,
    getLocale: detectActiveLocale
  };
})();
