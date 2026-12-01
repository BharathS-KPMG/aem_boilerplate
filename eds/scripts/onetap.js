/*
 * onetap.js — Google One Tap sign-in for a page that uses keycloak-js (email-only: no mobile step).
 *
 * Usage (after keycloak.init resolves with authenticated === false):
 *   OneTap.start(keycloak, { googleClientId: "xxxx.apps.googleusercontent.com" });
 * Before keycloak.logout():
 *   OneTap.beforeLogout();
 *
 * Flow:
 *   1. User picks a Google account in One Tap.
 *   2. Full-page form POST to Keycloak's authorization endpoint with google_credential added.
 *      Keycloak signs in, links or creates the user, sets the SSO cookies and redirects back with a
 *      code that keycloak.init() accepts (keycloak.createLoginUrl() made the state, nonce and PKCE).
 *   If One Tap can't be used (email already on another account, expired Google token), Keycloak shows
 *   its normal mobile sign-in page with a note instead.
 *
 * Only the One Tap prompt is shown on the site; users who dismiss it use the Login button.
 */
(function () {
  "use strict";

  var DEFAULTS = {
    googleClientId: "388371933512-ap7mijitousgoo1urnkds8iss222o2gi.apps.googleusercontent.com",
    autoSelect: false,     // true would silently sign users back in after they log out in another app
    redirectUri: null,     // default: this page (same as keycloak.login())
    log: function () {},   // optional logger, e.g. your logToTextarea
  };

  var opts = null;
  var keycloak = null;
  var root = null;

  var S = {
    credential: null, // Google ID token, memory only
    authUrl: null,
    authParams: null,
    lastFocus: null,
  };

  /* ------------------------------------------------------------------ public */

  function start(kc, options) {
    keycloak = kc;
    opts = Object.assign({}, DEFAULTS, options || {});
    if (!opts.googleClientId) return Promise.reject(new Error("OneTap: googleClientId is required"));

    ensureOverlay();
    return ensureGoogle()
      .then(prepareAuthRequest)
      .then(function () {
        google.accounts.id.initialize({
          client_id: opts.googleClientId,
          nonce: S.authParams.nonce, // same nonce keycloak-js put in the auth request
          callback: onCredential,
          auto_select: !!opts.autoSelect,
          use_fedcm_for_prompt: true,
          itp_support: true,
          cancel_on_tap_outside: false,
          context: "signin",
        });
        google.accounts.id.prompt();
        opts.log("One Tap: prompt shown");
      });
  }

  /** Call right before keycloak.logout(), so Google doesn't sign the user straight back in. */
  function beforeLogout() {
    try {
      if (window.google && google.accounts && google.accounts.id) {
        google.accounts.id.disableAutoSelect();
        google.accounts.id.cancel();
      }
    } catch (e) { /* logout anyway */ }
  }

  /** Hide One Tap (prompt and overlay): user chose Login, or is now signed in. */
  function cancel() {
    try { if (window.google && google.accounts && google.accounts.id) google.accounts.id.cancel(); } catch (e) { }
    if (root && !root.hidden) closeOverlay();
  }

  window.OneTap = { start: start, beforeLogout: beforeLogout, cancel: cancel };

  /* ----------------------------------------------------------- keycloak-js */

  function prepareAuthRequest() {
    var redirectUri = opts.redirectUri || location.href.split("#")[0];
    // keycloak-js 22 returns a string, 26 returns a Promise; Promise.resolve handles both
    return Promise.resolve(keycloak.createLoginUrl({ redirectUri: redirectUri })).then(function (href) {
      var url = new URL(href);
      S.authUrl = url.origin + url.pathname;
      S.authParams = {};
      url.searchParams.forEach(function (v, k) { S.authParams[k] = v; });
      if (!S.authParams.nonce) throw new Error("OneTap: keycloak-js did not add a nonce (useNonce must stay true)");
    });
  }

  /* ------------------------------------------------- Google account chosen */

  function onCredential(response) {
    S.credential = response.credential;
    showProfile(decodeJwt(S.credential));
    openOverlay();
    opts.log("One Tap: Google account selected, signing in");
    var params = Object.assign({}, S.authParams, { google_credential: S.credential });
    // Keycloak sets the SSO cookies and redirects back here; keycloak.init() exchanges the code
    topLevelPost(S.authUrl, params);
  }

  /** Full-page POST (not fetch): Keycloak's cookies must be set first-party and the redirect followed. */
  function topLevelPost(url, params) {
    var form = document.createElement("form");
    form.method = "POST";
    form.action = url;
    form.style.display = "none";
    Object.keys(params).forEach(function (name) {
      var input = document.createElement("input");
      input.type = "hidden";
      input.name = name;
      input.value = params[name];
      form.appendChild(input);
    });
    document.body.appendChild(form);
    form.submit();
  }

  /* --------------------------------------------------------------- overlay */

  var TEMPLATE = [
    '<div class="ot-dialog" role="dialog" aria-modal="true" aria-labelledby="ot-busy-title">',
    '  <div class="ot-handle" aria-hidden="true"></div>',
    '  <div class="ot-head" id="ot-head" hidden>',
    '    <div class="ot-avatar" id="ot-avatar" aria-hidden="true"></div>',
    '    <div class="ot-who"><div class="ot-name" id="ot-name"></div><div class="ot-email" id="ot-email"></div></div>',
    '  </div>',
    '  <section class="ot-center">',
    '    <div class="ot-spinner" aria-hidden="true"></div>',
    '    <h2 id="ot-busy-title" role="status">Signing you in…</h2>',
    '  </section>',
    '</div>',
  ].join("\n");

  function ensureOverlay() {
    if (root) return;
    root = document.createElement("div");
    root.className = "ot-backdrop";
    root.id = "ot";
    root.hidden = true;
    root.innerHTML = TEMPLATE;
    document.body.appendChild(root);
  }

  function openOverlay() {
    S.lastFocus = document.activeElement;
    root.hidden = false;
    requestAnimationFrame(function () { root.classList.add("is-open"); });
    document.body.style.overflow = "hidden";
  }

  /** Also restores the page if the browser comes back to it (back button after leaving for Keycloak). */
  function closeOverlay() {
    root.classList.remove("is-open");
    setTimeout(function () {
      root.hidden = true;
      document.body.style.overflow = "";
      if (S.lastFocus && S.lastFocus.focus) S.lastFocus.focus();
    }, 220);
  }

  // Back/forward cache: if the user returns with the back button, don't leave the overlay stuck on screen
  window.addEventListener("pageshow", function (ev) {
    if (ev.persisted && root && !root.hidden) closeOverlay();
  });

  /** Header with the chosen Google account. Display only: the server verifies the token. */
  function showProfile(claims) {
    $("ot-head").hidden = false;
    $("ot-name").textContent = claims.name || claims.email || "";
    $("ot-email").textContent = claims.email || "";
    var avatar = $("ot-avatar");
    var letter = (claims.given_name || claims.name || claims.email || "?").trim().charAt(0).toUpperCase();
    avatar.textContent = "";
    if (claims.picture) {
      var img = document.createElement("img");
      img.src = claims.picture;
      img.alt = "";
      img.referrerPolicy = "no-referrer";
      img.className = "ot-avatar";
      img.onerror = function () { img.remove(); avatar.textContent = letter; };
      avatar.appendChild(img);
    } else {
      avatar.textContent = letter;
    }
  }

  /* --------------------------------------------------------------- helpers */

  function $(id) { return document.getElementById(id); }

  function ensureGoogle() {
    if (window.google && google.accounts && google.accounts.id) return Promise.resolve();
    if (!document.querySelector('script[src*="accounts.google.com/gsi/client"]')) {
      var s = document.createElement("script");
      s.src = "https://accounts.google.com/gsi/client";
      s.async = true;
      document.head.appendChild(s);
    }
    return new Promise(function (resolve, reject) {
      var t0 = Date.now();
      (function check() {
        if (window.google && google.accounts && google.accounts.id) return resolve();
        if (Date.now() - t0 > 10000) return reject(new Error("Google sign-in script did not load"));
        setTimeout(check, 100);
      })();
    });
  }

  function decodeJwt(jwt) {
    try {
      var part = jwt.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
      var bin = atob(part);
      var bytes = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return JSON.parse(new TextDecoder().decode(bytes));
    } catch (e) {
      return {};
    }
  }
})();
