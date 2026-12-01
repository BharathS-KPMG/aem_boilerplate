/* =============================================================
 * page-insights — API calls
 *
 * Every network request of the Page Insights panel is in this
 * file. The other files call these functions and only draw the
 * results; they never call fetch() themselves.
 *
 *   1. Page URL helpers    which page the APIs report on
 *   2. PageSpeed Insights  Performance + Accessibility (Google)
 *   3. Page Analytics      Adobe Analytics numbers (AEM servlet)
 *   4. SEO Insights        search numbers per month (AEM servlet)
 *
 * Each request takes an optional AbortSignal ({ signal }) so it can
 * be cancelled, e.g. when the user signs out while it is running.
 * ============================================================= */

import { BETA_DOMAIN, PROD_DOMAIN } from '../../scripts/environment.js';
import { getIdToken } from './page-insights-auth.js';

/* ------------------------------------------------------------------
 * START: Page URL helpers
 * ------------------------------------------------------------------ */

/**
 * Where the AEM servlets (analytics + SEO) are called.
 * On asianpaints.com hosts they are on the same origin as the page.
 * Everywhere else (localhost, *.aem.page) the beta site is used.
 */
function getAemOrigin() {
  const { hostname, origin } = window.location;
  if (hostname === 'asianpaints.com' || hostname.endsWith('.asianpaints.com')) return origin;
  return `https://${BETA_DOMAIN}`;
}

/**
 * The live (www) URL of the current page, without query or hash.
 * PageSpeed and Analytics report on the live site, so:
 *   beta.asianpaints.com/x  →  https://www.asianpaints.com/x
 *   localhost               →  https://www.asianpaints.com/ (home page, for testing)
 *   any other host          →  the page URL as it is
 */
function getPageUrlForApis() {
  const {
    protocol, host, hostname, pathname,
  } = window.location;
  if (hostname === 'localhost' || hostname === '127.0.0.1') return `https://${PROD_DOMAIN}/`;
  if (hostname === BETA_DOMAIN) return `https://${PROD_DOMAIN}${pathname}`;
  return `${protocol}//${host}${pathname}`;
}

/**
 * The page URL in the format the SEO data is stored under:
 *   https://www.asianpaints.com/<path>.html
 *   https://www.asianpaints.com/ for the home page
 * AEM paths (/content/ap/en/home/...) are shortened to the public path.
 */
function getPageUrlForSeo() {
  const AEM_HOME = '/content/ap/en/home';
  let path = window.location.pathname.replace(/\.html$/, '');

  if (path === AEM_HOME || path === `${AEM_HOME}/`) {
    path = '/';
  } else if (path.startsWith(`${AEM_HOME}/`)) {
    path = `/${path.slice(AEM_HOME.length + 1)}`;
  }
  path = path.replace(/\/+/g, '/');
  if (path !== '/' && path.endsWith('/')) path = path.slice(0, -1);

  return path === '/' ? `https://${PROD_DOMAIN}/` : `https://${PROD_DOMAIN}${path}.html`;
}

/* ------------------------------------------------------------------
 * END: Page URL helpers
 * ------------------------------------------------------------------ */

/* ------------------------------------------------------------------
 * START: Google PageSpeed Insights API
 *
 * GET https://www.googleapis.com/pagespeedonline/v5/runPagespeed
 *       ?url=<page>&key=<api key>&strategy=desktop|mobile
 *       &category=performance&category=accessibility
 *
 * Called twice at the same time (desktop and mobile). Each call takes
 * about 30-60 seconds, because Google runs Lighthouse on the page.
 * ------------------------------------------------------------------ */

const PAGESPEED_ENDPOINT = 'https://www.googleapis.com/pagespeedonline/v5/runPagespeed';

/* Google Cloud API key for PageSpeed Insights. Anyone can read it in the
 * browser, so keep it restricted to the site's domains (HTTP referrers)
 * in Google Cloud Console. */
