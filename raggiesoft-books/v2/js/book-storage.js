/**
 * @license MIT
 * =============================================================================
 * FILE: raggiesoft-assets/raggiesoft-books/v2/js/book-storage.js
 * APP:  RaggieSoft Book Reader v0.2 — Shared `@raggiesoft/book-canvas` Core
 * =============================================================================
 * PLAIN-ENGLISH OVERVIEW FOR 100-LEVEL READERS:
 *   What is this file?
 *     RaggieSoft Book Reader never forces anyone to create an account or log in.
 *     Instead, all of your reading spots, bookmarks, colored highlights, margin
 *     notes, Story Crossroads decisions, 3 saved walkthrough slots, Parallel
 *     Perspectives progress, Reading Queue ("Up Next"), and `Aa` comfort
 *     settings live privately on your own device—and can be exported anytime as
 *     a single portable `raggiesoft-reading-backup.json` (`version: 2`) file!
 *
 *   Why is backwards compatibility so important here?
 *     Readers already have progress saved in `v0.1` keys inside `localStorage`
 *     (such as `reader-settings`, `rs-reading-progress`, `rs-bookmarks`,
 *     `rs-highlights`, `rs-story-choices-<slug>`, and `rs-perspectives-read`).
 *     By reading and writing those EXACT storage keys (and syncing seamlessly
 *     with macOS/iOS `WKWebView` and Windows `WebView2` hosts plus
 *     `BroadcastChannel` across multiple open Book Windows), upgrading to `v0.2`
 *     loses ZERO bookmarks, ZERO highlights, and ZERO reading progress!
 * =============================================================================
 */

