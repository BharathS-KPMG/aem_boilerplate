/* eslint-disable */
/* global WebImporter */
/**
 * Parser for cards-inspiration-popular (Cards convention: 2 columns, one row per card).
 * Source: the legacy "Most popular ideas" mixed height grid (desktop image, mobile image in a
 * <source>, caption, Read more link).
 * Output: block "Cards Inspiration Popular", each row | desktop image, mobile image | linked title |.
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

function image(document, src, alt) {
  const img = document.createElement('img');
  img.src = src.startsWith('//') ? `https:${src}` : src;
  img.alt = alt;
  return img;
}

export default function parse(element, { document }) {
  const cells = [];
  element.querySelectorAll('.item figure').forEach((figure) => {
    const title = figure.querySelector('figcaption')?.textContent.trim();
    const href = figure.querySelector('a[href]')?.getAttribute('href');
    if (!title || !href) return;
    const desktop = figure.querySelector('img')?.getAttribute('src');
    const mobile = figure.querySelector('source')?.getAttribute('srcset')?.split(' ')[0];
    const images = document.createElement('div');
    if (desktop) images.append(image(document, desktop, title));
    if (mobile && mobile !== desktop) images.append(image(document, mobile, title));
    const h3 = document.createElement('h3');
    const a = document.createElement('a');
    a.href = sitePath(href);
    a.textContent = title;
    h3.append(a);
    cells.push([images, h3]);
  });
  const block = WebImporter.Blocks.createBlock(document, { name: 'Cards Inspiration Popular', cells });
  element.replaceWith(block);
}
