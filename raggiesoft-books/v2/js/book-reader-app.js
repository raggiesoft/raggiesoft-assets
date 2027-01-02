/**
 * @license MIT
 * =============================================================================
 * FILE: raggiesoft-assets/raggiesoft-books/v2/js/book-reader-app.js
 * APP:  RaggieSoft Book Reader v0.2 — Shared `@raggiesoft/book-canvas` Core
 * =============================================================================
 * PLAIN-ENGLISH OVERVIEW FOR 100-LEVEL READERS:
 *   What is this file?
 *     This clean, modular coordinator connects our five specialized `v0.2`
 *     modules into one calm, responsive reading experience across Web/PWA,
 *     macOS `WKWebView`, iPhone/iPad `WKWebView`, and Windows `WebView2`:
 *       - `book-storage.js`          (zero-account state & portable v2 backups)
 *       - `book-markdown.js`         (Markdown, Crossroads & narrative tags)
 *       - `book-paginator.js`        (Book multi-column spreads & gestures)
 *       - `book-companion-drawer.js` (Backstage & Transit split study drawer)
 *       - `book-audio-player.js`     (tactile chapter audio soundtrack & TTS)
 *
 *   What interactive controls does this coordinator wire up?
 *     1. **Live `Aa` Reading Comfort Popover**: Updates font family, font size,
 *        line spacing, paper color palette, Two-Page / One-Page / Scroll flow,
 *        Evening Wind-Down, and `Line Focus` ruler while morphing the open page
 *        live behind the popover.
 *     2. **Left Contents / Illustrations / Story Map / Perspectives Drawer (`[`)**.
 *     3. **Tappable Book Bottom Status Counter**: Cycles between
 *        `Pages X–Y of Z • N%`, `~X min left in chapter`, and `N%`.
 *     4. **Floating Text-Selection Toolbar**: 4 highlight colors, personal
 *        margin note, shareable Quote Postcard, and Read Aloud from here.
 *     5. **Alternating `<led>` Bus Destination Sign Timer** (`3.4s` gentle cycle).
 *     6. **One-Tap Offline Full-Book Storage (`ova-offline-books-v1`)** on Web/PWA.
 * =============================================================================
 */

