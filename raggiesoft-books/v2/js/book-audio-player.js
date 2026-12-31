/**
 * @license MIT
 * =============================================================================
 * FILE: raggiesoft-assets/raggiesoft-books/v2/js/book-audio-player.js
 * APP:  RaggieSoft Book Reader v0.2 — Shared `@raggiesoft/book-canvas` Core
 * =============================================================================
 * PLAIN-ENGLISH OVERVIEW FOR 100-LEVEL READERS:
 *   What is this file?
 *     Modeled directly after the warm, tactile audiobook experience in Apple
 *     Books on iOS, `BookAudioPlayer` powers BOTH:
 *       1. **Engine Room Records Chapter Soundtracks** (with synchronized
 *          3-line or 1-line sing-along timed lyrics, never shifting book pages)
 *       2. **Read-Aloud Chapter Narration** (highlighting each spoken paragraph
 *          and turning the Kindle book page automatically when narration reaches
 *          the top of the next spread!)
 *
 *   Key Human-First & Accessibility Rules Enforced Here:
 *     - **Zero Autoplay (`autoplay: false` Always)**: Audio NEVER starts on its
 *       own when opening a chapter; you always tap Play intentionally.
 *     - **15-Second Skip Back & Forward (`-15s` / `+15s`) + Speed (`0.75x–1.75x`)**:
 *       Familiar Apple Books iOS audiobook transport buttons.
 *     - **Cozy Sleep Timer (`Off` / `15 min` / `30 min` / `45 min` / `End of Chapter`)**:
 *       Gently fades audio volume down over the final 10 seconds, pauses cleanly,
 *       and drops a `"Paused by Sleep Timer"` bookmark so you never lose your spot.
 * =============================================================================
 */

