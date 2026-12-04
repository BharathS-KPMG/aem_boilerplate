/**
 * Price Carousel block — a centred title with previous/next arrows (desktop)
 * and a horizontally scrolling row of image cards. Each card shows an image
 * (the price, e.g. "UNDER ₹3000", is part of the image) and a "Shop now"
 * button below. Mobile shows pagination dots instead of arrows.
 *
 * Authoring contract (DA, everything authored, nothing hard-coded).
 * Setting rows (label | value), then a header row naming the card columns,
 * then one row per card:
 *   | Price Carousel |                 |      |       |
 *   | Title          | Browse by Price |      |       |
 *   | Top colour     | #232426 (band behind the title, optional) |
 *   | Bottom colour  | #FFF (behind the cards, optional)         |
 *   | Open in new tab | true / false (optional, default false)   |
 *   | Desktop image  | Mobile image    | CTA  | Price |
 *   | image          | image           | Shop Now (linked) | <3000 |
 * Desktop image shows from 900px, Mobile image below that (either one alone
 * is used for both). CTA is the button: its text, linked in DA to where it
 * goes; without a link it shows but is not clickable. Price (e.g. "<3000")
 * is added to the CTA link as ?price=<3000, which the wallpaper-collection
 * block reads to choose its Price filter; it also names the card for screen
 * readers when the image has no alt text.
 * Optional setting rows: Previous label, Next label (arrow names), Slide label
 * (dot name prefix), New tab label (screen-reader hint on new-tab links).
 */

const BLOCK = 'price-carousel';

/* Setting rows: first cell (case-insensitive) → setting */
const SETTING_LABELS = {
  title: 'title',
  'top colour': 'topColour',
  'top color': 'topColour',
  'bottom colour': 'bottomColour',
  'bottom color': 'bottomColour',
  'open in new tab': 'newTab',
  'previous label': 'previousLabel',
  'next label': 'nextLabel',
  'slide label': 'slideLabel',
  'new tab label': 'newTabLabel',
};

/* Header row: column names (case-insensitive) → card field */
const COLUMN_LABELS = {
  'desktop image': 'desktop',
  'mobile image': 'mobile',
  cta: 'cta',
  price: 'price',
};

/* accessible names for the arrow buttons, used only when not authored */
const FALLBACK_PREVIOUS = 'Previous';
const FALLBACK_NEXT = 'Next';

const ICON_ARROW = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';

const DESKTOP_MEDIA = '(min-width: 900px)';

/** "Open in new tab" value: true / yes / new tab → true, anything else → false */
const parseNewTab = (text) => /^(yes|true|on|new tab|_blank)$/i.test((text || '').trim());

function cellText(cell) {
  return cell ? cell.textContent.trim().replace(/\s+/g, ' ') : '';
}

const labelKey = (cell) => cellText(cell).toLowerCase();

/** An authored colour when the browser understands it (#232426, black, rgb(...)), else null. */
function parseColour(value) {
  const text = (value || '').trim();
  if (!text) return null;
  const hex = /^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(text) ? `#${text}` : text;
  return CSS.supports('color', hex) ? hex : null;
}

/**
 * Whether a CSS colour is light (so dark text reads best on it).
 * @param {string} colour any CSS colour the browser accepts
 * @param {Element} host an element in the page, used to resolve the colour
 */
function isLight(colour, host) {
  const probe = document.createElement('span');
  probe.style.color = colour;
  host.append(probe);
  const [r, g, b] = getComputedStyle(probe).color.match(/\d+(\.\d+)?/g).map(Number);
  probe.remove();
  const lin = (c) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b) > 0.4;
}

/** CTA cell: its text is the button text, its link (if any) where it goes. */
function readCta(cell) {
  const anchor = cell && cell.querySelector('a[href]');
  return { text: cellText(cell), href: anchor ? anchor.getAttribute('href') : '' };
}

/* the query parameter the wallpaper-collection block reads to choose its Price filter */
const PRICE_PARAM = 'price';

/** The CTA link with the card's Price (as authored) as ?price=, e.g. ?price=%3C3000. */
function withPrice(href, price) {
  if (!price) return href;
  try {
    const url = new URL(href, window.location.href);
    url.searchParams.set(PRICE_PARAM, price);
    // a link on this site stays relative, as authored
    return url.origin === window.location.origin ? `${url.pathname}${url.search}${url.hash}` : url.href;
  } catch (e) {
    return href;
  }
}

function create(tag, className, html) {
  const node = document.createElement(tag);
  if (className) node.className = `${BLOCK}-${className}`;
  if (html) node.innerHTML = html;
  return node;
}

