/**
 * @license MIT
 * =============================================================================
 * FILE: raggiesoft-assets/raggiesoft-books/v2/js/book-companion-drawer.js
 * APP:  RaggieSoft Book Reader v0.2 — Shared `@raggiesoft/book-canvas` Core
 * =============================================================================
 * PLAIN-ENGLISH OVERVIEW FOR 100-LEVEL READERS:
 *   What is this file?
 *     In `v0.1`, opening a Backstage Bonus Dossier or Pocket Transit Schedule
 *     popped up a narrow centered dialog box that covered the book prose and
 *     clipped wide `16:9` artwork behind a horizontal scrollbar.
 *
 *     In `v0.2`, `BookCompanionDrawer` turns all reference & study tools into a
 *     generous, side-by-side **Companion Study Drawer** on the right side of
 *     the Book Window (`44%` width on Mac, Windows, and landscape iPad; crisp
 *     full-height sheet on iPhone):
 *       1. **Backstage Bonus Dossiers**: Fetches the behind-the-scenes dossier
 *          JSON from `backstage.raggiesoft.com/api/v1/<slug>.json` (or the
 *          native desktop API) and renders every `16:9` plate edge-to-edge at
 *          `max-width: 100%; height: auto;` with one-tap Lightbox zoom!
 *       2. **Pocket Transit Timetables**: Renders interactive Weekday/Saturday/
 *          Sunday and Outbound/Inbound bus & rail grids, highlighting the exact
 *          `"In Scene"` departure from the chapter!
 *       3. **Spoiler-Safe In-Book Search (`Ctrl+F` / `⌘F`)** & **"Who & Where?"**:
 *          Searches strictly up through the current chapter along your active
 *          Story Crossroads path so future twists are never spoiled.
 *       4. **Highlights, Margin Notes & Shareable Quote Postcards (`.png`)**:
 *          Review colored highlights, export notes as Markdown, and render
 *          `1:1` or `16:9` literary quote postcards right on an HTML5 `<canvas>`.
 * =============================================================================
 */

