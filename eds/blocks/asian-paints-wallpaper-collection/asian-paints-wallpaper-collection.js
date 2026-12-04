/**
 * Asian Paints Wallpaper Collection
 *
 * Faithful port of the "Asian Paints Wallpaper Finder" prototype (utility bar, site header with
 * wishlist / cart, finder strip, ranked carousel, product dialog, wishlist / cart drawers, toast).
 * Only the data source changed: products come from the Asian Paints wallpaper listing data instead
 * of a static catalogue. Self-contained: no imports, no shared site code.
 *
 * Data source (DA row "Data Source"):
 *   - File (default): wallpapers.json next to this script, a snapshot of the listing API in the
 *     same format. Served from the site itself, so no cross-origin (CORS) request on any domain.
 *   - API: the live listing API (DA row "API URL"); if it can't be read (e.g. CORS on a domain the
 *     API doesn't allow, timeout, error), the block falls back to the file.
 * A "Data URL" row can point to another JSON file in the same format.
 */

const BLOCK = 'asian-paints-wallpaper-collection';

const DEFAULT_API_URL = 'https://beta.asianpaints.com/apcolourcatalogue/wallpaperlisting.json?path=/content/ap/en/home/wall-coverings/wallpaper-for-walls';
const DEFAULT_SITE_HOST = 'https://beta.asianpaints.com';
// static.asianpaints.com serves the same /content/dam paths as optimised JPEGs (~190 KB instead
// of ~2.4 MB PNG originals on beta.asianpaints.com).
const DEFAULT_IMAGE_HOST = 'https://static.asianpaints.com';
// snapshot of the listing API (same format), shipped with the block: same origin everywhere
const DEFAULT_DATA_URL = new URL('./wallpapers.json', import.meta.url).href;
const FETCH_TIMEOUT = 15000;
const LOGO_URL = new URL('./asian-paints-logo.svg', import.meta.url).href;
// intrinsic size of the catalogue room shots (all 5:4), used to reserve space before load
const IMAGE_WIDTH = 1260;
const IMAGE_HEIGHT = 1008;
const EAGER_CARDS = 3;

/** Paths on the site host used by the header, breadcrumbs and collection links. */
const PATHS = {
  home: '/',
  colours: '/colour-catalogue.html',
  wallpapers: '/wall-coverings/wallpaper-for-walls.html',
  inspiration: '/home-colour-guide.html',
};

/**
 * Editorial tagging rules: how API data becomes the finder's styles, moods and rooms.
 * Tune here. A rule matches when every condition it lists matches (any value of a list):
 * - colourCollections: filterTitle["Colour Collection"] (pastel | neutral | bold)
 * - shades: shadeFamily (blue, green, off white, ...)
 * - designStyles: filterTitle["design style"] (floral, plain textures, damask, ...)
 * The Design style dropdown itself is built from the data's design styles (see styleOptions).
 */
const TAGGING_RULES = {
  // ordered moods per Colour Collection; the first mood is the product's primary mood
  moods: {
    pastel: ['calm', 'fresh'],
    neutral: ['calm', 'elegant'],
    bold: ['expressive', 'elegant'],
  },
  moodFallback: ['calm'],
  // extra moods appended (in this order) when the rule matches
  extraMoods: [
    { mood: 'cosy', colourCollections: ['neutral'], shades: ['brown', 'yellow', 'orange', 'off white'] },
    { mood: 'cosy', colourCollections: ['bold'], shades: ['red', 'orange', 'brown'] },
    { mood: 'fresh', shades: ['green', 'blue'] },
    { mood: 'elegant', designStyles: ['damask', 'traditional'] },
  ],
  // rooms added when the rule matches
  rooms: [
    { rooms: ['bedroom', 'living', 'dining', 'explore'] },
    { rooms: ['kids'], colourCollections: ['pastel', 'bold'], designStyles: ['floral', 'abstract', 'geometric', 'stripes'] },
    { rooms: ['study'], colourCollections: ['neutral'] },
    { rooms: ['study'], designStyles: ['plain textures', 'material imitation', 'geometric', 'stripes'] },
  ],
  // which product image is shown for which room (images: room | detail | alternate)
  roomImages: { living: 'room', bedroom: 'detail', dining: 'alternate' },
};

/** Default texts; each key can be overridden by a block row of the same (case-insensitive) name. */
const TEXTS = {
  'skip link': 'Skip to wallpaper selection',
  'utility text': 'Har ghar kuch kehta hai.',
  'utility note': 'Wallpaper collection · Concept preview',
  'nav colours': 'Colours',
  'nav wallpapers': 'Wallpapers',
  'nav inspiration': 'Inspiration',
  'wishlist label': 'Wishlist',
  'cart label': 'Cart',
  'breadcrumb home': 'Home',
  'breadcrumb section': 'Wall coverings',
  'breadcrumb current': 'Wallpapers',
  title: 'Wallpaper Collection',
  intro: 'A little pattern. A little personality. A space that feels like you.',
  'explore link': 'Explore full collection',
  'finder title': 'Find your wallpaper',
  'finder subtitle': 'Made for your kind of space.',
  'room label': 'Room type',
  'mood label': 'Mood',
  'style label': 'Design style',
  'button label': 'Show wallpapers',
  'update label': 'Update results',
  'mobile hint': 'Swipe the strip to choose your room, mood and design style.',
  eyebrow: 'PICKED FOR YOUR SPACE',
  'results title': 'Wallpaper ideas for your {room}',
  'summary open': '{style} designs to explore. Save your favourites or add them to your cart.',
  'summary match': '{style} designs, with {mood} ideas first.',
  'summary no match': '{style} designs to explore. A close {mood} match isn’t in this selection yet.',
  'carousel note': 'Catalogue room imagery · Styling inspiration',
  'no results': 'No wallpapers in this design style yet. Try another style.',
  'loading text': 'Loading wallpapers…',
  'error text': 'Wallpapers couldn’t be loaded right now. Please try again later.',
  'empty text': 'No wallpapers are available right now.',
  'retry label': 'Try again',
  'collection footer': 'More patterns. More possibilities.',
  'browse link': 'Browse all Asian Paints wallpapers',
  'footer title': 'Asian Paints · Wallpaper Collection',
  'footer note': 'Interactive concept. Cart and wishlist are saved in this browser. View products on Asian Paints for current prices and purchase.',
  'add label': 'Add to cart',
  'save label': 'Wishlist',
  'saved label': 'Saved',
  'product link': 'View on Asian Paints',
  'detail note': 'Official catalogue room imagery. Decor is shown for inspiration. See Asian Paints for specifications, current pricing and availability.',
  'wishlist title': 'Your wishlist',
  'wishlist intro': 'A home for your favourite designs.',
  'wishlist empty title': 'Your wishlist is waiting',
  'wishlist empty text': 'Tap Wishlist beneath a wallpaper to save it here.',
  'cart title': 'Your wallpaper cart',
  'cart empty title': 'A fresh start for your walls',
  'cart empty text': 'Add wallpapers from the collection to see them here.',
  'cart note': 'Prototype cart. Continue on Asian Paints for pricing and purchase.',
  'continue label': 'Continue browsing',
};

