/**
 * ============================================================================
 * READ-ALONG TEACHING OVERVIEW: reader.js (RaggieSoft Book Reader Controller)
 * Hosted at: https://assets.raggiesoft.com/raggiesoft-books/js/reader.js
 * ============================================================================
 * WHAT THIS FILE IS:
 *   The client-side JavaScript brain of RaggieSoft Book Reader ("Oliver"),
 *   powering reading typography customization, Light/Dark/Sepia/Narrative
 *   themes, synchronized chapter soundtracks, bookmarks, resume-reading progress,
 *   offline Service Worker book caching, Backstage dossiers, Story Arc playlists,
 *   bilingual inline `<lang>` translation toggles, and RaggieSoft Story Crossroads
 *   interactive branching narratives—100% in the browser with zero user tracking
 *   or server-side login accounts!
 *
 * WHICH WEBSITES LOAD IT:
 *   Loaded on `https://books.raggiesoft.com` alongside `reader.css` and
 *   `stardust-spa.min.js` (which dispatches `stardust:loaded` on soft SPA navigations).
 *
 * WHAT INPUTS IT CONSUMES:
 *   1. `localStorage` keys:
 *      - `'reader-settings'` (JSON: `theme`, `customThemeEnabled`, `fontSize`,
 *        `width`, `fontFamily`, `autoPlayAudio`, `showOfflineCta`, `translationMode`)
 *      - `'rs-line-height'` (e.g. `'1.8'`)
 *      - `'rs-bookmarks'` (JSON array of saved chapter URLs & titles)
 *      - `'rs-last-read'` & `'rs-last-read-title'` (last visited story chapter route)
 *      - `'rs-hidden-books'` (JSON array of hidden series slugs)
 *      - `'rs-wizard-completed'` (boolean string `'true'` after first-run wizard)
 *      - `'rs-story-choices-<bookSlug>'` + `rs_cx_<bookSlug>` HTTP cookie (Story Crossroads routes)
 *   2. SSR HTML attributes (`#narrative-audio-element`, `[data-hero-carousel]`,
 *      `meta[name="stardust-narrative-theme"]`, `[data-story-path]`, `[data-backstage-slug]`).
 *   3. Lifecycle events (`DOMContentLoaded` and `stardust:loaded`).
 *
 * WHAT VISIBLE UI & STATE IT PRODUCES:
 *   - Live CSS variable updates (`--rs-font-size`, `--rs-line-height`, `--rs-font-family`)
 *     and `<body>` theme classes (`theme-light`, `theme-dark`, `theme-sepia`, `narrative-theme-*`).
 *   - Continuous WebKit/iOS-safe soundtrack playback on `<audio id="stardust-bgm">`
 *     with OS Lock Screen / AirPods `navigator.mediaSession` controls & Markdown lyrics modal.
 *   - Capture-phase cookie + `localStorage` persistence for Story Crossroads choices.
 *   - Offline book prefetching & Cache Storage API (`caches.open` / `cache.delete`) management.
 *
 * 100-LEVEL JAVASCRIPT CONCEPTS TAUGHT IN THIS FILE:
 *   - `AbortController` (`{ signal: audioSignal }`): Tearing down old SPA event listeners cleanly!
 *   - Negative-Safe Modulo Arithmetic (`((idx % count) + count) % count`) for circular wrap-around.
 *   - `localStorage` Non-Destructive Merging (`Object.assign({}, existing, updated)`).
 *   - Capture Phase (`useCapture = true`) vs Bubble Phase (`false`) in DOM click routing.
 *   - Browser Web APIs: `Intl.DateTimeFormat`, `MediaMetadata`, `Fullscreen`, `Clipboard`, `CacheStorage`.
 * ============================================================================
 */
function initOceanViewReader() {

    // ========================================================================
    // 0. CLIENT OPERATING SYSTEM RESOLVER (`html[data-os="..."]`)
    // ========================================================================
    // Detects the reader's OS (`macos`, `windows`, `linux`, `ios`, `android`)
    //—or honors `?preview_os=windows` for QA testing—and writes `data-os="..."`
    // onto `<html>`. That lets CSS render OS-authentic window titlebars (like
    // Zoë's `ZOË.Systems.Logs` diagnostic panes) AND apply Dynamic Island top
    // padding specifically on `html[data-os="ios"]`!
    // Notice the iPadOS trick: modern iPads report `"Macintosh"` in `userAgent`
    // to request desktop websites, so checking `navigator.maxTouchPoints > 1`
    // distinguishes a touchscreen iPad from a non-touch MacBook/iMac!
    try {
        const params = new URLSearchParams(window.location.search);
        const previewOs = (params.get('preview_os') || '').toLowerCase();
        const validOs = ['macos', 'windows', 'linux', 'ios', 'android'];
        let resolvedOs = '';
        if (validOs.includes(previewOs)) {
            resolvedOs = previewOs;
        } else {
            const ua = (navigator.userAgent || '').toLowerCase();
            const plat = ((navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || '').toLowerCase();
            const isIpadOs = (plat.includes('mac') || ua.includes('macintosh')) && navigator.maxTouchPoints && navigator.maxTouchPoints > 1;
            if (isIpadOs || /iphone|ipad|ipod/.test(ua) || plat.includes('ios')) {
                resolvedOs = 'ios';
            } else if (ua.includes('android') || plat.includes('android')) {
                resolvedOs = 'android';
            } else if (plat.includes('win') || ua.includes('windows')) {
                resolvedOs = 'windows';
            } else if (plat.includes('linux') || ua.includes('linux') || ua.includes('cros')) {
                resolvedOs = 'linux';
            } else {
                resolvedOs = 'macos';
            }
        }
        document.documentElement.setAttribute('data-os', resolvedOs);
    } catch (e) {}

    // ========================================================================
    // 1. OFF-CANVAS MOBILE SIDEBAR DRAWER MANAGEMENT
    // ========================================================================
    // On screens `< 992px`, `#stardust-sidebar` is parked off-screen via CSS
    // `transform: translateX(-100%)`. Clicking either `#stardust-sidebar-toggle`
    // ("Menu") or the dark `#reader-sidebar-backdrop` scrim toggles `.open`.
    const sidebar = document.getElementById('stardust-sidebar');
    const toggleBtn = document.getElementById('stardust-sidebar-toggle');
    const backdrop = document.getElementById('reader-sidebar-backdrop');

    function toggleSidebar() {
        if (sidebar && sidebar.classList.contains('open')) {
            sidebar.classList.remove('open');
            if (backdrop) backdrop.style.display = 'none';
        } else if (sidebar) {
            sidebar.classList.add('open');
            if (backdrop) backdrop.style.display = 'block';
        }
    }

    if (toggleBtn) {
        toggleBtn.addEventListener('click', toggleSidebar);
    }
    if (backdrop) {
        backdrop.addEventListener('click', toggleSidebar);
    }


    // ========================================================================
    // 2. IN-UNIVERSE DATETIME & REALM CLOCK FORMATTING
    // ========================================================================
    // Why format dates in JS with `Intl.DateTimeFormat(undefined, options)`?
    // Passing `undefined` as the 1st argument uses the reader's own browser
    // language/clock preference (12-hour `7:00 PM` in the US vs 24-hour `19:00`
    // in Europe), while `options.timeZone = iana` (e.g. `'America/New_York'` or
    // `'America/Los_Angeles'`) locks the clock to the CHARACTER'S city timezone
    // so a 9:00 AM Blacksburg scene still reads 9:00 AM EDT everywhere on Earth!
    const dtEl = document.getElementById('story-datetime-display');
    if (dtEl) {
        const iso = dtEl.getAttribute('data-iso');
        if (iso) {
            try {
                const d = new Date(iso);
                const iana = dtEl.getAttribute('data-iana');
                const options = { 
                    weekday: 'short', year: 'numeric', month: 'short', day: 'numeric', 
                    hour: 'numeric', minute: '2-digit', timeZoneName: 'short' 
                };
                if (iana) {
                    options.timeZone = iana;
                }
                const formatter = new Intl.DateTimeFormat(undefined, options);
                const txt = dtEl.querySelector('.dt-text');
                if(txt) txt.textContent = formatter.format(d);
            } catch(e) {}
        }
    }

    // Standalone clock formatter for fantasy/sci-fi scenes (`#story-time-only-display`)
    // that have a `23:42` clock time without an Earth Gregorian calendar date.
    const timeOnlyEl = document.getElementById('story-time-only-display');
    if (timeOnlyEl) {
        const rawStart = timeOnlyEl.getAttribute('data-time-only');
        const rawEnd = timeOnlyEl.getAttribute('data-end-time-only');
        if (rawStart && rawStart.includes(':')) {
            try {
                const formatLocalClock = (hhmm) => {
                    const [h, m] = hhmm.split(':').map(Number);
                    if (isNaN(h) || isNaN(m)) return hhmm;
                    const localDate = new Date(2000, 0, 1, h, m, 0);
                    return new Intl.DateTimeFormat(undefined, {
                        hour: 'numeric',
                        minute: '2-digit'
                    }).format(localDate);
                };
                let formattedClock = formatLocalClock(rawStart);
                if (rawEnd && rawEnd.includes(':')) {
                    formattedClock += ' \u2013 ' + formatLocalClock(rawEnd);
                }
                const txt = timeOnlyEl.querySelector('.dt-text');
                if (txt) txt.textContent = formattedClock;
            } catch (e) {}
        }
    }


    // ========================================================================
    // 2B. SCENE HERO IMAGE CAROUSEL CONTROLLER (`[data-hero-carousel]`)
    // ========================================================================
    // Powers multi-illustration 16:9 chapter header plates with 4 input modes:
    //   1. Previous / Next arrow buttons (`[data-hero-prev]`, `[data-hero-next]`)
    //   2. Pagination indicator dots (`[data-hero-dot]`)
    //   3. Keyboard `ArrowLeft` / `ArrowRight` when focused (`e.stopPropagation()`
    //      prevents Section 9's global ArrowLeft/ArrowRight chapter jumper from firing!)
    //   4. Touch swipe gestures (`Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)`
    //      requires at least a 40px horizontal swipe that is more horizontal than vertical,
    //      so normal vertical reading scrolls never flip slides by accident!).
    const heroCarousels = document.querySelectorAll('[data-hero-carousel]');
    heroCarousels.forEach((carousel) => {
        if (carousel.dataset.carouselBound === 'true') return;
        carousel.dataset.carouselBound = 'true';

        const slides = Array.from(carousel.querySelectorAll('[data-hero-slide]'));
        const dots = Array.from(carousel.querySelectorAll('[data-hero-dot]'));
        const prevBtn = carousel.querySelector('[data-hero-prev]');
        const nextBtn = carousel.querySelector('[data-hero-next]');
        const counterEl = carousel.querySelector('[data-hero-counter]');
        if (slides.length <= 1) return;

        let activeIndex = 0;

        /* 100-Level Math Tip — Negative-Safe Wrap-Around:
         * In JavaScript, `-1 % 3` evaluates to `-1` (NOT `2`!).
         * Writing `((nextIdx % total) + total) % total` turns `-1` into `(-1 + 3) % 3 = 2`,
         * wrapping cleanly in BOTH directions! */
        const showSlide = (nextIdx) => {
            const total = slides.length;
            activeIndex = ((nextIdx % total) + total) % total;

            slides.forEach((slide, idx) => {
                const isActive = idx === activeIndex;
                slide.classList.toggle('is-active', isActive);
                slide.setAttribute('aria-hidden', isActive ? 'false' : 'true');
            });

            dots.forEach((dot, idx) => {
                const isActive = idx === activeIndex;
                dot.classList.toggle('is-active', isActive);
                dot.setAttribute('aria-selected', isActive ? 'true' : 'false');
            });

            if (counterEl) {
                counterEl.textContent = (activeIndex + 1) + ' / ' + total;
            }
        };

        if (prevBtn && !prevBtn.hasAttribute('onclick')) {
            prevBtn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                showSlide(activeIndex - 1);
            });
        }

        if (nextBtn && !nextBtn.hasAttribute('onclick')) {
            nextBtn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                showSlide(activeIndex + 1);
            });
        }

        dots.forEach((dot, idx) => {
            if (!dot.hasAttribute('onclick')) {
                dot.addEventListener('click', (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    showSlide(idx);
                });
            }
        });

        if (carousel.dataset.heroKeySwipeBound !== 'true') {
            carousel.dataset.heroKeySwipeBound = 'true';
            carousel.addEventListener('keydown', (e) => {
                if (e.key === 'ArrowLeft') {
                    e.preventDefault();
                    e.stopPropagation();
                    showSlide(activeIndex - 1);
                } else if (e.key === 'ArrowRight') {
                    e.preventDefault();
                    e.stopPropagation();
                    showSlide(activeIndex + 1);
                }
            });

            // Touch swipe support for mobile/tablet readers
            let touchStartX = null;
            let touchStartY = null;
            carousel.addEventListener('touchstart', (e) => {
                if (e.touches && e.touches.length === 1) {
                    touchStartX = e.touches[0].clientX;
                    touchStartY = e.touches[0].clientY;
                }
            }, { passive: true });

            carousel.addEventListener('touchend', (e) => {
                if (touchStartX === null || touchStartY === null) return;
                if (e.changedTouches && e.changedTouches.length === 1) {
                    const dx = e.changedTouches[0].clientX - touchStartX;
                    const dy = e.changedTouches[0].clientY - touchStartY;
                    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
                        if (dx < 0) {
                            showSlide(activeIndex + 1);
                        } else {
                            showSlide(activeIndex - 1);
                        }
                    }
                }
                touchStartX = null;
                touchStartY = null;
            }, { passive: true });
        }
    });


    // ========================================================================
    // 3. PERSISTENT SOUNDTRACK AUDIO ENGINE & MEDIASESSION CONTROLLER
    // ========================================================================
    // Two Key 100-Level Engineering Patterns Here:
    //   1. Persistent `<audio id="stardust-bgm">` Outside `#stardust-app`:
    //      In Safari / iOS WebKit, `<audio>` tags parsed inside `DOMParser` have
    //      no hardware audio pipeline—AND if two consecutive chapters share the
    //      same background album/song, keeping ONE live `<audio id="stardust-bgm">`
    //      outside the swapped SPA wrapper lets the song keep playing seamlessly
    //      across Part 1 -> Part 2 transitions without restarting at 0:00!
    //   2. `AbortController` (`window.__rsAudioController`):
    //      Because `liveAudio` persists across SPA page swaps while the UI buttons
    //      (`scrubber`, `playIcon`) get replaced on every chapter change, attaching
    //      `liveAudio.addEventListener('timeupdate', ..., { signal: audioSignal })`
    //      lets us call `window.__rsAudioController.abort()` at the top of the next
    //      navigation to detach ALL previous chapter listeners in one clean line!
    if (window.__rsAudioController && typeof window.__rsAudioController.abort === 'function') {
        window.__rsAudioController.abort();
    }
    const audioAbortController = new AbortController();
    window.__rsAudioController = audioAbortController;
    const audioSignal = audioAbortController.signal;

    let liveAudio = document.getElementById('stardust-bgm');
    if (!liveAudio) {
        liveAudio = window.document.createElement('audio');
        liveAudio.id = 'stardust-bgm';
        liveAudio.preload = 'none';
        if (document.body) {
            document.body.insertBefore(liveAudio, document.body.firstChild);
        }
    }

    const metaEl = document.getElementById('narrative-audio-element');
    const loopBtn = document.getElementById('narrative-audio-loop-toggle');
    const lyricsBtn = document.getElementById('narrative-audio-lyrics-toggle');
    const lyricsDialog = document.getElementById('narrative-lyrics-dialog');
    const lyricsTitle = document.getElementById('narrative-lyrics-title');
    const lyricsContent = document.getElementById('narrative-lyrics-content');
    const playToggleBtn = document.getElementById('narrative-audio-play-toggle');
    const playIcon = document.getElementById('narrative-audio-play-icon');
    const prevBtn = document.getElementById('narrative-audio-prev');
    const nextBtn = document.getElementById('narrative-audio-next');
    const queueToggleBtn = document.getElementById('narrative-audio-queue-toggle');
    const queueDrawer = document.getElementById('narrative-audio-queue-drawer');
    const queuePosEl = document.getElementById('narrative-audio-queue-pos');
    const scrubber = document.getElementById('narrative-audio-scrubber');
    const currentTimeDisplay = document.getElementById('narrative-audio-current');
    const durationDisplay = document.getElementById('narrative-audio-duration');

    // Parse multi-track / album / playlist queue if present
    let audioQueue = [];
    let activeQueueIndex = 0;
    let queueMode = 'single';
    let repeatMode = 'one';
    let initialAudioUrl = '';

    if (metaEl) {
        initialAudioUrl = metaEl.getAttribute('data-audio-src') || metaEl.getAttribute('src') || '';
        // Strip any legacy `src` attribute off the SSR carrier so WebKit never spins up a competing pipeline
        if (metaEl.hasAttribute('src')) {
            metaEl.removeAttribute('src');
        }
        queueMode = metaEl.getAttribute('data-queue-mode') || 'single';
        try {
            const rawQueue = metaEl.getAttribute('data-queue');
            if (rawQueue) {
                const parsedQueue = JSON.parse(rawQueue);
                if (Array.isArray(parsedQueue)) {
                    audioQueue = parsedQueue;
                }
            }
        } catch (err) {
            console.warn('Unable to parse narrative audio queue JSON:', err);
        }
        if (!initialAudioUrl && audioQueue.length > 0 && audioQueue[0] && audioQueue[0].audioUrl) {
            initialAudioUrl = audioQueue[0].audioUrl;
        }
        repeatMode = metaEl.getAttribute('data-repeat-mode') || (audioQueue.length > 1 ? 'all' : 'one');
        activeQueueIndex = parseInt(metaEl.getAttribute('data-active-index') || '0', 10) || 0;
    } else {
        // Navigating to a page with no chapter audio player (e.g., Home, TOC, Library):
        // cleanly pause the persistent player so music never plays without visible controls.
        if (liveAudio && !liveAudio.paused) {
            liveAudio.pause();
        }
    }

    // Resolves the canonical MP3 stream URL for the currently selected queue item
    function getActiveTrackAudioUrl() {
        if (audioQueue.length > 0 && audioQueue[activeQueueIndex] && audioQueue[activeQueueIndex].audioUrl) {
            return audioQueue[activeQueueIndex].audioUrl;
        }
        return (metaEl && metaEl.getAttribute('data-audio-src')) || initialAudioUrl || '';
    }

    // Synchronize persistent liveAudio element when entering a chapter with an audio player:
    // - If liveAudio is already playing/loaded on one of this chapter's queue tracks, preserve seamless playback!
    // - Otherwise, pause any previous chapter's song cleanly and keep preload="none" until the reader presses Play.
    if (metaEl && liveAudio) {
        const currentLoadedUrl = liveAudio.currentSrc || liveAudio.getAttribute('src') || '';
        let matchingIdx = -1;
        if (currentLoadedUrl) {
            if (audioQueue.length > 0) {
                matchingIdx = audioQueue.findIndex(t => t && t.audioUrl === currentLoadedUrl);
            } else if (initialAudioUrl && currentLoadedUrl === initialAudioUrl) {
                matchingIdx = 0;
            }
        }
        if (matchingIdx === -1) {
            if (!liveAudio.paused) {
                liveAudio.pause();
            }
            liveAudio.removeAttribute('src');
            liveAudio.preload = 'none';
            liveAudio.load();
        } else if (matchingIdx > 0 && audioQueue.length > 1) {
            activeQueueIndex = matchingIdx;
            metaEl.setAttribute('data-active-index', String(matchingIdx));
        }
    }

    // Helper: updates MediaSession metadata and prev/next handlers for current track
    function syncMediaSessionMetadata(trackObj) {
        if (!('mediaSession' in navigator) || !metaEl) return;
        const tTitle = (trackObj && trackObj.title) || metaEl.getAttribute('data-title') || '';
        const tArtist = (trackObj && trackObj.artist) || metaEl.getAttribute('data-artist') || '';
        const tAlbum = (trackObj && trackObj.album) || metaEl.getAttribute('data-album') || '';
        const tArt = (trackObj && trackObj.artworkUrl) || metaEl.getAttribute('data-artwork') || '';
        try {
            navigator.mediaSession.metadata = new MediaMetadata({
                title: tTitle,
                artist: tArtist,
                album: tAlbum,
                artwork: tArt ? [{ src: tArt, sizes: '512x512', type: 'image/jpeg' }] : []
            });
        } catch (e) {}
    }

    // Starts playback synchronously inside the user gesture on the persistent liveAudio element
    // (matching RaggieSoft Engine Room's Player.svelte pattern for Safari/WebKit macOS & iOS PWAs)
    function playLiveTrackUrl(targetUrl) {
        if (!liveAudio || !targetUrl) return;
        const loadedSrc = liveAudio.getAttribute('src') || '';
        liveAudio.preload = 'auto';
        if (loadedSrc !== targetUrl) {
            liveAudio.src = targetUrl;
        } else if (liveAudio.error) {
            liveAudio.load();
        }
        const playPromise = liveAudio.play();
        if (playPromise !== undefined) {
            playPromise.catch(e => console.warn('Audio playback prevented or interrupted:', e));
        }
    }

    // Helper: loads a specific track from audioQueue by index and updates all player UI nodes
    function loadQueueTrack(targetIndex, autoPlay, preserveCurrentStream) {
        if (!metaEl || !liveAudio || !audioQueue.length) return;
        const count = audioQueue.length;
        const normalizedIndex = ((targetIndex % count) + count) % count;
        const track = audioQueue[normalizedIndex];
        if (!track) return;

        activeQueueIndex = normalizedIndex;
        metaEl.setAttribute('data-active-index', String(normalizedIndex));
        metaEl.setAttribute('data-title', track.title || '');
        metaEl.setAttribute('data-artist', track.artist || '');
        metaEl.setAttribute('data-album', track.album || '');
        metaEl.setAttribute('data-artwork', track.artworkUrl || '');
        metaEl.setAttribute('data-listening-room-track-url', track.listeningRoomTrackUrl || '');
        metaEl.setAttribute('data-listening-room-album-url', track.listeningRoomAlbumUrl || '');
        metaEl.setAttribute('data-audio-src', track.audioUrl || '');

        if (!preserveCurrentStream) {
            if (!autoPlay) {
                if (!liveAudio.paused) liveAudio.pause();
                liveAudio.preload = 'none';
                if (track.audioUrl) {
                    liveAudio.src = track.audioUrl;
                }
            }
            if (scrubber) scrubber.value = 0;
            if (currentTimeDisplay) currentTimeDisplay.textContent = '0:00';
            if (durationDisplay) durationDisplay.textContent = track.duration || '0:00';
        }

        // Update Eyebrow label
        const eyebrowEl = document.getElementById('narrative-audio-eyebrow');
        const playlistTitle = metaEl.getAttribute('data-playlist-title') || '';
        if (eyebrowEl) {
            if (queueMode === 'playlist') {
                eyebrowEl.textContent = 'Background Playlist • Track ' + (normalizedIndex + 1) + ' of ' + count + (playlistTitle ? ' — ' + playlistTitle : '');
            } else if (queueMode === 'album' && count > 1) {
                eyebrowEl.textContent = 'Background Album • Track ' + (normalizedIndex + 1) + ' of ' + count;
            } else {
                eyebrowEl.textContent = 'Background Audio';
            }
        }

        // Update Cover Art & Link
        const coverImg = document.getElementById('narrative-audio-cover-img');
        const coverLink = document.getElementById('narrative-audio-cover-link');
        if (coverImg && track.artworkUrl) {
            coverImg.src = track.artworkUrl;
            coverImg.alt = 'Album cover for ' + (track.album || '') + ' by ' + (track.artist || '');
        }
        if (coverLink && track.listeningRoomAlbumUrl) {
            coverLink.href = track.listeningRoomAlbumUrl;
            coverLink.title = 'Open album ' + (track.album || '') + ' in RaggieSoft Engine Room';
        }

        // Update Track Title, Artist, and Album Links
        const titleText = document.getElementById('narrative-audio-title-text');
        const titleLink = document.getElementById('narrative-audio-title-link');
        if (titleText) titleText.textContent = track.title || '';
        if (titleLink && track.listeningRoomTrackUrl) {
            titleLink.href = track.listeningRoomTrackUrl;
            titleLink.title = 'Listen to "' + (track.title || '') + '" in RaggieSoft Engine Room';
        }

        const artistLink = document.getElementById('narrative-audio-artist-link');
        if (artistLink) {
            artistLink.textContent = track.artist || '';
            if (track.listeningRoomArtistUrl) artistLink.href = track.listeningRoomArtistUrl;
            artistLink.title = 'View ' + (track.artist || '') + ' in RaggieSoft Engine Room';
        }

        const albumText = document.getElementById('narrative-audio-album-text');
        const albumLink = document.getElementById('narrative-audio-album-link');
        if (albumText) albumText.textContent = track.album || '';
        if (albumLink && track.listeningRoomAlbumUrl) {
            albumLink.href = track.listeningRoomAlbumUrl;
            albumLink.title = 'Open album ' + (track.album || '') + ' in RaggieSoft Engine Room';
        }

        // Update Lyrics Button, Timed Lyric URL, & Dialog Footer Links
        if (lyricsBtn) {
            lyricsBtn.setAttribute('data-url', track.lyricsUrl || '');
            lyricsBtn.setAttribute('data-title', track.title || '');
        }
        metaEl.setAttribute('data-vtt-url', track.vttUrl || '');
        const liveLyricBarReset = document.getElementById('narrative-audio-live-lyric');
        const liveLyricTextReset = document.getElementById('narrative-audio-live-lyric-text');
        const liveLyricCurrWrapReset = document.getElementById('narrative-audio-lyric-curr-wrap');
        const liveLyricPrevReset = document.getElementById('narrative-audio-lyric-prev');
        const liveLyricNextReset = document.getElementById('narrative-audio-lyric-next');
        if (liveLyricPrevReset) {
            liveLyricPrevReset.textContent = '—';
            liveLyricPrevReset.disabled = true;
            liveLyricPrevReset.removeAttribute('data-seek-sec');
        }
        if (liveLyricNextReset) {
            liveLyricNextReset.textContent = '—';
            liveLyricNextReset.disabled = true;
            liveLyricNextReset.removeAttribute('data-seek-sec');
        }
        if (liveLyricCurrWrapReset) liveLyricCurrWrapReset.classList.add('is-instrumental');
        if (liveLyricTextReset) {
            liveLyricTextReset.textContent = track.vttUrl ? 'Sing-along lyrics ready — press Play to follow along' : '';
        }
        if (liveLyricBarReset) {
            liveLyricBarReset.style.display = track.vttUrl ? 'flex' : 'none';
        }
        const lyricsFooterMeta = document.getElementById('narrative-lyrics-footer-meta');
        if (lyricsFooterMeta) {
            lyricsFooterMeta.innerHTML = '';
            const artistSpan = document.createTextNode((track.artist || '') + ' • ');
            const albumItalic = document.createElement('i');
            albumItalic.textContent = track.album || '';
            lyricsFooterMeta.appendChild(artistSpan);
            lyricsFooterMeta.appendChild(albumItalic);
        }
        const lyricsOpenSong = document.getElementById('narrative-lyrics-open-song');
        if (lyricsOpenSong && track.listeningRoomTrackUrl) lyricsOpenSong.href = track.listeningRoomTrackUrl;
        const lyricsOpenAlbum = document.getElementById('narrative-lyrics-open-album');
        if (lyricsOpenAlbum && track.listeningRoomAlbumUrl) lyricsOpenAlbum.href = track.listeningRoomAlbumUrl;

        // Update Headphones & Listening Room CTA Buttons
        const headphonesLink = document.getElementById('narrative-audio-headphones-link');
        if (headphonesLink && track.listeningRoomTrackUrl) {
            headphonesLink.href = track.listeningRoomTrackUrl;
            headphonesLink.title = 'Open "' + (track.title || '') + '" in RaggieSoft Engine Room';
            headphonesLink.setAttribute('aria-label', 'Open "' + (track.title || '') + '" in RaggieSoft Engine Room');
        }
        const lrSongBtn = document.getElementById('narrative-audio-lr-song-btn');
        if (lrSongBtn && track.listeningRoomTrackUrl) {
            lrSongBtn.href = track.listeningRoomTrackUrl;
            lrSongBtn.title = 'Listen to "' + (track.title || '') + '" in RaggieSoft Engine Room';
        }
        const lrAlbumBtn = document.getElementById('narrative-audio-lr-album-btn');
        if (lrAlbumBtn && track.listeningRoomAlbumUrl) {
            lrAlbumBtn.href = track.listeningRoomAlbumUrl;
            lrAlbumBtn.title = 'Open ' + (track.album || '') + ' in RaggieSoft Engine Room';
        }

        // Update DSP Links if present
        const dspMap = [
            ['narrative-audio-spotify-btn', track.spotifyUrl],
            ['narrative-audio-apple-btn', track.appleUrl],
            ['narrative-audio-amazon-btn', track.amazonUrl],
            ['narrative-audio-youtube-btn', track.youtubeUrl],
            ['narrative-audio-store-std-btn', track.storeStandardUrl],
            ['narrative-audio-store-aud-btn', track.storeAudiophileUrl]
        ];
        dspMap.forEach(([id, url]) => {
            const btn = document.getElementById(id);
            if (btn && url) btn.href = url;
        });

        // Update Queue Counter & Drawer Active Row
        if (queuePosEl) {
            queuePosEl.textContent = (normalizedIndex + 1) + ' / ' + count;
        }
        if (queueDrawer) {
            const items = queueDrawer.querySelectorAll('.reader-audio-queue-item');
            items.forEach((btn, idx) => {
                const isActive = idx === normalizedIndex;
                btn.classList.toggle('is-active', isActive);
                btn.setAttribute('aria-current', isActive ? 'true' : 'false');
                btn.style.background = isActive ? 'rgba(59, 130, 246, 0.12)' : 'transparent';
                if (isActive) {
                    btn.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
                }
            });
        }

        syncMediaSessionMetadata(track);

        if (autoPlay && track.audioUrl) {
            if ((liveAudio.getAttribute('src') || '') === track.audioUrl && !preserveCurrentStream) {
                liveAudio.currentTime = 0;
            }
            playLiveTrackUrl(track.audioUrl);
        }
    }
    
    if (metaEl && liveAudio && playToggleBtn) {
        const startTime = parseFloat(metaEl.getAttribute('data-start-time') || 0);
        let pendingSeekTime = (activeQueueIndex === 0 && startTime > 0) ? startTime : null;

        // If continuous playback carried over onto track index > 0 of a multi-track queue, sync UI labels immediately
        if (activeQueueIndex > 0 && audioQueue.length > 1) {
            loadQueueTrack(activeQueueIndex, false, true);
        }

        // Formats seconds into MM:SS
        function formatTime(secs) {
            if (isNaN(secs)) return '0:00';
            const m = Math.floor(secs / 60);
            const s = Math.floor(secs % 60);
            return m + ':' + (s < 10 ? '0' : '') + s;
        }

        function syncPlayPauseIcon() {
            if (!playIcon) return;
            if (liveAudio.paused) {
                playIcon.classList.remove('ph-pause');
                playIcon.classList.add('ph-play');
            } else {
                playIcon.classList.remove('ph-play');
                playIcon.classList.add('ph-pause');
            }
        }
        syncPlayPauseIcon();
        
        playToggleBtn.addEventListener('click', () => {
            if (liveAudio.paused) {
                const targetUrl = getActiveTrackAudioUrl();
                playLiveTrackUrl(targetUrl);
            } else {
                liveAudio.pause();
            }
        });

        // Expose `window.rsTriggerSoundtrackCue(trackIdx, seekSec)` so user-tapped
        // "Soundtrack Moment" cues in prose can start or jump the chapter soundtrack
        // cleanly (`autoplay` remains strictly `false` until the reader taps!).
        window.rsTriggerSoundtrackCue = function(trackIdx, seekSec) {
            const safeIdx = (!isNaN(trackIdx) && trackIdx >= 0 && trackIdx < audioQueue.length) ? trackIdx : activeQueueIndex;
            const safeSeek = (!isNaN(seekSec) && seekSec >= 0) ? seekSec : (startTime > 0 ? startTime : 0);
            if (audioQueue.length > 1 && safeIdx !== activeQueueIndex) {
                pendingSeekTime = safeSeek > 0 ? safeSeek : null;
                loadQueueTrack(safeIdx, true, false);
                if (safeSeek > 0 && liveAudio.readyState >= 1) {
                    try { liveAudio.currentTime = safeSeek; } catch (e) {}
                }
                return;
            }
            const targetUrl = getActiveTrackAudioUrl();
            if (!targetUrl) return;
            if ((liveAudio.currentSrc || liveAudio.getAttribute('src') || '') !== targetUrl) {
                pendingSeekTime = safeSeek > 0 ? safeSeek : null;
                playLiveTrackUrl(targetUrl);
            } else {
                try { liveAudio.currentTime = safeSeek; } catch (e) {}
                if (liveAudio.paused) {
                    playLiveTrackUrl(targetUrl);
                }
            }
        };

        if (prevBtn && audioQueue.length > 1) {
            prevBtn.addEventListener('click', () => {
                // If more than 3 seconds into the track, restart current track; otherwise go to previous track
                if (liveAudio.currentTime > 3) {
                    liveAudio.currentTime = 0;
                } else {
                    loadQueueTrack(activeQueueIndex - 1, true, false);
                }
            });
        }

        if (nextBtn && audioQueue.length > 1) {
            nextBtn.addEventListener('click', () => {
                loadQueueTrack(activeQueueIndex + 1, true, false);
            });
        }

        if (queueToggleBtn && queueDrawer) {
            queueToggleBtn.addEventListener('click', () => {
                const isHidden = queueDrawer.style.display === 'none';
                queueDrawer.style.display = isHidden ? 'block' : 'none';
                queueToggleBtn.setAttribute('aria-expanded', isHidden ? 'true' : 'false');
            });
        }

        if (queueDrawer && audioQueue.length > 1) {
            const queueButtons = queueDrawer.querySelectorAll('.reader-audio-queue-item');
            queueButtons.forEach(btn => {
                btn.addEventListener('click', () => {
                    const idx = parseInt(btn.getAttribute('data-queue-index') || '0', 10);
                    loadQueueTrack(idx, true, false);
                });
            });
        }
        
        liveAudio.addEventListener('play', syncPlayPauseIcon, { signal: audioSignal });
        liveAudio.addEventListener('pause', syncPlayPauseIcon, { signal: audioSignal });
        
        function syncAudioDuration() {
            if (isFinite(liveAudio.duration) && liveAudio.duration > 0) {
                if (scrubber) scrubber.max = liveAudio.duration;
                if (durationDisplay) durationDisplay.textContent = formatTime(liveAudio.duration);
                if (pendingSeekTime !== null && liveAudio.currentTime < pendingSeekTime) {
                    liveAudio.currentTime = pendingSeekTime;
                    pendingSeekTime = null;
                }
            }
        }

        liveAudio.addEventListener('loadedmetadata', syncAudioDuration, { signal: audioSignal });
        liveAudio.addEventListener('durationchange', syncAudioDuration, { signal: audioSignal });
        if (liveAudio.readyState >= 1) {
            syncAudioDuration();
            if (scrubber) scrubber.value = liveAudio.currentTime;
            if (currentTimeDisplay) currentTimeDisplay.textContent = formatTime(liveAudio.currentTime);
        } else {
            // Seed scrubber max from SSR `MM:SS` duration string so seeking works even before metadata loads
            const ssrDur = metaEl.getAttribute('data-duration') || '';
            if (scrubber && ssrDur.includes(':')) {
                const parts = ssrDur.split(':').map(Number);
                if (parts.length === 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
                    scrubber.max = (parts[0] * 60) + parts[1];
                }
            }
        }
        
        // ====================================================================
        // 3-LINE SING-ALONG SYNCHRONIZED LYRICS (`vttUrl`) & MEDIASESSION SYNC
        // ====================================================================
        // Parses standard timestamped lyric cue files (`MM:SS.mmm --> MM:SS.mmm`)
        // and updates a fixed-height 3-row Sing-Along Teleprompter:
        //   Row 1 (`#narrative-audio-lyric-prev`): Previous line (tap to replay line)
        //   Row 2 (`#narrative-audio-live-lyric-text`): Current line being sung
        //   Row 3 (`#narrative-audio-lyric-next`): Upcoming line preview (tap to jump ahead)
        const liveLyricBar = document.getElementById('narrative-audio-live-lyric');
        const liveLyricPrevBtn = document.getElementById('narrative-audio-lyric-prev');
        const liveLyricCurrWrap = document.getElementById('narrative-audio-lyric-curr-wrap');
        const liveLyricText = document.getElementById('narrative-audio-live-lyric-text');
        const liveLyricNextBtn = document.getElementById('narrative-audio-lyric-next');
        const liveLyricModeBtn = document.getElementById('narrative-audio-lyric-mode-btn');
        window.__rsVttCache = window.__rsVttCache || new Map();
        let activeVttUrlLoaded = '';
        let activeVttCues = [];

        // Restore saved `3-Line` vs `1-Line` Sing-Along preference (defaults to 3-line sing-along)
        let singAlongCompact = false;
        try {
            singAlongCompact = localStorage.getItem('rs-lyric-display-mode') === '1';
        } catch (e) {}
        function applySingAlongModeUi() {
            if (liveLyricBar) {
                liveLyricBar.classList.toggle('is-compact', singAlongCompact);
            }
            if (liveLyricModeBtn) {
                liveLyricModeBtn.textContent = singAlongCompact ? '1-Line' : '3-Line';
                liveLyricModeBtn.setAttribute(
                    'title',
                    singAlongCompact
                        ? 'Showing compact 1-line lyrics — click for 3-line sing-along view'
                        : 'Showing 3-line sing-along view — click for compact 1-line lyrics'
                );
            }
        }
        applySingAlongModeUi();
        if (liveLyricModeBtn) {
            liveLyricModeBtn.addEventListener('click', () => {
                singAlongCompact = !singAlongCompact;
                try {
                    localStorage.setItem('rs-lyric-display-mode', singAlongCompact ? '1' : '3');
                } catch (e) {}
                applySingAlongModeUi();
            });
        }

        function bindSingAlongCueJump(btn) {
            if (!btn) return;
            btn.addEventListener('click', () => {
                const rawSec = btn.getAttribute('data-seek-sec');
                if (rawSec === null || rawSec === '') return;
                const targetSec = parseFloat(rawSec);
                if (!isFinite(targetSec) || targetSec < 0) return;
                const targetUrl = getActiveTrackAudioUrl();
                if (!targetUrl) return;
                if ((liveAudio.currentSrc || liveAudio.getAttribute('src') || '') !== targetUrl) {
                    pendingSeekTime = targetSec;
                    playLiveTrackUrl(targetUrl);
                } else {
                    try { liveAudio.currentTime = targetSec; } catch (e) {}
                    if (liveAudio.paused) {
                        playLiveTrackUrl(targetUrl);
                    }
                }
            });
        }
        bindSingAlongCueJump(liveLyricPrevBtn);
        bindSingAlongCueJump(liveLyricNextBtn);

        function parseTimedLyricSeconds(rawTs) {
            const parts = String(rawTs || '').trim().split(':');
            if (parts.length === 3) {
                return (parseFloat(parts[0]) || 0) * 3600 + (parseFloat(parts[1]) || 0) * 60 + (parseFloat(parts[2]) || 0);
            }
            if (parts.length === 2) {
                return (parseFloat(parts[0]) || 0) * 60 + (parseFloat(parts[1]) || 0);
            }
            return 0;
        }

        function parseTimedLyricFile(rawText) {
            const cues = [];
            const lines = String(rawText || '').replace(/\r\n/g, '\n').split('\n');
            let i = 0;
            while (i < lines.length) {
                const line = lines[i].trim();
                if (line.includes('-->')) {
                    const arrowParts = line.split('-->');
                    if (arrowParts.length === 2) {
                        const startSec = parseTimedLyricSeconds(arrowParts[0]);
                        const endSec = parseTimedLyricSeconds(arrowParts[1].trim().split(/\s+/)[0] || '');
                        const bodyLines = [];
                        i++;
                        while (i < lines.length && lines[i].trim() !== '') {
                            bodyLines.push(lines[i].trim().replace(/<[^>]+>/g, ''));
                            i++;
                        }
                        const cueText = bodyLines.join(' ').trim();
                        if (cueText) {
                            cues.push({ start: startSec, end: endSec, text: cueText });
                        }
                        continue;
                    }
                }
                i++;
            }
            return cues;
        }

        function resolveCurrentTrackVttUrl() {
            if (audioQueue.length > 0 && audioQueue[activeQueueIndex] && audioQueue[activeQueueIndex].vttUrl) {
                return audioQueue[activeQueueIndex].vttUrl;
            }
            return (metaEl && metaEl.getAttribute('data-vtt-url')) || '';
        }

        /**
         * Resolves the 3-line Sing-Along window (`prev`, `currentText`, `isInstrumental`, `next`)
         * for timestamp `nowSec`:
         *   - Holds the just-sung line steady across brief `< 2.25s` vocal breaths so Row 2 never flickers.
         *   - During intros & instrumental breaks (`>= 2.25s`), shows a gentle count-in when the next
         *     vocal line is within 4 seconds while Row 3 previews the upcoming lyric ahead of the beat!
         */
        function computeSingAlongWindow(cues, nowSec) {
            if (!Array.isArray(cues) || cues.length === 0) {
                return { prev: null, currentText: '', isInstrumental: true, next: null };
            }
            let activeIdx = -1;
            for (let idx = 0; idx < cues.length; idx++) {
                if (nowSec >= cues[idx].start && nowSec <= cues[idx].end) {
                    activeIdx = idx;
                }
            }
            if (activeIdx !== -1) {
                return {
                    prev: activeIdx > 0 ? cues[activeIdx - 1] : null,
                    currentText: cues[activeIdx].text,
                    isInstrumental: false,
                    next: activeIdx + 1 < cues.length ? cues[activeIdx + 1] : null
                };
            }
            const upcomingIdx = cues.findIndex((c) => c.start > nowSec);
            if (upcomingIdx === 0) {
                const waitSec = cues[0].start - nowSec;
                const countIn = (waitSec > 0 && waitSec <= 4) ? ' (in ' + Math.ceil(waitSec) + 's)' : '';
                return {
                    prev: null,
                    currentText: 'Instrumental intro' + countIn + '…',
                    isInstrumental: true,
                    next: cues[0]
                };
            }
            if (upcomingIdx > 0) {
                const justFinished = cues[upcomingIdx - 1];
                const gapElapsed = nowSec - justFinished.end;
                if (gapElapsed < 2.25) {
                    return {
                        prev: upcomingIdx - 2 >= 0 ? cues[upcomingIdx - 2] : null,
                        currentText: justFinished.text,
                        isInstrumental: false,
                        next: cues[upcomingIdx]
                    };
                }
                const waitSec = cues[upcomingIdx].start - nowSec;
                const countIn = (waitSec > 0 && waitSec <= 4) ? ' (in ' + Math.ceil(waitSec) + 's)' : '';
                return {
                    prev: justFinished,
                    currentText: 'Instrumental break' + countIn + '…',
                    isInstrumental: true,
                    next: cues[upcomingIdx]
                };
            }
            const finalCue = cues[cues.length - 1];
            if (nowSec - finalCue.end < 2.25) {
                return {
                    prev: cues.length >= 2 ? cues[cues.length - 2] : null,
                    currentText: finalCue.text,
                    isInstrumental: false,
                    next: null
                };
            }
            return {
                prev: finalCue,
                currentText: 'Instrumental outro…',
                isInstrumental: true,
                next: null
            };
        }

        function setCueButtonState(btn, cue, prefixTitle) {
            if (!btn) return;
            if (cue && cue.text) {
                if (btn.textContent !== cue.text) btn.textContent = cue.text;
                btn.disabled = false;
                btn.setAttribute('data-seek-sec', String(cue.start));
                btn.setAttribute('title', prefixTitle + ' (' + formatTime(cue.start) + '): ' + cue.text);
            } else {
                if (btn.textContent !== '—') btn.textContent = '—';
                btn.disabled = true;
                btn.removeAttribute('data-seek-sec');
                btn.removeAttribute('title');
            }
        }

        function renderSingAlongTeleprompter(nowSec) {
            if (!liveLyricBar || !liveLyricText) return;
            const hasVttUrl = !!resolveCurrentTrackVttUrl();
            if (!hasVttUrl && activeVttCues.length === 0) {
                liveLyricBar.style.display = 'none';
                return;
            }
            liveLyricBar.style.display = 'flex';
            if (activeVttCues.length === 0) {
                setCueButtonState(liveLyricPrevBtn, null, '');
                if (liveLyricCurrWrap) liveLyricCurrWrap.classList.add('is-instrumental');
                const idleLabel = 'Sing-along lyrics ready — press Play to follow along';
                if (liveLyricText.textContent !== idleLabel) liveLyricText.textContent = idleLabel;
                setCueButtonState(liveLyricNextBtn, null, '');
                return;
            }
            // Before playback begins (`paused` at `0:00`), preview the opening line in Row 3!
            if (liveAudio.paused && nowSec <= 0.05) {
                setCueButtonState(liveLyricPrevBtn, null, '');
                if (liveLyricCurrWrap) liveLyricCurrWrap.classList.add('is-instrumental');
                const readyLabel = 'Sing-along lyrics ready — press Play to follow along';
                if (liveLyricText.textContent !== readyLabel) liveLyricText.textContent = readyLabel;
                setCueButtonState(liveLyricNextBtn, activeVttCues[0] || null, 'Jump to opening line');
                return;
            }
            const win = computeSingAlongWindow(activeVttCues, nowSec);
            setCueButtonState(liveLyricPrevBtn, win.prev, 'Replay previous line');
            if (liveLyricCurrWrap) {
                liveLyricCurrWrap.classList.toggle('is-instrumental', !!win.isInstrumental);
            }
            if (liveLyricText.textContent !== win.currentText) {
                liveLyricText.textContent = win.currentText;
            }
            setCueButtonState(liveLyricNextBtn, win.next, 'Jump to upcoming line');
        }

        function ensureTimedLyricsLoaded() {
            const vttUrl = resolveCurrentTrackVttUrl();
            if (!vttUrl) {
                activeVttUrlLoaded = '';
                activeVttCues = [];
                renderSingAlongTeleprompter(liveAudio.currentTime || 0);
                return;
            }
            if (activeVttUrlLoaded === vttUrl) return;
            activeVttUrlLoaded = vttUrl;
            if (window.__rsVttCache.has(vttUrl)) {
                activeVttCues = window.__rsVttCache.get(vttUrl) || [];
                renderSingAlongTeleprompter(liveAudio.currentTime || 0);
                return;
            }
            fetch(vttUrl, { mode: 'cors' })
                .then((r) => (r.ok ? r.text() : ''))
                .then((txt) => {
                    const parsed = txt ? parseTimedLyricFile(txt) : [];
                    window.__rsVttCache.set(vttUrl, parsed);
                    if (resolveCurrentTrackVttUrl() === vttUrl) {
                        activeVttCues = parsed;
                        renderSingAlongTeleprompter(liveAudio.currentTime || 0);
                    }
                })
                .catch(() => {
                    window.__rsVttCache.set(vttUrl, []);
                });
        }

        liveAudio.addEventListener('play', ensureTimedLyricsLoaded, { signal: audioSignal });
        liveAudio.addEventListener('seeked', () => renderSingAlongTeleprompter(liveAudio.currentTime || 0), { signal: audioSignal });
        ensureTimedLyricsLoaded();

        // Sync scrubber UI, 3-line Sing-Along Teleprompter, & OS MediaSession scrubber position
        liveAudio.addEventListener('timeupdate', () => {
            const nowSec = liveAudio.currentTime || 0;
            if (scrubber && !scrubber.matches(':active')) {
                scrubber.value = nowSec;
                if (currentTimeDisplay) currentTimeDisplay.textContent = formatTime(nowSec);
            }
            ensureTimedLyricsLoaded();
            renderSingAlongTeleprompter(nowSec);
            if ('mediaSession' in navigator && typeof navigator.mediaSession.setPositionState === 'function' && isFinite(liveAudio.duration) && liveAudio.duration > 0) {
                try {
                    navigator.mediaSession.setPositionState({
                        duration: liveAudio.duration,
                        playbackRate: liveAudio.playbackRate || 1,
                        position: Math.min(nowSec, liveAudio.duration)
                    });
                } catch (e) {}
            }
        }, { signal: audioSignal });

        // Handle track completion across single tracks, albums, and playlists
        liveAudio.addEventListener('ended', () => {
            if (repeatMode === 'one') {
                liveAudio.currentTime = 0;
                playLiveTrackUrl(getActiveTrackAudioUrl());
                return;
            }
            if (audioQueue.length > 1) {
                if (activeQueueIndex + 1 < audioQueue.length) {
                    loadQueueTrack(activeQueueIndex + 1, true, false);
                } else if (repeatMode === 'all') {
                    loadQueueTrack(0, true, false);
                }
            }
        }, { signal: audioSignal });
        
        // Allow user to scrub through the audio
        if (scrubber) {
            scrubber.addEventListener('input', () => {
                if (currentTimeDisplay) currentTimeDisplay.textContent = formatTime(scrubber.value);
            });
            scrubber.addEventListener('change', () => {
                const targetSec = parseFloat(scrubber.value) || 0;
                if (liveAudio.readyState >= 1) {
                    liveAudio.currentTime = targetSec;
                } else {
                    pendingSeekTime = targetSec;
                }
            });
        }

        // Automatically pause in-page background audio if the reader opens the track or album
        // in RaggieSoft Engine Room (music.raggiesoft.com) or an external DSP to prevent dual-stream audio collision.
        const externalAudioLinks = document.querySelectorAll('.reader-audio-external-link');
        externalAudioLinks.forEach(link => {
            link.addEventListener('click', () => {
                if (!liveAudio.paused) {
                    liveAudio.pause();
                }
            });
        });
    }
    
    // -- Lyrics/Lore Data Fetcher --
    const lyricsClose = document.getElementById('narrative-lyrics-close');
    
    if (lyricsClose && lyricsDialog) {
        lyricsClose.addEventListener('click', () => {
            lyricsDialog.close();
        });
    }
    
    if (lyricsBtn && lyricsDialog) {
        lyricsBtn.addEventListener('click', () => {
            const title = lyricsBtn.getAttribute('data-title');
            const url = lyricsBtn.getAttribute('data-url');
            
            if(lyricsTitle) lyricsTitle.textContent = title;
            if(lyricsContent) {
                if (!lyricsContent.hasAttribute('tabindex')) {
                    lyricsContent.setAttribute('tabindex', '0');
                }
                lyricsContent.innerHTML = '<div style="text-align: center; padding: 1rem; opacity: 0.7;">Retrieving data from the Vault...</div>';
                lyricsContent.scrollTop = 0;
            }
            lyricsDialog.showModal();
            
            // Fetch raw markdown/text file
            fetch(url + "?v=" + Date.now())
                .then(res => {
                    if (!res.ok) throw new Error("Lore file not found.");
                    return res.text();
                })
                .then(text => {
                    // Simple Markdown parser for headers and bold/italic text
                    let rawBlocks = text.split(/\n\s*\n/);
                    let htmlOutput = rawBlocks.map(block => {
                        if (block.trim() === '') return '';
                        let lines = block.split('\n');
                        let headerHtml = '';
                        let contentLines = [];
                        
                        lines.forEach(line => {
                            line = line.trim();
                            if (line === '') return;
                            
                            if (line.match(/^#+\s+/)) {
                                let headerLevel = line.match(/^#+/)[0].length;
                                let headerText = line.replace(/^#+\s+/, '').replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
                                if (headerLevel === 1) return; // Skip H1 as it's usually the title
                                let hClass = (headerLevel === 3 && line.includes('LORE NOTE:')) 
                                    ? 'style="font-size: 0.85rem; font-weight: 700; text-transform: uppercase; color: var(--rs-primary); letter-spacing: 1px; margin-bottom: 0.5rem;"' 
                                    : 'style="font-size: 1.1rem; font-weight: 700; margin-bottom: 0.5rem;"';
                                headerHtml += `<div ${hClass}>${headerText}</div>`;
                            } else {
                                contentLines.push(line);
                            }
                        });
                        
                        let processedBody = contentLines.map(line => {
                            let parsedLine = line.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
                            parsedLine = parsedLine.replace(/\*(.*?)\*/g, '<em>$1</em>');
                            parsedLine = parsedLine.replace(/~~(.*?)~~/g, '<del>$1</del>');
                            return parsedLine;
                        });
                        
                        if (contentLines.length === 0) return `<div style="margin-bottom: 1.5rem;">${headerHtml}</div>`;
                        
                        return `
                            <div style="margin-bottom: 1.5rem;">
                                ${headerHtml}
                                <div style="line-height: 1.6;">${processedBody.join('<br>')}</div>
                            </div>`;
                    }).join('');
                    
                    if(lyricsContent) lyricsContent.innerHTML = htmlOutput;
                })
                .catch(err => {
                    if(lyricsContent) lyricsContent.innerHTML = '<div style="color: #dc3545; padding: 1rem; border: 1px solid #dc3545; border-radius: 6px; background: rgba(220,53,69,0.1);">Data Corrupted. Unable to retrieve lyrics.</div>';
                });
        });
    }
    
    // -- OS MediaSession Integration & Autoplay --
    if (metaEl && liveAudio) {
        if ('mediaSession' in navigator) {
            syncMediaSessionMetadata(audioQueue[activeQueueIndex] || null);
            navigator.mediaSession.setActionHandler('play', () => playLiveTrackUrl(getActiveTrackAudioUrl()));
            navigator.mediaSession.setActionHandler('pause', () => liveAudio.pause());
            if (audioQueue.length > 1) {
                try {
                    navigator.mediaSession.setActionHandler('previoustrack', () => {
                        loadQueueTrack(activeQueueIndex - 1, true, false);
                    });
                    navigator.mediaSession.setActionHandler('nexttrack', () => {
                        loadQueueTrack(activeQueueIndex + 1, true, false);
                    });
                } catch (e) {}
            } else {
                try {
                    navigator.mediaSession.setActionHandler('previoustrack', null);
                    navigator.mediaSession.setActionHandler('nexttrack', null);
                } catch (e) {}
            }
        }
        
        const lsSettings = localStorage.getItem('reader-settings');
        if (lsSettings) {
            try {
                const parsed = JSON.parse(lsSettings);
                // Attempt autoplay if user has it enabled in settings and audio isn't already playing
                if (parsed.autoPlayAudio === 'true' && liveAudio.paused) {
                    playLiveTrackUrl(getActiveTrackAudioUrl());
                }
            } catch(e) {}
        }
    }

    if (metaEl && liveAudio && loopBtn) {
        const icon = loopBtn.querySelector('i');
        const applyRepeatUI = () => {
            if (repeatMode === 'all') {
                liveAudio.loop = false;
                if (icon) {
                    icon.classList.remove('ph-repeat-once');
                    icon.classList.add('ph-repeat');
                }
                loopBtn.style.borderColor = 'var(--rs-primary)';
                loopBtn.style.color = 'var(--rs-primary)';
                loopBtn.style.background = 'rgba(0,0,0,0.05)';
                loopBtn.setAttribute('title', 'Repeat All Tracks: ON');
                loopBtn.setAttribute('aria-label', 'Toggle Repeat: All Tracks');
            } else if (repeatMode === 'one') {
                liveAudio.loop = (audioQueue.length <= 1);
                if (icon) {
                    icon.classList.remove('ph-repeat');
                    icon.classList.add('ph-repeat-once');
                }
                loopBtn.style.borderColor = 'var(--rs-primary)';
                loopBtn.style.color = 'var(--rs-primary)';
                loopBtn.style.background = 'rgba(0,0,0,0.05)';
                loopBtn.setAttribute('title', 'Repeat 1 Track: ON');
                loopBtn.setAttribute('aria-label', 'Toggle Repeat: 1 Track');
            } else {
                liveAudio.loop = false;
                if (icon) {
                    icon.classList.remove('ph-repeat-once');
                    icon.classList.add('ph-repeat');
                }
                loopBtn.style.borderColor = 'var(--rs-border)';
                loopBtn.style.color = 'inherit';
                loopBtn.style.background = 'transparent';
                loopBtn.setAttribute('title', 'Repeat: OFF');
                loopBtn.setAttribute('aria-label', 'Toggle Repeat: OFF');
            }
            metaEl.setAttribute('data-repeat-mode', repeatMode);
        };

        applyRepeatUI();

        loopBtn.addEventListener('click', () => {
            if (audioQueue.length > 1) {
                if (repeatMode === 'all') repeatMode = 'one';
                else if (repeatMode === 'one') repeatMode = 'off';
                else repeatMode = 'all';
            } else {
                repeatMode = (repeatMode === 'one') ? 'off' : 'one';
            }
            applyRepeatUI();
        });
    }


    // ========================================================================
    // 4. CLIENT-SIDE BOOKMARK SYSTEM (`localStorage['rs-bookmarks']`)
    // ========================================================================
    // Stores an array of `{ url, title, series, date }` objects in the browser's
    // `localStorage` (which holds strings only—so we `JSON.parse()` when reading
    // and `JSON.stringify()` when saving!). Clicking once adds the chapter;
    // clicking again removes it via `bookmarks.splice(existingIndex, 1)`.
    const bookmarkBtn = document.getElementById('reader-bookmark-btn');
    if (bookmarkBtn) {
        bookmarkBtn.addEventListener('click', () => {
            const currentUrl = window.location.pathname;
            let title = document.title;
            // Clean up title (remove site name)
            if (title.includes('|')) title = title.split('|')[0].trim();
            
            // Extract series slug from URL (e.g. /alex-chloe/book-1/chapter-1)
            const parts = currentUrl.split('/').filter(p => p.length > 0);
            const series = parts.length > 0 ? parts[0] : 'unknown';

            let bookmarks = [];
            try {
                bookmarks = JSON.parse(localStorage.getItem('rs-bookmarks')) || [];
            } catch (e) {
                bookmarks = [];
            }
            
            // Check if already bookmarked (`findIndex` returns `-1` if not found)
            const existingIndex = bookmarks.findIndex(b => b.url === currentUrl);
            if (existingIndex > -1) {
                // Remove bookmark
                bookmarks.splice(existingIndex, 1);
                bookmarkBtn.innerHTML = '<i class="ph ph-bookmark"></i> Bookmark';
                bookmarkBtn.style.opacity = '1';
            } else {
                // Add bookmark (including canonical `filePath` + ISO `savedAt` for cross-platform Reading Backups!)
                const paneForBm = document.getElementById('stardust-reading-pane');
                const bmFilePath = (paneForBm && paneForBm.getAttribute('data-file-path')) || '';
                bookmarks.push({
                    url: currentUrl,
                    filePath: bmFilePath,
                    title: title,
                    series: series,
                    date: Date.now(),
                    savedAt: new Date().toISOString()
                });
                bookmarkBtn.innerHTML = '<i class="ph-fill ph-bookmark"></i> Bookmarked';
                bookmarkBtn.style.opacity = '0.8';
            }
            localStorage.setItem('rs-bookmarks', JSON.stringify(bookmarks));
        });

        // Initialize state of the button on page load
        let bookmarks = [];
        try { bookmarks = JSON.parse(localStorage.getItem('rs-bookmarks')) || []; } catch (e) {}
        if (bookmarks.some(b => b.url === window.location.pathname)) {
            bookmarkBtn.innerHTML = '<i class="ph-fill ph-bookmark"></i> Bookmarked';
            bookmarkBtn.style.opacity = '0.8';
        }
    }

    // ========================================================================
    // 5. ACCESSIBLE TYPOGRAPHY, FONT-SIZE, LINE-HEIGHT & THEME ENGINE
    // ========================================================================
    // Maps short storage keys (`'atkinson'`, `'opendyslexic'`, `'lora'`, etc.)
    // to full resilient CSS font stacks. Notably includes:
    //   - `Atkinson Hyperlegible`: Designed by the Braille Institute with distinct
    //     letterforms (`I` vs `l` vs `1`, `0` vs `O`) for low-vision readers.
    //   - `OpenDyslexic`: Weighted bottom-heavy strokes to reduce letter-flipping for dyslexic readers.
    const FONT_MAP = {
        'system': 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
        'georgia': 'Georgia, "Times New Roman", Times, serif',
        'lora': '"Lora", Georgia, serif',
        'inter': '"Inter", system-ui, -apple-system, sans-serif',
        'atkinson': '"Atkinson Hyperlegible", system-ui, -apple-system, sans-serif',
        'opendyslexic': '"OpenDyslexic", "Comic Sans MS", sans-serif'
    };

    /* Normalizes either a short key (`'lora'`) or a legacy full CSS font-family string back to a canonical key. */
    function normalizeFontKey(raw) {
        if (!raw || typeof raw !== 'string') return 'system';
        const ff = raw.toLowerCase().trim();
        if (FONT_MAP[ff]) return ff;
        if (ff.includes('opendyslexic')) return 'opendyslexic';
        if (ff.includes('atkinson')) return 'atkinson';
        if (ff.includes('inter')) return 'inter';
        if (ff.includes('lora')) return 'lora';
        if (ff.includes('georgia')) return 'georgia';
        return 'system';
    }

    window.RS_FONT_MAP = FONT_MAP;
    window.rsNormalizeFontKey = normalizeFontKey;

    const dialog = document.getElementById('reader-settings-dialog');
    const btnOpen = document.getElementById('reader-settings-toggle');
    const btnClose = document.getElementById('close-settings-btn');
    
    const contentBody = document.querySelector('.story-content');
    const themeSelect = document.getElementById('reader-theme-select');
    const widthSelect = document.getElementById('reader-width-select');
    const fontSelect = document.getElementById('reader-font-select');
    const audioSelect = document.getElementById('reader-audio-select');
    const customThemeToggle = document.getElementById('reader-custom-theme-toggle');
    const readerPage = document.querySelector('.reader-page');
    const btnResetAll = document.getElementById('reader-settings-reset-all');
    const btnRunWizard = document.getElementById('reader-run-wizard-btn');
    const tabBtns = document.querySelectorAll('.settings-tab');
    const tabContents = document.querySelectorAll('.settings-tab-content');
    
    // Handles tab switching inside the settings modal
    if (tabBtns) {
        tabBtns.forEach(btn => {
            btn.addEventListener('click', (e) => { e.preventDefault();
                tabBtns.forEach(b => b.classList.remove('active'));
                tabContents.forEach(c => c.style.display = 'none');
                btn.classList.add('active');
                document.getElementById('settings-tab-' + btn.dataset.tab).style.display = 'block';
            });
        });
    }
    
    const btnIncrease = document.getElementById('btn-text-increase');
    const btnDecrease = document.getElementById('btn-text-decrease');
    const btnReset = document.getElementById('btn-text-reset');

    let currentTheme = 'auto';
    let currentFontSize = 1.15; 
    let currentWidth = 'default';
    let currentFontFamily = 'system';
    let currentAutoPlayAudio = 'false';
    let currentCustomThemeEnabled = true;
    let currentShowOfflineCta = true;
    let currentReadingFlow = 'paged';
    let currentPageSpread = 'auto';
    let currentLineHeight = localStorage.getItem('rs-line-height') || '1.8';

    /* Updates `--rs-font-size` on `<html>` (and inline on `.story-content`) in `rem` units,
     * rounding to 2 decimal places (`Math.round(parsed * 100) / 100`) to avoid IEEE-754
     * floating-point drift like `1.15 + 0.1 = 1.2500000000000002rem`! */
    function applyFontSize(size, persist = true) {
        const parsed = parseFloat(size);
        currentFontSize = !isNaN(parsed) ? Math.round(parsed * 100) / 100 : 1.15;
        document.documentElement.style.setProperty('--rs-font-size', `${currentFontSize}rem`);
        if (contentBody) contentBody.style.fontSize = `${currentFontSize}rem`;
        if (persist) saveSettings();
        if (typeof window.rsSchedulePaginationRecalc === 'function') window.rsSchedulePaginationRecalc(true);
    }

    /* Updates `--rs-line-height` (default `1.8`) and persists to `localStorage['rs-line-height']`. */
    function applyLineHeight(lh, persist = true) {
        currentLineHeight = lh ? String(lh) : '1.8';
        document.documentElement.style.setProperty('--rs-line-height', currentLineHeight);
        if (contentBody) contentBody.style.lineHeight = currentLineHeight;
        if (persist) {
            localStorage.setItem('rs-line-height', currentLineHeight);
        }
        if (typeof window.rsSchedulePaginationRecalc === 'function') window.rsSchedulePaginationRecalc(true);
    }
    window.applyLineHeight = applyLineHeight;

    /* Clamp font size between `0.8rem` minimum and `2.5rem` maximum (> 200% WCAG 1.4.4 Resize Text). */
    if (btnIncrease) btnIncrease.addEventListener('click', () => applyFontSize(Math.min(currentFontSize + 0.1, 2.5), true));
    if (btnDecrease) btnDecrease.addEventListener('click', () => applyFontSize(Math.max(currentFontSize - 0.1, 0.8), true));
    if (btnReset) btnReset.addEventListener('click', () => applyFontSize(1.15, true));

    // Reserved base mode slugs that MUST NEVER be overwritten or collided with by a
    // narrative YAML `theme:` slug (e.g., `theme: "dark"` in Luna & Leo must apply
    // `narrative-theme-dark` + `data-narrative-theme="dark"` without forcing `body.theme-dark`!).
    const RESERVED_MODE_SLUGS = new Set([
        'auto', 'light', 'sepia', 'dark', 'dark-sepia', 'sepia-system',
        'oceanview', 'raggiesoft-books', 'custom'
    ]);

    // Core Theme Application Logic
    // Strips old themes, syncs root color-scheme, applies the base reader mode class,
    // and layers the custom narrative theme cleanly without base-mode class collisions.
    function applyTheme(theme, customEnabled = true, persist = true) {
        currentTheme = theme || 'auto';
        currentCustomThemeEnabled = (customEnabled !== false);
        if (customThemeToggle) customThemeToggle.checked = currentCustomThemeEnabled;
        const wizCustomThemeEl = document.getElementById('wizard-custom-theme-toggle');
        if (wizCustomThemeEl) wizCustomThemeEl.checked = currentCustomThemeEnabled;
        const wizThemeEl = document.getElementById('wizard-theme-select');
        if (wizThemeEl) wizThemeEl.value = currentTheme;

        // Check Gentle Evening Wind-Down (7:30 PM – 6:30 AM local time -> Warm Night `dark-sepia`)
        let effectiveDomTheme = currentTheme;
        try {
            const rawStored = JSON.parse(localStorage.getItem('reader-settings') || '{}') || {};
            if (rawStored.eveningWindDown && currentTheme !== 'dark' && currentTheme !== 'dark-sepia') {
                const now = new Date();
                const mins = now.getHours() * 60 + now.getMinutes();
                if (mins >= (19 * 60 + 30) || mins < (6 * 60 + 30)) {
                    effectiveDomTheme = 'dark-sepia';
                }
            }
        } catch (err) {}

        // Sync native UA form controls, scrollbars, and system surfaces via root color-scheme
        if (effectiveDomTheme === 'light' || effectiveDomTheme === 'sepia') {
            document.documentElement.style.colorScheme = 'light';
        } else if (effectiveDomTheme === 'dark' || effectiveDomTheme === 'dark-sepia') {
            document.documentElement.style.colorScheme = 'dark';
        } else {
            document.documentElement.style.colorScheme = 'light dark';
        }

        // Strip base themes and any previously active custom narrative theme
        const systemClassesToKeep = new Set(['theme-oceanview', 'theme-raggiesoft-books']);
        Array.from(document.body.classList).forEach(cls => {
            if ((cls.startsWith('theme-') || cls.startsWith('narrative-theme-')) && !systemClassesToKeep.has(cls)) {
                document.body.classList.remove(cls);
            }
        });

        const customThemeMeta = document.querySelector('meta[name="stardust-narrative-theme"]');
        const narrativeTheme = customThemeMeta ? customThemeMeta.getAttribute('content') : null;
        const customThemeLink = document.getElementById('narrative-theme-css');

        // ALWAYS apply the resolved base theme class (e.g. theme-auto, theme-light, theme-dark-sepia)
        document.body.classList.add(`theme-${effectiveDomTheme}`);

        // Re-apply custom narrative theme if author defined it AND user wants it
        if (currentCustomThemeEnabled && narrativeTheme && narrativeTheme.trim() !== '') {
            const cleanSlug = narrativeTheme.trim();
            document.body.classList.add('theme-custom');
            document.body.classList.add(`narrative-theme-${cleanSlug}`);
            document.body.dataset.narrativeTheme = cleanSlug;
            if (!RESERVED_MODE_SLUGS.has(cleanSlug)) {
                document.body.classList.add(`theme-${cleanSlug}`);
            }
            if (customThemeLink) {
                const rawHref = customThemeLink.getAttribute('href') || '';
                if (rawHref) {
                    const baseHref = rawHref.split('?')[0];
                    customThemeLink.setAttribute('href', baseHref + '?v=20261114a');
                }
                customThemeLink.removeAttribute('disabled');
                customThemeLink.disabled = false;
            }
        } else {
            delete document.body.dataset.narrativeTheme;
            if (customThemeLink) {
                customThemeLink.disabled = true;
                customThemeLink.setAttribute('disabled', '');
            }
        }

        if (themeSelect) themeSelect.value = currentTheme;
        if (persist) saveSettings();
    }

    window.applyReaderTheme = applyTheme;

    if (themeSelect) {
        themeSelect.addEventListener('change', (e) => applyTheme(e.target.value, currentCustomThemeEnabled, true));
    }
    if (customThemeToggle) {
        customThemeToggle.addEventListener('change', (e) => applyTheme(themeSelect ? themeSelect.value : currentTheme, e.target.checked, true));
    }

    function applyWidth(width, persist = true) {
        currentWidth = (width === 'wide' || width === 'full') ? width : 'default';
        const resolvedMaxWidth = (currentWidth === 'wide')
            ? '1200px'
            : ((currentWidth === 'full') ? '100%' : '800px');
        // Drive prose reading measure through `--rs-reading-max-width` on `<html>` rather than
        // writing an inline `style="max-width: 800px"` onto `.reader-page`—so multi-column
        // Story Crossroads surfaces (`/story-map`, Crossroads TOCs, Series Overviews, and
        // end-of-chapter Signpost spreads) are never squeezed into narrow prose margins!
        document.documentElement.style.setProperty('--rs-reading-max-width', resolvedMaxWidth);
        document.documentElement.setAttribute('data-reading-width', currentWidth);
        document.querySelectorAll('.reader-page').forEach((el) => {
            el.style.removeProperty('max-width');
        });
        if (widthSelect) widthSelect.value = currentWidth;
        if (persist) saveSettings();
        if (typeof window.rsSchedulePaginationRecalc === 'function') window.rsSchedulePaginationRecalc(true);
    }
    window.applyWidth = applyWidth;
    
    if (widthSelect) widthSelect.addEventListener('change', (e) => applyWidth(e.target.value, true));

    function applyReadingFlow(flow, persist = true) {
        currentReadingFlow = (flow === 'scroll') ? 'scroll' : 'paged';
        document.documentElement.setAttribute('data-reading-flow', currentReadingFlow);
        const navLbl = document.getElementById('rs-nav-flow-label');
        if (navLbl) navLbl.textContent = (currentReadingFlow === 'paged') ? 'Book Pages' : 'Scroll Mode';
        const settingsFlowSel = document.getElementById('rs-settings-reading-flow');
        if (settingsFlowSel) settingsFlowSel.value = currentReadingFlow;
        if (persist) saveSettings();
        if (typeof window.rsSchedulePaginationRecalc === 'function') window.rsSchedulePaginationRecalc(true);
    }
    window.applyReadingFlow = applyReadingFlow;

    function applyPageSpread(spread, persist = true) {
        currentPageSpread = (spread === 'single') ? 'single' : 'auto';
        document.documentElement.setAttribute('data-page-spread', currentPageSpread);
        const settingsSpreadSel = document.getElementById('rs-settings-page-spread');
        if (settingsSpreadSel) settingsSpreadSel.value = currentPageSpread;
        if (persist) saveSettings();
        if (typeof window.rsSchedulePaginationRecalc === 'function') window.rsSchedulePaginationRecalc(true);
    }
    window.applyPageSpread = applyPageSpread;

    function applyFontFamily(font, persist = true) {
        const fontKey = normalizeFontKey(font);
        const resolvedStack = FONT_MAP[fontKey] || FONT_MAP['system'];
        currentFontFamily = fontKey;
        document.documentElement.style.setProperty('--rs-font-family', resolvedStack);
        document.body.style.fontFamily = resolvedStack;
        if (contentBody) contentBody.style.fontFamily = resolvedStack;
        if (fontSelect) fontSelect.value = fontKey;
        if (persist) saveSettings();
        if (typeof window.rsSchedulePaginationRecalc === 'function') window.rsSchedulePaginationRecalc(true);
    }
    window.applyFontFamily = applyFontFamily;

    if (fontSelect) fontSelect.addEventListener('change', (e) => applyFontFamily(e.target.value, true));

    function applyAudioSetting(val, persist = true) {
        currentAutoPlayAudio = (val === true || val === 'true') ? 'true' : 'false';
        if (audioSelect) audioSelect.value = currentAutoPlayAudio;
        if (persist) saveSettings();
    }
    if (audioSelect) audioSelect.addEventListener('change', (e) => applyAudioSetting(e.target.value, true));

    // Controls visibility of the "Take this Story Offline" E-Book CTA Card at the bottom of scenes
    function applyOfflineCtaSetting(val, persist = true) {
        currentShowOfflineCta = (val !== false && val !== 'false');
        const offlineCard = document.getElementById('rs-offline-cta-card');
        if (offlineCard) {
            offlineCard.style.display = currentShowOfflineCta ? 'block' : 'none';
        }
        const settingsOfflineCheckbox = document.getElementById('rs-settings-offline-cta');
        if (settingsOfflineCheckbox) {
            settingsOfflineCheckbox.checked = currentShowOfflineCta;
        }
        if (persist) saveSettings();
    }
    window.applyOfflineCtaSetting = applyOfflineCtaSetting;

    const btnDismissOfflineCta = document.getElementById('rs-dismiss-offline-cta');
    if (btnDismissOfflineCta) {
        btnDismissOfflineCta.addEventListener('click', () => {
            applyOfflineCtaSetting(false, true);
            if (typeof showShortcutToast === 'function') {
                showShortcutToast('Offline download card hidden (re-enable in Settings)');
            }
        });
    }
    
    if (btnResetAll) {
        btnResetAll.addEventListener('click', () => {
            applyFontSize(1.15, true);
            applyLineHeight('1.8', true);
            applyTheme('auto', true, true);
            applyWidth('default', true);
            applyReadingFlow('paged', true);
            applyPageSpread('auto', true);
            applyFontFamily('system', true);
            applyAudioSetting('false', true);
            applyOfflineCtaSetting(true, true);
            if (dialog) dialog.close();
        });
    }

    // Persist to local storage without clobbering translationMode or other properties
    function saveSettings() {
        let existing = {};
        try {
            const raw = localStorage.getItem('reader-settings');
            if (raw) existing = JSON.parse(raw) || {};
        } catch (e) {}
        const updated = Object.assign({}, existing, {
            theme: currentTheme,
            customThemeEnabled: currentCustomThemeEnabled,
            fontSize: currentFontSize,
            width: currentWidth,
            readingFlow: currentReadingFlow,
            pageSpread: currentPageSpread,
            fontFamily: normalizeFontKey(currentFontFamily),
            autoPlayAudio: currentAutoPlayAudio,
            showOfflineCta: currentShowOfflineCta
        });
        localStorage.setItem('reader-settings', JSON.stringify(updated));
    }

    // Load Settings from LocalStorage (read-only application during initialization)
    try {
        const stored = localStorage.getItem('reader-settings');
        const storedLh = localStorage.getItem('rs-line-height') || '1.8';
        applyLineHeight(storedLh, false);
        if (stored) {
            const settings = JSON.parse(stored);
            const normalizedFont = normalizeFontKey(settings.fontFamily);
            applyTheme(settings.theme || 'auto', settings.customThemeEnabled !== false, false);
            applyFontSize(settings.fontSize || 1.15, false);
            applyWidth(settings.width || 'default', false);
            applyReadingFlow(settings.readingFlow || 'paged', false);
            applyPageSpread(settings.pageSpread || 'auto', false);
            applyFontFamily(normalizedFont, false);
            applyAudioSetting(settings.autoPlayAudio || 'false', false);
            applyOfflineCtaSetting(settings.showOfflineCta !== false, false);
            // If legacy CSS font string was stored, normalize it cleanly in storage
            if (settings.fontFamily !== normalizedFont) {
                saveSettings();
            }
        } else {
            applyTheme('auto', true, false);
            applyFontSize(1.15, false);
            applyWidth('default', false);
            applyReadingFlow('paged', false);
            applyPageSpread('auto', false);
            applyFontFamily('system', false);
            applyAudioSetting('false', false);
            applyOfflineCtaSetting(true, false);
        }
    } catch (e) {
        applyTheme('auto', true, false);
        applyFontSize(1.15, false);
        applyWidth('default', false);
        applyReadingFlow('paged', false);
        applyPageSpread('auto', false);
        applyFontFamily('system', false);
        applyAudioSetting('false', false);
        applyOfflineCtaSetting(true, false);
    }

    // ==========================================
    // 6. ONBOARDING WIZARD
    // ==========================================
    const wizardDialog = document.getElementById('reader-wizard-dialog');
    const hasCompletedWizard = localStorage.getItem('rs-wizard-completed');

    // Show wizard on first settings click, else show normal settings dialog
    if (btnOpen) {
        btnOpen.addEventListener('click', () => {
            if (localStorage.getItem('rs-wizard-completed')) {
                if (dialog) dialog.showModal();
            } else {
                if (wizardDialog) {
                    wizardDialog.showModal();
                    updateWizardState();
                }
            }
        });
    }
    if (btnClose && dialog) btnClose.addEventListener('click', () => dialog.close());

    let currentStep = 1;
    const totalSteps = 6;
    const wizardSidebar = document.getElementById('wizard-sidebar-graphic');
    const btnNext = document.getElementById('wizard-btn-next');
    const btnPrev = document.getElementById('wizard-btn-prev');
    const btnFinish = document.getElementById('wizard-btn-finish');
    
    // Global hook for the "Run Wizard Again" button inside normal settings
    window.runWelcomeWizard = function() {
        localStorage.removeItem('rs-wizard-completed');
        if (dialog && dialog.open) dialog.close();
        currentStep = 1;
        if (wizardDialog) {
            wizardDialog.showModal();
            updateWizardState();
        }
    };
    
    // Sync wizard inputs with settings inputs
    const wizTheme = document.getElementById('wizard-theme-select');
    const wizWidth = document.getElementById('wizard-width-select');
    const wizFont = document.getElementById('wizard-font-select');
    const wizAudio = document.getElementById('wizard-audio-select');
    const wizCustomTheme = document.getElementById('wizard-custom-theme-toggle');
    
    if (wizTheme) wizTheme.value = currentTheme || 'auto';
    if (wizWidth) wizWidth.value = currentWidth || 'default';
    if (wizFont) wizFont.value = normalizeFontKey(currentFontFamily);
    if (wizAudio) wizAudio.value = currentAutoPlayAudio || 'false';
    if (wizCustomTheme) wizCustomTheme.checked = currentCustomThemeEnabled;

    if (wizTheme) wizTheme.addEventListener('change', (e) => applyTheme(e.target.value, currentCustomThemeEnabled, true));
    if (wizWidth) wizWidth.addEventListener('change', (e) => applyWidth(e.target.value, true));
    if (wizFont) wizFont.addEventListener('change', (e) => applyFontFamily(e.target.value, true));
    if (wizAudio) wizAudio.addEventListener('change', (e) => applyAudioSetting(e.target.value, true));
    if (wizCustomTheme) wizCustomTheme.addEventListener('change', (e) => applyTheme(wizTheme ? wizTheme.value : currentTheme, e.target.checked, true));

    function updateWizardState() {
        for(let i = 1; i <= totalSteps; i++) {
            const stepEl = document.getElementById('wizard-step-' + i);
            if (stepEl) stepEl.style.display = 'none';
        }
        const currentEl = document.getElementById('wizard-step-' + currentStep);
        if (currentEl) currentEl.style.display = 'block';
        
        let cdnUrl = '';
        if (wizardDialog) cdnUrl = wizardDialog.getAttribute('data-cdn-url');
        // Update the decorative sidebar image based on step
        const stepImages = {
            1: cdnUrl + '/raggiesoft-books/library/images/wizard/isabel_oliver_hug.jpg',
            2: cdnUrl + '/raggiesoft-books/library/images/wizard/eleanor_oliver_hug.jpg',
            3: cdnUrl + '/raggiesoft-books/library/images/wizard/sophia_oliver_hug.jpg',
            4: cdnUrl + '/raggiesoft-books/library/images/wizard/sophia_isabel_audio.jpg',
            5: cdnUrl + '/raggiesoft-books/library/images/wizard/eleanor_isabel_twins.jpg',
            6: cdnUrl + '/raggiesoft-books/library/images/wizard/isabel_oliver_hug.jpg'
        };

        if (wizardSidebar && stepImages[currentStep]) {
            wizardSidebar.style.backgroundImage = `url('${stepImages[currentStep]}')`;
        }

        if (btnPrev) btnPrev.style.visibility = currentStep > 1 ? 'visible' : 'hidden';
        
        if (currentStep === totalSteps) {
            if (btnNext) btnNext.style.display = 'none';
            if (btnFinish) btnFinish.style.display = 'block';
        } else {
            if (btnNext) btnNext.style.display = 'block';
            if (btnFinish) btnFinish.style.display = 'none';
        }
    }

    if (btnNext) {
        btnNext.addEventListener('click', () => {
            if (currentStep < totalSteps) {
                currentStep++;
                updateWizardState();
            }
        });
    }

    if (btnPrev) {
        btnPrev.addEventListener('click', () => {
            if (currentStep > 1) {
                currentStep--;
                updateWizardState();
            }
        });
    }

    if (btnFinish) {
        btnFinish.addEventListener('click', () => {
            localStorage.setItem('rs-wizard-completed', 'true');
            window.location.href = "/";
        });
    }

    // ==========================================
    // 7. DEVELOPER THEME TESTER (Easter Egg)
    // ==========================================
    // 5 clicks on the Settings Title opens a secret theme injection tool.
    const readerTitle = document.getElementById('reader-settings-title');
    const devTesterDialog = document.getElementById('dev-theme-tester-dialog');
    const btnCloseDevTester = document.getElementById('close-dev-tester-btn');
    
    if (readerTitle && devTesterDialog) {
        let clickCount = 0;
        let clickTimer = null;
        
        readerTitle.addEventListener('click', () => {
            clickCount++;
            if (clickCount >= 5) {
                if (dialog) dialog.close();
                devTesterDialog.showModal();
                clickCount = 0;
            }
            clearTimeout(clickTimer);
            clickTimer = setTimeout(() => { clickCount = 0; }, 2000);
        });
        
        const revertTheme = () => {
            devTesterDialog.close();
            let meta = document.querySelector('meta[name="stardust-narrative-theme"]');
            if (meta) meta.remove();
            let link = document.getElementById('narrative-theme-css');
            if (link) link.remove();
            applyTheme(themeSelect ? themeSelect.value : 'auto', customThemeToggle ? customThemeToggle.checked : true, false);
        };
        
        if (btnCloseDevTester) btnCloseDevTester.addEventListener('click', revertTheme);
        devTesterDialog.addEventListener('close', revertTheme);
    }
    
    const devThemeInput = document.getElementById('dev-theme-select');
    const devThemeApply = document.getElementById('dev-theme-apply');
    const devThemeForceMode = document.getElementById('dev-theme-force-mode');
    
    if (devThemeApply && devThemeInput && devThemeForceMode) {
        // Every narrative theme supports full Light, Dark, and System Auto modes
        devThemeInput.addEventListener('change', () => {
            devThemeForceMode.disabled = false;
            devThemeForceMode.title = "";
            devThemeForceMode.style.opacity = '1';
        });

        const applyDevPreviewMode = () => {
            const forced = devThemeForceMode.value;
            if (forced === 'light') {
                applyTheme('light', true, false);
            } else if (forced === 'dark') {
                applyTheme('dark', true, false);
            } else {
                applyTheme('auto', true, false);
            }
        };

        devThemeForceMode.addEventListener('change', () => {
            if (document.querySelector('meta[name="stardust-narrative-theme"]')) {
                applyDevPreviewMode();
            }
        });

        devThemeApply.addEventListener('click', () => {
            const themeName = devThemeInput.value.trim();
            if (themeName) {
                let meta = document.querySelector('meta[name="stardust-narrative-theme"]');
                if (!meta) {
                    meta = document.createElement('meta');
                    meta.name = 'stardust-narrative-theme';
                    document.head.appendChild(meta);
                }
                meta.setAttribute('content', themeName);
                
                // Inject the stylesheet dynamically with cache-busted version string
                let link = document.getElementById('narrative-theme-css');
                if (!link) {
                    link = document.createElement('link');
                    link.id = 'narrative-theme-css';
                    link.rel = 'stylesheet';
                    document.head.appendChild(link);
                }
                let cdnUrl = '';
                if (devTesterDialog) cdnUrl = devTesterDialog.getAttribute('data-cdn-url');
                link.href = cdnUrl + '/raggiesoft-books/css/themes/' + themeName + '.css?v=20261114a';
                
                setTimeout(applyDevPreviewMode, 50);
            }
        });
    }

    // ========================================================================
    // 8. LIBRARY VISIBILITY, ONE-TAP OFFLINE BOOK SAVER & PORTABLE BACKUPS
    // ========================================================================
    // 100-Level Cross-Platform Architecture Overview:
    //   1. `rsSaveBookOffline(slug, bookTitle, onProgress)`:
    //      Walks the book's `toc.json` (`eras`, `segments`, and `paths`), asks the
    //      browser for persistent storage (`navigator.storage.persist()`), and saves
    //      every HTML chapter route, cover plate, scene illustration, theme stylesheet,
    //      and timed lyric file into the persistent `'ova-offline-books-v1'` Cache
    //      Storage drawer (skipping `.mp3` streams per Safari CoreMedia HTTP 206 rules).
    //   2. `rsExportReadingBackup()` & `rsImportReadingBackup(rawJsonText)`:
    //      Implements the universal zero-account `raggiesoft-reading-backup.json`
    //      format shared 1:1:1 with Windows (`BookReader.exe`) and macOS/iOS (`BookReader.app`)!
    const OFFLINE_BOOKS_CACHE_NAME = 'ova-offline-books-v1';
    const libraryList = document.getElementById('library-management-list');

    function getSavedOfflineBooksMeta() {
        try {
            const parsed = JSON.parse(localStorage.getItem('rs-offline-books') || '{}');
            return (parsed && typeof parsed === 'object') ? parsed : {};
        } catch (e) {
            return {};
        }
    }

    function setSavedOfflineBooksMeta(mapObj) {
        try {
            localStorage.setItem('rs-offline-books', JSON.stringify(mapObj || {}));
        } catch (e) {}
    }

    // Hides any `.rs-book-card` whose `data-slug` is listed in `localStorage['rs-hidden-books']`.
    const applyHiddenBooks = () => {
        let hiddenBooks = [];
        try {
            hiddenBooks = JSON.parse(localStorage.getItem('rs-hidden-books') || '[]');
        } catch (e) {}

        const cards = document.querySelectorAll('.rs-book-card');
        cards.forEach((card) => {
            if (hiddenBooks.includes(card.dataset.slug)) {
                card.style.display = 'none';
            } else {
                card.style.display = 'flex';
            }
        });
    };
    applyHiddenBooks();

    // Normalizes `toc.json` part URLs (`/raggiesoft-books/books/rachel/...` -> `/rachel/...`)
    function normalizeBookRouteUrl(rawUrl) {
        if (!rawUrl || typeof rawUrl !== 'string') return '';
        let u = rawUrl.trim().replace(/^https?:\/\/books\.raggiesoft\.com/i, '');
        u = u.replace(/^\/raggiesoft-books\/books\//, '/');
        if (!u.startsWith('/')) u = '/' + u;
        return u;
    }

    function normalizeCdnAssetUrl(rawImg, cdnBase) {
        if (!rawImg || typeof rawImg !== 'string') return '';
        let s = rawImg.trim()
            .replace(/\{\{CDN\}\}/g, cdnBase)
            .replace(/\{\{cms\}\}/g, cdnBase);
        if (s.startsWith('http://') || s.startsWith('https://')) return s;
        return cdnBase.replace(/\/+$/, '') + '/' + s.replace(/^\/+/, '');
    }

    // Collects every unique `BookPart` across `eras`, `segments`, and `paths` in `toc.json`
    function collectAllPartsFromToc(toc) {
        const seen = new Set();
        const out = [];
        const walkEras = (erasArr) => {
            if (!Array.isArray(erasArr)) return;
            erasArr.forEach((era) => {
                if (!era || !Array.isArray(era.chapters)) return;
                era.chapters.forEach((chap) => {
                    if (!chap || !Array.isArray(chap.parts)) return;
                    chap.parts.forEach((pt) => {
                        const key = pt && (pt.file_path || pt.url);
                        if (key && !seen.has(key)) {
                            seen.add(key);
                            out.push(pt);
                        }
                    });
                });
            });
        };
        walkEras(toc && toc.eras);
        walkEras(toc && toc.trunk_eras);
        if (toc && toc.segments && typeof toc.segments === 'object') {
            Object.values(toc.segments).forEach((seg) => walkEras(seg && seg.eras));
        }
        if (toc && toc.paths && typeof toc.paths === 'object') {
            Object.values(toc.paths).forEach((seg) => walkEras(seg && seg.eras));
        }
        return out;
    }

    // Computes a deterministic edition fingerprint from either a `catalog.json` item OR a `toc.json` manifest
    // so RaggieSoft Book Reader can detect newly added chapters or prose edits in books saved offline!
    function computeBookRevisionStats(itemOrToc) {
        const ws = (itemOrToc && itemOrToc.word_stats) || {};
        const partCount = Number(ws.part_count) || (itemOrToc ? collectAllPartsFromToc(itemOrToc).length : 0);
        const wordCount = Number(ws.story_word_count) || 0;
        const illustrationCount = Number(itemOrToc && itemOrToc.illustration_count) || 0;
        const pkgBytes = Number(itemOrToc && itemOrToc.ebook_sizes && itemOrToc.ebook_sizes.package_7z_bytes) || 0;
        const contentRev = String((itemOrToc && itemOrToc.content_revision) || '');
        return {
            partCount,
            wordCount,
            illustrationCount,
            pkgBytes,
            contentRev,
            revision: `${contentRev}:${partCount}:${wordCount}:${illustrationCount}:${pkgBytes}`
        };
    }

    // Session-scoped map of offline books that have newer editions on the cloud (`{ [slug]: { slug, title, detailLabel, cloudStats } }`)
    window.__rsOfflineUpdatesMap = window.__rsOfflineUpdatesMap || {};

    // Updates human-friendly storage readout (`#rs-offline-storage-summary`) on `/settings`
    async function refreshOfflineStorageSummary() {
        const summaryEl = document.getElementById('rs-offline-storage-summary');
        if (!summaryEl) return;
        const offlineMeta = getSavedOfflineBooksMeta();
        const savedCount = Object.keys(offlineMeta).length;
        const updateCount = Object.keys(window.__rsOfflineUpdatesMap || {}).filter((s) => Boolean(offlineMeta[s])).length;
        const updateSuffix = updateCount > 0 ? ` • ${updateCount} ${updateCount === 1 ? 'update' : 'updates'} available` : '';
        if (navigator.storage && typeof navigator.storage.estimate === 'function') {
            try {
                const est = await navigator.storage.estimate();
                const usedBytes = (est && est.usage) ? est.usage : 0;
                const usedMb = (usedBytes / (1024 * 1024)).toFixed(1);
                summaryEl.textContent = savedCount > 0
                    ? `${savedCount} ${savedCount === 1 ? 'book' : 'books'} saved offline (${usedMb} MB used)${updateSuffix}`
                    : 'No books saved offline yet';
                return;
            } catch (e) {}
        }
        summaryEl.textContent = savedCount > 0
            ? `${savedCount} ${savedCount === 1 ? 'book' : 'books'} saved offline${updateSuffix}`
            : '';
    }

    // Updates all `[data-rs-save-offline]` buttons and `[data-offline-badge]` cover pills
    // (including warm amber "Update Available" badges when a saved book has new chapters or revisions!)
    function syncOfflineButtonsAndBadges() {
        const offlineMeta = getSavedOfflineBooksMeta();
        const updatesMap = window.__rsOfflineUpdatesMap || {};

        document.querySelectorAll('[data-offline-badge]').forEach((badge) => {
            const slug = badge.getAttribute('data-offline-badge') || '';
            if (!offlineMeta[slug]) {
                badge.style.display = 'none';
                badge.classList.remove('has-update');
                return;
            }
            const upd = updatesMap[slug];
            badge.style.display = 'inline-flex';
            if (upd) {
                badge.classList.add('has-update');
                badge.title = `Update available (${upd.detailLabel}) — open to refresh your offline copy`;
                badge.innerHTML = '<i class="ph-fill ph-arrows-clockwise" aria-hidden="true"></i> Update';
            } else {
                badge.classList.remove('has-update');
                badge.title = 'Saved for offline reading';
                badge.innerHTML = '<i class="ph-fill ph-check-circle" aria-hidden="true"></i> Offline';
            }
        });

        document.querySelectorAll('[data-rs-save-offline]').forEach((btn) => {
            const slug = btn.getAttribute('data-rs-save-offline') || '';
            const labelEl = btn.querySelector('[data-rs-offline-label]');
            const iconEl = btn.querySelector('i');
            const statusEl = slug ? document.querySelector(`[data-rs-offline-status="${slug}"]`) : null;
            if (offlineMeta[slug]) {
                const upd = updatesMap[slug];
                if (upd) {
                    btn.classList.add('rs-btn-update-ready');
                    if (labelEl) labelEl.textContent = `Update Offline Copy (${upd.detailLabel})`;
                    if (iconEl) iconEl.className = 'ph-fill ph-arrows-clockwise';
                    if (statusEl && !btn.disabled) {
                        statusEl.style.display = 'block';
                        statusEl.textContent = `Update available (${upd.detailLabel}). Your reading spot, bookmarks, margin notes, and Story Crossroads choices stay right where you left them.`;
                    }
                } else {
                    btn.classList.remove('rs-btn-update-ready');
                    if (labelEl) labelEl.textContent = 'Saved Offline';
                    if (iconEl) iconEl.className = 'ph-fill ph-check-circle';
                }
            } else {
                btn.classList.remove('rs-btn-update-ready');
                const isCompact = btn.textContent.trim().length <= 16;
                if (labelEl) labelEl.textContent = isCompact ? 'Save Offline' : 'Save for Offline Reading';
                if (iconEl) iconEl.className = 'ph ph-cloud-arrow-down';
            }
        });

        renderOfflineUpdatesOfferBanner();
    }

    // Renders the polite, dismissible "Update Available" offer banner on `/library` and `/settings`
    function renderOfflineUpdatesOfferBanner() {
        const banners = [
            document.getElementById('rs-offline-updates-banner'),
            document.getElementById('rs-settings-offline-updates-banner')
        ].filter(Boolean);
        if (!banners.length) return;

        const offlineMeta = getSavedOfflineBooksMeta();
        const updatesList = Object.values(window.__rsOfflineUpdatesMap || {}).filter((u) => u && offlineMeta[u.slug]);
        const dismissedKey = updatesList.map((u) => `${u.slug}:${u.cloudStats && u.cloudStats.revision}`).sort().join('|');

        let dismissedSig = '';
        try { dismissedSig = sessionStorage.getItem('rs-dismissed-offline-updates') || ''; } catch (e) {}

        banners.forEach((bannerEl) => {
            const isSettingsBanner = bannerEl.id === 'rs-settings-offline-updates-banner';
            if (updatesList.length === 0 || (!isSettingsBanner && dismissedSig && dismissedSig === dismissedKey)) {
                bannerEl.hidden = true;
                bannerEl.innerHTML = '';
                return;
            }

            bannerEl.hidden = false;
            const headingText = updatesList.length === 1
                ? `Update Available: ${updatesList[0].title} (${updatesList[0].detailLabel})`
                : `Updates Available for ${updatesList.length} Saved Offline Books`;
            const summaryNames = updatesList.length > 1
                ? updatesList.map((u) => `${u.title} (${u.detailLabel})`).join(' • ') + ' — '
                : '';

            bannerEl.innerHTML = '';
            const infoDiv = document.createElement('div');
            infoDiv.className = 'rs-offline-updates-info';

            const titleDiv = document.createElement('div');
            titleDiv.className = 'rs-offline-updates-title';
            titleDiv.innerHTML = '<i class="ph-fill ph-arrows-clockwise" aria-hidden="true"></i> ';
            const titleSpan = document.createElement('span');
            titleSpan.textContent = headingText;
            titleDiv.appendChild(titleSpan);

            const subDiv = document.createElement('div');
            subDiv.className = 'rs-offline-updates-sub';
            subDiv.textContent = `${summaryNames}Refresh your offline copy whenever you are ready. Your reading spot, bookmarks, margin notes, and Story Crossroads choices stay untouched.`;

            infoDiv.appendChild(titleDiv);
            infoDiv.appendChild(subDiv);

            const actionsDiv = document.createElement('div');
            actionsDiv.className = 'rs-offline-updates-actions';

            const updateBtn = document.createElement('button');
            updateBtn.type = 'button';
            updateBtn.className = 'rs-btn rs-btn-update-ready';
            updateBtn.style.cssText = 'padding: 0.45rem 0.95rem; font-size: 0.84rem;';
            updateBtn.textContent = updatesList.length === 1 ? 'Update Now' : `Update All (${updatesList.length})`;

            updateBtn.addEventListener('click', async () => {
                updateBtn.disabled = true;
                for (let i = 0; i < updatesList.length; i++) {
                    const item = updatesList[i];
                    updateBtn.textContent = updatesList.length > 1
                        ? `Updating ${i + 1} of ${updatesList.length}…`
                        : 'Updating…';
                    await downloadBookForOffline(item.slug, item.title, (msg) => {
                        subDiv.textContent = msg;
                    });
                }
                updateBtn.disabled = false;
                syncOfflineButtonsAndBadges();
                refreshOfflineStorageSummary();
                if (typeof window.__rsRefreshSettingsOfflineRows === 'function') {
                    window.__rsRefreshSettingsOfflineRows();
                }
            });
            actionsDiv.appendChild(updateBtn);

            if (!isSettingsBanner) {
                const laterBtn = document.createElement('button');
                laterBtn.type = 'button';
                laterBtn.className = 'rs-btn';
                laterBtn.style.cssText = 'padding: 0.45rem 0.8rem; font-size: 0.82rem;';
                laterBtn.textContent = 'Later';
                laterBtn.addEventListener('click', () => {
                    try { sessionStorage.setItem('rs-dismissed-offline-updates', dismissedKey); } catch (e) {}
                    bannerEl.hidden = true;
                });
                actionsDiv.appendChild(laterBtn);
            }

            bannerEl.appendChild(infoDiv);
            bannerEl.appendChild(actionsDiv);
        });
    }

    async function downloadBookForOffline(slug, bookTitle, onProgress) {
        if (!slug || !('caches' in window)) return false;
        const cdnBase = (document.body && document.body.dataset && document.body.dataset.cdnUrl) || 'https://assets.raggiesoft.com';
        try {
            if (navigator.storage && typeof navigator.storage.persist === 'function') {
                try { await navigator.storage.persist(); } catch (e) {}
            }
            if (typeof onProgress === 'function') onProgress('Loading latest table of contents…');

            // Fetch `toc.json` with `cache: 'reload'` so updating an offline book ALWAYS grabs
            // the newest published chapters and prose revisions rather than stale HTTP disk cache!
            const tocUrl = `${cdnBase}/raggiesoft-books/books/${slug}/toc.json`;
            const tocRes = await fetch(tocUrl, { mode: 'cors', cache: 'reload' });
            if (!tocRes.ok) throw new Error('Unable to load book manifest.');
            const tocClone = tocRes.clone();
            const toc = await tocRes.json();

            // Also inspect live `catalog.json` if reachable so `pkgBytes` & `content_revision` match 1:1
            let catalogEntry = null;
            try {
                const catRes = await fetch(`${cdnBase}/raggiesoft-books/books/catalog.json`, { mode: 'cors', cache: 'no-cache' });
                if (catRes.ok) {
                    const catArr = await catRes.json();
                    if (Array.isArray(catArr)) {
                        catalogEntry = catArr.find((b) => b && b.slug === slug) || null;
                    }
                }
            } catch (e) {}

            const cache = await caches.open(OFFLINE_BOOKS_CACHE_NAME);
            await cache.put(tocUrl, tocClone);

            const urlsSet = new Set([
                `/${slug}`,
                `/${slug}/toc`,
                `/${slug}/illustrations`,
                `${cdnBase}/raggiesoft-books/images/covers/2x3/${slug}.jpg`,
                `${cdnBase}/raggiesoft-books/images/covers/og/${slug}.jpg`
            ]);
            if (Array.isArray(toc.crossroads) && toc.crossroads.length > 0) {
                urlsSet.add(`/${slug}/story-map`);
            }
            if (toc.theme || toc.series_theme) {
                const tSlug = String(toc.theme || toc.series_theme).trim();
                if (tSlug && tSlug !== 'light' && tSlug !== 'dark') {
                    urlsSet.add(`${cdnBase}/raggiesoft-books/css/themes/${tSlug}.css?v=20261114a`);
                }
            }

            const allParts = collectAllPartsFromToc(toc);
            allParts.forEach((pt) => {
                if (!pt) return;
                const cleanUrl = normalizeBookRouteUrl(pt.url || '');
                if (cleanUrl) {
                    urlsSet.add(cleanUrl);
                    // Also include single-part stripped URL variant if `/part-1-` appears
                    if (cleanUrl.includes('/part-1-')) {
                        urlsSet.add(cleanUrl.replace(/\/part-1-([^/]+)$/, '/$1'));
                    }
                }
                if (pt.theme && pt.theme !== 'light' && pt.theme !== 'dark') {
                    urlsSet.add(`${cdnBase}/raggiesoft-books/css/themes/${pt.theme}.css?v=20261114a`);
                }
                if (pt.image) {
                    const u = normalizeCdnAssetUrl(pt.image, cdnBase);
                    if (u) urlsSet.add(u);
                }
                if (Array.isArray(pt.images)) {
                    pt.images.forEach((rawImg) => {
                        const src = (rawImg && typeof rawImg === 'object') ? rawImg.src : rawImg;
                        const u = normalizeCdnAssetUrl(src, cdnBase);
                        if (u) urlsSet.add(u);
                    });
                }
            });

            const urlsList = Array.from(urlsSet).filter((u) => !/\.(mp3|wav|ogg|flac|m4a|epub|pdf|7z|zip)$/i.test(u));
            let completed = 0;
            const total = urlsList.length;
            const batchSize = 4;

            for (let i = 0; i < total; i += batchSize) {
                const slice = urlsList.slice(i, i + batchSize);
                await Promise.all(slice.map(async (targetUrl) => {
                    try {
                        const isCrossOrigin = targetUrl.startsWith('http') && !targetUrl.startsWith(window.location.origin);
                        const resp = await fetch(
                            targetUrl,
                            isCrossOrigin
                                ? { mode: 'cors', cache: 'reload' }
                                : { credentials: 'same-origin', cache: 'reload' }
                        );
                        if (resp && resp.status === 200) {
                            await cache.put(targetUrl, resp.clone());
                        }
                    } catch (err) {}
                    completed++;
                }));
                if (typeof onProgress === 'function') {
                    onProgress(`Saving offline (${Math.min(completed, total)} of ${total} items)…`);
                }
            }

            // Purge any stale older copies of this book's routes/images in `ova-dynamic-*` or `ova-images-*`
            // so `caches.match()` always serves the newly refreshed edition in `OFFLINE_BOOKS_CACHE_NAME`!
            try {
                const allCacheNames = await caches.keys();
                const transientNames = allCacheNames.filter((k) => k.startsWith('ova-dynamic-') || k.startsWith('ova-images-'));
                for (const cName of transientNames) {
                    const cBin = await caches.open(cName);
                    const reqs = await cBin.keys();
                    for (const req of reqs) {
                        if (
                            req.url.includes(`/${slug}/`) ||
                            req.url.endsWith(`/${slug}`) ||
                            req.url.includes(`/books/${slug}/`) ||
                            req.url.includes(`/covers/2x3/${slug}.jpg`) ||
                            req.url.includes(`/covers/og/${slug}.jpg`)
                        ) {
                            await cBin.delete(req);
                        }
                    }
                }
            } catch (e) {}

            const revStats = computeBookRevisionStats(catalogEntry || toc);
            const meta = getSavedOfflineBooksMeta();
            meta[slug] = {
                title: bookTitle || toc.series_title || slug,
                chapterCount: revStats.partCount || allParts.length,
                wordCount: revStats.wordCount,
                illustrationCount: revStats.illustrationCount,
                pkgBytes: revStats.pkgBytes,
                revision: revStats.revision,
                savedAt: new Date().toISOString()
            };
            if (window.__rsOfflineUpdatesMap) {
                delete window.__rsOfflineUpdatesMap[slug];
            }
            setSavedOfflineBooksMeta(meta);
            syncOfflineButtonsAndBadges();
            refreshOfflineStorageSummary();
            if (typeof window.__rsRefreshSettingsOfflineRows === 'function') {
                window.__rsRefreshSettingsOfflineRows();
            }
            if (typeof onProgress === 'function') {
                onProgress(`Saved latest edition of "${meta[slug].title}" (${meta[slug].chapterCount} chapters) for offline reading.`);
            }
            return true;
        } catch (e) {
            console.error('Failed to save book offline:', e);
            if (typeof onProgress === 'function') {
                onProgress('Could not finish saving offline. Please check your internet connection.');
            }
            return false;
        }
    }

    // Checks live `catalog.json` against `localStorage['rs-offline-books']` (and cached `toc.json`
    // for books saved before v2.2.0) to offer gentle one-click updates when new chapters or edits arrive!
    async function checkForOfflineBookUpdates() {
        if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
        const offlineMeta = getSavedOfflineBooksMeta();
        const savedSlugs = Object.keys(offlineMeta);
        if (savedSlugs.length === 0) return;

        const cdnBase = (document.body && document.body.dataset && document.body.dataset.cdnUrl) || 'https://assets.raggiesoft.com';
        try {
            const res = await fetch(`${cdnBase}/raggiesoft-books/books/catalog.json`, { mode: 'cors', cache: 'no-cache' });
            if (!res.ok) return;
            const catalogArr = await res.json();
            if (!Array.isArray(catalogArr)) return;

            const bySlug = {};
            catalogArr.forEach((b) => {
                if (b && b.slug) bySlug[b.slug] = b;
            });

            let metaMutated = false;
            const nextUpdates = {};

            for (const slug of savedSlugs) {
                const cloudBook = bySlug[slug];
                const savedEntry = offlineMeta[slug];
                if (!cloudBook || !savedEntry) continue;

                const cloudStats = computeBookRevisionStats(cloudBook);
                let savedRevision = savedEntry.revision || '';
                let baselineChapters = Number(savedEntry.chapterCount) || 0;
                let baselineWords = Number(savedEntry.wordCount) || 0;

                // Backwards-compatible migration for books saved offline before `revision` existed:
                // inspect the locally cached `toc.json` in `ova-offline-books-v1` to compare chapter & word counts!
                if (!savedRevision && 'caches' in window) {
                    try {
                        const cache = await caches.open(OFFLINE_BOOKS_CACHE_NAME);
                        const cachedTocResp = await cache.match(`${cdnBase}/raggiesoft-books/books/${slug}/toc.json`);
                        if (cachedTocResp) {
                            const cachedToc = await cachedTocResp.json();
                            const cachedStats = computeBookRevisionStats(cachedToc);
                            baselineChapters = cachedStats.partCount || baselineChapters;
                            baselineWords = cachedStats.wordCount || baselineWords;
                            if (baselineChapters === cloudStats.partCount && baselineWords === cloudStats.wordCount) {
                                // Already up to date with current cloud edition — stamp `revision` silently!
                                savedEntry.chapterCount = cloudStats.partCount;
                                savedEntry.wordCount = cloudStats.wordCount;
                                savedEntry.illustrationCount = cloudStats.illustrationCount;
                                savedEntry.pkgBytes = cloudStats.pkgBytes;
                                savedEntry.revision = cloudStats.revision;
                                savedRevision = cloudStats.revision;
                                metaMutated = true;
                            }
                        }
                    } catch (e) {}
                }

                const hasUpdate = savedRevision
                    ? (savedRevision !== cloudStats.revision)
                    : (baselineChapters > 0 && baselineChapters !== cloudStats.partCount);

                if (hasUpdate) {
                    const diffChapters = cloudStats.partCount - baselineChapters;
                    const detailLabel = diffChapters > 0
                        ? `+${diffChapters} new ${diffChapters === 1 ? 'chapter' : 'chapters'}`
                        : 'Revised edition';
                    nextUpdates[slug] = {
                        slug,
                        title: cloudBook.title || savedEntry.title || slug,
                        detailLabel,
                        cloudStats
                    };
                }
            }

            if (metaMutated) {
                setSavedOfflineBooksMeta(offlineMeta);
            }
            window.__rsOfflineUpdatesMap = nextUpdates;
            syncOfflineButtonsAndBadges();
            refreshOfflineStorageSummary();
            if (typeof window.__rsRefreshSettingsOfflineRows === 'function') {
                window.__rsRefreshSettingsOfflineRows();
            }
        } catch (e) {
            // Silently ignore when offline or on captive portal Wi-Fi
        }
    }

    // Connects to the Cache API directly to purge stored books across all cache drawers
    async function removeBookFromOffline(slug) {
        if (!slug) return;
        try {
            if ('caches' in window) {
                const allKeys = await caches.keys();
                const cacheKeys = allKeys.filter((k) =>
                    k === OFFLINE_BOOKS_CACHE_NAME ||
                    k.startsWith('ova-dynamic-') ||
                    k.startsWith('ova-images-')
                );
                for (const cName of cacheKeys) {
                    const cache = await caches.open(cName);
                    const reqs = await cache.keys();
                    for (const req of reqs) {
                        if (
                            req.url.includes(`/${slug}/`) ||
                            req.url.endsWith(`/${slug}`) ||
                            req.url.includes(`/books/${slug}/`) ||
                            req.url.includes(`/covers/2x3/${slug}.jpg`) ||
                            req.url.includes(`/covers/og/${slug}.jpg`)
                        ) {
                            await cache.delete(req);
                        }
                    }
                }
            }
        } catch (e) {
            console.error('Failed to remove book from cache:', e);
        }
        const meta = getSavedOfflineBooksMeta();
        delete meta[slug];
        if (window.__rsOfflineUpdatesMap) {
            delete window.__rsOfflineUpdatesMap[slug];
        }
        setSavedOfflineBooksMeta(meta);
        syncOfflineButtonsAndBadges();
        refreshOfflineStorageSummary();
        if (typeof window.__rsRefreshSettingsOfflineRows === 'function') {
            window.__rsRefreshSettingsOfflineRows();
        }
    }

    window.rsSaveBookOffline = downloadBookForOffline;
    window.rsRemoveBookOffline = removeBookFromOffline;
    window.rsCheckOfflineBookUpdates = checkForOfflineBookUpdates;

    if (!window.__rsOnlineUpdateListenerBound) {
        window.__rsOnlineUpdateListenerBound = true;
        window.addEventListener('online', () => {
            checkForOfflineBookUpdates();
        });
    }

    // Bind one-tap `[data-rs-save-offline]` buttons on `/<series>` and `/<series>/toc`
    document.querySelectorAll('[data-rs-save-offline]').forEach((btn) => {
        if (btn.dataset.offlineBound === 'true') return;
        btn.dataset.offlineBound = 'true';
        btn.addEventListener('click', async () => {
            const slug = btn.getAttribute('data-rs-save-offline') || '';
            const title = btn.getAttribute('data-rs-book-title') || slug;
            if (!slug || btn.disabled) return;
            const statusEl = document.querySelector(`[data-rs-offline-status="${slug}"]`);
            const labelEl = btn.querySelector('[data-rs-offline-label]');
            btn.disabled = true;
            if (statusEl) statusEl.style.display = 'block';
            await downloadBookForOffline(slug, title, (msg) => {
                if (statusEl) statusEl.textContent = msg;
                if (labelEl && msg.startsWith('Saving')) labelEl.textContent = 'Saving…';
            });
            btn.disabled = false;
            syncOfflineButtonsAndBadges();
        });
    });

    syncOfflineButtonsAndBadges();
    refreshOfflineStorageSummary();
    checkForOfflineBookUpdates();

    if (libraryList && libraryList.children.length === 0) {
        const cdnBase = (document.body && document.body.dataset && document.body.dataset.cdnUrl) || 'https://assets.raggiesoft.com';
        fetch(`${cdnBase}/raggiesoft-books/books/catalog.json`, { mode: 'cors', cache: 'no-cache' })
            .then((res) => res.json())
            .then((books) => {
                let hiddenBooks = [];
                try { hiddenBooks = JSON.parse(localStorage.getItem('rs-hidden-books') || '[]'); } catch (e) {}
                const rowSyncCallbacks = [];

                books.forEach((book) => {
                    const isHidden = hiddenBooks.includes(book.slug);
                    const offlineMeta = getSavedOfflineBooksMeta();
                    const isSavedOffline = Boolean(offlineMeta[book.slug]);

                    const item = document.createElement('div');
                    item.style.cssText = 'display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 0.75rem; padding: 0.75rem 0.9rem; background: var(--rs-bg); border: 1px solid var(--rs-border); border-radius: 10px;';

                    const infoCol = document.createElement('div');
                    infoCol.style.cssText = 'flex: 1 1 200px; min-width: 0;';
                    const titleDiv = document.createElement('div');
                    titleDiv.style.cssText = 'font-weight: 700; color: var(--rs-heading); font-size: 0.95rem;';
                    titleDiv.textContent = book.title;
                    const subDiv = document.createElement('div');
                    subDiv.style.cssText = 'font-size: 0.78rem; color: var(--rs-text-muted); margin-top: 0.12rem;';
                    subDiv.textContent = isSavedOffline ? 'Saved on this device for offline reading' : 'Streams online as you read';
                    infoCol.appendChild(titleDiv);
                    infoCol.appendChild(subDiv);

                    const controlsCol = document.createElement('div');
                    controlsCol.style.cssText = 'display: inline-flex; flex-wrap: wrap; align-items: center; gap: 0.5rem; flex-shrink: 0;';

                    const updateCopyBtn = document.createElement('button');
                    updateCopyBtn.type = 'button';
                    updateCopyBtn.className = 'rs-btn rs-btn-update-ready';
                    updateCopyBtn.style.cssText = 'padding: 0.35rem 0.7rem; font-size: 0.78rem; display: none;';
                    updateCopyBtn.textContent = 'Update Copy';

                    const offlineBtn = document.createElement('button');
                    offlineBtn.type = 'button';
                    offlineBtn.className = 'rs-btn';
                    offlineBtn.style.cssText = 'padding: 0.35rem 0.7rem; font-size: 0.78rem; font-weight: 700;';
                    const syncRowOfflineBtn = () => {
                        const savedEntry = getSavedOfflineBooksMeta()[book.slug];
                        const savedNow = Boolean(savedEntry);
                        const upd = savedNow && window.__rsOfflineUpdatesMap ? window.__rsOfflineUpdatesMap[book.slug] : null;
                        offlineBtn.textContent = savedNow ? 'Remove Offline' : 'Save Offline';
                        if (upd) {
                            updateCopyBtn.style.display = 'inline-flex';
                            updateCopyBtn.textContent = `Update (${upd.detailLabel})`;
                            subDiv.textContent = `Update available (${upd.detailLabel}) • Your reading spot & notes stay safe`;
                        } else {
                            updateCopyBtn.style.display = 'none';
                            subDiv.textContent = savedNow ? 'Saved on this device for offline reading' : 'Streams online as you read';
                        }
                    };
                    rowSyncCallbacks.push(syncRowOfflineBtn);
                    syncRowOfflineBtn();

                    updateCopyBtn.addEventListener('click', async () => {
                        updateCopyBtn.disabled = true;
                        offlineBtn.disabled = true;
                        await downloadBookForOffline(book.slug, book.title, (msg) => {
                            subDiv.textContent = msg;
                            updateCopyBtn.textContent = 'Updating…';
                        });
                        updateCopyBtn.disabled = false;
                        offlineBtn.disabled = false;
                        syncRowOfflineBtn();
                    });

                    offlineBtn.addEventListener('click', async () => {
                        offlineBtn.disabled = true;
                        updateCopyBtn.disabled = true;
                        const savedNow = Boolean(getSavedOfflineBooksMeta()[book.slug]);
                        if (savedNow) {
                            offlineBtn.textContent = 'Removing…';
                            await removeBookFromOffline(book.slug);
                        } else {
                            await downloadBookForOffline(book.slug, book.title, (msg) => {
                                subDiv.textContent = msg;
                                offlineBtn.textContent = 'Saving…';
                            });
                        }
                        offlineBtn.disabled = false;
                        updateCopyBtn.disabled = false;
                        syncRowOfflineBtn();
                    });

                    // Shelf visibility toggle switch
                    const label = document.createElement('label');
                    label.title = 'Show or hide on your personal bookshelf';
                    label.style.cssText = 'position: relative; display: inline-block; width: 44px; height: 24px; cursor: pointer;';

                    const checkbox = document.createElement('input');
                    checkbox.type = 'checkbox';
                    checkbox.checked = !isHidden;
                    checkbox.setAttribute('aria-label', 'Show ' + book.title + ' on bookshelf');
                    checkbox.style.cssText = 'opacity: 0; width: 0; height: 0;';

                    const slider = document.createElement('span');
                    slider.style.cssText = 'position: absolute; cursor: pointer; top: 0; left: 0; right: 0; bottom: 0; background-color: var(--rs-border); transition: .25s; border-radius: 24px;';

                    const knob = document.createElement('span');
                    knob.style.cssText = 'position: absolute; height: 18px; width: 18px; left: 3px; bottom: 3px; background-color: white; transition: .25s; border-radius: 50%;';

                    const updateSwitchUI = () => {
                        if (checkbox.checked) {
                            slider.style.backgroundColor = 'var(--rs-primary)';
                            knob.style.transform = 'translateX(20px)';
                        } else {
                            slider.style.backgroundColor = 'var(--rs-border)';
                            knob.style.transform = 'translateX(0)';
                        }
                    };
                    updateSwitchUI();

                    checkbox.addEventListener('change', async (e) => {
                        updateSwitchUI();
                        let currentHidden = [];
                        try { currentHidden = JSON.parse(localStorage.getItem('rs-hidden-books') || '[]'); } catch (err) {}
                        if (!e.target.checked) {
                            if (!currentHidden.includes(book.slug)) currentHidden.push(book.slug);
                        } else {
                            currentHidden = currentHidden.filter((s) => s !== book.slug);
                        }
                        localStorage.setItem('rs-hidden-books', JSON.stringify(currentHidden));
                        applyHiddenBooks();
                    });

                    slider.appendChild(knob);
                    label.appendChild(checkbox);
                    label.appendChild(slider);

                    controlsCol.appendChild(updateCopyBtn);
                    controlsCol.appendChild(offlineBtn);
                    controlsCol.appendChild(label);
                    item.appendChild(infoCol);
                    item.appendChild(controlsCol);
                    libraryList.appendChild(item);
                });

                window.__rsRefreshSettingsOfflineRows = () => {
                    rowSyncCallbacks.forEach((fn) => fn());
                };
            })
            .catch((err) => console.error('Could not load catalog for management', err));
    }

    // ========================================================================
    // 8B. ZERO-ACCOUNT PORTABLE READING BACKUP (`raggiesoft-reading-backup.json`)
    // ========================================================================
    function buildPortableReadingBackupObject() {
        let rawSettings = {};
        try { rawSettings = JSON.parse(localStorage.getItem('reader-settings') || '{}') || {}; } catch (e) {}
        const fontRem = parseFloat(rawSettings.fontSize) || 1.15;
        const fontScalePct = Math.round((fontRem / 1.15) * 100);
        const lineSpacing = localStorage.getItem('rs-line-height') || '1.8';

        let rawBookmarks = [];
        try { rawBookmarks = JSON.parse(localStorage.getItem('rs-bookmarks') || '[]') || []; } catch (e) {}
        const cleanBookmarks = Array.isArray(rawBookmarks) ? rawBookmarks.map((b) => ({
            series: String((b && b.series) || ''),
            filePath: String((b && b.filePath) || ''),
            url: String((b && b.url) || ''),
            title: String((b && b.title) || ''),
            savedAt: (b && b.savedAt) ? String(b.savedAt) : new Date((b && b.date) || Date.now()).toISOString()
        })) : [];

        let readingProgress = {};
        try { readingProgress = JSON.parse(localStorage.getItem('rs-reading-progress') || '{}') || {}; } catch (e) {}

        // Gather all `rs-story-choices-<slug>` keys + `rs_cx_<slug>` cookies into `{ "<bookSlug>": { "<cxId>": "<optId>" } }`
        const crossroadsChoices = {};
        try {
            for (let i = 0; i < localStorage.length; i++) {
                const k = localStorage.key(i);
                if (k && k.startsWith('rs-story-choices-')) {
                    const slug = k.substring('rs-story-choices-'.length);
                    const parsed = JSON.parse(localStorage.getItem(k) || '{}');
                    if (slug && parsed && typeof parsed === 'object' && Object.keys(parsed).length > 0) {
                        crossroadsChoices[slug] = parsed;
                    }
                }
            }
            document.cookie.split('; ').forEach((row) => {
                if (row.startsWith('rs_cx_')) {
                    const eq = row.indexOf('=');
                    if (eq > 6) {
                        const slug = row.substring(6, eq);
                        const parsed = JSON.parse(decodeURIComponent(row.substring(eq + 1)));
                        if (slug && parsed && typeof parsed === 'object' && Object.keys(parsed).length > 0) {
                            crossroadsChoices[slug] = Object.assign({}, crossroadsChoices[slug] || {}, parsed);
                        }
                    }
                }
            });
        } catch (e) {}

        let hiddenBooks = [];
        try { hiddenBooks = JSON.parse(localStorage.getItem('rs-hidden-books') || '[]') || []; } catch (e) {}

        let highlights = [];
        try { highlights = JSON.parse(localStorage.getItem('rs-highlights') || '[]') || []; } catch (e) {}

        let readingJournal = {};
        try { readingJournal = JSON.parse(localStorage.getItem('rs-reading-journal') || '{}') || {}; } catch (e) {}

        let readingQueue = [];
        try { readingQueue = JSON.parse(localStorage.getItem('rs-reading-queue') || '[]') || []; } catch (e) {}

        let storyWalkthroughs = {};
        try { storyWalkthroughs = JSON.parse(localStorage.getItem('rs-story-walkthroughs') || '{}') || {}; } catch (e) {}

        let completedPerspectives = {};
        try { completedPerspectives = JSON.parse(localStorage.getItem('rs-perspectives-read') || '{}') || {}; } catch (e) {}

        return {
            format: 'raggiesoft-reading-backup',
            version: 2,
            exportedAt: new Date().toISOString(),
            preferences: {
                theme: String(rawSettings.theme || 'auto'),
                fontFamily: normalizeFontKey(rawSettings.fontFamily || 'system'),
                fontScalePercent: fontScalePct,
                lineSpacing: String(lineSpacing),
                pageWidth: String(rawSettings.width || 'default'),
                readingFlow: (rawSettings.readingFlow === 'scroll') ? 'scroll' : 'paged',
                pageSpread: (rawSettings.pageSpread === 'single') ? 'single' : 'auto',
                lineFocusMode: (rawSettings.lineFocusMode === 'narrow' || rawSettings.lineFocusMode === 'wide') ? rawSettings.lineFocusMode : 'off',
                footerStatusMode: (rawSettings.footerStatusMode === 'time' || rawSettings.footerStatusMode === 'minimal') ? rawSettings.footerStatusMode : 'pages',
                sidebarCollapsed: localStorage.getItem('rs-sidebar-collapsed') === '1',
                translationMode: String(rawSettings.translationMode || 'original'),
                customThemeEnabled: rawSettings.customThemeEnabled !== false,
                eveningWindDown: Boolean(rawSettings.eveningWindDown),
                unrollDestinationSigns: Boolean(rawSettings.unrollDestinationSigns),
                readAloudRate: parseFloat(rawSettings.readAloudRate) || 1.0
            },
            bookmarks: cleanBookmarks,
            highlights: Array.isArray(highlights) ? highlights : [],
            readingProgress: (readingProgress && typeof readingProgress === 'object') ? readingProgress : {},
            readingJournal: (readingJournal && typeof readingJournal === 'object') ? readingJournal : {},
            crossroadsChoices: crossroadsChoices,
            completedPerspectives: (completedPerspectives && typeof completedPerspectives === 'object') ? completedPerspectives : {},
            storyWalkthroughs: (storyWalkthroughs && typeof storyWalkthroughs === 'object') ? storyWalkthroughs : {},
            readingQueue: Array.isArray(readingQueue) ? readingQueue : [],
            hiddenBooks: Array.isArray(hiddenBooks) ? hiddenBooks : []
        };
    }

    function exportPortableReadingBackup() {
        const payload = buildPortableReadingBackupObject();
        const jsonStr = JSON.stringify(payload, null, 2);
        const blob = new Blob([jsonStr], { type: 'application/json;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'raggiesoft-reading-backup.json';
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1500);
        return payload;
    }

    function importPortableReadingBackup(rawJsonText) {
        const parsed = JSON.parse(rawJsonText);
        if (!parsed || typeof parsed !== 'object' || parsed.format !== 'raggiesoft-reading-backup') {
            throw new Error('This file is not a valid RaggieSoft Reading Backup.');
        }

        if (parsed.preferences && typeof parsed.preferences === 'object') {
            const p = parsed.preferences;
            let existing = {};
            try { existing = JSON.parse(localStorage.getItem('reader-settings') || '{}') || {}; } catch (e) {}
            const scalePct = Number(p.fontScalePercent) || 100;
            const remSize = Math.min(2.5, Math.max(0.85, Math.round(((scalePct / 100) * 1.15) * 100) / 100));
            const merged = Object.assign({}, existing, {
                theme: String(p.theme || existing.theme || 'auto'),
                fontFamily: normalizeFontKey(p.fontFamily || existing.fontFamily || 'system'),
                fontSize: remSize,
                width: String(p.pageWidth || existing.width || 'default'),
                readingFlow: (p.readingFlow === 'scroll' || p.readingFlow === 'paged') ? p.readingFlow : ((existing.readingFlow === 'scroll') ? 'scroll' : 'paged'),
                pageSpread: (p.pageSpread === 'single' || p.pageSpread === 'auto') ? p.pageSpread : ((existing.pageSpread === 'single') ? 'single' : 'auto'),
                lineFocusMode: (p.lineFocusMode === 'narrow' || p.lineFocusMode === 'wide' || p.lineFocusMode === 'off') ? p.lineFocusMode : (existing.lineFocusMode || 'off'),
                footerStatusMode: (p.footerStatusMode === 'time' || p.footerStatusMode === 'minimal' || p.footerStatusMode === 'pages') ? p.footerStatusMode : (existing.footerStatusMode || 'pages'),
                translationMode: String(p.translationMode || existing.translationMode || 'original'),
                customThemeEnabled: p.customThemeEnabled !== false,
                eveningWindDown: p.eveningWindDown !== undefined ? Boolean(p.eveningWindDown) : Boolean(existing.eveningWindDown),
                unrollDestinationSigns: p.unrollDestinationSigns !== undefined ? Boolean(p.unrollDestinationSigns) : Boolean(existing.unrollDestinationSigns),
                readAloudRate: p.readAloudRate ? (parseFloat(p.readAloudRate) || 1.0) : (parseFloat(existing.readAloudRate) || 1.0)
            });
            localStorage.setItem('reader-settings', JSON.stringify(merged));
            if (p.lineSpacing) {
                localStorage.setItem('rs-line-height', String(p.lineSpacing));
                applyLineHeight(String(p.lineSpacing), false);
            }
            applyTheme(merged.theme, merged.customThemeEnabled, false);
            applyFontFamily(merged.fontFamily, false);
            applyFontSize(merged.fontSize, false);
            applyWidth(merged.width, false);
            applyReadingFlow(merged.readingFlow, false);
            applyPageSpread(merged.pageSpread, false);
            if (typeof p.sidebarCollapsed === 'boolean') {
                localStorage.setItem('rs-sidebar-collapsed', p.sidebarCollapsed ? '1' : '0');
                if (p.sidebarCollapsed) document.documentElement.setAttribute('data-sidebar-collapsed', 'true');
                else document.documentElement.removeAttribute('data-sidebar-collapsed');
            }
            if (typeof window.rsApplyLineFocusMode === 'function') {
                window.rsApplyLineFocusMode(merged.lineFocusMode);
            }
        }

        if (Array.isArray(parsed.highlights)) {
            let existingHl = [];
            try { existingHl = JSON.parse(localStorage.getItem('rs-highlights') || '[]') || []; } catch (e) {}
            const seenIds = new Set(existingHl.map((h) => h && h.id).filter(Boolean));
            parsed.highlights.forEach((h) => {
                if (!h || typeof h !== 'object' || !h.quoteText) return;
                const hid = String(h.id || ('hl-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7)));
                if (!seenIds.has(hid)) {
                    seenIds.add(hid);
                    existingHl.push({
                        id: hid,
                        bookSlug: String(h.bookSlug || h.series || ''),
                        seriesTitle: String(h.seriesTitle || h.bookSlug || ''),
                        filePath: String(h.filePath || ''),
                        url: String(h.url || ''),
                        partTitle: String(h.partTitle || 'Chapter'),
                        paragraphIndex: Number(h.paragraphIndex) || 0,
                        quoteText: String(h.quoteText || ''),
                        note: String(h.note || ''),
                        color: String(h.color || 'amber'),
                        createdAt: String(h.createdAt || new Date().toISOString())
                    });
                }
            });
            localStorage.setItem('rs-highlights', JSON.stringify(existingHl));
        }

        if (parsed.readingJournal && typeof parsed.readingJournal === 'object') {
            let curJ = {};
            try { curJ = JSON.parse(localStorage.getItem('rs-reading-journal') || '{}') || {}; } catch (e) {}
            const incJ = parsed.readingJournal;
            const mergedCompleted = Object.assign({}, curJ.completedParts || {});
            if (incJ.completedParts && typeof incJ.completedParts === 'object') {
                Object.keys(incJ.completedParts).forEach((b) => {
                    const arr = Array.from(new Set([...(mergedCompleted[b] || []), ...(Array.isArray(incJ.completedParts[b]) ? incJ.completedParts[b] : [])]));
                    mergedCompleted[b] = arr;
                });
            }
            const mergedRoutes = Object.assign({}, curJ.exploredRoutes || {});
            if (incJ.exploredRoutes && typeof incJ.exploredRoutes === 'object') {
                Object.keys(incJ.exploredRoutes).forEach((b) => {
                    const arr = Array.from(new Set([...(mergedRoutes[b] || []), ...(Array.isArray(incJ.exploredRoutes[b]) ? incJ.exploredRoutes[b] : [])]));
                    mergedRoutes[b] = arr;
                });
            }
            const mergedJournal = {
                totalReadingMinutes: Math.max(Number(curJ.totalReadingMinutes) || 0, Number(incJ.totalReadingMinutes) || 0),
                completedParts: mergedCompleted,
                exploredRoutes: mergedRoutes,
                sessionsByDate: Object.assign({}, curJ.sessionsByDate || {}, incJ.sessionsByDate || {})
            };
            localStorage.setItem('rs-reading-journal', JSON.stringify(mergedJournal));
        }

        if (Array.isArray(parsed.bookmarks)) {
            const normBm = parsed.bookmarks.map((b) => ({
                series: String((b && b.series) || ''),
                filePath: String((b && b.filePath) || ''),
                url: String((b && b.url) || ((b && b.series) ? ('/' + b.series) : '/library')),
                title: String((b && b.title) || 'Saved Chapter'),
                date: (b && b.savedAt) ? (Date.parse(b.savedAt) || Date.now()) : Date.now(),
                savedAt: String((b && b.savedAt) || new Date().toISOString())
            }));
            localStorage.setItem('rs-bookmarks', JSON.stringify(normBm));
        }

        if (parsed.readingProgress && typeof parsed.readingProgress === 'object') {
            let currentProg = {};
            try { currentProg = JSON.parse(localStorage.getItem('rs-reading-progress') || '{}') || {}; } catch (e) {}
            const mergedProg = Object.assign({}, currentProg, parsed.readingProgress);
            localStorage.setItem('rs-reading-progress', JSON.stringify(mergedProg));

            // Update `rs-last-read` to the most recently updated book in the backup if available
            let newestUrl = '';
            let newestTs = 0;
            Object.keys(mergedProg).forEach((slug) => {
                const entry = mergedProg[slug];
                if (!entry || typeof entry !== 'object') return;
                const ts = entry.updatedAt ? (Date.parse(entry.updatedAt) || 0) : 0;
                const candidateUrl = entry.url || ('/' + slug);
                if (ts >= newestTs && candidateUrl) {
                    newestTs = ts;
                    newestUrl = candidateUrl;
                }
            });
            if (newestUrl) {
                localStorage.setItem('rs-last-read', newestUrl);
            }
        }

        if (parsed.crossroadsChoices && typeof parsed.crossroadsChoices === 'object') {
            Object.keys(parsed.crossroadsChoices).forEach((slug) => {
                const safeSlug = String(slug).replace(/[^a-z0-9_-]/gi, '_');
                const mapObj = parsed.crossroadsChoices[slug];
                if (safeSlug && mapObj && typeof mapObj === 'object' && Object.keys(mapObj).length > 0) {
                    localStorage.setItem('rs-story-choices-' + safeSlug, JSON.stringify(mapObj));
                    document.cookie = 'rs_cx_' + safeSlug + '=' + encodeURIComponent(JSON.stringify(mapObj)) + '; path=/; max-age=31536000; SameSite=Lax';
                }
            });
        }

        if (Array.isArray(parsed.readingQueue)) {
            const cleanQ = Array.from(new Set(parsed.readingQueue.map((s) => String(s || '').trim()).filter(Boolean)));
            localStorage.setItem('rs-reading-queue', JSON.stringify(cleanQ));
        }

        if (parsed.storyWalkthroughs && typeof parsed.storyWalkthroughs === 'object') {
            let curWt = {};
            try { curWt = JSON.parse(localStorage.getItem('rs-story-walkthroughs') || '{}') || {}; } catch (e) {}
            Object.keys(parsed.storyWalkthroughs).forEach((slug) => {
                const slots = Array.isArray(parsed.storyWalkthroughs[slug]) ? parsed.storyWalkthroughs[slug] : [];
                if (slots.length > 0) {
                    curWt[slug] = slots.slice(0, 3);
                }
            });
            localStorage.setItem('rs-story-walkthroughs', JSON.stringify(curWt));
        }

        if (parsed.completedPerspectives && typeof parsed.completedPerspectives === 'object') {
            let curPp = {};
            try { curPp = JSON.parse(localStorage.getItem('rs-perspectives-read') || '{}') || {}; } catch (e) {}
            Object.keys(parsed.completedPerspectives).forEach((bSlug) => {
                const grpMap = parsed.completedPerspectives[bSlug];
                if (!grpMap || typeof grpMap !== 'object') return;
                if (!curPp[bSlug] || typeof curPp[bSlug] !== 'object') curPp[bSlug] = {};
                Object.keys(grpMap).forEach((gId) => {
                    const merged = Array.from(new Set([...(Array.isArray(curPp[bSlug][gId]) ? curPp[bSlug][gId] : []), ...(Array.isArray(grpMap[gId]) ? grpMap[gId] : [])]));
                    curPp[bSlug][gId] = merged;
                });
            });
            localStorage.setItem('rs-perspectives-read', JSON.stringify(curPp));
        }

        if (Array.isArray(parsed.hiddenBooks)) {
            localStorage.setItem('rs-hidden-books', JSON.stringify(parsed.hiddenBooks));
            applyHiddenBooks();
        }

        return parsed;
    }

    window.rsExportReadingBackup = exportPortableReadingBackup;
    window.rsImportReadingBackup = importPortableReadingBackup;

    const exportBackupBtn = document.getElementById('rs-export-backup-btn');
    const importBackupBtn = document.getElementById('rs-import-backup-btn');
    const importBackupInput = document.getElementById('rs-import-backup-input');
    const backupStatusEl = document.getElementById('rs-backup-status');

    if (exportBackupBtn && !exportBackupBtn.dataset.backupBound) {
        exportBackupBtn.dataset.backupBound = 'true';
        exportBackupBtn.addEventListener('click', () => {
            exportPortableReadingBackup();
            if (backupStatusEl) {
                backupStatusEl.style.display = 'block';
                backupStatusEl.textContent = 'Reading Backup downloaded (raggiesoft-reading-backup.json).';
            }
        });
    }
    if (importBackupBtn && importBackupInput && !importBackupBtn.dataset.backupBound) {
        importBackupBtn.dataset.backupBound = 'true';
        importBackupBtn.addEventListener('click', () => importBackupInput.click());
        importBackupInput.addEventListener('change', (ev) => {
            const file = ev.target && ev.target.files && ev.target.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = () => {
                try {
                    importPortableReadingBackup(String(reader.result || ''));
                    if (backupStatusEl) {
                        backupStatusEl.style.display = 'block';
                        backupStatusEl.textContent = 'Reading Backup restored! Reloading your preferences…';
                    }
                    setTimeout(() => window.location.reload(), 700);
                } catch (err) {
                    if (backupStatusEl) {
                        backupStatusEl.style.display = 'block';
                        backupStatusEl.textContent = (err && err.message) ? err.message : 'Unable to read backup file.';
                    }
                }
            };
            reader.readAsText(file);
            importBackupInput.value = '';
        });
    }

    // ==========================================
    // 9. KEYBOARD SHORTCUTS
    // ==========================================
    // Renders a temporary toast notification at the bottom of the screen
    function showShortcutToast(msg) {
        let toast = document.getElementById('shortcut-toast');
        if (!toast) {
            toast = document.createElement('div');
            toast.id = 'shortcut-toast';
            toast.style.position = 'fixed';
            toast.style.bottom = '2rem';
            toast.style.left = '50%';
            toast.style.transform = 'translateX(-50%)';
            toast.style.backgroundColor = 'var(--rs-primary)';
            toast.style.color = 'var(--rs-on-primary, #ffffff)';
            toast.style.padding = '0.5rem 1rem';
            toast.style.borderRadius = '30px';
            toast.style.fontWeight = '600';
            toast.style.fontSize = '0.9rem';
            toast.style.zIndex = '9999';
            toast.style.opacity = '0';
            toast.style.transition = 'opacity 0.2s';
            toast.style.pointerEvents = 'none';
            toast.style.boxShadow = '0 4px 12px rgba(0,0,0,0.15)';
            document.body.appendChild(toast);
        }
        toast.textContent = msg;
        toast.style.opacity = '1';
        
        if (toast.hideTimeout) clearTimeout(toast.hideTimeout);
        toast.hideTimeout = setTimeout(() => {
            toast.style.opacity = '0';
        }, 1500);
    }

    if (!window.oceanViewKeydownBound) {
        window.oceanViewKeydownBound = true;
        // Keyboard scrolling helper for open modal `<dialog>` elements:
        // Why is this needed?
        //   When `.showModal()` opens a `<dialog>` (such as `#rs-backstage-dialog` for
        //   RaggieSoft Backstage dossiers or `#narrative-lyrics-dialog`), the browser
        //   places initial keyboard focus on the header's "Close" `<button>`—which sits
        //   OUTSIDE the scrollable `#rs-backstage-dialog-body` container! Without this
        //   delegate, pressing `ArrowUp` or `ArrowDown` right after opening a dossier
        //   does nothing until the reader clicks inside the body with a mouse.
        const scrollOpenModalDialogByKey = (ev, openDlg) => {
            if (!openDlg || ev.defaultPrevented) return false;
            if (ev.ctrlKey || ev.metaKey || ev.altKey || ev.shiftKey) return false;

            const key = ev.key;
            if (
                key !== 'ArrowDown' &&
                key !== 'ArrowUp' &&
                key !== 'PageDown' &&
                key !== 'PageUp' &&
                key !== 'Home' &&
                key !== 'End'
            ) {
                return false;
            }

            // Leave zero-scroll full-bleed illustration lightboxes untouched.
            if (openDlg.id === 'ova-illus-lightbox' || openDlg.id === 'lib-illus-lightbox') {
                return false;
            }

            // Never hijack arrow keys or Home/End when typing in an input, select, slider, or ARIA menu/tablist.
            const focusNode = (ev.target && ev.target.nodeType === 1) ? ev.target : document.activeElement;
            if (focusNode) {
                if (focusNode.isContentEditable) return false;
                if (
                    focusNode.closest &&
                    focusNode.closest(
                        'input, textarea, select, audio, video, [contenteditable="true"], [role="listbox"], [role="menu"], [role="menuitem"], [role="slider"], [role="spinbutton"], [role="tablist"], [role="tab"], [role="radiogroup"], [role="radio"]'
                    )
                ) {
                    return false;
                }
            }

            const isVerticallyScrollable = (el) => {
                if (!el || el.nodeType !== 1) return false;
                if (el.scrollHeight <= el.clientHeight + 1) return false;
                const cs = window.getComputedStyle ? window.getComputedStyle(el) : null;
                return Boolean(cs && (cs.overflowY === 'auto' || cs.overflowY === 'scroll'));
            };

            // Step 1: If focus is already inside a nested scrollable element within the dialog, scroll that inner box.
            let scrollBox = null;
            let cursor = (focusNode && openDlg.contains(focusNode)) ? focusNode : null;
            while (cursor && cursor !== openDlg) {
                if (isVerticallyScrollable(cursor)) {
                    scrollBox = cursor;
                    break;
                }
                cursor = cursor.parentElement;
            }

            // Step 2: Otherwise (e.g. focus is on the header "Close" button or footer "Bounce to Backstage" button),
            // route vertical scrolling directly to the dialog's primary scrollable reading body!
            if (!scrollBox) {
                const knownBodies = openDlg.querySelectorAll(
                    '#rs-backstage-dialog-body, #narrative-lyrics-content, .rs-arc-dialog-body, .rs-inbook-search-results, [data-rs-dialog-scroll]'
                );
                for (let i = 0; i < knownBodies.length; i++) {
                    if (knownBodies[i].scrollHeight > knownBodies[i].clientHeight + 1) {
                        scrollBox = knownBodies[i];
                        break;
                    }
                }
            }
            if (!scrollBox && isVerticallyScrollable(openDlg)) {
                scrollBox = openDlg;
            }
            if (!scrollBox) {
                const allDescendants = openDlg.querySelectorAll('div, section, article, ul, ol');
                for (let i = 0; i < allDescendants.length; i++) {
                    if (isVerticallyScrollable(allDescendants[i])) {
                        scrollBox = allDescendants[i];
                        break;
                    }
                }
            }
            if (!scrollBox) return false;

            // Use smooth motion on single taps (unless OS Reduced Motion is enabled), and
            // instant `auto` updates during held key-repeat (`ev.repeat`) so continuous
            // scrolling glides at 60 FPS without restarting smooth-scroll animations!
            const reduceMotion = Boolean(
                window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
            );
            const behavior = (ev.repeat || reduceMotion) ? 'auto' : 'smooth';
            const lineStepPx = 56;
            const pageStepPx = Math.max(120, Math.round(scrollBox.clientHeight * 0.85));

            ev.preventDefault();
            if (key === 'ArrowDown') {
                scrollBox.scrollBy({ top: lineStepPx, behavior });
            } else if (key === 'ArrowUp') {
                scrollBox.scrollBy({ top: -lineStepPx, behavior });
            } else if (key === 'PageDown') {
                scrollBox.scrollBy({ top: pageStepPx, behavior });
            } else if (key === 'PageUp') {
                scrollBox.scrollBy({ top: -pageStepPx, behavior });
            } else if (key === 'Home') {
                scrollBox.scrollTo({ top: 0, behavior });
            } else if (key === 'End') {
                scrollBox.scrollTo({ top: scrollBox.scrollHeight, behavior });
            }
            return true;
        };

        document.addEventListener('keydown', (e) => {
            // When any modal `<dialog>` is open, allow `ArrowUp` / `ArrowDown` / `PageUp` /
            // `PageDown` / `Home` / `End` to scroll the active dialog's reading body while
            // blocking underlying chapter shortcuts (`T`, `L`, `[`, page turns, etc.).
            const openDialogs = document.querySelectorAll('dialog[open]');
            if (openDialogs.length > 0) {
                const targetDialog = (e.target && e.target.closest && e.target.closest('dialog[open]'))
                    || openDialogs[openDialogs.length - 1];
                scrollOpenModalDialogByKey(e, targetDialog);
                return;
            }
            const active = document.activeElement;
            if (active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA' || active.tagName === 'SELECT' || active.isContentEditable)) {
                return;
            }

            // Shift+Space steps back one page in Book Pages mode before the general modifier guard
            if (e.key === ' ' && e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey) {
                if (typeof window.rsStepBookPage === 'function' && window.rsStepBookPage(-1)) {
                    e.preventDefault();
                    return;
                }
            }

            // `?` (Shift + `/`) opens the Keyboard, Mouse & Trackpad Controls Card before the `shiftKey` guard!
            if (e.key === '?' && !e.ctrlKey && !e.metaKey && !e.altKey) {
                const guideDlg = document.getElementById('rs-controls-guide-dialog');
                if (guideDlg && typeof guideDlg.showModal === 'function') {
                    e.preventDefault();
                    guideDlg.showModal();
                    return;
                }
            }

            // Ignore if modifier keys are pressed (let OS/browser handle text selection & shortcuts)
            if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) {
                return;
            }

            // `[` : Hide or show the left desktop sidebar so 2-page spreads center symmetrically across the window
            if (e.key === '[') {
                if (typeof window.rsToggleDesktopSidebar === 'function') {
                    e.preventDefault();
                    window.rsToggleDesktopSidebar();
                    return;
                }
            }

            // `L` : Cycle Guided Line Focus Strip (`Off` -> `Focused Band` -> `Paragraph Band`)
            if (e.key.toLowerCase() === 'l') {
                if (typeof window.rsCycleLineFocusMode === 'function') {
                    e.preventDefault();
                    window.rsCycleLineFocusMode();
                    return;
                }
            }

            // T: Toggle Theme
            // Cycles through available core themes, respecting if a custom narrative theme exists
            if (e.key.toLowerCase() === 't') {
                e.preventDefault();
                const customThemeMeta = document.querySelector('meta[name="stardust-narrative-theme"]');
                const hasCustom = customThemeMeta !== null;
                
                let activeTheme = 'auto';
                let customOn = true;
                try {
                    const stored = JSON.parse(localStorage.getItem('reader-settings') || '{}');
                    if (stored.theme) activeTheme = stored.theme;
                    if (stored.customThemeEnabled !== undefined) customOn = (stored.customThemeEnabled !== false);
                } catch (err) {}
                
                // Define the sequence of states: {theme: '...', custom: boolean, label: '...'}
                let sequence = [];
                if (hasCustom) {
                    sequence.push({theme: 'auto', custom: true, label: 'Immersive Story Theme'});
                }
                sequence.push({theme: 'auto', custom: false, label: 'System Default Theme'});
                sequence.push({theme: 'sepia-system', custom: false, label: 'System Sepia Theme'});
                sequence.push({theme: 'light', custom: false, label: 'Light Mode'});
                sequence.push({theme: 'dark', custom: false, label: 'Dark Mode'});
                sequence.push({theme: 'sepia', custom: false, label: 'Sepia Mode'});
                sequence.push({theme: 'dark-sepia', custom: false, label: 'Dark Sepia Mode'});
                
                // Find current index
                let currentIndex = sequence.findIndex(s => s.theme === activeTheme && s.custom === customOn);
                if (currentIndex === -1) currentIndex = 0; // Fallback
                
                let nextIndex = (currentIndex + 1) % sequence.length;
                let nextState = sequence[nextIndex];
                
                if (typeof window.applyReaderTheme === 'function') {
                    window.applyReaderTheme(nextState.theme, nextState.custom, true);
                }
                const settingsThemeSelect = document.getElementById('rs-settings-theme');
                if (settingsThemeSelect) settingsThemeSelect.value = nextState.theme;
                const settingsNarrativeCheckbox = document.getElementById('rs-settings-narrative-themes');
                if (settingsNarrativeCheckbox) settingsNarrativeCheckbox.checked = nextState.custom;
                showShortcutToast(nextState.label);
            }

            // Right / Down Arrow, PageDown, or Space: Turn Next Page in Book Pages mode
            // (In Continuous Scroll mode, `rsStepBookPage` returns `false` so `ArrowDown`,
            // `PageDown`, and `Space` perform native vertical scrolling while `ArrowRight`
            // advances to the next chapter.)
            if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === ' ') {
                if (e.key === ' ' && active && (active.tagName === 'BUTTON' || active.tagName === 'A' || active.tagName === 'SUMMARY')) {
                    return;
                }
                if ((e.key === 'ArrowRight' || e.key === 'ArrowDown') && active && active.closest && active.closest('#stardust-sidebar, rs-ui-shell')) {
                    return;
                }
                const sel = window.getSelection ? window.getSelection() : null;
                if ((e.key === 'ArrowRight' || e.key === 'ArrowDown') && sel && !sel.isCollapsed) {
                    return;
                }
                if (typeof window.rsStepBookPage === 'function' && window.rsStepBookPage(1, { source: 'key' })) {
                    e.preventDefault();
                    return;
                }
                if (e.key === 'ArrowRight') {
                    const nextBtn = document.getElementById('reader-btn-next');
                    if (nextBtn && nextBtn.tagName === 'A' && nextBtn.href) {
                        showShortcutToast("Next Chapter \u2192");
                        nextBtn.click();
                    }
                }
                return;
            }

            // Left / Up Arrow or PageUp: Turn Previous Page in Book Pages mode
            // (In Continuous Scroll mode, `ArrowUp` and `PageUp` perform native vertical scrolling.)
            if (e.key === 'ArrowLeft' || e.key === 'ArrowUp' || e.key === 'PageUp') {
                if ((e.key === 'ArrowLeft' || e.key === 'ArrowUp') && active && active.closest && active.closest('#stardust-sidebar, rs-ui-shell')) {
                    return;
                }
                const sel = window.getSelection ? window.getSelection() : null;
                if ((e.key === 'ArrowLeft' || e.key === 'ArrowUp') && sel && !sel.isCollapsed) {
                    return;
                }
                if (typeof window.rsStepBookPage === 'function' && window.rsStepBookPage(-1, { source: 'key' })) {
                    e.preventDefault();
                    return;
                }
                if (e.key === 'ArrowLeft') {
                    const prevBtn = document.getElementById('reader-btn-prev');
                    if (prevBtn && prevBtn.tagName === 'A' && prevBtn.href) {
                        showShortcutToast("\u2190 Previous Chapter");
                        prevBtn.click();
                    }
                }
                return;
            }

            // Home / End: Jump cleanly to the first or final spread of the active chapter in Book Pages mode
            if (e.key === 'Home' || e.key === 'End') {
                if (typeof window.rsJumpBookBoundary === 'function' && window.rsJumpBookBoundary(e.key === 'End' ? 'end' : 'start')) {
                    e.preventDefault();
                    return;
                }
            }

            // N: Explicit Next Chapter shortcut
            if (e.key.toLowerCase() === 'n') {
                const nextBtn = document.getElementById('reader-btn-next');
                if (nextBtn && nextBtn.tagName === 'A' && nextBtn.href) {
                    showShortcutToast("Next Chapter \u2192");
                    nextBtn.click();
                }
            }

            // P: Explicit Previous Chapter shortcut
            if (e.key.toLowerCase() === 'p') {
                const prevBtn = document.getElementById('reader-btn-prev');
                if (prevBtn && prevBtn.tagName === 'A' && prevBtn.href) {
                    showShortcutToast("\u2190 Previous Chapter");
                    prevBtn.click();
                }
            }

            // F: Toggle Fullscreen
            if (e.key.toLowerCase() === 'f') {
                e.preventDefault();
                if (!document.fullscreenElement) {
                    document.documentElement.requestFullscreen().catch(err => {
                        console.warn(`Error attempting to enable full-screen mode: ${err.message}`);
                    });
                    showShortcutToast("Fullscreen Mode");
                } else {
                    if (document.exitFullscreen) {
                        document.exitFullscreen();
                        showShortcutToast("Exited Fullscreen");
                    }
                }
            }

            // Esc: Return to library (only if not in a dialog or fullscreen)
            if (e.key === 'Escape') {
                // Check if any dialog is open
                const dialogs = document.querySelectorAll('dialog[open]');
                if (dialogs.length > 0) return; // Let default Escape behavior close the dialog
                
                if (document.fullscreenElement) return; // Let default Escape behavior exit fullscreen

                // Close sidebar if open
                const sb = document.getElementById('stardust-sidebar');
                if (sb && sb.classList.contains('open')) {
                    sb.classList.remove('open');
                    const bd = document.getElementById('reader-sidebar-backdrop');
                    if (bd) bd.style.display = 'none';
                    return;
                }
            }
        });
    }
    
    initTranslationSwaps();

    // =========================================================================
    // 11B. WAVE 3 LOCKSTEP COMFORT, DISCOVERY & WALKTHROUGH FEATURES
    // =========================================================================
    //   1. Collapsible Left Sidebar (`[` shortcut & `#rs-desktop-sidebar-toggle`)
    //   2. `?` Controls & Gestures Card (`#rs-controls-guide-dialog`)
    //   3. Tappable Page Counter (`Pages & %` <-> `Estimated Time Left` <-> `Minimal`)
    //   4. Guided Line Focus Strip (`#rs-line-focus-overlay`, `L` shortcut)
    //   5. Plain-Text Selection "Quick Look" (`Who / Where?` spoiler-safe refresher)
    //   6. Unified Cozy Sleep Timer (10s smooth volume fade-out + auto-bookmark)
    //   7. Saved Story Walkthrough Slots (up to 3 named playthroughs per Crossroads book)
    //   8. "My Reading Queue" ("Up Next"), "Finished" ribbons & Shared-World Filters
    (function initWave3ReaderEnhancements() {
        const getStoredSettings = () => {
            try { return JSON.parse(localStorage.getItem('reader-settings') || '{}') || {}; } catch (e) { return {}; }
        };
        const putStoredSettings = (next) => {
            try { localStorage.setItem('reader-settings', JSON.stringify(next || {})); } catch (e) {}
        };

        // 1. Desktop Collapsible Left Sidebar (`[`)
        const syncDesktopSidebarUi = () => {
            const collapsed = localStorage.getItem('rs-sidebar-collapsed') === '1';
            if (collapsed) document.documentElement.setAttribute('data-sidebar-collapsed', 'true');
            else document.documentElement.removeAttribute('data-sidebar-collapsed');
            document.querySelectorAll('[data-rs-toggle-desktop-sidebar]').forEach((btn) => {
                btn.setAttribute('aria-pressed', collapsed ? 'true' : 'false');
                btn.classList.toggle('rs-btn-primary', collapsed);
            });
        };
        window.rsToggleDesktopSidebar = () => {
            const nextCollapsed = localStorage.getItem('rs-sidebar-collapsed') !== '1';
            try { localStorage.setItem('rs-sidebar-collapsed', nextCollapsed ? '1' : '0'); } catch (e) {}
            syncDesktopSidebarUi();
            if (typeof window.rsSchedulePaginationRecalc === 'function') {
                window.rsSchedulePaginationRecalc(true);
            }
            showShortcutToast(nextCollapsed ? 'Sidebar hidden — press [ to show' : 'Sidebar shown');
        };
        syncDesktopSidebarUi();

        // 2. Tappable Bottom Page Counter ("Pages & %" <-> "Time Left in Chapter & Book" <-> "Minimal")
        const paneForWords = document.getElementById('stardust-reading-pane');
        const bodyForWords = paneForWords ? paneForWords.querySelector('article.story-content') : null;
        const chapterWordCount = bodyForWords
            ? Math.max(40, (bodyForWords.textContent || '').trim().split(/\s+/).filter(Boolean).length)
            : 0;
        const bookWordCount = paneForWords ? (parseInt(paneForWords.getAttribute('data-book-words') || '0', 10) || 0) : 0;
        const partIdxNum = paneForWords ? (parseInt(paneForWords.getAttribute('data-part-index') || '0', 10) || 0) : 0;
        const partTotNum = paneForWords ? (parseInt(paneForWords.getAttribute('data-part-total') || '0', 10) || 0) : 0;

        const formatMinutesFriendly = (mins) => {
            if (mins <= 0) return '< 1 min';
            if (mins < 60) return `~${mins} min`;
            const h = Math.floor(mins / 60);
            const m = mins % 60;
            return m > 0 ? `~${h} hr ${m} min` : `~${h} hr`;
        };

        window.rsRenderFooterStatusReadout = ({ pageStatusEl, pagePctEl, pgState, curHuman, totHuman, onCrossroadsSpread }) => {
            const st = getStoredSettings();
            const mode = (st.footerStatusMode === 'time' || st.footerStatusMode === 'minimal') ? st.footerStatusMode : 'pages';
            const pct = totHuman <= 1 ? 100 : Math.round((curHuman / totHuman) * 100);

            if (mode === 'minimal') {
                if (pageStatusEl) pageStatusEl.textContent = onCrossroadsSpread ? 'Story Crossroads' : `${pct}%`;
                if (pagePctEl) pagePctEl.textContent = '';
                return;
            }

            if (mode === 'time' && chapterWordCount > 0) {
                const wpm = 225;
                const fracDone = totHuman <= 1 ? 1 : (pgState.currentSpread / Math.max(1, totHuman - 1));
                const chapWordsLeft = Math.max(0, Math.round(chapterWordCount * (1 - fracDone)));
                const chapMinsLeft = chapWordsLeft <= 35 ? 0 : Math.max(1, Math.round(chapWordsLeft / wpm));
                let bookSuffix = `• ${pct}%`;
                if (bookWordCount > chapterWordCount && partTotNum > 1 && partIdxNum > 0) {
                    const bookFrac = Math.min(1, ((partIdxNum - 1) + fracDone) / partTotNum);
                    const bookWordsLeft = Math.max(chapWordsLeft, Math.round(bookWordCount * (1 - bookFrac)));
                    const bookMinsLeft = Math.max(chapMinsLeft, Math.round(bookWordsLeft / wpm));
                    bookSuffix = `• ${formatMinutesFriendly(bookMinsLeft)} left in book`;
                }
                if (pageStatusEl) {
                    pageStatusEl.textContent = onCrossroadsSpread
                        ? 'Story Crossroads'
                        : `${formatMinutesFriendly(chapMinsLeft)} left in chapter`;
                }
                if (pagePctEl) pagePctEl.textContent = bookSuffix;
                return;
            }

            if (pageStatusEl) {
                if (onCrossroadsSpread) {
                    pageStatusEl.textContent = 'Story Crossroads';
                } else if (pgState.colsPerSpread === 2) {
                    const leftPageNum = pgState.currentSpread * 2 + 1;
                    const rightPageNum = Math.min(pgState.proseColumns || pgState.totalColumns, leftPageNum + 1);
                    pageStatusEl.textContent = leftPageNum === rightPageNum
                        ? `Page ${leftPageNum} of ${pgState.totalColumns}`
                        : `Pages ${leftPageNum}\u2013${rightPageNum} of ${pgState.totalColumns}`;
                } else {
                    pageStatusEl.textContent = `Page ${curHuman} of ${totHuman}`;
                }
            }
            if (pagePctEl) {
                pagePctEl.textContent = `\u2022 ${pct}%`;
            }
        };

        const readoutBtn = document.getElementById('rs-page-readout-btn');
        if (readoutBtn && !readoutBtn.dataset.readoutBound) {
            readoutBtn.dataset.readoutBound = 'true';
            readoutBtn.addEventListener('click', () => {
                const st = getStoredSettings();
                const order = ['pages', 'time', 'minimal'];
                const cur = order.includes(st.footerStatusMode) ? st.footerStatusMode : 'pages';
                const next = order[(order.indexOf(cur) + 1) % order.length];
                st.footerStatusMode = next;
                putStoredSettings(st);
                const selEl = document.getElementById('rs-settings-footer-status');
                if (selEl) selEl.value = next;
                if (typeof window.rsSchedulePaginationRecalc === 'function') {
                    window.rsSchedulePaginationRecalc(true);
                }
                const labels = {
                    pages: 'Showing page numbers & percent',
                    time: 'Showing estimated reading time left',
                    minimal: 'Showing minimal quiet percent'
                };
                showShortcutToast(labels[next]);
            });
        }

        // 3. Guided Reading Strip ("Line Focus Ruler" — `L` Shortcut & Header Button)
        const syncLineFocusOverlayVisibility = () => {
            const overlay = document.getElementById('rs-line-focus-overlay');
            if (!overlay) return;
            const st = getStoredSettings();
            const mode = (st.lineFocusMode === 'narrow' || st.lineFocusMode === 'wide') ? st.lineFocusMode : 'off';
            const pane = document.getElementById('stardust-reading-pane');
            const inChapter = Boolean(pane && pane.getAttribute('data-file-path'));
            const modalOpen = Boolean(document.querySelector('dialog[open]'));
            const active = (mode !== 'off') && inChapter && !modalOpen;
            overlay.hidden = !active;
            overlay.style.setProperty('--rs-focus-band', mode === 'wide' ? '132px' : '56px');
            document.querySelectorAll('[data-rs-toggle-line-focus]').forEach((btn) => {
                btn.setAttribute('aria-pressed', mode !== 'off' ? 'true' : 'false');
                btn.classList.toggle('rs-btn-primary', mode !== 'off');
                const lbl = btn.querySelector('#rs-nav-line-focus-label');
                if (lbl) lbl.textContent = mode === 'narrow' ? 'Line Guide: 1–2' : (mode === 'wide' ? 'Line Guide: Wide' : 'Line Guide');
            });
        };

        window.rsApplyLineFocusMode = (mode) => {
            const clean = (mode === 'narrow' || mode === 'wide') ? mode : 'off';
            const st = getStoredSettings();
            st.lineFocusMode = clean;
            putStoredSettings(st);
            const selEl = document.getElementById('rs-settings-line-focus');
            if (selEl) selEl.value = clean;
            syncLineFocusOverlayVisibility();
        };

        window.rsCycleLineFocusMode = () => {
            const st = getStoredSettings();
            const order = ['off', 'narrow', 'wide'];
            const cur = order.includes(st.lineFocusMode) ? st.lineFocusMode : 'off';
            const next = order[(order.indexOf(cur) + 1) % order.length];
            window.rsApplyLineFocusMode(next);
            const msg = next === 'narrow'
                ? 'Guided Line Focus: Focused Band (1–2 lines)'
                : (next === 'wide' ? 'Guided Line Focus: Wide Paragraph Band' : 'Guided Line Focus: Off');
            showShortcutToast(msg);
        };

        window.rsSyncLineFocusToElement = (el) => {
            const overlay = document.getElementById('rs-line-focus-overlay');
            if (!overlay || overlay.hidden || !el) return;
            const r = el.getBoundingClientRect();
            if (r.height > 0) {
                const centerY = Math.max(64, Math.min(window.innerHeight - 64, r.top + Math.min(r.height / 2, 48)));
                overlay.style.setProperty('--rs-focus-y', `${Math.round(centerY)}px`);
            }
        };
        syncLineFocusOverlayVisibility();

        // 4. Saved Story Walkthrough Slots (Up to 3 Named Playthroughs per Story Crossroads Novel)
        const loadAllWalkthroughs = () => {
            try { return JSON.parse(localStorage.getItem('rs-story-walkthroughs') || '{}') || {}; } catch (e) { return {}; }
        };
        const saveAllWalkthroughs = (obj) => {
            try { localStorage.setItem('rs-story-walkthroughs', JSON.stringify(obj || {})); } catch (e) {}
        };
        const getActiveCrossroadsChoicesForBook = (bookSlug) => {
            const safeSlug = String(bookSlug || '').replace(/[^a-z0-9_-]/gi, '_');
            let choices = {};
            try {
                const rawLs = localStorage.getItem('rs-story-choices-' + safeSlug);
                if (rawLs) choices = Object.assign(choices, JSON.parse(rawLs) || {});
                const cookieRow = document.cookie.split('; ').find((r) => r.startsWith('rs_cx_' + safeSlug + '='));
                if (cookieRow) {
                    choices = Object.assign(choices, JSON.parse(decodeURIComponent(cookieRow.split('=').slice(1).join('='))) || {});
                }
            } catch (e) {}
            return choices;
        };

        const hydrateCrossroadsWalkthroughBadges = () => {
            const allWt = loadAllWalkthroughs();
            let journal = {};
            try { journal = JSON.parse(localStorage.getItem('rs-reading-journal') || '{}') || {}; } catch (e) {}
            const exploredByBook = (journal && journal.exploredRoutes && typeof journal.exploredRoutes === 'object') ? journal.exploredRoutes : {};

            document.querySelectorAll('[data-rs-walkthrough-count-pill]').forEach((pill) => {
                const slug = pill.getAttribute('data-rs-walkthrough-count-pill') || '';
                const count = Array.isArray(allWt[slug]) ? allWt[slug].length : 0;
                pill.textContent = `${count}/3 Saved`;
            });
            document.querySelectorAll('[data-rs-cx-explored-badge]').forEach((el) => {
                const slug = el.getAttribute('data-rs-cx-explored-badge') || '';
                const slots = Array.isArray(allWt[slug]) ? allWt[slug] : [];
                const activeCh = getActiveCrossroadsChoicesForBook(slug);
                const discoveredSet = new Set(Array.isArray(exploredByBook[slug]) ? exploredByBook[slug] : []);
                Object.keys(activeCh).forEach((k) => { if (activeCh[k]) discoveredSet.add(`${k}:${activeCh[k]}`); });
                slots.forEach((sl) => {
                    if (sl && sl.choices && typeof sl.choices === 'object') {
                        Object.keys(sl.choices).forEach((k) => { if (sl.choices[k]) discoveredSet.add(`${k}:${sl.choices[k]}`); });
                    }
                });
                if (discoveredSet.size > 0 || slots.length > 0) {
                    const parts = [];
                    if (discoveredSet.size > 0) parts.push(`${discoveredSet.size} Story ${discoveredSet.size === 1 ? 'Branch' : 'Branches'} Discovered`);
                    if (slots.length > 0) parts.push(`${slots.length} Saved ${slots.length === 1 ? 'Walkthrough' : 'Walkthroughs'}`);
                    el.textContent = parts.join(' • ');
                }
            });
        };
        hydrateCrossroadsWalkthroughBadges();

        window.rsOpenWalkthroughsDialog = (bookSlug, bookTitle) => {
            const dlg = document.getElementById('rs-walkthroughs-dialog');
            const body = document.getElementById('rs-walkthroughs-body');
            if (!dlg || !body || !bookSlug) return;

            const renderSlots = () => {
                const allWt = loadAllWalkthroughs();
                const slots = Array.isArray(allWt[bookSlug]) ? allWt[bookSlug].slice(0, 3) : [];
                const activeChoices = getActiveCrossroadsChoicesForBook(bookSlug);
                const progEntry = loadReadingProgressMap()[bookSlug] || null;
                const activeChoiceCount = Object.keys(activeChoices).length;
                const esc = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

                let html = `
                    <div style="padding: 0.85rem 1rem; border-radius: 10px; background: var(--rs-surface); border: 1px solid var(--rs-border); margin-bottom: 1rem;">
                        <div style="font-size: 0.76rem; font-weight: 800; color: var(--rs-primary); text-transform: uppercase; letter-spacing: 0.06em; margin-bottom: 0.25rem;">Active Walkthrough — ${esc(bookTitle || bookSlug)}</div>
                        <div style="font-size: 0.88rem; color: var(--rs-text); margin-bottom: 0.65rem;">
                            <strong>${activeChoiceCount}</strong> Story Crossroads ${activeChoiceCount === 1 ? 'choice' : 'choices'} active${progEntry && progEntry.title ? ` &bull; At <strong>${esc(progEntry.title)}</strong> (${Math.round(progEntry.percentComplete || 1)}%)` : ''}.
                        </div>
                        <div style="display: flex; flex-wrap: wrap; gap: 0.5rem; align-items: center;">
                            <input type="text" id="rs-wt-new-name" class="rs-input" maxlength="48" placeholder="Walkthrough name (e.g., First Read, Alternate Path)" style="flex: 1 1 220px; padding: 0.48rem 0.7rem; font-size: 0.86rem;">
                            <button type="button" id="rs-wt-save-new-btn" class="rs-btn rs-btn-primary" ${slots.length >= 3 ? 'disabled style="opacity:0.45;cursor:not-allowed;"' : ''} style="padding: 0.48rem 0.85rem; font-size: 0.84rem;">
                                ${slots.length >= 3 ? '3 of 3 Slots Full' : 'Save Current Walkthrough'}
                            </button>
                        </div>
                    </div>
                `;

                if (slots.length === 0) {
                    html += `<div style="padding: 1.35rem 1rem; text-align: center; color: var(--rs-text-muted); font-size: 0.9rem;">Save up to <strong>3 named walkthroughs</strong> for this Story Crossroads novel so you can explore alternate branches from the beginning and switch back to your original storyline anytime in one click.</div>`;
                } else {
                    slots.forEach((slot, idx) => {
                        const cCount = (slot && slot.choices) ? Object.keys(slot.choices).length : 0;
                        const pTitle = (slot && slot.progress && slot.progress.title) ? slot.progress.title : 'Start of Book';
                        const pPct = (slot && slot.progress && slot.progress.percentComplete) ? `${Math.round(slot.progress.percentComplete)}%` : '0%';
                        html += `
                            <div class="rs-inbook-hit" style="cursor: default; transform: none; margin-bottom: 0.65rem;">
                                <div style="display: flex; justify-content: space-between; align-items: center; gap: 0.5rem; margin-bottom: 0.3rem;">
                                    <strong style="font-size: 0.96rem; color: var(--rs-heading);">Slot ${idx + 1}: ${esc(slot.name || ('Walkthrough ' + (idx + 1)))}</strong>
                                    <span style="font-size: 0.74rem; font-weight: 700; color: var(--rs-primary);">${cCount} ${cCount === 1 ? 'choice' : 'choices'} &bull; ${esc(pPct)}</span>
                                </div>
                                <div style="font-size: 0.83rem; color: var(--rs-text-muted); margin-bottom: 0.55rem;">Saved spot: <strong>${esc(pTitle)}</strong></div>
                                <div style="display: flex; flex-wrap: wrap; gap: 0.45rem;">
                                    <button type="button" class="rs-btn rs-btn-primary" data-rs-wt-load="${esc(slot.id)}" style="padding: 0.3rem 0.72rem; font-size: 0.78rem;">Switch to This Walkthrough</button>
                                    <button type="button" class="rs-btn" data-rs-wt-overwrite="${esc(slot.id)}" style="padding: 0.3rem 0.68rem; font-size: 0.78rem;">Update with Current Spot</button>
                                    <button type="button" class="rs-btn rs-btn-danger" data-rs-wt-delete="${esc(slot.id)}" style="padding: 0.3rem 0.68rem; font-size: 0.78rem;">Delete</button>
                                </div>
                            </div>
                        `;
                    });
                }
                body.innerHTML = html;

                const saveNewBtn = document.getElementById('rs-wt-save-new-btn');
                if (saveNewBtn && slots.length < 3) {
                    saveNewBtn.addEventListener('click', () => {
                        const nameInp = document.getElementById('rs-wt-new-name');
                        const rawName = (nameInp ? nameInp.value.trim() : '') || `Walkthrough ${slots.length + 1}`;
                        const all = loadAllWalkthroughs();
                        const arr = Array.isArray(all[bookSlug]) ? all[bookSlug].slice(0, 3) : [];
                        arr.push({
                            id: 'wt-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
                            name: rawName,
                            choices: getActiveCrossroadsChoicesForBook(bookSlug),
                            progress: loadReadingProgressMap()[bookSlug] || null,
                            updatedAt: new Date().toISOString()
                        });
                        all[bookSlug] = arr;
                        saveAllWalkthroughs(all);
                        hydrateCrossroadsWalkthroughBadges();
                        renderSlots();
                        showShortcutToast(`Saved "${rawName}"`);
                    });
                }

                body.querySelectorAll('[data-rs-wt-load]').forEach((btn) => {
                    btn.addEventListener('click', () => {
                        const id = btn.getAttribute('data-rs-wt-load');
                        const all = loadAllWalkthroughs();
                        const target = (all[bookSlug] || []).find((s) => s && s.id === id);
                        if (!target) return;
                        const safeSlug = String(bookSlug).replace(/[^a-z0-9_-]/gi, '_');
                        const ch = (target.choices && typeof target.choices === 'object') ? target.choices : {};
                        if (Object.keys(ch).length === 0) {
                            document.cookie = 'rs_cx_' + safeSlug + '=; path=/; max-age=0; SameSite=Lax';
                            localStorage.removeItem('rs-story-choices-' + safeSlug);
                        } else {
                            document.cookie = 'rs_cx_' + safeSlug + '=' + encodeURIComponent(JSON.stringify(ch)) + '; path=/; max-age=31536000; SameSite=Lax';
                            localStorage.setItem('rs-story-choices-' + safeSlug, JSON.stringify(ch));
                        }
                        let jumpUrl = '/' + bookSlug;
                        if (target.progress && typeof target.progress === 'object') {
                            const pm = loadReadingProgressMap();
                            pm[bookSlug] = Object.assign({}, target.progress, { updatedAt: new Date().toISOString() });
                            localStorage.setItem('rs-reading-progress', JSON.stringify(pm));
                            if (target.progress.url) {
                                jumpUrl = target.progress.url + '?p=' + (Number(target.progress.paragraphIndex) || 0);
                            }
                        }
                        dlg.close();
                        window.location.href = jumpUrl;
                    });
                });

                body.querySelectorAll('[data-rs-wt-overwrite]').forEach((btn) => {
                    btn.addEventListener('click', () => {
                        const id = btn.getAttribute('data-rs-wt-overwrite');
                        const all = loadAllWalkthroughs();
                        const arr = Array.isArray(all[bookSlug]) ? all[bookSlug] : [];
                        const target = arr.find((s) => s && s.id === id);
                        if (!target) return;
                        target.choices = getActiveCrossroadsChoicesForBook(bookSlug);
                        target.progress = loadReadingProgressMap()[bookSlug] || null;
                        target.updatedAt = new Date().toISOString();
                        saveAllWalkthroughs(all);
                        hydrateCrossroadsWalkthroughBadges();
                        renderSlots();
                        showShortcutToast(`Updated "${target.name}"`);
                    });
                });

                body.querySelectorAll('[data-rs-wt-delete]').forEach((btn) => {
                    btn.addEventListener('click', () => {
                        const id = btn.getAttribute('data-rs-wt-delete');
                        const all = loadAllWalkthroughs();
                        all[bookSlug] = (all[bookSlug] || []).filter((s) => s && s.id !== id);
                        saveAllWalkthroughs(all);
                        hydrateCrossroadsWalkthroughBadges();
                        renderSlots();
                        showShortcutToast('Removed walkthrough slot');
                    });
                });
            };

            renderSlots();
            if (!dlg.open) dlg.showModal();
        };

        // 5. "My Reading Queue" ("Up Next"), "Finished" Ribbons, & Shared-World Bookshelf Filters
        const WORLD_GROUPS = {
            northwood: new Set(['samantha', 'katie', 'nate', 'heather', 'paige', 'nichole', 'alex-chloe', 'luna-leo', 'crimson-node', 'rachel', 'pieralta']),
            blacksburg: new Set(['stardust-engine', 'ad-astra', 'aubrie', 'drew', 'cedar-run', 'erin', 'meredith', 'fractured-prisms']),
            vaeloria: new Set(['waystation', 'aethel', 'runebreaker', 'pebble-borrow', 'ruby-mountain', 'ashley-tower', 'rebecca'])
        };
        const loadReadingQueue = () => {
            try {
                const arr = JSON.parse(localStorage.getItem('rs-reading-queue') || '[]');
                return Array.isArray(arr) ? arr : [];
            } catch (e) { return []; }
        };
        const saveReadingQueue = (arr) => {
            try { localStorage.setItem('rs-reading-queue', JSON.stringify(Array.from(new Set(arr)))); } catch (e) {}
        };

        const hydrateBookshelfQueueAndFilters = () => {
            const queueList = loadReadingQueue();
            const queueSet = new Set(queueList);
            const progMap = loadReadingProgressMap();

            document.querySelectorAll('[data-rs-queue-toggle]').forEach((btn) => {
                const slug = btn.getAttribute('data-rs-queue-toggle') || '';
                const pinned = queueSet.has(slug);
                btn.classList.toggle('is-pinned', pinned);
                btn.setAttribute('aria-pressed', pinned ? 'true' : 'false');
                btn.title = pinned ? 'Pinned in Up Next queue (click to unpin)' : 'Pin to Up Next reading queue';
            });

            const stripEl = document.getElementById('rs-reading-queue-strip');
            const cardsWrap = document.getElementById('rs-reading-queue-cards');
            const metaEl = document.getElementById('rs-reading-queue-meta');
            if (stripEl && cardsWrap) {
                const allCards = Array.from(document.querySelectorAll('.rs-book-card[data-slug]'));
                const cardBySlug = new Map(allCards.map((c) => [c.getAttribute('data-slug'), c]));
                const activeSlugs = [];
                queueList.forEach((s) => { if (cardBySlug.has(s) && !activeSlugs.includes(s)) activeSlugs.push(s); });
                Object.keys(progMap).forEach((s) => {
                    const p = progMap[s];
                    if (p && p.percentComplete > 0 && p.percentComplete < 99 && cardBySlug.has(s) && !activeSlugs.includes(s)) {
                        activeSlugs.push(s);
                    }
                });

                if (activeSlugs.length === 0) {
                    stripEl.hidden = true;
                } else {
                    stripEl.hidden = false;
                    if (metaEl) metaEl.textContent = `${activeSlugs.length} ${activeSlugs.length === 1 ? 'book' : 'books'} ready to pick right up`;
                    const esc = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
                    cardsWrap.innerHTML = activeSlugs.slice(0, 6).map((slug) => {
                        const card = cardBySlug.get(slug);
                        const titleEl = card ? card.querySelector('h2') : null;
                        const imgEl = card ? card.querySelector('img') : null;
                        const title = titleEl ? titleEl.textContent.trim() : slug;
                        const imgSrc = imgEl ? imgEl.getAttribute('src') : '';
                        const prog = progMap[slug];
                        const href = (prog && prog.url) ? prog.url : ('/' + slug);
                        const pct = (prog && prog.percentComplete) ? Math.round(prog.percentComplete) : 0;
                        const statusText = pct > 0 ? `Continue • ${pct}%` : 'Pinned Up Next';
                        return `
                            <a href="${esc(href)}" style="text-decoration: none; color: inherit; display: flex; align-items: center; gap: 0.75rem; padding: 0.55rem 0.7rem; border-radius: 10px; background: var(--rs-bg); border: 1px solid var(--rs-border);">
                                ${imgSrc ? `<img src="${esc(imgSrc)}" alt="" aria-hidden="true" style="width: 44px; height: 66px; object-fit: cover; border-radius: 6px; flex-shrink: 0;">` : ''}
                                <div style="min-width: 0; flex: 1;">
                                    <div style="font-size: 0.88rem; font-weight: 800; color: var(--rs-heading); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${esc(title)}</div>
                                    <div style="font-size: 0.75rem; font-weight: 700; color: var(--rs-primary); margin-top: 0.18rem;">${esc(statusText)}</div>
                                    ${prog && prog.title ? `<div style="font-size: 0.72rem; color: var(--rs-text-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; margin-top: 0.08rem;">${esc(prog.title)}</div>` : ''}
                                </div>
                            </a>
                        `;
                    }).join('');
                }
            }
        };
        hydrateBookshelfQueueAndFilters();

        const filterBar = document.getElementById('rs-world-filter-bar');
        if (filterBar && !filterBar.dataset.worldFilterBound) {
            filterBar.dataset.worldFilterBound = 'true';
            filterBar.addEventListener('click', (ev) => {
                const pill = ev.target.closest('[data-rs-world-filter]');
                if (!pill) return;
                const mode = pill.getAttribute('data-rs-world-filter') || 'all';
                filterBar.querySelectorAll('[data-rs-world-filter]').forEach((b) => {
                    const on = b === pill;
                    b.classList.toggle('is-active', on);
                    b.setAttribute('aria-pressed', on ? 'true' : 'false');
                });
                const queueSet = new Set(loadReadingQueue());
                const progMap = loadReadingProgressMap();
                const hiddenSet = new Set((() => { try { return JSON.parse(localStorage.getItem('rs-hidden-books') || '[]') || []; } catch (e) { return []; } })());

                document.querySelectorAll('.rs-book-card[data-slug]').forEach((card) => {
                    const slug = card.getAttribute('data-slug') || '';
                    if (hiddenSet.has(slug)) return;
                    const words = parseInt(card.getAttribute('data-words') || '0', 10) || 0;
                    const isCx = card.getAttribute('data-is-crossroads') === '1';
                    const isPp = card.getAttribute('data-is-perspectives') === '1';
                    const prog = progMap[slug];
                    let match = true;
                    if (mode === 'queue') {
                        match = queueSet.has(slug) || Boolean(prog && prog.percentComplete > 0 && prog.percentComplete < 99);
                    } else if (mode === 'crossroads') {
                        match = isCx;
                    } else if (mode === 'perspectives') {
                        match = isPp;
                    } else if (mode === 'northwood') {
                        match = WORLD_GROUPS.northwood.has(slug);
                    } else if (mode === 'blacksburg') {
                        match = WORLD_GROUPS.blacksburg.has(slug);
                    } else if (mode === 'vaeloria') {
                        match = WORLD_GROUPS.vaeloria.has(slug);
                    } else if (mode === 'short') {
                        match = words > 0 && words <= 20000;
                    }
                    card.style.display = match ? 'flex' : 'none';
                });
            });
        }

        // Bind global persistent Wave 3 listeners ONCE
        if (!window.__rsWave3GlobalBound) {
            window.__rsWave3GlobalBound = true;

            // Pointer follower for Guided Line Focus Strip
            document.addEventListener('mousemove', (ev) => {
                const overlay = document.getElementById('rs-line-focus-overlay');
                if (!overlay || overlay.hidden) return;
                const y = Math.max(48, Math.min(window.innerHeight - 48, ev.clientY));
                overlay.style.setProperty('--rs-focus-y', `${y}px`);
            }, { passive: true });

            document.addEventListener('touchmove', (ev) => {
                const overlay = document.getElementById('rs-line-focus-overlay');
                if (!overlay || overlay.hidden || !ev.touches || !ev.touches[0]) return;
                const y = Math.max(48, Math.min(window.innerHeight - 48, ev.touches[0].clientY));
                overlay.style.setProperty('--rs-focus-y', `${y}px`);
            }, { passive: true });

            // Unified Cozy Sleep Timer (Read-Aloud + Chapter Soundtracks + 10s Smooth Fade + Auto-Bookmark!)
            const unifiedSleep = {
                mode: 'off',
                endAtMs: 0,
                timerId: null,
                initialBgmVol: null
            };

            const syncSleepLabels = (text, active) => {
                const ttsBadge = document.getElementById('rs-tts-sleep-badge');
                if (ttsBadge) {
                    ttsBadge.hidden = !active;
                    if (text) ttsBadge.textContent = text;
                }
                document.querySelectorAll('[data-rs-sidebar-sleep-label]').forEach((el) => {
                    el.textContent = active && text ? text : 'Sleep Timer';
                });
                const ttsSel = document.getElementById('rs-tts-sleep');
                if (ttsSel && ttsSel.value !== unifiedSleep.mode && Array.from(ttsSel.options).some((o) => o.value === unifiedSleep.mode)) {
                    ttsSel.value = unifiedSleep.mode;
                }
            };

            const saveSleepTimerBookmark = () => {
                const pane = document.getElementById('stardust-reading-pane');
                if (!pane) return;
                const slug = pane.getAttribute('data-book-slug') || '';
                const fPath = pane.getAttribute('data-file-path') || '';
                const pTitle = pane.getAttribute('data-part-title') || document.title.split('|')[0].trim();
                if (!slug || !fPath) return;
                try {
                    const bms = JSON.parse(localStorage.getItem('rs-bookmarks') || '[]') || [];
                    const url = window.location.pathname;
                    const noteTitle = `${pTitle} (Paused by Sleep Timer)`;
                    const filtered = bms.filter((b) => !(b && b.url === url && String(b.title || '').includes('Sleep Timer')));
                    filtered.unshift({
                        series: slug,
                        filePath: fPath,
                        url: url,
                        title: noteTitle,
                        date: Date.now(),
                        savedAt: new Date().toISOString()
                    });
                    localStorage.setItem('rs-bookmarks', JSON.stringify(filtered));
                } catch (e) {}
            };

            const completeSleepTimerGracefully = () => {
                if (unifiedSleep.timerId) {
                    clearInterval(unifiedSleep.timerId);
                    unifiedSleep.timerId = null;
                }
                const bgm = document.getElementById('stardust-bgm');
                if (bgm) {
                    if (!bgm.paused) bgm.pause();
                    if (unifiedSleep.initialBgmVol !== null) {
                        bgm.volume = unifiedSleep.initialBgmVol;
                    }
                }
                unifiedSleep.initialBgmVol = null;
                const ttsClose = document.getElementById('rs-tts-close');
                if ('speechSynthesis' in window && window.speechSynthesis.speaking) {
                    try { window.speechSynthesis.cancel(); } catch (e) {}
                    if (ttsClose) ttsClose.click();
                }
                saveSleepTimerBookmark();
                unifiedSleep.mode = 'off';
                unifiedSleep.endAtMs = 0;
                syncSleepLabels('Sleep complete', true);
                showShortcutToast('Sleep Timer paused playback & bookmarked your spot');
                setTimeout(() => syncSleepLabels('', false), 4000);
            };

            window.rsSetUnifiedSleepTimer = (modeVal, quietToast = false) => {
                if (unifiedSleep.timerId) {
                    clearInterval(unifiedSleep.timerId);
                    unifiedSleep.timerId = null;
                }
                const bgm = document.getElementById('stardust-bgm');
                if (bgm && unifiedSleep.initialBgmVol !== null) {
                    bgm.volume = unifiedSleep.initialBgmVol;
                    unifiedSleep.initialBgmVol = null;
                }
                unifiedSleep.mode = String(modeVal || 'off');
                if (unifiedSleep.mode === 'off') {
                    unifiedSleep.endAtMs = 0;
                    syncSleepLabels('', false);
                    if (!quietToast) showShortcutToast('Sleep Timer: Off');
                    return;
                }
                if (unifiedSleep.mode === 'chapter') {
                    unifiedSleep.endAtMs = 0;
                    syncSleepLabels('End of Chapter', true);
                    if (!quietToast) showShortcutToast('Sleep Timer: Stops at End of Chapter');
                    return;
                }
                const mins = parseInt(unifiedSleep.mode, 10) || 15;
                unifiedSleep.endAtMs = Date.now() + mins * 60000;
                const tick = () => {
                    const remMs = unifiedSleep.endAtMs - Date.now();
                    const remSec = Math.max(0, Math.ceil(remMs / 1000));
                    if (remSec <= 0) {
                        completeSleepTimerGracefully();
                        return;
                    }
                    // Smooth 10-second bedtime fade-out on active soundtrack music!
                    const activeBgm = document.getElementById('stardust-bgm');
                    if (activeBgm && !activeBgm.paused && remSec <= 10) {
                        if (unifiedSleep.initialBgmVol === null) {
                            unifiedSleep.initialBgmVol = activeBgm.volume || 1;
                        }
                        activeBgm.volume = Math.max(0.03, unifiedSleep.initialBgmVol * (remSec / 10));
                    }
                    const m = Math.floor(remSec / 60);
                    const s = remSec % 60;
                    syncSleepLabels(`Sleep ${m}:${s < 10 ? '0' : ''}${s}`, true);
                };
                tick();
                unifiedSleep.timerId = setInterval(tick, 1000);
                if (!quietToast) showShortcutToast(`Sleep Timer: ${mins} minutes (gentle 10s fade-out)`);
            };

            // Stop at chapter transition when `End of Chapter` Sleep Timer is armed
            document.addEventListener('stardust:loaded', () => {
                if (unifiedSleep.mode === 'chapter') {
                    completeSleepTimerGracefully();
                }
            });

            // Plain-Text Selection "Quick Look" (`Who / Where?` Spoiler-Safe Refresher)
            window.rsOpenQuickLookForPhrase = async (rawSelection) => {
                const dlg = document.getElementById('rs-quick-look-dialog');
                const body = document.getElementById('rs-quick-look-body');
                const titleEl = document.getElementById('rs-quick-look-title');
                if (!dlg || !body) return;
                const cleaned = String(rawSelection || '').replace(/^[^A-Za-z0-9]+|[^A-Za-z0-9]+$/g, '').replace(/\s+/g, ' ').trim().slice(0, 64);
                if (!cleaned) return;
                if (titleEl) titleEl.textContent = `Quick Look: “${cleaned}”`;
                body.innerHTML = '<div style="padding: 1.15rem; text-align: center; color: var(--rs-text-muted);">Checking spoiler-safe story notes up through this chapter…</div>';
                if (!dlg.open) dlg.showModal();

                const pane = document.getElementById('stardust-reading-pane');
                const curPartTitle = pane ? (pane.getAttribute('data-part-title') || 'Current Chapter') : 'Current Chapter';
                const pov = pane ? (pane.getAttribute('data-pov') || '').trim() : '';
                const loc = pane ? (pane.getAttribute('data-location') || '').trim() : '';
                const searchDlg = document.getElementById('rs-inbook-search-dialog');
                let orderedUrls = [];
                try { orderedUrls = searchDlg ? (JSON.parse(searchDlg.getAttribute('data-ordered-urls') || '[]') || []) : []; } catch (e) {}
                const herePath = window.location.pathname.replace(/\/+$/, '');
                const cutoffIdx = orderedUrls.indexOf(herePath);
                const allowedUrls = (cutoffIdx >= 0) ? new Set(orderedUrls.slice(0, cutoffIdx + 1)) : new Set([herePath]);

                const esc = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
                const needle = cleaned.toLowerCase();
                let roleBadge = 'Story Term';
                if (pov && pov.toLowerCase().includes(needle)) roleBadge = 'Point-of-View Narrator';
                else if (loc && loc.toLowerCase().includes(needle)) roleBadge = 'Scene Location';

                let idxArr = [];
                try {
                    if (!window.__rsCachedGlobalSearchIdx) {
                        const r = await fetch('https://assets.raggiesoft.com/raggiesoft-books/json/search-index.json');
                        if (r.ok) window.__rsCachedGlobalSearchIdx = await r.json();
                    }
                    idxArr = Array.isArray(window.__rsCachedGlobalSearchIdx) ? window.__rsCachedGlobalSearchIdx : [];
                } catch (e) {}

                const hits = idxArr.filter((it) => {
                    if (!it || !it.url) return false;
                    const u = String(it.url).replace(/^https?:\/\/[^/]+/, '').replace('/raggiesoft-books/books', '').replace(/\/+$/, '');
                    const stripped = u.replace(/\/part-1-([^/]+)$/, '/$1');
                    if (!allowedUrls.has(u) && !allowedUrls.has(stripped)) return false;
                    return (it.content && it.content.toLowerCase().includes(needle)) || (it.title && it.title.toLowerCase().includes(needle));
                });

                if (hits.length === 0) {
                    body.innerHTML = `
                        <div class="rs-inbook-hit" style="cursor: default; transform: none;">
                            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.35rem;">
                                <strong style="font-size: 1rem; color: var(--rs-heading);">${esc(cleaned)}</strong>
                                <span style="font-size: 0.72rem; font-weight: 700; color: var(--rs-primary);">${esc(roleBadge)}</span>
                            </div>
                            <div style="font-size: 0.88rem; color: var(--rs-text-muted); line-height: 1.55;">
                                Appears right here in <strong>${esc(curPartTitle)}</strong>, with zero earlier mentions in prior chapters along your active storyline (future chapters are kept hidden to protect against spoilers).
                            </div>
                        </div>
                    `;
                    return;
                }

                const first = hits[0];
                const recent = hits.length > 1 ? hits[hits.length - 1] : hits[0];
                const normUrl = (raw) => String(raw || '').replace(/^https?:\/\/[^/]+/, '').replace('/raggiesoft-books/books', '').replace(/\/+$/, '');
                const excerptOf = (text) => {
                    const t = String(text || '');
                    const pos = t.toLowerCase().indexOf(needle);
                    if (pos === -1) return esc(t.slice(0, 180)) + '…';
                    const s = Math.max(0, pos - 75);
                    const e = Math.min(t.length, pos + cleaned.length + 95);
                    return (s > 0 ? '…' : '') + esc(t.slice(s, e)) + (e < t.length ? '…' : '');
                };

                body.innerHTML = `
                    <div class="rs-inbook-hit" style="cursor: default; transform: none;">
                        <div style="display: flex; justify-content: space-between; align-items: center; gap: 0.5rem; margin-bottom: 0.45rem;">
                            <strong style="font-size: 1.04rem; color: var(--rs-heading);">${esc(cleaned)}</strong>
                            <span style="font-size: 0.72rem; font-weight: 700; padding: 0.12rem 0.52rem; border-radius: 999px; background: var(--rs-bg); border: 1px solid var(--rs-border); color: var(--rs-primary);">${esc(roleBadge)} &bull; ${hits.length} ${hits.length === 1 ? 'chapter' : 'chapters'} so far</span>
                        </div>
                        <div style="font-size: 0.84rem; color: var(--rs-text-muted); margin-bottom: 0.65rem;">
                            Spoiler Shield Active &bull; First introduced in <a href="${esc(normUrl(first.url) + '?highlight=' + encodeURIComponent(cleaned))}" data-rs-ql-jump="true" style="color: var(--rs-primary); font-weight: 700;">${esc(first.title || 'Earlier Chapter')}</a>
                        </div>
                        <div style="font-size: 0.85rem; line-height: 1.55; padding: 0.6rem 0.75rem; border-radius: 8px; background: var(--rs-bg); border: 1px solid var(--rs-border); margin-bottom: 0.55rem;">
                            <div style="font-size: 0.74rem; font-weight: 800; color: var(--rs-primary); margin-bottom: 0.2rem;">Earliest Context — ${esc(first.title || 'First Appearance')}</div>
                            <div>${excerptOf(first.content)}</div>
                        </div>
                        ${recent !== first ? `
                        <div style="font-size: 0.85rem; line-height: 1.55; padding: 0.6rem 0.75rem; border-radius: 8px; background: var(--rs-bg); border: 1px solid var(--rs-border);">
                            <div style="font-size: 0.74rem; font-weight: 800; color: var(--rs-primary); margin-bottom: 0.2rem;">Recent Context — <a href="${esc(normUrl(recent.url) + '?highlight=' + encodeURIComponent(cleaned))}" data-rs-ql-jump="true" style="color: inherit;">${esc(recent.title || 'Recent Chapter')}</a></div>
                            <div>${excerptOf(recent.content)}</div>
                        </div>` : ''}
                    </div>
                `;
                body.querySelectorAll('[data-rs-ql-jump]').forEach((a) => {
                    a.addEventListener('click', () => dlg.close());
                });
            };

            // Delegated click handlers for Wave 3 buttons & dialogs
            document.addEventListener('click', (ev) => {
                const t = ev.target;
                if (!t || typeof t.closest !== 'function') return;

                if (t.closest('[data-rs-toggle-desktop-sidebar]')) {
                    ev.preventDefault();
                    window.rsToggleDesktopSidebar();
                    return;
                }
                if (t.closest('[data-rs-toggle-line-focus]')) {
                    ev.preventDefault();
                    window.rsCycleLineFocusMode();
                    return;
                }
                if (t.closest('[data-rs-open-controls-guide]')) {
                    ev.preventDefault();
                    const d = document.getElementById('rs-controls-guide-dialog');
                    if (d) d.showModal();
                    return;
                }
                if (t.closest('#rs-controls-guide-close')) {
                    document.getElementById('rs-controls-guide-dialog')?.close();
                    return;
                }
                if (t.closest('#rs-quick-look-close')) {
                    document.getElementById('rs-quick-look-dialog')?.close();
                    return;
                }
                if (t.closest('#rs-walkthroughs-close')) {
                    document.getElementById('rs-walkthroughs-dialog')?.close();
                    return;
                }
                const wtTrigger = t.closest('[data-rs-open-walkthroughs]');
                if (wtTrigger) {
                    ev.preventDefault();
                    const slug = wtTrigger.getAttribute('data-rs-walkthrough-book') || '';
                    const bTitle = wtTrigger.getAttribute('data-rs-walkthrough-title') || slug;
                    window.rsOpenWalkthroughsDialog(slug, bTitle);
                    return;
                }
                const sleepBtn = t.closest('[data-rs-cycle-sleep-timer]');
                if (sleepBtn) {
                    ev.preventDefault();
                    const order = ['off', '15', '30', '45', 'chapter'];
                    const idx = order.indexOf(unifiedSleep.mode);
                    const next = order[(idx + 1) % order.length];
                    window.rsSetUnifiedSleepTimer(next, false);
                    return;
                }
                const qPin = t.closest('[data-rs-queue-toggle]');
                if (qPin) {
                    ev.preventDefault();
                    ev.stopPropagation();
                    const slug = qPin.getAttribute('data-rs-queue-toggle') || '';
                    if (!slug) return;
                    const q = loadReadingQueue();
                    const pos = q.indexOf(slug);
                    if (pos >= 0) {
                        q.splice(pos, 1);
                        showShortcutToast('Removed from Up Next queue');
                    } else {
                        q.unshift(slug);
                        showShortcutToast('Pinned to Up Next reading queue');
                    }
                    saveReadingQueue(q);
                    hydrateBookshelfQueueAndFilters();
                    return;
                }
            });
        }
    })();

    // ==========================================
    // 12. STORY ARCS PLAYLIST DIALOG, FILTER BAR & SHARE COPY CONTROLLER
    // ==========================================
    // Follows `modern-web-guidance` best practices:
    //   - Uses `addEventListener()` exclusively (zero inline event handlers).
    //   - Opens `#rs-arc-playlist-dialog` via `.showModal()` and provides the
    //     bounding-box light-dismiss fallback for browsers without `closedBy` support.
    const arcDialog = document.getElementById('rs-arc-playlist-dialog');
    const arcOpenBtn = document.getElementById('rs-open-arc-playlist-btn');
    const arcCloseBtn = document.getElementById('rs-arc-playlist-close');

    if (arcDialog && !arcDialog.dataset.arcBound) {
        arcDialog.dataset.arcBound = 'true';
        if (arcOpenBtn) {
            arcOpenBtn.addEventListener('click', () => {
                arcDialog.showModal();
                const currentRow = arcDialog.querySelector('.rs-arc-stop-row.is-current');
                if (currentRow && typeof currentRow.scrollIntoView === 'function') {
                    currentRow.scrollIntoView({ block: 'nearest' });
                }
            });
        }
        if (arcCloseBtn) {
            arcCloseBtn.addEventListener('click', () => arcDialog.close());
        }
        // Fallback light-dismiss check when `HTMLDialogElement.prototype.closedBy` is unsupported (e.g., Safari)
        if (!('closedBy' in HTMLDialogElement.prototype)) {
            arcDialog.addEventListener('click', (event) => {
                const rect = arcDialog.getBoundingClientRect();
                const clickedInside = (
                    rect.top <= event.clientY &&
                    event.clientY <= rect.top + rect.height &&
                    rect.left <= event.clientX &&
                    event.clientX <= rect.left + rect.width
                );
                if (!clickedInside) {
                    arcDialog.close();
                }
            });
        }
        arcDialog.addEventListener('click', (event) => {
            const closeTrigger = event.target && event.target.closest
                ? event.target.closest('[data-close-arc-dialog="true"]')
                : null;
            if (closeTrigger && arcDialog.open) {
                arcDialog.close();
            }
        });
    }

    // Bind `/arcs` book series filter pills cleanly via `addEventListener()`
    const arcFilterButtons = document.querySelectorAll('[data-arc-filter]');
    const arcHubCards = document.querySelectorAll('#rs-arcs-hub-grid [data-arc-series]');
    arcFilterButtons.forEach((btn) => {
        if (btn.dataset.arcFilterBound) return;
        btn.dataset.arcFilterBound = 'true';
        btn.addEventListener('click', () => {
            const targetSeries = btn.getAttribute('data-arc-filter') || 'all';
            arcFilterButtons.forEach((b) => {
                const active = (b === btn);
                b.classList.toggle('is-active', active);
                b.setAttribute('aria-pressed', active ? 'true' : 'false');
            });
            arcHubCards.forEach((card) => {
                const cardSeries = card.getAttribute('data-arc-series') || '';
                card.hidden = !(targetSeries === 'all' || cardSeries === targetSeries);
            });
            try {
                const nextUrl = new URL(window.location.href);
                if (targetSeries === 'all') {
                    nextUrl.searchParams.delete('book');
                } else {
                    nextUrl.searchParams.set('book', targetSeries);
                }
                window.history.replaceState({}, '', nextUrl.pathname + nextUrl.search);
            } catch (err) {}
        });
    });

    // Bind share copy button (`[data-copy-share-url]`) without inline `onclick`
    document.querySelectorAll('[data-copy-share-url]').forEach((copyBtn) => {
        if (copyBtn.dataset.copyBound) return;
        copyBtn.dataset.copyBound = 'true';
        copyBtn.addEventListener('click', () => {
            const shareUrl = copyBtn.getAttribute('data-copy-share-url') || window.location.href;
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(shareUrl).then(() => {
                    const labelEl = copyBtn.querySelector('span');
                    const prevText = labelEl ? labelEl.textContent : '';
                    if (labelEl) labelEl.textContent = 'Copied!';
                    setTimeout(() => {
                        if (labelEl) labelEl.textContent = prevText || 'Copy Link';
                    }, 1800);
                });
            }
        });
    });

    // ========================================================================
    // 10A. LAST-READ BOOK ROUTE TRACKING (`localStorage['rs-last-read']`)
    // ========================================================================
    // Powers the "Resume Reading" button on the Library home screen!
    // `SYSTEM_ROUTES` acts as a strict denylist so visiting `/settings`, `/arcs`,
    // or `/bookmarks` NEVER overwrites the actual novel chapter you were reading—
    // and preserving `window.location.search` keeps `?arc=<slug>` Story Arc
    // Playlist Mode active when you return later!
    const SYSTEM_ROUTES = new Set([
        '/', '/index.php', '/isabel.php', '/library', '/catalog', '/arcs', '/story-arcs',
        '/illustrations', '/stats', '/settings', '/bookmarks', '/about', '/accessibility',
        '/welcome', '/setup', '/knox', '/aethel-saga', '/search'
    ]);
    const cleanPath = window.location.pathname.replace(/\/+$/, '') || '/';
    // Sanitize any previously corrupted rs-last-read pointing to a system page
    const existingLastRead = localStorage.getItem('rs-last-read');
    if (existingLastRead) {
        const cleanExisting = existingLastRead.split('?')[0].replace(/\/+$/, '') || '/';
        if (SYSTEM_ROUTES.has(cleanExisting)) {
            localStorage.removeItem('rs-last-read');
            localStorage.removeItem('rs-last-read-title');
        }
    }
    if (!SYSTEM_ROUTES.has(cleanPath) && document.getElementById('stardust-reading-pane')) {
        // Preserve active `?arc=<slug>` query string so Resume Reading restores Story Arc Playlist Mode
        const activeParams = new URLSearchParams(window.location.search || '');
        activeParams.delete('highlight');
        activeParams.delete('p');
        const cleanQuery = activeParams.toString();
        localStorage.setItem('rs-last-read', window.location.pathname + (cleanQuery ? ('?' + cleanQuery) : ''));
        if (document.title) {
            localStorage.setItem('rs-last-read-title', document.title);
        }
    }

    // ========================================================================
    // 10C. EXACT PARAGRAPH SCROLL RESUME & PER-BOOK PROGRESS BADGES (`Continue • X%`)
    // ========================================================================
    // 1. On `/library` and `/<series>`, hydrates `Continue • X%` cover badges,
    //    bottom cover progress bars, and Series Overview "Continue Reading • X%" buttons!
    // 2. Inside a story chapter (`data-file-path !== ''`), restores exact paragraph
    //    scroll position (or jumps straight to `?highlight=<term>` from In-Book Search!)
    //    and records `{ filePath, url, title, paragraphIndex, scrollRatio, percentComplete, updatedAt }`
    //    in `localStorage['rs-reading-progress']` as the reader scrolls.
    function loadReadingProgressMap() {
        try {
            const raw = JSON.parse(localStorage.getItem('rs-reading-progress') || '{}');
            return (raw && typeof raw === 'object') ? raw : {};
        } catch (e) {
            return {};
        }
    }

    function hydrateProgressBadgesOnPage() {
        const progMap = loadReadingProgressMap();
        document.querySelectorAll('[data-progress-badge]').forEach((badge) => {
            const slug = badge.getAttribute('data-progress-badge') || '';
            const entry = progMap[slug];
            if (entry && typeof entry.percentComplete === 'number' && entry.percentComplete > 0) {
                const pct = Math.max(1, Math.min(100, Math.round(entry.percentComplete)));
                const isDone = pct >= 99;
                badge.textContent = isDone ? 'Finished' : (`Continue • ${pct}%`);
                badge.classList.toggle('rs-card-finished-ribbon', isDone);
                badge.style.display = 'inline-block';
            } else {
                badge.classList.remove('rs-card-finished-ribbon');
                badge.style.display = 'none';
            }
        });
        document.querySelectorAll('[data-progress-bar]').forEach((bar) => {
            const slug = bar.getAttribute('data-progress-bar') || '';
            const entry = progMap[slug];
            const fill = bar.querySelector('.rs-card-progress-fill');
            if (entry && typeof entry.percentComplete === 'number' && entry.percentComplete > 0 && fill) {
                const pct = Math.max(2, Math.min(100, Math.round(entry.percentComplete)));
                fill.style.width = pct + '%';
                bar.style.display = 'block';
            } else {
                bar.style.display = 'none';
            }
        });

        const landingBtn = document.getElementById('rs-landing-start-btn');
        const landingLabel = document.getElementById('rs-landing-start-label');
        if (landingBtn && landingLabel) {
            const slug = landingBtn.getAttribute('data-book-slug') || '';
            const entry = progMap[slug];
            if (entry && entry.url && typeof entry.percentComplete === 'number' && entry.percentComplete > 0) {
                const pct = Math.max(1, Math.min(100, Math.round(entry.percentComplete)));
                landingBtn.href = entry.url;
                landingLabel.textContent = `Continue Reading • ${pct}%`;
            }
        }
    }
    hydrateProgressBadgesOnPage();

    const readingPaneEl = document.getElementById('stardust-reading-pane');
    const activeBookSlug = readingPaneEl ? (readingPaneEl.getAttribute('data-book-slug') || '') : '';
    const activeFilePath = readingPaneEl ? (readingPaneEl.getAttribute('data-file-path') || '') : '';
    const activePartTitle = readingPaneEl ? (readingPaneEl.getAttribute('data-part-title') || '') : '';
    const activePartIndex = readingPaneEl ? (parseInt(readingPaneEl.getAttribute('data-part-index') || '0', 10) || 0) : 0;
    const activePartTotal = readingPaneEl ? (parseInt(readingPaneEl.getAttribute('data-part-total') || '0', 10) || 0) : 0;

    if (readingPaneEl && activeBookSlug && activeFilePath && contentBody) {
        const proseBlocks = Array.from(contentBody.querySelectorAll('p, blockquote, pre, ul, ol, h2, h3, .zoe-kernel-log'));
        const urlParams = new URLSearchParams(window.location.search || '');
        const highlightQuery = (urlParams.get('highlight') || '').trim();
        const explicitParaParam = urlParams.has('p') ? parseInt(urlParams.get('p') || '0', 10) : null;
        const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        // ====================================================================
        // 10C-1. BOOK-STYLE PAGES MULTI-COLUMN ENGINE (`#rs-paged-viewport`)
        // ====================================================================
        // Flows the chapter horizontally into integer-pixel 1-page or 2-page
        // hardcover spreads (`colsPerSpread = 2` on wide viewports >= 900px when
        // `currentPageSpread === 'auto'`), keeping exact `paragraphIndex` parity
        // across window resizes, font size adjustments, Read Aloud, and backups!
        const pagedViewport = document.getElementById('rs-paged-viewport');
        const pagedColumns = document.getElementById('rs-paged-columns');
        const pageTurnBar = document.getElementById('rs-page-turn-bar');
        const pagePrevBtn = document.getElementById('rs-page-prev-btn');
        const pageNextBtn = document.getElementById('rs-page-next-btn');
        const pageNextLbl = document.getElementById('rs-page-next-label');
        const pageStatusEl = document.getElementById('rs-page-status');
        const pagePctEl = document.getElementById('rs-page-chapter-pct');
        const pageScrubber = document.getElementById('rs-page-scrubber');

        // Hoist any `<dialog>` inside `#rs-paged-viewport` up to `readingPaneEl`
        // so modal dialogs never live inside a CSS `transform` subtree.
        if (pagedViewport) {
            pagedViewport.querySelectorAll('dialog').forEach((dlg) => {
                readingPaneEl.appendChild(dlg);
            });
            pagedViewport.querySelectorAll('img[loading="lazy"]').forEach((img) => {
                img.setAttribute('loading', 'eager');
            });
        }

        const pgState = {
            currentSpread: 0,
            totalSpreads: 1,
            totalColumns: 1,
            proseSpreads: 1,
            proseColumns: 1,
            hasDedicatedCrossroads: false,
            colsPerSpread: 1,
            colWidth: 0,
            colGap: 40,
            stridePx: 0,
            anchorParagraphIdx: 0,
            boundaryArrivedAt: Date.now(),
            edgePauseDir: 0,
            edgePauseAt: 0,
            recalcTimer: null
        };

        // ====================================================================
        // PARALLEL PERSPECTIVES COMPLETION TRACKER & NUDGE-BASED REUNION CARD
        // ====================================================================
        // Plain-English 100-Level Walkthrough:
        //   - Stores which character perspective tracks a reader has completed
        //     inside `localStorage['rs-perspectives-read']` (`{ "<bookSlug>": { "<groupId>": ["<trackId>"] } }`).
        //   - When the reader finishes a perspective track (`[data-pp-mode="reunion"]`),
        //     we mark `data-pp-completed-track` as Read (`✓`).
        //   -Choices are NEVER locked:
        //       * If another perspective hasn't been read yet, its "Read <Perspective>"
        //         button is highlighted while "Continue to Reunion" remains freely unlocked.
        //       * Once ALL perspectives in the split have been read, we gently NUDGE the
        //         reader forward to the Reunion (`rs-btn-primary` on "All Perspectives Complete — Continue to Reunion")!
        try {
            const loadPerspReadMap = () => {
                try { return JSON.parse(localStorage.getItem('rs-perspectives-read') || '{}') || {}; } catch (e) { return {}; }
            };
            const markPerspTrackRead = (bSlug, gId, trId) => {
                if (!bSlug || !gId || !trId) return loadPerspReadMap();
                const map = loadPerspReadMap();
                if (!map[bSlug] || typeof map[bSlug] !== 'object') map[bSlug] = {};
                const cur = Array.isArray(map[bSlug][gId]) ? map[bSlug][gId] : [];
                if (!cur.includes(trId)) {
                    cur.push(trId);
                    map[bSlug][gId] = cur;
                    localStorage.setItem('rs-perspectives-read', JSON.stringify(map));
                }
                return map;
            };

            // Hydrate "Read" pills on Series Overview (`landing.php`)
            const ppMapInit = loadPerspReadMap();
            document.querySelectorAll('[data-perspective-read-badge]').forEach((badgeEl) => {
                const parts = (badgeEl.getAttribute('data-perspective-read-badge') || '').split(':');
                if (parts.length === 3) {
                    const doneList = (ppMapInit[parts[0]] && ppMapInit[parts[0]][parts[1]]) || [];
                    badgeEl.hidden = !doneList.includes(parts[2]);
                }
            });

            // Hide or update the post-reunion reminder bar on `reunion_part` once all perspectives are read
            document.querySelectorAll('[data-pp-rejoined-bar]').forEach((barEl) => {
                const bSlug = barEl.getAttribute('data-pp-book') || '';
                const gId   = barEl.getAttribute('data-pp-group') || '';
                const allIds = (barEl.getAttribute('data-pp-all-tracks') || '').split(',').filter(Boolean);
                const doneList = (ppMapInit[bSlug] && ppMapInit[bSlug][gId]) || [];
                if (allIds.length > 0 && allIds.every((id) => doneList.includes(id))) {
                    barEl.hidden = true;
                }
            });

            // Hydrate Separation & Reunion Loop-Back Card (`#rs-parallel-perspectives`)
            const ppSection = document.getElementById('rs-parallel-perspectives');
            if (ppSection) {
                const ppMode   = ppSection.getAttribute('data-pp-mode') || 'separation';
                const ppBook   = ppSection.getAttribute('data-pp-book') || '';
                const ppGroup  = ppSection.getAttribute('data-pp-group') || '';
                const ppJustDone = ppSection.getAttribute('data-pp-completed-track') || '';
                const allTrackIds = (ppSection.getAttribute('data-pp-all-tracks') || '').split(',').filter(Boolean);

                const liveMap = (ppMode === 'reunion' && ppJustDone)
                    ? markPerspTrackRead(ppBook, ppGroup, ppJustDone)
                    : ppMapInit;
                const readSet = new Set((liveMap[ppBook] && liveMap[ppBook][ppGroup]) || []);
                const allPerspectivesRead = allTrackIds.length > 0 && allTrackIds.every((id) => readSet.has(id));
                const unreadCount = allTrackIds.filter((id) => !readSet.has(id)).length;

                // Update per-track cards (`✓ Read` pills & button labels/highlights)
                ppSection.querySelectorAll('[data-pp-track-card]').forEach((cardEl) => {
                    const trId = cardEl.getAttribute('data-pp-track-card') || '';
                    const isRead = readSet.has(trId);
                    const statusPill = cardEl.querySelector('[data-pp-track-status]');
                    const statusLbl  = cardEl.querySelector('[data-pp-track-status-label]');
                    const btnEl      = cardEl.querySelector('[data-pp-track-btn]');
                    const btnLbl     = cardEl.querySelector('[data-pp-track-btn-label]');
                    const shortName  = (btnEl && btnEl.getAttribute('data-pp-track-short')) || 'Perspective';

                    if (statusPill) {
                        statusPill.style.display = isRead ? 'inline-flex' : 'none';
                        if (statusLbl) {
                            statusLbl.textContent = (ppMode === 'reunion' && trId === ppJustDone) ? 'Just Read' : 'Read';
                        }
                    }
                    if (btnEl && btnLbl) {
                        if (ppMode === 'reunion') {
                            btnLbl.textContent = isRead ? ('Read ' + shortName + ' Again') : ('Read ' + shortName + ' Now');
                            btnEl.classList.toggle('rs-btn-primary', !isRead && !allPerspectivesRead);
                            cardEl.classList.toggle('is-selected', !isRead && !allPerspectivesRead);
                        } else if (isRead) {
                            btnLbl.textContent = 'Read ' + shortName + ' Again';
                        }
                    }
                });

                // Update the Reunion Nudge Bar (`allPerspectivesRead` nudges forward to the Reunion!)
                if (ppMode === 'reunion') {
                    const nudgeBadge = ppSection.querySelector('[data-pp-reunion-nudge-badge]');
                    const nudgeText  = ppSection.querySelector('[data-pp-reunion-nudge-text]');
                    const contBtn    = ppSection.querySelector('[data-pp-reunion-continue-btn]');
                    const contLbl    = ppSection.querySelector('[data-pp-reunion-btn-label]');
                    if (allPerspectivesRead) {
                        if (nudgeBadge) nudgeBadge.textContent = 'All Perspectives Read \u2022 Ready to Reunite';
                        if (nudgeText) nudgeText.textContent = 'You have experienced every perspective of this separation! Continue on together into their reunion chapter whenever you are ready.';
                        if (contBtn) contBtn.classList.add('rs-btn-primary');
                        if (contLbl) contLbl.textContent = 'All Perspectives Read \u2014 Continue to Reunion';
                    } else {
                        if (nudgeBadge) nudgeBadge.textContent = `${readSet.size} of ${allTrackIds.length} Perspectives Read \u2022 Your Choice`;
                        if (nudgeText) nudgeText.textContent = unreadCount === 1
                            ? 'You can jump back below to read the other character\u2019s perspective first, or continue straight into the reunion chapter right now.'
                            : 'You can explore the other perspectives below first, or continue straight into the reunion chapter right now.';
                        if (contBtn) contBtn.classList.remove('rs-btn-primary');
                        if (contLbl) contLbl.textContent = 'Continue Straight to Reunion';
                    }
                }
            }
        } catch (e) {}

        // Dedicated Full-Page Story Crossroads / Parallel Perspectives Stage (`Book Pages` Mode):
        // Keeps `#rs-story-crossroads` and `#rs-parallel-perspectives` out of `.rs-paged-columns` when paginated so the
        // cards & 16:9 artwork get their own full-width final page instead of
        // slicing across narrow prose columns, while restoring inline placement in Scroll mode!
        const crossroadsOriginalEl = document.getElementById('rs-story-crossroads') || document.getElementById('rs-parallel-perspectives');
        let crossroadsInlineAnchor = null;
        let crossroadsStageEl = null;
        if (pagedViewport && crossroadsOriginalEl && crossroadsOriginalEl.parentNode) {
            crossroadsInlineAnchor = document.createComment('rs-story-crossroads-inline-anchor');
            crossroadsOriginalEl.parentNode.insertBefore(crossroadsInlineAnchor, crossroadsOriginalEl);
            crossroadsStageEl = document.createElement('div');
            crossroadsStageEl.id = 'rs-crossroads-spread-stage';
            crossroadsStageEl.className = 'rs-crossroads-spread-stage';
            crossroadsStageEl.hidden = true;
            pagedViewport.appendChild(crossroadsStageEl);
        }

        // In Book Pages mode, tapping the inline bottom "Choose Story Path" or "Choose Perspective" link jumps straight
        // to the dedicated full-page spread!
        const inlineNextChooseLink = document.getElementById('reader-btn-next');
        if (inlineNextChooseLink && (inlineNextChooseLink.getAttribute('href') === '#rs-story-crossroads' || inlineNextChooseLink.getAttribute('href') === '#rs-parallel-perspectives')) {
            inlineNextChooseLink.addEventListener('click', (ev) => {
                if (isPagedModeActive() && pgState.hasDedicatedCrossroads) {
                    ev.preventDefault();
                    applySpreadTransform(pgState.totalSpreads - 1, true);
                    saveChapterProgressSnapshot();
                }
            }, { signal: audioSignal });
        }

        const isPagedModeActive = () => Boolean(
            pagedViewport &&
            pagedColumns &&
            document.documentElement.getAttribute('data-reading-flow') !== 'scroll'
        );

        const findFirstVisibleParagraphIndex = () => {
            if (!proseBlocks.length) return 0;
            if (!isPagedModeActive()) {
                const paneRect = readingPaneEl.getBoundingClientRect();
                const scrollTop = readingPaneEl.scrollTop || window.scrollY || 0;
                if (scrollTop <= 24) return 0;
                const targetY = paneRect.top + 96;
                for (let i = 0; i < proseBlocks.length; i++) {
                    if (proseBlocks[i].getBoundingClientRect().bottom >= targetY) return i;
                }
                return 0;
            }
            if (pgState.hasDedicatedCrossroads && pgState.currentSpread >= pgState.proseSpreads) {
                return Math.max(0, proseBlocks.length - 1);
            }
            const vpRect = pagedViewport.getBoundingClientRect();
            for (let i = 0; i < proseBlocks.length; i++) {
                const rects = proseBlocks[i].getClientRects();
                for (let r = 0; r < rects.length; r++) {
                    const bx = rects[r];
                    if (bx.width > 0 && bx.height > 0 && bx.right > vpRect.left + 8 && bx.left < vpRect.right - 8) {
                        return i;
                    }
                }
            }
            return pgState.anchorParagraphIdx || 0;
        };

        const saveChapterProgressSnapshot = () => {
            let scrollRatio = 0;
            let paraIdx = 0;
            if (isPagedModeActive()) {
                paraIdx = findFirstVisibleParagraphIndex();
                pgState.anchorParagraphIdx = paraIdx;
                scrollRatio = pgState.totalSpreads <= 1
                    ? 1
                    : Math.max(0, Math.min(1, Math.round((pgState.currentSpread / (pgState.totalSpreads - 1)) * 1000) / 1000));
            } else {
                const scrollTop = readingPaneEl.scrollTop || window.scrollY || 0;
                const maxScroll = Math.max(1, (readingPaneEl.scrollHeight - readingPaneEl.clientHeight) || (document.documentElement.scrollHeight - window.innerHeight) || 1);
                scrollRatio = Math.max(0, Math.min(1, Math.round((scrollTop / maxScroll) * 1000) / 1000));
                paraIdx = findFirstVisibleParagraphIndex();
                pgState.anchorParagraphIdx = paraIdx;
            }

            let pctComplete = 1;
            if (activePartTotal > 0 && activePartIndex > 0) {
                pctComplete = Math.max(1, Math.min(100, Math.round((((activePartIndex - 1) + scrollRatio) / activePartTotal) * 100)));
            } else {
                pctComplete = Math.max(1, Math.min(100, Math.round(scrollRatio * 100)));
            }

            const progMap = loadReadingProgressMap();
            progMap[activeBookSlug] = {
                filePath: activeFilePath,
                url: window.location.pathname,
                title: activePartTitle || document.title.split('|')[0].trim(),
                paragraphIndex: paraIdx,
                scrollRatio: scrollRatio,
                percentComplete: pctComplete,
                updatedAt: new Date().toISOString()
            };
            try {
                localStorage.setItem('rs-reading-progress', JSON.stringify(progMap));
            } catch (e) {}
        };

        const syncPageTurnBarUi = () => {
            if (!pageTurnBar) return;
            if (!isPagedModeActive()) {
                pageTurnBar.hidden = true;
                return;
            }
            pageTurnBar.hidden = false;
            const curHuman = pgState.currentSpread + 1;
            const totHuman = pgState.totalSpreads;
            const hasCrossroadsEnd = Boolean(crossroadsOriginalEl || document.getElementById('rs-story-crossroads') || document.getElementById('rs-parallel-perspectives'));
            const onCrossroadsSpread = Boolean(pgState.hasDedicatedCrossroads && pgState.currentSpread >= pgState.proseSpreads);
            const nextChapterLink = document.getElementById('reader-btn-next');
            const prevChapterLink = document.getElementById('reader-btn-prev');
            const canNextChapter = Boolean(!hasCrossroadsEnd && nextChapterLink && nextChapterLink.tagName === 'A' && nextChapterLink.href);
            const canPrevChapter = Boolean(prevChapterLink && prevChapterLink.tagName === 'A' && prevChapterLink.href);

            if (typeof window.rsRenderFooterStatusReadout === 'function') {
                window.rsRenderFooterStatusReadout({
                    pageStatusEl,
                    pagePctEl,
                    pgState,
                    curHuman,
                    totHuman,
                    onCrossroadsSpread
                });
            } else {
                if (pageStatusEl) {
                    if (onCrossroadsSpread) {
                        pageStatusEl.textContent = `Story Crossroads (Page ${pgState.totalColumns} of ${pgState.totalColumns})`;
                    } else if (pgState.colsPerSpread === 2) {
                        const leftPageNum = pgState.currentSpread * 2 + 1;
                        const rightPageNum = Math.min(pgState.proseColumns, leftPageNum + 1);
                        pageStatusEl.textContent = leftPageNum === rightPageNum
                            ? `Page ${leftPageNum} of ${pgState.totalColumns}`
                            : `Pages ${leftPageNum}\u2013${rightPageNum} of ${pgState.totalColumns}`;
                    } else {
                        pageStatusEl.textContent = `Page ${curHuman} of ${totHuman}`;
                    }
                }
                if (pagePctEl) {
                    const pct = totHuman <= 1 ? 100 : Math.round((curHuman / totHuman) * 100);
                    pagePctEl.textContent = `\u2022 ${pct}%`;
                }
            }
            if (pageScrubber) {
                pageScrubber.max = String(Math.max(1, totHuman));
                pageScrubber.value = String(curHuman);
                pageScrubber.disabled = totHuman <= 1;
            }
            if (pagePrevBtn) {
                const prevDisabled = (pgState.currentSpread <= 0 && !canPrevChapter);
                pagePrevBtn.disabled = prevDisabled;
                pagePrevBtn.setAttribute('aria-disabled', prevDisabled ? 'true' : 'false');
            }
            if (pageNextBtn) {
                const atEnd = pgState.currentSpread + 1 >= totHuman;
                const nextDisabled = (atEnd && !canNextChapter);
                pageNextBtn.disabled = nextDisabled;
                pageNextBtn.setAttribute('aria-disabled', nextDisabled ? 'true' : 'false');
                if (pageNextLbl) {
                    pageNextLbl.textContent = (atEnd && hasCrossroadsEnd)
                        ? 'Choose Path'
                        : ((atEnd && canNextChapter) ? 'Next Chapter' : 'Next');
                }
            }
        };

        const applySpreadTransform = (spreadIdx, animate = true) => {
            if (!pagedColumns || !pagedViewport) return;
            pagedViewport.scrollLeft = 0;
            const prevSpread = pgState.currentSpread;
            const clampedSpread = Math.max(0, Math.min(pgState.totalSpreads - 1, spreadIdx));
            pgState.currentSpread = clampedSpread;
            // Track when the reader freshly steps onto Spread 0 or the final Spread so
            // Option A ("Boundary Pause") absorbs fast wheel/Magic Trackpad momentum at chapter edges
            // instead of accidentally launching into the previous or next chapter!
            if (clampedSpread !== prevSpread) {
                pgState.edgePauseDir = 0;
                pgState.edgePauseAt = 0;
                if (clampedSpread === 0 || clampedSpread + 1 >= pgState.totalSpreads) {
                    pgState.boundaryArrivedAt = Date.now();
                }
            }
            const onCrossroadsSpread = Boolean(pgState.hasDedicatedCrossroads && clampedSpread >= pgState.proseSpreads);
            pagedViewport.classList.toggle('is-crossroads-spread', onCrossroadsSpread);
            pagedColumns.classList.toggle('is-hidden-for-crossroads', onCrossroadsSpread);
            if (crossroadsStageEl) {
                crossroadsStageEl.hidden = !onCrossroadsSpread;
                if (onCrossroadsSpread) crossroadsStageEl.scrollTop = 0;
            }
            if (!animate || reduceMotion) {
                pagedColumns.classList.add('no-page-anim');
            } else {
                pagedColumns.classList.remove('no-page-anim');
            }
            const proseSpreadIdx = Math.min(clampedSpread, Math.max(0, pgState.proseSpreads - 1));
            const offsetPx = proseSpreadIdx * pgState.stridePx;
            pagedColumns.style.transform = `translate3d(-${offsetPx}px, 0, 0)`;
            if (!animate || reduceMotion) {
                requestAnimationFrame(() => pagedColumns.classList.remove('no-page-anim'));
            }
            syncPageTurnBarUi();
        };

        const getSpreadForElement = (el) => {
            if (!el || !pagedColumns || pgState.colWidth <= 0) return 0;
            if (pgState.hasDedicatedCrossroads && crossroadsOriginalEl && (el === crossroadsOriginalEl || crossroadsOriginalEl.contains(el))) {
                return Math.max(0, pgState.totalSpreads - 1);
            }
            const trackRect = pagedColumns.getBoundingClientRect();
            const rects = el.getClientRects ? el.getClientRects() : [];
            const firstRect = (rects && rects.length > 0) ? rects[0] : el.getBoundingClientRect();
            const relLeft = firstRect.left - trackRect.left;
            const colIdx = Math.max(0, Math.floor((relLeft + 4) / (pgState.colWidth + pgState.colGap)));
            return Math.max(0, Math.min(pgState.proseSpreads - 1, Math.floor(colIdx / pgState.colsPerSpread)));
        };

        const recalculatePaginationGeometry = (preserveParagraphAnchor = true, openAtLastPage = false) => {
            if (!pagedViewport || !pagedColumns) return;
            const readerPageBox = readingPaneEl.querySelector('.reader-page');
            if (!isPagedModeActive()) {
                // Restore `#rs-story-crossroads` back into its natural inline bottom-of-chapter position
                if (crossroadsOriginalEl && crossroadsInlineAnchor && crossroadsInlineAnchor.parentNode && crossroadsOriginalEl.parentNode !== crossroadsInlineAnchor.parentNode) {
                    crossroadsInlineAnchor.parentNode.insertBefore(crossroadsOriginalEl, crossroadsInlineAnchor.nextSibling);
                }
                if (crossroadsStageEl) crossroadsStageEl.hidden = true;
                if (readerPageBox) readerPageBox.classList.remove('is-spread-two');
                pagedViewport.classList.remove('is-two-page', 'is-crossroads-spread');
                pagedColumns.classList.remove('is-hidden-for-crossroads');
                pagedColumns.style.removeProperty('width');
                pagedColumns.style.removeProperty('height');
                pagedColumns.style.removeProperty('column-width');
                pagedColumns.style.removeProperty('column-gap');
                pagedColumns.style.removeProperty('transform');
                pagedViewport.style.removeProperty('--rs-page-height');
                syncPageTurnBarUi();
                if (preserveParagraphAnchor && proseBlocks[pgState.anchorParagraphIdx]) {
                    proseBlocks[pgState.anchorParagraphIdx].scrollIntoView({ behavior: 'auto', block: 'start' });
                }
                return;
            }

            // Lift `#rs-story-crossroads` out of `.rs-paged-columns` onto its dedicated final spread stage!
            const hasDedicatedCx = Boolean(crossroadsOriginalEl && crossroadsStageEl);
            if (hasDedicatedCx && crossroadsOriginalEl.parentNode !== crossroadsStageEl) {
                crossroadsStageEl.appendChild(crossroadsOriginalEl);
            }
            pagedColumns.classList.remove('is-hidden-for-crossroads');

            // Decide 2-page side-by-side spread vs 1-page centered layout based on preference + viewport width
            const wantSpreadTwo = (document.documentElement.getAttribute('data-page-spread') !== 'single') && (readingPaneEl.clientWidth >= 960);
            if (readerPageBox) {
                readerPageBox.classList.toggle('is-spread-two', wantSpreadTwo);
            }

            const vpW = Math.max(240, Math.floor(pagedViewport.clientWidth));
            const vpH = Math.max(220, Math.floor(pagedViewport.clientHeight));
            const useTwoCols = wantSpreadTwo && vpW >= 880;
            const cols = useTwoCols ? 2 : 1;
            const gap = useTwoCols ? 56 : 40;
            const colW = useTwoCols
                ? Math.max(320, Math.floor((vpW - gap) / 2))
                : Math.min(vpW, 760);
            const trackW = useTwoCols ? (colW * 2 + gap) : colW;

            pagedViewport.classList.toggle('is-two-page', useTwoCols);
            pagedViewport.style.setProperty('--rs-page-height', `${vpH}px`);
            pagedColumns.classList.add('no-page-anim');
            pagedColumns.style.width = `${trackW}px`;
            pagedColumns.style.height = `${vpH}px`;
            pagedColumns.style.columnWidth = `${colW}px`;
            pagedColumns.style.columnGap = `${gap}px`;
            pagedColumns.style.transform = 'translate3d(0, 0, 0)';

            // Measure exact rendered prose column count from `scrollWidth`, then append +1 dedicated
            // full-width spread whenever this chapter ends at a Story Crossroads!
            const rawScrollW = Math.max(trackW, pagedColumns.scrollWidth);
            const proseCols = Math.max(1, Math.round((rawScrollW + gap) / (colW + gap)));
            const proseSpreads = Math.max(1, Math.ceil(proseCols / cols));
            const totalSpreads = hasDedicatedCx ? (proseSpreads + 1) : proseSpreads;
            const totalCols = hasDedicatedCx ? (proseCols + 1) : proseCols;

            pgState.hasDedicatedCrossroads = hasDedicatedCx;
            pgState.proseColumns = proseCols;
            pgState.proseSpreads = proseSpreads;
            pgState.colsPerSpread = cols;
            pgState.colWidth = colW;
            pgState.colGap = gap;
            pgState.stridePx = trackW + gap;
            pgState.totalColumns = totalCols;
            pgState.totalSpreads = totalSpreads;

            const wasOnCrossroads = Boolean(hasDedicatedCx && pgState.currentSpread >= proseSpreads);
            let targetSpread = 0;
            if (openAtLastPage || wasOnCrossroads) {
                targetSpread = totalSpreads - 1;
            } else if (preserveParagraphAnchor && proseBlocks[pgState.anchorParagraphIdx]) {
                targetSpread = getSpreadForElement(proseBlocks[pgState.anchorParagraphIdx]);
            } else {
                targetSpread = Math.min(pgState.currentSpread, totalSpreads - 1);
            }
            applySpreadTransform(targetSpread, false);
        };

        window.rsSchedulePaginationRecalc = (preserveAnchor = true) => {
            if (pgState.recalcTimer) clearTimeout(pgState.recalcTimer);
            pgState.recalcTimer = setTimeout(() => {
                recalculatePaginationGeometry(preserveAnchor, false);
                saveChapterProgressSnapshot();
            }, 40);
        };

        window.rsJumpToElementPage = (targetEl, animate = true) => {
            if (!targetEl || !isPagedModeActive()) return false;
            const targetSpread = getSpreadForElement(targetEl);
            applySpreadTransform(targetSpread, animate);
            saveChapterProgressSnapshot();
            return true;
        };

        // Jump directly to first (`'start'`) or last (`'end'`) spread of the chapter (`Home` / `End` keys)
        window.rsJumpBookBoundary = (which) => {
            if (!isPagedModeActive()) return false;
            const target = (which === 'end') ? Math.max(0, pgState.totalSpreads - 1) : 0;
            applySpreadTransform(target, true);
            saveChapterProgressSnapshot();
            return true;
        };

        // Turn spreads forward (`delta > 0`) or backward (`delta < 0`) with:
        //   1. Unconditional Story Crossroads Hard Stop on the final spread (every input method!).
        //   2. Option A Chapter-Boundary Pause (`source === 'wheel' | 'swipe'`) so Magic Trackpads,
        //      Precision Touchpads, mouse scroll wheels, and touch swipes pause cleanly on Spread 1
        //      or Spread N before a fresh deliberate gesture crosses into Previous / Next Chapter.
        window.rsStepBookPage = (delta, opts = {}) => {
            if (!isPagedModeActive()) return false;
            const source = (opts && opts.source) ? opts.source : 'button';
            const isGestureInput = (source === 'wheel' || source === 'swipe');
            const now = Date.now();

            if (delta > 0) {
                if (pgState.currentSpread + 1 < pgState.totalSpreads) {
                    applySpreadTransform(pgState.currentSpread + 1, true);
                    saveChapterProgressSnapshot();
                    return true;
                }
                // HARD STOP at Story Crossroads: NEVER skip past a branching choice on ANY input!
                const crossroadsEl = document.getElementById('rs-story-crossroads');
                if (crossroadsEl) {
                    const cxSpread = getSpreadForElement(crossroadsEl);
                    if (pgState.currentSpread !== cxSpread) {
                        applySpreadTransform(cxSpread, true);
                    }
                    const firstChoice = crossroadsEl.querySelector('a, button');
                    if (firstChoice && source === 'key' && typeof firstChoice.focus === 'function') {
                        firstChoice.focus({ preventScroll: true });
                    }
                    showShortcutToast('Choose your Story Crossroads path on this page');
                    return true;
                }
                const nextBtn = document.getElementById('reader-btn-next');
                if (nextBtn && nextBtn.tagName === 'A' && nextBtn.href) {
                    // Option A — Chapter-Boundary Pause for Mouse Wheel, Magic Trackpad, & Touch Swipes:
                    // First arrival (< 600ms) or first scroll/swipe at the end of a chapter pauses cleanly
                    // and prompts the reader; a deliberate second gesture after >= 450ms (within 4s) advances!
                    if (isGestureInput) {
                        const justArrived = pgState.boundaryArrivedAt && (now - pgState.boundaryArrivedAt < 600);
                        if (justArrived || pgState.edgePauseDir !== 1 || (now - (pgState.edgePauseAt || 0) > 4000)) {
                            pgState.edgePauseDir = 1;
                            pgState.edgePauseAt = now;
                            showShortcutToast('End of chapter \u2014 scroll or swipe again for Next Chapter \u2192');
                            return true;
                        }
                        if (now - (pgState.edgePauseAt || 0) < 450) {
                            return true;
                        }
                    }
                    pgState.edgePauseDir = 0;
                    pgState.edgePauseAt = 0;
                    showShortcutToast('Next Chapter \u2192');
                    nextBtn.click();
                    return true;
                }
                return true;
            }
            if (delta < 0) {
                if (pgState.currentSpread > 0) {
                    applySpreadTransform(pgState.currentSpread - 1, true);
                    saveChapterProgressSnapshot();
                    return true;
                }
                const prevBtn = document.getElementById('reader-btn-prev');
                if (prevBtn && prevBtn.tagName === 'A' && prevBtn.href) {
                    if (isGestureInput) {
                        const justArrived = pgState.boundaryArrivedAt && (now - pgState.boundaryArrivedAt < 600);
                        if (justArrived || pgState.edgePauseDir !== -1 || (now - (pgState.edgePauseAt || 0) > 4000)) {
                            pgState.edgePauseDir = -1;
                            pgState.edgePauseAt = now;
                            showShortcutToast('Start of chapter \u2014 scroll or swipe again for \u2190 Previous Chapter');
                            return true;
                        }
                        if (now - (pgState.edgePauseAt || 0) < 450) {
                            return true;
                        }
                    }
                    pgState.edgePauseDir = 0;
                    pgState.edgePauseAt = 0;
                    try { sessionStorage.setItem('rs-open-at-last-page', '1'); } catch (e) {}
                    showShortcutToast('\u2190 Previous Chapter');
                    prevBtn.click();
                    return true;
                }
                return true;
            }
            return false;
        };

        // Bind footer buttons, scrubber, touch swipe, wheel/Magic Trackpad, margin tap zones, image load, & ResizeObserver
        if (pagePrevBtn) {
            pagePrevBtn.addEventListener('click', () => window.rsStepBookPage(-1, { source: 'button' }), { signal: audioSignal });
        }
        if (pageNextBtn) {
            pageNextBtn.addEventListener('click', () => window.rsStepBookPage(1, { source: 'button' }), { signal: audioSignal });
        }
        if (pageScrubber) {
            pageScrubber.addEventListener('input', () => {
                const target = Math.max(0, (parseInt(pageScrubber.value, 10) || 1) - 1);
                applySpreadTransform(target, false);
                saveChapterProgressSnapshot();
            }, { signal: audioSignal });
        }

        const navFlowToggle = document.getElementById('rs-nav-flow-toggle');
        if (navFlowToggle) {
            const navLbl = document.getElementById('rs-nav-flow-label');
            if (navLbl) navLbl.textContent = isPagedModeActive() ? 'Book Pages' : 'Scroll Mode';
            navFlowToggle.addEventListener('click', () => {
                pgState.anchorParagraphIdx = findFirstVisibleParagraphIndex();
                const nextFlow = isPagedModeActive() ? 'scroll' : 'paged';
                applyReadingFlow(nextFlow, true);
                showShortcutToast(nextFlow === 'paged' ? 'Book Pages Mode (\u2190 / \u2192 to turn pages)' : 'Continuous Scroll Mode');
            }, { signal: audioSignal });
        }

        if (pagedViewport) {
            // Left/Right outer 18% margin tap zones (leaves links, buttons, images, carousels, & text selection untouched!)
            pagedViewport.addEventListener('click', (e) => {
                if (!isPagedModeActive()) return;
                const sel = window.getSelection ? String(window.getSelection() || '').trim() : '';
                if (sel.length > 0) return;
                if (e.target && e.target.closest && e.target.closest('a, button, input, select, textarea, summary, label, audio, video, img, [data-hero-carousel], .rs-wiki-link, .foreign-language')) {
                    return;
                }
                const rect = pagedViewport.getBoundingClientRect();
                const relX = e.clientX - rect.left;
                if (relX >= 0 && relX <= rect.width * 0.18) {
                    window.rsStepBookPage(-1, { source: 'tap' });
                } else if (relX >= rect.width * 0.82 && relX <= rect.width) {
                    window.rsStepBookPage(1, { source: 'tap' });
                }
            }, { signal: audioSignal });

            // Horizontal AND vertical swipe page turns for iOS/iPadOS/Android touchscreens
            // (so both Kindle-style left/right swipes AND natural thumb-scroll up/down flicks
            // turn pages cleanly in Book Pages mode, while preserving inner scrollable boxes
            // like Story Crossroads spreads or `<pre>` code blocks and pinch-to-zoom!)
            let pgTouchX = null;
            let pgTouchY = null;
            let pgTouchInScrollable = false;

            const isTouchInsideScrollableChild = (targetEl) => {
                let node = (targetEl && targetEl.nodeType === 1) ? targetEl : (targetEl ? targetEl.parentElement : null);
                while (node && node !== pagedViewport && pagedViewport.contains(node)) {
                    if (node.classList && node.classList.contains('rs-crossroads-spread-stage') && !node.hidden) {
                        return true;
                    }
                    const cs = window.getComputedStyle ? window.getComputedStyle(node) : null;
                    if (cs && (cs.overflowY === 'auto' || cs.overflowY === 'scroll') && node.scrollHeight > node.clientHeight + 2) {
                        return true;
                    }
                    if (cs && (cs.overflowX === 'auto' || cs.overflowX === 'scroll') && node.scrollWidth > node.clientWidth + 2) {
                        return true;
                    }
                    node = node.parentElement;
                }
                return false;
            };

            pagedViewport.addEventListener('touchstart', (e) => {
                if (!isPagedModeActive() || !e.touches || e.touches.length !== 1) {
                    pgTouchX = null;
                    pgTouchY = null;
                    return;
                }
                if (e.target && e.target.closest && e.target.closest('[data-hero-carousel], input, select, textarea')) {
                    pgTouchX = null;
                    pgTouchY = null;
                    return;
                }
                pgTouchInScrollable = isTouchInsideScrollableChild(e.target);
                pgTouchX = e.touches[0].clientX;
                pgTouchY = e.touches[0].clientY;
            }, { passive: true, signal: audioSignal });

            pagedViewport.addEventListener('touchmove', (e) => {
                if (!isPagedModeActive() || pgTouchX === null || !e.touches || e.touches.length !== 1) return;
                if (pgTouchInScrollable || document.querySelector('dialog[open]')) return;
                const sel = window.getSelection ? String(window.getSelection() || '').trim() : '';
                if (sel.length > 0) return;
                // Prevent mobile browser rubber-band scroll bounce while swiping pages in Book Mode
                if (e.cancelable) e.preventDefault();
            }, { passive: false, signal: audioSignal });

            pagedViewport.addEventListener('touchend', (e) => {
                if (!isPagedModeActive() || pgTouchX === null || pgTouchY === null) return;
                const sel = window.getSelection ? String(window.getSelection() || '').trim() : '';
                if (!sel && e.changedTouches && e.changedTouches.length === 1) {
                    const dx = e.changedTouches[0].clientX - pgTouchX;
                    const dy = e.changedTouches[0].clientY - pgTouchY;
                    const absX = Math.abs(dx);
                    const absY = Math.abs(dy);
                    if (absX > 34 && absX >= absY) {
                        // Horizontal swipe: left (`dx < 0`) -> next page, right (`dx > 0`) -> previous page
                        window.rsStepBookPage(dx < 0 ? 1 : -1, { source: 'swipe' });
                    } else if (!pgTouchInScrollable && absY > 44 && absY > absX * 1.15) {
                        // Vertical thumb-scroll flick: upward (`dy < 0`) -> next page, downward (`dy > 0`) -> previous page
                        window.rsStepBookPage(dy < 0 ? 1 : -1, { source: 'swipe' });
                    }
                }
                pgTouchX = null;
                pgTouchY = null;
                pgTouchInScrollable = false;
            }, { passive: true, signal: audioSignal });

            // =========================================================================
            // MOUSE SCROLL WHEEL + APPLE MAGIC TRACKPAD / PRECISION TOUCHPAD GESTURES
            // =========================================================================
            // Why a dedicated inertia-latching state machine is essential here:
            //   1. Desktop trackpads (Apple Magic Trackpad, MacBook Force Touch, Magic Mouse,
            //      and Windows Precision Touchpads) emit 60–120Hz `wheel` events (`deltaMode === 0`)
            //      for BOTH two-finger horizontal swipes (`deltaX`) and vertical swipes (`deltaY`),
            //      followed by 500–900ms of decaying momentum coasting after fingers lift off!
            //   2. Calling `e.preventDefault()` (`{ passive: false }`) throughout the active gesture
            //      stops macOS Chrome/Safari from triggering Browser Back/Forward swipe navigation.
            //   3. Latching after 1 spread turn—and only unlatching when momentum goes quiet
            //      (`> 140ms`), direction reverses, a notched mouse wheel clicks (`dt >= 55ms`),
            //      or `|delta|` spikes sharply upward above the decaying minimum (`>= 2.15x + 6px`,
            //      meaning the reader actively flicked two fingers a second time)—gives crisp
            //      one-spread-per-flick page turns just like Apple Books!
            const canInnerBoxScrollWheel = (targetEl, dx, dy) => {
                let node = (targetEl && targetEl.nodeType === 1) ? targetEl : (targetEl ? targetEl.parentElement : null);
                while (node && node !== pagedViewport && pagedViewport.contains(node)) {
                    const cs = window.getComputedStyle ? window.getComputedStyle(node) : null;
                    if (cs) {
                        if (Math.abs(dy) >= Math.abs(dx) && (cs.overflowY === 'auto' || cs.overflowY === 'scroll') && node.scrollHeight > node.clientHeight + 2) {
                            if ((dy > 0 && node.scrollTop + node.clientHeight < node.scrollHeight - 1) || (dy < 0 && node.scrollTop > 1)) {
                                return true;
                            }
                        }
                        if (Math.abs(dx) > Math.abs(dy) && (cs.overflowX === 'auto' || cs.overflowX === 'scroll') && node.scrollWidth > node.clientWidth + 2) {
                            if ((dx > 0 && node.scrollLeft + node.clientWidth < node.scrollWidth - 1) || (dx < 0 && node.scrollLeft > 1)) {
                                return true;
                            }
                        }
                    }
                    node = node.parentElement;
                }
                return false;
            };

            const wheelLatch = {
                accumPx: 0,
                lastEventAt: 0,
                latched: false,
                latchedDir: 0,
                latchedAt: 0,
                minAbsSinceTurn: Infinity
            };

            pagedViewport.addEventListener('wheel', (e) => {
                if (!isPagedModeActive()) return;
                // Never hijack browser pinch-to-zoom (`ctrlKey` on trackpads) or Cmd+Scroll!
                if (e.ctrlKey || e.metaKey) return;
                if (document.querySelector('dialog[open]')) return;

                const modeScale = (e.deltaMode === 1) ? 28 : ((e.deltaMode === 2) ? 120 : 1);
                const dx = (e.deltaX || 0) * modeScale;
                const dy = (e.deltaY || 0) * modeScale;
                if (dx === 0 && dy === 0) return;

                // Allow scrollable code/log `<pre>` blocks inside a spread to scroll natively
                if (canInnerBoxScrollWheel(e.target, dx, dy)) return;

                // Block macOS horizontal two-finger Browser Back/Forward & vertical rubber-banding
                e.preventDefault();

                const primary = Math.abs(dx) >= Math.abs(dy) ? dx : dy;
                const absDelta = Math.abs(primary);
                const now = Date.now();
                const dt = now - wheelLatch.lastEventAt;
                const dir = primary > 0 ? 1 : -1;

                if (dt > 140) {
                    wheelLatch.latched = false;
                    wheelLatch.accumPx = 0;
                    wheelLatch.minAbsSinceTurn = Infinity;
                } else if (wheelLatch.latched) {
                    const reversedDirection = (dir !== wheelLatch.latchedDir && absDelta >= 4);
                    const discreteMouseNotch = ((now - wheelLatch.latchedAt >= 110) && dt >= 55 && (e.deltaMode !== 0 || absDelta >= 52));
                    const freshTrackpadFlick = ((now - wheelLatch.latchedAt >= 220) && absDelta >= Math.max(18, wheelLatch.minAbsSinceTurn * 2.15 + 6));
                    if (reversedDirection || discreteMouseNotch || freshTrackpadFlick) {
                        wheelLatch.latched = false;
                        wheelLatch.accumPx = 0;
                        wheelLatch.minAbsSinceTurn = Infinity;
                    } else {
                        wheelLatch.minAbsSinceTurn = Math.min(wheelLatch.minAbsSinceTurn, absDelta);
                        wheelLatch.lastEventAt = now;
                        return;
                    }
                }

                wheelLatch.lastEventAt = now;
                if (absDelta < 0.5) return;

                if ((wheelLatch.accumPx > 0 && dir < 0) || (wheelLatch.accumPx < 0 && dir > 0)) {
                    wheelLatch.accumPx = 0;
                }
                wheelLatch.accumPx += primary;

                if (Math.abs(wheelLatch.accumPx) >= 36) {
                    const turnDir = wheelLatch.accumPx > 0 ? 1 : -1;
                    wheelLatch.accumPx = 0;
                    wheelLatch.latched = true;
                    wheelLatch.latchedDir = turnDir;
                    wheelLatch.latchedAt = now;
                    wheelLatch.minAbsSinceTurn = absDelta;
                    window.rsStepBookPage(turnDir, { source: 'wheel' });
                }
            }, { passive: false, signal: audioSignal });

            // Keep keyboard `Tab` focus aligned with the active book spread without horizontal scroll drift
            pagedViewport.addEventListener('focusin', (e) => {
                if (!isPagedModeActive() || !e.target) return;
                pagedViewport.scrollLeft = 0;
                const sp = getSpreadForElement(e.target);
                if (sp !== pgState.currentSpread) {
                    applySpreadTransform(sp, false);
                }
            }, { signal: audioSignal });

            pagedViewport.querySelectorAll('img').forEach((img) => {
                if (!img.complete) {
                    img.addEventListener('load', () => window.rsSchedulePaginationRecalc(true), { once: true, signal: audioSignal });
                }
            });

            if (typeof ResizeObserver !== 'undefined') {
                const ro = new ResizeObserver(() => window.rsSchedulePaginationRecalc(true));
                ro.observe(readingPaneEl);
                ro.observe(pagedViewport);
                audioSignal.addEventListener('abort', () => ro.disconnect(), { once: true });
            } else {
                window.addEventListener('resize', () => window.rsSchedulePaginationRecalc(true), { passive: true, signal: audioSignal });
            }
            if (window.visualViewport) {
                window.visualViewport.addEventListener('resize', () => window.rsSchedulePaginationRecalc(true), { passive: true, signal: audioSignal });
            }
        }

        // Determine initial anchor paragraph or `rs-open-at-last-page` handoff (when stepping Left from Page 1!)
        let openLastFlag = false;
        try {
            if (sessionStorage.getItem('rs-open-at-last-page') === '1') {
                openLastFlag = true;
                sessionStorage.removeItem('rs-open-at-last-page');
            }
        } catch (e) {}

        let matchedInitialTarget = null;
        if (window.location.hash) {
            const hashEl = document.getElementById(window.location.hash.slice(1));
            if (hashEl) matchedInitialTarget = hashEl;
        } else if (highlightQuery.length >= 2 && proseBlocks.length > 0) {
            const needle = highlightQuery.toLowerCase();
            matchedInitialTarget = proseBlocks.find((el) => (el.textContent || '').toLowerCase().includes(needle)) || null;
            if (matchedInitialTarget) {
                const idx = proseBlocks.indexOf(matchedInitialTarget);
                if (idx >= 0) pgState.anchorParagraphIdx = idx;
            }
        } else if (explicitParaParam !== null && !isNaN(explicitParaParam) && proseBlocks[explicitParaParam]) {
            pgState.anchorParagraphIdx = explicitParaParam;
            matchedInitialTarget = proseBlocks[explicitParaParam];
        } else if (!openLastFlag) {
            const savedProgMap = loadReadingProgressMap();
            const savedBookProg = savedProgMap[activeBookSlug];
            if (
                savedBookProg &&
                (savedBookProg.filePath === activeFilePath || savedBookProg.url === window.location.pathname) &&
                typeof savedBookProg.paragraphIndex === 'number' &&
                savedBookProg.paragraphIndex > 0 &&
                proseBlocks[savedBookProg.paragraphIndex]
            ) {
                pgState.anchorParagraphIdx = savedBookProg.paragraphIndex;
                matchedInitialTarget = proseBlocks[savedBookProg.paragraphIndex];
            }
        }

        requestAnimationFrame(() => {
            recalculatePaginationGeometry(Boolean(matchedInitialTarget && !openLastFlag), openLastFlag);
            if (matchedInitialTarget) {
                if (isPagedModeActive()) {
                    window.rsJumpToElementPage(matchedInitialTarget, false);
                } else {
                    matchedInitialTarget.scrollIntoView({ behavior: highlightQuery ? (reduceMotion ? 'auto' : 'smooth') : 'auto', block: highlightQuery ? 'center' : 'start' });
                }
                if (highlightQuery.length >= 2) {
                    matchedInitialTarget.classList.add('rs-search-highlight-flash');
                    setTimeout(() => matchedInitialTarget.classList.remove('rs-search-highlight-flash'), 2600);
                }
            }
            saveChapterProgressSnapshot();
        });

        let scrollSaveTimer = null;
        const onReaderScroll = () => {
            if (isPagedModeActive()) return;
            if (scrollSaveTimer) clearTimeout(scrollSaveTimer);
            scrollSaveTimer = setTimeout(saveChapterProgressSnapshot, 240);
        };
        readingPaneEl.addEventListener('scroll', onReaderScroll, { passive: true, signal: audioSignal });
        window.addEventListener('scroll', onReaderScroll, { passive: true, signal: audioSignal });
    } else {
        window.rsStepBookPage = null;
        window.rsJumpToElementPage = null;
        window.rsSchedulePaginationRecalc = null;
    }

    // ========================================================================
    // 10D. SPOILER-SAFE IN-BOOK FULL-TEXT SEARCH (`#rs-inbook-search-dialog`)
    // ========================================================================
    const inBookDialog = document.getElementById('rs-inbook-search-dialog');
    const inBookInput = document.getElementById('rs-inbook-search-input');
    const inBookShield = document.getElementById('rs-inbook-spoiler-shield');
    const inBookNote = document.getElementById('rs-inbook-spoiler-note');
    const inBookResults = document.getElementById('rs-inbook-search-results');
    const inBookClose = document.getElementById('rs-inbook-search-close');

    function escapeHtmlSafe(str) {
        return String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function buildHighlightedExcerpt(fullText, query) {
        const clean = String(fullText || '').replace(/\s+/g, ' ').trim();
        if (!clean) return '';
        const lower = clean.toLowerCase();
        const idx = lower.indexOf(query.toLowerCase());
        if (idx === -1) {
            return escapeHtmlSafe(clean.slice(0, 170)) + (clean.length > 170 ? '…' : '');
        }
        const start = Math.max(0, idx - 65);
        const end = Math.min(clean.length, idx + query.length + 95);
        const prefix = (start > 0 ? '…' : '') + escapeHtmlSafe(clean.slice(start, idx));
        const matchStr = escapeHtmlSafe(clean.slice(idx, idx + query.length));
        const suffix = escapeHtmlSafe(clean.slice(idx + query.length, end)) + (end < clean.length ? '…' : '');
        return `${prefix}<mark>${matchStr}</mark>${suffix}`;
    }

    async function ensureGlobalSearchIndexLoaded() {
        if (Array.isArray(window.__rsGlobalSearchIndex)) return window.__rsGlobalSearchIndex;
        if (window.__rsGlobalSearchPromise) return window.__rsGlobalSearchPromise;
        const cdnBase = (document.body && document.body.dataset && document.body.dataset.cdnUrl) || 'https://assets.raggiesoft.com';
        window.__rsGlobalSearchPromise = fetch(`${cdnBase}/raggiesoft-books/json/search-index.json`, { mode: 'cors' })
            .then((r) => r.json())
            .then((arr) => {
                window.__rsGlobalSearchIndex = Array.isArray(arr) ? arr : [];
                return window.__rsGlobalSearchIndex;
            })
            .catch(() => []);
        return window.__rsGlobalSearchPromise;
    }

    if (inBookDialog && !inBookDialog.dataset.inbookBound) {
        inBookDialog.dataset.inbookBound = 'true';
        const dlgBookSlug = inBookDialog.getAttribute('data-book-slug') || '';
        const dlgBookTitle = inBookDialog.getAttribute('data-book-title') || 'this book';
        let orderedRouteUrls = [];
        try {
            orderedRouteUrls = JSON.parse(inBookDialog.getAttribute('data-ordered-urls') || '[]') || [];
        } catch (e) {}

        const resolveSpoilerCutoffIndex = () => {
            if (!orderedRouteUrls.length) return -1;
            const herePath = window.location.pathname.replace(/\/+$/, '');
            const liveIdx = orderedRouteUrls.indexOf(herePath);
            if (liveIdx !== -1) return liveIdx;
            const prog = loadReadingProgressMap()[dlgBookSlug];
            if (prog && prog.url) {
                const progIdx = orderedRouteUrls.indexOf(String(prog.url).replace(/\/+$/, ''));
                if (progIdx !== -1) return progIdx;
            }
            return -1;
        };

        const runInBookSearch = async () => {
            if (!inBookInput || !inBookResults) return;
            const q = inBookInput.value.trim();
            const cutoffIdx = resolveSpoilerCutoffIndex();
            const shieldActive = Boolean(inBookShield && inBookShield.checked && cutoffIdx >= 0);

            if (inBookNote) {
                if (cutoffIdx >= 0) {
                    inBookNote.textContent = shieldActive
                        ? `Searching chapters 1 to ${cutoffIdx + 1} of ${orderedRouteUrls.length} along your active route.`
                        : `Spoiler shield off — searching all ${orderedRouteUrls.length} chapters along your active route.`;
                } else {
                    inBookNote.textContent = orderedRouteUrls.length > 0
                        ? `Searching all ${orderedRouteUrls.length} chapters along your active route.`
                        : '';
                }
            }

            if (q.length < 2) {
                inBookResults.innerHTML = `<div style="padding: 1.5rem 1rem; text-align: center; color: var(--rs-text-muted); font-size: 0.9rem;">Enter at least 2 characters above to search inside <strong>${escapeHtmlSafe(dlgBookTitle)}</strong>.</div>`;
                return;
            }

            inBookResults.innerHTML = '<div style="padding: 1.25rem; text-align: center; color: var(--rs-text-muted); font-size: 0.9rem;">Searching chapters…</div>';
            const indexArr = await ensureGlobalSearchIndexLoaded();
            const allowedSet = orderedRouteUrls.length > 0
                ? new Set(shieldActive ? orderedRouteUrls.slice(0, cutoffIdx + 1) : orderedRouteUrls)
                : null;
            const qLower = q.toLowerCase();

            const hits = indexArr.filter((item) => {
                if (!item || !item.url) return false;
                const itemUrl = normalizeBookRouteUrl(item.url).replace(/\/+$/, '');
                if (!itemUrl.startsWith('/' + dlgBookSlug + '/') && itemUrl !== '/' + dlgBookSlug) return false;
                if (allowedSet && !allowedSet.has(itemUrl)) {
                    const stripped = itemUrl.replace(/\/part-1-([^/]+)$/, '/$1');
                    if (!allowedSet.has(stripped)) return false;
                }
                return (
                    (item.title && item.title.toLowerCase().includes(qLower)) ||
                    (item.content && item.content.toLowerCase().includes(qLower)) ||
                    (item.chapter && item.chapter.toLowerCase().includes(qLower))
                );
            }).slice(0, 30);

            if (hits.length === 0) {
                inBookResults.innerHTML = `<div style="padding: 1.5rem 1rem; text-align: center; color: var(--rs-text-muted); font-size: 0.9rem;">No matches found${shieldActive ? ' up to your current chapter (uncheck the spoiler box above to search later chapters)' : ''}.</div>`;
                return;
            }

            inBookResults.innerHTML = '';
            hits.forEach((hit) => {
                const cleanHitUrl = normalizeBookRouteUrl(hit.url).replace(/\/+$/, '');
                const a = document.createElement('a');
                a.className = 'rs-inbook-hit';
                a.href = cleanHitUrl + '?highlight=' + encodeURIComponent(q);
                const crumb = [hit.book, hit.chapter].filter(Boolean).join(' • ');
                const snippetHtml = buildHighlightedExcerpt(hit.content || '', q);
                a.innerHTML = `
                    <div style="font-size: 0.74rem; font-weight: 700; color: var(--rs-primary); margin-bottom: 0.18rem;">${escapeHtmlSafe(crumb || dlgBookTitle)}</div>
                    <div style="font-size: 0.98rem; font-weight: 800; color: var(--rs-heading); margin-bottom: 0.3rem;">${escapeHtmlSafe(hit.title || 'Chapter')}</div>
                    <div style="font-size: 0.86rem; line-height: 1.5; color: var(--rs-text-muted);">${snippetHtml}</div>
                `;
                a.addEventListener('click', () => {
                    if (inBookDialog.open) inBookDialog.close();
                });
                inBookResults.appendChild(a);
            });
        };

        if (inBookClose) {
            inBookClose.addEventListener('click', () => inBookDialog.close());
        }
        inBookDialog.addEventListener('click', (ev) => {
            if (ev.target === inBookDialog) inBookDialog.close();
        });
        if (inBookInput) {
            inBookInput.addEventListener('input', runInBookSearch);
        }
        if (inBookShield) {
            inBookShield.addEventListener('change', runInBookSearch);
        }

        document.querySelectorAll('[data-rs-open-inbook-search]').forEach((btn) => {
            if (btn.dataset.searchOpenBound === 'true') return;
            btn.dataset.searchOpenBound = 'true';
            btn.addEventListener('click', () => {
                inBookDialog.showModal();
                runInBookSearch();
                if (inBookInput) setTimeout(() => inBookInput.focus(), 20);
            });
        });
    }

    if (!window.__rsInBookSearchHotkeyBound) {
        window.__rsInBookSearchHotkeyBound = true;
        document.addEventListener('keydown', (ev) => {
            if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'k') {
                const dlg = document.getElementById('rs-inbook-search-dialog');
                if (dlg && typeof dlg.showModal === 'function') {
                    ev.preventDefault();
                    dlg.showModal();
                    const inp = document.getElementById('rs-inbook-search-input');
                    if (inp) setTimeout(() => inp.focus(), 20);
                }
            }
        });
    }

    // ========================================================================
    // 10B. RAGGIESOFT BACKSTAGE `<dialog>` API CONTROLLER (WITH CDN FAILOVER)
    // ========================================================================
    // Intercepts clicks on `[data-backstage-slug]` cards or inline `backstage.raggiesoft.com/<slug>`
    // links so readers can inspect in-universe correspondence & bonus dossiers inside
    // `<dialog id="rs-backstage-dialog">` without losing their reading spot!
    // Notice the resilient `.catch(() => fetch(fallbackCdnApiUrl)...)` Promise chain:
    // if `backstage.raggiesoft.com/api/v1/<slug>.json` is unreachable, it automatically
    // retries `assets.raggiesoft.com/raggiesoft-backstage/api/v1/<slug>.json`.
    const bsDialog = document.getElementById('rs-backstage-dialog');
    const bsCloseBtn = document.getElementById('rs-backstage-dialog-close');
    const bsTitleEl = document.getElementById('rs-backstage-dialog-title');
    const bsKickerEl = document.getElementById('rs-backstage-dialog-kicker');
    const bsMetaEl = document.getElementById('rs-backstage-dialog-meta');
    const bsBodyEl = document.getElementById('rs-backstage-dialog-body');
    const bsBounceLink = document.getElementById('rs-backstage-dialog-bounce');

    if (bsDialog && bsCloseBtn && !bsDialog.dataset.bsBound) {
        bsDialog.dataset.bsBound = 'true';
        bsCloseBtn.addEventListener('click', () => bsDialog.close());
        bsDialog.addEventListener('click', (e) => {
            if (e.target === bsDialog) bsDialog.close();
        });

        // Delegate clicks (and Enter/Space keyboard activations) on `.bs-lightbox-trigger`
        // or `.bs-inline-img` inside `#rs-backstage-dialog-body` so tapping any illustration
        // opens a full-screen top-layer `<dialog id="rs-bs-img-lightbox">` right above the modal!
        const openBsInlineZoom = (src, alt) => {
            if (!src) return;
            let lb = document.getElementById('rs-bs-img-lightbox');
            if (!lb) {
                lb = document.createElement('dialog');
                lb.id = 'rs-bs-img-lightbox';
                lb.setAttribute('aria-label', 'Enlarged Backstage illustration');
                lb.style.cssText = 'padding:1rem;border:none;border-radius:14px;background:rgba(8,12,22,0.96);color:#f8fafc;max-width:min(96vw,1360px);max-height:92vh;width:fit-content;box-shadow:0 24px 64px rgba(0,0,0,0.7);overflow:auto;';
                lb.innerHTML =
                    '<div style="display:flex;justify-content:flex-end;margin-bottom:0.5rem;">' +
                    '<button type="button" id="rs-bs-img-lightbox-close" class="rs-btn" style="background:rgba(255,255,255,0.14);color:#fff;border:1px solid rgba(255,255,255,0.3);padding:0.35rem 0.75rem;cursor:pointer;">✕ Close</button>' +
                    '</div>' +
                    '<figure style="margin:0;text-align:center;">' +
                    '<img id="rs-bs-img-lightbox-img" src="" alt="" style="display:block;max-width:100%;max-height:76vh;width:auto;height:auto;margin:0 auto;border-radius:8px;object-fit:contain;" />' +
                    '<figcaption id="rs-bs-img-lightbox-cap" style="margin-top:0.65rem;font-size:0.88rem;line-height:1.5;color:#e2e8f0;max-width:85ch;margin-inline:auto;"></figcaption>' +
                    '</figure>';
                document.body.appendChild(lb);
                lb.querySelector('#rs-bs-img-lightbox-close').addEventListener('click', () => lb.close());
                lb.addEventListener('click', (ev) => {
                    if (ev.target === lb) lb.close();
                });
            }
            const imgEl = lb.querySelector('#rs-bs-img-lightbox-img');
            const capEl = lb.querySelector('#rs-bs-img-lightbox-cap');
            if (imgEl) {
                imgEl.src = src;
                imgEl.alt = alt || '';
            }
            if (capEl) {
                capEl.textContent = alt || '';
            }
            if (typeof lb.showModal === 'function' && !lb.open) {
                lb.showModal();
            }
        };

        if (bsBodyEl) {
            bsBodyEl.addEventListener('click', (ev) => {
                const trig = ev.target.closest('.bs-lightbox-trigger');
                if (trig) {
                    ev.preventDefault();
                    openBsInlineZoom(
                        trig.getAttribute('data-bs-lightbox-src') || (trig.querySelector('img') && trig.querySelector('img').src),
                        trig.getAttribute('data-bs-lightbox-alt') || (trig.querySelector('img') && trig.querySelector('img').alt) || ''
                    );
                    return;
                }
                if (ev.target && ev.target.tagName === 'IMG' && ev.target.src) {
                    openBsInlineZoom(ev.target.src, ev.target.alt || '');
                }
            });
            bsBodyEl.addEventListener('keydown', (ev) => {
                if (ev.key === 'Enter' || ev.key === ' ') {
                    const trig = ev.target.closest && ev.target.closest('.bs-lightbox-trigger');
                    if (trig) {
                        ev.preventDefault();
                        openBsInlineZoom(
                            trig.getAttribute('data-bs-lightbox-src') || (trig.querySelector('img') && trig.querySelector('img').src),
                            trig.getAttribute('data-bs-lightbox-alt') || (trig.querySelector('img') && trig.querySelector('img').alt) || ''
                        );
                    }
                }
            });
        }
    }

    // ========================================================================
    // 10B-2. POCKET TRANSIT TIMETABLE `<dialog>` CONTROLLER (100% OFFLINE-READY)
    // ========================================================================
    // 100-Level Walkthrough:
    //   1. Chapters that reference a plain-text CSV transit timetable embed the
    //      compiled JSON directly in `<script id="rs-transit-schedules-json">`
    //      (and inside `toc.json` / `<slug>-package.7z`), so clicking "Open Pocket
    //      Schedule" renders in 0ms even without Wi-Fi!
    //   2. If an inline `[schedule:<agency>/<route>]` button references a route not
    //      yet in `#rs-transit-schedules-json`, we transparently fetch `/data/transit/<id>.json`
    //      with CDN failover to `https://assets.raggiesoft.com/raggiesoft-books/json/transit/<id>.json`.
    //   3. Supports Direction (`Outbound` / `Inbound`) + Service Day (`Weekdays` /
    //      `Saturdays` / `Sundays`) tabs, AM regular / PM bold typography, `(T)`
    //      Timed Transfer Hub badges, amber LED headsigns, and single-row story-trip
    //      highlighting (`"6:35 AM@8 Forest Point"`) with automatic smooth scroll!
    const transitDialog = document.getElementById('rs-transit-dialog');
    const transitCloseBtn = document.getElementById('rs-transit-dialog-close');
    if (transitDialog && transitCloseBtn && !transitDialog.dataset.trBound) {
        transitDialog.dataset.trBound = 'true';
        transitCloseBtn.addEventListener('click', () => transitDialog.close());
        transitDialog.addEventListener('click', (e) => {
            if (e.target === transitDialog) transitDialog.close();
        });
    }

    if (!window.__rsTransitScheduleClickBound) {
        window.__rsTransitScheduleClickBound = true;
        const runtimeTransitCache = {};

        const escapeTrHtml = (val) =>
            String(val == null ? '' : val)
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;');

        const readEmbeddedTransitPayloads = () => {
            const el = document.getElementById('rs-transit-schedules-json');
            if (!el) return {};
            try {
                return JSON.parse(el.textContent || '{}') || {};
            } catch (err) {
                return {};
            }
        };

        const findBestStoryRowIndex = (table, rawTripSpec) => {
            const trimmed = String(rawTripSpec || '').trim();
            if (!trimmed || !table || !Array.isArray(table.rows) || !Array.isArray(table.columns)) {
                return -1;
            }
            let clockTarget = trimmed;
            let stopFilter = '';
            const atPos = trimmed.indexOf('@');
            if (atPos !== -1) {
                clockTarget = trimmed.slice(0, atPos).trim();
                stopFilter = trimmed.slice(atPos + 1).trim().toLowerCase();
            }
            const clockLower = clockTarget.toLowerCase();
            let bestRow = -1;
            let bestCol = Number.MAX_SAFE_INTEGER;
            table.rows.forEach((row, rIdx) => {
                const cells = Array.isArray(row.cells) ? row.cells : [];
                for (let c = 2; c < cells.length; c++) {
                    const colHdr = String((table.columns[c] && table.columns[c].label) || '').toLowerCase();
                    if (stopFilter && !colHdr.includes(stopFilter)) continue;
                    if (String(cells[c] || '').trim().toLowerCase() === clockLower) {
                        if (c < bestCol) {
                            bestCol = c;
                            bestRow = rIdx;
                        }
                        break;
                    }
                }
            });
            return bestRow;
        };

        const renderTransitDialogView = (schedule, state) => {
            const dlg = document.getElementById('rs-transit-dialog');
            const kickerEl = document.getElementById('rs-transit-dialog-kicker');
            const titleEl = document.getElementById('rs-transit-dialog-title');
            const controlsEl = document.getElementById('rs-transit-dialog-controls');
            const bodyEl = document.getElementById('rs-transit-dialog-body');
            if (!dlg || !titleEl || !controlsEl || !bodyEl || !schedule) return;

            const tables = Array.isArray(schedule.tables) ? schedule.tables : [];
            if (tables.length === 0) return;

            // Collect unique ordered service keys (`weekdays`, `saturdays`, `sundays`) and directions (`outbound`, `inbound`)
            const serviceMap = new Map();
            const directionMap = new Map();
            tables.forEach((t) => {
                if (t.service && !serviceMap.has(t.service)) {
                    serviceMap.set(t.service, t.service_label || t.service);
                }
                if (t.direction && !directionMap.has(t.direction)) {
                    directionMap.set(t.direction, t.direction_label || t.direction);
                }
            });

            if (!state.service || !serviceMap.has(state.service)) {
                state.service = serviceMap.keys().next().value;
            }
            if (!state.direction || !directionMap.has(state.direction)) {
                state.direction = directionMap.keys().next().value;
            }

            let activeTable = tables.find((t) => t.service === state.service && t.direction === state.direction)
                || tables.find((t) => t.service === state.service)
                || tables[0];

            if (kickerEl) {
                kickerEl.innerHTML = `<i class="ph ph-bus" aria-hidden="true"></i> <span>${escapeTrHtml(schedule.agency_name || 'Public Transit')} &bull; Pocket Schedule</span>`;
            }
            titleEl.textContent = `${schedule.agency_code || ''} Route ${schedule.route_number || ''}: ${schedule.route_title || ''}`.trim();

            // Build Direction & Service Day tabs + optional "In This Chapter" banner
            const dirButtonsHtml = Array.from(directionMap.entries()).map(([dKey, dLabel]) =>
                `<button type="button" class="rs-transit-tab-btn${dKey === activeTable.direction ? ' is-active' : ''}" data-tr-set-dir="${escapeTrHtml(dKey)}" aria-pressed="${dKey === activeTable.direction ? 'true' : 'false'}">${escapeTrHtml(dLabel)}</button>`
            ).join('');

            const svcButtonsHtml = Array.from(serviceMap.entries()).map(([sKey, sLabel]) =>
                `<button type="button" class="rs-transit-tab-btn${sKey === activeTable.service ? ' is-active' : ''}" data-tr-set-svc="${escapeTrHtml(sKey)}" aria-pressed="${sKey === activeTable.service ? 'true' : 'false'}">${escapeTrHtml(sLabel)}</button>`
            ).join('');

            const isInitialStoryTab = (!state.storyService || state.storyService === activeTable.service) &&
                (!state.storyDirection || state.storyDirection === activeTable.direction);
            const matchedStoryRowIdx = isInitialStoryTab ? findBestStoryRowIndex(activeTable, state.storyTrip) : -1;

            const storyBannerHtml = state.storyCaption
                ? `<div class="rs-transit-story-banner"><i class="ph ph-clock" aria-hidden="true"></i><span><strong>Scene Connection:</strong> ${escapeTrHtml(state.storyCaption)}</span></div>`
                : '';

            controlsEl.innerHTML = `
                <div class="rs-transit-tabs-row">
                    <div class="rs-transit-tab-group" role="group" aria-label="Travel direction">${dirButtonsHtml}</div>
                    <div class="rs-transit-tab-group" role="group" aria-label="Service day">${svcButtonsHtml}</div>
                </div>
                ${storyBannerHtml}
            `;

            controlsEl.querySelectorAll('[data-tr-set-dir]').forEach((btn) => {
                btn.addEventListener('click', () => {
                    state.direction = btn.getAttribute('data-tr-set-dir') || state.direction;
                    renderTransitDialogView(schedule, state);
                });
            });
            controlsEl.querySelectorAll('[data-tr-set-svc]').forEach((btn) => {
                btn.addEventListener('click', () => {
                    state.service = btn.getAttribute('data-tr-set-svc') || state.service;
                    renderTransitDialogView(schedule, state);
                });
            });

            // Build Timetable Grid (`<th scope="col">`, `<th scope="row">`, Transfer Hub tags, PM bold)
            const cols = Array.isArray(activeTable.columns) ? activeTable.columns : [];
            const rows = Array.isArray(activeTable.rows) ? activeTable.rows : [];
            const theadCells = cols.map((col) => {
                const isTr = Boolean(col.is_transfer);
                const tagHtml = isTr ? '<span class="rs-transit-transfer-tag">Transfer Hub</span><br>' : '';
                return `<th scope="col" class="${isTr ? 'is-transfer-col' : ''}">${tagHtml}${escapeTrHtml(col.label || '')}</th>`;
            }).join('');

            const tbodyRows = rows.map((row, rIdx) => {
                const cells = Array.isArray(row.cells) ? row.cells : [];
                const isStory = rIdx === matchedStoryRowIdx;
                const rowClasses = [
                    row.is_short_turn ? 'is-short-turn' : '',
                    isStory ? 'is-story-trip' : ''
                ].filter(Boolean).join(' ');

                const cellHtml = cells.map((val, cIdx) => {
                    const textVal = String(val == null ? '—' : val);
                    const isTr = Boolean(cols[cIdx] && cols[cIdx].is_transfer);
                    if (cIdx === 0) {
                        const storyBadge = isStory ? '<span class="rs-transit-story-pill">In Scene</span>' : '';
                        return `<th scope="row">${escapeTrHtml(textVal)}${storyBadge}</th>`;
                    }
                    const tdClasses = [
                        cIdx === 1 ? 'is-dest-col' : '',
                        isTr ? 'is-transfer-col' : '',
                        /\bPM\b/i.test(textVal) ? 'is-pm-time' : '',
                        textVal === '—' ? 'is-skipped-stop' : ''
                    ].filter(Boolean).join(' ');
                    return `<td class="${tdClasses}">${escapeTrHtml(textVal)}</td>`;
                }).join('');

                return `<tr class="${rowClasses}">${cellHtml}</tr>`;
            }).join('');

            // Build Headsigns & Rider Notes Reference Boxes below the grid
            const headsigns = Array.isArray(schedule.headsigns) ? schedule.headsigns : [];
            const headsignsHtml = headsigns.length > 0
                ? `<div class="rs-transit-meta-box">
                       <h4>Destination Signs</h4>
                       ${headsigns.map((h) => `
                           <div class="rs-transit-headsign-item">
                               <span class="rs-transit-led-preview">${escapeTrHtml(String(h.led || '').replace(/\s*\|\s*/g, ' • '))}</span>
                               <span>${escapeTrHtml(h.description || '')}</span>
                           </div>`).join('')}
                   </div>`
                : '';

            const notesList = [];
            if (schedule.fare_note) notesList.push(schedule.fare_note);
            if (schedule.rail_connection) notesList.push(schedule.rail_connection);
            if (schedule.accessibility_note) notesList.push(schedule.accessibility_note);
            if (Array.isArray(schedule.notes)) {
                schedule.notes.forEach((n) => { if (n) notesList.push(n); });
            }
            const notesHtml = notesList.length > 0
                ? `<div class="rs-transit-meta-box">
                       <h4>Rider &amp; Transfer Notes</h4>
                       <ul class="rs-transit-notes-list">
                           ${notesList.map((n) => `<li>${escapeTrHtml(n)}</li>`).join('')}
                       </ul>
                   </div>`
                : '';

            bodyEl.innerHTML = `
                ${activeTable.summary ? `<p class="rs-transit-table-summary">${escapeTrHtml(activeTable.summary)}</p>` : ''}
                <div class="rs-transit-table-scroll">
                    <table class="rs-transit-grid" aria-label="${escapeTrHtml(titleEl.textContent)}">
                        <thead><tr>${theadCells}</tr></thead>
                        <tbody>${tbodyRows}</tbody>
                    </table>
                </div>
                <div class="rs-transit-meta-cards">${headsignsHtml}${notesHtml}</div>
            `;

            const storyRowEl = bodyEl.querySelector('tr.is-story-trip');
            if (storyRowEl && typeof storyRowEl.scrollIntoView === 'function') {
                setTimeout(() => {
                    try {
                        storyRowEl.scrollIntoView({ block: 'center', behavior: 'auto' });
                    } catch (err) {}
                }, 30);
            } else {
                bodyEl.scrollTop = 0;
            }
        };

        document.addEventListener('click', (e) => {
            const btn = e.target && e.target.closest ? e.target.closest('[data-transit-schedule]') : null;
            if (!btn) return;
            const routeId = String(btn.getAttribute('data-transit-schedule') || '').trim().toLowerCase();
            if (!routeId) return;
            const dlg = document.getElementById('rs-transit-dialog');
            if (!dlg) return;

            e.preventDefault();
            e.stopPropagation();

            const viewState = {
                direction: String(btn.getAttribute('data-transit-direction') || '').trim().toLowerCase(),
                service: String(btn.getAttribute('data-transit-service') || '').trim().toLowerCase(),
                storyDirection: String(btn.getAttribute('data-transit-direction') || '').trim().toLowerCase(),
                storyService: String(btn.getAttribute('data-transit-service') || '').trim().toLowerCase(),
                storyTrip: String(btn.getAttribute('data-transit-trip') || '').trim(),
                storyCaption: String(btn.getAttribute('data-transit-caption') || '').trim()
            };

            const openWithPayload = (payload) => {
                renderTransitDialogView(payload, viewState);
                if (!dlg.open) {
                    if (typeof dlg.showModal === 'function') dlg.showModal();
                    else dlg.setAttribute('open', 'open');
                }
            };

            const embedded = readEmbeddedTransitPayloads();
            if (embedded[routeId]) {
                runtimeTransitCache[routeId] = embedded[routeId];
                openWithPayload(embedded[routeId]);
                return;
            }
            if (runtimeTransitCache[routeId]) {
                openWithPayload(runtimeTransitCache[routeId]);
                return;
            }

            const bodyEl = document.getElementById('rs-transit-dialog-body');
            if (bodyEl) bodyEl.innerHTML = '<p style="opacity:0.8;">Loading Pocket Schedule...</p>';
            if (!dlg.open) {
                if (typeof dlg.showModal === 'function') dlg.showModal();
                else dlg.setAttribute('open', 'open');
            }

            fetch('/data/transit/' + routeId + '.json')
                .then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
                .catch(() => fetch('https://assets.raggiesoft.com/raggiesoft-books/json/transit/' + routeId + '.json').then((r) => {
                    if (!r.ok) throw new Error(String(r.status));
                    return r.json();
                }))
                .then((payload) => {
                    runtimeTransitCache[routeId] = payload;
                    openWithPayload(payload);
                })
                .catch(() => {
                    if (bodyEl) bodyEl.innerHTML = '<p>This transit schedule could not be loaded right now.</p>';
                });
        });
    }

    if (!window.__rsBackstageClickBound) {
        window.__rsBackstageClickBound = true;
        document.addEventListener('click', (e) => {
            const targetEl = e.target && e.target.closest ? e.target.closest('[data-backstage-slug], a[href*="backstage.raggiesoft.com/"]') : null;
            if (!targetEl) return;
            if (targetEl.getAttribute('data-backstage-direct') === 'true') return;

            let slug = targetEl.getAttribute('data-backstage-slug') || '';
            if (!slug && targetEl.tagName === 'A') {
                try {
                    const u = new URL(targetEl.href, window.location.origin);
                    if (u.hostname === 'backstage.raggiesoft.com') {
                        slug = u.pathname.replace(/^\/+|\/+$/g, '');
                    }
                } catch (err) {}
            }
            // Do not hijack Story Arc hub/playlist pages (`/arcs` or `/arcs/<slug>`) on Backstage
            if (!slug || slug === 'arcs' || slug.startsWith('arcs/')) return;

            const activeDialog = document.getElementById('rs-backstage-dialog');
            if (!activeDialog) return;

            e.preventDefault();
            e.stopPropagation();

            const titleEl = document.getElementById('rs-backstage-dialog-title');
            const kickerEl = document.getElementById('rs-backstage-dialog-kicker');
            const metaEl = document.getElementById('rs-backstage-dialog-meta');
            const bodyEl = document.getElementById('rs-backstage-dialog-body');
            const bounceEl = document.getElementById('rs-backstage-dialog-bounce');
            const fullBackstageUrl = 'https://backstage.raggiesoft.com/' + slug;

            if (titleEl) titleEl.textContent = 'Loading RaggieSoft Backstage Record...';
            if (kickerEl) kickerEl.textContent = '🎬 RaggieSoft Backstage Archive';
            if (metaEl) {
                metaEl.style.display = 'none';
                metaEl.textContent = '';
            }
            if (bodyEl) {
                // Ensure the scrollable dossier pane is keyboard-focusable (`tabindex="0"`) even on
                // previously cached offline HTML chapters, and reset scroll position to the top!
                if (!bodyEl.hasAttribute('tabindex')) {
                    bodyEl.setAttribute('tabindex', '0');
                }
                if (!bodyEl.hasAttribute('role')) {
                    bodyEl.setAttribute('role', 'region');
                }
                if (!bodyEl.hasAttribute('aria-labelledby')) {
                    bodyEl.setAttribute('aria-labelledby', 'rs-backstage-dialog-title');
                }
                bodyEl.innerHTML = '<p style="text-indent: 0; opacity: 0.8;">Fetching correspondence &amp; behind-the-scenes dossier from RaggieSoft Backstage...</p>';
                bodyEl.scrollTop = 0;
            }
            if (bounceEl) {
                bounceEl.setAttribute('href', fullBackstageUrl);
            }
            if (typeof activeDialog.showModal === 'function') {
                activeDialog.showModal();
            } else {
                activeDialog.setAttribute('open', 'open');
            }

            const primaryApiUrl = 'https://backstage.raggiesoft.com/api/v1/' + slug + '.json';
            const fallbackCdnApiUrl = 'https://assets.raggiesoft.com/raggiesoft-backstage/api/v1/' + slug + '.json';

            fetch(primaryApiUrl, { cache: 'no-cache' })
                .then((res) => {
                    if (!res.ok) throw new Error('Primary Backstage API returned ' + res.status);
                    return res.json();
                })
                .catch(() =>
                    fetch(fallbackCdnApiUrl, { cache: 'no-cache' }).then((res) => {
                        if (!res.ok) throw new Error('CDN Backstage API returned ' + res.status);
                        return res.json();
                    })
                )
                .then((data) => {
                    if (titleEl) titleEl.textContent = data.title || 'Backstage Dossier';
                    if (kickerEl) kickerEl.textContent = '🎬 ' + (data.category || 'RaggieSoft Backstage Archive');
                    if (metaEl) {
                        const metaParts = [];
                        if (data.date) metaParts.push(data.date + (data.time ? ' • ' + data.time : ''));
                        if (data.location) metaParts.push(data.location);
                        if (data.sender) metaParts.push('From: ' + data.sender);
                        if (data.subject) metaParts.push('Subject: ' + data.subject);
                        if (metaParts.length > 0) {
                            metaEl.textContent = metaParts.join('  |  ');
                            metaEl.style.display = 'block';
                        }
                    }
                    if (bodyEl) {
                        const escBsAttr = (s) =>
                            String(s == null ? '' : s)
                                .replace(/&/g, '&amp;')
                                .replace(/</g, '&lt;')
                                .replace(/>/g, '&gt;')
                                .replace(/"/g, '&quot;');
                        let heroHtml = '';
                        const rawHtml = data.html || '';
                        if (data.image) {
                            const baseImgPath = String(data.image).replace(/[?#].*$/, '');
                            if (!baseImgPath || rawHtml.indexOf(baseImgPath) === -1) {
                                const heroAlt = data.imageAlt || data.title || 'Illustration';
                                heroHtml =
                                    '<figure class="bs-inline-figure" style="margin-top:0;">' +
                                    '<div class="bs-lightbox-trigger" role="button" tabindex="0" data-bs-lightbox-src="' + escBsAttr(data.image) + '" data-bs-lightbox-alt="' + escBsAttr(heroAlt) + '">' +
                                    '<img src="' + escBsAttr(data.image) + '" alt="' + escBsAttr(heroAlt) + '" class="bs-inline-img" decoding="async" />' +
                                    '<span class="bs-zoom-pill" aria-hidden="true">Inspect</span>' +
                                    '</div>' +
                                    (data.imageAlt ? '<figcaption class="bs-inline-caption">' + escBsAttr(data.imageAlt) + '</figcaption>' : '') +
                                    '</figure>';
                            }
                        }
                        bodyEl.innerHTML = (heroHtml + rawHtml) || '<p>No content available.</p>';
                        bodyEl.scrollTop = 0;
                    }
                    if (bounceEl && data.canonicalUrl) {
                        bounceEl.setAttribute('href', data.canonicalUrl);
                    }
                })
                .catch(() => {
                    if (bodyEl) {
                        bodyEl.innerHTML = '<p style="text-indent: 0;">Click below to open this dossier directly on <strong>RaggieSoft Backstage</strong>.</p>';
                    }
                });
        });
    }

    // ========================================================================
    // 10E–10I. LOCKSTEP WAVE 2: HIGHLIGHTS & MARGIN NOTES, SPOILER-SAFE SCENE
    //          GUIDE, READ-ALOUD NARRATION, SOUNDTRACK MOMENT CUES, QUOTE
    //          POSTCARDS & CALM READING JOURNAL
    // ========================================================================
    function loadHighlightsList() {
        try {
            const raw = JSON.parse(localStorage.getItem('rs-highlights') || '[]');
            return Array.isArray(raw) ? raw : [];
        } catch (e) {
            return [];
        }
    }

    function saveHighlightsList(list) {
        try {
            localStorage.setItem('rs-highlights', JSON.stringify(list));
        } catch (e) {}
        syncHighlightCountBadges();
    }

    function syncHighlightCountBadges() {
        const list = loadHighlightsList();
        const pane = document.getElementById('stardust-reading-pane');
        const curSlug = pane ? (pane.getAttribute('data-book-slug') || '') : '';
        const count = curSlug ? list.filter((h) => h && h.bookSlug === curSlug).length : list.length;
        document.querySelectorAll('[data-rs-highlights-count]').forEach((el) => {
            if (count > 0) {
                el.textContent = String(count);
                el.style.display = 'inline-block';
            } else {
                el.style.display = 'none';
            }
        });
    }

    function loadReadingJournalObj() {
        const fallback = { totalReadingMinutes: 0, completedParts: {}, exploredRoutes: {}, sessionsByDate: {} };
        try {
            const raw = JSON.parse(localStorage.getItem('rs-reading-journal') || '{}');
            if (!raw || typeof raw !== 'object') return fallback;
            return {
                totalReadingMinutes: Number(raw.totalReadingMinutes) || 0,
                completedParts: (raw.completedParts && typeof raw.completedParts === 'object') ? raw.completedParts : {},
                exploredRoutes: (raw.exploredRoutes && typeof raw.exploredRoutes === 'object') ? raw.exploredRoutes : {},
                sessionsByDate: (raw.sessionsByDate && typeof raw.sessionsByDate === 'object') ? raw.sessionsByDate : {}
            };
        } catch (e) {
            return fallback;
        }
    }

    function saveReadingJournalObj(j) {
        try {
            localStorage.setItem('rs-reading-journal', JSON.stringify(j));
        } catch (e) {}
    }

    function getActiveChapterProseBlocks() {
        const pane = document.getElementById('stardust-reading-pane');
        const body = pane ? pane.querySelector('.story-content') : null;
        if (!body) return [];
        return Array.from(body.querySelectorAll('p, blockquote, pre, ul, ol, h2, h3, .zoe-kernel-log'));
    }

    function hydrateCurrentChapterHighlights() {
        const pane = document.getElementById('stardust-reading-pane');
        if (!pane) return;
        const bSlug = pane.getAttribute('data-book-slug') || '';
        const fPath = pane.getAttribute('data-file-path') || '';
        if (!bSlug || !fPath) return;

        const blocks = getActiveChapterProseBlocks();
        blocks.forEach((b) => {
            b.classList.remove('rs-highlighted-block');
            b.removeAttribute('data-hl-color');
            b.removeAttribute('data-hl-id');
        });
        pane.querySelectorAll('.rs-margin-note-chip').forEach((n) => n.remove());

        const chapterHighlights = loadHighlightsList().filter((h) =>
            h && h.bookSlug === bSlug && (h.filePath === fPath || h.url === window.location.pathname)
        );
        chapterHighlights.forEach((hl) => {
            let targetBlock = blocks[Number(hl.paragraphIndex) || 0];
            const snippet = String(hl.quoteText || '').slice(0, 48).toLowerCase();
            if ((!targetBlock || !(targetBlock.textContent || '').toLowerCase().includes(snippet)) && snippet.length >= 6) {
                const found = blocks.find((el) => (el.textContent || '').toLowerCase().includes(snippet));
                if (found) targetBlock = found;
            }
            if (!targetBlock) return;
            targetBlock.classList.add('rs-highlighted-block');
            targetBlock.setAttribute('data-hl-color', hl.color || 'amber');
            targetBlock.setAttribute('data-hl-id', hl.id || '');

            if (hl.note && String(hl.note).trim() !== '') {
                const chip = document.createElement('aside');
                chip.className = 'rs-margin-note-chip';
                chip.setAttribute('aria-label', 'Personal margin note');
                chip.innerHTML = `
                    <div class="rs-margin-note-chip-main">
                        <i class="ph-fill ph-note-pencil" aria-hidden="true"></i>
                        <div>
                            <div style="font-size: 0.72rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.05em; color: var(--rs-primary); margin-bottom: 0.1rem;">My Margin Note</div>
                            <div>${escapeHtmlSafe(hl.note)}</div>
                        </div>
                    </div>
                    <button type="button" class="rs-btn" data-rs-edit-hl="${escapeHtmlSafe(hl.id)}" style="padding: 0.25rem 0.55rem; font-size: 0.75rem; flex-shrink: 0;">Edit</button>
                `;
                targetBlock.insertAdjacentElement('afterend', chip);
            }
        });
    }

    // 10H. Hydrate Synchronized "Soundtrack Moment" Cues (`autoplay` strictly `false`!)
    function hydrateSoundtrackMomentCues() {
        const pane = document.getElementById('stardust-reading-pane');
        const body = pane ? pane.querySelector('.story-content') : null;
        if (!pane || !body || !metaEl) return;

        const firstTitle = (audioQueue[0] && audioQueue[0].title) || metaEl.getAttribute('data-title') || 'Chapter Song';
        const firstArtist = (audioQueue[0] && audioQueue[0].artist) || metaEl.getAttribute('data-artist') || 'Engine Room Records';
        const defaultStart = parseFloat(metaEl.getAttribute('data-start-time') || '0') || 0;

        const parseTimeSpec = (raw) => {
            if (!raw) return defaultStart;
            const s = String(raw).trim();
            if (s.includes(':')) {
                const p = s.split(':').map(Number);
                if (p.length === 2 && !isNaN(p[0]) && !isNaN(p[1])) return p[0] * 60 + p[1];
            }
            const n = parseFloat(s);
            return !isNaN(n) ? n : defaultStart;
        };

        const formatSec = (secs) => {
            const m = Math.floor(Math.max(0, secs) / 60);
            const s = Math.floor(Math.max(0, secs) % 60);
            return m + ':' + (s < 10 ? '0' : '') + s;
        };

        const buildCueCard = (trackIdx, seekSec, customLabel) => {
            const trk = audioQueue[trackIdx] || audioQueue[0] || null;
            const songTitle = (trk && trk.title) || firstTitle;
            const songArtist = (trk && trk.artist) || firstArtist;
            const card = document.createElement('div');
            card.className = 'rs-soundtrack-cue-card';
            const subText = seekSec > 0
                ? `${songArtist} • Starts at ${formatSec(seekSec)} with synchronized lyrics`
                : `${songArtist} • Plays alongside your reading with synchronized lyrics`;
            card.innerHTML = `
                <div class="rs-soundtrack-cue-info">
                    <i class="ph-fill ph-music-notes" aria-hidden="true"></i>
                    <div>
                        <div class="rs-soundtrack-cue-title">${escapeHtmlSafe(customLabel || ('Soundtrack Moment: “' + songTitle + '”'))}</div>
                        <div class="rs-soundtrack-cue-sub">${escapeHtmlSafe(subText)}</div>
                    </div>
                </div>
                <button type="button" class="rs-btn rs-btn-primary" style="padding: 0.35rem 0.8rem; font-size: 0.8rem; font-weight: 700; flex-shrink: 0;">
                    <i class="ph-fill ph-play" aria-hidden="true"></i> Cue Song
                </button>
            `;
            const btn = card.querySelector('button');
            if (btn) {
                btn.addEventListener('click', () => {
                    if (typeof window.rsTriggerSoundtrackCue === 'function') {
                        window.rsTriggerSoundtrackCue(trackIdx, seekSec);
                        btn.innerHTML = '<i class="ph-fill ph-speaker-high" aria-hidden="true"></i> Playing';
                    }
                });
            }
            return card;
        };

        const explicitSlots = Array.from(body.querySelectorAll('.rs-soundtrack-cue-slot'));
        if (explicitSlots.length > 0) {
            explicitSlots.forEach((slot) => {
                const spec = slot.getAttribute('data-cue-spec') || '';
                let trackIdx = 0;
                let seekSec = defaultStart;
                let label = '';
                const trackMatch = spec.match(/track\s*=\s*(\d+)/i);
                if (trackMatch) trackIdx = Math.max(0, parseInt(trackMatch[1], 10) - 1);
                const timeMatch = spec.match(/time\s*=\s*([0-9:.]+)/i);
                if (timeMatch) seekSec = parseTimeSpec(timeMatch[1]);
                else if (/^\d+(?::\d+)?$/.test(spec.trim())) seekSec = parseTimeSpec(spec.trim());
                const labelMatch = spec.match(/label\s*=\s*"([^"]+)"/i);
                if (labelMatch) label = labelMatch[1];
                slot.replaceWith(buildCueCard(trackIdx, seekSec, label));
            });
            return;
        }

        // Smart automatic musical beat anchor when a chapter has a soundtrack and no explicit slot yet
        if (!body.querySelector('.rs-soundtrack-cue-card')) {
            const paras = Array.from(body.querySelectorAll('p'));
            if (paras.length >= 2) {
                const anchorHint = (pane.getAttribute('data-audio-anchor') || firstTitle || '').toLowerCase().trim();
                let anchorPara = null;
                if (anchorHint.length >= 4) {
                    anchorPara = paras.find((p, idx) => idx > 0 && (p.textContent || '').toLowerCase().includes(anchorHint));
                }
                if (!anchorPara) {
                    anchorPara = paras[Math.min(1, paras.length - 1)];
                }
                if (anchorPara) {
                    anchorPara.insertAdjacentElement('beforebegin', buildCueCard(0, defaultStart, ''));
                }
            }
        }
    }

    syncHighlightCountBadges();
    hydrateCurrentChapterHighlights();
    hydrateSoundtrackMomentCues();

    // Calm Reading Journal active session & Crossroads route tracker (runs cleanly per chapter load)
    if (readingPaneEl && activeBookSlug && activeFilePath) {
        // Record any active Story Crossroads choices for this book into `exploredRoutes`
        try {
            const rawChoices = JSON.parse(localStorage.getItem('rs-story-choices-' + activeBookSlug) || '{}');
            if (rawChoices && typeof rawChoices === 'object') {
                const chosenVals = Object.values(rawChoices).filter((v) => typeof v === 'string' && v.length > 0);
                if (chosenVals.length > 0) {
                    const j = loadReadingJournalObj();
                    const set = new Set([...(j.exploredRoutes[activeBookSlug] || []), ...chosenVals]);
                    j.exploredRoutes[activeBookSlug] = Array.from(set);
                    saveReadingJournalObj(j);
                }
            }
        } catch (e) {}

        // Mark chapter completed when reader reaches >= 85% scroll depth or clicks Next Chapter
        const markChapterCompletedInJournal = () => {
            const j = loadReadingJournalObj();
            const existing = Array.isArray(j.completedParts[activeBookSlug]) ? j.completedParts[activeBookSlug] : [];
            if (!existing.includes(activeFilePath)) {
                existing.push(activeFilePath);
                j.completedParts[activeBookSlug] = existing;
                saveReadingJournalObj(j);
            }
        };

        const onCompletionCheck = () => {
            const scrollTop = readingPaneEl.scrollTop || window.scrollY || 0;
            const maxScroll = Math.max(1, (readingPaneEl.scrollHeight - readingPaneEl.clientHeight) || (document.documentElement.scrollHeight - window.innerHeight) || 1);
            if ((scrollTop / maxScroll) >= 0.85) {
                markChapterCompletedInJournal();
            }
        };
        readingPaneEl.addEventListener('scroll', onCompletionCheck, { passive: true, signal: audioSignal });
        const nextBtnEl = document.getElementById('reader-btn-next');
        if (nextBtnEl) {
            nextBtnEl.addEventListener('click', markChapterCompletedInJournal, { signal: audioSignal });
        }

        // Gentle 60-second active reading timer (only ticks while tab is visible; torn down via `audioSignal`)
        const journalTimerId = setInterval(() => {
            if (document.hidden) return;
            const j = loadReadingJournalObj();
            j.totalReadingMinutes = (Number(j.totalReadingMinutes) || 0) + 1;
            const todayKey = new Date().toISOString().slice(0, 10);
            j.sessionsByDate[todayKey] = (Number(j.sessionsByDate[todayKey]) || 0) + 1;
            saveReadingJournalObj(j);
        }, 60000);
        audioSignal.addEventListener('abort', () => clearInterval(journalTimerId));
    }

    // Bind persistent global companion dialogs, selection popover & Read Aloud ONCE
    if (!window.__rsWave2GlobalBound) {
        window.__rsWave2GlobalBound = true;

        const selPopover = document.getElementById('rs-selection-popover');
        const hlDialog = document.getElementById('rs-highlights-dialog');
        const hlListEl = document.getElementById('rs-highlights-list');
        const hlFilterInput = document.getElementById('rs-highlights-filter');
        const hlScopeBookBtn = document.getElementById('rs-hl-scope-book');
        const hlScopeAllBtn = document.getElementById('rs-hl-scope-all');
        const composerWrap = document.getElementById('rs-note-composer');
        const composerQuote = document.getElementById('rs-note-composer-quote');
        const composerInput = document.getElementById('rs-note-composer-input');

        let hlScope = 'book';
        let pendingSelection = null;
        let editingHighlightId = null;
        let composerColor = 'amber';

        const resolveParagraphContextForNode = (node) => {
            const el = (node && node.nodeType === 1) ? node : (node ? node.parentElement : null);
            if (!el) return { index: 0, block: null };
            const pane = document.getElementById('stardust-reading-pane');
            const body = pane ? pane.querySelector('.story-content') : null;
            if (!body || !body.contains(el)) return { index: 0, block: null };
            const blocks = getActiveChapterProseBlocks();
            const closestBlock = el.closest('p, blockquote, pre, ul, ol, h2, h3, .zoe-kernel-log');
            const idx = closestBlock ? Math.max(0, blocks.indexOf(closestBlock)) : 0;
            return { index: idx, block: closestBlock };
        };

        const captureCurrentSelectionContext = () => {
            const sel = window.getSelection ? window.getSelection() : null;
            if (!sel || sel.isCollapsed || sel.rangeCount === 0) return null;
            const text = sel.toString().replace(/\s+/g, ' ').trim();
            if (text.length < 4) return null;
            const range = sel.getRangeAt(0);
            const ctx = resolveParagraphContextForNode(range.commonAncestorContainer);
            if (!ctx.block) return null;
            const pane = document.getElementById('stardust-reading-pane');
            if (!pane) return null;
            const bSlug = pane.getAttribute('data-book-slug') || '';
            const fPath = pane.getAttribute('data-file-path') || '';
            if (!bSlug || !fPath) return null;
            return {
                bookSlug: bSlug,
                seriesTitle: pane.getAttribute('data-book-title') || bSlug,
                bookAuthor: pane.getAttribute('data-book-author') || 'Michael P. Ragsdale',
                filePath: fPath,
                url: window.location.pathname,
                partTitle: pane.getAttribute('data-part-title') || document.title,
                paragraphIndex: ctx.index,
                quoteText: text.slice(0, 600),
                rect: range.getBoundingClientRect()
            };
        };

        const hideSelectionPopover = () => {
            if (selPopover) selPopover.hidden = true;
        };

        const updateSelectionPopover = () => {
            const ctx = captureCurrentSelectionContext();
            if (!ctx || !selPopover) {
                hideSelectionPopover();
                return;
            }
            pendingSelection = ctx;
            selPopover.hidden = false;
            const popRect = selPopover.getBoundingClientRect();
            const top = Math.max(12, ctx.rect.top - (popRect.height || 44) - 10);
            const left = Math.max(12, Math.min(window.innerWidth - (popRect.width || 320) - 12, ctx.rect.left + (ctx.rect.width / 2) - ((popRect.width || 320) / 2)));
            selPopover.style.top = top + 'px';
            selPopover.style.left = left + 'px';
        };

        document.addEventListener('mouseup', () => setTimeout(updateSelectionPopover, 20));
        document.addEventListener('keyup', (ev) => {
            if (ev.key && ev.key.startsWith('Arrow') && ev.shiftKey) setTimeout(updateSelectionPopover, 20);
        });
        document.addEventListener('touchend', () => setTimeout(updateSelectionPopover, 60), { passive: true });
        document.addEventListener('scroll', hideSelectionPopover, { passive: true, capture: true });

        const addOrUpdateHighlight = (ctx, color, noteText, existingId) => {
            const list = loadHighlightsList();
            if (existingId) {
                const target = list.find((h) => h && h.id === existingId);
                if (target) {
                    target.color = color || target.color || 'amber';
                    target.note = String(noteText || '').trim();
                }
            } else if (ctx) {
                list.unshift({
                    id: 'hl-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7),
                    bookSlug: ctx.bookSlug,
                    seriesTitle: ctx.seriesTitle,
                    filePath: ctx.filePath,
                    url: ctx.url,
                    partTitle: ctx.partTitle,
                    paragraphIndex: ctx.paragraphIndex,
                    quoteText: ctx.quoteText,
                    note: String(noteText || '').trim(),
                    color: color || 'amber',
                    createdAt: new Date().toISOString()
                });
            }
            saveHighlightsList(list);
            hydrateCurrentChapterHighlights();
            renderHighlightsDialogList();
        };

        const renderHighlightsDialogList = () => {
            if (!hlListEl) return;
            const pane = document.getElementById('stardust-reading-pane');
            const curSlug = pane ? (pane.getAttribute('data-book-slug') || '') : '';
            const q = hlFilterInput ? hlFilterInput.value.trim().toLowerCase() : '';
            const all = loadHighlightsList();
            const filtered = all.filter((h) => {
                if (!h) return false;
                if (hlScope === 'book' && curSlug && h.bookSlug !== curSlug) return false;
                if (q && !(String(h.quoteText || '').toLowerCase().includes(q) || String(h.note || '').toLowerCase().includes(q) || String(h.partTitle || '').toLowerCase().includes(q))) {
                    return false;
                }
                return true;
            });

            if (filtered.length === 0) {
                hlListEl.innerHTML = '<div style="padding: 1.75rem 1rem; text-align: center; color: var(--rs-text-muted); font-size: 0.92rem;">Select any sentence or paragraph while reading a chapter to highlight it or attach a personal margin note. Everything stays privately on your device and inside your Reading Backup file.</div>';
                return;
            }

            hlListEl.innerHTML = '';
            filtered.forEach((h) => {
                const card = document.createElement('div');
                card.className = 'rs-inbook-hit';
                const targetHref = (h.url || ('/' + h.bookSlug)) + '?p=' + (Number(h.paragraphIndex) || 0);
                card.innerHTML = `
                    <div style="display: flex; justify-content: space-between; align-items: center; gap: 0.5rem; margin-bottom: 0.3rem;">
                        <span style="font-size: 0.74rem; font-weight: 800; color: var(--rs-primary);">${escapeHtmlSafe((h.seriesTitle || h.bookSlug) + ' • ' + (h.partTitle || 'Chapter'))}</span>
                        <span style="font-size: 0.7rem; color: var(--rs-text-muted); text-transform: capitalize;">${escapeHtmlSafe(h.color || 'amber')}</span>
                    </div>
                    <blockquote style="margin: 0 0 0.45rem 0; padding-left: 0.7rem; border-left: 3px solid var(--rs-primary); font-style: italic; font-size: 0.92rem; color: var(--rs-text);">${escapeHtmlSafe(h.quoteText || '')}</blockquote>
                    ${h.note ? `<div style="font-size: 0.86rem; padding: 0.45rem 0.65rem; border-radius: 7px; background: var(--rs-bg); border: 1px solid var(--rs-border); margin-bottom: 0.5rem;"><strong>Note:</strong> ${escapeHtmlSafe(h.note)}</div>` : ''}
                    <div style="display: flex; flex-wrap: wrap; gap: 0.4rem;">
                        <a href="${escapeHtmlSafe(targetHref)}" class="rs-btn rs-btn-primary" data-rs-hl-jump="true" style="padding: 0.25rem 0.6rem; font-size: 0.76rem; text-decoration: none;">Jump to Scene</a>
                        <button type="button" class="rs-btn" data-rs-edit-hl="${escapeHtmlSafe(h.id)}" style="padding: 0.25rem 0.6rem; font-size: 0.76rem;">Edit Note</button>
                        <button type="button" class="rs-btn" data-rs-quote-hl="${escapeHtmlSafe(h.id)}" style="padding: 0.25rem 0.6rem; font-size: 0.76rem;">Quote Card</button>
                        <button type="button" class="rs-btn rs-btn-danger" data-rs-del-hl="${escapeHtmlSafe(h.id)}" style="padding: 0.25rem 0.6rem; font-size: 0.76rem;">Delete</button>
                    </div>
                `;
                hlListEl.appendChild(card);
            });
        };

        const openHighlightsModal = (composerCtx, existingHl) => {
            if (!hlDialog) return;
            const pane = document.getElementById('stardust-reading-pane');
            const hasBook = Boolean(pane && pane.getAttribute('data-book-slug'));
            hlScope = hasBook ? 'book' : 'all';
            if (hlScopeBookBtn) {
                hlScopeBookBtn.style.display = hasBook ? 'inline-flex' : 'none';
                hlScopeBookBtn.classList.toggle('rs-btn-primary', hlScope === 'book');
            }
            if (hlScopeAllBtn) {
                hlScopeAllBtn.classList.toggle('rs-btn-primary', hlScope === 'all');
            }
            if (composerWrap && (composerCtx || existingHl)) {
                pendingSelection = composerCtx || null;
                editingHighlightId = existingHl ? existingHl.id : null;
                composerColor = (existingHl && existingHl.color) || 'amber';
                if (composerQuote) composerQuote.textContent = '“' + ((existingHl && existingHl.quoteText) || (composerCtx && composerCtx.quoteText) || '') + '”';
                if (composerInput) composerInput.value = (existingHl && existingHl.note) || '';
                composerWrap.style.display = 'block';
            } else if (composerWrap) {
                composerWrap.style.display = 'none';
                editingHighlightId = null;
            }
            renderHighlightsDialogList();
            if (!hlDialog.open) hlDialog.showModal();
            if (composerWrap && composerWrap.style.display === 'block' && composerInput) {
                setTimeout(() => composerInput.focus(), 30);
            }
        };

        if (selPopover) {
            selPopover.addEventListener('mousedown', (e) => e.preventDefault());
            selPopover.addEventListener('click', (e) => {
                const swatch = e.target.closest('[data-rs-hl-color]');
                if (swatch && pendingSelection) {
                    const color = swatch.getAttribute('data-rs-hl-color') || 'amber';
                    addOrUpdateHighlight(pendingSelection, color, '', null);
                    hideSelectionPopover();
                    if (window.getSelection) window.getSelection().removeAllRanges();
                    showShortcutToast('Passage highlighted');
                    return;
                }
                const actBtn = e.target.closest('[data-rs-sel-action]');
                if (!actBtn || !pendingSelection) return;
                const act = actBtn.getAttribute('data-rs-sel-action');
                const snap = Object.assign({}, pendingSelection);
                hideSelectionPopover();
                if (window.getSelection) window.getSelection().removeAllRanges();
                if (act === 'lookup') {
                    if (typeof window.rsOpenQuickLookForPhrase === 'function') {
                        window.rsOpenQuickLookForPhrase(snap.quoteText);
                    }
                } else if (act === 'note') {
                    openHighlightsModal(snap, null);
                } else if (act === 'quote') {
                    openQuotePostcardStudio(snap.quoteText, snap.partTitle, snap.seriesTitle, snap.bookAuthor);
                } else if (act === 'speak') {
                    startReadAloudAtParagraph(snap.paragraphIndex);
                }
            });
        }

        if (hlScopeBookBtn) {
            hlScopeBookBtn.addEventListener('click', () => {
                hlScope = 'book';
                hlScopeBookBtn.classList.add('rs-btn-primary');
                if (hlScopeAllBtn) hlScopeAllBtn.classList.remove('rs-btn-primary');
                renderHighlightsDialogList();
            });
        }
        if (hlScopeAllBtn) {
            hlScopeAllBtn.addEventListener('click', () => {
                hlScope = 'all';
                hlScopeAllBtn.classList.add('rs-btn-primary');
                if (hlScopeBookBtn) hlScopeBookBtn.classList.remove('rs-btn-primary');
                renderHighlightsDialogList();
            });
        }
        if (hlFilterInput) hlFilterInput.addEventListener('input', renderHighlightsDialogList);

        document.querySelectorAll('[data-rs-composer-color]').forEach((b) => {
            b.addEventListener('click', () => {
                composerColor = b.getAttribute('data-rs-composer-color') || 'amber';
                document.querySelectorAll('[data-rs-composer-color]').forEach((s) => s.classList.toggle('is-selected', s === b));
            });
        });
        const compCancel = document.getElementById('rs-note-composer-cancel');
        if (compCancel) compCancel.addEventListener('click', () => { if (composerWrap) composerWrap.style.display = 'none'; });
        const compSave = document.getElementById('rs-note-composer-save');
        if (compSave) {
            compSave.addEventListener('click', () => {
                addOrUpdateHighlight(pendingSelection, composerColor, composerInput ? composerInput.value : '', editingHighlightId);
                if (composerWrap) composerWrap.style.display = 'none';
                editingHighlightId = null;
                showShortcutToast('Saved highlight & margin note');
            });
        }
        const hlClose = document.getElementById('rs-highlights-close');
        if (hlClose && hlDialog) hlClose.addEventListener('click', () => hlDialog.close());
        const hlExportBtn = document.getElementById('rs-highlights-export-md');
        if (hlExportBtn) {
            hlExportBtn.addEventListener('click', () => {
                const list = loadHighlightsList();
                if (!list.length) {
                    showShortcutToast('No highlights saved yet');
                    return;
                }
                const lines = ['# RaggieSoft Book Reader — Notes & Highlights', ''];
                list.forEach((h) => {
                    lines.push(`## ${h.seriesTitle || h.bookSlug} — ${h.partTitle || 'Chapter'}`);
                    lines.push(`> ${h.quoteText || ''}`);
                    if (h.note) lines.push('', `**Margin Note:** ${h.note}`);
                    lines.push('');
                });
                const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
                const u = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = u;
                a.download = 'raggiesoft-notes-and-highlights.md';
                document.body.appendChild(a);
                a.click();
                a.remove();
                setTimeout(() => URL.revokeObjectURL(u), 1500);
            });
        }

        // 10F. Spoiler-Shielded "In This Scene" Cast & Place Guide
        const sceneDialog = document.getElementById('rs-scene-cast-dialog');
        const sceneBody = document.getElementById('rs-scene-cast-body');
        const sceneShieldNote = document.getElementById('rs-scene-cast-shield-note');
        const sceneClose = document.getElementById('rs-scene-cast-close');
        if (sceneClose && sceneDialog) sceneClose.addEventListener('click', () => sceneDialog.close());

        const openInThisSceneGuide = async () => {
            const pane = document.getElementById('stardust-reading-pane');
            if (!pane || !sceneDialog || !sceneBody) return;
            const bSlug = pane.getAttribute('data-book-slug') || '';
            const bTitle = pane.getAttribute('data-book-title') || bSlug;
            const curPartTitle = pane.getAttribute('data-part-title') || 'Current Scene';
            const pov = (pane.getAttribute('data-pov') || '').trim();
            const loc = (pane.getAttribute('data-location') || '').trim();
            const sDate = (pane.getAttribute('data-scene-date') || '').trim();
            let chars = [];
            try { chars = JSON.parse(pane.getAttribute('data-characters') || '[]') || []; } catch (e) {}

            // If `characters:` wasn't explicitly listed in YAML, gently detect capitalized names recurring >= 2 times in this scene!
            if (chars.length === 0) {
                const bodyEl = pane.querySelector('.story-content');
                const txt = bodyEl ? (bodyEl.textContent || '') : '';
                const stopWords = new Set(['The', 'And', 'But', 'She', 'Her', 'His', 'Him', 'You', 'For', 'Not', 'With', 'From', 'That', 'This', 'When', 'What', 'Where', 'Chapter', 'Part', 'Book', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday', 'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December', 'Virginia', 'California', 'Blacksburg', 'Commonwealth', 'Institute']);
                const counts = new Map();
                const rx = /\b([A-Z][a-z]{2,15}(?:\s+[A-Z][a-z]{2,15})?)\b/g;
                let m;
                while ((m = rx.exec(txt)) !== null) {
                    const cand = m[1].trim();
                    const firstWord = cand.split(/\s+/)[0];
                    if (stopWords.has(firstWord) || stopWords.has(cand)) continue;
                    counts.set(cand, (counts.get(cand) || 0) + 1);
                }
                chars = Array.from(counts.entries())
                    .filter(([name, cnt]) => cnt >= 3 && name !== pov)
                    .sort((a, b) => b[1] - a[1])
                    .slice(0, 6)
                    .map(([name]) => name);
            }

            sceneBody.innerHTML = '<div style="padding: 1.25rem; text-align: center; color: var(--rs-text-muted);">Building spoiler-shielded scene refresher…</div>';
            if (!sceneDialog.open) sceneDialog.showModal();

            const searchDlg = document.getElementById('rs-inbook-search-dialog');
            let orderedUrls = [];
            try { orderedUrls = searchDlg ? (JSON.parse(searchDlg.getAttribute('data-ordered-urls') || '[]') || []) : []; } catch (e) {}
            const herePath = window.location.pathname.replace(/\/+$/, '');
            const cutoffIdx = orderedUrls.indexOf(herePath);
            const allowedPriorUrls = (cutoffIdx > 0) ? new Set(orderedUrls.slice(0, cutoffIdx)) : new Set();

            if (sceneShieldNote) {
                sceneShieldNote.textContent = cutoffIdx >= 0
                    ? `Spoiler Shield Active — scanning only chapters 1 to ${cutoffIdx + 1} of ${orderedUrls.length} along your active route.`
                    : `Spoiler Shield Active — showing details strictly up through "${curPartTitle}".`;
            }

            const idxArr = await ensureGlobalSearchIndexLoaded();
            const priorChapters = idxArr.filter((it) => {
                if (!it || !it.url) return false;
                const u = normalizeBookRouteUrl(it.url).replace(/\/+$/, '');
                if (allowedPriorUrls.has(u)) return true;
                const stripped = u.replace(/\/part-1-([^/]+)$/, '/$1');
                return allowedPriorUrls.has(stripped);
            });

            const buildEntityCardHtml = (name, roleLabel, iconClass) => {
                const needle = name.toLowerCase();
                const matches = priorChapters.filter((ch) =>
                    (ch.content && ch.content.toLowerCase().includes(needle)) ||
                    (ch.title && ch.title.toLowerCase().includes(needle))
                );
                const firstHit = matches.length > 0 ? matches[0] : null;
                const lastHit = matches.length > 0 ? matches[matches.length - 1] : null;
                const totalSoFar = matches.length + 1;
                let historyHtml = `<div style="font-size: 0.84rem; color: var(--rs-text-muted);">First introduced along your active route right here in <strong>${escapeHtmlSafe(curPartTitle)}</strong>.</div>`;
                if (firstHit && lastHit) {
                    const firstUrl = normalizeBookRouteUrl(firstHit.url).replace(/\/+$/, '') + '?highlight=' + encodeURIComponent(name);
                    const lastUrl = normalizeBookRouteUrl(lastHit.url).replace(/\/+$/, '') + '?highlight=' + encodeURIComponent(name);
                    const snippet = buildHighlightedExcerpt(lastHit.content || '', name);
                    historyHtml = `
                        <div style="font-size: 0.82rem; color: var(--rs-text-muted); margin-bottom: 0.35rem;">
                            Seen in <strong>${totalSoFar}</strong> ${totalSoFar === 1 ? 'chapter' : 'chapters'} so far &bull;
                            First met in <a href="${escapeHtmlSafe(firstUrl)}" data-rs-scene-jump="true" style="color: var(--rs-primary); font-weight: 700;">${escapeHtmlSafe(firstHit.title || 'Earlier Chapter')}</a>
                        </div>
                        <div style="font-size: 0.84rem; line-height: 1.5; padding: 0.5rem 0.7rem; border-radius: 8px; background: var(--rs-bg); border: 1px solid var(--rs-border);">
                            <div style="font-size: 0.74rem; font-weight: 700; color: var(--rs-primary); margin-bottom: 0.15rem;">Most Recent Prior Appearance — <a href="${escapeHtmlSafe(lastUrl)}" data-rs-scene-jump="true" style="color: inherit;">${escapeHtmlSafe(lastHit.title || 'Previous Scene')}</a></div>
                            <div>${snippet}</div>
                        </div>
                    `;
                }
                return `
                    <div class="rs-inbook-hit" style="cursor: default; transform: none;">
                        <div style="display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; margin-bottom: 0.35rem;">
                            <div style="display: flex; align-items: center; gap: 0.45rem; font-size: 1rem; font-weight: 800; color: var(--rs-heading);">
                                <i class="ph-fill ${iconClass}" style="color: var(--rs-primary);" aria-hidden="true"></i>
                                <span>${escapeHtmlSafe(name)}</span>
                            </div>
                            <span style="font-size: 0.7rem; font-weight: 700; padding: 0.1rem 0.48rem; border-radius: 999px; background: var(--rs-bg); border: 1px solid var(--rs-border); color: var(--rs-primary);">${escapeHtmlSafe(roleLabel)}</span>
                        </div>
                        ${historyHtml}
                    </div>
                `;
            };

            const cards = [];
            const seenNames = new Set();
            if (pov) {
                seenNames.add(pov.toLowerCase());
                cards.push(buildEntityCardHtml(pov, 'Point-of-View Narrator', 'ph-eye'));
            }
            chars.forEach((c) => {
                const cl = String(c || '').trim();
                if (!cl || seenNames.has(cl.toLowerCase())) return;
                seenNames.add(cl.toLowerCase());
                cards.push(buildEntityCardHtml(cl, 'In This Scene', 'ph-user'));
            });
            if (loc) {
                const primaryLoc = loc.split(/[•&]/)[0].trim() || loc;
                cards.push(buildEntityCardHtml(primaryLoc, sDate ? ('Setting • ' + sDate) : 'Current Setting', 'ph-map-pin'));
            }
            if (cards.length === 0) {
                sceneBody.innerHTML = `<div style="padding: 1.5rem 1rem; text-align: center; color: var(--rs-text-muted);">Reading <strong>${escapeHtmlSafe(curPartTitle)}</strong> in <strong>${escapeHtmlSafe(bTitle)}</strong>.</div>`;
            } else {
                sceneBody.innerHTML = cards.join('');
            }
        };

        // 10G. Read-Aloud Narration Mode with Live Highlighting & Sleep Timer
        const ttsBar = document.getElementById('rs-read-aloud-bar');
        const ttsPlayBtn = document.getElementById('rs-tts-play');
        const ttsPlayIcon = document.getElementById('rs-tts-play-icon');
        const ttsPrevBtn = document.getElementById('rs-tts-prev');
        const ttsNextBtn = document.getElementById('rs-tts-next');
        const ttsCloseBtn = document.getElementById('rs-tts-close');
        const ttsVoiceSel = document.getElementById('rs-tts-voice');
        const ttsRateSel = document.getElementById('rs-tts-rate');
        const ttsSleepSel = document.getElementById('rs-tts-sleep');
        const ttsPosEl = document.getElementById('rs-tts-pos');
        const ttsPreviewEl = document.getElementById('rs-tts-preview');
        const ttsSleepBadge = document.getElementById('rs-tts-sleep-badge');

        const ttsState = {
            active: false,
            paused: false,
            index: 0,
            sleepEndAtMs: 0,
            stopAtChapterEnd: false,
            sleepInterval: null,
            savedMusicVol: null
        };

        const populateTtsVoices = () => {
            if (!('speechSynthesis' in window) || !ttsVoiceSel) return;
            const voices = window.speechSynthesis.getVoices() || [];
            if (!voices.length) return;
            const prevVal = ttsVoiceSel.value;
            ttsVoiceSel.innerHTML = '';
            const sorted = voices.slice().sort((a, b) => {
                const aEn = (a.lang || '').toLowerCase().startsWith('en') ? 0 : 1;
                const bEn = (b.lang || '').toLowerCase().startsWith('en') ? 0 : 1;
                if (aEn !== bEn) return aEn - bEn;
                const aNat = /natural|neural|premium|enhanced|siri/i.test(a.name) ? 0 : 1;
                const bNat = /natural|neural|premium|enhanced|siri/i.test(b.name) ? 0 : 1;
                return aNat - bNat || a.name.localeCompare(b.name);
            });
            sorted.forEach((v) => {
                const opt = document.createElement('option');
                opt.value = v.voiceURI;
                opt.textContent = `${v.name.replace(/^Microsoft\s+|Online\s*\(Natural\)\s*/gi, '').trim()} (${v.lang})`;
                ttsVoiceSel.appendChild(opt);
            });
            if (prevVal && Array.from(ttsVoiceSel.options).some((o) => o.value === prevVal)) {
                ttsVoiceSel.value = prevVal;
            }
        };
        if ('speechSynthesis' in window) {
            populateTtsVoices();
            if (typeof window.speechSynthesis.addEventListener === 'function') {
                window.speechSynthesis.addEventListener('voiceschanged', populateTtsVoices);
            }
        }
        try {
            const st = JSON.parse(localStorage.getItem('reader-settings') || '{}') || {};
            if (ttsRateSel && st.readAloudRate) ttsRateSel.value = String(st.readAloudRate);
        } catch (e) {}

        const buildSemanticNarrationText = (blockEl) => {
            if (!blockEl) return { text: '', lang: 'en-US' };
            const clone = blockEl.cloneNode(true);
            const formatLedSpoken = (signEl) => {
                const routeEl = signEl.querySelector('.led-route');
                const topEl = signEl.querySelector('.led-line-top');
                const botEl = signEl.querySelector('.led-line-bottom');
                const singleEl = signEl.querySelector('.led-line-single');
                const parts = [];
                if (routeEl && routeEl.textContent.trim()) parts.push('Route ' + routeEl.textContent.trim());
                const lines = [];
                if (topEl && topEl.textContent.trim()) lines.push(topEl.textContent.trim());
                if (botEl && botEl.textContent.trim()) lines.push(botEl.textContent.trim());
                if (singleEl && singleEl.textContent.trim()) lines.push(singleEl.textContent.trim());
                if (lines.length) parts.push(lines.join(' / '));
                return parts.join(' — ') || (signEl.textContent || '').trim();
            };
            clone.querySelectorAll('.led-sign-group').forEach((grp) => {
                const frames = Array.from(grp.querySelectorAll('.led-sign')).map(formatLedSpoken).filter(Boolean);
                grp.textContent = frames.length ? ('Destination sign: ' + frames.join('; alternating with: ')) : '';
            });
            clone.querySelectorAll('.led-sign').forEach((n) => {
                n.textContent = 'Destination sign: ' + formatLedSpoken(n);
            });
            clone.querySelectorAll('.visually-hidden').forEach((n) => n.remove());
            clone.querySelectorAll('.aac-device').forEach((n) => { n.textContent = 'On tablet: ' + n.textContent; });
            clone.querySelectorAll('.asl-sign, .generic-sign').forEach((n) => { n.textContent = 'Signing: ' + n.textContent; });
            clone.querySelectorAll('.sms-message').forEach((n) => { n.textContent = 'Text message: ' + n.textContent; });
            clone.querySelectorAll('.pa-announcement').forEach((n) => { n.textContent = 'Over intercom: ' + n.textContent; });
            // Substitute explicit `aria-label` pronunciations on inline `<span>` tags (e.g. `<span aria-label="€96.40">EUR 96.40</span>`)
            clone.querySelectorAll('span[aria-label]').forEach((n) => {
                const spoken = n.getAttribute('aria-label');
                if (spoken) n.textContent = spoken;
            });
            const foreignSpan = blockEl.querySelector('.foreign-language[lang]');
            const detectedLang = (foreignSpan && foreignSpan.dataset.currentMode !== 'translated')
                ? (foreignSpan.getAttribute('lang') || 'en-US')
                : 'en-US';
            return {
                text: (clone.textContent || '').replace(/\s+/g, ' ').trim(),
                lang: detectedLang
            };
        };

        const clearTtsHighlights = () => {
            document.querySelectorAll('.rs-read-aloud-active').forEach((el) => el.classList.remove('rs-read-aloud-active'));
        };

        const syncTtsPlayIcon = () => {
            if (!ttsPlayIcon) return;
            const showPause = ttsState.active && !ttsState.paused;
            ttsPlayIcon.className = showPause ? 'ph-fill ph-pause' : 'ph-fill ph-play';
        };

        const stopReadAloud = (hideBar = true) => {
            ttsState.active = false;
            ttsState.paused = false;
            if ('speechSynthesis' in window) {
                try { window.speechSynthesis.cancel(); } catch (e) {}
            }
            clearTtsHighlights();
            syncTtsPlayIcon();
            const bgm = document.getElementById('stardust-bgm');
            if (bgm && ttsState.savedMusicVol !== null) {
                bgm.volume = ttsState.savedMusicVol;
                ttsState.savedMusicVol = null;
            }
            if (ttsState.sleepInterval) {
                clearInterval(ttsState.sleepInterval);
                ttsState.sleepInterval = null;
            }
            if (hideBar && ttsBar) ttsBar.hidden = true;
        };

        const speakCurrentTtsIndex = () => {
            if (!('speechSynthesis' in window)) {
                showShortcutToast('Read Aloud is not supported in this browser');
                return;
            }
            const blocks = getActiveChapterProseBlocks();
            if (!blocks.length) return;
            if (ttsState.index >= blocks.length) {
                stopReadAloud(false);
                if (ttsPosEl) ttsPosEl.textContent = 'Finished Chapter';
                if (ttsPreviewEl) ttsPreviewEl.textContent = 'Reached the end of this chapter.';
                return;
            }

            const block = blocks[ttsState.index];
            const payload = buildSemanticNarrationText(block);
            if (!payload.text) {
                ttsState.index++;
                speakCurrentTtsIndex();
                return;
            }

            clearTtsHighlights();
            block.classList.add('rs-read-aloud-active');
            if (typeof window.rsSyncLineFocusToElement === 'function') {
                window.rsSyncLineFocusToElement(block);
            }
            const reduceM = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            if (typeof window.rsJumpToElementPage === 'function' && window.rsJumpToElementPage(block, !reduceM)) {
                // Automatically turned Book Pages spread to keep the spoken paragraph visible
            } else {
                block.scrollIntoView({ behavior: reduceM ? 'auto' : 'smooth', block: 'center' });
            }

            if (ttsPosEl) ttsPosEl.textContent = `Paragraph ${ttsState.index + 1} of ${blocks.length}`;
            if (ttsPreviewEl) ttsPreviewEl.textContent = payload.text;

            const bgm = document.getElementById('stardust-bgm');
            if (bgm && !bgm.paused && ttsState.savedMusicVol === null) {
                ttsState.savedMusicVol = bgm.volume;
                bgm.volume = Math.min(bgm.volume, 0.22);
            }

            try { window.speechSynthesis.cancel(); } catch (e) {}
            const utter = new SpeechSynthesisUtterance(payload.text);
            const rate = ttsRateSel ? (parseFloat(ttsRateSel.value) || 1.0) : 1.0;
            utter.rate = rate;
            const voices = window.speechSynthesis.getVoices() || [];
            if (payload.lang && !payload.lang.toLowerCase().startsWith('en')) {
                const langVoice = voices.find((v) => (v.lang || '').toLowerCase().startsWith(payload.lang.toLowerCase().slice(0, 2)));
                if (langVoice) utter.voice = langVoice;
                utter.lang = payload.lang;
            } else if (ttsVoiceSel && ttsVoiceSel.value) {
                const chosen = voices.find((v) => v.voiceURI === ttsVoiceSel.value);
                if (chosen) utter.voice = chosen;
            }

            utter.onend = () => {
                if (!ttsState.active || ttsState.paused) return;
                if (ttsState.sleepEndAtMs > 0 && Date.now() >= ttsState.sleepEndAtMs) {
                    stopReadAloud(false);
                    if (ttsPreviewEl) ttsPreviewEl.textContent = 'Sleep timer finished — goodnight!';
                    return;
                }
                ttsState.index++;
                speakCurrentTtsIndex();
            };
            utter.onerror = () => {
                if (!ttsState.active || ttsState.paused) return;
                ttsState.index++;
                speakCurrentTtsIndex();
            };

            ttsState.active = true;
            ttsState.paused = false;
            syncTtsPlayIcon();
            window.speechSynthesis.speak(utter);
        };

        const startReadAloudAtParagraph = (startIdx) => {
            const blocks = getActiveChapterProseBlocks();
            if (!blocks.length) {
                showShortcutToast('Open a story chapter first to use Read Aloud');
                return;
            }
            populateTtsVoices();
            if (ttsBar) ttsBar.hidden = false;
            ttsState.index = Math.max(0, Math.min(blocks.length - 1, Number(startIdx) || 0));
            speakCurrentTtsIndex();
        };

        if (ttsPlayBtn) {
            ttsPlayBtn.addEventListener('click', () => {
                if (!ttsState.active) {
                    const pane = document.getElementById('stardust-reading-pane');
                    const slug = pane ? (pane.getAttribute('data-book-slug') || '') : '';
                    const prog = loadReadingProgressMap()[slug];
                    startReadAloudAtParagraph((prog && prog.paragraphIndex) || 0);
                } else if (!ttsState.paused) {
                    ttsState.paused = true;
                    if ('speechSynthesis' in window) window.speechSynthesis.pause();
                    syncTtsPlayIcon();
                } else {
                    ttsState.paused = false;
                    if ('speechSynthesis' in window) window.speechSynthesis.resume();
                    syncTtsPlayIcon();
                }
            });
        }
        if (ttsPrevBtn) {
            ttsPrevBtn.addEventListener('click', () => {
                ttsState.index = Math.max(0, ttsState.index - 1);
                speakCurrentTtsIndex();
            });
        }
        if (ttsNextBtn) {
            ttsNextBtn.addEventListener('click', () => {
                ttsState.index = ttsState.index + 1;
                speakCurrentTtsIndex();
            });
        }
        if (ttsCloseBtn) ttsCloseBtn.addEventListener('click', () => stopReadAloud(true));
        if (ttsRateSel) {
            ttsRateSel.addEventListener('change', () => {
                try {
                    const s = JSON.parse(localStorage.getItem('reader-settings') || '{}') || {};
                    s.readAloudRate = parseFloat(ttsRateSel.value) || 1.0;
                    localStorage.setItem('reader-settings', JSON.stringify(s));
                } catch (e) {}
                if (ttsState.active && !ttsState.paused) speakCurrentTtsIndex();
            });
        }
        if (ttsVoiceSel) {
            ttsVoiceSel.addEventListener('change', () => {
                if (ttsState.active && !ttsState.paused) speakCurrentTtsIndex();
            });
        }
        if (ttsSleepSel) {
            ttsSleepSel.addEventListener('change', () => {
                const val = ttsSleepSel.value;
                if (typeof window.rsSetUnifiedSleepTimer === 'function') {
                    window.rsSetUnifiedSleepTimer(val, true);
                }
            });
        }
        document.addEventListener('stardust:loaded', () => {
            if (ttsState.active) stopReadAloud(true);
        });

        // 10I-A. Shareable Quote Postcard Studio (`1080x1080` & `1600x900` High-Contrast Canvas)
        const quoteDialog = document.getElementById('rs-quote-studio-dialog');
        const quoteAspectSel = document.getElementById('rs-quote-aspect');
        const quotePaletteSel = document.getElementById('rs-quote-palette');
        const quoteTextInp = document.getElementById('rs-quote-text-input');
        const quoteCanvas = document.getElementById('rs-quote-canvas');
        const quoteStatus = document.getElementById('rs-quote-status');
        const quoteClose = document.getElementById('rs-quote-studio-close');
        let quoteMeta = { partTitle: '', seriesTitle: 'Ocean View Archives', author: 'Michael P. Ragsdale' };

        if (quoteClose && quoteDialog) quoteClose.addEventListener('click', () => quoteDialog.close());

        const renderQuotePostcardCanvas = () => {
            if (!quoteCanvas) return;
            const isWide = quoteAspectSel && quoteAspectSel.value === 'wide';
            const W = isWide ? 1600 : 1080;
            const H = isWide ? 900 : 1080;
            quoteCanvas.width = W;
            quoteCanvas.height = H;
            const ctx = quoteCanvas.getContext('2d');
            if (!ctx) return;

            const palKey = quotePaletteSel ? quotePaletteSel.value : 'oceanview';
            let bgTop = '#092c36', bgBot = '#0f4c5c', textHex = '#f8fafc', accentHex = '#e3b27c', mutedHex = '#cbd5e1';
            if (palKey === 'parchment') {
                bgTop = '#fcf8ee'; bgBot = '#f1e7d0'; textHex = '#231c14'; accentHex = '#9a5b13'; mutedHex = '#5c4d3c';
            } else if (palKey === 'starlight') {
                bgTop = '#090d16'; bgBot = '#162038'; textHex = '#f1f5f9'; accentHex = '#fbbf24'; mutedHex = '#94a3b8';
            } else if (palKey === 'chapter') {
                const cs = getComputedStyle(document.body);
                const liveBg = (cs.getPropertyValue('--rs-bg') || '').trim();
                const liveTxt = (cs.getPropertyValue('--rs-text') || '').trim();
                const livePri = (cs.getPropertyValue('--rs-primary') || '').trim();
                if (liveBg && liveTxt) {
                    bgTop = liveBg; bgBot = liveBg; textHex = liveTxt;
                    accentHex = livePri || '#0f4c5c'; mutedHex = liveTxt;
                }
            }

            const grad = ctx.createLinearGradient(0, 0, W, H);
            grad.addColorStop(0, bgTop);
            grad.addColorStop(1, bgBot);
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, W, H);

            // Subtle double archival frame
            const pad = isWide ? 74 : 68;
            ctx.strokeStyle = accentHex;
            ctx.globalAlpha = 0.55;
            ctx.lineWidth = 3;
            ctx.strokeRect(pad, pad, W - pad * 2, H - pad * 2);
            ctx.globalAlpha = 1;

            // Decorative opening quotation mark
            ctx.fillStyle = accentHex;
            ctx.font = `bold ${isWide ? 110 : 124}px Georgia, serif`;
            ctx.fillText('“', pad + 44, pad + (isWide ? 124 : 138));

            // Word-wrap passage text cleanly
            const rawQuote = ((quoteTextInp && quoteTextInp.value) || '').replace(/\s+/g, ' ').trim() || 'Every story leaves a light burning in the window.';
            const maxTextW = W - (pad + 54) * 2;
            const fontSize = rawQuote.length > 260 ? (isWide ? 36 : 38) : (rawQuote.length > 140 ? (isWide ? 42 : 44) : (isWide ? 48 : 52));
            ctx.font = `italic ${fontSize}px Georgia, "Lora", serif`;
            ctx.fillStyle = textHex;

            const words = rawQuote.split(' ');
            const lines = [];
            let curLine = '';
            words.forEach((w) => {
                const test = curLine ? (curLine + ' ' + w) : w;
                if (ctx.measureText(test).width > maxTextW && curLine) {
                    lines.push(curLine);
                    curLine = w;
                } else {
                    curLine = test;
                }
            });
            if (curLine) lines.push(curLine);

            const lineH = Math.round(fontSize * 1.44);
            let y = pad + (isWide ? 190 : 220);
            lines.slice(0, isWide ? 7 : 10).forEach((ln) => {
                ctx.fillText(ln, pad + 52, y);
                y += lineH;
            });

            // Attribution & CC BY-SA 4.0 + Work of Fiction footer
            const footY = H - pad - 54;
            ctx.fillStyle = accentHex;
            ctx.fillRect(pad + 52, footY - 92, 88, 4);

            ctx.fillStyle = textHex;
            ctx.font = `bold ${isWide ? 28 : 30}px system-ui, -apple-system, "Segoe UI", sans-serif`;
            ctx.fillText(quoteMeta.seriesTitle || 'Ocean View Archives', pad + 52, footY - 48);

            ctx.fillStyle = mutedHex;
            ctx.globalAlpha = 0.88;
            ctx.font = `600 ${isWide ? 21 : 22}px system-ui, -apple-system, "Segoe UI", sans-serif`;
            const subLine = [quoteMeta.partTitle, quoteMeta.author].filter(Boolean).join(' • ');
            ctx.fillText(subLine.slice(0, 78), pad + 52, footY - 16);

            ctx.font = `500 ${isWide ? 17 : 18}px system-ui, -apple-system, "Segoe UI", sans-serif`;
            ctx.fillText('CC BY-SA 4.0 • books.raggiesoft.com • Work of Fiction', pad + 52, footY + 18);
            ctx.globalAlpha = 1;
        };

        const openQuotePostcardStudio = (initialQuote, partTitle, seriesTitle, authorName) => {
            if (!quoteDialog) return;
            const pane = document.getElementById('stardust-reading-pane');
            let quoteStr = String(initialQuote || '').trim();
            if (!quoteStr && pane) {
                const blocks = getActiveChapterProseBlocks();
                const firstGood = blocks.find((b) => b.tagName === 'P' && (b.textContent || '').trim().length >= 40);
                if (firstGood) quoteStr = (firstGood.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 320);
            }
            quoteMeta = {
                partTitle: partTitle || (pane ? (pane.getAttribute('data-part-title') || '') : ''),
                seriesTitle: seriesTitle || (pane ? (pane.getAttribute('data-book-title') || 'Ocean View Archives') : 'Ocean View Archives'),
                author: authorName || (pane ? (pane.getAttribute('data-book-author') || 'Michael P. Ragsdale') : 'Michael P. Ragsdale')
            };
            if (quoteTextInp) quoteTextInp.value = quoteStr;
            if (quoteStatus) quoteStatus.textContent = '';
            renderQuotePostcardCanvas();
            if (!quoteDialog.open) quoteDialog.showModal();
        };

        if (quoteAspectSel) quoteAspectSel.addEventListener('change', renderQuotePostcardCanvas);
        if (quotePaletteSel) quotePaletteSel.addEventListener('change', renderQuotePostcardCanvas);
        if (quoteTextInp) quoteTextInp.addEventListener('input', renderQuotePostcardCanvas);

        const quoteSaveBtn = document.getElementById('rs-quote-download');
        if (quoteSaveBtn && quoteCanvas) {
            quoteSaveBtn.addEventListener('click', () => {
                renderQuotePostcardCanvas();
                quoteCanvas.toBlob((blob) => {
                    if (!blob) return;
                    const u = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = u;
                    a.download = 'raggiesoft-quote-postcard.png';
                    document.body.appendChild(a);
                    a.click();
                    a.remove();
                    setTimeout(() => URL.revokeObjectURL(u), 1500);
                    if (quoteStatus) quoteStatus.textContent = 'Saved quote postcard (.png).';
                }, 'image/png');
            });
        }
        const quoteCopyImgBtn = document.getElementById('rs-quote-copy-img');
        if (quoteCopyImgBtn && quoteCanvas) {
            quoteCopyImgBtn.addEventListener('click', () => {
                renderQuotePostcardCanvas();
                if (!navigator.clipboard || typeof window.ClipboardItem === 'undefined') {
                    if (quoteStatus) quoteStatus.textContent = 'Use Save Postcard (.png) in this browser.';
                    return;
                }
                quoteCanvas.toBlob(async (blob) => {
                    if (!blob) return;
                    try {
                        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
                        if (quoteStatus) quoteStatus.textContent = 'Copied postcard image to clipboard!';
                    } catch (e) {
                        if (quoteStatus) quoteStatus.textContent = 'Could not copy image directly — use Save Postcard (.png).';
                    }
                }, 'image/png');
            });
        }
        const quoteCopyTxtBtn = document.getElementById('rs-quote-copy-text');
        if (quoteCopyTxtBtn) {
            quoteCopyTxtBtn.addEventListener('click', () => {
                const q = (quoteTextInp && quoteTextInp.value.trim()) || '';
                const formatted = `“${q}” — ${quoteMeta.seriesTitle}${quoteMeta.partTitle ? (' (' + quoteMeta.partTitle + ')') : ''} • https://books.raggiesoft.com`;
                if (navigator.clipboard && navigator.clipboard.writeText) {
                    navigator.clipboard.writeText(formatted).then(() => {
                        if (quoteStatus) quoteStatus.textContent = 'Copied formatted quote text!';
                    });
                }
            });
        }

        // 10I-B. Calm Reading Journal & Evening Wind-Down Modal
        const journalDialog = document.getElementById('rs-reading-journal-dialog');
        const journalBody = document.getElementById('rs-reading-journal-body');
        const journalClose = document.getElementById('rs-reading-journal-close');
        if (journalClose && journalDialog) journalClose.addEventListener('click', () => journalDialog.close());

        const openReadingJournalModal = () => {
            if (!journalDialog || !journalBody) return;
            const j = loadReadingJournalObj();
            const progMap = loadReadingProgressMap();
            const highlights = loadHighlightsList();
            let bookmarks = [];
            try { bookmarks = JSON.parse(localStorage.getItem('rs-bookmarks') || '[]') || []; } catch (e) {}
            let settingsObj = {};
            try { settingsObj = JSON.parse(localStorage.getItem('reader-settings') || '{}') || {}; } catch (e) {}

            const booksStarted = Object.keys(progMap).length;
            const totalCompletedParts = Object.values(j.completedParts || {}).reduce((acc, arr) => acc + (Array.isArray(arr) ? arr.length : 0), 0);
            const totalRoutesExplored = Object.values(j.exploredRoutes || {}).reduce((acc, arr) => acc + (Array.isArray(arr) ? arr.length : 0), 0);
            const mins = Number(j.totalReadingMinutes) || 0;
            const timeLabel = mins >= 60 ? `${Math.floor(mins / 60)}h ${mins % 60}m` : `${mins} min`;

            const activeBooksHtml = Object.entries(progMap).map(([slug, entry]) => {
                if (!entry || typeof entry !== 'object') return '';
                const pct = Math.max(1, Math.min(100, Math.round(Number(entry.percentComplete) || 1)));
                const routesForBook = Array.isArray(j.exploredRoutes[slug]) ? j.exploredRoutes[slug].length : 0;
                return `
                    <a href="${escapeHtmlSafe(entry.url || ('/' + slug))}" data-rs-journal-jump="true" class="rs-inbook-hit" style="display: flex; justify-content: space-between; align-items: center; gap: 0.75rem;">
                        <div>
                            <div style="font-weight: 800; color: var(--rs-heading); font-size: 0.95rem;">${escapeHtmlSafe(slug.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()))}</div>
                            <div style="font-size: 0.8rem; color: var(--rs-text-muted);">${escapeHtmlSafe(entry.title || 'Continue reading')}${routesForBook > 0 ? ` • ${routesForBook} Crossroads ${routesForBook === 1 ? 'route' : 'routes'} explored` : ''}</div>
                        </div>
                        <span style="font-size: 0.8rem; font-weight: 800; color: var(--rs-primary); flex-shrink: 0;">${pct}%</span>
                    </a>
                `;
            }).filter(Boolean).join('');

            journalBody.innerHTML = `
                <div class="rs-journal-stat-grid">
                    <div class="rs-journal-stat-card">
                        <div class="rs-journal-stat-num">${booksStarted}</div>
                        <div class="rs-journal-stat-label">Books in Progress</div>
                    </div>
                    <div class="rs-journal-stat-card">
                        <div class="rs-journal-stat-num">${totalCompletedParts}</div>
                        <div class="rs-journal-stat-label">Chapters Finished</div>
                    </div>
                    <div class="rs-journal-stat-card">
                        <div class="rs-journal-stat-num">${timeLabel}</div>
                        <div class="rs-journal-stat-label">Time Enjoyed Reading</div>
                    </div>
                    <div class="rs-journal-stat-card">
                        <div class="rs-journal-stat-num">${highlights.length + bookmarks.length}</div>
                        <div class="rs-journal-stat-label">Notes &amp; Bookmarks</div>
                    </div>
                    <div class="rs-journal-stat-card">
                        <div class="rs-journal-stat-num">${totalRoutesExplored}</div>
                        <div class="rs-journal-stat-label">Story Routes Explored</div>
                    </div>
                </div>
                <div style="padding: 0.85rem 1rem; border-radius: 10px; background: var(--rs-surface); border: 1px solid var(--rs-border); display: flex; align-items: center; justify-content: space-between; gap: 1rem; margin-bottom: 1rem;">
                    <div>
                        <div style="font-weight: 800; font-size: 0.92rem; color: var(--rs-heading);">Evening Wind-Down</div>
                        <div style="font-size: 0.8rem; color: var(--rs-text-muted);">Gently shift daytime palettes to Warm Night between 7:30 PM and 6:30 AM</div>
                    </div>
                    <input type="checkbox" id="rs-journal-winddown-toggle" ${settingsObj.eveningWindDown ? 'checked' : ''} aria-label="Toggle Evening Wind-Down" style="width: 1.35rem; height: 1.35rem; cursor: pointer; flex-shrink: 0;">
                </div>
                <h3 style="font-size: 0.92rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.06em; color: var(--rs-text-muted); margin: 0 0 0.55rem 0;">Recent Reading Shelf</h3>
                ${activeBooksHtml || '<div style="padding: 1rem; text-align: center; color: var(--rs-text-muted); font-size: 0.88rem;">Open any novel in the Library to begin your personal Reading Journal.</div>'}
            `;

            const wdToggle = document.getElementById('rs-journal-winddown-toggle');
            if (wdToggle) {
                wdToggle.addEventListener('change', () => {
                    let s = {};
                    try { s = JSON.parse(localStorage.getItem('reader-settings') || '{}') || {}; } catch (e) {}
                    s.eveningWindDown = wdToggle.checked;
                    localStorage.setItem('reader-settings', JSON.stringify(s));
                    const settingsCheckbox = document.getElementById('rs-settings-evening-winddown');
                    if (settingsCheckbox) settingsCheckbox.checked = wdToggle.checked;
                    if (typeof window.applyReaderTheme === 'function') {
                        window.applyReaderTheme(s.theme || 'auto', s.customThemeEnabled !== false, false);
                    }
                });
            }
            if (!journalDialog.open) journalDialog.showModal();
        };

        // Delegated click router for all companion buttons & dialog backdrop dismissal
        document.addEventListener('click', (e) => {
            if (e.target.closest('[data-rs-open-highlights]')) {
                e.preventDefault();
                openHighlightsModal(null, null);
                return;
            }
            if (e.target.closest('[data-rs-open-scene-cast]')) {
                e.preventDefault();
                openInThisSceneGuide();
                return;
            }
            if (e.target.closest('[data-rs-toggle-read-aloud]')) {
                e.preventDefault();
                if (ttsBar && !ttsBar.hidden) {
                    stopReadAloud(true);
                } else {
                    const pane = document.getElementById('stardust-reading-pane');
                    const slug = pane ? (pane.getAttribute('data-book-slug') || '') : '';
                    const prog = loadReadingProgressMap()[slug];
                    startReadAloudAtParagraph((prog && prog.paragraphIndex) || 0);
                }
                return;
            }
            if (e.target.closest('[data-rs-open-quote-studio]')) {
                e.preventDefault();
                const sel = captureCurrentSelectionContext();
                openQuotePostcardStudio(sel ? sel.quoteText : '', '', '', '');
                return;
            }
            if (e.target.closest('[data-rs-open-journal]')) {
                e.preventDefault();
                openReadingJournalModal();
                return;
            }

            const editBtn = e.target.closest('[data-rs-edit-hl]');
            if (editBtn) {
                e.preventDefault();
                const id = editBtn.getAttribute('data-rs-edit-hl');
                const found = loadHighlightsList().find((h) => h && h.id === id);
                if (found) openHighlightsModal(null, found);
                return;
            }
            const delBtn = e.target.closest('[data-rs-del-hl]');
            if (delBtn) {
                e.preventDefault();
                const id = delBtn.getAttribute('data-rs-del-hl');
                const next = loadHighlightsList().filter((h) => h && h.id !== id);
                saveHighlightsList(next);
                hydrateCurrentChapterHighlights();
                renderHighlightsDialogList();
                return;
            }
            const quoteHlBtn = e.target.closest('[data-rs-quote-hl]');
            if (quoteHlBtn) {
                e.preventDefault();
                const id = quoteHlBtn.getAttribute('data-rs-quote-hl');
                const found = loadHighlightsList().find((h) => h && h.id === id);
                if (found) {
                    if (hlDialog && hlDialog.open) hlDialog.close();
                    openQuotePostcardStudio(found.quoteText, found.partTitle, found.seriesTitle, '');
                }
                return;
            }
            if (e.target.closest('[data-rs-hl-jump]') && hlDialog && hlDialog.open) {
                hlDialog.close();
            }
            if (e.target.closest('[data-rs-scene-jump]') && sceneDialog && sceneDialog.open) {
                sceneDialog.close();
            }
            if (e.target.closest('[data-rs-journal-jump]') && journalDialog && journalDialog.open) {
                journalDialog.close();
            }

            // Light-dismiss on `<dialog>` backdrop click
            [hlDialog, sceneDialog, quoteDialog, journalDialog].forEach((dlg) => {
                if (dlg && e.target === dlg && dlg.open) dlg.close();
            });
        });
    }
} // end initOceanViewReader()

/**
 * ============================================================================
 * 11. BILINGUAL INLINE `<lang>` TRANSLATION SWAPPER
 * ============================================================================
 * In RaggieSoft novels, multilingual dialogue (`<lang trans="...">`) renders as
 * `<span class="foreign-language" data-original="..." data-translation="...">`
 * with a dotted underline. Readers can either click an individual phrase to flip
 * between original language and English translation, OR set a global default
 * (`'original'` vs `'translated'`) via `window.applyTranslationMode(mode)`.
 */
window.applyTranslationMode = function(mode) {
    const langSpans = document.querySelectorAll('.foreign-language');
    langSpans.forEach(span => {
        const orig = span.getAttribute('data-original');
        const trans = span.getAttribute('data-translation');
        if (!orig || !trans) return;
        
        span.dataset.currentMode = mode;
        span.textContent = (mode === 'translated') ? trans : orig;
    });
};

function initTranslationSwaps() {
    const langSpans = document.querySelectorAll('.foreign-language');
    langSpans.forEach(span => {
        if (span.dataset.swapBound) return;
        span.dataset.swapBound = 'true';
        
        span.style.cursor = 'pointer';
        span.style.textDecoration = 'underline dotted';
        span.style.textUnderlineOffset = '3px';
        
        span.addEventListener('click', (e) => {
            const orig = span.getAttribute('data-original');
            const trans = span.getAttribute('data-translation');
            if (!orig || !trans) return;
            
            if (span.dataset.currentMode === 'original') {
                span.dataset.currentMode = 'translated';
                span.textContent = trans;
            } else {
                span.dataset.currentMode = 'original';
                span.textContent = orig;
            }
        });
    });
    
    try {
        const stored = localStorage.getItem('reader-settings');
        if (stored) {
            const settings = JSON.parse(stored);
            if (settings.translationMode) {
                window.applyTranslationMode(settings.translationMode);
            } else {
                window.applyTranslationMode('original');
            }
        } else {
            window.applyTranslationMode('original');
        }
    } catch(e) {}
}

/**
 * ============================================================================
 * 13. STORY CROSSROADS CAPTURE-PHASE PERSISTENCE & SPA BOOTSTRAPPER
 * ============================================================================
 * 100-Level DOM Event Phase Masterclass — Why `, true` at Line 2153?
 * When a reader clicks a Story Crossroads route button (`<a href="/book/..." data-story-path="route-b">`):
 *   - `stardust-spa.min.js` listens in the BUBBLE phase (`false`) and immediately
 *     fires an HTTP `fetch()` to PHP on the server so PHP renders the chosen branch's TOC & Next Chapter!
 *   - PHP needs the `rs_cx_<bookSlug>` HTTP cookie to ALREADY be set when that `fetch()` arrives!
 *   - By attaching our listener in the CAPTURE phase (`true`), our handler runs TOP-DOWN
 *     *before* `stardust-spa.min.js`'s bubble listener runs, saving both the 1-year
 *     `SameSite=Lax` cookie (`max-age=31536000`) and `localStorage` backup synchronously!
 */
if (!window.oceanViewReaderInitialized) {
    document.addEventListener('click', (e) => {
        const pathTrigger = e.target.closest('[data-story-path]');
        if (pathTrigger) {
            const pathId = (pathTrigger.getAttribute('data-story-path') || '').trim();
            const cxId = (pathTrigger.getAttribute('data-story-crossroads') || '').trim();
            const bookSlug = (pathTrigger.getAttribute('data-story-book') || '').trim().replace(/[^a-z0-9_-]/gi, '_');
            if (bookSlug) {
                const mapCookieKey = 'rs_cx_' + bookSlug;
                const legacyCookieKey = 'rs_path_' + bookSlug;
                const storageKey = 'rs-story-choices-' + bookSlug;
                let choicesMap = {};
                try {
                    const existingCookie = document.cookie.split('; ').find((row) => row.startsWith(mapCookieKey + '='));
                    if (existingCookie) {
                        const parsed = JSON.parse(decodeURIComponent(existingCookie.substring(mapCookieKey.length + 1)));
                        if (parsed && typeof parsed === 'object') choicesMap = parsed;
                    } else {
                        const rawLs = localStorage.getItem(storageKey);
                        if (rawLs) {
                            const parsedLs = JSON.parse(rawLs);
                            if (parsedLs && typeof parsedLs === 'object') choicesMap = parsedLs;
                        }
                    }
                } catch (err) {}

                /* `'reset'` clears either one Crossroads decision (`delete choicesMap[cxId]`)
                 * or all decisions in the novel; `'default'` replaces `choicesMap` completely with the
                 * Original Storyline (`data-story-required-choices`); otherwise merge any ancestor
                 * `data-story-required-choices` (used when jumping directly into a nested sub-branch
                 * from `/<book>/story-map`) and save `choicesMap[cxId] = pathId`. */
                if (pathId === 'reset' || pathId === '') {
                    if (cxId && Object.prototype.hasOwnProperty.call(choicesMap, cxId)) {
                        delete choicesMap[cxId];
                    } else {
                        choicesMap = {};
                    }
                } else if (pathId === 'default') {
                    choicesMap = {};
                    const defChoicesAttr = pathTrigger.getAttribute('data-story-required-choices');
                    if (defChoicesAttr) {
                        try {
                            const parsedDef = JSON.parse(defChoicesAttr);
                            if (parsedDef && typeof parsedDef === 'object') {
                                Object.keys(parsedDef).forEach((dk) => {
                                    if (typeof parsedDef[dk] === 'string' && parsedDef[dk] !== '') {
                                        choicesMap[dk] = parsedDef[dk];
                                    }
                                });
                            }
                        } catch (defErr) {}
                    }
                } else {
                    const reqChoicesAttr = pathTrigger.getAttribute('data-story-required-choices');
                    if (reqChoicesAttr) {
                        try {
                            const parsedReq = JSON.parse(reqChoicesAttr);
                            if (parsedReq && typeof parsedReq === 'object') {
                                Object.keys(parsedReq).forEach((rk) => {
                                    if (typeof parsedReq[rk] === 'string' && parsedReq[rk] !== '') {
                                        choicesMap[rk] = parsedReq[rk];
                                    }
                                });
                            }
                        } catch (reqErr) {}
                    }
                    if (cxId) {
                        choicesMap[cxId] = pathId;
                    }
                }

                if (Object.keys(choicesMap).length === 0) {
                    /* Expire cookies immediately via `max-age=0` when all choices are reset. */
                    document.cookie = mapCookieKey + '=; path=/; max-age=0; SameSite=Lax';
                    document.cookie = legacyCookieKey + '=; path=/; max-age=0; SameSite=Lax';
                    try { localStorage.removeItem(storageKey); } catch (err) {}
                } else {
                    const encodedJson = encodeURIComponent(JSON.stringify(choicesMap));
                    document.cookie = mapCookieKey + '=' + encodedJson + '; path=/; max-age=31536000; SameSite=Lax';
                    try { localStorage.setItem(storageKey, JSON.stringify(choicesMap)); } catch (err) {}
                }
            }
            const openDlg = document.getElementById('rs-story-crossroads-dialog');
            if (openDlg && openDlg.open) {
                openDlg.close();
            }
        }

        /* Open `<dialog id="rs-story-crossroads-dialog">` when clicking "Switch Story Path" */
        const openCxBtn = e.target.closest('[data-open-crossroads-dialog], [data-open-crossroads-if-present]');
        if (openCxBtn) {
            const cxDialog = document.getElementById('rs-story-crossroads-dialog');
            if (cxDialog && typeof cxDialog.showModal === 'function') {
                e.preventDefault();
                e.stopPropagation();
                cxDialog.showModal();
                return;
            }
        }

        /* Close button inside `#rs-story-crossroads-dialog` */
        const closeCxBtn = e.target.closest('#rs-story-crossroads-close');
        if (closeCxBtn) {
            const cxDialog = document.getElementById('rs-story-crossroads-dialog');
            if (cxDialog && cxDialog.open) {
                e.preventDefault();
                cxDialog.close();
            }
        }

        /* Bounding-box backdrop click dismissal for `<dialog id="rs-story-crossroads-dialog">` */
        if (e.target && e.target.id === 'rs-story-crossroads-dialog' && e.target.open) {
            const rect = e.target.getBoundingClientRect();
            const inside = (
                e.clientX >= rect.left &&
                e.clientX <= rect.right &&
                e.clientY >= rect.top &&
                e.clientY <= rect.bottom
            );
            if (!inside) {
                e.target.close();
            }
        }
    }, true);

    /* Multi-Screen `<led>` Destination Sign Cycling & Unrolling (`||` -> `.led-sign-group`):
     * Automatically unrolls all screens side-by-side under `prefers-reduced-motion: reduce`,
     * RaggieSoft Settings "Prefer Gentle Still Transitions" (`data-rs-motion="reduce"`), or
     * "Show All Transit Sign Screens Side by Side" (`data-rs-unroll-signs="true"`).
     */
    let rsWebLedCycleTimer = 0;
    function shouldUnrollDestinationSigns() {
        const root = document.documentElement;
        if (root.getAttribute('data-rs-unroll-signs') === 'true') return true;
        if (root.getAttribute('data-rs-motion') === 'reduce') return true;
        if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return true;
        try {
            const st = JSON.parse(localStorage.getItem('reader-settings') || '{}') || {};
            if (st.unrollDestinationSigns) return true;
        } catch (e) {}
        return false;
    }

    function syncMultiScreenDestinationSigns() {
        if (rsWebLedCycleTimer) {
            clearInterval(rsWebLedCycleTimer);
            rsWebLedCycleTimer = 0;
        }
        const groups = document.querySelectorAll('.led-sign-group[data-led-group]');
        if (!groups.length) return;
        const unroll = shouldUnrollDestinationSigns();
        groups.forEach((grp) => {
            if (unroll) {
                grp.classList.remove('is-cycling');
                grp.removeAttribute('title');
            } else {
                grp.classList.add('is-cycling');
                grp.setAttribute('title', 'Tap to switch destination sign screen');
                if (!grp.dataset.ledBound) {
                    grp.dataset.ledBound = '1';
                    grp.addEventListener('click', () => {
                        if (shouldUnrollDestinationSigns()) return;
                        const screens = grp.querySelectorAll('.led-sign[data-led-screen]');
                        if (screens.length < 2) return;
                        let activeIdx = 0;
                        screens.forEach((sc, idx) => {
                            if (sc.classList.contains('is-active')) activeIdx = idx;
                            sc.classList.remove('is-active');
                        });
                        screens[(activeIdx + 1) % screens.length].classList.add('is-active');
                        grp.dataset.pausedUntil = String(Date.now() + 6400);
                    });
                }
            }
        });
        if (!unroll) {
            rsWebLedCycleTimer = setInterval(() => {
                if (shouldUnrollDestinationSigns()) {
                    syncMultiScreenDestinationSigns();
                    return;
                }
                const now = Date.now();
                document.querySelectorAll('.led-sign-group.is-cycling').forEach((grp) => {
                    if (grp.matches(':hover') || Number(grp.dataset.pausedUntil || 0) > now) return;
                    const screens = grp.querySelectorAll('.led-sign[data-led-screen]');
                    if (screens.length < 2) return;
                    let activeIdx = 0;
                    screens.forEach((sc, idx) => {
                        if (sc.classList.contains('is-active')) activeIdx = idx;
                        sc.classList.remove('is-active');
                    });
                    screens[(activeIdx + 1) % screens.length].classList.add('is-active');
                });
            }, 3200);
        }
    }

    window.applyUnrollDestinationSigns = function(unrollFlag) {
        const flag = Boolean(unrollFlag);
        document.documentElement.setAttribute('data-rs-unroll-signs', flag ? 'true' : 'false');
        syncMultiScreenDestinationSigns();
    };

    try {
        const initSt = JSON.parse(localStorage.getItem('reader-settings') || '{}') || {};
        document.documentElement.setAttribute('data-rs-unroll-signs', initSt.unrollDestinationSigns ? 'true' : 'false');
    } catch (e) {}

    window.addEventListener('rs:preferences-change', (ev) => {
        if (ev && ev.detail && ev.detail.books) {
            window.applyUnrollDestinationSigns(Boolean(ev.detail.books.unrollDestinationSigns));
        }
        syncMultiScreenDestinationSigns();
    });
    if (window.matchMedia) {
        try {
            window.matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', syncMultiScreenDestinationSigns);
        } catch (e) {}
    }

    function hydrateBookUpdatedTocBanner() {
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

        const stripUpdatedParamsFromHistory = () => {
            try {
                const u = new URL(window.location.href);
                if (u.searchParams.has('updated') || u.searchParams.has('from') || u.searchParams.has('prev_title')) {
                    u.searchParams.delete('updated');
                    u.searchParams.delete('from');
                    u.searchParams.delete('prev_title');
                    const cleanUrl = u.pathname + (u.search ? u.search : '') + (u.hash ? u.hash : '');
                    window.history.replaceState({}, '', cleanUrl);
                }
            } catch (_e) {}
        };

        if (dismissBtn && !dismissBtn.dataset.boundDismiss) {
            dismissBtn.dataset.boundDismiss = '1';
            dismissBtn.addEventListener('click', () => {
                banner.style.display = 'none';
                stripUpdatedParamsFromHistory();
            });
        }

        // If the server only saw the redirected URL (`?updated=1&from=...`), check localStorage
        // (`rs-reading-progress` and `rs-bookmarks`) so we can upgrade Option 1 fallback -> Option 3
        // with the reader's exact saved chapter title and match its relocated TOC link!
        let savedTitle = '';
        try {
            const progMap = JSON.parse(localStorage.getItem('rs-reading-progress') || '{}') || {};
            const entry = progMap[slug];
            if (entry && entry.title && (!fromPath || entry.url === fromPath || !hasServerTitle)) {
                savedTitle = String(entry.title).trim();
            }
            if (!savedTitle && fromPath) {
                const bms = JSON.parse(localStorage.getItem('rs-bookmarks') || '[]') || [];
                const hitBm = bms.find((b) => b && (b.url === fromPath || b.series === slug));
                if (hitBm && hitBm.title) savedTitle = String(hitBm.title).trim();
            }
        } catch (_e) {}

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
                const tocLinks = Array.from(document.querySelectorAll('.book-page a[href^="/' + slug + '/"]'));
                const matchedAnchor = tocLinks.find((a) => {
                    if (a === relocLink) return false;
                    const href = a.getAttribute('href') || '';
                    if (!href || href.endsWith('/toc') || href.includes('?')) return false;
                    const titleSpan = a.querySelector('span');
                    const candidateText = titleSpan ? titleSpan.textContent : a.textContent;
                    return normKey(candidateText) === wanted;
                });
                if (matchedAnchor) {
                    const cleanLabel = (matchedAnchor.querySelector('span') ? matchedAnchor.querySelector('span').textContent : matchedAnchor.textContent || '').trim();
                    relocLink.setAttribute('href', matchedAnchor.getAttribute('href'));
                    relocLabel.textContent = `Go to “${cleanLabel || savedTitle}”`;
                    relocWrap.style.display = 'flex';
                }
            }
        }
    }

    /* Run `initOceanViewReader()` on initial load AND after every `stardust:loaded` SPA swap! */
    const bootReaderAndSigns = () => {
        initOceanViewReader();
        syncMultiScreenDestinationSigns();
        hydrateBookUpdatedTocBanner();
    };
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', bootReaderAndSigns);
    } else {
        bootReaderAndSigns();
    }
    document.addEventListener('stardust:loaded', bootReaderAndSigns);
    window.oceanViewReaderInitialized = true;
}