(function (globalScope) {
    'use strict';

    /**
     * Parses a timed lyric text file (`WEBVTT`) into an array of
     * `{ start, end, text }` cue objects in seconds.
     */
    function parseTimedLyricCues(rawText) {
        const lines = String(rawText ?? '').replace(/\r\n/g, '\n').split('\n');
        const cues = [];
        const timeRe =
            /^(?:(\d+):)?(\d{2}):(\d{2}\.\d{1,3})\s*-->\s*(?:(\d+):)?(\d{2}):(\d{2}\.\d{1,3})/;

        const toSec = (h, m, s) =>
            (Number(h || 0) * 3600) + (Number(m || 0) * 60) + parseFloat(s || '0');

        let i = 0;
        while (i < lines.length) {
            const line = lines[i].trim();
            const m = line.match(timeRe);
            if (m) {
                const start = toSec(m[1], m[2], m[3]);
                const end = toSec(m[4], m[5], m[6]);
                i++;
                const textLines = [];
                while (i < lines.length && lines[i].trim() !== '') {
                    const clean = lines[i].trim().replace(/<[^>]+>/g, '');
                    if (clean) textLines.push(clean);
                    i++;
                }
                if (textLines.length) {
                    cues.push({ start, end, text: textLines.join(' ') });
                }
            }
            i++;
        }
        return cues;
    }

    function formatClock(seconds) {
        const s = Math.max(0, Math.floor(Number(seconds) || 0));
        const mins = Math.floor(s / 60);
        const secs = s % 60;
        return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
    }

    class BookAudioPlayer {
        /**
         * @param {Object} options
         * @param {HTMLAudioElement} options.audioEl       - Persistent `<audio>` element
         * @param {HTMLElement}      options.dockEl        - `.bc-audio-dock` container
         * @param {HTMLElement}      options.proseRootEl   - `.bc-prose` container for Read-Aloud
         * @param {Object}           options.storage       - `RaggieSoftBookStorage.shared`
         * @param {Function}         [options.onParagraphSpeak] - `(paraIndex) => void` (auto page turn)
         */
        constructor(options = {}) {
            this.audioEl = options.audioEl;
            this.dockEl = options.dockEl;
            this.proseRootEl = options.proseRootEl;
            this.storage = options.storage || (globalScope.RaggieSoftBookStorage && globalScope.RaggieSoftBookStorage.shared);
            this.onParagraphSpeak = options.onParagraphSpeak || (() => {});

            this.mode = 'soundtrack'; /* 'soundtrack' | 'readaloud' */
            this.tracks = [];
            this.trackIndex = 0;
            this.cues = [];
            this.expanded = false;
            this.singleLineLyrics = false;

            /* Read-Aloud speech synthesis state */
            this.isSpeaking = false;
            this.speakingParaIdx = 0;

            /* Cozy Sleep Timer state */
            this.sleepMode = 'off'; /* 'off' | '15' | '30' | '45' | 'chapter' */
            this.sleepDeadlineMs = 0;
            this.sleepInterval = null;
            this.chapterMeta = { bookSlug: '', title: '', url: '' };

            if (this.audioEl) {
                this.audioEl.autoplay = false;
            }
            this.renderDockSkeleton();
            this.bindAudioEvents();
        }

        renderDockSkeleton() {
            if (!this.dockEl) return;
            this.dockEl.innerHTML = `
                <div class="bc-audio-expanded" id="bc-audio-sheet" hidden>
                    <div class="bc-teleprompter" id="bc-teleprompter" aria-live="polite">
                        <div class="bc-lyric-prev" id="bc-lyric-prev"></div>
                        <div class="bc-lyric-active" id="bc-lyric-active">Tap Play to listen while you read</div>
                        <div class="bc-lyric-next" id="bc-lyric-next"></div>
                    </div>
                    <div style="max-width:760px;margin:0 auto;display:flex;flex-direction:column;gap:0.65rem;">
                        <div style="display:flex;align-items:center;gap:0.65rem;">
                            <span id="bc-audio-cur" style="font-size:0.78rem;color:var(--rs-text-muted);min-width:38px;">0:00</span>
                            <input type="range" id="bc-audio-scrub" min="0" max="100" step="0.2" value="0" style="flex:1;accent-color:var(--rs-primary);" aria-label="Playback position" />
                            <span id="bc-audio-dur" style="font-size:0.78rem;color:var(--rs-text-muted);min-width:38px;text-align:right;">0:00</span>
                        </div>
                        <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:0.5rem;">
                            <div style="display:flex;align-items:center;gap:0.45rem;flex-wrap:wrap;">
                                <label style="font-size:0.78rem;color:var(--rs-text-muted);" for="bc-audio-speed">Pace</label>
                                <select id="bc-audio-speed" class="bc-select" style="min-height:32px;padding:0.2rem 0.5rem;font-size:0.8rem;">
                                    <option value="0.75">0.75x</option>
                                    <option value="0.9">0.9x</option>
                                    <option value="1" selected>1.0x</option>
                                    <option value="1.15">1.15x</option>
                                    <option value="1.3">1.3x</option>
                                    <option value="1.5">1.5x</option>
                                    <option value="1.75">1.75x</option>
                                </select>
                                <label style="font-size:0.78rem;color:var(--rs-text-muted);" for="bc-audio-sleep">Sleep Timer</label>
                                <select id="bc-audio-sleep" class="bc-select" style="min-height:32px;padding:0.2rem 0.5rem;font-size:0.8rem;">
                                    <option value="off">Off</option>
                                    <option value="15">15 minutes</option>
                                    <option value="30">30 minutes</option>
                                    <option value="45">45 minutes</option>
                                    <option value="chapter">End of Chapter</option>
                                </select>
                            </div>
                            <div style="display:flex;align-items:center;gap:0.4rem;">
                                <button type="button" class="bc-btn" id="bc-lyric-toggle" style="min-height:32px;font-size:0.78rem;">3-Line Lyrics</button>
                                <button type="button" class="bc-btn" id="bc-readaloud-switch" style="min-height:32px;font-size:0.78rem;">Read Aloud</button>
                            </div>
                        </div>
                    </div>
                </div>
                <div class="bc-audio-mini">
                    <div class="bc-audio-meta" id="bc-audio-expand-hit" role="button" tabindex="0" aria-expanded="false" aria-controls="bc-audio-sheet">
                        <img id="bc-audio-cover" class="bc-audio-thumb" src="" alt="" hidden />
                        <div class="bc-audio-titles">
                            <div class="bc-audio-title" id="bc-audio-title">Chapter Audio</div>
                            <div class="bc-audio-sub" id="bc-audio-sub">Tap to expand player &amp; sleep timer</div>
                        </div>
                    </div>
                    <div class="bc-audio-controls">
                        <button type="button" class="bc-btn bc-btn-ghost" id="bc-skip-back" title="Back 15 seconds" aria-label="Skip back 15 seconds">-15s</button>
                        <button type="button" class="bc-btn bc-btn-primary" id="bc-play-btn" aria-label="Play or pause">Play</button>
                        <button type="button" class="bc-btn bc-btn-ghost" id="bc-skip-fwd" title="Forward 15 seconds" aria-label="Skip forward 15 seconds">+15s</button>
                        <button type="button" class="bc-btn bc-btn-ghost" id="bc-expand-btn" aria-label="Show or hide full audio controls">▲</button>
                    </div>
                </div>
            `;
        }

        bindAudioEvents() {
            if (!this.dockEl) return;

            const toggleSheet = () => {
                this.expanded = !this.expanded;
                const sheet = this.dockEl.querySelector('#bc-audio-sheet');
                const hit = this.dockEl.querySelector('#bc-audio-expand-hit');
                const arrow = this.dockEl.querySelector('#bc-expand-btn');
                if (sheet) sheet.hidden = !this.expanded;
                if (hit) hit.setAttribute('aria-expanded', this.expanded ? 'true' : 'false');
                if (arrow) arrow.textContent = this.expanded ? '▼' : '▲';
            };

            this.dockEl.querySelector('#bc-audio-expand-hit').addEventListener('click', toggleSheet);
            this.dockEl.querySelector('#bc-expand-btn').addEventListener('click', toggleSheet);

            this.dockEl.querySelector('#bc-play-btn').addEventListener('click', () => {
                if (this.mode === 'readaloud') {
                    if (this.isSpeaking) this.pauseReadAloud();
                    else this.startReadAloud(this.speakingParaIdx);
                } else if (this.audioEl) {
                    if (this.audioEl.paused) this.audioEl.play().catch(() => {});
                    else this.audioEl.pause();
                }
            });

            this.dockEl.querySelector('#bc-skip-back').addEventListener('click', () => {
                if (this.mode === 'readaloud') {
                    this.startReadAloud(Math.max(0, this.speakingParaIdx - 1));
                } else if (this.audioEl) {
                    this.audioEl.currentTime = Math.max(0, (this.audioEl.currentTime || 0) - 15);
                }
            });

            this.dockEl.querySelector('#bc-skip-fwd').addEventListener('click', () => {
                if (this.mode === 'readaloud') {
                    this.startReadAloud(this.speakingParaIdx + 1);
                } else if (this.audioEl) {
                    this.audioEl.currentTime = Math.min(
                        this.audioEl.duration || 0,
                        (this.audioEl.currentTime || 0) + 15
                    );
                }
            });

            this.dockEl.querySelector('#bc-audio-scrub').addEventListener('input', (ev) => {
                if (this.audioEl && this.audioEl.duration) {
                    this.audioEl.currentTime = (Number(ev.target.value) / 100) * this.audioEl.duration;
                }
            });

            this.dockEl.querySelector('#bc-audio-speed').addEventListener('change', (ev) => {
                const rate = Number(ev.target.value) || 1.0;
                if (this.audioEl) this.audioEl.playbackRate = rate;
                if (this.storage) this.storage.savePreferences({ readAloudRate: rate });
            });

            this.dockEl.querySelector('#bc-audio-sleep').addEventListener('change', (ev) => {
                this.configureSleepTimer(ev.target.value);
            });

            this.dockEl.querySelector('#bc-lyric-toggle').addEventListener('click', (ev) => {
                this.singleLineLyrics = !this.singleLineLyrics;
                ev.target.textContent = this.singleLineLyrics ? '1-Line Lyrics' : '3-Line Lyrics';
                this.updateTeleprompter();
            });

            this.dockEl.querySelector('#bc-readaloud-switch').addEventListener('click', () => {
                if (this.mode === 'readaloud') {
                    this.pauseReadAloud();
                    if (this.tracks.length) {
                        this.mode = 'soundtrack';
                        this.refreshMiniMetadata();
                    }
                } else {
                    if (this.audioEl && !this.audioEl.paused) this.audioEl.pause();
                    this.mode = 'readaloud';
                    this.startReadAloud(0);
                }
            });

            if (this.audioEl) {
                this.audioEl.addEventListener('play', () => this.syncPlayButtonLabel());
                this.audioEl.addEventListener('pause', () => this.syncPlayButtonLabel());
                this.audioEl.addEventListener('timeupdate', () => {
                    const dur = this.audioEl.duration || 0;
                    const cur = this.audioEl.currentTime || 0;
                    const scrub = this.dockEl.querySelector('#bc-audio-scrub');
                    const curEl = this.dockEl.querySelector('#bc-audio-cur');
                    const durEl = this.dockEl.querySelector('#bc-audio-dur');
                    if (scrub && dur > 0) scrub.value = String((cur / dur) * 100);
                    if (curEl) curEl.textContent = formatClock(cur);
                    if (durEl) durEl.textContent = formatClock(dur);
                    this.updateTeleprompter();
                });
                this.audioEl.addEventListener('ended', () => {
                    if (this.sleepMode === 'chapter') {
                        this.completeSleepTimer();
                    } else if (this.trackIndex + 1 < this.tracks.length) {
                        this.loadSoundtrackIndex(this.trackIndex + 1, true);
                    }
                });
            }
        }

        /**
         * Configures chapter soundtracks (`autoplay: false` strictly enforced!).
         */
        setChapterTracks(tracks, chapterMeta = {}) {
            this.chapterMeta = chapterMeta;
            this.tracks = Array.isArray(tracks) ? tracks : [];
            this.trackIndex = 0;
            this.cues = [];

            if (!this.dockEl) return;
            if (!this.tracks.length) {
                if (!this.isSpeaking) {
                    this.dockEl.hidden = true;
                }
                return;
            }

            this.mode = 'soundtrack';
            this.dockEl.hidden = false;
            this.loadSoundtrackIndex(0, false);
        }

        async loadSoundtrackIndex(idx, playAfterLoad = false) {
            const track = this.tracks[idx];
            if (!track || !this.audioEl) return;
            this.trackIndex = idx;
            this.cues = [];

            if (this.audioEl.src !== track.audioUrl) {
                this.audioEl.src = track.audioUrl;
                this.audioEl.volume = 1.0;
            }
            this.refreshMiniMetadata();

            if (track.lyricUrl) {
                try {
                    const res = await fetch(track.lyricUrl);
                    if (res.ok) {
                        const raw = await res.text();
                        this.cues = parseTimedLyricCues(raw);
                    }
                } catch (_err) {}
            }
            this.updateTeleprompter();

            if (playAfterLoad) {
                this.audioEl.play().catch(() => {});
            }
        }

        refreshMiniMetadata() {
            if (!this.dockEl) return;
            const titleEl = this.dockEl.querySelector('#bc-audio-title');
            const subEl = this.dockEl.querySelector('#bc-audio-sub');
            const coverEl = this.dockEl.querySelector('#bc-audio-cover');

            if (this.mode === 'readaloud') {
                if (titleEl) titleEl.textContent = `Read Aloud • ${this.chapterMeta.title || 'Current Chapter'}`;
                if (subEl) subEl.textContent = `Paragraph ${this.speakingParaIdx + 1}`;
                if (coverEl) coverEl.hidden = true;
            } else {
                const track = this.tracks[this.trackIndex] || {};
                if (titleEl) titleEl.textContent = track.title || 'Chapter Soundtrack';
                if (subEl) subEl.textContent = track.artist || 'Engine Room Records';
                if (coverEl) {
                    if (track.coverUrl) {
                        coverEl.src = track.coverUrl;
                        coverEl.hidden = false;
                    } else {
                        coverEl.hidden = true;
                    }
                }
            }
            this.syncPlayButtonLabel();
        }

        syncPlayButtonLabel() {
            if (!this.dockEl) return;
            const btn = this.dockEl.querySelector('#bc-play-btn');
            if (!btn) return;
            const active =
                this.mode === 'readaloud'
                    ? this.isSpeaking
                    : Boolean(this.audioEl && !this.audioEl.paused);
            btn.textContent = active ? 'Pause' : 'Play';
        }

        /**
         * Updates the steady-height 3-Line Sing-Along Lyric Teleprompter
         * (`previous line / active line / upcoming line`).
         */
        updateTeleprompter() {
            if (!this.dockEl) return;
            const prevEl = this.dockEl.querySelector('#bc-lyric-prev');
            const actEl = this.dockEl.querySelector('#bc-lyric-active');
            const nextEl = this.dockEl.querySelector('#bc-lyric-next');
            if (!actEl) return;

            if (!this.cues.length || !this.audioEl) {
                if (prevEl) prevEl.textContent = '';
                actEl.textContent =
                    this.mode === 'readaloud'
                        ? 'Read-Aloud narration highlights each paragraph on the page'
                        : 'Chapter soundtrack ready — tap Play anytime';
                if (nextEl) nextEl.textContent = '';
                return;
            }

            const t = this.audioEl.currentTime || 0;
            let activeIdx = -1;
            for (let i = 0; i < this.cues.length; i++) {
                if (t >= this.cues[i].start && t <= this.cues[i].end + 1.8) {
                    activeIdx = i;
                }
            }

            if (activeIdx === -1) {
                const upcoming = this.cues.findIndex((c) => c.start > t);
                if (prevEl) prevEl.textContent = '';
                actEl.textContent = '♪   ♪   ♪';
                if (nextEl) {
                    nextEl.textContent =
                        !this.singleLineLyrics && upcoming >= 0 ? this.cues[upcoming].text : '';
                }
                return;
            }

            if (prevEl) {
                prevEl.textContent =
                    !this.singleLineLyrics && activeIdx > 0 ? this.cues[activeIdx - 1].text : '';
            }
            actEl.textContent = this.cues[activeIdx].text;
            if (nextEl) {
                nextEl.textContent =
                    !this.singleLineLyrics && activeIdx + 1 < this.cues.length
                        ? this.cues[activeIdx + 1].text
                        : '';
            }
        }

        /* =====================================================================
           READ-ALOUD SPEECH SYNTHESIS WITH AUTOMATIC KINDLE PAGE TURNS
           ===================================================================== */

        startReadAloud(fromParaIdx = 0) {
            if (!globalScope.speechSynthesis || !this.proseRootEl) return;
            globalScope.speechSynthesis.cancel();

            const paras = Array.from(this.proseRootEl.querySelectorAll('[data-bc-para]'));
            if (!paras.length) return;

            this.mode = 'readaloud';
            this.isSpeaking = true;
            this.speakingParaIdx = Math.max(0, Math.min(paras.length - 1, fromParaIdx));
            if (this.dockEl) this.dockEl.hidden = false;

            paras.forEach((p) => p.classList.remove('is-speaking'));
            const targetEl = paras[this.speakingParaIdx];
            targetEl.classList.add('is-speaking');
            const realParaNum = Number(targetEl.getAttribute('data-bc-para')) || 0;
            this.onParagraphSpeak(realParaNum);
            this.refreshMiniMetadata();

            const utter = new SpeechSynthesisUtterance(targetEl.textContent || '');
            const prefs = this.storage ? this.storage.getPreferences() : { readAloudRate: 1.0 };
            utter.rate = Number(prefs.readAloudRate) || 1.0;

            utter.onend = () => {
                if (!this.isSpeaking) return;
                if (this.speakingParaIdx + 1 < paras.length) {
                    this.startReadAloud(this.speakingParaIdx + 1);
                } else {
                    if (this.sleepMode === 'chapter') this.completeSleepTimer();
                    this.pauseReadAloud();
                }
            };
            globalScope.speechSynthesis.speak(utter);
        }

        pauseReadAloud() {
            this.isSpeaking = false;
            if (globalScope.speechSynthesis) globalScope.speechSynthesis.cancel();
            if (this.proseRootEl) {
                this.proseRootEl
                    .querySelectorAll('.is-speaking')
                    .forEach((p) => p.classList.remove('is-speaking'));
            }
            this.syncPlayButtonLabel();
        }

        /* =====================================================================
           COZY SLEEP TIMER (10-SECOND GENTLE VOLUME FADE + BOOKMARK)
           ===================================================================== */

        configureSleepTimer(mode) {
            this.sleepMode = mode || 'off';
            if (this.sleepInterval) {
                clearInterval(this.sleepInterval);
                this.sleepInterval = null;
            }
            if (this.audioEl) this.audioEl.volume = 1.0;

            if (this.sleepMode === 'off' || this.sleepMode === 'chapter') return;

            const mins = Number(this.sleepMode) || 15;
            this.sleepDeadlineMs = Date.now() + mins * 60 * 1000;
            this.sleepInterval = setInterval(() => {
                const remainingMs = this.sleepDeadlineMs - Date.now();
                if (remainingMs <= 0) {
                    this.completeSleepTimer();
                } else if (remainingMs <= 10000 && this.audioEl) {
                    /* Gentle 10-second fade out so a sudden silence never startles a sleeping listener */
                    this.audioEl.volume = Math.max(0.05, remainingMs / 10000);
                }
            }, 500);
        }

        completeSleepTimer() {
            if (this.sleepInterval) {
                clearInterval(this.sleepInterval);
                this.sleepInterval = null;
            }
            if (this.audioEl) {
                this.audioEl.pause();
                this.audioEl.volume = 1.0;
            }
            this.pauseReadAloud();
            this.sleepMode = 'off';

            if (this.storage && this.chapterMeta.bookSlug) {
                this.storage.addBookmark({
                    bookSlug: this.chapterMeta.bookSlug,
                    title: `${this.chapterMeta.title || 'Chapter'} (Paused by Sleep Timer)`,
                    url: this.chapterMeta.url || globalScope.location.pathname,
                    paragraphIndex: this.speakingParaIdx
                });
            }
        }
    }

    globalScope.RaggieSoftBookAudio = {
        parseTimedLyricCues,
        formatClock,
        BookAudioPlayer
    };
})(typeof window !== 'undefined' ? window : globalThis);
