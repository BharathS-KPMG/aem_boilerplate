/* eslint-disable */
/* global WebImporter */
/**
 * Parser for columns. Source: the blog two-column pointer row (.twovariantscolumn > .row with
 * .contentdiv (image) and .asidediv (.rte.text with H3 + p pointers)).
 * Output: block "Columns", one row | image (desktop/original src, alt) | H3 + p pairs |.
 * Inline links in the text are kept; internal links /content/ap/en/home/x.html become /x.
 */

function absoluteSrc(src) {
  if (!src) return '';
  if (src.startsWith('//')) return `https:${src}`;
  if (src.startsWith('/')) return `https://static-beta.asianpaints.com${src}`;
  return src;
}

function sitePath(href) {
  if (!href || href.startsWith('#') || /^(mailto|tel|javascript):/i.test(href)) return href;
  try {
    const url = new URL(href, 'https://www.asianpaints.com');
    if (!/(^|\.)asianpaints\.com$/.test(url.hostname) || !url.pathname.startsWith('/content/ap/en/home')) return href;
    const path = url.pathname.replace(/^\/content\/ap\/en\/home/, '').replace(/\.html$/, '').replace(/\/$/, '') || '/';
    return `${path}${url.search}${url.hash}`;
  } catch (e) {
    return href;
  }
}

function buildImage(document, scope) {
  const img = scope?.querySelector('img');
  if (!img) return null;
  const src = img.getAttribute('src')
    || scope.querySelector('source[media^="(min-width:992px)"]')?.getAttribute('srcset')?.split(' ')[0];
  if (!src) return null;
  const out = document.createElement('img');
  out.src = absoluteSrc(src);
  out.alt = img.getAttribute('alt') || '';
  return out;
}

function isEmpty(node) {
  return !node.querySelector('img, picture, a[href]') && !node.textContent.replace(/ /g, ' ').trim();
}

/** Removes trailing <br> and &nbsp; whitespace at the end of a paragraph. */
function trimTrailingBreaks(p) {
  let last = p.lastChild;
  while (last && ((last.nodeType === 3 && !last.textContent.replace(/ /g, ' ').trim())
    || (last.nodeType === 1 && last.tagName === 'BR'))) {
    last.remove();
    last = p.lastChild;
  }
}

export default function parse(element, { document }) {
  const imageScope = element.querySelector('.contentdiv') || element;
  const image = buildImage(document, imageScope);

  const text = document.createElement('div');
  const aside = element.querySelector('.asidediv');
  const textScope = aside?.querySelector('.rte.text') || aside || element;
  const nodes = [...textScope.querySelectorAll('h1, h2, h3, h4, h5, h6, p, ul, ol')]
    .filter((node) => !node.parentElement.closest('h1, h2, h3, h4, h5, h6, p, ul, ol')
      && !node.closest('.contentdiv'));
  nodes.forEach((child) => {
    if (child.matches('p.read-more-less')) return;
    if (!isEmpty(child)) {
      if (child.tagName === 'P') trimTrailingBreaks(child);
      child.querySelectorAll('a[href]').forEach((a) => a.setAttribute('href', sitePath(a.getAttribute('href'))));
      text.append(child);
    }
  });

  const cells = [[image || '', text]];
  const block = WebImporter.Blocks.createBlock(document, { name: 'Columns', cells });
  element.replaceWith(block);
}
