/*
 * Cards Inspiration
 * The inspiration cards of one room on colour inspiration listing pages (cards-nilaya pattern),
 * paged by the colorinspirationlisting block above them. Self-contained: it needs only
 * scripts/aem.js.
 *
 * Authoring: block "Cards Inspiration (<room>)", e.g. "Cards Inspiration (Bedroom)", which
 * renders as the classes `cards-inspiration bedroom`. The cards come from either source, or both
 * (the authored cards first; a card in both shows once):
 *
 * 1. In place: one row per card, in two cells:
 *   | room image (desktop picture, then optional mobile picture) | text |
 * The text cell holds, in this order (all but the title optional):
 *   *Trending*                                 badge (italic paragraph)
 *   ### [Inspiration title](/inspiration/...)  title, linking to the detail page
 *   Room Type: Bedroom                         labelled values (not shown on the card);
 *   Style: Modern                              several values with commas
 * Without a Room Type, a card has its block's room (the block option).
 *
 * 2. Endpoint, for long lists: the reserved row
 *   | Cards API Endpoint | /eds/inspiration-cards-living-room |
 * (the value in the next cell, after a colon, or in the next row of a one-column table) gives
 * a sheet (e.g. a CSV uploaded to Document Authoring) served as JSON, one card per row:
 *   | Image URL | Card Title | Path for Redirection |
 * The image's alt text and title are the card title. A path is site-relative
 * (/inspiration/...); a bare slug is under this page's path. A link to the site itself is used
 * as a path, so the page's own domain is used; .json is added to a sheet path without it, and
 * {range} is the room. In a workbook of several sheets, the sheet is the one in ?sheet=, else
 * the one named after the room (living-room), else the first. Optional columns: Mobile Image
 * URL, Badge, Room Type, Style. Every page of a long sheet (total over limit) is read.
 *
 * Without an endpoint, when the listing has shown every card it sends MORE_EVENT; the block then
 * adds the cards of its room's sheet (page metadata inspiration-api, default
 * /eds/inspirations.json?sheet=cards-{range}), once, skipping cards already shown.
 * Each render is announced with CARDS_EVENT on the document.
 */
import { createOptimizedPicture, getMetadata, toClassName } from '../../scripts/aem.js';

const NAME = 'cards-inspiration';
const CARDS_EVENT = 'inspiration-cards:loaded';
const MORE_EVENT = 'inspiration-cards:more';
const DEFAULT_API = '/eds/inspirations.json?sheet=cards-{range}';
const DESKTOP_MEDIA = '(min-width: 768px)';
const TIMEOUT = 4000;

const LABELS = { 'room type': 'rooms', room: 'rooms', style: 'styles' };

// the block's reserved rows, by their label: | Cards API Endpoint | /eds/....json |
const SETTINGS = {
  'cards api endpoint': 'endpoint',
  'cards api': 'endpoint',
  'cards endpoint': 'endpoint',
  'api endpoint': 'endpoint',
  'cards json': 'endpoint',
};

// a cards sheet's columns, by their header (any case or spacing); the first one filled is used
const COLUMNS = {
  image: ['image url', 'image', 'image link'],
  mobileImage: ['mobile image url', 'mobile image'],
  title: ['card title', 'title'],
  link: ['path for redirection', 'redirection path', 'path', 'link', 'url'],
  badge: ['badge'],
  rooms: ['room type'],
  styles: ['style'],
};

