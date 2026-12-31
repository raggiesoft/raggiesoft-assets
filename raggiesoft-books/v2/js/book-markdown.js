/**
 * @license MIT
 * =============================================================================
 * FILE: raggiesoft-assets/raggiesoft-books/v2/js/book-markdown.js
 * APP:  RaggieSoft Book Reader v0.2 — Shared `@raggiesoft/book-canvas` Core
 * =============================================================================
 * PLAIN-ENGLISH OVERVIEW FOR 100-LEVEL READERS:
 *   What is this file?
 *     Every novel chapter in Ocean View Archives is authored as a clean plain-
 *     text Markdown (`.md`) file with a YAML metadata header ("frontmatter") at
 *     the top. This module parses that `.md` text into accessible, semantic
 *     HTML5 across Web/PWA offline caches, macOS/iOS `WKWebView`, and Windows
 *     `WebView2`—guaranteeing 1:1:1:1 visual parity everywhere!
 *
 *   What special RaggieSoft storytelling features does it compile?
 *     1. **YAML Frontmatter & Story Crossroads Overrides**:
 *        Reads `title`, `date`, `start_time`, `location`, `pov`, `theme`,
 *        `audio`, `image`/`images`, `backstage`, `transit`, AND path-aware maps
 *        (`image_by_path`, `image_alt_by_path`, `theme_by_path`).
 *     2. **Branch-Aware Prose Directives**:
 *        Evaluates up to 8 nested passes of `<!-- @if-path: ... -->`,
 *        `<!-- @if-not-path: ... -->`, `<!-- @else -->`, and `<!-- @endif -->`
 *        against the reader's walked Story Crossroads segments.
 *     3. **Accessible Custom Narrative Tags**:
 *        - `<shout>` / `<caps>` -> `.text-shout` / `.text-caps` (keeps real
 *          letters in normal sentence case so screen readers speak naturally!)
 *        - `<say as="...">...</say>` -> phonetic `aria-label` pronunciation span
 *        - `<aac>`, `<asl>`, `<sgn>`, `<pa>` -> accessible dialogue & PA cards
 *        - `<lang="xx" trans="...">` -> bilingual dialogue with optional gloss
 *        - `<led>` & `<led type="flip-dot">` -> authentic 3-part transit matrix
 *          headsigns supporting `||` alternating destination screens
 *        - `ZOË.Systems.Logs.*` -> syntax-highlighted cognitive console window
 *        - `> **From:** ...` -> clean in-universe email / letter card
 *        - `[Note to the AI: ...]` -> stripped cleanly before display
 * =============================================================================
 */

