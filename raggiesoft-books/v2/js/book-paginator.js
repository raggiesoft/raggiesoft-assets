/**
 * @license MIT
 * =============================================================================
 * FILE: raggiesoft-assets/raggiesoft-books/v2/js/book-paginator.js
 * APP:  RaggieSoft Book Reader v0.2 — Shared `@raggiesoft/book-canvas` Core
 * =============================================================================
 * PLAIN-ENGLISH OVERVIEW FOR 100-LEVEL READERS:
 *   What is this file?
 *     This module is the heart of our "Paper-First Reading Calm" reading experience.
 *     It converts a flowing HTML chapter into crisp, distraction-free book
 *     pages (`Two-Page Spread` on wide screens or `Single Centered Page` on
 *     phones and narrow windows), plus optional `Continuous Vertical Scroll`.
 *
 *   How do we prevent trackpad bounce, drifting columns, and accidental skips?
 *     1. **Exact Pixel Stride Geometry (`stridePx = viewportWidth + gapPx`)**:
 *        Every spread turn translates `.bc-column-track` by an exact integer
 *        pixel multiple so columns never drift by sub-pixel fractions even in
 *        a 100-page chapter!
 *     2. **Dedicated Full-Page Decision Spread (`#bc-decision-spread`)**:
 *        Whenever a chapter ends at a **Story Crossroads** signpost or a
 *        **Parallel Perspectives** Reunion Loop-Back card, that interactive
 *        card becomes its own full-width final page (`spreads = proseSpreads + 1`),
 *        and the Next button dims to `Choose Path` so nobody ever accidentally
 *        skips choosing their route.
 *     3. **Inertia-Latched Magic Trackpad & Option A Chapter-Boundary Pause**:
 *        A two-finger flick on a MacBook Magic Trackpad or Windows Precision
 *        Touchpad emits dozens of decaying `wheel` events over ~600 ms. Our
 *        monotonic decay latch turns **exactly 1 spread per physical flick**,
 *        and pauses cleanly for `450 ms` on Page 1 or the Final Page so a
 *        reader never tumbles unexpectedly into the next chapter!
 * =============================================================================
 */

