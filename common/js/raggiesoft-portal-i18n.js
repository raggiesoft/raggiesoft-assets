/**
 * @license MIT
 * ============================================================================
 * READ-ALONG TEACHING GUIDE (100-LEVEL COURSE EDITION)
 * ============================================================================
 * File: /common/js/raggiesoft-portal-i18n.js
 * Role: Shared `en-US` Document Language & Legacy Cookie Cleanup Helper
 * Hosted At: https://assets.raggiesoft.com/common/js/raggiesoft-portal-i18n.js
 *
 * WHAT THIS FILE DOES (PLAIN-ENGLISH OVERVIEW):
 *   Under the RaggieSoft Network `en-US` Language Standard (`GEMINI.md` &
 *   `llms/llms-stardust-engine-cms.txt` §12C), every RaggieSoft website except
 *   the two *Keys to Pieralta* worldbuilding portals (`valdaura.raggiesoft.com`
 *   and `pieralta.raggiesoft.com`) operates strictly in English (US).
 *
 *   When loaded on `raggiesoft.com` or companion `*.raggiesoft.com` portals,
 *   this lightweight script stamps `<html lang="en-US">`, removes any stale
 *   `notranslate` classes left over from retired cross-subdomain cookies, and
 *   expires any legacy `rs_valdaura_locale` cookie with zero DOM-walking cost.
 * ============================================================================
 */
(function () {
  'use strict';

  var host = '';
  try {
    host = String((window.location && window.location.hostname) || '')
      .toLowerCase()
      .replace(/^www\./, '');
  } catch (_eHost) {}

  // Never interfere with the host-scoped `en-US` <-> `Valdauràn` toggle on Valdaura & Pieralta
  if (host === 'valdaura.raggiesoft.com' || host === 'pieralta.raggiesoft.com') {
    return;
  }

  function enforceEnglishPortalState() {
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
      if (host === 'raggiesoft.com' || host.slice(-15) === '.raggiesoft.com') {
        document.cookie =
          'rs_valdaura_locale=; Domain=.raggiesoft.com; Path=/; Max-Age=0; expires=Thu, 01 Jan 1970 00:00:00 GMT; Secure';
      }
    } catch (_eClean) {}
  }

  enforceEnglishPortalState();

  window.RaggieSoftPortalI18n = {
    apply: enforceEnglishPortalState,
    getLocale: function () {
      return 'en-us';
    }
  };
})();