(function (globalScope) {
    'use strict';

    /**
     * Escapes `&`, `<`, `>`, `"`, and `'` so untrusted or raw text can never
     * break HTML tags or execute unwanted script tags.
     */
    function escapeHtml(raw) {
        return String(raw ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    /**
     * Strips surrounding single or double quotes from a YAML scalar and
     * unescapes `\"`, `\'`, and `\$`.
     */
    function unquoteYaml(val) {
        let s = String(val ?? '').trim();
        if (
            (s.startsWith('"') && s.endsWith('"')) ||
            (s.startsWith("'") && s.endsWith("'"))
        ) {
            s = s.slice(1, -1);
        }
        return s.replace(/\\"/g, '"').replace(/\\'/g, "'").replace(/\\\$/g, '$');
    }

    /**
     * Parses inline YAML list syntax `[a, b, c]` into an array of trimmed strings.
     */
    function parseInlineYamlList(val) {
        const s = String(val ?? '').trim();
        if (!s.startsWith('[') || !s.endsWith(']')) return null;
        const inner = s.slice(1, -1).trim();
        if (!inner) return [];
        return inner.split(',').map((item) => unquoteYaml(item)).filter(Boolean);
    }

    /**
     * Parses the `--- ... ---` YAML frontmatter block at the top of a `.md`
     * chapter file, returning `{ frontmatter, body }`.
     */
    function parseFrontmatter(rawMarkdown) {
        const normalized = String(rawMarkdown ?? '').replace(/\r\n/g, '\n');
        const fm = {
            title: '',
            date: '',
            realm_time: '',
            start_time: '',
            timezone: '',
            location: '',
            pov: '',
            theme: '',
            audio: [],
            images: [],
            imageAlts: [],
            backstage: [],
            transit: [],
            characters: [],
            imageByPath: {},
            imageAltByPath: {},
            themeByPath: {}
        };

        const match = normalized.match(/^---\s*\n([\s\S]*?)\n---\s*\n?/);
        if (!match) {
            return { frontmatter: fm, body: normalized };
        }

        const yamlLines = match[1].split('\n');
        const body = normalized.slice(match[0].length);

        let activeListKey = null;
        let activeMapKey = null;
        let activeMapSubKey = null;

        const pushToMapList = (mapObj, subKey, value) => {
            if (!subKey || !value) return;
            if (!Array.isArray(mapObj[subKey])) mapObj[subKey] = [];
            mapObj[subKey].push(value);
        };

        for (const rawLine of yamlLines) {
            const isIndented = rawLine.startsWith(' ') || rawLine.startsWith('\t');
            const trimmed = rawLine.trim();
            if (!trimmed || trimmed.startsWith('#')) continue;

            /* 2-level map entries (`image_by_path:`, `image_alt_by_path:`, `theme_by_path:`) */
            if (isIndented && activeMapKey) {
                if (trimmed.startsWith('-') && activeMapSubKey) {
                    const itemVal = unquoteYaml(trimmed.slice(1));
                    if (activeMapKey === 'image_by_path') pushToMapList(fm.imageByPath, activeMapSubKey, itemVal);
                    if (activeMapKey === 'image_alt_by_path') pushToMapList(fm.imageAltByPath, activeMapSubKey, itemVal);
                    continue;
                }
                const colonIdx = trimmed.indexOf(':');
                if (colonIdx > 0) {
                    const subK = unquoteYaml(trimmed.slice(0, colonIdx));
                    const subV = trimmed.slice(colonIdx + 1).trim();
                    if (!subV) {
                        activeMapSubKey = subK;
                    } else {
                        activeMapSubKey = null;
                        const cleanSubV = unquoteYaml(subV);
                        if (activeMapKey === 'image_by_path') pushToMapList(fm.imageByPath, subK, cleanSubV);
                        else if (activeMapKey === 'image_alt_by_path') pushToMapList(fm.imageAltByPath, subK, cleanSubV);
                        else if (activeMapKey === 'theme_by_path') fm.themeByPath[subK] = cleanSubV;
                    }
                    continue;
                }
            }

            /* 1-level YAML list items (`- "value"`) */
            if (trimmed.startsWith('-') && activeListKey) {
                const itemVal = unquoteYaml(trimmed.slice(1));
                if (!itemVal) continue;
                if (activeListKey === 'image' || activeListKey === 'images') fm.images.push(itemVal);
                else if (activeListKey === 'image_alt' || activeListKey === 'image_alts') fm.imageAlts.push(itemVal);
                else if (activeListKey === 'audio') fm.audio.push(itemVal);
                else if (activeListKey === 'backstage') fm.backstage.push(itemVal);
                else if (activeListKey === 'transit') fm.transit.push(itemVal);
                else if (activeListKey === 'characters') fm.characters.push(itemVal);
                continue;
            }

            /* Top-level `key: value` lines */
            const colonIdx = trimmed.indexOf(':');
            if (colonIdx > 0) {
                const key = trimmed.slice(0, colonIdx).trim();
                const rawVal = trimmed.slice(colonIdx + 1).trim();
                activeMapKey = null;
                activeMapSubKey = null;

                if (!rawVal) {
                    if (['image_by_path', 'image_alt_by_path', 'theme_by_path'].includes(key)) {
                        activeMapKey = key;
                        activeListKey = null;
                    } else {
                        activeListKey = key;
                    }
                    continue;
                }

                activeListKey = null;
                const inlineList = parseInlineYamlList(rawVal);
                const cleanScalar = unquoteYaml(rawVal);

                if (key === 'title') fm.title = cleanScalar;
                else if (key === 'date') fm.date = cleanScalar;
                else if (key === 'realm_time') fm.realm_time = cleanScalar;
                else if (key === 'start_time') fm.start_time = cleanScalar;
                else if (key === 'timezone') fm.timezone = cleanScalar;
                else if (key === 'location') fm.location = cleanScalar;
                else if (key === 'pov') fm.pov = cleanScalar;
                else if (key === 'theme') fm.theme = cleanScalar;
                else if (key === 'image' || key === 'images') {
                    fm.images.push(...(inlineList || [cleanScalar]));
                } else if (key === 'image_alt' || key === 'image_alts') {
                    fm.imageAlts.push(...(inlineList || [cleanScalar]));
                } else if (key === 'audio') {
                    fm.audio.push(...(inlineList || [cleanScalar]));
                } else if (key === 'backstage') {
                    fm.backstage.push(...(inlineList || [cleanScalar]));
                } else if (key === 'transit') {
                    fm.transit.push(...(inlineList || [cleanScalar]));
                } else if (key === 'characters') {
                    fm.characters.push(...(inlineList || [cleanScalar]));
                }
            }
        }

        return { frontmatter: fm, body };
    }

    /**
     * Checks whether a comma-separated Story Crossroads path expression
     * (supporting `!negated-branch` tokens) matches `activePathSet`.
     */
    function matchesPathCondition(expr, activePathSet) {
        const tokens = String(expr ?? '')
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean);
        if (!tokens.length) return false;
        for (const tok of tokens) {
            if (tok.startsWith('!')) {
                const negId = tok.slice(1).trim();
                if (negId && !activePathSet.has(negId)) return true;
            } else if (activePathSet.has(tok)) {
                return true;
            }
        }
        return false;
    }

    /**
     * Applies `image_by_path`, `image_alt_by_path`, and `theme_by_path` overrides
     * onto `frontmatter` based on the reader's walked Story Crossroads segments.
     */
    function applyPathOverrides(frontmatter, activeSegments) {
        const set = activeSegments instanceof Set
            ? activeSegments
            : new Set(Array.isArray(activeSegments) ? activeSegments : []);

        for (const [expr, imgs] of Object.entries(frontmatter.imageByPath || {})) {
            if (matchesPathCondition(expr, set) && imgs && imgs.length) {
                frontmatter.images = imgs.slice();
                if (frontmatter.imageAltByPath && frontmatter.imageAltByPath[expr]) {
                    frontmatter.imageAlts = frontmatter.imageAltByPath[expr].slice();
                }
                break;
            }
        }
        for (const [expr, th] of Object.entries(frontmatter.themeByPath || {})) {
            if (matchesPathCondition(expr, set) && th) {
                frontmatter.theme = th;
                break;
            }
        }
        return frontmatter;
    }

    /**
     * Evaluates up to 8 nested passes of `<!-- @if-path: ... -->`,
     * `<!-- @if-not-path: ... -->`, `<!-- @else -->`, and `<!-- @endif -->`.
     */
    function evaluateCrossroadsProse(markdownBody, activeSegments) {
        const set = activeSegments instanceof Set
            ? activeSegments
            : new Set(Array.isArray(activeSegments) ? activeSegments : []);
        let text = String(markdownBody ?? '');

        /* Non-greedy innermost block matcher so nested `@if-path` blocks resolve inside-out */
        const blockRe =
            /^[ \t]*<!--[ \t]*@(if-path|if-not-path):\s*([^>]+?)[ \t]*-->[ \t]*\n([\s\S]*?)(?:^[ \t]*<!--[ \t]*@else[ \t]*-->[ \t]*\n([\s\S]*?))?^[ \t]*<!--[ \t]*@endif[ \t]*-->[ \t]*\n?/gm;

        for (let pass = 0; pass < 8; pass++) {
            let changed = false;
            text = text.replace(blockRe, (_all, directive, expr, thenBranch, elseBranch) => {
                changed = true;
                if (thenBranch.includes('@if-path:') || thenBranch.includes('@if-not-path:')) {
                    return _all;
                }
                const matched = matchesPathCondition(expr, set);
                const takeThen = directive === 'if-not-path' ? !matched : matched;
                return takeThen ? (thenBranch || '') : (elseBranch || '');
            });
            if (!changed) break;
        }
        return text;
    }

    /**
     * Renders an authentic `<led>ROUTE | TOP | BOTTOM || ROUTE2 | TOP2 | BOTTOM2</led>`
     * transit destination matrix sign (supporting `type="flip-dot"`).
     */
    function renderLedSignHtml(attrsRaw, innerRaw) {
        const isFlipDot = /type\s*=\s*["']flip-dot["']/i.test(attrsRaw || '');
        const typeClass = isFlipDot ? ' led-sign--flip-dot' : '';
        const frames = String(innerRaw ?? '')
            .split('||')
            .map((f) => f.trim())
            .filter(Boolean);
        if (!frames.length) return '';

        const buildSingleFrame = (frameText, idx, total) => {
            const parts = frameText.split('|').map((p) => escapeHtml(p.trim()));
            const screenAttrs = total > 1
                ? ` data-led-screen="${idx}" class="led-sign${parts.length >= 3 ? ' led-sign--split' : (parts.length === 2 ? ' led-sign--stacked' : '')}${typeClass}${idx === 0 ? ' is-led-active' : ''}"`
                : ` class="led-sign${parts.length >= 3 ? ' led-sign--split' : (parts.length === 2 ? ' led-sign--stacked' : '')}${typeClass} is-led-active"`;

            if (parts.length >= 3) {
                return `<span${screenAttrs}><span class="led-route">${parts[0]}</span><span class="led-lines"><span class="led-line-top">${parts[1]}</span><span class="led-line-bottom">${parts[2]}</span></span></span>`;
            }
            if (parts.length === 2) {
                return `<span${screenAttrs}><span class="led-route">${parts[0]}</span><span class="led-line-single">${parts[1]}</span></span>`;
            }
            return `<span${screenAttrs}><span class="led-line-single">${parts[0]}</span></span>`;
        };

        if (frames.length === 1) {
            return buildSingleFrame(frames[0], 0, 1);
        }
        return `<span class="led-sign-group">${frames.map((f, i) => buildSingleFrame(f, i, frames.length)).join('')}</span>`;
    }

    /**
     * Compiles inline Markdown & RaggieSoft narrative tags inside a single
     * paragraph or block line. Sharing `sharedTokens` across nested calls
     * ensures inner tags like `<aac><shout>...</shout></aac>` never lose
     * stashed tokens during recursive compilation!
     */
    function compileInline(rawText, assetResolver, sharedTokens) {
        let s = String(rawText ?? '');
        const isRootCall = !Array.isArray(sharedTokens);
        const tokens = isRootCall ? [] : sharedTokens;

        /* Strip author-only `[Note to the AI: ...]` notes */
        s = s.replace(/\[Note to the AI:[^\]]*\]/gi, '');

        /* Tokenize `<led ...>...</led>` first so pipe `|` characters aren't confused with tables */
        const stash = (html) => {
            const key = `@@BCTOK_${tokens.length}@@`;
            tokens.push(html);
            return key;
        };

        s = s.replace(/<led(\s[^>]*)?>([\s\S]*?)<\/led>/gi, (_m, attrs, body) =>
            stash(renderLedSignHtml(attrs || '', body))
        );

        /* `<say as="...">...</say>` accessible pronunciation spans */
        s = s.replace(/<say\s+as=["']([^"']+)["']\s*>([\s\S]*?)<\/say>/gi, (_m, phonetic, word) =>
            stash(`<span class="say-as" role="text" aria-label="${escapeHtml(phonetic)}">${escapeHtml(word)}</span>`)
        );

        /* `<lang="xx" trans="...">...</lang>` bilingual dialogue spans */
        s = s.replace(
            /<lang(?:=|\s+code=)["']([^"']+)["'](?:\s+trans=["']([^"']*)["'])?\s*>([\s\S]*?)<\/lang>/gi,
            (_m, langCode, trans, phrase) =>
                stash(
                    `<span class="foreign-language" lang="${escapeHtml(langCode)}"${
                        trans ? ` data-translation="${escapeHtml(trans)}" title="${escapeHtml(trans)}"` : ''
                    }>${escapeHtml(phrase)}</span>`
                )
        );

        /* Inline Markdown images `![alt](url)` */
        s = s.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, (_m, alt, rawUrl) => {
            const resolved = typeof assetResolver === 'function' ? assetResolver(rawUrl.trim()) : rawUrl.trim();
            const safeAlt = escapeHtml(alt);
            return stash(
                `<figure class="bc-figure"><img src="${escapeHtml(resolved)}" alt="${safeAlt}" loading="lazy" class="bc-zoomable" />${
                    safeAlt ? `<figcaption>${safeAlt}</figcaption>` : ''
                }</figure>`
            );
        });

        /* Inline Markdown links `[label](url)` */
        s = s.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_m, label, href) =>
            stash(`<a href="${escapeHtml(href.trim())}">${compileInline(label, assetResolver, tokens)}</a>`)
        );

        /* Case-preserving `<shout>` & `<caps>` (keeps inner italics intact and never uppercases underlying characters!) */
        const customTags = [
            [/<shout>([\s\S]*?)<\/shout>/gi, (inner) => `<span class="text-shout">${compileInline(inner, assetResolver, tokens)}</span>`],
            [/<caps>([\s\S]*?)<\/caps>/gi, (inner) => `<span class="text-caps">${compileInline(inner, assetResolver, tokens)}</span>`],
            [/<aac>([\s\S]*?)<\/aac>/gi, (inner) => `<em class="aac-device">${compileInline(inner, assetResolver, tokens)}</em>`],
            [/<asl>([\s\S]*?)<\/asl>/gi, (inner) => `<span class="asl-sign">${compileInline(inner, assetResolver, tokens)}</span>`],
            [/<sgn>([\s\S]*?)<\/sgn>/gi, (inner) => `<span class="generic-sign">${compileInline(inner, assetResolver, tokens)}</span>`],
            [/<pa>([\s\S]*?)<\/pa>/gi, (inner) => `<span class="pa-announcement">${compileInline(inner, assetResolver, tokens)}</span>`]
        ];
        for (let pass = 0; pass < 3; pass++) {
            let hit = false;
            for (const [re, builder] of customTags) {
                s = s.replace(re, (_m, inner) => {
                    hit = true;
                    return stash(builder(inner));
                });
            }
            if (!hit) break;
        }

        /* Escape remaining plain text, then apply standard bold/italic emphasis */
        s = escapeHtml(s);
        s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
        s = s.replace(/\*([^*]+)\*/g, '<em>$1</em>');
        s = s.replace(/&lt;br\s*\/?&gt;/gi, '<br />');

        /* Restore stashed rich HTML tokens (running multi-pass at root so nested tokens expand completely!) */
        if (isRootCall) {
            for (let pass = 0; pass < 5 && s.includes('@@BCTOK_'); pass++) {
                s = s.replace(/@@BCTOK_(\d+)@@/g, (_m, idx) => tokens[Number(idx)] || '');
            }
        }
        return s;
    }

    /**
     * Compiles a full Markdown document (`--- frontmatter ---` + body) into
     * `{ frontmatter, html, subsections }` ready for `@raggiesoft/book-canvas`.
     */
    function compileMarkdownChapter(rawMarkdown, options = {}) {
        const activeSegments = options.activeSegments || [];
        const assetResolver = options.assetResolver || ((u) => u);

        const parsed = parseFrontmatter(rawMarkdown);
        const fm = applyPathOverrides(parsed.frontmatter, activeSegments);
        let body = evaluateCrossroadsProse(parsed.body, activeSegments);

        /* Strip residual HTML comments (`<!-- ... -->`) while keeping `@soundtrack-cue` markers */
        body = body.replace(/<!--[ \t]*@soundtrack-cue:\s*time=([^\s]+)\s+label=["']([^"']+)["'][ \t]*-->/gi, (_m, t, lbl) =>
            `\n\n[[SOUNDTRACK_CUE:${t}|${lbl}]]\n\n`
        );
        body = body.replace(/<!--[\s\S]*?-->/g, '');

        const blocks = body.split(/\n{2,}/);
        const htmlOut = [];
        const subsections = [];
        let paraIdx = 0;

        for (const rawBlock of blocks) {
            const block = rawBlock.trim();
            if (!block) continue;

            /* Scene Break (`***` or `---`) */
            if (/^(?:\*\s*\*\s*\*+|-\s*-\s*-+|_\s*_\s*_+)$/.test(block)) {
                htmlOut.push('<hr class="scene-divider" />');
                continue;
            }

            /* Headings (`##` or `###`) */
            const headingMatch = block.match(/^(#{1,3})\s+(.+)$/);
            if (headingMatch) {
                const level = Math.min(3, Math.max(2, headingMatch[1].length));
                const rawTitle = headingMatch[2].trim();
                const slug = 'sec-' + rawTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
                if (level === 2) {
                    subsections.push({ id: slug, title: rawTitle });
                }
                htmlOut.push(`<h${level} id="${escapeHtml(slug)}">${compileInline(rawTitle, assetResolver)}</h${level}>`);
                continue;
            }

            /* Soundtrack Cue Pill */
            const cueMatch = block.match(/^\[\[SOUNDTRACK_CUE:([^|]+)\|([^\]]+)\]\]$/);
            if (cueMatch) {
                htmlOut.push(
                    `<div class="bc-inline-callout-card rs-soundtrack-cue-slot"><span>Music Moment • ${escapeHtml(
                        cueMatch[2]
                    )} (${escapeHtml(cueMatch[1])})</span></div>`
                );
                continue;
            }

            /* Inline Pocket Transit Schedule Tag `[schedule:agency/route ...]` */
            const schedMatch = block.match(/^\[schedule:([^\]]+)\]$/i);
            if (schedMatch) {
                const spec = schedMatch[1].trim();
                const routeId = spec.split('|')[0].trim();
                htmlOut.push(
                    `<div class="rs-transit-inline-ticket" data-transit-spec="${escapeHtml(spec)}">
                        <div><strong>Pocket Transit Timetable</strong> • <span>${escapeHtml(routeId.toUpperCase())}</span></div>
                        <button type="button" class="bc-btn bc-btn-primary" data-bc-open-transit="${escapeHtml(spec)}">View Schedule</button>
                    </div>`
                );
                continue;
            }

            /* Zoë Wren Brooks Cognitive Kernel Console (`ZOË.Systems.Logs.*`) */
            if (/^ZO(?:Ë|E)\.Systems\.Logs\./i.test(block)) {
                const lines = block.split('\n').map((line) => {
                    const safe = escapeHtml(line)
                        .replace(/^(ZO(?:Ë|E)\.Systems\.Logs\.[A-Za-z0-9_.]+:)/, '<span class="zkl-ns">$1</span>')
                        .replace(/(\[Thread [^\]]+\])/, '<span class="zkl-thread">$1</span>')
                        .replace(/(\d{2}-\d{2}-\d{4}\s+\d{2}:\d{2}:\d{2})$/, '<span class="zkl-timestamp">$1</span>');
                    return `<div class="zoe-log-entry"><div class="zoe-log-main">${safe}</div></div>`;
                });
                htmlOut.push(
                    `<div class="zoe-kernel-log" role="region" aria-label="Zoë cognitive console log">
                        <div class="zoe-kernel-log-header">
                            <span class="zoe-kernel-log-dots" aria-hidden="true"><span class="zkl-dot zkl-dot-red"></span><span class="zkl-dot zkl-dot-amber"></span><span class="zkl-dot zkl-dot-green"></span></span>
                            <span class="zoe-kernel-log-title">ZOË.Systems.Logs</span>
                            <span class="zoe-kernel-log-win-controls" aria-hidden="true">— □ ×</span>
                        </div>
                        <div class="zoe-kernel-log-body">${lines.join('')}</div>
                    </div>`
                );
                continue;
            }

            /* Blockquote or In-Universe Corporate Email (`> **From:** ...`) */
            if (block.startsWith('>')) {
                const stripped = block
                    .split('\n')
                    .map((l) => l.replace(/^>\s?/, ''))
                    .join('\n');
                const isEmail = /^\*\*From:\*\*/i.test(stripped.trim());
                const innerParagraphs = stripped
                    .split(/\n{2,}/)
                    .map((p) => `<p>${compileInline(p.replace(/\n/g, '<br />'), assetResolver)}</p>`)
                    .join('');
                htmlOut.push(
                    isEmail
                        ? `<blockquote class="rs-email-card" aria-label="Secure Corporate Transmission">${innerParagraphs}</blockquote>`
                        : `<blockquote>${innerParagraphs}</blockquote>`
                );
                continue;
            }

            /* Standard Literary Paragraph (stamped with `data-bc-para` for exact bookmark/page resume!) */
            const currentIdx = paraIdx++;
            htmlOut.push(
                `<p data-bc-para="${currentIdx}">${compileInline(
                    block.replace(/\n/g, ' '),
                    assetResolver
                )}</p>`
            );
        }

        return {
            frontmatter: fm,
            html: htmlOut.join('\n'),
            subsections,
            paragraphCount: paraIdx
        };
    }

    globalScope.RaggieSoftBookMarkdown = {
        escapeHtml,
        parseFrontmatter,
        applyPathOverrides,
        evaluateCrossroadsProse,
        compileInline,
        compileMarkdownChapter
    };
})(typeof window !== 'undefined' ? window : globalThis);
