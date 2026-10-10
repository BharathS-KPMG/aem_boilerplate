/*
 * Colour inspiration listing: what the inspiration blocks share.
 *   - colorinspirationlisting: room tabs, the Filters pop-up and Load More (filters the cards)
 *   - cards-inspiration (<room>): the authored inspiration cards of one room
 *   - cards-inspiration-popular: the popular / trending cards
 *
 * A card is authored as one row of a cards-inspiration block, in two cells:
 *   | room image (desktop picture, then optional mobile picture) | text |
 * The text cell holds, in this order (all but the title optional):
 *   *Trending*                                 badge (italic paragraph)
 *   ### [Inspiration title](/inspiration/...)  title, linking to the detail page
 *   Room Type: Bedroom                         labelled values (not shown on the card);
 *   Style: Modern                              several values with commas
 * Without a Room Type, a card has its block's room (the block option, e.g. "Bedroom").
 *
 * The JSON sheet (page metadata inspiration-api, default /eds/inspirations.json, one tab per
 * room named cards-<room>) and the feed (inspiration-feed, the cards-popular tab) are the
 * secondary data source, with the columns image, mobile-image, title, link, badge, room-type,
 * style.
 *
 * The colour filter is a redirection: the inspiration-{range} sheet lists the room's colours and
 * the page each one goes to (loadColourLinks).
 */
import { createOptimizedPicture, getMetadata, toClassName } from './aem.js';

/** Sent on the document each time a cards block has rendered its cards. */
export const CARDS_EVENT = 'inspiration-cards:loaded';

const DEFAULT_API = '/eds/inspirations.json?sheet=cards-{range}';
const DEFAULT_FEED = '/eds/inspirations.json?sheet=cards-popular';
const TIMEOUT = 4000;
const DESKTOP_MEDIA = '(min-width: 768px)';

/** A value as a key: "Off-White" -> "off-white", "Living Room" -> "living-room". */
export const filterKey = (value) => toClassName(String(value ?? ''));

const splitList = (text) => String(text || '').split(',').map((part) => part.trim()).filter(Boolean);

/** The path of a link, for de-duplicating cards: "/inspiration/bedroom/x.html" -> ".../x" */
export function cardKey(href) {
  try {
    const { pathname } = new URL(href, window.location.href);
    return pathname.replace(/\.html$/, '').replace(/\/$/, '').toLowerCase();
  } catch (e) {
    return '';
  }
}

const isSameOrigin = (src) => {
  try {
    return new URL(src, window.location.href).origin === window.location.origin;
  } catch (e) {
    return false;
  }
};

/**
 * The room picture: the mobile image below 768px, the desktop image from 768px. Images on this
 * site are optimised by the CDN; images on other hosts are used as they are.
 */
