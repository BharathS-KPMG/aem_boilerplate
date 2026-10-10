/*
 * Cards Inspiration Popular
 * The popular / trending inspirations under the listing (section style popular-inspirations).
 * Not paged by colorinspirationlisting. Self-contained: it needs only scripts/aem.js.
 *
 * Authoring: block "Cards Inspiration Popular", one row per card:
 *   | room image (desktop, then optional mobile) | badge (italic, optional), linked title |
 * A block without rows shows the feed instead: the page metadata inspiration-feed
 * (default /eds/inspirations.json?sheet=cards-popular; columns image, mobile-image, title, link,
 * badge), its first 8 cards. The block option "max-<n>" (e.g. "Cards Inspiration Popular
 * (max-4)") caps the number of cards, authored or fed.
 */
import { createOptimizedPicture, getMetadata } from '../../scripts/aem.js';

const NAME = 'cards-inspiration-popular';
const DEFAULT_FEED = '/eds/inspirations.json?sheet=cards-popular';
const DEFAULT_MAX = 8;
const DESKTOP_MEDIA = '(min-width: 768px)';
const TIMEOUT = 4000;

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

const isSameOrigin = (src) => {
  try {
    return new URL(src, window.location.href).origin === window.location.origin;
  } catch (e) {
    return false;
  }
};

/** The mobile image below 768px, the desktop image from 768px; other hosts' images as they are. */
function buildPicture(desktopSrc, mobileSrc, alt = '') {
  const small = mobileSrc || desktopSrc;
  if (isSameOrigin(small) && isSameOrigin(desktopSrc)) {
    const picture = createOptimizedPicture(small, alt, false, [{ width: '750' }]);
    if (mobileSrc && mobileSrc !== desktopSrc) {
      const wide = createOptimizedPicture(desktopSrc, '', false, [{ media: DESKTOP_MEDIA, width: '750' }, { width: '750' }]);
      picture.prepend(...wide.querySelectorAll(`source[media="${DESKTOP_MEDIA}"]`));
    }
    return picture;
  }
  const picture = document.createElement('picture');
  if (mobileSrc && mobileSrc !== desktopSrc) {
    const source = document.createElement('source');
    source.media = DESKTOP_MEDIA;
    source.srcset = desktopSrc;
    picture.append(source);
  }
  const img = document.createElement('img');
  img.src = small;
  img.alt = alt;
  img.loading = 'lazy';
  picture.append(img);
  return picture;
}

function buildCard({
  title, link, badge, picture,
}) {
  const item = el('li', `${NAME}-item`);
  const card = el('div', `${NAME}-card`);
  if (picture) {
    const image = el(link ? 'a' : 'div', `${NAME}-image`);
    if (link) {
      // the title is the card's link for assistive technology; the image is a mouse shortcut
      image.href = link;
      image.tabIndex = -1;
      image.setAttribute('aria-hidden', 'true');
    }
    image.append(picture);
    card.append(image);
  }
  if (badge) {
    const p = el('p', `${NAME}-badge`);
    p.append(el('em', '', badge));
    card.append(p);
  }
  const heading = el('h3', `${NAME}-title`);
  if (link) {
    const a = el('a', '', title);
    a.href = link;
    heading.append(a);
  } else {
    heading.textContent = title;
  }
  card.append(heading);
  item.append(card);
  return item;
}

/** Reads an authored row; null for an empty row. */
function readRow(row) {
  const cells = [...row.children];
  const imageCell = cells.find((cell) => cell.querySelector('picture, img'));
  const nodes = cells.filter((cell) => cell !== imageCell).flatMap((cell) => [...cell.children]);
  const images = imageCell ? [...imageCell.querySelectorAll('img')] : [];
  const titleNode = nodes.find((node) => node.matches('h1, h2, h3, h4, h5, h6'))
    || nodes.find((node) => node.querySelector('a[href]'));
  if (!titleNode && !images.length) return null;
  const before = titleNode ? nodes.slice(0, nodes.indexOf(titleNode)) : [];
  const [desktop, mobile] = images;
  const title = titleNode?.textContent.trim() || '';
  return {
    title,
    link: titleNode?.querySelector('a[href]')?.getAttribute('href') || '',
    badge: before.map((node) => node.textContent.trim()).find(Boolean) || '',
    picture: desktop ? buildPicture(desktop.src, mobile?.src, desktop.alt || title) : null,
  };
}

async function loadFeed() {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT);
  try {
    const response = await fetch(getMetadata('inspiration-feed') || DEFAULT_FEED, { signal: controller.signal });
    if (!response.ok) return [];
    const json = await response.json();
    return [json, json.data].find(Array.isArray) || [];
  } catch (e) {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

export default async function decorate(block) {
  const max = Number([...block.classList]
    .map((cls) => cls.match(/^max-(\d+)$/)?.[1]).find(Boolean)) || 0;
  const list = el('ul', `${NAME}-list`);
  [...block.children].forEach((row) => {
    const data = readRow(row);
    if (data) list.append(buildCard(data));
  });

  if (!list.children.length) {
    const value = (record, key) => String(record[key] ?? '').trim();
    (await loadFeed())
      .map((record) => ({
        title: value(record, 'title'),
        link: value(record, 'link'),
        badge: value(record, 'badge'),
        picture: value(record, 'image')
          ? buildPicture(value(record, 'image'), value(record, 'mobile-image'), value(record, 'title')) : null,
      }))
      .filter((data) => data.title && data.link)
      .slice(0, max || DEFAULT_MAX)
      .forEach((data) => list.append(buildCard(data)));
  }
  if (max) [...list.children].slice(max).forEach((item) => item.remove());

  block.replaceChildren(list);
  // nothing to show (no rows, no feed): the section's heading would stand alone
  if (!list.children.length) block.closest('.section')?.setAttribute('hidden', '');
}