const PAGESPEED_API_KEY = 'AIzaSyD31yT3THtijQzY69N3Jb5x0CEZH4ITGpE';

/* Failed accessibility checks listed first, because they affect users most. */
const IMPACTFUL_AUDITS = [
  'color-contrast',
  'image-alt',
  'label',
  'focusable-controls',
  'duplicate-id',
  'aria-allowed-attr',
  'aria-label',
];

/**
 * Keeps only what the panel shows from one PageSpeed reply.
 * @returns {{
 *   performanceScore: number,     0-100
 *   accessibilityScore: number,   0-100
 *   lcp: number, fcp: number, speedIndex: number, inp: number,   milliseconds
 *   cls: number,                  layout shift score
 *   accessibilityAudits: Object<string, {title, description, score, details}>
 * }}
 */
function mapPageSpeedResult(json) {
  const { lighthouseResult, loadingExperience } = json;
  const { audits, categories } = lighthouseResult;
  const numeric = (id) => audits[id]?.numericValue || 0;

  /* INP needs a real click, so the lab test often has no value.
   * Then the value from real Chrome users (field data) is used. */
  const labInp = numeric('interaction-to-next-paint');
  const fieldInp = loadingExperience?.metrics?.INTERACTION_TO_NEXT_PAINT?.percentile || 0;

  /* Every failed accessibility check, the most impactful ones first. */
  const failed = categories.accessibility.auditRefs
    .map((ref) => audits[ref.id])
    .filter((audit) => audit && audit.score === 0);
  const isImpactful = (audit) => IMPACTFUL_AUDITS.includes(audit.id);
  const ordered = [
    ...failed.filter(isImpactful),
    ...failed.filter((audit) => !isImpactful(audit)),
  ];
  const accessibilityAudits = Object.fromEntries(ordered.map((audit) => [audit.id, {
    title: audit.title,
    description: audit.description,
    score: audit.score,
    details: audit.details || null,
  }]));

  return {
    performanceScore: Math.round(categories.performance.score * 100),
    accessibilityScore: Math.round(categories.accessibility.score * 100),
    lcp: numeric('largest-contentful-paint'),
    fcp: numeric('first-contentful-paint'),
    speedIndex: numeric('speed-index'),
    inp: labInp > 0 ? labInp : fieldInp,
    cls: numeric('cumulative-layout-shift'),
    accessibilityAudits,
  };
}

/** One PageSpeed run for 'desktop' or 'mobile'. */
async function runPageSpeed(strategy, signal) {
  const url = new URL(PAGESPEED_ENDPOINT);
  url.searchParams.set('url', getPageUrlForApis());
  url.searchParams.set('key', PAGESPEED_API_KEY);
  url.searchParams.set('strategy', strategy);
  url.searchParams.append('category', 'performance');
  url.searchParams.append('category', 'accessibility');

  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(`PageSpeed (${strategy}) failed: ${response.status}`);
  return mapPageSpeedResult(await response.json());
}

/**
 * Runs PageSpeed for desktop and mobile.
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<{ desktop: object, mobile: object }>} see mapPageSpeedResult
 * @throws when either run fails
 */
export async function fetchPageSpeedReport({ signal } = {}) {
  const [desktop, mobile] = await Promise.all([
    runPageSpeed('desktop', signal),
    runPageSpeed('mobile', signal),
  ]);
  return { desktop, mobile };
}

/* ------------------------------------------------------------------
 * END: Google PageSpeed Insights API
 * ------------------------------------------------------------------ */