(function (globalScope) {
    'use strict';

    const { escapeHtml, compileMarkdownChapter } = globalScope.RaggieSoftBookMarkdown || {
        escapeHtml: (s) => String(s ?? ''),
        compileMarkdownChapter: (s) => ({ html: String(s ?? '') })
    };

    class BookCompanionDrawer {
        /**
         * @param {Object} options
         * @param {HTMLElement} options.drawerEl       - `.bc-study-drawer` container
         * @param {HTMLElement} options.titleEl        - Drawer title heading
         * @param {HTMLElement} options.bodyEl         - `.bc-drawer-scroll` content region
         * @param {HTMLElement} options.lightboxEl     - `.bc-lightbox` full-screen zoom overlay
         * @param {Object}      options.storage        - `RaggieSoftBookStorage.shared`
         * @param {Function}    [options.onLayoutShift]- Called when drawer opens/closes so paginator reflows!
         * @param {Function}    [options.onNavigate]   - `(urlOrPart) => void`
         */
        constructor(options = {}) {
            this.drawerEl = options.drawerEl;
            this.titleEl = options.titleEl;
            this.bodyEl = options.bodyEl;
            this.lightboxEl = options.lightboxEl;
            this.storage = options.storage || (globalScope.RaggieSoftBookStorage && globalScope.RaggieSoftBookStorage.shared);
            this.onLayoutShift = options.onLayoutShift || (() => {});
            this.onNavigate = options.onNavigate || ((url) => { globalScope.location.href = url; });

            this.cdnBaseUrl = options.cdnBaseUrl || 'https://assets.raggiesoft.com';
            this.backstageApiBase =
                options.backstageApiBase || `${this.cdnBaseUrl}/raggiesoft-backstage/api/v1`;
            this.isDesktopWebView = Boolean(options.isDesktopWebView);
            this.preloadedTransit = options.preloadedTransit || {};

            this.activeMode = null;
            this.bindEvents();
        }

        bindEvents() {
            /* Delegate clicks on any zoomable illustration inside the drawer or prose */
            document.addEventListener('click', (ev) => {
                const closeBtn = ev.target.closest('[data-bc-close-study]');
                if (closeBtn) {
                    this.close();
                    return;
                }

                const bsTrigger = ev.target.closest('[data-bc-open-backstage]');
                if (bsTrigger) {
                    ev.preventDefault();
                    const slug = bsTrigger.getAttribute('data-bc-open-backstage');
                    if (slug) this.openBackstageDossier(slug);
                    return;
                }

                const trTrigger = ev.target.closest('[data-bc-open-transit]');
                if (trTrigger) {
                    ev.preventDefault();
                    const spec = trTrigger.getAttribute('data-bc-open-transit');
                    if (spec) this.openTransitSchedule(spec);
                    return;
                }

                const zoomImg = ev.target.closest(
                    '.bc-prose img, .bc-study-drawer img, .bc-zoomable, .bs-inline-img, .br-zoomable-img'
                );
                if (zoomImg && zoomImg.tagName === 'IMG' && !zoomImg.closest('.bc-lightbox')) {
                    const captionEl = zoomImg.closest('figure')
                        ? zoomImg.closest('figure').querySelector('figcaption')
                        : null;
                    this.openLightbox(
                        zoomImg.currentSrc || zoomImg.getAttribute('src'),
                        zoomImg.getAttribute('alt') || '',
                        captionEl ? captionEl.textContent : zoomImg.getAttribute('alt') || ''
                    );
                }
            });

            if (this.lightboxEl) {
                this.lightboxEl.addEventListener('click', (ev) => {
                    if (ev.target === this.lightboxEl || ev.target.closest('[data-bc-close-lightbox]')) {
                        this.closeLightbox();
                    }
                });
            }

            globalScope.addEventListener('keydown', (ev) => {
                if (ev.key === 'Escape') {
                    if (this.lightboxEl && !this.lightboxEl.hidden) {
                        ev.preventDefault();
                        this.closeLightbox();
                    } else if (this.drawerEl && !this.drawerEl.hidden) {
                        this.close();
                    }
                }
            });
        }

        openShell(titleText, modeName) {
            if (!this.drawerEl) return;
            this.activeMode = modeName;
            if (this.titleEl) this.titleEl.textContent = titleText;
            const wasHidden = this.drawerEl.hidden;
            this.drawerEl.hidden = false;
            if (wasHidden) this.onLayoutShift();
        }

        close() {
            if (!this.drawerEl || this.drawerEl.hidden) return;
            this.drawerEl.hidden = true;
            this.activeMode = null;
            this.onLayoutShift();
        }

        /* =====================================================================
           1. FULL-SCREEN SCENE ILLUSTRATION LIGHTBOX
           ===================================================================== */

        openLightbox(src, alt, caption) {
            if (!this.lightboxEl || !src) return;
            this.lightboxEl.innerHTML = `
                <div style="width:100%;max-width:1520px;display:flex;justify-content:flex-end;margin-bottom:0.65rem;">
                    <button type="button" class="bc-btn" data-bc-close-lightbox="1" aria-label="Close full-size illustration">
                        Close (Esc)
                    </button>
                </div>
                <img src="${escapeHtml(src)}" alt="${escapeHtml(alt)}" />
                ${caption ? `<div class="bc-lightbox-caption">${escapeHtml(caption)}</div>` : ''}
            `;
            this.lightboxEl.hidden = false;
        }

        closeLightbox() {
            if (!this.lightboxEl) return;
            this.lightboxEl.hidden = true;
            this.lightboxEl.innerHTML = '';
        }

        /* =====================================================================
           2. BACKSTAGE BONUS DOSSIERS (100% FLUID `max-width: 100%` ARTWORK)
           ===================================================================== */

        async openBackstageDossier(rawSlug) {
            const cleanSlug = String(rawSlug || '').replace(/^\/+|\/+$/g, '').replace(/\.md$/i, '');
            if (!cleanSlug) return;

            this.openShell('Backstage Bonus Dossier', 'backstage');
            if (this.bodyEl) {
                this.bodyEl.innerHTML = `<p style="color:var(--rs-text-muted);">Loading behind-the-scenes dossier…</p>`;
            }

            try {
                const endpoint = this.isDesktopWebView
                    ? `/__desktop/api/backstage?slug=${encodeURIComponent(cleanSlug)}`
                    : `${this.backstageApiBase}/${cleanSlug}.json`;
                const res = await fetch(endpoint, { credentials: 'omit' });
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                const data = await res.json();

                const title = data.title || cleanSlug.split('/').pop();
                const subtitle = data.subtitle || data.summary || '';
                const dateLine = [data.date, data.location].filter(Boolean).join(' • ');
                const heroImg = data.heroImageUrl || data.heroImage || data.image || '';
                const heroAlt = data.heroImageAlt || data.imageAlt || title;

                let bodyHtml = data.html || data.contentHtml || '';
                if (!bodyHtml && (data.markdownBody || data.markdown)) {
                    bodyHtml = compileMarkdownChapter(data.markdownBody || data.markdown, {
                        assetResolver: (u) =>
                            u.startsWith('http') ? u : `${this.cdnBaseUrl}/${u.replace(/^\/+/, '')}`
                    }).html;
                }

                const publicUrl = `https://backstage.raggiesoft.com/${cleanSlug}`;
                if (this.titleEl) this.titleEl.textContent = 'Backstage Dossier';
                if (this.bodyEl) {
                    this.bodyEl.innerHTML = `
                        <article class="bc-backstage-article">
                            <div class="bc-chapter-kicker">In-Universe Bonus Feature</div>
                            <h3 style="margin:0.2rem 0 0.45rem;font-family:var(--rs-font-family);font-size:1.3rem;color:var(--rs-heading);">
                                ${escapeHtml(title)}
                            </h3>
                            ${dateLine ? `<div style="font-size:0.8rem;color:var(--rs-text-muted);margin-bottom:0.75rem;">${escapeHtml(dateLine)}</div>` : ''}
                            ${subtitle ? `<p style="font-size:0.9rem;color:var(--rs-text-muted);margin-bottom:0.9rem;">${escapeHtml(subtitle)}</p>` : ''}
                            ${
                                heroImg
                                    ? `<figure class="bc-figure">
                                        <img src="${escapeHtml(
                                            heroImg.startsWith('http')
                                                ? heroImg
                                                : `${this.cdnBaseUrl}/${heroImg.replace(/^\/+/, '')}`
                                        )}" alt="${escapeHtml(heroAlt)}" class="bc-zoomable" />
                                        ${heroAlt ? `<figcaption>${escapeHtml(heroAlt)}</figcaption>` : ''}
                                       </figure>`
                                    : ''
                            }
                            <div class="bc-prose" style="font-size:0.98rem;">${bodyHtml}</div>
                            <div style="margin-top:1.25rem;padding-top:0.85rem;border-top:1px solid var(--rs-border);display:flex;justify-content:space-between;align-items:center;gap:0.5rem;flex-wrap:wrap;">
                                <span style="font-size:0.78rem;color:var(--rs-text-muted);">Tap any image to view full screen</span>
                                <a href="${escapeHtml(publicUrl)}" target="_blank" rel="noopener" class="bc-btn">
                                    Open in RaggieSoft Backstage
                                </a>
                            </div>
                        </article>
                    `;
                }
            } catch (_err) {
                if (this.bodyEl) {
                    this.bodyEl.innerHTML = `
                        <p>Could not load this dossier right now.</p>
                        <a href="https://backstage.raggiesoft.com/${escapeHtml(cleanSlug)}" target="_blank" rel="noopener" class="bc-btn bc-btn-primary">
                            Open on RaggieSoft Backstage
                        </a>
                    `;
                }
            }
        }

        /* =====================================================================
           3. POCKET TRANSIT TIMETABLES (INTERACTIVE SCHEDULE GRIDS)
           ===================================================================== */

        async openTransitSchedule(rawSpec, preloadedMap = null) {
            const parts = String(rawSpec || '').split('|').map((s) => s.trim());
            const routeId = (parts[0] || '').toLowerCase().replace(/^\/+|\/+$/g, '');
            const preferredDir = (parts[1] || 'outbound').toLowerCase();
            const preferredDay = (parts[2] || 'weekdays').toLowerCase();
            const sceneHighlight = parts[3] || '';
            const sceneCaption = parts[4] || '';
            if (!routeId) return;

            this.openShell('Pocket Transit Schedule', 'transit');
            if (this.bodyEl) {
                this.bodyEl.innerHTML = `<p style="color:var(--rs-text-muted);">Loading pocket timetable…</p>`;
            }

            try {
                const mapToUse = preloadedMap || this.preloadedTransit || {};
                let schedule = mapToUse[routeId] || null;
                if (!schedule) {
                    const url = this.isDesktopWebView
                        ? `/__desktop/api/transit?id=${encodeURIComponent(routeId)}`
                        : `${this.cdnBaseUrl}/raggiesoft-books/json/transit/${routeId}.json`;
                    const res = await fetch(url);
                    if (res.ok) schedule = await res.json();
                }
                if (schedule && schedule.schedule && typeof schedule.schedule === 'object') {
                    schedule = schedule.schedule;
                }
                if (!schedule) throw new Error('Missing schedule');
                this.renderTransitGrid(schedule, preferredDir, preferredDay, sceneHighlight, sceneCaption);
            } catch (_err) {
                if (this.bodyEl) {
                    this.bodyEl.innerHTML = `<p>This pocket transit timetable is not available offline yet.</p>`;
                }
            }
        }

        renderTransitGrid(schedule, activeDir, activeDay, sceneHighlight, sceneCaption) {
            if (!this.bodyEl) return;

            /* Normalize both canonical `Array.isArray(schedule.tables)` (`paige.php` output)
               and dictionary-shaped `schedule.tables` into a uniform list of tab descriptors. */
            const rawTables = schedule.tables || schedule.grids || [];
            const normalizedTabs = [];

            if (Array.isArray(rawTables)) {
                rawTables.forEach((tbl, idx) => {
                    const svc = String(tbl.service || 'weekdays').toLowerCase();
                    const dir = String(tbl.direction || 'outbound').toLowerCase();
                    const key = `${svc}|${dir}|${idx}`;
                    const label = [tbl.service_label || svc, tbl.direction_label || dir]
                        .filter(Boolean)
                        .join(' • ');
                    const headers = Array.isArray(tbl.columns)
                        ? tbl.columns.map((c) => (typeof c === 'string' ? c : c.label || ''))
                        : tbl.headers || tbl.stops || [];
                    const rows = (tbl.rows || tbl.trips || []).map((r) =>
                        Array.isArray(r) ? r : r.cells || r.times || []
                    );
                    normalizedTabs.push({ key, svc, dir, label, summary: tbl.summary || '', headers, rows });
                });
            } else {
                Object.entries(rawTables).forEach(([k, tbl]) => {
                    const [svc, dir] = k.toLowerCase().split('-');
                    const headers = tbl.headers || tbl.stops || [];
                    const rows = (tbl.rows || tbl.trips || []).map((r) =>
                        Array.isArray(r) ? r : r.cells || r.times || []
                    );
                    normalizedTabs.push({
                        key: k,
                        svc: svc || 'weekdays',
                        dir: dir || 'outbound',
                        label: k.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
                        summary: tbl.summary || '',
                        headers,
                        rows
                    });
                });
            }

            const chosenTab =
                normalizedTabs.find((t) => t.svc === activeDay && t.dir === activeDir) ||
                normalizedTabs.find((t) => t.dir === activeDir) ||
                normalizedTabs.find((t) => t.svc === activeDay) ||
                normalizedTabs[0] || { key: '', label: '', summary: '', headers: [], rows: [] };

            const highlightToken = String(sceneHighlight.split('@')[0] || '').trim().toLowerCase();

            const tabButtons = normalizedTabs
                .map(
                    (t) => `<button type="button" class="bc-btn ${
                        t.key === chosenTab.key ? 'bc-btn-primary' : ''
                    }" data-bc-tt-svc="${escapeHtml(t.svc)}" data-bc-tt-dir="${escapeHtml(t.dir)}">${escapeHtml(
                        t.label
                    )}</button>`
                )
                .join('');

            const tableRowsHtml = chosenTab.rows
                .map((cells) => {
                    const isSceneMatch =
                        highlightToken &&
                        cells.some((c) => String(c || '').toLowerCase().includes(highlightToken));
                    return `<tr class="${isSceneMatch ? 'is-in-scene-trip' : ''}">${cells
                        .map((c) => `<td>${escapeHtml(c)}</td>`)
                        .join('')}</tr>`;
                })
                .join('');

            this.bodyEl.innerHTML = `
                <div>
                    <div class="led-sign led-sign--split" style="margin-bottom:0.75rem;">
                        <span class="led-route">${escapeHtml(schedule.route_number || '')}</span>
                        <span class="led-lines">
                            <span class="led-line-top">${escapeHtml(schedule.agency_code || '')} • ${escapeHtml(schedule.route_title || '')}</span>
                            <span class="led-line-bottom">${escapeHtml(schedule.region || 'Fictional In-Universe Transit Timetable')}</span>
                        </span>
                    </div>
                    ${sceneCaption ? `<p style="font-size:0.86rem;color:var(--rs-primary);font-weight:600;margin:0 0 0.65rem;">In This Scene: ${escapeHtml(sceneCaption)}</p>` : ''}
                    ${chosenTab.summary ? `<p style="font-size:0.82rem;color:var(--rs-text-muted);margin:0 0 0.65rem;">${escapeHtml(chosenTab.summary)}</p>` : ''}
                    <div style="display:flex;flex-wrap:wrap;gap:0.38rem;margin-bottom:0.85rem;">${tabButtons}</div>
                    <div style="overflow-x:auto;border:1px solid var(--rs-border);border-radius:8px;">
                        <table>
                            <thead><tr>${chosenTab.headers.map((h) => `<th>${escapeHtml(h)}</th>`).join('')}</tr></thead>
                            <tbody>${tableRowsHtml || '<tr><td>No trips listed.</td></tr>'}</tbody>
                        </table>
                    </div>
                    ${schedule.rail_connection ? `<p style="font-size:0.81rem;color:var(--rs-text-muted);margin-top:0.75rem;">${escapeHtml(schedule.rail_connection)}</p>` : ''}
                    ${schedule.fare_note ? `<p style="font-size:0.8rem;color:var(--rs-text-muted);margin-top:0.45rem;">${escapeHtml(schedule.fare_note)}</p>` : ''}
                </div>
            `;

            this.bodyEl.querySelectorAll('[data-bc-tt-svc]').forEach((btn) => {
                btn.addEventListener('click', () => {
                    this.renderTransitGrid(
                        schedule,
                        btn.getAttribute('data-bc-tt-dir') || activeDir,
                        btn.getAttribute('data-bc-tt-svc') || activeDay,
                        sceneHighlight,
                        sceneCaption
                    );
                });
            });
        }

        /* =====================================================================
           4. HIGHLIGHTS, MARGIN NOTES & QUOTE POSTCARD `.PNG` GENERATOR
           ===================================================================== */

        openHighlightsAndNotes(bookSlug, bookTitle) {
            this.openShell('Notes & Highlights', 'highlights');
            if (!this.bodyEl || !this.storage) return;

            const list = this.storage.getHighlights(bookSlug);
            const itemsHtml = list.length
                ? list
                      .map(
                          (h) => `
                    <div style="padding:0.8rem;border:1px solid var(--rs-border);border-radius:10px;margin-bottom:0.7rem;background:var(--rs-bg);">
                        <div class="bc-highlight-${escapeHtml(h.color || 'amber')}" style="padding:0.35rem 0.55rem;border-radius:6px;font-family:var(--rs-font-family);margin-bottom:0.45rem;">
                            “${escapeHtml(h.quoteText || '')}”
                        </div>
                        ${h.chapterTitle ? `<div style="font-size:0.76rem;color:var(--rs-text-muted);margin-bottom:0.35rem;">${escapeHtml(h.chapterTitle)}</div>` : ''}
                        <textarea data-bc-hl-note="${escapeHtml(h.id)}" rows="2" class="bc-input" style="width:100%;margin-bottom:0.45rem;" placeholder="Add a personal margin note…">${escapeHtml(h.note || '')}</textarea>
                        <div style="display:flex;justify-content:space-between;gap:0.4rem;flex-wrap:wrap;">
                            <button type="button" class="bc-btn" data-bc-quote-hl="${escapeHtml(h.id)}">Quote Postcard</button>
                            <button type="button" class="bc-btn" data-bc-del-hl="${escapeHtml(h.id)}">Remove</button>
                        </div>
                    </div>`
                      )
                      .join('')
                : `<p style="color:var(--rs-text-muted);">Select any sentence on the book page to highlight a passage, add a personal margin note, or save a shareable quote postcard.</p>`;

            this.bodyEl.innerHTML = `
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.85rem;gap:0.5rem;">
                    <span style="font-size:0.83rem;color:var(--rs-text-muted);">${list.length} saved in ${escapeHtml(bookTitle || 'this book')}</span>
                    ${list.length ? `<button type="button" class="bc-btn" id="bc-export-notes-md">Export Notes (.md)</button>` : ''}
                </div>
                <div>${itemsHtml}</div>
            `;

            this.bodyEl.querySelectorAll('[data-bc-hl-note]').forEach((ta) => {
                ta.addEventListener('change', () => {
                    this.storage.updateHighlight(ta.getAttribute('data-bc-hl-note'), { note: ta.value });
                });
            });
            this.bodyEl.querySelectorAll('[data-bc-del-hl]').forEach((btn) => {
                btn.addEventListener('click', () => {
                    this.storage.removeHighlight(btn.getAttribute('data-bc-del-hl'));
                    this.openHighlightsAndNotes(bookSlug, bookTitle);
                });
            });
            this.bodyEl.querySelectorAll('[data-bc-quote-hl]').forEach((btn) => {
                btn.addEventListener('click', () => {
                    const hl = list.find((item) => item.id === btn.getAttribute('data-bc-quote-hl'));
                    if (hl) this.openQuotePostcardStudio(hl.quoteText, bookTitle, hl.chapterTitle || '');
                });
            });
            const exportBtn = this.bodyEl.querySelector('#bc-export-notes-md');
            if (exportBtn) {
                exportBtn.addEventListener('click', () => {
                    const md = [
                        `# Notes & Highlights — ${bookTitle || bookSlug}`,
                        '',
                        ...list.map(
                            (h) =>
                                `> "${h.quoteText}"\n>\n> — *${h.chapterTitle || bookTitle}*${
                                    h.note ? `\n\nNote: ${h.note}` : ''
                                }\n`
                        )
                    ].join('\n');
                    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
                    const a = document.createElement('a');
                    a.href = URL.createObjectURL(blob);
                    a.download = `${bookSlug || 'raggiesoft'}-notes.md`;
                    a.click();
                });
            }
        }

        /**
         * Renders a `1:1` (1080x1080) or `16:9` (1600x900) literary Quote Postcard
         * directly inside the Companion Study Drawer for one-tap PNG download.
         */
        openQuotePostcardStudio(quoteText, bookTitle, chapterTitle) {
            this.openShell('Quote Postcard', 'quote');
            if (!this.bodyEl) return;

            this.bodyEl.innerHTML = `
                <div style="display:flex;gap:0.5rem;margin-bottom:0.75rem;flex-wrap:wrap;">
                    <select id="bc-qp-shape" class="bc-select">
                        <option value="square">Square Card (1:1)</option>
                        <option value="wide">Widescreen Card (16:9)</option>
                    </select>
                    <select id="bc-qp-style" class="bc-select">
                        <option value="sepia">Warm Archival Parchment</option>
                        <option value="ocean">Ocean View Deep Teal</option>
                        <option value="night">Warm Night Espresso</option>
                    </select>
                </div>
                <canvas id="bc-qp-canvas" width="1080" height="1080" style="width:100%;height:auto;border-radius:12px;border:1px solid var(--rs-border);margin-bottom:0.8rem;"></canvas>
                <button type="button" id="bc-qp-save" class="bc-btn bc-btn-primary" style="width:100%;">Save Quote Postcard (.png)</button>
            `;

            const canvas = this.bodyEl.querySelector('#bc-qp-canvas');
            const shapeSel = this.bodyEl.querySelector('#bc-qp-shape');
            const styleSel = this.bodyEl.querySelector('#bc-qp-style');

            const drawCard = () => {
                if (!canvas) return;
                const isWide = shapeSel.value === 'wide';
                canvas.width = isWide ? 1600 : 1080;
                canvas.height = isWide ? 900 : 1080;
                const ctx = canvas.getContext('2d');
                const pal =
                    styleSel.value === 'ocean'
                        ? { bg: '#09222a', fg: '#f8fafc', accent: '#e3b27c' }
                        : styleSel.value === 'night'
                        ? { bg: '#17130f', fg: '#efe5d4', accent: '#e6b57e' }
                        : { bg: '#f4ecd8', fg: '#271e14', accent: '#7c3a0a' };

                ctx.fillStyle = pal.bg;
                ctx.fillRect(0, 0, canvas.width, canvas.height);
                ctx.strokeStyle = pal.accent;
                ctx.lineWidth = 4;
                ctx.strokeRect(44, 44, canvas.width - 88, canvas.height - 88);

                ctx.fillStyle = pal.fg;
                ctx.font = 'italic 42px Georgia, serif';
                const words = `“${String(quoteText || '').trim().slice(0, 360)}”`.split(/\s+/);
                const maxW = canvas.width - 180;
                const lines = [];
                let line = '';
                for (const w of words) {
                    const test = line ? `${line} ${w}` : w;
                    if (ctx.measureText(test).width > maxW && line) {
                        lines.push(line);
                        line = w;
                    } else {
                        line = test;
                    }
                }
                if (line) lines.push(line);

                let y = Math.max(170, (canvas.height - lines.length * 58) / 2);
                for (const l of lines.slice(0, 11)) {
                    ctx.fillText(l, 90, y);
                    y += 58;
                }

                ctx.fillStyle = pal.accent;
                ctx.font = 'bold 28px -apple-system, BlinkMacSystemFont, sans-serif';
                ctx.fillText(bookTitle || 'Ocean View Archives', 90, canvas.height - 120);
                if (chapterTitle) {
                    ctx.font = '22px -apple-system, BlinkMacSystemFont, sans-serif';
                    ctx.fillText(chapterTitle, 90, canvas.height - 84);
                }
            };

            shapeSel.addEventListener('change', drawCard);
            styleSel.addEventListener('change', drawCard);
            drawCard();

            this.bodyEl.querySelector('#bc-qp-save').addEventListener('click', () => {
                const a = document.createElement('a');
                a.href = canvas.toDataURL('image/png');
                a.download = 'raggiesoft-quote-postcard.png';
                a.click();
            });
        }

        /* =====================================================================
           5. SPOILER-SAFE IN-BOOK SEARCH & "WHO / WHERE IN THIS SCENE?"
           ===================================================================== */

        openInBookSearch(bookContext) {
            this.openShell('Search This Book', 'search');
            if (!this.bodyEl) return;

            this.bodyEl.innerHTML = `
                <div style="display:flex;flex-direction:column;gap:0.65rem;margin-bottom:0.9rem;">
                    <div style="display:flex;gap:0.45rem;">
                        <input type="search" id="bc-search-input" class="bc-input" style="flex:1;" placeholder="Find a character, place, or phrase…" />
                        <button type="button" id="bc-search-go" class="bc-btn bc-btn-primary">Search</button>
                    </div>
                    <label style="display:flex;align-items:center;gap:0.45rem;font-size:0.82rem;color:var(--rs-text-muted);">
                        <input type="checkbox" id="bc-spoiler-shield" checked />
                        <span>Spoiler Shield (only search up through this chapter)</span>
                    </label>
                </div>
                <div id="bc-search-results"></div>
            `;

            const input = this.bodyEl.querySelector('#bc-search-input');
            const shield = this.bodyEl.querySelector('#bc-spoiler-shield');
            const resultsEl = this.bodyEl.querySelector('#bc-search-results');

            const runSearch = async () => {
                const q = String(input.value || '').trim();
                if (q.length < 2) {
                    resultsEl.innerHTML = `<p style="font-size:0.85rem;color:var(--rs-text-muted);">Type at least two letters to search.</p>`;
                    return;
                }

                if (this.isDesktopWebView && bookContext.bookSlug) {
                    const maxParam = shield.checked && bookContext.currentFilePath
                        ? `&maxfile=${encodeURIComponent(bookContext.currentFilePath)}`
                        : '';
                    const res = await fetch(
                        `/__desktop/api/search?book=${encodeURIComponent(bookContext.bookSlug)}&q=${encodeURIComponent(q)}${maxParam}`
                    );
                    const data = await res.json();
                    const hits = Array.isArray(data.results) ? data.results : [];
                    resultsEl.innerHTML = hits.length
                        ? hits
                              .map(
                                  (h) => `
                            <button type="button" class="bc-option-card" style="width:100%;margin-bottom:0.55rem;" data-bc-jump-file="${escapeHtml(h.filePath || '')}">
                                <div class="bc-option-title" style="font-size:0.95rem;">${escapeHtml(h.title || h.filePath)}</div>
                                <div class="bc-option-summary" style="margin:0;">${escapeHtml(h.snippet || '')}</div>
                            </button>`
                              )
                              .join('')
                        : `<p style="color:var(--rs-text-muted);">No matches found${shield.checked ? ' up through this chapter' : ''}.</p>`;
                } else {
                    /* Client-side search across TOC parts & excerpts up through current chapter */
                    const parts = Array.isArray(bookContext.flatParts) ? bookContext.flatParts : [];
                    const maxIdx = shield.checked && typeof bookContext.currentPartIndex === 'number'
                        ? bookContext.currentPartIndex
                        : parts.length - 1;
                    const qLower = q.toLowerCase();
                    const hits = parts.slice(0, maxIdx + 1).filter(
                        (p) =>
                            String(p.part_title || p.title || '').toLowerCase().includes(qLower) ||
                            String(p.location || '').toLowerCase().includes(qLower) ||
                            String(p.excerpt || '').toLowerCase().includes(qLower)
                    );
                    resultsEl.innerHTML = hits.length
                        ? hits
                              .map(
                                  (p) => `
                            <a href="${escapeHtml(p.url || '#')}" class="bc-option-card" style="margin-bottom:0.55rem;">
                                <div class="bc-option-title" style="font-size:0.95rem;">${escapeHtml(p.part_title || p.title || '')}</div>
                                ${p.location ? `<div style="font-size:0.76rem;color:var(--rs-primary);margin-bottom:0.25rem;">${escapeHtml(p.location)}</div>` : ''}
                                <div class="bc-option-summary" style="margin:0;">${escapeHtml(p.excerpt || '')}</div>
                            </a>`
                              )
                              .join('')
                        : `<p style="color:var(--rs-text-muted);">No matches found${shield.checked ? ' up through this chapter' : ''}.</p>`;
                }

                resultsEl.querySelectorAll('[data-bc-jump-file]').forEach((btn) => {
                    btn.addEventListener('click', () => {
                        this.onNavigate(btn.getAttribute('data-bc-jump-file'));
                    });
                });
            };

            this.bodyEl.querySelector('#bc-search-go').addEventListener('click', runSearch);
            input.addEventListener('keydown', (ev) => {
                if (ev.key === 'Enter') runSearch();
            });
            input.focus();
        }
    }

    globalScope.RaggieSoftBookCompanionDrawer = {
        BookCompanionDrawer
    };
})(typeof window !== 'undefined' ? window : globalThis);