(function (globalScope) {
    'use strict';

    class BookCanvasPaginator {
        /**
         * @param {Object} config
         * @param {HTMLElement} config.windowEl       - `.bc-reader-window` root
         * @param {HTMLElement} config.viewportEl     - `.bc-page-viewport` outer box
         * @param {HTMLElement} config.clipEl         - `.bc-column-clip` inner clip box
         * @param {HTMLElement} config.trackEl        - `.bc-column-track` multi-column prose
         * @param {HTMLElement} [config.decisionEl]   - `#bc-decision-spread` full-page Crossroads/Perspectives stage
         * @param {Function}    [config.onPageChange] - `(state) => void`
         * @param {Function}    [config.onChapterStep]- `('prev' | 'next') => void`
         */
        constructor(config) {
            this.windowEl = config.windowEl;
            this.viewportEl = config.viewportEl;
            this.clipEl = config.clipEl;
            this.trackEl = config.trackEl;
            this.decisionEl = config.decisionEl || null;
            this.onPageChange = config.onPageChange || (() => {});
            this.onChapterStep = config.onChapterStep || (() => {});

            this.readingFlow = 'paged';
            this.pageSpread = 'auto';
            this.activeCols = 2;
            this.spreadIndex = 0;
            this.proseSpreads = 1;
            this.totalSpreads = 1;
            this.stridePx = 0;
            this.hasDecisionSpread = false;

            /* Inertia latch state for Apple Magic Trackpad & Precision Touchpads */
            this.lastGestureTurnAt = 0;
            this.lastWheelAbsDelta = 0;
            this.wheelAccumulator = 0;
            this.boundaryPauseArmedDir = null;
            this.boundaryPauseArmedAt = 0;

            /* Touch swipe tracking */
            this.touchStartX = 0;
            this.touchStartY = 0;
            this.touchTracking = false;

            this.resizeObserver = null;
            this.bindEvents();
        }

        /**
         * Attaches keyboard, mouse wheel / Magic Trackpad, touch swipe,
         * outer-margin tap, center-tap whisper-chrome toggle, and resize listeners.
         */
        bindEvents() {
            if (!this.windowEl || !this.viewportEl || !this.trackEl) return;

            /* Recalculate pagination cleanly whenever the window, split drawer, or images resize */
            if (typeof globalScope.ResizeObserver === 'function') {
                this.resizeObserver = new globalScope.ResizeObserver(() => {
                    this.recalculate(true);
                });
                this.resizeObserver.observe(this.viewportEl);
            } else {
                globalScope.addEventListener('resize', () => this.recalculate(true));
            }

            /* Re-measure once late-loading scene illustrations finish decoding */
            this.trackEl.addEventListener(
                'load',
                (ev) => {
                    if (ev.target && ev.target.tagName === 'IMG') {
                        this.recalculate(true);
                    }
                },
                true
            );

            /* Keyboard navigation (`ArrowLeft`/`Right`, `Space`, `PageUp`/`Down`, `Home`/`End`, `Esc`) */
            globalScope.addEventListener('keydown', (ev) => this.handleKeyDown(ev));

            /* Wheel & Apple Magic Trackpad two-finger swipe */
            this.viewportEl.addEventListener('wheel', (ev) => this.handleWheel(ev), {
                passive: false
            });

            /* Touch swipe + center-tap chrome wake on iPhone, iPad, and touch laptops */
            this.viewportEl.addEventListener(
                'touchstart',
                (ev) => {
                    if (!ev.touches || ev.touches.length !== 1) return;
                    this.touchStartX = ev.touches[0].clientX;
                    this.touchStartY = ev.touches[0].clientY;
                    this.touchTracking = true;
                },
                { passive: true }
            );

            this.viewportEl.addEventListener(
                'touchend',
                (ev) => {
                    if (!this.touchTracking || !ev.changedTouches || !ev.changedTouches.length) return;
                    this.touchTracking = false;
                    if (this.readingFlow !== 'paged') return;

                    const dx = ev.changedTouches[0].clientX - this.touchStartX;
                    const dy = ev.changedTouches[0].clientY - this.touchStartY;
                    if (Math.abs(dx) >= 44 && Math.abs(dx) > Math.abs(dy) * 1.25) {
                        if (dx < 0) this.stepForward('gesture');
                        else this.stepBackward('gesture');
                    }
                },
                { passive: true }
            );

            /* Clicking/tapping dead-space near the middle of the page wakes or tucks chrome */
            this.viewportEl.addEventListener('click', (ev) => {
                if (this.readingFlow !== 'paged') return;
                const interactive = ev.target.closest(
                    'a, button, input, select, textarea, img, .bc-zoomable, .bc-option-card, .foreign-language'
                );
                if (interactive) return;
                const sel = globalScope.getSelection ? globalScope.getSelection() : null;
                if (sel && String(sel.toString()).trim().length > 0) return;

                const rect = this.viewportEl.getBoundingClientRect();
                const relX = (ev.clientX - rect.left) / Math.max(1, rect.width);
                if (relX < 0.12) {
                    this.stepBackward('button');
                } else if (relX > 0.88) {
                    this.stepForward('button');
                } else {
                    this.toggleWhisperChrome();
                }
            });
        }

        /**
         * Updates `readingFlow` (`"paged"` | `"scroll"`) and `pageSpread`
         * (`"auto"` | `"single"`), preserving the reader's active paragraph!
         */
        setLayoutPreferences(prefs = {}) {
            const anchorPara = this.captureVisibleParagraphIndex();
            if (prefs.readingFlow === 'scroll' || prefs.readingFlow === 'paged') {
                this.readingFlow = prefs.readingFlow;
            }
            if (prefs.pageSpread === 'single' || prefs.pageSpread === 'auto') {
                this.pageSpread = prefs.pageSpread;
            }
            if (this.readingFlow === 'scroll') {
                this.windowEl.classList.remove('is-chrome-quiet');
            }
            this.recalculate(true, anchorPara);
        }

        /**
         * Configures whether this chapter ends with a dedicated full-page
         * Story Crossroads or Parallel Perspectives spread.
         */
        setHasDecisionSpread(flag) {
            this.hasDecisionSpread = Boolean(flag);
            this.recalculate(true);
        }

        /**
         * Measures `.bc-column-clip` and configures exact integer CSS column
         * geometry so columns never drift across long chapters.
         */
        recalculate(preserveParagraph = true, explicitAnchorPara = null) {
            if (!this.clipEl || !this.trackEl) return;

            const anchorPara =
                explicitAnchorPara !== null
                    ? explicitAnchorPara
                    : preserveParagraph
                    ? this.captureVisibleParagraphIndex()
                    : null;

            if (this.readingFlow !== 'paged') {
                this.trackEl.style.columnCount = '';
                this.trackEl.style.columnWidth = '';
                this.trackEl.style.columnGap = '';
                this.trackEl.style.transform = '';
                if (this.decisionEl) {
                    this.decisionEl.hidden = !this.hasDecisionSpread;
                }
                this.clipEl.hidden = false;
                this.totalSpreads = 1;
                this.spreadIndex = 0;
                this.reportState();
                return;
            }

            /* Ensure prose clip is visible during measurement */
            const wasOnDecision =
                this.hasDecisionSpread &&
                this.spreadIndex === this.totalSpreads - 1 &&
                this.totalSpreads > 1;
            this.clipEl.hidden = false;
            if (this.decisionEl) this.decisionEl.hidden = true;

            const clipW = Math.max(240, Math.floor(this.clipEl.clientWidth));
            const cols = this.pageSpread === 'auto' && clipW >= 860 ? 2 : 1;
            const gapPx = cols === 2 ? Math.round(Math.min(68, Math.max(36, clipW * 0.048))) : 32;
            const colWidthPx = cols === 2 ? Math.floor((clipW - gapPx) / 2) : clipW;
            const exactTrackW = cols === 2 ? colWidthPx * 2 + gapPx : colWidthPx;

            this.activeCols = cols;
            this.viewportEl.setAttribute('data-active-cols', String(cols));

            this.trackEl.classList.add('is-instant');
            this.trackEl.style.width = `${exactTrackW}px`;
            this.trackEl.style.columnCount = String(cols);
            this.trackEl.style.columnWidth = `${colWidthPx}px`;
            this.trackEl.style.columnGap = `${gapPx}px`;
            this.trackEl.style.transform = 'translate3d(0px, 0px, 0px)';

            this.stridePx = exactTrackW + gapPx;
            const scrollW = Math.max(exactTrackW, this.trackEl.scrollWidth);
            this.proseSpreads = Math.max(1, Math.ceil((scrollW - 4) / Math.max(1, this.stridePx)));
            this.totalSpreads = this.proseSpreads + (this.hasDecisionSpread ? 1 : 0);

            if (wasOnDecision) {
                this.spreadIndex = this.totalSpreads - 1;
            } else if (anchorPara !== null && anchorPara > 0) {
                this.spreadIndex = this.findSpreadForParagraph(anchorPara);
            } else {
                this.spreadIndex = Math.min(this.spreadIndex, this.totalSpreads - 1);
            }

            this.applySpreadTransform(true);
            requestAnimationFrame(() => {
                this.trackEl.classList.remove('is-instant');
            });
        }

        /**
         * Translates `.bc-column-track` (or reveals `#bc-decision-spread` when
         * on the final interactive Story Crossroads / Perspectives page).
         */
        applySpreadTransform(instant = false) {
            if (this.readingFlow !== 'paged') return;
            this.spreadIndex = Math.max(0, Math.min(this.totalSpreads - 1, this.spreadIndex));

            const onDecisionPage =
                this.hasDecisionSpread && this.spreadIndex === this.proseSpreads;

            if (onDecisionPage && this.decisionEl) {
                this.clipEl.hidden = true;
                this.decisionEl.hidden = false;
                /* Always show top/bottom chrome on a Story Crossroads spread */
                this.windowEl.classList.remove('is-chrome-quiet');
            } else {
                this.clipEl.hidden = false;
                if (this.decisionEl) this.decisionEl.hidden = true;
                if (instant) this.trackEl.classList.add('is-instant');
                const offsetPx = -(this.spreadIndex * this.stridePx);
                this.trackEl.style.transform = `translate3d(${offsetPx}px, 0px, 0px)`;
                if (instant) {
                    requestAnimationFrame(() => this.trackEl.classList.remove('is-instant'));
                }
            }

            this.reportState();
        }

        /**
         * Jumps directly to a 0-based spread index (used by the bottom scrubber
         * and opening a previous chapter on its last page!).
         */
        goToSpread(index, quietChrome = false) {
            this.boundaryPauseArmedDir = null;
            this.spreadIndex = Math.max(0, Math.min(this.totalSpreads - 1, Number(index) || 0));
            if (quietChrome && !(this.hasDecisionSpread && this.spreadIndex === this.proseSpreads)) {
                this.windowEl.classList.add('is-chrome-quiet');
            }
            this.applySpreadTransform(false);
        }

        /**
         * Jumps directly to the spread containing `[data-bc-para="<n>"]`.
         */
        goToParagraph(paragraphIndex) {
            const idx = Number(paragraphIndex) || 0;
            if (this.readingFlow !== 'paged') {
                const el = this.trackEl.querySelector(`[data-bc-para="${idx}"]`);
                if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                return;
            }
            const targetSpread = this.findSpreadForParagraph(idx);
            this.goToSpread(targetSpread, false);
        }

        /**
         * Advances one spread forward.
         * - Unconditional Hard Stop on a Story Crossroads spread!
         * - Option A `450 ms` pause at the end of a regular chapter on wheel/swipe!
         */
        stepForward(source = 'button') {
            if (this.readingFlow !== 'paged') return;

            if (this.spreadIndex < this.totalSpreads - 1) {
                this.goToSpread(this.spreadIndex + 1, true);
                return;
            }

            /* Hard Stop: never auto-skip past an interactive Story Crossroads spread */
            if (this.hasDecisionSpread) {
                this.windowEl.classList.remove('is-chrome-quiet');
                return;
            }

            if (source === 'gesture') {
                const now = Date.now();
                if (
                    this.boundaryPauseArmedDir !== 'next' ||
                    now - this.boundaryPauseArmedAt < 450 ||
                    now - this.boundaryPauseArmedAt > 4000
                ) {
                    this.boundaryPauseArmedDir = 'next';
                    this.boundaryPauseArmedAt = now;
                    this.windowEl.classList.remove('is-chrome-quiet');
                    return;
                }
            }

            this.boundaryPauseArmedDir = null;
            this.onChapterStep('next');
        }

        /**
         * Steps one spread backward (with Option A `450 ms` boundary pause on
         * Spread 0 before opening the previous chapter on its LAST page).
         */
        stepBackward(source = 'button') {
            if (this.readingFlow !== 'paged') return;

            if (this.spreadIndex > 0) {
                this.goToSpread(this.spreadIndex - 1, true);
                return;
            }

            if (source === 'gesture') {
                const now = Date.now();
                if (
                    this.boundaryPauseArmedDir !== 'prev' ||
                    now - this.boundaryPauseArmedAt < 450 ||
                    now - this.boundaryPauseArmedAt > 4000
                ) {
                    this.boundaryPauseArmedDir = 'prev';
                    this.boundaryPauseArmedAt = now;
                    this.windowEl.classList.remove('is-chrome-quiet');
                    return;
                }
            }

            this.boundaryPauseArmedDir = null;
            this.onChapterStep('prev');
        }

        toggleWhisperChrome(forceVisible) {
            if (!this.windowEl) return;
            if (forceVisible === true) {
                this.windowEl.classList.remove('is-chrome-quiet');
            } else if (forceVisible === false) {
                this.windowEl.classList.add('is-chrome-quiet');
            } else {
                this.windowEl.classList.toggle('is-chrome-quiet');
            }
        }

        handleKeyDown(ev) {
            if (ev.defaultPrevented) return;
            const tag = ev.target && ev.target.tagName ? ev.target.tagName.toLowerCase() : '';
            if (['input', 'textarea', 'select'].includes(tag) || (ev.target && ev.target.isContentEditable)) {
                return;
            }

            if (ev.key === 'Escape') {
                this.toggleWhisperChrome(true);
                return;
            }

            if (this.readingFlow !== 'paged') return;
            if (ev.metaKey || ev.ctrlKey || ev.altKey) return;

            if (ev.key === 'ArrowRight' || ev.key === 'PageDown' || ev.key === 'ArrowDown') {
                ev.preventDefault();
                this.stepForward('key');
            } else if (ev.key === 'ArrowLeft' || ev.key === 'PageUp' || ev.key === 'ArrowUp') {
                ev.preventDefault();
                this.stepBackward('key');
            } else if (ev.key === ' ') {
                ev.preventDefault();
                if (ev.shiftKey) this.stepBackward('key');
                else this.stepForward('key');
            } else if (ev.key === 'Home') {
                ev.preventDefault();
                this.goToSpread(0, false);
            } else if (ev.key === 'End') {
                ev.preventDefault();
                this.goToSpread(this.totalSpreads - 1, false);
            }
        }

        /**
         * Inertia-latched wheel & Magic Trackpad handler: turns 1 spread per
         * deliberate flick while allowing normal vertical scrolling inside the
         * interactive Story Crossroads spread.
         */
        handleWheel(ev) {
            if (this.readingFlow !== 'paged') return;
            if (ev.ctrlKey) return; /* Allow pinch-to-zoom */

            const onDecisionPage =
                this.hasDecisionSpread && this.spreadIndex === this.proseSpreads;
            if (onDecisionPage && Math.abs(ev.deltaY) > Math.abs(ev.deltaX)) {
                return; /* Let vertical scroll work inside tall Crossroads cards */
            }

            ev.preventDefault();

            const primaryDelta =
                Math.abs(ev.deltaX) >= Math.abs(ev.deltaY) ? ev.deltaX : ev.deltaY;
            const absDelta = Math.abs(primaryDelta);
            if (absDelta < 2) return;

            const now = Date.now();
            const isDecayingInertia =
                now - this.lastGestureTurnAt < 420 && absDelta <= this.lastWheelAbsDelta * 1.12;
            this.lastWheelAbsDelta = absDelta;

            if (isDecayingInertia) return;

            this.wheelAccumulator += primaryDelta;
            if (Math.abs(this.wheelAccumulator) >= 28) {
                const dir = this.wheelAccumulator > 0 ? 'next' : 'prev';
                this.wheelAccumulator = 0;
                this.lastGestureTurnAt = now;
                if (dir === 'next') this.stepForward('gesture');
                else this.stepBackward('gesture');
            }
        }

        /**
         * Finds which 0-based spread displays `[data-bc-para="<n>"]`.
         */
        findSpreadForParagraph(paraIdx) {
            if (!this.trackEl || this.stridePx <= 0) return 0;
            const el = this.trackEl.querySelector(`[data-bc-para="${paraIdx}"]`);
            if (!el) return 0;
            const trackRect = this.trackEl.getBoundingClientRect();
            const elRect = el.getBoundingClientRect();
            const relativeLeft = elRect.left - trackRect.left;
            const spread = Math.floor(Math.max(0, relativeLeft + 8) / this.stridePx);
            return Math.max(0, Math.min(this.proseSpreads - 1, spread));
        }

        /**
         * Returns the first visible `[data-bc-para]` index on the current spread.
         */
        captureVisibleParagraphIndex() {
            if (!this.trackEl) return 0;
            const paras = this.trackEl.querySelectorAll('[data-bc-para]');
            if (!paras.length) return 0;

            if (this.readingFlow !== 'paged') {
                for (const p of paras) {
                    const r = p.getBoundingClientRect();
                    if (r.bottom > 72) {
                        return Number(p.getAttribute('data-bc-para')) || 0;
                    }
                }
                return 0;
            }

            const clipRect = this.clipEl.getBoundingClientRect();
            for (const p of paras) {
                const r = p.getBoundingClientRect();
                if (r.right > clipRect.left + 12 && r.left < clipRect.right - 12) {
                    return Number(p.getAttribute('data-bc-para')) || 0;
                }
            }
            return 0;
        }

        reportState() {
            const onDecisionPage =
                this.hasDecisionSpread && this.spreadIndex === this.proseSpreads;
            const firstPage = this.spreadIndex * this.activeCols + 1;
            const totalPages =
                this.proseSpreads * this.activeCols + (this.hasDecisionSpread ? 1 : 0);
            const secondPage = Math.min(totalPages, firstPage + this.activeCols - 1);
            const percent =
                this.totalSpreads <= 1
                    ? 100
                    : Math.round((this.spreadIndex / (this.totalSpreads - 1)) * 100);

            this.onPageChange({
                readingFlow: this.readingFlow,
                activeCols: this.activeCols,
                spreadIndex: this.spreadIndex,
                totalSpreads: this.totalSpreads,
                proseSpreads: this.proseSpreads,
                firstPage,
                secondPage,
                totalPages,
                percent,
                onDecisionPage,
                paragraphIndex: this.captureVisibleParagraphIndex()
            });
        }
    }

    globalScope.RaggieSoftBookPaginator = {
        BookCanvasPaginator
    };
})(typeof window !== 'undefined' ? window : globalThis);
