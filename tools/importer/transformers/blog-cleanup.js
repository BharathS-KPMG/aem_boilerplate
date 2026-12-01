/* eslint-disable */
/* global WebImporter */
/**
 * Cleanup for the blog article pages (asianpaints.com/blogs/<slug>.html).
 *
 * beforeTransform (before the parsers run, so block matching is not disturbed):
 *   - removes site chrome and widgets: header, footer, splash popup, page-insights overlay,
 *     OneTrust cookie banner, live chat, lead/OTP forms (ccforms, "Call us for Painting
 *     Services" exit popup), like/dislike, share tool, related blogs, modals, scripts/styles.
 *   - drops empty paragraphs (the &nbsp; <p> after every H2) and read-more placeholders.
 *   - makes sure the right rail (promo, popular this week) comes after the left column
 *     (article + FAQ), since EDS has no sidebar.
 *   The kept containers (.bannercarousel, .profileinfo, .tableofcontent, .rte.text,
 *   .twovariantscolumn, .textOverImageWrap__parent, .popular-this-week) stay in place so the
 *   template's block and section selectors still match.
 *
 * afterTransform (after the parsers):
 *   - rewrites internal links /content/ap/en/home/x/y.html (relative or on
 *     beta./www.asianpaints.com) to /x/y and strips target/rel.
 *   - removes leftover empty wrappers and tracking attributes. HTML comments are kept.
 */

const REMOVE_BEFORE = [
  // global header / footer
  '.headerUnification',
  '.footerUnification',
  'header',
  'footer',
  'footer.footer-container',
  // pop-ups, overlays, widgets
  '.fullwidthpopup',
  '#splash-popup',
  '.splash-modal-container',
  '.pageInsights',
  '#metricsSidebar',
  '.daterangepicker',
  '.modal-backdrop',
  '[id^="onetrust-"]',
  '#onetrust-consent-sdk',
  '.embeddedServiceHelpButton',
  '.chatboxScript',
  '#fb-root',
  '.unbxdScript',
  '#apLeadFormStateConfig',
  '.checkoutloading',
  // article chrome
  '.likedislike',
  '.sharetool',
  '#investorVideoModal',
  '.relatedblogs',
  // lead / OTP forms ("Call us for Painting Services", "Need help with your painting needs?")
  '.ccforms',
  '#otpValidatePopup',
  '#exitPopupmodal',
  // read-more placeholders inside every .rte.text
  'p.read-more-less',
  // non-content
  'script',
  'style',
  'noscript',
  'link',
  'iframe',
  'input',
];

const TRACKING_ATTRS = [
  'data-track', 'data-tracking', 'data-analytics', 'data-gtm', 'onclick',
  'data-sly-test', 'data-cmp-data-layer', 'data-link-name',
];

function isEmptyParagraph(p) {
  if (p.querySelector('img, picture, video, iframe, a[href]')) return false;
  return p.textContent.replace(/ /g, ' ').trim() === '';
}

function isEmptyWrapper(el) {
  if (el.querySelector('img, picture, video, iframe, hr, table, a[href]')) return false;
  return el.textContent.replace(/ /g, ' ').trim() === '';
}

/** /content/ap/en/home/x/y.html (optionally on beta./www.asianpaints.com) -> /x/y */
function rewriteHref(href) {
  if (!href) return href;
  const m = href.match(/^(?:https?:\/\/(?:beta\.|www\.)?asianpaints\.com)?\/content\/ap\/en\/home(\/[^?#]*?)?(?:\.html)?([?#].*)?$/i);
  if (m) {
    const path = m[1] || '/';
    return `${path}${m[2] || ''}`;
  }
  // links on the beta host (the migration source) are internal too: https://beta.asianpaints.com/x.html -> /x
  const b = href.match(/^https?:\/\/beta\.asianpaints\.com(\/[^?#]*?)?(?:\.html)?([?#].*)?$/i);
  if (b) return `${b[1] || '/'}${b[2] || ''}`;
  return href;
}

export default function transform(hookName, element, payload) {
  const { document } = payload;

  if (hookName === 'beforeTransform') {
    WebImporter.DOMUtils.remove(element, REMOVE_BEFORE);

    // empty paragraphs (e.g. the <p>&nbsp;</p> after every H2)
    element.querySelectorAll('p').forEach((p) => {
      if (isEmptyParagraph(p)) p.remove();
    });

    // EDS has no sidebar: the right rail must follow the article (and its FAQ)
    const left = element.querySelector('.blog-details-profile-info-left-column-wrapper');
    const right = element.querySelector('.blog-details-right-column-wrapper');
    if (left && right && (left.compareDocumentPosition(right) & 4) === 0) {
      left.after(right);
    }
  }

  if (hookName === 'afterTransform') {
    // internal links
    element.querySelectorAll('a[href]').forEach((a) => {
      const href = a.getAttribute('href');
      const next = rewriteHref(href);
      if (next !== href) a.setAttribute('href', next);
      a.removeAttribute('target');
      a.removeAttribute('rel');
    });
    // dead javascript: links and empty-href links (e.g. around the banner image) become plain content
    element.querySelectorAll('a[href^="javascript:"], a[href=""], a[href="#"], a:not([href])').forEach((a) => {
      a.replaceWith(...a.childNodes);
    });

    // tracking attributes
    element.querySelectorAll('*').forEach((el) => {
      TRACKING_ATTRS.forEach((attr) => el.removeAttribute(attr));
      [...el.attributes].forEach(({ name }) => {
        if (/^data-(track|analytics|gtm|cmp)/i.test(name)) el.removeAttribute(name);
      });
    });

    // empty paragraphs left by the parsers
    element.querySelectorAll('p').forEach((p) => {
      if (isEmptyParagraph(p)) p.remove();
    });

    // empty spacers / wrappers (deepest first; never hr, tables or media)
    [...element.querySelectorAll('div, span')].reverse().forEach((el) => {
      if (el.closest('table')) return;
      if (isEmptyWrapper(el)) el.remove();
    });
  }
}