/* ------------------------------------------------------------------
 * START: Page Analytics API (Adobe Analytics, through an AEM servlet)
 *
 * GET <AEM origin>/bin/analytics/page-insights
 *       ?start=YYYY-MM-DD&end=YYYY-MM-DD&isCampaignPdf=false
 *       &isCampaign=true|false&isOrganic=true|false&pageUrl=<page>
 * Header: Authorization: Bearer <Keycloak ID token>
 *   The servlet checks this token. Without it the reply is
 *   { code: 'MISSING_TOKEN' }.
 *
 * Reply: { pageAnalyticsMetrics: { ... } } with these fields:
 *   Visits, Visitors                total and unique visits
 *   bounceRate, conversionRate      percent
 *   avgTimePerVisitSeconds          seconds
 *   formStartCount, event9          form starts, form submits
 *   faqClicked, campaignFaqClicked  FAQ clicks (site-wide / campaign FAQ)
 *   videoPlayed, downloadClick      video plays, PDF downloads
 *   mobileVisits, nonMobileVisits   visits per device type
 * ------------------------------------------------------------------ */

const ANALYTICS_PATH = '/bin/analytics/page-insights';

/**
 * Analytics numbers for the current page and date range.
 * @param {object} options
 * @param {string} options.startDate first day, YYYY-MM-DD
 * @param {string} options.endDate last day, YYYY-MM-DD
 * @param {boolean} options.isOrganic true = only visits from search engines
 * @param {AbortSignal} [options.signal]
 * @returns {Promise<object>} pageAnalyticsMetrics (fields listed above)
 */
export async function fetchAnalyticsReport({
  startDate, endDate, isOrganic, signal,
}) {
  const pageUrl = getPageUrlForApis();
  const url = new URL(ANALYTICS_PATH, getAemOrigin());
  url.searchParams.set('start', startDate);
  url.searchParams.set('end', endDate);
  url.searchParams.set('isCampaignPdf', 'false');
  // Campaign pages have "-campaign-" in their URL.
  url.searchParams.set('isCampaign', String(pageUrl.includes('-campaign-')));
  url.searchParams.set('isOrganic', String(Boolean(isOrganic)));
  url.searchParams.set('pageUrl', pageUrl);

  const headers = { Accept: 'application/json' };
  const idToken = getIdToken();
  if (idToken) headers.Authorization = `Bearer ${idToken}`;

  const response = await fetch(url, { headers, credentials: 'include', signal });
  if (!response.ok) throw new Error(`Analytics API failed: ${response.status}`);
  const data = await response.json();
  return data.pageAnalyticsMetrics || {};
}

/* ------------------------------------------------------------------
 * END: Page Analytics API
 * ------------------------------------------------------------------ */

/* ------------------------------------------------------------------
 * START: SEO Insights API (search data, through an AEM servlet)
 *
 * GET <AEM origin>/apcolourcatalogue/seo_details.json
 *       ?pagePath=<page>&version=<Month-YYYY>
 *   pagePath  https://www.asianpaints.com/<path>.html
 *   version   month name and year, e.g. "October-2026"
 *
 * Reply: { data: [ row ] }, or { data: [] } when there is no data.
 * Fields in the row: Impressions, Clicks, CTR, Average Position.
 * Each value is "current|previous|change", for example:
 *   "1,742|1,740|+0.1%"   this month, last month, change
 *   "1,742|NA|NEW"        first month with data
 * Older replies have just the number ("1,742").
 * ------------------------------------------------------------------ */

const SEO_PATH = '/apcolourcatalogue/seo_details.json';

/**
 * SEO rows for the current page and one month.
 * @param {object} options
 * @param {string} options.version month to load, "MMMM-YYYY" e.g. "October-2026"
 * @param {AbortSignal} [options.signal]
 * @returns {Promise<object[]>} the rows (empty when there is no data)
 */
export async function fetchSeoMonth({ version, signal }) {
  const url = new URL(SEO_PATH, getAemOrigin());
  url.searchParams.set('pagePath', getPageUrlForSeo());
  url.searchParams.set('version', version);

  const response = await fetch(url, { headers: { Accept: 'application/json' }, signal });
  if (!response.ok) throw new Error(`SEO API failed: ${response.status}`);
  const json = await response.json();
  return Array.isArray(json?.data) ? json.data : [];
}

/* ------------------------------------------------------------------
 * END: SEO Insights API
 * ------------------------------------------------------------------ */