// "Image URL", "image-url" and "image_url" -> "image url"
const normalise = (text) => String(text || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

const splitList = (text) => String(text || '').split(',').map((part) => part.trim()).filter(Boolean);

// "living-room" -> "Living Room"
const label = (key) => key.split('-').map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');

/** The path of a link, for de-duplicating cards. */
function cardKey(href) {
  try {
    const { pathname } = new URL(href, window.location.href);
    return pathname.replace(/\.html$/, '').replace(/\/$/, '').toLowerCase();
  } catch (e) {
    return '';
  }
}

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

/**
 * The mobile image below 768px, the desktop image from 768px; other hosts' images as they are.
 * The image keeps its alt text and title (the authored ones, else the card title).
 */
function buildPicture(desktopSrc, mobileSrc, alt = '', title = '') {
  const small = mobileSrc || desktopSrc;
  if (isSameOrigin(small) && isSameOrigin(desktopSrc)) {
    const picture = createOptimizedPicture(small, alt, false, [{ width: '750' }]);
    if (mobileSrc && mobileSrc !== desktopSrc) {
      const wide = createOptimizedPicture(desktopSrc, '', false, [{ media: DESKTOP_MEDIA, width: '750' }, { width: '750' }]);
      picture.prepend(...wide.querySelectorAll(`source[media="${DESKTOP_MEDIA}"]`));
    }
    if (title) picture.querySelector('img').title = title;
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
  if (title) img.title = title;
  img.loading = 'lazy';
  picture.append(img);
  return picture;
}

/** A card, the same markup for authored rows and sheet rows. */
function buildCard({
  title, link, badge, picture, rooms = [], styles = [],
}) {
  const item = el('li', `${NAME}-item`);
  const card = el('div', `${NAME}-card`);
  card.dataset.roomType = rooms.map(toClassName).join(',');
  card.dataset.style = styles.map(toClassName).join(',');
  if (link) card.dataset.key = cardKey(link);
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
  const body = el('div', `${NAME}-body`);
  if (badge) {
    const p = el('p', `${NAME}-badge`);
    p.append(el('em', '', badge));
    body.append(p);
  }
  const heading = el('h3', `${NAME}-title`);
  if (link) {
    const a = el('a', '', title);
    a.href = link;
    heading.append(a);
  } else {
    heading.textContent = title;
  }
  body.append(heading);
  [['room-tag', rooms], ['style-tag', styles]].forEach(([cls, values]) => {
    if (!values.length) return;
    const tag = el('p', cls, values.join(', '));
    tag.hidden = true;
    body.append(tag);
  });
  card.append(body);
  item.append(card);
  return item;
}

/** A labelled line of a card ("Style: Modern"), or null. */
function labelOf(node) {
  const text = node.textContent.trim();
  const index = text.indexOf(':');
  if (index < 1) return null;
  const key = LABELS[text.slice(0, index).trim().toLowerCase()];
  return key ? { key, value: text.slice(index + 1) } : null;
}

/** Reads an authored row; null for an empty row. */
function readRow(row, defaultRooms) {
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
    if (labelled) data[labelled.key] = splitList(labelled.value);
    // text above the title is the badge, e.g. *Trending*
    else if (beforeTitle && !data.badge) data.badge = node.textContent.trim();
  });
  if (!data.rooms.length) data.rooms = defaultRooms;
  const [desktop, mobile] = images;
  if (desktop) {
    const alt = desktop.alt || data.title;
    data.picture = buildPicture(desktop.src, mobile?.src, alt, desktop.title || data.title);
  }
  return data.title || data.picture ? data : null;
}

const CARD_CONTENT = 'picture, img, h1, h2, h3, h4, h5, h6';

// a cell's link, else its text, without the stray punctuation authors leave ("/eds/x,")
function valueOf(node) {
  const raw = node.querySelector('a[href]')?.getAttribute('href') || node.textContent;
  return raw.trim().replace(/[\s,;]+$/, '');
}

/**
 * A reserved row ({ key, value, next }), or null for a card row. The label and its value may be
 *   | Cards API Endpoint | /eds/... |        two cells
 *   | Cards API Endpoint: /eds/... |        one cell, one line (or two paragraphs)
 *   | Cards API Endpoint |  then  | /eds/... |   a one-column table: the value is the next row
 * (next is true when the next row was used).
 */
function readSetting(row, nextRow) {
  if (row.querySelector(CARD_CONTENT)) return null;
  const [first, second] = row.children;
  if (!first) return null;
  const lines = first.children.length ? [...first.children] : [first];
  const lead = lines[0];
  const link = lead.querySelector('a[href]');
  const text = lead.textContent.replace(link?.textContent || '', ' ').trim();
  const colon = text.indexOf(':');
  const key = SETTINGS[normalise(colon > 0 ? text.slice(0, colon) : text)];
  if (!key) return null;
  if (second) return { key, value: valueOf(second) };
  const inline = link ? valueOf(lead) : text.slice(colon + 1);
  if (colon > 0 || link) return { key, value: inline.trim().replace(/[\s,;]+$/, '') };
  if (lines.length > 1) {
    const rest = lines.slice(1);
    return { key, value: valueOf(rest.find((line) => line.querySelector('a[href]')) || rest[0]) };
  }
  if (nextRow && !nextRow.querySelector(CARD_CONTENT)) {
    return { key, value: valueOf(nextRow), next: true };
  }
  return { key, value: '' };
}

/**
 * The JSON of a Cards API Endpoint. A link to the site (or its aem.page / aem.live hosts) and a
 * Document Authoring link (da.live/sheet#/org/site/path, content.da.live/org/site/path) are used
 * as paths, so the sheet is read from the domain the page is on; a sheet's page path gets .json.
 */
