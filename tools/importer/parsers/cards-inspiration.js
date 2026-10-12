/* eslint-disable */
/* global WebImporter */
/**
 * Parser for cards-inspiration (Cards convention: 2 columns, one row per card).
 * Source: the legacy listing's .ci-image-row .image-card tiles (image, title, detail page).
 * Output: block "Cards Inspiration (<room>)", each row | image | title (heading with the detail
 * page link) |. The image has alt text (the source's, else the card title) and a title (the
 * card title); the detail page link is site-relative (no domain, no .html).
 * Rooms in API_ROOMS are endpoint driven instead: the block has only the row
 * | Cards API Endpoint | <sheet> |, the cards being in that sheet (Image URL | Card Title |
 * Path for Redirection; see tools/importer/sheets/inspiration-cards-<room>.csv).
 */

// the rooms whose cards come from a sheet, with its site-relative JSON endpoint
const API_ROOMS = {
  'living-room': '/eds/inspiration-cards-living-room.json',
};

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

// text without the source's stray spaces (incl. non-breaking ones)
const clean = (text) => String(text || '').replace(/ /g, ' ').replace(/\s+/g, ' ').trim();

export default function parse(element, { document, params }) {
  const room = roomOf(params?.originalURL || document.location?.href || '');
  const cells = [];
  if (API_ROOMS[room]) {
    const a = document.createElement('a');
    a.href = API_ROOMS[room];
    a.textContent = API_ROOMS[room];
    cells.push(['Cards API Endpoint', a]);
    const block = WebImporter.Blocks.createBlock(document, { name: `Cards Inspiration (${room})`, cells });
    element.replaceWith(block);
    return;
  }
  element.querySelectorAll('.image-card').forEach((card) => {
    const title = clean(card.querySelector('.title')?.textContent);
    const href = card.getAttribute('page-url');
    if (!title || !href) return;

    let picture = '';
    const source = card.querySelector('picture img, img');
    if (source) {
      picture = document.createElement('img');
      const src = source.getAttribute('src') || '';
      picture.src = src.startsWith('//') ? `https:${src}` : src;
      picture.alt = clean(source.getAttribute('alt')) || title;
      picture.title = title;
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