export function buildPicture(desktopSrc, mobileSrc, alt = '', eager = false) {
  const small = mobileSrc || desktopSrc;
  if (isSameOrigin(small) && isSameOrigin(desktopSrc)) {
    const picture = createOptimizedPicture(small, alt, eager, [{ width: '750' }]);
    if (mobileSrc && mobileSrc !== desktopSrc) {
      const wide = createOptimizedPicture(desktopSrc, '', eager, [{ media: DESKTOP_MEDIA, width: '750' }, { width: '750' }]);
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
  img.loading = eager ? 'eager' : 'lazy';
  picture.append(img);
  return picture;
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

/**
 * An inspiration card, the same markup for authored rows and sheet rows. The room and style are
 * on the card as data attributes (lists of keys, comma-separated: data-room-type, data-style)
 * and as the room-tag and style-tag paragraphs.
 * @param {object} data
 * @param {string} prefix Class prefix, the block name
 */
export function buildCard(data, prefix) {
  const {
    title, link, badge, picture, rooms = [], styles = [],
  } = data;
  const item = el('li', `${prefix}-item`);
  const card = el('div', `${prefix}-card`);
  card.dataset.roomType = rooms.map(filterKey).join(',');
  card.dataset.style = styles.map(filterKey).join(',');
  if (link) card.dataset.key = cardKey(link);

  if (picture) {
    const image = el(link ? 'a' : 'div', `${prefix}-image`);
    if (link) {
      // the title is the card's link for assistive technology; the image is a mouse shortcut
      image.href = link;
      image.tabIndex = -1;
      image.setAttribute('aria-hidden', 'true');
    }
    image.append(picture);
    card.append(image);
  }

  const body = el('div', `${prefix}-body`);
  if (badge) {
    const p = el('p', `${prefix}-badge`);
    p.append(el('em', '', badge));
    body.append(p);
  }
  const heading = el('h3', `${prefix}-title`);
  if (link) {
    const a = el('a', '', title);
    a.href = link;
    heading.append(a);
  } else {
    heading.textContent = title;
  }
  body.append(heading);
  if (rooms.length) {
    const tag = el('p', 'room-tag', rooms.join(', '));
    tag.hidden = true;
    body.append(tag);
  }
  if (styles.length) {
    const tag = el('p', 'style-tag', styles.join(', '));
    tag.hidden = true;
    body.append(tag);
  }
  card.append(body);
  item.append(card);
  return item;
}

const LABELS = {
  'room type': 'rooms',
  room: 'rooms',
  style: 'styles',
};

/** A labelled line of a card ("Style: Modern"), or null. */
function labelOf(node) {
  const text = node.textContent.trim();
  const index = text.indexOf(':');
  if (index < 1) return null;
  const key = LABELS[text.slice(0, index).trim().toLowerCase()];
  return key ? { key, value: text.slice(index + 1) } : null;
}

/**
 * Reads an authored card row (see the top of this file).
 * @param {Element} row The block row
 * @param {string[]} defaultRooms The block's room, for cards without a Room Type
 * @returns {object|null} The card data for buildCard, null for an empty row
 */
export function readCardRow(row, defaultRooms = []) {
  const cells = [...row.children];
  const imageCell = cells.find((cell) => cell.querySelector('picture, img'));
  const nodes = cells.filter((cell) => cell !== imageCell).flatMap((cell) => [...cell.children]);
  const images = imageCell ? [...imageCell.querySelectorAll('img')] : [];
  if (!images.length && !nodes.length) return null;

  const data = {
    title: '', link: '', badge: '', rooms: [], styles: [],
  };
  // the title is the first heading; without one, the first paragraph with a link
  const titleNode = nodes.find((node) => node.matches('h1, h2, h3, h4, h5, h6'))
    || nodes.find((node) => node.matches('p') && node.querySelector('a[href]') && !labelOf(node));
  if (titleNode) {
    data.title = titleNode.textContent.trim();
    data.link = titleNode.querySelector('a[href]')?.getAttribute('href') || '';
  }
  let beforeTitle = Boolean(titleNode);
  nodes.forEach((node) => {
    if (node === titleNode) {
      beforeTitle = false;
      return;
    }
    const labelled = labelOf(node);
    if (labelled) {
      data[labelled.key] = splitList(labelled.value);
    } else if (beforeTitle && !data.badge) {
      // text above the title is the badge, e.g. *Trending*
      data.badge = node.textContent.trim();
    }
  });
  if (!data.rooms.length) data.rooms = defaultRooms;

  const [desktop, mobile] = images;
  if (desktop) {
    data.picture = buildPicture(desktop.src, mobile?.src, desktop.alt || data.title);
  }
  return data.title || data.picture ? data : null;
}

/**
 * Reads a sheet row (see the top of this file).
 * @param {object} record The sheet row
 * @param {string} [detailBase] The detail page path that relative links (slugs) are under
 */
export function readCardRecord(record, detailBase = '') {
  const value = (...keys) => String(keys.map((key) => record[key]).find((v) => v) ?? '').trim();
  let link = value('link');
  if (link && !/^(https?:)?\//.test(link) && detailBase) {
    link = `${detailBase.replace(/\/$/, '')}/${link}`;
  }
  const image = value('image');
  return {
    title: value('title'),
    link,
    badge: value('badge'),
    picture: image ? buildPicture(image, value('mobile-image'), value('title')) : null,
    rooms: splitList(value('room-type')),
    styles: splitList(value('style')),
  };
}

async function fetchJson(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT);
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) return null;
    return await response.json();
  } catch (e) {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchSheet(url) {
  const json = await fetchJson(url);
  return (json && [json, json.data].find(Array.isArray)) || [];
}

/**
 * The sheet rows of one room, from the page metadata inspiration-api ({range} and {roomType}
 * are replaced by the room, e.g. bedroom -> ?sheet=cards-bedroom).
 * @param {string} room The room as a key, e.g. "living-room"
 */
export function loadRoomRecords(room) {
  const api = getMetadata('inspiration-api') || DEFAULT_API;
  const url = api.replaceAll('{range}', encodeURIComponent(room))
    .replaceAll('{roomType}', encodeURIComponent(room));
  return fetchSheet(url);
}

/** The popular / trending sheet rows, from the page metadata inspiration-feed. */
export function loadFeedRecords() {
  return fetchSheet(getMetadata('inspiration-feed') || DEFAULT_FEED);
}

/**
 * The colours of a room and the page each one redirects to: the inspiration-{range} sheet,
 * columns colour | redirectionLink (optional label). A whole workbook (multi-sheet) works too:
 * its tab named in the URL (?sheet=) is read.
 * @param {string} url The sheet, with {range} already replaced
 * @returns {Promise<{key: string, label: string, link: string}[]>}
 */
export async function loadColourLinks(url) {
  let json = await fetchJson(url);
  if (!json) return [];
  if (json[':type'] === 'multi-sheet') {
    const sheet = new URL(url, window.location.href).searchParams.get('sheet');
    json = json[sheet] || {};
  }
  const rows = [json, json.data].find(Array.isArray) || [];
  return rows.map((row) => {
    const colour = String(row.colour ?? row.color ?? row.value ?? '').trim();
    const link = String(row.redirectionLink ?? row['redirection-link'] ?? row.link ?? '').trim();
    return { key: filterKey(colour), label: String(row.label || colour).trim(), link };
  }).filter(({ key, link }) => key && link);
}

/** The block option, e.g. "Cards Inspiration (Living Room)" -> class "living-room". */
export const blockOptions = (block, name) => [...block.classList]
  .filter((cls) => cls !== 'block' && cls !== name && !cls.startsWith(`${name}-`));
