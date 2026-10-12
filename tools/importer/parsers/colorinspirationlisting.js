/* eslint-disable */
/* global WebImporter */
/**
 * Parser for colorinspirationlisting (label | value rows).
 * Source: the legacy .ci-interior-design (title, room tabs, filter colours, labels).
 * Output: the block's labelled configuration rows, then the colour filter table: a title row
 * | Colour | URL | and one row per legacy filter colour with the page the legacy filter goes to.
 * Every link is a site-relative path (no domain, no .html): the site's domain is used at runtime.
 * (see blocks/colorinspirationlisting/colorinspirationlisting.js)
 */

// an asianpaints.com link as a site path: https://www.asianpaints.com/x/y.html gives /x/y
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

/**
 * The legacy filter's page for a colour, as the legacy component builds it
 * (clientlib-colorinspirationlisting): the colour goes after the room words, e.g.
 * bedroom-colour-combination + blue -> bedroom-blue-colour-combination,
 * living-room-colour-combination + blue -> living-room-blue-colour-combination.
 */
function colourPagePath(pagePath, colour) {
  const slug = pagePath.split('/').pop();
  const parts = slug.split('-');
  const at = parts.findIndex((part) => ['colour', 'texture', 'wallpaper', 'wood', 'designer'].includes(part));
  const twoWordRoom = parts.length >= 2 && ['living', 'kids'].includes(parts[0]) && parts[1] === 'room';
  if (twoWordRoom) {
    if (at === -1 || at === 2) parts.splice(2, 0, colour);
    else parts.splice(2, at - 2, colour);
  } else if (at !== -1) {
    parts.splice(1, Math.max(0, at - 1), colour);
  } else {
    parts.splice(1, 0, colour);
  }
  return pagePath.replace(/[^/]+$/, parts.join('-'));
}

export default function parse(element, { document, params }) {
  const pagePath = sitePath(params?.originalURL || document.location?.href || '');
  const cells = [];

  const title = element.querySelector('.ci-container-title')?.textContent.trim();
  if (title) cells.push(['Title', title]);
  if (pagePath && pagePath !== '/') cells.push(['Inspiration detail page', link(document, pagePath, pagePath)]);
  // the card button: its text as authored, and the form it opens in the site's pop-up
  cells.push(['CTA Text', element.querySelector('.book-color-consultation a')?.textContent.trim() || 'Book Colour Consultation']);
  cells.push(['CTA Popup Form', link(document, '/eds/forms/book-free-site-visit', '/eds/forms/book-free-site-visit')]);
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

  // Clear All goes back to the room page (the legacy filter's active tab)
  const room = (pagePath.split('/').pop() || '').replace(/-colour-combination$/, '');
  if (room) cells.push(['Room', room]);
  if (pagePath && pagePath !== '/') cells.push(['Clear all URL', link(document, pagePath, pagePath)]);
  cells.push(['Cards per load', '12']);
  cells.push(['Filters label', element.querySelector('.inspiration-filter a')?.textContent.trim() || 'Filters']);
  cells.push(['Clear all label', element.querySelector('.clear-filter a')?.textContent.trim() || 'Clear All']);
  cells.push(['Load more label', element.querySelector('.load-more-cta a')?.textContent.trim() || 'Load more']);

  // the colour filter table: the legacy filter's colours, each with its page (site-relative)
  const colours = [...element.querySelectorAll('.filter-dropdown-section .filter_radio-input')]
    .map((input) => (input.value || '').trim().toLowerCase()).filter(Boolean);
  if (colours.length && pagePath && pagePath !== '/') {
    cells.push(['Colour', 'URL']);
    colours.forEach((colour) => {
      const path = colourPagePath(pagePath, colour);
      cells.push([colour, link(document, path, path)]);
    });
  }

  const block = WebImporter.Blocks.createBlock(document, { name: 'Colorinspirationlisting', cells });
  element.replaceWith(block);
}