function endpointOf(raw) {
  if (!raw) return '';
  try {
    const url = new URL(raw, window.location.href);
    let path = url.pathname;
    let { search } = url;
    if (/(^|\.)da\.live$/.test(url.hostname)) {
      // da.live/sheet#/org/site/eds/x or content.da.live/org/site/eds/x: /eds/x
      const daPath = url.hostname === 'content.da.live' ? url.pathname : url.hash.replace(/^#/, '');
      path = `/${daPath.split('/').filter(Boolean).slice(2).join('/')}`;
      search = '';
    } else if (url.origin !== window.location.origin && !/\.aem\.(page|live)$/.test(url.hostname)) {
      return url.href;
    }
    path = path.replace(/\/$/, '');
    if (!/\.[a-z0-9]+$/i.test(path)) path = `${path}.json`;
    return `${path}${search}`;
  } catch (e) {
    return raw;
  }
}

/** Reads a sheet row; a bare slug in the path column is under base. */
function readRecord(record, defaultRooms, base) {
  const fields = {};
  Object.entries(record || {}).forEach(([key, value]) => {
    fields[normalise(key)] = String(value ?? '').trim();
  });
  const value = (name) => COLUMNS[name].map((key) => fields[key]).find(Boolean) || '';
  let link = value('link');
  if (link && !/^(https?:)?\//.test(link) && base) link = `${base.replace(/\/$/, '')}/${link}`;
  const image = value('image');
  const title = value('title');
  const rooms = splitList(value('rooms'));
  return {
    title,
    link,
    badge: value('badge'),
    picture: image ? buildPicture(image, value('mobileImage'), title, title) : null,
    rooms: rooms.length ? rooms : defaultRooms,
    styles: splitList(value('styles')),
  };
}

async function fetchJson(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT);
  try {
    const response = await fetch(url, { signal: controller.signal });
    return response.ok ? await response.json() : null;
  } catch (e) {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * A workbook's sheet (a file with several sheets is a multi-sheet): the one named in ?sheet=,
 * else the one named after the room (e.g. living-room or cards-living-room), else the first.
 */
function pickSheet(json, url, room) {
  if (!json || Array.isArray(json) || Array.isArray(json.data)) return { json, name: '' };
  const names = json[':names'] || Object.keys(json).filter((name) => !name.startsWith(':'));
  const wanted = new URL(url, window.location.href).searchParams.get('sheet');
  const name = [wanted, room, `cards-${room}`].find((sheet) => sheet && json[sheet]?.data)
    || names.find((sheet) => Array.isArray(json[sheet]?.data));
  return name ? { json: json[name], name } : { json: null, name: '' };
}

/** A sheet's rows, every page of it (a sheet sends `limit` rows at a time, `total` in all). */
async function loadSheet(url, room) {
  const records = [];
  const first = pickSheet(await fetchJson(url), url, room);
  const { name } = first;
  let { json } = first;
  while (json) {
    const rows = [json, json.data].find(Array.isArray) || [];
    records.push(...rows);
    const total = Number(json.total) || 0;
    const offset = (Number(json.offset) || 0) + rows.length;
    if (Array.isArray(json) || !rows.length || offset >= total) break;
    const next = new URL(url, window.location.href);
    if (name) next.searchParams.set('sheet', name);
    next.searchParams.set('offset', offset);
    next.searchParams.set('limit', rows.length);
    // eslint-disable-next-line no-await-in-loop
    ({ json } = pickSheet(await fetchJson(next.href), next.href, room));
  }
  return records;
}

const withRoom = (url, room) => url.replace(/\{(range|roomType)\}/g, encodeURIComponent(room || ''));

export default async function decorate(block) {
  const [room] = [...block.classList].filter((cls) => cls !== 'block' && cls !== NAME);
  const rooms = room ? [label(room)] : [];
  const list = el('ul', `${NAME}-list`);
  let endpoint = '';
  const rows = [...block.children];
  const used = new Set();
  rows.forEach((row, index) => {
    if (used.has(row)) return;
    const setting = readSetting(row, rows[index + 1]);
    if (setting) {
      if (setting.next) used.add(rows[index + 1]);
      if (setting.key === 'endpoint') endpoint = endpointOf(setting.value);
      return;
    }
    const data = readRow(row, rooms);
    if (data) list.append(buildCard(data));
  });
  block.replaceChildren(list);
  if (room) block.dataset.room = room;
  const announce = () => {
    document.dispatchEvent(new CustomEvent(CARDS_EVENT, { detail: { block } }));
  };

  // adds a sheet's cards, skipping those already on the page; true when some were added
  const addRecords = (records, base) => {
    const known = new Set([...document.querySelectorAll(`.${NAME}-card[data-key]`)]
      .map((card) => card.dataset.key));
    const fresh = records.map((record) => readRecord(record, rooms, base)).filter((data) => {
      const key = cardKey(data.link);
      if (!data.title || !data.link || known.has(key)) return false;
      known.add(key);
      return true;
    });
    fresh.forEach((data) => list.append(buildCard(data)));
    return fresh.length > 0;
  };

  // the endpoint's cards, after the authored ones
  if (endpoint) {
    block.dataset.source = 'api';
    const base = window.location.pathname.replace(/\.html$/, '');
    const url = withRoom(endpoint, room);
    const records = await loadSheet(url, room);
    // eslint-disable-next-line no-console
    if (!records.length) console.warn(`${NAME}: no cards from ${url}`);
    addRecords(records, base);
  } else {
    // the listing has shown every card: add the room's sheet cards, once
    let topped = false;
    document.addEventListener(MORE_EVENT, async (e) => {
      const { listing, detailBase = '' } = e.detail || {};
      if (topped || !room || !listing?.contains(block)) return;
      topped = true;
      const api = getMetadata('inspiration-api') || DEFAULT_API;
      if (addRecords(await loadSheet(withRoom(api, room), room), detailBase)) announce();
    });
  }

  announce();
}
