/* eslint-disable */
/* global WebImporter */
/**
 * Parser for cards-inspiration-popular (Cards convention: 2 columns, one row per card).
 * Source: the legacy "Most popular ideas" mixed height grid (desktop image, mobile image in a
 * <source>, caption, Read more link).
 * Output: block "Cards Inspiration Popular", each row | desktop image, mobile image | linked title |.
 * Blog source: the "POPULAR THIS WEEK" rail (.popular-this-week), see parseBlogPopular below.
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

/** Site path for the blog rail: also drops the /content/ap/en/home prefix. */
function blogPath(href) {
  const path = sitePath(href);
  return path.startsWith('/content/ap/en/home') ? path.replace(/^\/content\/ap\/en\/home/, '') || '/' : path;
}

/** Original image for an AEM rendition URL (drops ".transform/<rendition>/image.jpg"). */
function originalSrc(src) {
  return src ? src.replace(/\.transform\/.*$/, '') : src;
}

/**
 * Blog "POPULAR THIS WEEK" rail: .popular-this-week with a.popular-this-week--contentWrap__content
 * teasers (thumbnail, tag p's, title p). The h4 label stays default content before the block,
 * the VIEW MORE link default content after it. Each row | image | badge (tags), linked title |.
 */
function parseBlogPopular(element, document) {
  const cells = [];
  element.querySelectorAll('.popular-this-week--contentWrap__content').forEach((teaser) => {
    const textWrap = teaser.querySelector('.popular-this-week--contentText');
    const paragraphs = textWrap ? [...textWrap.querySelectorAll('p')] : [];
    const tags = paragraphs.filter((p) => p.matches('.popularTag-withotredirection, .trackTagTitle'))
      .map((p) => p.textContent.trim()).filter(Boolean);
    const titleP = paragraphs.filter((p) => !p.matches('.popularTag-withotredirection, .trackTagTitle')).pop();
    const img = teaser.querySelector('img');
    const title = titleP?.textContent.trim() || img?.getAttribute('alt')?.trim() || '';
    const href = teaser.getAttribute('href') || teaser.querySelector('a[href]')?.getAttribute('href');
    if (!title) return;

    const images = document.createElement('div');
    const src = originalSrc(img?.getAttribute('src')
      || teaser.querySelector('source')?.getAttribute('srcset')?.split(' ')[0]);
    if (src) images.append(image(document, src, img?.getAttribute('alt')?.trim() || title));

    const text = document.createElement('div');
    if (tags.length) {
      const badge = document.createElement('p');
      const em = document.createElement('em');
      em.textContent = tags.join(', ');
      badge.append(em);
      text.append(badge);
    }
    const h3 = document.createElement('h3');
    if (href) {
      const a = document.createElement('a');
      a.href = blogPath(href);
      a.textContent = title;
      h3.append(a);
    } else {
      h3.textContent = title;
    }
    text.append(h3);
    cells.push([images, text]);
  });

  const label = element.querySelector(':scope > h4');
  const viewMore = element.querySelector(':scope > .ctaComp a[href]');
  const block = WebImporter.Blocks.createBlock(document, { name: 'Cards Inspiration Popular', cells });
  if (label && label.textContent.trim()) element.before(label);
  element.replaceWith(block);
  if (viewMore && viewMore.textContent.trim()) {
    const p = document.createElement('p');
    const a = document.createElement('a');
    a.href = blogPath(viewMore.getAttribute('href'));
    a.textContent = viewMore.textContent.trim();
    p.append(a);
    block.after(p);
  }
}

export default function parse(element, { document }) {
  if (element.matches('.popular-this-week') || element.querySelector('.popular-this-week--contentWrap__content')) {
    const rail = element.matches('.popular-this-week') ? element : element.querySelector('.popular-this-week') || element;
    if (rail !== element) {
      // Parse the inner rail, then drop the outer wrapper so the block takes its place.
      parseBlogPopular(rail, document);
      element.replaceWith(...element.childNodes);
    } else {
      parseBlogPopular(element, document);
    }
    return;
  }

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