/** Same-origin raster images can be requested resized; others keep their src (GIF/SVG too). */
function isOptimisable(url) {
  return url.origin === window.location.origin && !/\.(svg|gif)$/i.test(url.pathname);
}

/**
 * Appends the <source> elements for one authored image.
 * @param {HTMLPictureElement} picture
 * @param {HTMLImageElement} img authored image
 * @param {string|null} media media query, null for the default source
 * @param {number} width requested width of optimised renditions
 */
function appendSources(picture, img, media, width) {
  const url = new URL(img.getAttribute('src'), window.location.href);
  const sources = isOptimisable(url)
    ? [
      { type: 'image/webp', srcset: `${url.pathname}?width=${width}&format=webply&optimize=medium` },
      { srcset: `${url.pathname}?width=${width}&format=jpg&optimize=medium` },
    ]
    : [{ srcset: img.src }];
  sources.forEach(({ type, srcset }) => {
    const source = document.createElement('source');
    if (type) source.type = type;
    if (media) source.media = media;
    source.srcset = srcset;
    ['width', 'height'].forEach((attr) => {
      if (img.getAttribute(attr)) source.setAttribute(attr, img.getAttribute(attr));
    });
    picture.append(source);
  });
}

/**
 * Card picture: desktop image from 900px, mobile image below that.
 * One image is used for both when only one is authored.
 */
function buildImage(desktopImg, mobileImg, fallbackAlt) {
  const picture = document.createElement('picture');
  if (desktopImg !== mobileImg) appendSources(picture, desktopImg, DESKTOP_MEDIA, 900);
  appendSources(picture, mobileImg, null, desktopImg === mobileImg ? 900 : 600);

  const url = new URL(mobileImg.getAttribute('src'), window.location.href);
  const image = document.createElement('img');
  image.src = isOptimisable(url) ? `${url.pathname}?width=600&format=jpg&optimize=medium` : mobileImg.src;
  image.alt = desktopImg.getAttribute('alt') || mobileImg.getAttribute('alt') || fallbackAlt;
  image.loading = 'lazy';
  ['width', 'height'].forEach((attr) => {
    const value = mobileImg.getAttribute(attr) || desktopImg.getAttribute(attr);
    if (value) image.setAttribute(attr, value);
  });
  picture.append(image);
  return picture;
}

/** The price is part of the image: its alt text, else the authored Price, names the card. */
const cardName = ({ desktop, mobile, price }) => desktop?.getAttribute('alt')
  || mobile?.getAttribute('alt') || price;

function buildCard(data, name, settings) {
  const card = create('li', 'card');
  const desktopImg = data.desktop || data.mobile;
  const mobileImg = data.mobile || data.desktop;

  const media = create('div', 'card-media');
  if (desktopImg) media.append(buildImage(desktopImg, mobileImg, name));
  card.append(media);

  const { cta } = data;
  if (cta.text) {
    // a CTA without a link in DA still shows, as a plain (not clickable) label
    const button = create(cta.href ? 'a' : 'span', 'button');
    const text = create('span', 'button-text');
    text.textContent = cta.text;
    button.append(text, create('span', 'button-icon', ICON_ARROW));
    if (cta.href) {
      button.href = withPrice(cta.href, data.price);
      // "Shop Now" repeats on every card: screen readers also hear the card's name
      if (name) {
        const context = create('span', 'sr-only');
        context.textContent = `, ${name}`;
        button.append(context);
      }
      if (settings.newTab) {
        button.target = '_blank';
        button.rel = 'noopener noreferrer';
        if (settings.newTabLabel) {
          const hint = create('span', 'sr-only');
          hint.textContent = ` (${settings.newTabLabel})`;
          button.append(hint);
        }
      }
    }
    card.append(button);
  }
  return card;
}

