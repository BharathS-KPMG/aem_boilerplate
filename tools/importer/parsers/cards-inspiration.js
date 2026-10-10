/* eslint-disable */
/* global WebImporter */
/**
 * Parser for cards-inspiration (Cards convention: 2 columns, one row per card).
 * Source: the legacy listing's .ci-image-row .image-card tiles (image, title, detail page).
 * Output: block "Cards Inspiration (<room>)", each row | image | title (heading with the detail
 * page link) |. The colour filter is a redirection (the inspiration-{range} sheet), so cards
 * carry no colour.
 */

// an asianpaints.com link as a site path, without .html
function sitePath(href) {
  try {
    const url = new URL(href, 'https://www.asianpaints.com');
    if (!/(^|\.)asianpaints\.com$/.test(url.hostname)) return url.href;
    return url.pathname.replace(/\.html$/, '').replace(/\/$/, '') || '/';
  } catch (e) {
    return href;
  }
}

// the room of the listing page: .../living-room-colour-combination.html gives living-room
function roomOf(pageUrl) {
  try {
    const slug = new URL(pageUrl).pathname.split('/').filter(Boolean).pop() || '';
    return slug.replace(/\.html$/, '').replace(/-colour-combination$/, '') || 'all';
  } catch (e) {
    return 'all';
  }
}

export default function parse(element, { document, params }) {
  const room = roomOf(params?.originalURL || document.location?.href || '');
  const cells = [];
  element.querySelectorAll('.image-card').forEach((card) => {
    const title = card.querySelector('.title')?.textContent.trim();
    const href = card.getAttribute('page-url');
    if (!title || !href) return;

    let picture = '';
    const source = card.querySelector('picture img, img');
    if (source) {
      picture = document.createElement('img');
      const src = source.getAttribute('src') || '';
      picture.src = src.startsWith('//') ? `https:${src}` : src;
      picture.alt = source.getAttribute('alt') || title;
    }

    const h3 = document.createElement('h3');
    const a = document.createElement('a');
    a.href = sitePath(href);
    a.textContent = title;
    h3.append(a);
    cells.push([picture, h3]);
  });
  const block = WebImporter.Blocks.createBlock(document, { name: `Cards Inspiration (${room})`, cells });
  element.replaceWith(block);
}