(function (globalScope) {
    'use strict';

    class BookReaderController {
        constructor() {
            this.storage = globalScope.RaggieSoftBookStorage.shared;
            this.paginator = null;
            this.companion = null;
            this.audio = null;

            this.context = globalScope.RS_BOOK_CONTEXT_V2 || {};
            this.lastPageState = null;
            this.ledInterval = null;
        }

        /**
         * Boots RaggieSoft Book Reader v0.2 once the DOM is ready.
         */
        init() {
            this.storage.applyPreferencesToDom();
            this.startLedSignCycler();
            this.initLibraryFilterControls();
            this.initOfflineBookControls();
            this.initBookUpdatedBanner();

            const readerWindow = document.querySelector('.bc-reader-window');
            if (readerWindow) {
                this.initReaderWindow(readerWindow);
            }

            /* Re-apply live whenever another open Book Window or native menu updates preferences */
            this.storage.subscribe((eventType, payload) => {
                if (eventType === 'PREFERENCES_CHANGED') {
                    this.syncAaPopoverState();
                    this.syncLineFocusOverlay();
                    if (this.paginator && payload) {
                        this.paginator.setLayoutPreferences(payload);
                    }
                    this.updateFooterReadout();
                }
            });
        }

        /* =====================================================================
           1. DEDICATED BOOK WINDOW INITIALIZATION
           ===================================================================== */

        initReaderWindow(readerWindow) {
            const viewportEl = readerWindow.querySelector('.bc-page-viewport');
            const clipEl = readerWindow.querySelector('.bc-column-clip');
            const trackEl = readerWindow.querySelector('.bc-column-track');
            const decisionEl = readerWindow.querySelector('#bc-decision-spread');
            const studyDrawerEl = readerWindow.querySelector('#bc-study-drawer');
            const contentsDrawerEl = readerWindow.querySelector('#bc-contents-drawer');
            const lightboxEl = document.querySelector('#bc-lightbox');

            /* 1A. Initialize Companion Split Study Drawer */
            this.companion = new globalScope.RaggieSoftBookCompanionDrawer.BookCompanionDrawer({
                drawerEl: studyDrawerEl,
                titleEl: readerWindow.querySelector('#bc-study-title'),
                bodyEl: readerWindow.querySelector('#bc-study-body'),
                lightboxEl,
                storage: this.storage,
                cdnBaseUrl: this.context.cdnBaseUrl || 'https://assets.raggiesoft.com',
                isDesktopWebView: Boolean(this.context.isDesktopWebView),
                onLayoutShift: () => {
                    if (this.paginator) {
                        requestAnimationFrame(() => this.paginator.recalculate(true));
                    }
                },
                onNavigate: (target) => {
                    if (typeof this.context.onNavigatePart === 'function') {
                        this.context.onNavigatePart(target);
                    } else if (target) {
                        globalScope.location.href = target;
                    }
                }
            });

            /* 1B. Initialize Book Multi-Column Paginator */
            if (viewportEl && clipEl && trackEl) {
                const prefs = this.storage.getPreferences();
                this.paginator = new globalScope.RaggieSoftBookPaginator.BookCanvasPaginator({
                    windowEl: readerWindow,
                    viewportEl,
                    clipEl,
                    trackEl,
                    decisionEl,
                    onPageChange: (state) => {
                        this.lastPageState = state;
                        this.updateFooterReadout();
                        this.persistCurrentSpot(state);
                    },
                    onChapterStep: (dir) => this.navigateAdjacentChapter(dir)
                });

                this.paginator.hasDecisionSpread = Boolean(
                    decisionEl && decisionEl.innerHTML.trim().length > 0
                );
                this.paginator.setLayoutPreferences(prefs);

                /* If arriving from a backward chapter turn (`?at=end`), open on the LAST page! */
                const params = new URLSearchParams(globalScope.location.search || '');
                if (params.get('at') === 'end') {
                    requestAnimationFrame(() => {
                        this.paginator.goToSpread(this.paginator.totalSpreads - 1, false);
                    });
                } else {
                    const saved = this.storage.getBookProgress(this.context.bookSlug);
                    if (
                        saved &&
                        saved.filePath === this.context.filePath &&
                        Number(saved.paragraphIndex) > 0
                    ) {
                        requestAnimationFrame(() => {
                            this.paginator.goToParagraph(Number(saved.paragraphIndex));
                        });
                    }
                }
            }

            /* 1C. Initialize Tactile Chapter Audio Soundtrack & Read-Aloud Dock */
            const audioEl = document.querySelector('#stardust-bgm') || document.querySelector('#bc-audio-el');
            const dockEl = readerWindow.querySelector('#bc-audio-dock');
            if (dockEl) {
                this.audio = new globalScope.RaggieSoftBookAudio.BookAudioPlayer({
                    audioEl,
                    dockEl,
                    proseRootEl: readerWindow.querySelector('.bc-prose'),
                    storage: this.storage,
                    onParagraphSpeak: (paraIdx) => {
                        if (this.paginator) this.paginator.goToParagraph(paraIdx);
                    }
                });
                if (Array.isArray(this.context.audioTracks) && this.context.audioTracks.length) {
                    this.audio.setChapterTracks(this.context.audioTracks, {
                        bookSlug: this.context.bookSlug,
                        title: this.context.partTitle,
                        url: globalScope.location.pathname
                    });
                }
            }

            /* 1D. Wire Top Bar, `Aa` Popover, Contents Drawer (`[`), Footer Scrubber & Selection Bar */
            this.bindReaderToolbar(readerWindow, contentsDrawerEl);
            this.bindAaPopover(readerWindow);
            this.bindSelectionToolbar(readerWindow);
            this.syncLineFocusOverlay();
            this.paintSavedHighlights(readerWindow);
        }

        /* =====================================================================
           2. TOOLBAR, CONTENTS DRAWER (`[`), FOOTER COUNTER & SHORTCUTS
           ===================================================================== */

        bindReaderToolbar(readerWindow, contentsDrawerEl) {
            const toggleContents = () => {
                if (!contentsDrawerEl) return;
                contentsDrawerEl.hidden = !contentsDrawerEl.hidden;
                this.storage.savePreferences({ sidebarCollapsed: contentsDrawerEl.hidden });
                if (this.paginator) {
                    requestAnimationFrame(() => this.paginator.recalculate(true));
                }
            };

            readerWindow.querySelectorAll('[data-bc-toggle-contents]').forEach((btn) => {
                btn.addEventListener('click', toggleContents);
            });

            /* Segmented tabs inside Left Contents Drawer (`Chapters`, `Illustrations`, `Story Map`, `Perspectives`) */
            if (contentsDrawerEl) {
                contentsDrawerEl.querySelectorAll('[data-bc-contents-tab]').forEach((tabBtn) => {
                    tabBtn.addEventListener('click', () => {
                        const targetId = tabBtn.getAttribute('data-bc-contents-tab');
                        contentsDrawerEl.querySelectorAll('[data-bc-contents-tab]').forEach((b) => {
                            const active = b === tabBtn;
                            b.classList.toggle('is-active', active);
                            b.setAttribute('aria-selected', active ? 'true' : 'false');
                        });
                        contentsDrawerEl.querySelectorAll('[data-bc-contents-panel]').forEach((panel) => {
                            panel.hidden = panel.getAttribute('data-bc-contents-panel') !== targetId;
                        });
                    });
                });

                /* Hierarchical Book -> Chapter -> Part + Inline Attached Mini-Novel Accordion Controls */
                contentsDrawerEl.querySelectorAll('[data-bc-toc-toggle]').forEach((toggleBtn) => {
                    toggleBtn.addEventListener('click', () => {
                        const targetId = toggleBtn.getAttribute('aria-controls');
                        const panel = targetId ? contentsDrawerEl.querySelector(`#${targetId}`) : null;
                        if (!panel) return;
                        const nextOpen = toggleBtn.getAttribute('aria-expanded') !== 'true';
                        toggleBtn.setAttribute('aria-expanded', nextOpen ? 'true' : 'false');
                        panel.hidden = !nextOpen;
                    });
                });

                const setAllTocOpen = (open) => {
                    contentsDrawerEl.querySelectorAll('[data-bc-toc-toggle]').forEach((btn) => {
                        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
                        const id = btn.getAttribute('aria-controls');
                        const p = id ? contentsDrawerEl.querySelector(`#${id}`) : null;
                        if (p) p.hidden = !open;
                    });
                };

                const expandBtn = contentsDrawerEl.querySelector('[data-bc-toc-expand-all]');
                if (expandBtn) expandBtn.addEventListener('click', () => setAllTocOpen(true));

                const collapseBtn = contentsDrawerEl.querySelector('[data-bc-toc-collapse-all]');
                if (collapseBtn) collapseBtn.addEventListener('click', () => setAllTocOpen(false));

                const filterInput = contentsDrawerEl.querySelector('#bc-toc-filter');
                if (filterInput) {
                    filterInput.addEventListener('input', () => {
                        const q = String(filterInput.value || '').trim().toLowerCase();
                        if (q) setAllTocOpen(true);
                        contentsDrawerEl.querySelectorAll('[data-bc-toc-item]').forEach((item) => {
                            const hay = (item.getAttribute('data-bc-toc-item') || '').toLowerCase();
                            item.hidden = Boolean(q && !hay.includes(q));
                        });
                    });
                }
            }

            /* Top bar actions (`Search`, `Notes`, `Bookmark`, `Read Aloud`, `Open in New Window`, `Focus`) */
            readerWindow.querySelectorAll('[data-bc-action]').forEach((btn) => {
                btn.addEventListener('click', () => {
                    const act = btn.getAttribute('data-bc-action');
                    if (act === 'search' && this.companion) {
                        this.companion.openInBookSearch(this.context);
                    } else if (act === 'notes' && this.companion) {
                        this.companion.openHighlightsAndNotes(this.context.bookSlug, this.context.seriesTitle);
                    } else if (act === 'bookmark') {
                        const para = this.paginator ? this.paginator.captureVisibleParagraphIndex() : 0;
                        this.storage.addBookmark({
                            bookSlug: this.context.bookSlug,
                            title: `${this.context.seriesTitle || ''} — ${this.context.partTitle || 'Saved Spot'}`,
                            url: globalScope.location.pathname,
                            filePath: this.context.filePath,
                            paragraphIndex: para
                        });
                        const bmLbl = btn.querySelector('[data-bc-bm-label]');
                        const bmIcon = btn.querySelector('i');
                        if (bmLbl) {
                            bmLbl.textContent = 'Saved';
                            if (bmIcon) bmIcon.className = 'ph-fill ph-bookmark-simple';
                            setTimeout(() => {
                                bmLbl.textContent = 'Bookmark';
                                if (bmIcon) bmIcon.className = 'ph ph-bookmark-simple';
                            }, 1400);
                        } else {
                            btn.textContent = 'Saved';
                            setTimeout(() => { btn.textContent = 'Bookmark'; }, 1400);
                        }
                    } else if (act === 'readaloud' && this.audio) {
                        const para = this.paginator ? this.paginator.captureVisibleParagraphIndex() : 0;
                        this.audio.startReadAloud(para);
                    } else if (act === 'new-window') {
                        if (this.context.isDesktopWebView) {
                            this.storage.notifyNativeHost('OPEN_NEW_BOOK_WINDOW', {
                                bookSlug: this.context.bookSlug,
                                filePath: this.context.filePath
                            });
                        } else {
                            globalScope.open(globalScope.location.href, '_blank', 'noopener');
                        }
                    } else if (act === 'prev-page') {
                        if (this.paginator) this.paginator.stepBackward('button');
                        else this.navigateAdjacentChapter('prev');
                    } else if (act === 'next-page') {
                        if (this.paginator) this.paginator.stepForward('button');
                        else this.navigateAdjacentChapter('next');
                    }
                });
            });

            /* Bottom Book Status Counter & Page Scrubber */
            const statusBtn = readerWindow.querySelector('#bc-footer-status-btn');
            if (statusBtn) {
                statusBtn.addEventListener('click', () => {
                    const modes = ['pages', 'time', 'minimal'];
                    const cur = this.storage.getPreferences().footerStatusMode || 'pages';
                    const next = modes[(modes.indexOf(cur) + 1) % modes.length];
                    this.storage.savePreferences({ footerStatusMode: next });
                });
            }

            const scrubber = readerWindow.querySelector('#bc-page-scrubber');
            if (scrubber) {
                scrubber.addEventListener('input', (ev) => {
                    if (this.paginator) {
                        this.paginator.goToSpread(Number(ev.target.value) || 0, false);
                    }
                });
            }

            /* Keyboard shortcuts: `[` toggles Contents, `L` cycles Line Focus, `Ctrl/Cmd+F` opens Spoiler-Safe Search */
            globalScope.addEventListener('keydown', (ev) => {
                const tag = ev.target && ev.target.tagName ? ev.target.tagName.toLowerCase() : '';
                const inInput = ['input', 'textarea', 'select'].includes(tag);

                if ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === 'f' && this.companion) {
                    ev.preventDefault();
                    this.companion.openInBookSearch(this.context);
                    return;
                }
                if (inInput || ev.metaKey || ev.ctrlKey || ev.altKey) return;

                if (ev.key === '[') {
                    ev.preventDefault();
                    toggleContents();
                } else if (ev.key.toLowerCase() === 'l') {
                    ev.preventDefault();
                    const modes = ['off', 'narrow', 'wide'];
                    const cur = this.storage.getPreferences().lineFocusMode || 'off';
                    this.storage.savePreferences({
                        lineFocusMode: modes[(modes.indexOf(cur) + 1) % modes.length]
                    });
                }
            });
        }

        /* =====================================================================
           3. LIVE ANCHORED `Aa` READING COMFORT POPOVER
           ===================================================================== */

        bindAaPopover(readerWindow) {
            const aaBtn = readerWindow.querySelector('#bc-aa-btn');
            const popover = readerWindow.querySelector('#bc-aa-popover');
            if (!aaBtn || !popover) return;

            aaBtn.addEventListener('click', (ev) => {
                ev.stopPropagation();
                popover.hidden = !popover.hidden;
                aaBtn.setAttribute('aria-expanded', popover.hidden ? 'false' : 'true');
                if (!popover.hidden) this.syncAaPopoverState();
            });

            document.addEventListener('click', (ev) => {
                if (!popover.hidden && !popover.contains(ev.target) && ev.target !== aaBtn) {
                    popover.hidden = true;
                    aaBtn.setAttribute('aria-expanded', 'false');
                }
            });

            popover.querySelectorAll('[data-theme-pick]').forEach((chip) => {
                chip.addEventListener('click', () => {
                    this.storage.savePreferences({ theme: chip.getAttribute('data-theme-pick') });
                });
            });

            popover.querySelectorAll('[data-font-pick]').forEach((btn) => {
                btn.addEventListener('click', () => {
                    this.storage.savePreferences({ fontFamily: btn.getAttribute('data-font-pick') });
                });
            });

            popover.querySelectorAll('[data-flow-pick]').forEach((btn) => {
                btn.addEventListener('click', () => {
                    const pick = btn.getAttribute('data-flow-pick');
                    if (pick === 'two') {
                        this.storage.savePreferences({ readingFlow: 'paged', pageSpread: 'auto' });
                    } else if (pick === 'one') {
                        this.storage.savePreferences({ readingFlow: 'paged', pageSpread: 'single' });
                    } else {
                        this.storage.savePreferences({ readingFlow: 'scroll' });
                    }
                });
            });

            const decBtn = popover.querySelector('#bc-font-dec');
            const incBtn = popover.querySelector('#bc-font-inc');
            if (decBtn) {
                decBtn.addEventListener('click', () => {
                    const cur = this.storage.getPreferences().fontSize;
                    this.storage.savePreferences({
                        fontSize: Math.max(0.85, Math.round((cur - 0.08) * 100) / 100)
                    });
                });
            }
            if (incBtn) {
                incBtn.addEventListener('click', () => {
                    const cur = this.storage.getPreferences().fontSize;
                    this.storage.savePreferences({
                        fontSize: Math.min(2.15, Math.round((cur + 0.08) * 100) / 100)
                    });
                });
            }

            const lhSel = popover.querySelector('#bc-aa-lineheight');
            if (lhSel) {
                lhSel.addEventListener('change', () => {
                    this.storage.savePreferences({ lineHeight: lhSel.value });
                });
            }

            const focusSel = popover.querySelector('#bc-aa-linefocus');
            if (focusSel) {
                focusSel.addEventListener('change', () => {
                    this.storage.savePreferences({ lineFocusMode: focusSel.value });
                });
            }

            const windToggle = popover.querySelector('#bc-aa-winddown');
            if (windToggle) {
                windToggle.addEventListener('change', () => {
                    this.storage.savePreferences({ eveningWindDown: windToggle.checked });
                });
            }

            const atmoToggle = popover.querySelector('#bc-aa-atmosphere');
            if (atmoToggle) {
                atmoToggle.addEventListener('change', () => {
                    this.storage.savePreferences({ customThemeEnabled: atmoToggle.checked });
                    if (atmoToggle.checked && this.context.narrativeTheme) {
                        document.body.setAttribute('data-narrative-theme', this.context.narrativeTheme);
                    }
                });
            }
        }

        syncAaPopoverState() {
            const popover = document.querySelector('#bc-aa-popover');
            if (!popover) return;
            const prefs = this.storage.getPreferences();

            popover.querySelectorAll('[data-theme-pick]').forEach((el) => {
                el.classList.toggle('is-active', el.getAttribute('data-theme-pick') === prefs.theme);
            });
            popover.querySelectorAll('[data-font-pick]').forEach((el) => {
                el.classList.toggle('bc-btn-primary', el.getAttribute('data-font-pick') === prefs.fontFamily);
            });

            const activeFlowKey =
                prefs.readingFlow === 'scroll'
                    ? 'scroll'
                    : prefs.pageSpread === 'single'
                    ? 'one'
                    : 'two';
            popover.querySelectorAll('[data-flow-pick]').forEach((el) => {
                el.classList.toggle('bc-btn-primary', el.getAttribute('data-flow-pick') === activeFlowKey);
            });

            const sizeLbl = popover.querySelector('#bc-font-size-lbl');
            if (sizeLbl) sizeLbl.textContent = `${Math.round((prefs.fontSize / 1.15) * 100)}%`;

            const lhSel = popover.querySelector('#bc-aa-lineheight');
            if (lhSel) lhSel.value = String(prefs.lineHeight);

            const focusSel = popover.querySelector('#bc-aa-linefocus');
            if (focusSel) focusSel.value = prefs.lineFocusMode;

            const windToggle = popover.querySelector('#bc-aa-winddown');
            if (windToggle) windToggle.checked = Boolean(prefs.eveningWindDown);

            const atmoToggle = popover.querySelector('#bc-aa-atmosphere');
            if (atmoToggle) atmoToggle.checked = prefs.customThemeEnabled !== false;
        }

        /* =====================================================================
           4. FLOATING TEXT-SELECTION BAR & GUIDED LINE FOCUS RULER
           ===================================================================== */

        bindSelectionToolbar(readerWindow) {
            const bar = document.querySelector('#bc-selection-bar');
            const prose = readerWindow.querySelector('.bc-prose');
            if (!bar || !prose) return;

            let selectedQuote = '';
            let selectedParaIdx = 0;

            document.addEventListener('selectionchange', () => {
                const sel = globalScope.getSelection ? globalScope.getSelection() : null;
                if (!sel || sel.isCollapsed || !sel.rangeCount) {
                    bar.hidden = true;
                    return;
                }
                const text = String(sel.toString()).trim();
                const anchorEl =
                    sel.anchorNode && sel.anchorNode.nodeType === 1
                        ? sel.anchorNode
                        : sel.anchorNode && sel.anchorNode.parentElement;
                if (text.length < 3 || !anchorEl || !prose.contains(anchorEl)) {
                    bar.hidden = true;
                    return;
                }

                selectedQuote = text;
                const paraEl = anchorEl.closest('[data-bc-para]');
                selectedParaIdx = paraEl ? Number(paraEl.getAttribute('data-bc-para')) || 0 : 0;

                const rect = sel.getRangeAt(0).getBoundingClientRect();
                bar.hidden = false;
                const top = Math.max(8, rect.top - 48);
                const left = Math.max(8, Math.min(globalScope.innerWidth - 290, rect.left));
                bar.style.top = `${top}px`;
                bar.style.left = `${left}px`;
            });

            bar.querySelectorAll('[data-color]').forEach((dot) => {
                dot.addEventListener('click', () => {
                    if (!selectedQuote) return;
                    this.storage.addHighlight({
                        bookSlug: this.context.bookSlug,
                        chapterTitle: this.context.partTitle,
                        filePath: this.context.filePath,
                        paragraphIndex: selectedParaIdx,
                        quoteText: selectedQuote,
                        color: dot.getAttribute('data-color')
                    });
                    bar.hidden = true;
                    if (globalScope.getSelection) globalScope.getSelection().removeAllRanges();
                    this.paintSavedHighlights(readerWindow);
                });
            });

            bar.querySelectorAll('[data-sel-act]').forEach((btn) => {
                btn.addEventListener('click', () => {
                    const act = btn.getAttribute('data-sel-act');
                    bar.hidden = true;
                    if (act === 'quote' && this.companion) {
                        this.companion.openQuotePostcardStudio(
                            selectedQuote,
                            this.context.seriesTitle,
                            this.context.partTitle
                        );
                    } else if (act === 'note' && this.companion) {
                        this.storage.addHighlight({
                            bookSlug: this.context.bookSlug,
                            chapterTitle: this.context.partTitle,
                            filePath: this.context.filePath,
                            paragraphIndex: selectedParaIdx,
                            quoteText: selectedQuote,
                            color: 'amber'
                        });
                        this.companion.openHighlightsAndNotes(
                            this.context.bookSlug,
                            this.context.seriesTitle
                        );
                    } else if (act === 'speak' && this.audio) {
                        this.audio.startReadAloud(selectedParaIdx);
                    }
                });
            });
        }

        paintSavedHighlights(readerWindow) {
            const prose = readerWindow.querySelector('.bc-prose');
            if (!prose || !this.context.bookSlug) return;
            const list = this.storage
                .getHighlights(this.context.bookSlug)
                .filter((h) => !h.filePath || h.filePath === this.context.filePath);
            for (const h of list) {
                const p = prose.querySelector(`[data-bc-para="${h.paragraphIndex || 0}"]`);
                if (p && h.quoteText && p.innerHTML.indexOf('bc-highlight-') === -1) {
                    const safeQ = globalScope.RaggieSoftBookMarkdown.escapeHtml(h.quoteText);
                    if (p.innerHTML.includes(safeQ)) {
                        p.innerHTML = p.innerHTML.replace(
                            safeQ,
                            `<mark class="bc-highlight-${h.color || 'amber'}">${safeQ}</mark>`
                        );
                    }
                }
            }
        }

        syncLineFocusOverlay() {
            const overlay = document.querySelector('#bc-line-focus');
            if (!overlay) return;
            const mode = this.storage.getPreferences().lineFocusMode || 'off';
            if (mode === 'off') {
                overlay.hidden = true;
                return;
            }
            overlay.hidden = false;
            overlay.setAttribute('data-mode', mode);
            const topShade = overlay.querySelector('.bc-line-focus-top');
            const botShade = overlay.querySelector('.bc-line-focus-bottom');
            const winH = mode === 'wide' ? 136 : 64;

            if (!this._lineFocusBound) {
                this._lineFocusBound = true;
                globalScope.addEventListener('pointermove', (ev) => {
                    if (overlay.hidden) return;
                    const topH = Math.max(0, ev.clientY - winH / 2);
                    if (topShade) topShade.style.height = `${topH}px`;
                    if (botShade) botShade.style.flex = '1 1 auto';
                });
            }
        }

        /* =====================================================================
           5. FOOTER STATUS READOUT, PROGRESS SAVE & CHAPTER STEPPING
           ===================================================================== */

        updateFooterReadout() {
            const statusBtn = document.querySelector('#bc-footer-status-btn');
            const scrubber = document.querySelector('#bc-page-scrubber');
            const nextBtn = document.querySelector('[data-bc-action="next-page"]');
            const state = this.lastPageState;
            if (!statusBtn || !state) return;

            if (scrubber) {
                scrubber.max = String(Math.max(0, state.totalSpreads - 1));
                scrubber.value = String(state.spreadIndex);
                scrubber.hidden = state.readingFlow !== 'paged' || state.totalSpreads <= 1;
            }

            if (nextBtn) {
                if (state.onDecisionPage) {
                    nextBtn.textContent = 'Choose Path';
                    nextBtn.setAttribute('aria-disabled', 'true');
                    nextBtn.disabled = true;
                } else {
                    nextBtn.textContent =
                        state.spreadIndex >= state.totalSpreads - 1 && this.context.nextUrl
                            ? 'Next Chapter →'
                            : 'Next →';
                    const atAbsoluteEnd =
                        state.spreadIndex >= state.totalSpreads - 1 && !this.context.nextUrl;
                    nextBtn.disabled = atAbsoluteEnd;
                    if (atAbsoluteEnd) nextBtn.setAttribute('aria-disabled', 'true');
                    else nextBtn.removeAttribute('aria-disabled');
                }
            }

            const mode = this.storage.getPreferences().footerStatusMode || 'pages';
            const words = Number(this.context.wordCount) || 2200;
            const minsTotal = Math.max(1, Math.round(words / 225));
            const minsLeft = Math.max(0, Math.round(minsTotal * (1 - state.percent / 100)));

            if (mode === 'time') {
                statusBtn.textContent =
                    minsLeft === 0
                        ? `End of chapter • ${state.percent}%`
                        : `~${minsLeft} min left in chapter • ${state.percent}%`;
            } else if (mode === 'minimal') {
                statusBtn.textContent = `${state.percent}%`;
            } else if (state.readingFlow !== 'paged') {
                statusBtn.textContent = `${this.context.partTitle || 'Chapter'} • ~${minsTotal} min read`;
            } else {
                const pageRange =
                    state.firstPage === state.secondPage
                        ? `Page ${state.firstPage}`
                        : `Pages ${state.firstPage}–${state.secondPage}`;
                statusBtn.textContent = `${pageRange} of ${state.totalPages} • ${state.percent}%`;
            }
        }

        persistCurrentSpot(state) {
            if (!this.context.bookSlug || !this.context.filePath) return;
            const partIndex = Number(this.context.partIndex) || 1;
            const partTotal = Math.max(1, Number(this.context.partTotal) || 1);
            const overallPct = Math.min(
                100,
                Math.round(((partIndex - 1 + state.percent / 100) / partTotal) * 100)
            );
            this.storage.saveBookProgress(this.context.bookSlug, {
                filePath: this.context.filePath,
                url: globalScope.location.pathname,
                title: this.context.partTitle || '',
                seriesTitle: this.context.seriesTitle || '',
                paragraphIndex: state.paragraphIndex || 0,
                percentComplete: overallPct
            });
        }

        navigateAdjacentChapter(dir) {
            if (typeof this.context.onStepChapter === 'function') {
                this.context.onStepChapter(dir);
                return;
            }
            if (dir === 'next' && this.context.nextUrl) {
                globalScope.location.href = this.context.nextUrl;
            } else if (dir === 'prev' && this.context.prevUrl) {
                const sep = this.context.prevUrl.includes('?') ? '&' : '?';
                globalScope.location.href = `${this.context.prevUrl}${sep}at=end`;
            }
        }

        /* =====================================================================
           6. LIBRARY SEARCH / COLLECTION FILTERS & `<led>` SIGN CYCLING
           ===================================================================== */

        initLibraryFilterControls() {
            const searchInput = document.querySelector('#bc-library-search');
            const cards = Array.from(document.querySelectorAll('[data-bc-book-card]'));
            if (!cards.length) return;

            /* Decorate cards with live Continue • X% or Finished badges from local storage! */
            const progressMap = this.storage.getAllProgress();
            const queue = this.storage.getReadingQueue();
            for (const card of cards) {
                const slug = card.getAttribute('data-bc-book-card');
                const prog = progressMap[slug];
                const badgeSlot = card.querySelector('[data-bc-progress-badge]');
                const ctaLink = card.querySelector('[data-bc-read-cta]');
                if (prog && badgeSlot) {
                    const pct = Number(prog.percentComplete) || 0;
                    badgeSlot.hidden = false;
                    if (pct >= 99) {
                        badgeSlot.textContent = 'Finished';
                        badgeSlot.classList.add('is-finished');
                    } else if (pct > 0) {
                        badgeSlot.textContent = `Continue • ${pct}%`;
                    }
                    if (ctaLink && prog.url && pct < 99) {
                        ctaLink.setAttribute('href', prog.url);
                        ctaLink.textContent = 'Continue Reading';
                    }
                }
                if (queue.includes(slug)) {
                    card.setAttribute('data-in-queue', 'true');
                }
            }

            let activeCollection = 'all';
            const applyFilter = () => {
                const q = searchInput ? String(searchInput.value || '').trim().toLowerCase() : '';
                for (const card of cards) {
                    const hay = (card.getAttribute('data-bc-search') || '').toLowerCase();
                    const tags = (card.getAttribute('data-bc-tags') || '').split(',');
                    const slug = card.getAttribute('data-bc-book-card');
                    const inQueue = Boolean(progressMap[slug]) || this.storage.getReadingQueue().includes(slug);

                    let matchesTab = true;
                    if (activeCollection === 'reading') matchesTab = inQueue;
                    else if (activeCollection !== 'all') matchesTab = tags.includes(activeCollection);

                    card.hidden = !(matchesTab && (!q || hay.includes(q)));
                }
            };

            if (searchInput) {
                searchInput.addEventListener('input', applyFilter);
            }
            document.querySelectorAll('[data-bc-shelf-filter]').forEach((btn) => {
                btn.addEventListener('click', () => {
                    activeCollection = btn.getAttribute('data-bc-shelf-filter') || 'all';
                    document.querySelectorAll('[data-bc-shelf-filter]').forEach((b) => {
                        b.classList.toggle('is-active', b === btn);
                    });
                    applyFilter();
                });
            });
        }

        /**
         * Saves or updates an entire book inside `caches.open('ova-offline-books-v1')`
         * and stamps its `content_revision` in `localStorage['rs-offline-books']` so
         * "Update Available" is detected whenever new chapters publish!
         */
        initOfflineBookControls() {
            const btn = document.querySelector('[data-bc-save-offline]');
            if (!btn || !globalScope.caches) return;

            const slug = btn.getAttribute('data-bc-save-offline');
            const liveRev = btn.getAttribute('data-bc-revision') || '';
            let savedMap = {};
            try {
                savedMap = JSON.parse(localStorage.getItem('rs-offline-books') || '{}') || {};
            } catch (_err) {}

            const existing = savedMap[slug];
            if (existing) {
                if (liveRev && existing.revision && existing.revision !== liveRev) {
                    btn.textContent = 'Update Offline Copy';
                    btn.classList.add('bc-btn-primary');
                } else {
                    btn.textContent = 'Saved Offline ✓';
                }
            }

            btn.addEventListener('click', async () => {
                let urls = [];
                try {
                    urls = JSON.parse(btn.getAttribute('data-bc-part-urls') || '[]');
                } catch (_err) {}
                urls.unshift(`/${slug}`, `/${slug}/toc`);
                btn.disabled = true;

                try {
                    const cache = await globalScope.caches.open('ova-offline-books-v1');
                    let done = 0;
                    for (const u of urls) {
                        done++;
                        btn.textContent = `Saving (${done}/${urls.length})…`;
                        const res = await fetch(u, { cache: 'reload' });
                        if (res.ok) await cache.put(u, res);
                    }
                    savedMap[slug] = {
                        revision: liveRev,
                        savedAt: new Date().toISOString(),
                        partCount: urls.length
                    };
                    localStorage.setItem('rs-offline-books', JSON.stringify(savedMap));
                    btn.textContent = 'Saved Offline ✓';
                    btn.classList.remove('bc-btn-primary');
                } catch (_err) {
                    btn.textContent = 'Retry Save Offline';
                } finally {
                    btn.disabled = false;
                }
            });
        }

        /**
         * Hydrates `#rs-book-updated-banner` on `/<series>/toc?updated=1` with the
         * reader's saved local chapter title (`Option 3`, falling back to `Option 1`),
         * matches relocated chapters in the Table of Contents if moved, and wires the
         * Dismiss (`✕`) button while cleaning transient query parameters from URL history.
         */
        initBookUpdatedBanner() {
            const banner = document.getElementById('rs-book-updated-banner');
            if (!banner) return;

            const slug = banner.getAttribute('data-book-slug') || '';
            const fromPath = banner.getAttribute('data-from-path') || '';
            const hasServerTitle = banner.getAttribute('data-has-server-title') === '1';
            const headingEl = banner.querySelector('[data-updated-heading]');
            const bodyEl = banner.querySelector('[data-updated-body]');
            const relocWrap = banner.querySelector('[data-updated-relocated-wrap]');
            const relocLink = banner.querySelector('[data-updated-relocated-link]');
            const relocLabel = banner.querySelector('[data-updated-relocated-label]');
            const dismissBtn = banner.querySelector('[data-dismiss-book-updated]');

            const cleanHistoryUrl = () => {
                try {
                    const u = new URL(globalScope.location.href);
                    if (u.searchParams.has('updated') || u.searchParams.has('from') || u.searchParams.has('prev_title')) {
                        u.searchParams.delete('updated');
                        u.searchParams.delete('from');
                        u.searchParams.delete('prev_title');
                        globalScope.history.replaceState({}, '', u.pathname + (u.search || '') + (u.hash || ''));
                    }
                } catch (_err) {}
            };

            if (dismissBtn) {
                dismissBtn.addEventListener('click', () => {
                    banner.hidden = true;
                    banner.style.display = 'none';
                    cleanHistoryUrl();
                });
            }

            const savedProg = slug ? this.storage.getBookProgress(slug) : null;
            let savedTitle = (savedProg && savedProg.title) ? String(savedProg.title).trim() : '';
            if (!savedTitle && fromPath && typeof this.storage.getBookmarks === 'function') {
                const hitBm = (this.storage.getBookmarks() || []).find((b) => b && (b.url === fromPath || b.series === slug));
                if (hitBm && hitBm.title) savedTitle = String(hitBm.title).trim();
            }

            if (savedTitle && !hasServerTitle && headingEl && bodyEl) {
                headingEl.textContent = 'This Book Was Recently Updated';
                bodyEl.textContent = `Since your last visit, this book was updated, so “${savedTitle}” may have been relocated or removed. Please use the Table of Contents below to find your place.`;
            }

            const normKey = (raw) =>
                String(raw || '')
                    .replace(/^(?:book|episode|era|chapter|part|scene)\s+\d+\s*[:\-–—]\s*/i, '')
                    .toLowerCase()
                    .replace(/[^a-z0-9]+/g, ' ')
                    .trim();

            if (savedTitle && relocWrap && relocLink && relocLabel && relocWrap.style.display === 'none') {
                const wanted = normKey(savedTitle);
                if (wanted.length >= 4) {
                    const anchors = Array.from(document.querySelectorAll(`a[href^="/${slug}/"]`));
                    const hit = anchors.find((a) => {
                        if (a === relocLink) return false;
                        const href = a.getAttribute('href') || '';
                        if (!href || href.endsWith('/toc') || href.includes('?')) return false;
                        const span = a.querySelector('span');
                        return normKey(span ? span.textContent : a.textContent) === wanted;
                    });
                    if (hit) {
                        const cleanLbl = (hit.querySelector('span') ? hit.querySelector('span').textContent : hit.textContent || '').trim();
                        relocLink.setAttribute('href', hit.getAttribute('href'));
                        relocLabel.textContent = `Go to “${cleanLbl || savedTitle}” →`;
                        relocWrap.style.display = 'flex';
                    }
                }
            }
        }

        startLedSignCycler() {
            if (this.ledInterval) clearInterval(this.ledInterval);
            this.ledInterval = setInterval(() => {
                if (document.documentElement.getAttribute('data-rs-unroll-signs') === 'true') return;
                document.querySelectorAll('.led-sign-group').forEach((group) => {
                    const frames = Array.from(group.querySelectorAll('.led-sign[data-led-screen]'));
                    if (frames.length < 2) return;
                    const curIdx = frames.findIndex((f) => f.classList.contains('is-led-active'));
                    const nextIdx = (curIdx + 1) % frames.length;
                    frames.forEach((f, idx) => f.classList.toggle('is-led-active', idx === nextIdx));
                });
            }, 3400);
        }
    }

    const controller = new BookReaderController();
    globalScope.RaggieSoftBookReaderV2 = controller;

    if (typeof document !== 'undefined') {
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', () => controller.init(), { once: true });
        } else {
            controller.init();
        }
    }
})(typeof window !== 'undefined' ? window : globalThis);
