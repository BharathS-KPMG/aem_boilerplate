/*
 * Prefills the lead forms with the logged-in user's Keycloak details.
 * Based on getLoginUserDetails in the AEM site's cc.js.
 *
 * THE COOKIE
 *   All lead forms prefill from the CCFormFields cookie (kept 30 days):
 *     name | email | mobile | pincode | city | login mark
 *   - name, email, mobile, pincode: saved by every lead form on submit
 *   - city: saved only by the colour-quiz form
 *   - login mark: saved only by this file (see "How we know" below)
 *
 * WHAT THIS FILE DOES
 *   When a logged-in user opens a page, header.js calls syncLoginFormFields(). It reads the
 *   user's Keycloak profile (profile.userProfile.json) and saves their name, email and mobile
 *   into the cookie, so every form shows them.
 *
 * WHICH DETAILS WIN
 *   1. Details the user submitted in a form always win over the Keycloak profile:
 *      - cookie has name, email and mobile from a submit -> left as is (profile not even read)
 *      - cookie has only some of them -> only the empty ones are filled from the profile
 *   2. Details that came from Keycloak are replaced by the latest profile
 *      (e.g. the user changed their profile, or a different user logged in).
 *
 * HOW WE KNOW THE DETAILS CAME FROM KEYCLOAK
 *   When this file saves the cookie, it adds the login mark: a short hash of name|email|mobile.
 *   If the mark still matches, the details are Keycloak's. A form submit saves the cookie
 *   without the mark, so after any submit the details count as submitted.
 *
 * NOTES
 *   - Pincode and city are never changed here.
 *   - The profile is read once per browser session per user (sessionStorage flag).
 *   - Forms already on the page are told about a change by the `ccformfields:update` window
 *     event, detail { previous, current }: [name, email, mobile] before and after.
 *     form-submit-common.js and hero-form.js listen to it.
 */
import { BETA_DOMAIN, PROD_DOMAIN, isProdDomain } from './environment.js';

const COOKIE = 'CCFormFields';
const COOKIE_DAYS = 30;
// the cookie's value marking the profile's details: name|email|mobile|pincode|city|mark
const MARK = 5;
const PROFILE_PATH = '/apcolourcatalogue/keycloak/profile.userProfile.json';
// the user whose profile is in the cookie, this session
const SYNCED_KEY = 'ccFormFieldsProfile';

function readCookie() {
  const entry = document.cookie.split(';').map((c) => c.trim())
    .find((c) => c.startsWith(`${COOKIE}=`));
  return entry ? entry.slice(COOKIE.length + 1) : '';
}

function readSynced() {
  try {
    return sessionStorage.getItem(SYNCED_KEY);
  } catch (e) {
    return null;
  }
}

function writeSynced(userId) {
  try {
    sessionStorage.setItem(SYNCED_KEY, userId);
  } catch (e) {
    // storage unavailable: the profile is read on each page
  }
}

// "|" separates the cookie's values and ";" would end the cookie
const clean = (value) => String(value || '').replace(/[|;\r\n]+/g, ' ').replace(/\s+/g, ' ').trim();

// the profile's number may carry the country code: its last 10 digits (extractValidMobileNumber)
const tenDigits = (value) => (String(value || '').replace(/\D/g, '').match(/\d{10}$/) || [''])[0];

// some forms write an unset value as "undefined"
const filled = (value) => Boolean(value) && value !== 'undefined';

// the mark of a name, email and mobile number
const hash = (values) => [...values.join('|')]
  .reduce((h, c) => (h * 31 + c.codePointAt(0)) % 2147483647, 7).toString(36);

/** the visitor's profile; null when it can't be read */
async function fetchProfile() {
  // the site's services: relative on its own domains, else on the env's site (prod or beta)
  const host = window.location.hostname.toLowerCase();
  const own = host === 'asianpaints.com' || host.endsWith('.asianpaints.com');
  const site = own ? '' : `https://${isProdDomain() ? PROD_DOMAIN : BETA_DOMAIN}`;
  try {
    const response = await fetch(`${site}${PROFILE_PATH}?_=${Date.now()}`, { credentials: 'include' });
    return response.ok ? await response.json() : null;
  } catch (e) {
    return null;
  }
}

/**
 * Writes the signed-in visitor's name, email and mobile number into the CCFormFields cookie,
 * where it has none the visitor submitted.
 * @param {object} [user]
 * @param {string} [user.userId] the Keycloak subject: the profile is read once a session per user
 * @param {object} [user.claims] the parsed ID (or access) token: the name and email when the
 *   profile has none
 */
export default async function syncLoginFormFields({ userId = '', claims = {} } = {}) {
  if (userId && readSynced() === userId && readCookie()) return;

  const previous = readCookie().split('|');
  while (previous.length < 4) previous.push('');
  const fromLogin = previous[MARK] === hash(previous.slice(0, 3));
  // submitted name, email and mobile: the forms prefill them, not the profile's
  if (!fromLogin && previous.slice(0, 3).every(filled)) return;

  const profile = await fetchProfile();
  const name = clean([profile?.firstName, profile?.lastName].map(clean).filter(Boolean).join(' ')
    || claims?.name
    || [claims?.given_name, claims?.family_name].filter(Boolean).join(' '));
  const email = clean(profile?.email || claims?.email);
  const mobile = tenDigits(profile?.attributes?.mobileNumber?.[0]);
  // not read (or not signed in on the services' side): tried again on the next page
  if (userId && (profile?.email || profile?.firstName)) writeSynced(userId);

  // the profile's earlier details are replaced, submitted ones only filled in where missing
  const login = [name, email, mobile];
  const next = previous.slice(0, MARK);
  login.forEach((value, i) => {
    if (value && (fromLogin || !filled(previous[i]))) next[i] = value;
  });
  // all the profile's (no submitted one kept): marked, so they are replaced next time
  if (fromLogin || next.slice(0, 3).every((value, i) => value === login[i] || !filled(value))) {
    while (next.length < MARK) next.push('');
    next[MARK] = hash(next.slice(0, 3));
  }
  if (next.join('|') === previous.join('|')) return;

  const expires = new Date(Date.now() + COOKIE_DAYS * 24 * 60 * 60 * 1000).toUTCString();
  document.cookie = `${COOKIE}=${next.join('|')};expires=${expires};path=/`;
  if (next.slice(0, 3).join('|') === previous.slice(0, 3).join('|')) return;
  window.dispatchEvent(new CustomEvent('ccformfields:update', {
    detail: { previous: previous.slice(0, 3), current: next.slice(0, 3) },
  }));
}
