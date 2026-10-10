/* eslint-disable */
/* global WebImporter */
/**
 * Parser for colorinspirationlisting (label | value rows).
 * Source: the legacy .ci-interior-design (title, room tabs, filter and clear labels).
 * Output: the block's labelled configuration rows
 * (see blocks/colorinspirationlisting/colorinspirationlisting.js).
 */

function sitePath(href) {
  try {
    const url = new URL(href, 'https://www.asianpaints.com');
    if (!/(^|\.)asianpaints\.com$/.test(url.hostname)) return url.href;
    return url.pathname.replace(/\.html$/, '').replace(/\/$/, '') || '/';
  } catch (e) {
    return href;
  }
}

function link(document, href, text) {
  const a = document.createElement('a');
  a.href = sitePath(href);
  a.textContent = text;
  return a;
}

export default function parse(element, { document, params }) {
  const pagePath = sitePath(params?.originalURL || document.location?.href || '');
  const cells = [];

  const title = element.querySelector('.ci-container-title')?.textContent.trim();
  if (title) cells.push(['Title', title]);
  if (pagePath && pagePath !== '/') cells.push(['Inspiration detail page', link(document, pagePath, pagePath)]);
  // the card button: its text as authored, and the selector of the site's pop-up it opens
  // (left for the author: the pop-up belongs to the site)
  cells.push(['CTA Text', element.querySelector('.book-color-consultation a')?.textContent.trim() || 'Book Colour Consultation']);
  cells.push(['CTA Popup Trigger', '']);

  element.querySelectorAll('.room-type-redirections a.room-type').forEach((a) => {
    const label = a.textContent.trim();
    const href = a.getAttribute('href');
    if (!label || !href) return;
    let labelCell = label;
    if (sitePath(href) === pagePath || a.classList.contains('active-tab')) {
      labelCell = document.createElement('strong');
      labelCell.textContent = label;
    }
    cells.push([labelCell, link(document, href, label)]);
  });

  // the colour filter is a redirection: the room's colours and pages are the inspiration-{range}
  // sheet; Clear All goes back to the room page (the legacy filter's active tab)
  const room = (pagePath.split('/').pop() || '').replace(/-colour-combination$/, '');
  if (room) cells.push(['Room', room]);
  const activeTab = element.querySelector('.room-type-redirections a.room-type.active-tab');
  const roomPage = sitePath(activeTab?.getAttribute('href') || pagePath);
  if (roomPage && roomPage !== '/') cells.push(['Clear all URL', link(document, roomPage, roomPage)]);
  cells.push(['Cards per load', '12']);
  cells.push(['Filters label', element.querySelector('.inspiration-filter a')?.textContent.trim() || 'Filters']);
  cells.push(['Clear all label', element.querySelector('.clear-filter a')?.textContent.trim() || 'Clear All']);
  cells.push(['Load more label', element.querySelector('.load-more-cta a')?.textContent.trim() || 'Load more']);

  const block = WebImporter.Blocks.createBlock(document, { name: 'Colorinspirationlisting', cells });
  element.replaceWith(block);
}
