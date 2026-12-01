/* eslint-disable */
/* global WebImporter */
/**
 * Parser for cards-promo (Cards convention: 2 columns, one row per card).
 * Source: the blog right-rail promo (.responsivegrid.textOverImageWrap__parent: image, then
 * .textOverImageWrap with .rte.text (eyebrow p, H4 title) and a .cta link).
 * Output: block "Cards Promo", one row | image | eyebrow p, title heading, CTA link p |.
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

const clean = (text) => (text || '').replace(/ /g, ' ').replace(/\s+/g, ' ').trim();

export default function parse(element, { document }) {
  const cells = [];

  // Image: the first image outside the text overlay.
  const sourceImg = [...element.querySelectorAll('img')].find((img) => !img.closest('.textOverImageWrap'));
  let image = '';
  if (sourceImg) {
    const src = sourceImg.getAttribute('src')
      || sourceImg.closest('picture')?.querySelector('source')?.getAttribute('srcset')?.split(' ')[0];
    if (src) {
      image = document.createElement('img');
      image.src = absoluteSrc(src);
      image.alt = sourceImg.getAttribute('alt') || '';
    }
  }

  const body = document.createElement('div');
  const overlay = element.querySelector('.textOverImageWrap') || element;
  const rte = overlay.querySelector('.rte.text');
  if (rte) {
    rte.querySelectorAll('p, h1, h2, h3, h4, h5, h6').forEach((node) => {
      if (node.matches('p.read-more-less') || !clean(node.textContent)) return;
      const out = document.createElement(node.tagName.toLowerCase());
      out.textContent = clean(node.textContent);
      body.append(out);
    });
  }

  overlay.querySelectorAll('.cta a[href], .ctaComp a[href]').forEach((link) => {
    const text = clean(link.textContent);
    if (!text) return;
    const p = document.createElement('p');
    const a = document.createElement('a');
    a.href = sitePath(link.getAttribute('href'));
    a.textContent = text;
    p.append(a);
    body.append(p);
  });

  if (image || body.childNodes.length) cells.push([image, body]);
  const block = WebImporter.Blocks.createBlock(document, { name: 'Cards Promo', cells });
  element.replaceWith(block);
}