/**
 * Finder options; ids are fixed (ranking + storage), labels are authorable via "<Key> Options".
 * Room and Mood are fixed lists. Design style is built from the loaded data (styleOptions); the
 * style list below is only used before the data has loaded.
 */
const OPTIONS = {
  room: [
    { id: 'bedroom', label: 'Bedroom' }, { id: 'living', label: 'Living room' },
    { id: 'dining', label: 'Dining room' }, { id: 'kids', label: 'Kids’ room' },
    { id: 'study', label: 'Study / home office' }, { id: 'explore', label: 'Just exploring' },
  ],
  mood: [
    { id: 'calm', label: 'Calm & serene' }, { id: 'cosy', label: 'Warm & cosy' },
    { id: 'fresh', label: 'Fresh & natural' }, { id: 'elegant', label: 'Elegant & luxurious' },
    { id: 'expressive', label: 'Bold & expressive' }, { id: 'open', label: 'Open to ideas' },
  ],
  // the data's design styles (most common first); replaced by the loaded data's own list
  style: [
    { id: 'abstract', label: 'Abstract' }, { id: 'floral', label: 'Floral' },
    { id: 'stripes', label: 'Stripes' }, { id: 'geometric', label: 'Geometric' },
    { id: 'plain textures', label: 'Plain textures' }, { id: 'traditional', label: 'Traditional' },
    { id: 'damask', label: 'Damask' }, { id: 'material imitation', label: 'Material imitation' },
  ],
};

const ICONS = {
  heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z"/>',
  bag: '<path d="M5 7h14l1 14H4L5 7Z"/><path d="M8 8V6a4 4 0 0 1 8 0v2"/>',
  sparkle: '<path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5L12 3Z"/><path d="m20 2 .5 1.5L22 4l-1.5.5L20 6l-.5-1.5L18 4l1.5-.5L20 2Z"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  'chevron-left': '<path d="m15 5-7 7 7 7"/>',
  'chevron-right': '<path d="m9 5 7 7-7 7"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  trash: '<path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
};

const ESCAPES = {
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
};
const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (ch) => ESCAPES[ch]);
const icon = (name) => `<span class="icon" aria-hidden="true"><svg viewBox="0 0 24 24">${ICONS[name] || ICONS.sparkle}</svg></span>`;
const fill = (template, values) => template.replace(/\{(\w+)\}/g, (match, key) => (key in values ? values[key] : match));

let instanceCount = 0;

/* ---------- authoring ---------- */

