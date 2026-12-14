/**
 * @license MIT
 * ============================================================================
 * READ-ALONG TEACHING OVERVIEW: books-ui-i18n.js
 * Hosted at: https://assets.raggiesoft.com/raggiesoft-books/js/books-ui-i18n.js
 * Desktop Lockstep: desktop-apps/book-reader/WebApp/books-ui-i18n.js
 * ============================================================================
 * WHAT THIS FILE IS (PLAIN-ENGLISH GUIDE FOR 100-LEVEL DEVELOPERS):
 *   Lightweight `en-US` UI Chrome Language Helper shared in 1:1 lockstep between
 *   `https://books.raggiesoft.com` (RaggieSoft Book Reader Web & PWA) and
 *   `desktop-apps/book-reader/WebApp/` (Windows WebView2 offline app).
 *
 *   IMPORTANT GUARDRAIL — IN-STORY CHARACTER DIALOGUE IS UNTOUCHED:
 *     While application UI menus and toolbars operate cleanly in `en-US`, all
 *     authored in-story character dialogue (Canadian French `fr-CA`, Spanish,
 *     Valdauràn, Japanese, etc.) and `reader.js`'s inline foreign-phrase gloss
 *     toggle (`books.translationMode` / `.foreign-language`) remain 100% active!
 * ============================================================================
 */
(function () {
  'use strict';

  function enforceEnglishBooksChrome() {
    try {
      if (document && document.documentElement) {
        document.documentElement.setAttribute('lang', 'en-US');
        document.documentElement.setAttribute('data-site-locale', 'en-us');
        document.documentElement.removeAttribute('translate');
        document.documentElement.classList.remove('notranslate');
      }
      localStorage.removeItem('rs_valdaura_locale');
      document.cookie =
        'rs_valdaura_locale=; Path=/; Max-Age=0; expires=Thu, 01 Jan 1970 00:00:00 GMT';
      document.cookie =
        'rs_valdaura_locale=; Domain=.raggiesoft.com; Path=/; Max-Age=0; expires=Thu, 01 Jan 1970 00:00:00 GMT; Secure';
    } catch (_e) {}
  }

  enforceEnglishBooksChrome();

  window.RaggieSoftBooksUiI18n = {
    apply: enforceEnglishBooksChrome,
    getLocale: function () {
      return 'en-us';
    }
  };
})();