(function (globalScope) {
    'use strict';

    /**
     * Exact `localStorage` key names shared 1:1 with `v0.1` so upgrading from
     * `v0.1` to `v0.2` preserves 100% of user state automatically.
     */
    const KEYS = {
        SETTINGS: 'reader-settings',
        LINE_HEIGHT: 'rs-line-height',
        SIDEBAR_COLLAPSED: 'rs-sidebar-collapsed',
        PROGRESS: 'rs-reading-progress',
        LAST_READ: 'rs-last-read',
        LAST_READ_TITLE: 'rs-last-read-title',
        BOOKMARKS: 'rs-bookmarks',
        HIGHLIGHTS: 'rs-highlights',
        JOURNAL: 'rs-reading-journal',
        QUEUE: 'rs-reading-queue',
        HIDDEN: 'rs-hidden-books',
        WALKTHROUGHS: 'rs-story-walkthroughs',
        PERSPECTIVES: 'rs-perspectives-read',
        OFFLINE_BOOKS: 'rs-offline-books',
        LYRIC_MODE: 'rs-lyric-display-mode',
        CHOICES_PREFIX: 'rs-story-choices-'
    };

    /**
     * CSS font-family lookup table matching `--bc-font-*` tokens in
     * `book-canvas-tokens.css`.
     */
    const FONT_STACKS = {
        georgia: 'Georgia, "Iowan Old Style", "Palatino Linotype", "Times New Roman", serif',
        lora: '"Lora", "Charter", Georgia, serif',
        system: '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI Variable Text", "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
        inter: '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
        atkinson: '"Atkinson Hyperlegible", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
        opendyslexic: '"OpenDyslexic", "Atkinson Hyperlegible", sans-serif'
    };

    /**
     * Default human-first paper-calm reading preferences.
     */
    const DEFAULT_PREFERENCES = {
        theme: 'auto',
        readingFlow: 'paged',
        pageSpread: 'auto',
        fontFamily: 'georgia',
        fontSize: 1.15,
        lineHeight: '1.78',
        width: 'default',
        translationMode: 'original',
        customThemeEnabled: true,
        eveningWindDown: false,
        unrollDestinationSigns: false,
        readAloudRate: 1.0,
        lineFocusMode: 'off',
        footerStatusMode: 'pages',
        sidebarCollapsed: true
    };

    /**
     * Safely parses a JSON string from `localStorage` without ever throwing an
     * uncaught exception if storage is disabled or corrupted.
     */
    function safeReadJson(key, fallbackValue) {
        try {
            const raw = globalScope.localStorage ? globalScope.localStorage.getItem(key) : null;
            if (!raw) return fallbackValue;
            const parsed = JSON.parse(raw);
            return parsed !== null && parsed !== undefined ? parsed : fallbackValue;
        } catch (_err) {
            return fallbackValue;
        }
    }

    /**
     * Safely serializes a JavaScript object or array to `localStorage`.
     */
    function safeWriteJson(key, value) {
        try {
            if (globalScope.localStorage) {
                globalScope.localStorage.setItem(key, JSON.stringify(value));
            }
        } catch (_err) {
            /* Private Browsing or quota exceeded — continue gracefully in memory */
        }
    }

    /**
     * Normalizes any legacy or full CSS font-family name into one of our six
     * clean canonical font identifiers (`georgia`, `lora`, `system`, `inter`,
     * `atkinson`, `opendyslexic`).
     */
    function normalizeFontKey(rawFont) {
        if (!rawFont || typeof rawFont !== 'string') return 'georgia';
        const lower = rawFont.toLowerCase().trim();
        if (FONT_STACKS[lower]) return lower;
        if (lower.includes('opendyslexic') || lower.includes('dyslexic')) return 'opendyslexic';
        if (lower.includes('atkinson')) return 'atkinson';
        if (lower.includes('inter')) return 'inter';
        if (lower.includes('lora')) return 'lora';
        if (lower.includes('system') || lower.includes('sans') || lower.includes('segoe')) return 'system';
        return 'georgia';
    }

    /**
     * `BookReaderStorage` manages all reading preferences, progress, marginalia,
     * Story Crossroads choices, Parallel Perspectives completion, and live
     * multi-window sync.
     */
    class BookReaderStorage {
        constructor() {
            this.listeners = new Set();
            this.channel = null;

            /* Open a browser `BroadcastChannel` so if a reader opens two Book
               Windows side-by-side (e.g., Preston's chapter and Rebecca's
               Parallel Perspective), changing `Aa` text size or color theme in
               one window updates the other window immediately! */
            if (typeof globalScope.BroadcastChannel === 'function') {
                try {
                    this.channel = new globalScope.BroadcastChannel('rs-book-reader-v2');
                    this.channel.addEventListener('message', (ev) => {
                        if (ev && ev.data && ev.data.type) {
                            this.applyPreferencesToDom();
                            this.emitChange(ev.data.type, ev.data.payload || null, true);
                        }
                    });
                } catch (_err) {
                    this.channel = null;
                }
            }
        }

        /**
         * Subscribes a callback function `(eventType, payload) => void` to
         * storage updates. Returns an unsubscribe cleanup function.
         */
        subscribe(callback) {
            this.listeners.add(callback);
            return () => this.listeners.delete(callback);
        }

        /**
         * Notifies in-window subscribers, open sibling windows, and optional
         * native macOS/iOS (`WKWebView`) or Windows (`WebView2`) host bridges.
         */
        emitChange(eventType, payload, fromRemoteWindow = false) {
            for (const fn of this.listeners) {
                try {
                    fn(eventType, payload);
                } catch (_err) {
                    /* Keep sibling listeners running even if one throws */
                }
            }
            if (!fromRemoteWindow) {
                if (this.channel) {
                    try {
                        this.channel.postMessage({ type: eventType, payload });
                    } catch (_err) {}
                }
                this.notifyNativeHost(eventType, payload);
            }
        }

        /**
         * Sends a structured message to native macOS/iOS `WKWebView` or Windows
         * `WebView2` when running inside the native desktop/mobile apps.
         */
        notifyNativeHost(eventType, payload) {
            try {
                if (
                    globalScope.webkit &&
                    globalScope.webkit.messageHandlers &&
                    globalScope.webkit.messageHandlers.bookBridge
                ) {
                    globalScope.webkit.messageHandlers.bookBridge.postMessage({
                        type: eventType,
                        payload: payload || {}
                    });
                } else if (
                    globalScope.chrome &&
                    globalScope.chrome.webview &&
                    typeof globalScope.chrome.webview.postMessage === 'function'
                ) {
                    globalScope.chrome.webview.postMessage({
                        type: eventType,
                        payload: payload || {}
                    });
                }
            } catch (_err) {}
        }

        /* =====================================================================
           1. READING COMFORT PREFERENCES (`Aa` Popover & Settings)
           ===================================================================== */

        getPreferences() {
            const stored = safeReadJson(KEYS.SETTINGS, {});
            const storedLh = globalScope.localStorage
                ? globalScope.localStorage.getItem(KEYS.LINE_HEIGHT)
                : null;
            const collapsedFlag = globalScope.localStorage
                ? globalScope.localStorage.getItem(KEYS.SIDEBAR_COLLAPSED)
                : null;

            let fontSize = parseFloat(stored.fontSize);
            if (Number.isNaN(fontSize) || fontSize < 0.8 || fontSize > 2.4) {
                if (typeof stored.fontScalePercent === 'number') {
                    fontSize = Math.round((stored.fontScalePercent / 100) * 1.15 * 100) / 100;
                } else {
                    fontSize = DEFAULT_PREFERENCES.fontSize;
                }
            }

            return {
                theme: stored.theme || DEFAULT_PREFERENCES.theme,
                readingFlow: stored.readingFlow === 'scroll' ? 'scroll' : 'paged',
                pageSpread: stored.pageSpread === 'single' ? 'single' : 'auto',
                fontFamily: normalizeFontKey(stored.fontFamily),
                fontSize,
                lineHeight: String(stored.lineHeight || storedLh || DEFAULT_PREFERENCES.lineHeight),
                width: ['default', 'wide', 'full'].includes(stored.width || stored.pageWidth)
                    ? (stored.width || stored.pageWidth)
                    : 'default',
                translationMode: stored.translationMode === 'inline' ? 'inline' : 'original',
                customThemeEnabled: stored.customThemeEnabled !== false,
                eveningWindDown: Boolean(stored.eveningWindDown),
                unrollDestinationSigns: Boolean(stored.unrollDestinationSigns),
                readAloudRate: Number(stored.readAloudRate) > 0 ? Number(stored.readAloudRate) : 1.0,
                lineFocusMode: ['off', 'narrow', 'wide'].includes(stored.lineFocusMode)
                    ? stored.lineFocusMode
                    : 'off',
                footerStatusMode: ['pages', 'time', 'minimal'].includes(stored.footerStatusMode)
                    ? stored.footerStatusMode
                    : 'pages',
                sidebarCollapsed: collapsedFlag !== null ? collapsedFlag === '1' : true
            };
        }

        savePreferences(partialPrefs) {
            const merged = Object.assign({}, this.getPreferences(), partialPrefs || {});
            merged.fontFamily = normalizeFontKey(merged.fontFamily);
            merged.fontScalePercent = Math.round((merged.fontSize / 1.15) * 100);

            safeWriteJson(KEYS.SETTINGS, merged);
            try {
                if (globalScope.localStorage) {
                    globalScope.localStorage.setItem(KEYS.LINE_HEIGHT, String(merged.lineHeight));
                    globalScope.localStorage.setItem(
                        KEYS.SIDEBAR_COLLAPSED,
                        merged.sidebarCollapsed ? '1' : '0'
                    );
                }
            } catch (_err) {}

            this.applyPreferencesToDom(merged);
            this.emitChange('PREFERENCES_CHANGED', merged);
            return merged;
        }

        /**
         * Applies typography, paper palette, Evening Wind-Down (`7:30 PM – 6:30 AM`),
         * reading flow (`paged` vs `scroll`), and page spread (`auto` vs `single`)
         * directly onto `<html>` and `<body>`.
         */
        applyPreferencesToDom(explicitPrefs) {
            if (typeof document === 'undefined' || !document.documentElement) return;
            const prefs = explicitPrefs || this.getPreferences();
            const root = document.documentElement;
            const body = document.body;

            const fontStack = FONT_STACKS[prefs.fontFamily] || FONT_STACKS.georgia;
            root.style.setProperty('--rs-font-family', fontStack);
            root.style.setProperty('--rs-font-size', `${prefs.fontSize}rem`);
            root.style.setProperty('--rs-line-height', String(prefs.lineHeight));

            const maxWidth = prefs.width === 'wide' ? '1120px' : (prefs.width === 'full' ? '100%' : '780px');
            root.style.setProperty('--rs-reading-max-width', maxWidth);
            root.setAttribute('data-reading-width', prefs.width);
            root.setAttribute('data-reading-flow', prefs.readingFlow);
            root.setAttribute('data-page-spread', prefs.pageSpread);
            root.setAttribute('data-translation-mode', prefs.translationMode);
            root.setAttribute('data-rs-unroll-signs', prefs.unrollDestinationSigns ? 'true' : 'false');

            let effectiveTheme = prefs.theme || 'auto';
            if (
                prefs.eveningWindDown &&
                effectiveTheme !== 'dark' &&
                effectiveTheme !== 'dark-sepia'
            ) {
                const now = new Date();
                const mins = now.getHours() * 60 + now.getMinutes();
                if (mins >= 19 * 60 + 30 || mins < 6 * 60 + 30) {
                    effectiveTheme = 'dark-sepia';
                }
            }

            if (body) {
                body.classList.remove(
                    'theme-auto',
                    'theme-light',
                    'theme-sepia',
                    'theme-dark',
                    'theme-dark-sepia',
                    'theme-sepia-system'
                );
                body.classList.add('theme-oceanview', `theme-${effectiveTheme}`);
                if (!prefs.customThemeEnabled) {
                    body.removeAttribute('data-narrative-theme');
                }
            }
        }

        /* =====================================================================
           2. READING PROGRESS, QUEUE, BOOKMARKS & HIGHLIGHTS
           ===================================================================== */

        getAllProgress() {
            return safeReadJson(KEYS.PROGRESS, {});
        }

        getBookProgress(bookSlug) {
            const all = this.getAllProgress();
            const entry = all[bookSlug] || null;
            if (entry && bookSlug === 'rebecca' && typeof entry.filePath === 'string') {
                const map = [
                    ['e001/c004/', 'e002/c001/'],
                    ['e001/c005/', 'e002/c002/'],
                    ['e001/c006/', 'e002/c003/'],
                    ['e001/c007/', 'e003/c001/'],
                    ['e001/c008/', 'e003/c002/'],
                    ['e001/c009/', 'e003/c003/'],
                    ['e001/c010/', 'e003/c004/'],
                    ['e001/c011/', 'e003/c005/']
                ];
                for (const [oldP, newP] of map) {
                    if (entry.filePath.startsWith(oldP)) {
                        entry.filePath = newP + entry.filePath.slice(oldP.length);
                        break;
                    }
                }
            }
            return entry;
        }

        saveBookProgress(bookSlug, entry) {
            if (!bookSlug) return null;
            const all = this.getAllProgress();
            const updated = Object.assign({}, all[bookSlug] || {}, entry, {
                bookSlug,
                updatedAt: new Date().toISOString()
            });
            all[bookSlug] = updated;
            safeWriteJson(KEYS.PROGRESS, all);

            try {
                if (globalScope.localStorage && updated.url) {
                    globalScope.localStorage.setItem(KEYS.LAST_READ, updated.url);
                    if (updated.title) {
                        globalScope.localStorage.setItem(KEYS.LAST_READ_TITLE, updated.title);
                    }
                }
            } catch (_err) {}

            this.emitChange('PROGRESS_CHANGED', { bookSlug, progress: updated });
            return updated;
        }

        getBookmarks() {
            const list = safeReadJson(KEYS.BOOKMARKS, []);
            return Array.isArray(list) ? list : [];
        }

        addBookmark(bookmark) {
            const list = this.getBookmarks();
            const item = Object.assign(
                {
                    id: `bm-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
                    createdAt: new Date().toISOString()
                },
                bookmark
            );
            list.unshift(item);
            safeWriteJson(KEYS.BOOKMARKS, list);
            this.emitChange('BOOKMARKS_CHANGED', list);
            return item;
        }

        removeBookmark(bookmarkId) {
            const list = this.getBookmarks().filter((b) => b && b.id !== bookmarkId);
            safeWriteJson(KEYS.BOOKMARKS, list);
            this.emitChange('BOOKMARKS_CHANGED', list);
            return list;
        }

        getHighlights(bookSlug) {
            const raw = safeReadJson(KEYS.HIGHLIGHTS, []);
            const list = Array.isArray(raw) ? raw : [];
            if (!bookSlug) return list;
            return list.filter((h) => h && h.bookSlug === bookSlug);
        }

        addHighlight(highlight) {
            const list = this.getHighlights();
            const item = Object.assign(
                {
                    id: `hl-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
                    color: 'amber',
                    note: '',
                    createdAt: new Date().toISOString()
                },
                highlight
            );
            list.unshift(item);
            safeWriteJson(KEYS.HIGHLIGHTS, list);
            this.emitChange('HIGHLIGHTS_CHANGED', list);
            return item;
        }

        updateHighlight(highlightId, patch) {
            const list = this.getHighlights().map((h) =>
                h && h.id === highlightId ? Object.assign({}, h, patch) : h
            );
            safeWriteJson(KEYS.HIGHLIGHTS, list);
            this.emitChange('HIGHLIGHTS_CHANGED', list);
            return list;
        }

        removeHighlight(highlightId) {
            const list = this.getHighlights().filter((h) => h && h.id !== highlightId);
            safeWriteJson(KEYS.HIGHLIGHTS, list);
            this.emitChange('HIGHLIGHTS_CHANGED', list);
            return list;
        }

        getReadingQueue() {
            const list = safeReadJson(KEYS.QUEUE, []);
            return Array.isArray(list) ? list : [];
        }

        toggleReadingQueue(bookSlug) {
            const queue = this.getReadingQueue();
            const idx = queue.indexOf(bookSlug);
            if (idx >= 0) {
                queue.splice(idx, 1);
            } else {
                queue.unshift(bookSlug);
            }
            safeWriteJson(KEYS.QUEUE, queue);
            this.emitChange('QUEUE_CHANGED', queue);
            return queue;
        }

        /* =====================================================================
           3. STORY CROSSROADS CHOICES, WALKTHROUGHS & PARALLEL PERSPECTIVES
           ===================================================================== */

        getCrossroadsChoices(bookSlug) {
            if (!bookSlug) return {};
            const stored = safeReadJson(`${KEYS.CHOICES_PREFIX}${bookSlug}`, {});
            return stored && typeof stored === 'object' ? stored : {};
        }

        saveCrossroadsChoice(bookSlug, crossroadsId, optionId) {
            if (!bookSlug || !crossroadsId) return {};
            const current = this.getCrossroadsChoices(bookSlug);
            if (optionId) {
                current[crossroadsId] = optionId;
            } else {
                delete current[crossroadsId];
            }
            safeWriteJson(`${KEYS.CHOICES_PREFIX}${bookSlug}`, current);

            /* Also set the first-party cookie `rs_cx_<bookSlug>` so PHP SSR
               (`eleanor/isabel.php`) stays 100% aligned on Web/PWA reloads! */
            if (typeof document !== 'undefined') {
                try {
                    const encoded = encodeURIComponent(JSON.stringify(current));
                    document.cookie = `rs_cx_${bookSlug}=${encoded}; Path=/; Max-Age=31536000; SameSite=Lax`;
                } catch (_err) {}
            }

            this.emitChange('CROSSROADS_CHANGED', { bookSlug, choices: current });
            return current;
        }

        getWalkthroughs(bookSlug) {
            const all = safeReadJson(KEYS.WALKTHROUGHS, {});
            if (!bookSlug) return all;
            return Array.isArray(all[bookSlug]) ? all[bookSlug] : [];
        }

        saveWalkthroughSlot(bookSlug, slotIndex, label) {
            if (!bookSlug || slotIndex < 0 || slotIndex > 2) return [];
            const all = safeReadJson(KEYS.WALKTHROUGHS, {});
            const slots = Array.isArray(all[bookSlug]) ? all[bookSlug].slice(0, 3) : [];
            slots[slotIndex] = {
                slot: slotIndex + 1,
                label: label || `Walkthrough ${slotIndex + 1}`,
                choices: this.getCrossroadsChoices(bookSlug),
                progress: this.getBookProgress(bookSlug),
                savedAt: new Date().toISOString()
            };
            all[bookSlug] = slots;
            safeWriteJson(KEYS.WALKTHROUGHS, all);
            this.emitChange('WALKTHROUGHS_CHANGED', { bookSlug, slots });
            return slots;
        }

        getCompletedPerspectives(bookSlug, groupId) {
            const all = safeReadJson(KEYS.PERSPECTIVES, {});
            if (!bookSlug) return all;
            const entry = all[bookSlug];
            if (Array.isArray(entry)) {
                return entry;
            }
            if (entry && typeof entry === 'object') {
                if (groupId) {
                    return Array.isArray(entry[groupId]) ? entry[groupId] : [];
                }
                const flat = [];
                for (const arr of Object.values(entry)) {
                    if (Array.isArray(arr)) {
                        for (const id of arr) {
                            if (!flat.includes(id)) flat.push(id);
                        }
                    }
                }
                return flat;
            }
            return [];
        }

        /**
         * Marks a Parallel Perspectives mini-novel track as completed using the
         * cross-platform `{ [bookSlug]: { [groupId]: [trackId, ...] } }` schema
         * shared with Windows `completed-perspectives.json` and macOS/iOS.
         */
        markPerspectiveCompleted(bookSlug, groupOrTrackId, maybeTrackId) {
            const groupId = maybeTrackId ? groupOrTrackId : 'default';
            const trackId = maybeTrackId || groupOrTrackId;
            if (!bookSlug || !trackId) return [];

            const all = safeReadJson(KEYS.PERSPECTIVES, {});
            let bookMap = all[bookSlug];
            if (Array.isArray(bookMap)) {
                bookMap = { default: bookMap.slice() };
            } else if (!bookMap || typeof bookMap !== 'object') {
                bookMap = {};
            }

            const list = Array.isArray(bookMap[groupId]) ? bookMap[groupId].slice() : [];
            if (!list.includes(trackId)) {
                list.push(trackId);
                bookMap[groupId] = list;
                all[bookSlug] = bookMap;
                safeWriteJson(KEYS.PERSPECTIVES, all);
                this.emitChange('PERSPECTIVES_CHANGED', {
                    bookSlug,
                    groupId,
                    completed: list,
                    allForBook: bookMap
                });
            }
            return list;
        }

        /* =====================================================================
           4. PORTABLE READING BACKUP (`raggiesoft-reading-backup` v2)
           ===================================================================== */

        exportBackupPayload() {
            const prefs = this.getPreferences();
            const crossroadsChoices = {};
            try {
                if (globalScope.localStorage) {
                    for (let i = 0; i < globalScope.localStorage.length; i++) {
                        const k = globalScope.localStorage.key(i);
                        if (k && k.startsWith(KEYS.CHOICES_PREFIX)) {
                            const slug = k.slice(KEYS.CHOICES_PREFIX.length);
                            crossroadsChoices[slug] = this.getCrossroadsChoices(slug);
                        }
                    }
                }
            } catch (_err) {}

            return {
                format: 'raggiesoft-reading-backup',
                version: 2,
                exportedAt: new Date().toISOString(),
                readingProgress: this.getAllProgress(),
                bookmarks: this.getBookmarks(),
                highlights: this.getHighlights(),
                readingJournal: safeReadJson(KEYS.JOURNAL, {
                    totalReadingMinutes: 0,
                    completedParts: {},
                    exploredRoutes: {},
                    sessionsByDate: {}
                }),
                crossroadsChoices,
                storyWalkthroughs: this.getWalkthroughs(),
                completedPerspectives: this.getCompletedPerspectives(),
                readingQueue: this.getReadingQueue(),
                hiddenBooks: safeReadJson(KEYS.HIDDEN, []),
                preferences: {
                    theme: prefs.theme,
                    readingFlow: prefs.readingFlow,
                    pageSpread: prefs.pageSpread,
                    fontFamily: prefs.fontFamily,
                    fontScalePercent: Math.round((prefs.fontSize / 1.15) * 100),
                    lineSpacing: prefs.lineHeight,
                    pageWidth: prefs.width,
                    translationMode: prefs.translationMode,
                    customThemeEnabled: prefs.customThemeEnabled,
                    eveningWindDown: prefs.eveningWindDown,
                    unrollDestinationSigns: prefs.unrollDestinationSigns,
                    readAloudRate: prefs.readAloudRate,
                    lineFocusMode: prefs.lineFocusMode,
                    footerStatusMode: prefs.footerStatusMode,
                    sidebarCollapsed: prefs.sidebarCollapsed
                }
            };
        }

        importBackupPayload(payload) {
            if (!payload || typeof payload !== 'object') {
                throw new Error('This file does not look like a RaggieSoft Reading Backup.');
            }
            if (payload.readingProgress && typeof payload.readingProgress === 'object') {
                safeWriteJson(KEYS.PROGRESS, payload.readingProgress);
            }
            if (Array.isArray(payload.bookmarks)) {
                safeWriteJson(KEYS.BOOKMARKS, payload.bookmarks);
            }
            if (Array.isArray(payload.highlights)) {
                safeWriteJson(KEYS.HIGHLIGHTS, payload.highlights);
            }
            if (payload.readingJournal && typeof payload.readingJournal === 'object') {
                safeWriteJson(KEYS.JOURNAL, payload.readingJournal);
            }
            if (payload.crossroadsChoices && typeof payload.crossroadsChoices === 'object') {
                for (const [slug, map] of Object.entries(payload.crossroadsChoices)) {
                    safeWriteJson(`${KEYS.CHOICES_PREFIX}${slug}`, map);
                }
            }
            if (payload.storyWalkthroughs && typeof payload.storyWalkthroughs === 'object') {
                safeWriteJson(KEYS.WALKTHROUGHS, payload.storyWalkthroughs);
            }
            if (payload.completedPerspectives && typeof payload.completedPerspectives === 'object') {
                safeWriteJson(KEYS.PERSPECTIVES, payload.completedPerspectives);
            }
            if (Array.isArray(payload.readingQueue)) {
                safeWriteJson(KEYS.QUEUE, payload.readingQueue);
            }
            if (Array.isArray(payload.hiddenBooks)) {
                safeWriteJson(KEYS.HIDDEN, payload.hiddenBooks);
            }
            if (payload.preferences && typeof payload.preferences === 'object') {
                const p = payload.preferences;
                const scale = Number(p.fontScalePercent) || 100;
                this.savePreferences({
                    theme: p.theme || 'auto',
                    readingFlow: p.readingFlow || 'paged',
                    pageSpread: p.pageSpread || 'auto',
                    fontFamily: p.fontFamily || 'georgia',
                    fontSize: Math.round((scale / 100) * 1.15 * 100) / 100,
                    lineHeight: String(p.lineSpacing || '1.78'),
                    width: p.pageWidth || 'default',
                    translationMode: p.translationMode || 'original',
                    customThemeEnabled: p.customThemeEnabled !== false,
                    eveningWindDown: Boolean(p.eveningWindDown),
                    unrollDestinationSigns: Boolean(p.unrollDestinationSigns),
                    readAloudRate: Number(p.readAloudRate) || 1.0,
                    lineFocusMode: p.lineFocusMode || 'off',
                    footerStatusMode: p.footerStatusMode || 'pages',
                    sidebarCollapsed: p.sidebarCollapsed !== false
                });
            }
            this.emitChange('BACKUP_RESTORED', payload);
            return true;
        }
    }

    globalScope.RaggieSoftBookStorage = {
        KEYS,
        FONT_STACKS,
        DEFAULT_PREFERENCES,
        normalizeFontKey,
        BookReaderStorage,
        shared: new BookReaderStorage()
    };
})(typeof window !== 'undefined' ? window : globalThis);