const toKey = (text) => String(text || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const cellText = (cell) => (cell ? cell.textContent.trim().replace(/\s+/g, ' ') : '');
const isHidden = (value) => /^(hide|hidden|no|false|off|none)$/i.test((value || '').trim());

/** Entries of an options cell: list items, paragraphs, or "|" / line separated text. */
function cellEntries(cell) {
  const items = [...cell.querySelectorAll('li')];
  if (items.length) return items.map(cellText);
  const paragraphs = [...cell.querySelectorAll('p')];
  if (paragraphs.length > 1) return paragraphs.map(cellText);
  return cell.textContent.split(/\||\n/).map((text) => text.trim());
}

/** Authored labels for one select: "id: Label" entries, or labels in the default order. */
function optionLabels(key, cell) {
  const defaults = OPTIONS[key];
  if (!cell) return defaults;
  const entries = cellEntries(cell).filter(Boolean);
  const byId = {};
  entries.forEach((entry, index) => {
    const pair = entry.match(/^([a-z]+)\s*[:=]\s*(.+)$/);
    if (pair && defaults.some((option) => option.id === pair[1])) byId[pair[1]] = pair[2].trim();
    else if (!pair && defaults[index]) byId[defaults[index].id] = entry;
  });
  return defaults.map((option) => ({ id: option.id, label: byId[option.id] || option.label }));
}

function normaliseHost(value, fallback) {
  const text = (value || '').trim().replace(/\/+$/, '');
  if (!text) return fallback;
  return /^https?:\/\//i.test(text) ? text : `https://${text}`;
}

/** Reads the "Label | Value" rows of the block. */
function readConfig(block) {
  const rows = {};
  [...block.children].forEach((row) => {
    const [label, value] = [...row.children];
    const key = toKey(cellText(label));
    if (key && value) rows[key] = value;
  });
  const text = (key) => (rows[key] ? cellText(rows[key]) : '');
  const url = (key) => {
    const link = rows[key]?.querySelector('a[href]');
    return link ? link.getAttribute('href') : text(key);
  };
  const texts = {};
  Object.keys(TEXTS).forEach((key) => { texts[key] = text(key) || TEXTS[key]; });
  return {
    apiUrl: url('api url') || DEFAULT_API_URL,
    dataUrl: url('data url') || DEFAULT_DATA_URL,
    // "API" = live API first, then the file; anything else (default) = the file only
    useApi: /^api\b/i.test(text('data source')),
    siteHost: normaliseHost(url('site host'), DEFAULT_SITE_HOST),
    imageHost: normaliseHost(url('image host'), DEFAULT_IMAGE_HOST),
    showHeader: !isHidden(text('header')),
    showFooter: !isHidden(text('footer note')),
    // "Show Results": On submit (default, the form first) or On load (results straight away)
    resultsOnLoad: /\bload\b/i.test(text('show results')),
    texts,
    options: {
      room: optionLabels('room', rows['room options']),
      mood: optionLabels('mood', rows['mood options']),
      style: optionLabels('style', rows['style options']),
    },
    styleOptionsCell: rows['style options'],
  };
}

/* ---------- data: API item -> prototype product shape ---------- */

const AP_HOST = /^https?:\/\/(?:www\.|beta\.)?asianpaints\.com(?=[/?#]|$)/i;

/** Absolute URL on the site host; asianpaints.com / www / beta hosts are rewritten, paths kept. */
function siteUrl(host, value = '/') {
  const path = String(value || '/').trim();
  if (AP_HOST.test(path)) return path.replace(AP_HOST, host);
  if (/^(https?:)?\/\//i.test(path)) return path;
  return `${host}${path.startsWith('/') ? '' : '/'}${path}`;
}

function imageUrl(host, src) {
  const path = String(src || '').trim();
  if (!path) return '';
  if (/^(https?:)?\/\//i.test(path)) return path;
  return `${host}${path.startsWith('/') ? '' : '/'}${path}`;
}

const titleCase = (text) => String(text || '').replace(/\b[a-z]/g, (ch) => ch.toUpperCase());
const capitalise = (text) => String(text || '').replace(/^[a-z]/, (ch) => ch.toUpperCase());
const lower = (list) => (Array.isArray(list) ? list : [])
  .map((value) => String(value).trim().toLowerCase())
  .filter(Boolean);

/**
 * Splits an entity name into collection prefix, design name and colour, e.g.
 * "Lines & Layers 1 - Woven Whisper - Powder Blue", "Ador-Medley-Morning Leaf-Mint & Ivory",
 * "Sabyasachi Chapter IV: Paris-Calcutta - Indigo".
 */
function splitName(entityName) {
  const full = String(entityName || '').trim();
  let parts = full.split(/\s+[-–—]\s+/).map((part) => part.trim()).filter(Boolean);
  if (parts.length === 1) parts = full.split(/\s*[-–—]\s*/).map((part) => part.trim()).filter(Boolean);
  if (parts.length >= 3) {
    return {
      prefix: parts.slice(0, -2).join(' - '),
      name: parts[parts.length - 2],
      colour: parts[parts.length - 1],
    };
  }
  if (parts.length === 2) {
    const [first, colour] = parts;
    const name = first.includes(':') ? first.slice(first.indexOf(':') + 1).trim() : first;
    return { prefix: first, name: name || first, colour };
  }
  return { prefix: '', name: full, colour: '' };
}

/** Does a tagging rule match the product facts? */
function ruleMatches(rule, facts) {
  const checks = [
    ['colourCollections', facts.colourCollections],
    ['shades', [facts.shade]],
    ['designStyles', facts.designStyles],
  ];
  return checks.every(([name, values]) => !rule[name]
    || rule[name].some((wanted) => values.includes(wanted)));
}

function mapProduct(item, config) {
  const id = String(item?.entityCode || '').trim();
  if (!id) return null;
  const images = {};
  const room = item.swatchImageInfo?.src || item.swatchImage;
  const detail = item.roomTypeTwoImageInfo?.src;
  const alternate = item.roomTypeThreeImageInfo?.src;
  if (room) images.room = imageUrl(config.imageHost, room);
  if (detail) images.detail = imageUrl(config.imageHost, detail);
  if (alternate) images.alternate = imageUrl(config.imageHost, alternate);
  if (!Object.keys(images).length) return null;

  const filters = item.filterTitle || {};
  const designStyles = lower(filters['design style']);
  const colourCollections = lower(filters['Colour Collection']);
  const shade = String(item.shadeFamily || '').trim().toLowerCase();
  // the product's own design styles from the data (these are the Design style dropdown's values)
  const styles = [...new Set(designStyles)];
  const facts = { designStyles, colourCollections, shade };

  const moods = colourCollections.flatMap((collection) => TAGGING_RULES.moods[collection] || []);
  if (!moods.length) moods.push(...TAGGING_RULES.moodFallback);
  TAGGING_RULES.extraMoods.forEach((rule) => {
    if (ruleMatches(rule, facts)) moods.push(rule.mood);
  });
  const rooms = TAGGING_RULES.rooms.filter((rule) => ruleMatches(rule, facts))
    .flatMap((rule) => rule.rooms);

  const fullName = String(item.entityName || id).trim();
  const parts = splitName(fullName);
  const collection = String(item.collectionName || '').trim() || parts.prefix || parts.name;
  const colour = parts.colour || titleCase(shade);
  const officialStyles = (Array.isArray(filters['design style']) ? filters['design style'] : []).map(String);
  const roomImages = {};
  Object.entries(TAGGING_RULES.roomImages).forEach(([roomId, key]) => {
    if (images[key]) roomImages[roomId] = key;
  });

  return {
    id,
    name: parts.name || fullName,
    colour,
    fullName,
    collection,
    url: siteUrl(config.siteHost, item.pageUrl || PATHS.wallpapers),
    styles,
    officialStyles,
    moods: [...new Set(moods)],
    rooms: [...new Set(rooms)],
    images,
    roomImages,
    description: `${capitalise(officialStyles[0] || 'wallpaper')} design in ${colour} from the ${collection} collection`,
    observedColours: shade ? [shade] : [],
  };
}

/** Reads one listing JSON (API or file); throws when it can't be read or has no list. */
async function fetchListing(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT);
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    const list = data?.listingPageDetailPojoList;
    if (!Array.isArray(list) || !list.length) throw new Error('No wallpapers in the data');
    return list;
  } finally {
    clearTimeout(timer);
  }
}

async function loadCatalogue(config) {
  let items;
  if (config.useApi) {
    try {
      items = await fetchListing(config.apiUrl);
    } catch (e) {
      // the API can't be read from this domain (CORS), timed out or failed: use the file
      items = null;
    }
  }
  if (!items) items = await fetchListing(config.dataUrl);
  const seen = new Set();
  return items.map((item) => mapProduct(item, config)).filter((product) => {
    if (!product || seen.has(product.id)) return false;
    seen.add(product.id);
    return true;
  });
}

/* ---------- markup (structure and classes as in the prototype; ids prefixed) ---------- */

function selectField(uid, key, labelText, options) {
  return `<div class="select-field"><label for="${uid}-${key}-select">${esc(labelText)}</label><div class="select-wrap"><select id="${uid}-${key}-select" name="${key}">${options.map((option) => `<option value="${option.id}">${esc(option.label)}</option>`).join('')}</select><span class="select-chevron" aria-hidden="true"></span></div></div>`;
}

function markup(uid, config) {
  const t = config.texts;
  const site = (path) => esc(siteUrl(config.siteHost, path));
  const ext = 'target="_blank" rel="noopener noreferrer"';
  // <div role="banner">, not <header>: the site's global `header` / `header nav` styles would apply
  const header = config.showHeader ? `<a class="skip-link" href="#${uid}-wallpaper-finder">${esc(t['skip link'])}</a><div class="utility-bar"><span>${esc(t['utility text'])}</span><span>${esc(t['utility note'])}</span></div><div class="site-header" role="banner"><a class="brand" href="${site(PATHS.home)}" ${ext} aria-label="Asian Paints home"><img src="${esc(LOGO_URL)}" alt="asianpaints" width="111" height="29"></a><nav class="main-nav" aria-label="Main navigation"><a href="${site(PATHS.colours)}" ${ext}>${esc(t['nav colours'])}</a><a class="active" href="${site(PATHS.wallpapers)}" ${ext}>${esc(t['nav wallpapers'])}</a><a href="${site(PATHS.inspiration)}" ${ext}>${esc(t['nav inspiration'])}</a></nav><div class="header-actions"><button type="button" id="${uid}-wishlist-trigger" class="header-action" aria-haspopup="dialog" aria-label="Open wishlist"><span class="icon" data-icon="heart" aria-hidden="true"></span><span class="action-label">${esc(t['wishlist label'])}</span><span class="count" id="${uid}-wishlist-count">0</span></button><button type="button" id="${uid}-cart-trigger" class="header-action" aria-haspopup="dialog" aria-label="Open cart"><span class="icon" data-icon="bag" aria-hidden="true"></span><span class="action-label">${esc(t['cart label'])}</span><span class="count" id="${uid}-cart-count">0</span></button></div></div>` : '';
  // a <div>, not <footer>: EDS loads the site footer into the first <footer> element of the page
  const footer = config.showFooter ? `<div class="site-footer"><span>${esc(t['footer title'])}</span><p>${esc(t['footer note'])}</p></div>` : '';
  return `${header}<div class="page-main"><div class="breadcrumbs"><a href="${site(PATHS.home)}" ${ext}>${esc(t['breadcrumb home'])}</a><span>/</span><span>${esc(t['breadcrumb section'])}</span><span>/</span><span>${esc(t['breadcrumb current'])}</span></div><div class="page-heading"><div><h1>${esc(t.title)}</h1><p>${esc(t.intro)}</p></div><a class="catalogue-link" href="${site(PATHS.wallpapers)}" ${ext}>${esc(t['explore link'])}</a></div><section class="wallpaper-module" id="${uid}-wallpaper-finder" aria-label="Find wallpaper by room, mood and design style"><div class="finder-scroll" tabindex="0" role="region" aria-label="Wallpaper preferences. Swipe horizontally on a small screen."><form class="finder-strip" id="${uid}-finder-form"><div class="strip-heading"><span class="strip-icon" data-icon="sparkle" aria-hidden="true"></span><div><h2>${esc(t['finder title'])}</h2><p>${esc(t['finder subtitle'])}</p></div></div>${selectField(uid, 'room', t['room label'], config.options.room)}${selectField(uid, 'mood', t['mood label'], config.options.mood)}${selectField(uid, 'style', t['style label'], config.options.style)}<button type="submit" id="${uid}-find-btn" class="btn btn-primary find-button">${esc(t['button label'])}</button></form></div><p class="mobile-hint">${esc(t['mobile hint'])}</p><section class="recommendations" id="${uid}-recommendations" aria-labelledby="${uid}-recommendation-title"${config.resultsOnLoad ? '' : ' hidden'}><div class="recommendation-header"><div><p class="eyebrow">${esc(t.eyebrow)}</p><h2 id="${uid}-recommendation-title" tabindex="-1"></h2><p id="${uid}-recommendation-summary" class="recommendation-summary" aria-live="polite"></p></div><div class="carousel-controls"><span id="${uid}-result-count" class="result-count"></span><button id="${uid}-previous-products" class="carousel-arrow" type="button" aria-label="Previous wallpapers" aria-controls="${uid}-result-track"><span class="icon" data-icon="chevron-left" aria-hidden="true"></span></button><button id="${uid}-next-products" class="carousel-arrow" type="button" aria-label="Next wallpapers" aria-controls="${uid}-result-track"><span class="icon" data-icon="chevron-right" aria-hidden="true"></span></button></div></div><div id="${uid}-result-track" class="result-track" role="region" aria-roledescription="carousel" aria-label="Recommended wallpapers" tabindex="0"></div><div class="carousel-footer"><p>${esc(t['carousel note'])}</p><span id="${uid}-carousel-position" class="carousel-position" aria-live="polite"></span></div></section></section><div class="collection-footer"><p>${esc(t['collection footer'])}</p><a class="catalogue-link" href="${site(PATHS.wallpapers)}" ${ext}>${esc(t['browse link'])}</a></div></div>${footer}<dialog id="${uid}-product-dialog" class="product-dialog" aria-labelledby="${uid}-product-dialog-title"></dialog><dialog id="${uid}-wishlist-dialog" class="drawer-dialog" aria-labelledby="${uid}-wishlist-title"></dialog><dialog id="${uid}-cart-dialog" class="drawer-dialog" aria-labelledby="${uid}-cart-title"></dialog><div id="${uid}-toast" class="toast" role="status" aria-live="polite"></div>`;
}

/**
 * Design style options from the data: every design style the wallpapers have, most common first.
 * Labels: "Style Options" row entries written as "<design style>: <label>" (e.g.
 * "plain textures: Soft textures"), else the design style itself with a capital letter.
 */
function styleOptions(catalogue, cell) {
  const counts = new Map();
  catalogue.forEach((product) => product.styles.forEach((style) => {
    counts.set(style, (counts.get(style) || 0) + 1);
  }));
  const authored = {};
  if (cell) {
    cellEntries(cell).filter(Boolean).forEach((entry) => {
      const pair = entry.match(/^([^:=]+?)\s*[:=]\s*(.+)$/);
      if (pair) authored[pair[1].trim().toLowerCase()] = pair[2].trim();
    });
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([id]) => ({ id, label: authored[id] || capitalise(id) }));
}

/* ---------- shared journey helpers ---------- */

const KEYS = Object.keys(OPTIONS);
const DEFAULT_ANSWERS = { room: 'bedroom', mood: 'calm', style: 'floral' };
const JOURNEY_KEY = 'ap-wallpaper-journey-v1';
const WISHLIST_KEY = 'ap-wallpaper-shortlist-v1';
const CART_KEY = 'ap-wallpaper-cart-v1';

const storage = {
  get(key, session = false) {
    try {
      return JSON.parse((session ? sessionStorage : localStorage).getItem(key));
    } catch { return null; }
  },
  set(key, value, session = false) {
    try {
      (session ? sessionStorage : localStorage).setItem(key, JSON.stringify(value));
      return true;
    } catch { return false; }
  },
};

const validAnswer = (key, value, options = OPTIONS) => (options[key] || [])
  .some((option) => option.id === value);

/** The default answer for a key: the usual default when it is an option, else the first option. */
const defaultAnswer = (key, options = OPTIONS) => (validAnswer(key, DEFAULT_ANSWERS[key], options)
  ? DEFAULT_ANSWERS[key] : options[key]?.[0]?.id);

function restoredAnswers(options = OPTIONS) {
  const restored = storage.get(JOURNEY_KEY, true)?.answers;
  return Object.fromEntries(KEYS.map((key) => [
    key, validAnswer(key, restored?.[key], options) ? restored[key] : defaultAnswer(key, options),
  ]));
}

function roomNameFor(answers, label) {
  if (answers.room === 'explore') return 'space';
  if (answers.room === 'study') return 'study';
  return label('room').toLowerCase();
}

function hydrateIcons(root) {
  root.querySelectorAll('[data-icon]').forEach((element) => {
    element.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[element.dataset.icon] || ICONS.sparkle}</svg>`;
  });
}

/** Passes the visible page width (without the scrollbar, unlike 100vw) to CSS for the breakout. */
let viewportTracked = false;
function trackViewportWidth() {
  if (viewportTracked) return;
  viewportTracked = true;
  const root = document.documentElement;
  const update = () => root.style.setProperty(`--${BLOCK}-viewport`, `${root.clientWidth}px`);
  update();
  window.addEventListener('resize', update, { passive: true });
}

/* ---------- the prototype app, unchanged apart from block scoping and loaded data ---------- */

function startApp(block, uid, config, catalogue) {
  const t = config.texts;
  const { options } = config;
  const byId = new Map(catalogue.map((product) => [product.id, product]));
  const $ = (id) => block.querySelector(`#${uid}-${id}`);
  const keys = KEYS;
  const defaults = Object.fromEntries(KEYS.map((key) => [key, defaultAnswer(key, options)]));
  const journeyKey = JOURNEY_KEY;
  const wishlistKey = WISHLIST_KEY;
  const cartKey = CART_KEY;
  let answers = restoredAnswers(options);
  const cleanWishlist = (value) => new Set(Array.isArray(value)
    ? value.filter((id) => byId.has(id)) : []);
  function cleanCart(value) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return new Map();
    return new Map(Object.entries(value)
      .filter(([id, quantity]) => byId.has(id) && Number.isInteger(quantity) && quantity > 0)
      .map(([id, quantity]) => [id, Math.min(99, quantity)]));
  }
  let wishlist = cleanWishlist(storage.get(wishlistKey));
  let cart = cleanCart(storage.get(cartKey));
  let currentResults = [];
  let toastTimer;
  let carouselFrame = 0;
  let bodyOverflow = '';
  const dialogReturnFocus = new WeakMap();
  const rail = $('result-track');
  const findButton = $('find-btn');
  const toastElement = $('toast');
  const defaultButtonLabel = findButton.textContent.trim() || 'Find wallpapers';
  const label = (key, value = answers[key]) => options[key]
    .find((option) => option.id === value)?.label || '';
  const cartCount = () => [...cart.values()].reduce((sum, quantity) => sum + quantity, 0);
  const motion = () => (window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth');
  const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;
  const setText = (id, text) => { const element = $(id); if (element) element.textContent = text; };

  function track(action, details = {}) {
    document.dispatchEvent(new CustomEvent('wallpaper_finder_event', { detail: { action, ...details } }));
  }
  function toast(message) {
    toastElement.textContent = message;
    toastElement.classList.add('visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastElement.classList.remove('visible'), 2800);
  }
  function imageFor(product, room = answers.room) {
    return product.images[product.roomImages?.[room]]
      || product.images.room || Object.values(product.images)[0];
  }
  function moodScore(product, mood) {
    if (product.moods[0] === mood) return 20;
    return product.moods.includes(mood) ? 10 : 0;
  }
  function rank(selectedAnswers) {
    const ranked = catalogue.filter((product) => product.styles.includes(selectedAnswers.style))
      .map((product, order) => ({
        product,
        order,
        score: moodScore(product, selectedAnswers.mood)
          + (product.rooms.includes(selectedAnswers.room) ? 5 : 0),
      }))
      .sort((a, b) => b.score - a.score || a.order - b.order);
    const distinct = [];
    const colourways = [];
    const seen = new Set();
    ranked.forEach(({ product }) => {
      if (seen.has(product.name)) colourways.push(product);
      else { seen.add(product.name); distinct.push(product); }
    });
    return [...distinct, ...colourways];
  }
  function reason(product) {
    const description = `${product.description.replace(/[.;]$/, '')}.`;
    if (!product.styles.includes(answers.style) || answers.mood === 'open') return description;
    if (!product.moods.includes(answers.mood)) return `${description} Another take on your chosen style.`;
    const moodCopy = {
      calm: 'A gentle, restful look.', cosy: 'A warm, welcoming look.', fresh: 'A nature-inspired feel.', elegant: 'A refined, decorative backdrop.', expressive: 'A confident touch of personality.',
    };
    return `${description} ${moodCopy[answers.mood]}`;
  }
  function wishlistButton(product) {
    const saved = wishlist.has(product.id);
    return `<button type="button" class="btn wishlist-button${saved ? ' saved' : ''}" data-wishlist="${esc(product.id)}" aria-pressed="${saved}" aria-label="${saved ? 'Remove' : 'Save'} ${esc(product.name)} ${saved ? 'from' : 'to'} wishlist">${icon('heart')}<span>${esc(saved ? t['saved label'] : t['save label'])}</span></button>`;
  }
  function addButton(product, extra = '') {
    return `<button type="button" class="btn btn-primary add-cart" data-add-cart="${esc(product.id)}" aria-label="Add ${esc(product.name)} to cart" ${extra}>${icon('bag')}<span>${esc(t['add label'])}</span></button>`;
  }
  function productCard(product, index) {
    const loading = index < EAGER_CARDS ? 'eager' : 'lazy';
    return `<article class="product-card" data-product-id="${esc(product.id)}"><button type="button" class="product-media" data-detail="${esc(product.id)}" aria-label="View details for ${esc(product.name)}"><img class="product-image" src="${esc(imageFor(product))}" alt="${esc(`${product.name} in ${product.colour} — Asian Paints catalogue room image`)}" width="${IMAGE_WIDTH}" height="${IMAGE_HEIGHT}" loading="${loading}" decoding="async"></button><div class="product-body"><p class="product-collection">${esc(product.collection)}</p><h3><button type="button" class="product-name" data-detail="${esc(product.id)}">${esc(product.name)}</button></h3><p class="product-colour">${esc(product.colour)}</p><p class="product-reason">${esc(reason(product))}</p></div><div class="product-actions">${addButton(product)}${wishlistButton(product)}</div></article>`;
  }
  function syncActions() {
    setText('wishlist-count', wishlist.size);
    setText('cart-count', cartCount());
    $('wishlist-trigger')?.setAttribute('aria-label', `Wishlist, ${plural(wishlist.size, 'saved wallpaper')}`);
    $('cart-trigger')?.setAttribute('aria-label', `Cart, ${plural(cartCount(), 'item')}`);
    block.querySelectorAll('[data-wishlist]').forEach((button) => {
      const product = byId.get(button.dataset.wishlist);
      if (!product) return;
      const saved = wishlist.has(product.id);
      button.classList.toggle('saved', saved);
      button.setAttribute('aria-pressed', String(saved));
      button.setAttribute('aria-label', `${saved ? 'Remove' : 'Save'} ${product.name} ${saved ? 'from' : 'to'} wishlist`);
      button.innerHTML = `${icon('heart')}<span>${esc(saved ? t['saved label'] : t['save label'])}</span>`;
    });
    block.querySelectorAll('[data-add-cart]').forEach((button) => {
      const product = byId.get(button.dataset.addCart);
      if (!product) return;
      const quantity = cart.get(product.id) || 0;
      button.disabled = quantity >= 99;
      button.setAttribute('aria-label', quantity >= 99 ? `${product.name}: maximum quantity reached` : `Add ${product.name} to cart${quantity ? `, ${quantity} currently in cart` : ''}`);
    });
  }
  let resultsShown = config.resultsOnLoad;
  function updatePending() {
    // "Update results" only makes sense once results are on screen
    const pending = resultsShown && keys.some((key) => $(`${key}-select`).value !== answers[key]);
    findButton.textContent = pending ? t['update label'] : defaultButtonLabel;
    findButton.classList.toggle('pending', pending);
  }
  function carouselState() {
    const cards = [...rail.querySelectorAll('.product-card')];
    const rect = rail.getBoundingClientRect();
    const left = rect.left + rail.clientLeft;
    const right = left + rail.clientWidth;
    const visible = [];
    cards.forEach((card, index) => {
      const box = card.getBoundingClientRect();
      const overlap = Math.max(0, Math.min(box.right, right) - Math.max(box.left, left));
      if (box.width > 0 && overlap >= box.width * 0.5) visible.push(index);
    });
    return {
      cards, visible, left, maxScroll: Math.max(0, rail.scrollWidth - rail.clientWidth),
    };
  }
  function updateCarousel() {
    const { cards, visible, maxScroll } = carouselState();
    $('previous-products').disabled = !cards.length || rail.scrollLeft <= 2;
    $('next-products').disabled = !cards.length || rail.scrollLeft >= maxScroll - 2;
    const first = visible[0] ?? 0;
    const last = visible[visible.length - 1] ?? first;
    const range = first === last ? first + 1 : `${first + 1}–${last + 1}`;
    $('carousel-position').textContent = cards.length ? `${range} of ${cards.length}` : '0 of 0';
  }
  function scheduleCarouselUpdate() {
    if (carouselFrame) return;
    carouselFrame = requestAnimationFrame(() => { carouselFrame = 0; updateCarousel(); });
  }
  function summaryFor(moodMatches) {
    const values = { style: label('style'), mood: label('mood').toLowerCase() };
    if (answers.mood === 'open') return fill(t['summary open'], values);
    return fill(moodMatches > 0 ? t['summary match'] : t['summary no match'], values);
  }
  function renderResults(announce = false) {
    currentResults = rank(answers);
    const moodMatches = currentResults
      .filter((product) => product.moods.includes(answers.mood)).length;
    $('recommendation-title').textContent = fill(t['results title'], { room: roomNameFor(answers, label) });
    $('recommendation-summary').textContent = summaryFor(moodMatches);
    $('result-count').textContent = plural(currentResults.length, 'wallpaper');
    rail.innerHTML = currentResults.length ? currentResults.map(productCard).join('') : `<div class="empty-state"><p>${esc(t['no results'])}</p></div>`;
    rail.scrollLeft = 0;
    storage.set(journeyKey, { answers, step: 2, results: true }, true);
    updatePending();
    syncActions();
    scheduleCarouselUpdate();
    if (announce) {
      toast(`${currentResults.length} wallpapers for your selection`);
      track('recommendations_viewed', { ...answers, product_ids: currentResults.map((product) => product.id) });
    }
  }
  function moveCarousel(direction) {
    const {
      cards, visible, left, maxScroll,
    } = carouselState();
    if (!cards.length) return;
    const first = visible[0] ?? 0;
    const targetIndex = Math.max(0, Math.min(
      cards.length - 1,
      first + direction * Math.max(1, visible.length),
    ));
    const padding = parseFloat(getComputedStyle(rail).scrollPaddingLeft) || 0;
    const offset = cards[targetIndex].getBoundingClientRect().left - left - padding;
    const target = Math.max(0, Math.min(maxScroll, rail.scrollLeft + offset));
    rail.scrollTo({ left: target, behavior: motion() });
    scheduleCarouselUpdate();
  }
  function openDialog(dialog) {
    if (dialog.open) return;
    if (!document.querySelector('dialog[open]')) bodyOverflow = document.body.style.overflow;
    dialogReturnFocus.set(dialog, document.activeElement);
    dialog.showModal();
    document.body.style.overflow = 'hidden';
  }
  function replaceDrawer(dialog, html) {
    const active = dialog.contains(document.activeElement) ? document.activeElement : null;
    const focusKey = active?.dataset.focusKey;
    const previousItem = active?.closest('.drawer-item');
    const previousIndex = previousItem ? [...dialog.querySelectorAll('.drawer-item')].indexOf(previousItem) : 0;
    dialog.innerHTML = html;
    if (dialog.open && active) {
      const match = [...dialog.querySelectorAll('[data-focus-key]')]
        .find((element) => element.dataset.focusKey === focusKey && !element.disabled);
      const items = [...dialog.querySelectorAll('.drawer-item')];
      const fallbackItem = items[Math.min(previousIndex, items.length - 1)];
      (match || fallbackItem?.querySelector('button:not([disabled]), a') || dialog.querySelector('.dialog-close'))?.focus({ preventScroll: true });
    }
  }
  const closeButton = (id, name) => `<button type="button" class="dialog-close" data-close="${uid}-${id}" data-focus-key="close" aria-label="Close ${name}">${icon('close')}</button>`;
  const officialLink = (product) => `<a href="${esc(product.url)}" target="_blank" rel="noopener noreferrer" data-product-link="${esc(product.id)}">${esc(t['product link'])}</a>`;
  function openProduct(id) {
    const product = byId.get(id);
    if (!product) return;
    const dialog = $('product-dialog');
    dialog.setAttribute('aria-labelledby', `${uid}-product-dialog-title`);
    dialog.innerHTML = `${closeButton('product-dialog', 'product details')}<div class="product-detail"><img class="detail-image" src="${esc(imageFor(product))}" alt="${esc(product.fullName)}" width="${IMAGE_WIDTH}" height="${IMAGE_HEIGHT}"><div class="detail-body"><p class="product-collection">${esc(product.collection)}</p><h2 id="${uid}-product-dialog-title">${esc(product.name)}</h2><p class="product-colour">${esc(product.colour)}</p><p class="product-reason">${esc(reason(product))}</p><div class="product-tags">${product.officialStyles.map((style) => `<span>${esc(style)}</span>`).join('')}</div><p class="detail-meta">Product code: ${esc(product.id)}</p><div class="product-actions">${addButton(product)}${wishlistButton(product)}</div><p class="official-product-link">${officialLink(product)}</p><p class="detail-note">${esc(t['detail note'])}</p></div></div>`;
    syncActions();
    openDialog(dialog);
    track('design_opened', { product_id: id });
  }
  function renderWishlist() {
    const products = [...wishlist].map((id) => byId.get(id)).filter(Boolean);
    const dialog = $('wishlist-dialog');
    dialog.setAttribute('aria-labelledby', `${uid}-wishlist-title`);
    const items = products.map((product) => `<article class="drawer-item" data-item-id="${esc(product.id)}"><img class="item-image" src="${esc(imageFor(product))}" alt="${esc(product.name)}"><div class="item-info"><h3>${esc(product.name)}</h3><p>${esc(product.colour)}</p><small>${esc(product.collection)}</small>${officialLink(product)}</div><div class="item-controls">${addButton(product, `data-focus-key="wish-add-${esc(product.id)}"`)}<button type="button" class="remove-item" data-wishlist-remove="${esc(product.id)}" data-focus-key="wish-remove-${esc(product.id)}" aria-label="Remove ${esc(product.name)} from wishlist">${icon('trash')}Remove</button></div></article>`).join('');
    const intro = products.length ? `${plural(products.length, 'wallpaper')} you love.` : t['wishlist intro'];
    const body = products.length ? `<div class="drawer-items">${items}</div>` : `<div class="empty-state">${icon('heart')}<h3>${esc(t['wishlist empty title'])}</h3><p>${esc(t['wishlist empty text'])}</p></div>`;
    replaceDrawer(dialog, `${closeButton('wishlist-dialog', 'wishlist')}<div class="drawer-header"><h2 id="${uid}-wishlist-title">${esc(t['wishlist title'])}</h2><p>${esc(intro)}</p></div>${body}<div class="drawer-footer"><button type="button" class="btn btn-outline" data-close="${uid}-wishlist-dialog" data-focus-key="continue">${esc(t['continue label'])}</button></div>`);
    syncActions();
  }
  function renderCart() {
    const items = [...cart].map(([id, quantity]) => {
      const product = byId.get(id);
      return `<article class="drawer-item" data-item-id="${esc(id)}"><img class="item-image" src="${esc(imageFor(product))}" alt="${esc(product.name)}"><div class="item-info"><h3>${esc(product.name)}</h3><p>${esc(product.colour)}</p><small>${esc(product.collection)}</small>${officialLink(product)}</div><div class="item-controls"><div class="quantity-control" role="group" aria-label="Quantity for ${esc(product.name)}"><button type="button" data-cart-change="${esc(id)}" data-delta="-1" data-focus-key="cart-minus-${esc(id)}" aria-label="Decrease quantity of ${esc(product.name)}" ${quantity <= 1 ? 'disabled' : ''}>${icon('minus')}</button><span aria-label="${plural(quantity, 'item')}">${quantity}</span><button type="button" data-cart-change="${esc(id)}" data-delta="1" data-focus-key="cart-plus-${esc(id)}" aria-label="Increase quantity of ${esc(product.name)}" ${quantity >= 99 ? 'disabled' : ''}>${icon('plus')}</button></div><button type="button" class="remove-item" data-cart-remove="${esc(id)}" data-focus-key="cart-remove-${esc(id)}" aria-label="Remove ${esc(product.name)} from cart">${icon('trash')}Remove</button></div></article>`;
    }).join('');
    const dialog = $('cart-dialog');
    dialog.setAttribute('aria-labelledby', `${uid}-cart-title`);
    const designs = cart.size > 0 ? ` · ${plural(cart.size, 'design')}` : '';
    const body = cart.size ? `<div class="drawer-items">${items}</div>` : `<div class="empty-state">${icon('bag')}<h3>${esc(t['cart empty title'])}</h3><p>${esc(t['cart empty text'])}</p></div>`;
    replaceDrawer(dialog, `${closeButton('cart-dialog', 'cart')}<div class="drawer-header"><h2 id="${uid}-cart-title">${esc(t['cart title'])}</h2><p>${plural(cartCount(), 'item')}${designs}</p></div>${body}<div class="drawer-footer"><p class="cart-note">${esc(t['cart note'])}</p><button type="button" class="btn btn-outline" data-close="${uid}-cart-dialog" data-focus-key="continue">${esc(t['continue label'])}</button></div>`);
  }
  function changeWishlist(id, removeOnly = false) {
    if (!byId.has(id)) return;
    const removing = removeOnly || wishlist.has(id);
    if (removing) wishlist.delete(id); else wishlist.add(id);
    const persisted = storage.set(wishlistKey, [...wishlist]);
    syncActions();
    if ($('wishlist-dialog').open) renderWishlist();
    toast(`${removing ? 'Removed from' : 'Saved to'} your wishlist${persisted ? '' : ' for this visit'}`);
    track(removing ? 'wishlist_removed' : 'wallpaper_saved', { product_id: id });
  }
  function cartMessage(id, delta, remove) {
    if (remove) return 'Removed from cart';
    return delta > 0 ? `${byId.get(id).name} added to cart` : 'Cart quantity updated';
  }
  function changeCart(id, delta = 1, remove = false) {
    if (!byId.has(id)) return;
    const current = cart.get(id) || 0;
    if (remove) cart.delete(id);
    else {
      const quantity = Math.max(1, Math.min(99, current + delta));
      if (quantity === current) return;
      cart.set(id, quantity);
    }
    const persisted = storage.set(cartKey, Object.fromEntries(cart));
    syncActions();
    if ($('cart-dialog').open) renderCart();
    toast(`${cartMessage(id, delta, remove)}${persisted ? '' : ' · for this visit'}`);
    track(remove ? 'cart_removed' : 'cart_updated', { product_id: id, quantity: cart.get(id) || 0 });
  }

  $('finder-form').addEventListener('submit', (event) => {
    event.preventDefault();
    answers = Object.fromEntries(keys.map((key) => {
      const { value } = $(`${key}-select`);
      return [key, validAnswer(key, value, options) ? value : defaults[key]];
    }));
    const firstTime = !resultsShown;
    resultsShown = true;
    renderResults(true);
    if (firstTime) {
      // the results appear only after the first submit: reveal them and bring them into view
      const section = $('recommendations');
      section.hidden = false;
      scheduleCarouselUpdate();
      section.scrollIntoView({ behavior: motion(), block: 'start' });
      $('recommendation-title').focus({ preventScroll: true });
    }
  });
  keys.forEach((key) => {
    $(`${key}-select`).value = answers[key];
    $(`${key}-select`).addEventListener('change', updatePending);
  });
  $('previous-products').addEventListener('click', () => moveCarousel(-1));
  $('next-products').addEventListener('click', () => moveCarousel(1));
  rail.addEventListener('scroll', scheduleCarouselUpdate, { passive: true });
  rail.addEventListener('keydown', (event) => {
    if (event.target !== rail) return;
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault(); moveCarousel(event.key === 'ArrowRight' ? 1 : -1);
    } else if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault(); rail.scrollTo({ left: event.key === 'Home' ? 0 : rail.scrollWidth, behavior: motion() });
    }
  });
  window.addEventListener('resize', scheduleCarouselUpdate);
  if (window.ResizeObserver) new ResizeObserver(scheduleCarouselUpdate).observe(rail);
  $('wishlist-trigger')?.addEventListener('click', () => { renderWishlist(); openDialog($('wishlist-dialog')); });
  $('cart-trigger')?.addEventListener('click', () => { renderCart(); openDialog($('cart-dialog')); });
  block.addEventListener('click', (event) => {
    const button = event.target.closest('[data-add-cart], [data-wishlist], [data-wishlist-remove], [data-cart-change], [data-cart-remove], [data-detail], [data-close], [data-product-link]');
    if (!button || button.disabled) return;
    const { dataset } = button;
    if (dataset.addCart) changeCart(dataset.addCart);
    else if (dataset.wishlist) changeWishlist(dataset.wishlist);
    else if (dataset.wishlistRemove) changeWishlist(dataset.wishlistRemove, true);
    else if (dataset.cartChange) changeCart(dataset.cartChange, Number(dataset.delta));
    else if (dataset.cartRemove) changeCart(dataset.cartRemove, 0, true);
    else if (dataset.detail) openProduct(dataset.detail);
    else if (dataset.close) block.querySelector(`[id="${dataset.close}"]`)?.close();
    else if (dataset.productLink) track('product_viewed', { product_id: dataset.productLink });
  });
  block.querySelectorAll('dialog').forEach((dialog) => {
    dialog.addEventListener('click', (event) => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right
        || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
    });
    dialog.addEventListener('close', () => {
      if (!document.querySelector('dialog[open]')) document.body.style.overflow = bodyOverflow;
      const previous = dialogReturnFocus.get(dialog);
      if (previous?.isConnected && !previous.disabled) previous.focus({ preventScroll: true });
    });
  });
  window.addEventListener('storage', (event) => {
    if (event.key === wishlistKey || event.key === null) {
      wishlist = cleanWishlist(storage.get(wishlistKey));
      if ($('wishlist-dialog').open) renderWishlist();
    }
    if (event.key === cartKey || event.key === null) {
      cart = cleanCart(storage.get(cartKey));
      if ($('cart-dialog').open) renderCart();
    }
    syncActions();
  });
  findButton.disabled = false;
  rail.removeAttribute('aria-busy');
  if (resultsShown) renderResults();
  else {
    // form first: nothing is rendered (and no image loads) until the visitor submits
    // (also hides the section again after a successful retry following a load error)
    $('recommendations').hidden = true;
    rail.innerHTML = '';
    updatePending();
    syncActions();
  }
  // Pure ranking API for integration verification. These events make no network requests.
  window.WallpaperFinder = {
    recommend: (selectedAnswers) => rank(selectedAnswers).map((product) => product.id),
    options: {
      rooms: options.room.map((option) => option.id),
      moods: options.mood.map((option) => option.id),
      styles: options.style.map((option) => option.id),
    },
  };
}

/* ---------- loading (skeleton cards), error and empty states (.empty-state) ---------- */

// placeholder cards reuse the real card structure, so the page does not shift when data arrives
const SKELETON_CARD = `<div class="product-card status-skeleton" aria-hidden="true"><div class="product-media"></div><div class="product-body"><p class="product-collection">&nbsp;</p><h3>&nbsp;</h3><p class="product-colour">&nbsp;</p><p class="product-reason">${'&nbsp; '.repeat(120)}</p></div><div class="product-actions"><span class="btn">&nbsp;</span><span class="btn">&nbsp;</span></div></div>`;

function showStatus(block, uid, config, state, onRetry) {
  const t = config.texts;
  const rail = block.querySelector(`#${uid}-result-track`);
  const loading = state === 'loading';
  const message = { loading: t['loading text'], error: t['error text'], empty: t['empty text'] }[state];
  rail.innerHTML = loading
    ? SKELETON_CARD.repeat(4)
    : `<div class="empty-state status-state"><p>${esc(message)}</p><button type="button" class="btn btn-outline status-retry">${esc(t['retry label'])}</button></div>`;
  rail.setAttribute('aria-busy', String(loading));
  block.querySelector(`#${uid}-result-count`).textContent = '';
  block.querySelector(`#${uid}-carousel-position`).textContent = '';
  block.querySelector(`#${uid}-recommendation-summary`).textContent = loading ? message : '';
  block.querySelector(`#${uid}-previous-products`).disabled = true;
  block.querySelector(`#${uid}-next-products`).disabled = true;
  rail.querySelector('.status-retry')?.addEventListener('click', onRetry);
  // a failed load is shown even before the first submit, so the visitor isn't left waiting
  if (!loading) block.querySelector(`#${uid}-recommendations`).hidden = false;
}

/**
 * loads and decorates the block
 * @param {Element} block The block element
 */
export default function decorate(block) {
  const config = readConfig(block);
  instanceCount += 1;
  const uid = `apwc${instanceCount}`;
  trackViewportWidth();
  block.innerHTML = markup(uid, config);
  block.classList.toggle('has-own-header', config.showHeader);
  hydrateIcons(block);

  // the journey (sessionStorage) is restored immediately; products follow once the API answers
  const answers = restoredAnswers();
  const optionLabel = (key) => config.options[key].find((option) => option.id === answers[key])?.label || '';
  KEYS.forEach((key) => { block.querySelector(`#${uid}-${key}-select`).value = answers[key]; });
  block.querySelector(`#${uid}-recommendation-title`).textContent = fill(config.texts['results title'], { room: roomNameFor(answers, optionLabel) });
  const findButton = block.querySelector(`#${uid}-find-btn`);
  findButton.disabled = true;
  const form = block.querySelector(`#${uid}-finder-form`);
  const blockSubmit = (event) => event.preventDefault();
  form.addEventListener('submit', blockSubmit);

  const load = () => {
    showStatus(block, uid, config, 'loading');
    loadCatalogue(config)
      .then((catalogue) => {
        if (!catalogue.length) {
          showStatus(block, uid, config, 'empty', load);
          return;
        }
        form.removeEventListener('submit', blockSubmit);
        // the Design style dropdown lists the design styles of the loaded wallpapers
        config.options.style = styleOptions(catalogue, config.styleOptionsCell);
        const styleSelect = block.querySelector(`#${uid}-style-select`);
        styleSelect.innerHTML = config.options.style
          .map((option) => `<option value="${esc(option.id)}">${esc(option.label)}</option>`).join('');
        startApp(block, uid, config, catalogue);
      })
      .catch(() => showStatus(block, uid, config, 'error', load));
  };
  // not awaited: the page (and LCP) does not wait for the 3 MB listing response
  load();
}