/** Arrows (desktop) and dots (mobile) share the track's scroll position. */
function setupControls(track, cards, previous, next, dots) {
  const step = () => {
    if (!cards.length) return track.clientWidth;
    const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
    return cards[0].getBoundingClientRect().width + gap;
  };
  const maxScroll = () => track.scrollWidth - track.clientWidth;
  // smooth, or instant with reduced motion: the track's CSS scroll-behavior decides
  const scrollToLeft = (left) => track.scrollTo({ left });
  const update = () => {
    const max = maxScroll();
    previous.disabled = track.scrollLeft <= 1;
    next.disabled = track.scrollLeft >= max - 1;
    let active = Math.round(track.scrollLeft / step());
    if (track.scrollLeft >= max - 1) active = cards.length - 1;
    active = Math.max(0, Math.min(cards.length - 1, active));
    dots.forEach((dot, i) => {
      dot.classList.toggle('is-active', i === active);
      if (i === active) dot.setAttribute('aria-current', 'true');
      else dot.removeAttribute('aria-current');
    });
  };
  previous.addEventListener('click', () => scrollToLeft(track.scrollLeft - step()));
  next.addEventListener('click', () => scrollToLeft(track.scrollLeft + step()));
  dots.forEach((dot, i) => {
    dot.addEventListener('click', () => scrollToLeft(Math.min(i * step(), maxScroll())));
  });
  // at most once per frame while scrolling (update reads layout)
  let frame = 0;
  const schedule = () => {
    if (!frame) {
      frame = requestAnimationFrame(() => {
        frame = 0;
        update();
      });
    }
  };
  track.addEventListener('scroll', schedule, { passive: true });
  // also fires when the window resizes, since the track is full width
  new ResizeObserver(schedule).observe(track);
  update();
}

function arrowButton(direction, label) {
  const button = create('button', 'arrow', ICON_ARROW);
  button.classList.add(`${BLOCK}-arrow-${direction}`);
  button.type = 'button';
  button.setAttribute('aria-label', label);
  return button;
}

/**
 * loads and decorates the block
 * @param {Element} block The block element
 */
export default function decorate(block) {
  const settings = {};
  const cards = [];
  let columns = null; // card field per column, from the header row

  [...block.children].forEach((row) => {
    const cells = [...row.children];
    if (!columns) {
      // the header row names at least two card columns (Desktop image | Mobile image | CTA | Price)
      const fields = cells.map((cell) => COLUMN_LABELS[labelKey(cell)]);
      if (fields.filter(Boolean).length >= 2 && !row.querySelector('img')) {
        columns = fields;
        return;
      }
      const setting = SETTING_LABELS[labelKey(cells[0])];
      if (setting && cells.length > 1) settings[setting] = cellText(cells[1]);
      return;
    }
    const cell = (field) => cells[columns.indexOf(field)];
    const data = {
      desktop: cell('desktop')?.querySelector('img') || null,
      mobile: cell('mobile')?.querySelector('img') || null,
      cta: readCta(cell('cta')),
      price: cellText(cell('price')),
    };
    if (data.desktop || data.mobile || data.cta.text) cards.push(data);
  });

  const band = parseColour(settings.topColour);
  const bottom = parseColour(settings.bottomColour);
  if (band) {
    block.style.setProperty(`--${BLOCK}-band`, band);
    // title and arrows: dark on a light band, white on a dark one
    block.style.setProperty(`--${BLOCK}-text`, isLight(band, block) ? '#000' : '#fff');
  }
  if (bottom) {
    block.style.setProperty(`--${BLOCK}-bottom`, bottom);
    // buttons and dots sit on the bottom colour
    const light = isLight(bottom, block);
    block.style.setProperty(`--${BLOCK}-bottom-text`, light ? '#000' : '#fff');
    block.style.setProperty(`--${BLOCK}-dot`, light ? '#c9cacc' : '#fff');
    block.style.setProperty(`--${BLOCK}-dot-active`, light ? '#232426' : '#5c5e61');
  }

  const header = create('div', 'header');
  if (settings.title) {
    const title = create('h2', 'title');
    title.textContent = settings.title;
    header.append(title);
  }

  const controls = create('div', 'controls');
  const previous = arrowButton('previous', settings.previousLabel || FALLBACK_PREVIOUS);
  const next = arrowButton('next', settings.nextLabel || FALLBACK_NEXT);
  controls.append(previous, next);
  header.append(controls);

  const cardSettings = {
    newTab: parseNewTab(settings.newTab),
    newTabLabel: settings.newTabLabel,
  };
  const names = cards.map(cardName);
  const track = create('ul', 'track');
  track.setAttribute('tabindex', '0');
  if (settings.title) track.setAttribute('aria-label', settings.title);
  const cardNodes = cards.map((data, i) => buildCard(data, names[i], cardSettings));
  track.append(...cardNodes);

  const dotList = create('div', 'dots');
  if (settings.title) dotList.setAttribute('aria-label', settings.title);
  dotList.setAttribute('role', 'group');
  const dots = names.map((name, i) => {
    const dot = create('button', 'dot');
    dot.type = 'button';
    dot.setAttribute('aria-label', settings.slideLabel ? `${settings.slideLabel} ${i + 1}` : name || `${i + 1}`);
    return dot;
  });
  dotList.append(...dots);
  if (dots.length < 2) dotList.hidden = true;

  block.replaceChildren(header, track, dotList);
  setupControls(track, cardNodes, previous, next, dots);
}
