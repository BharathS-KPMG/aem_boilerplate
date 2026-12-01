/*
 * Article Header
 * The top card of a blog article (Blogs-Revamp "PDP" design): title, intro, author, read time,
 * publication date, banner image, tag chips, share and wishlist (bookmark) buttons.
 *
 * Authoring: block "Article Header", one "Label | value" row per field (labels as below, any
 * order, every row optional):
 *   | Title            | the article title (rendered as the page H1)               |
 *   | Description      | the intro paragraph(s)                                    |
 *   | Desktop Banner Image | the banner image (its alt text is the image's)        |
 *   | Mobile Banner Image  | optional banner for phones (below 900px); default: the |
 *   |                      | desktop one                                            |
 *   | Blog Id          | the article's id for the wishlist (e.g. how-to-paint-...) |
 *   | Author           | e.g. Asian Paints                                         |
 *   | Publication Date | ISO date, e.g. 2026-09-25                                 |
 *   | Tags             | comma or | separated                                       |
 *   | Read Time        | e.g. 6 (minutes); worked out from the word count if empty |
 * Empty rows fall back to the page metadata of the same name (blog-id, author,
 * publication-date, tags / article:tag, read-time), so the migration sheet can fill either.
 *
 * Share: the project's Share block (blocks/share) authored on the page hands its button over to
 * this header (the same way pdp-banner-carousel adopts it); without a Share block a plain share
 * button (device share sheet / copy link) is shown.
 * Wishlist: a heart in the project's wishlist format (data-attr-sku = Blog Id, data-attr-type =
 * "blogs"), run by the project's scripts/wishlist.js when the site has it (Asian Paints EDS
 * project). Elsewhere the button only toggles and fires a bubbling "article:bookmark" event.
 */
import { getMetadata, toClassName } from '../../scripts/aem.js';

const WORDS_PER_MINUTE = 200;

const FIELDS = {
  title: 'title',
  heading: 'title',
  description: 'description',
  intro: 'description',
  'desktop-banner-image': 'image',
  'banner-image-desktop': 'image',
  'desktop-image': 'image',
  'banner-image': 'image',
  banner: 'image',
  image: 'image',
  'mobile-banner-image': 'mobileImage',
  'banner-image-mobile': 'mobileImage',
  'mobile-image': 'mobileImage',
  'blog-id': 'blogId',
  // the labels of the project's ap-blogs block work too
  'blog-title': 'title',
  'intro-text': 'description',
  'blog-code': 'blogId',
  'wishlist-sku': 'blogId',
  author: 'author',
  'publication-date': 'date',
  'blog-date': 'date',
  date: 'date',
  tags: 'tags',
  'read-time': 'readTime',
};

const ICONS = {
  author: '<path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 8a7 7 0 0 1 14 0"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  calendar: '<rect x="4" y="5.5" width="16" height="14" rx="2"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>',
  share: '<circle cx="17.5" cy="6" r="2.5"/><circle cx="6.5" cy="12" r="2.5"/><circle cx="17.5" cy="18" r="2.5"/><path d="m8.7 10.8 6.6-3.6M8.7 13.2l6.6 3.6"/>',
  bookmark: '<path d="M7 4h10a1 1 0 0 1 1 1v15l-6-4-6 4V5a1 1 0 0 1 1-1Z"/>',
};

const clean = (s) => (s || '').replace(/\s+/g, ' ').trim();

function icon(name) {
  const span = document.createElement('span');
  span.className = `article-header-icon article-header-icon-${name}`;
  span.setAttribute('aria-hidden', 'true');
  span.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${ICONS[name]}</svg>`;
  return span;
}

/** "Label | value" rows -> { field: valueCell }; unlabelled content is kept for the fallback */
function readFields(block) {
  const fields = {};
  const loose = [];
  [...block.children].forEach((row) => {
    const [first, second] = row.children;
    const key = first && FIELDS[toClassName(clean(first.textContent))];
    if (key && second && !fields[key]) fields[key] = second;
    else if (!key) loose.push(...row.children);
  });
  return { fields, loose };
}

function formatDate(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('en-US', { month: 'long', day: 'numeric', year: 'numeric' }).format(date);
}

function readTime(block, value) {
  const minutes = clean(value) || getMetadata('read-time');
  if (minutes) return /\D/.test(minutes) ? minutes : `${minutes} min read`;
  const main = block.closest('main') || document.querySelector('main');
  const words = clean(main ? main.textContent : '').split(' ').filter(Boolean).length;
  if (!words) return '';
  return `${Math.max(1, Math.round(words / WORDS_PER_MINUTE))} min read`;
}

function tagList(value) {
  const raw = clean(value)
    || [getMetadata('article:tag'), getMetadata('tags')].filter(Boolean).join(',');
  const seen = new Set();
  return raw.split(/[,|]/).map((t) => t.trim()).filter((t) => {
    const key = t.toLowerCase();
    if (!t || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function metaItem(name, text, tag = 'span') {
  const item = document.createElement(tag);
  item.className = `article-header-meta-item article-header-${name}`;
  item.append(icon(name === 'date' ? 'calendar' : name));
  const label = document.createElement('span');
  label.textContent = text;
  item.append(label);
  return item;
}

/** plain share button, used until (or unless) the page's Share block hands over its button */
function fallbackShare(title) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'article-header-action article-header-share';
  button.setAttribute('aria-label', 'Share this article');
  button.append(icon('share'));
  button.addEventListener('click', async () => {
    const data = { title: title || document.title, url: window.location.href };
    try {
      if (navigator.share) {
        await navigator.share(data);
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(data.url);
        button.dataset.copied = 'true';
        setTimeout(() => delete button.dataset.copied, 2000);
      }
    } catch (e) {
      // the visitor closed the share sheet
    }
  });
  return button;
}

/** swaps the fallback for the Share block's button (.share-wrap) once that block decorates */
function adoptShare(block, placeholder) {
  const find = () => [...document.querySelectorAll('.share-wrap')]
    .find((wrap) => !wrap.closest('.article-header-actions'));
  const swap = () => {
    const wrap = find();
    if (!wrap) return false;
    wrap.classList.remove('share-attached', 'share-top-left', 'share-top-right', 'share-bottom-left', 'share-bottom-right');
    wrap.classList.add('article-header-share-wrap');
    wrap.closest('.share-target')?.classList.remove('share-target');
    placeholder.replaceWith(wrap);
    return true;
  };
  if (!document.querySelector('.share') || swap()) return;
  const observer = new MutationObserver(() => {
    if (!placeholder.isConnected || swap()) observer.disconnect();
  });
  observer.observe(block.closest('main') || document.body, { childList: true, subtree: true });
  // stop watching once the page has finished loading its blocks
  setTimeout(() => observer.disconnect(), 10000);
}

/** a heart in the project's wishlist format (see scripts/wishlist.js wishlistHeart) */
function wishlistButton(blogId, title) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'article-header-action article-header-bookmark';
  button.setAttribute('aria-pressed', 'false');
  button.setAttribute('aria-label', `Wishlist: ${title || blogId}`);
  button.append(icon('bookmark'));
  if (!blogId) return button;
  button.dataset.attrSku = blogId;
  button.dataset.pid = blogId;
  button.dataset.attrAction = 'like';
  button.dataset.attrType = 'blogs';
  if (title) button.dataset.attrTitle = title;
  return button;
}

async function initWishlist(block, button) {
  try {
    // the project's shared wishlist (Asian Paints EDS project); missing on other sites
    // eslint-disable-next-line import/no-unresolved
    const { default: init } = await import('../../scripts/wishlist.js');
    init(block);
  } catch (e) {
    // no wishlist script: the button only toggles and announces itself
    button.addEventListener('click', () => {
      const saved = button.getAttribute('aria-pressed') !== 'true';
      button.setAttribute('aria-pressed', String(saved));
      button.dispatchEvent(new CustomEvent('article:bookmark', {
        bubbles: true,
        detail: { blogId: button.dataset.attrSku || '', bookmarked: saved },
      }));
    });
  }
}

/**
 * The banner as one <picture>: the mobile image (if authored) for screens below 900px, the
 * desktop image above. The mobile source comes first so it wins over the desktop's own sources.
 */
function withMobileImage(desktop, mobileImg) {
  let picture = desktop;
  if (desktop.tagName === 'IMG') {
    picture = document.createElement('picture');
    picture.append(desktop);
  }
  const src = mobileImg && (mobileImg.getAttribute('src') || '');
  if (!src) return picture;
  const source = document.createElement('source');
  source.media = '(width < 900px)';
  source.srcset = src;
  const width = mobileImg.getAttribute('width');
  const height = mobileImg.getAttribute('height');
  if (width && height) {
    source.width = width;
    source.height = height;
  }
  picture.prepend(source);
  picture.classList.add('has-mobile-image');
  return picture;
}

export default function decorate(block) {
  const { fields, loose } = readFields(block);
  const looseNodes = loose.flatMap((cell) => [...cell.children]);

  // title: the Title field, else an authored heading, else the page title
  const content = document.createElement('div');
  content.className = 'article-header-content';
  const heading = fields.title?.querySelector('h1, h2, h3')
    || looseNodes.find((el) => /^H[1-3]$/.test(el.tagName));
  const title = document.createElement('h1');
  title.className = 'article-header-title ap-blogs-title';
  if (heading) {
    if (heading.id) title.id = heading.id;
    title.append(...heading.childNodes);
  } else {
    title.textContent = clean(fields.title?.textContent) || getMetadata('og:title') || document.title;
  }
  content.append(title);

  // intro: the Description field, else the unlabelled paragraphs
  const introNodes = fields.description ? [...fields.description.childNodes]
    : looseNodes.filter((el) => el !== heading && !el.querySelector('picture, img') && clean(el.textContent));
  if (introNodes.some((n) => clean(n.textContent))) {
    const intro = document.createElement('div');
    intro.className = 'article-header-intro';
    intro.append(...introNodes);
    if (!intro.querySelector('p')) {
      const p = document.createElement('p');
      p.append(...intro.childNodes);
      intro.append(p);
    }
    content.append(intro);
  }

  const meta = document.createElement('div');
  meta.className = 'article-header-meta';
  const author = clean(fields.author?.textContent) || getMetadata('author');
  if (author) meta.append(metaItem('author', author));
  const details = document.createElement('div');
  details.className = 'article-header-details';
  const time = readTime(block, fields.readTime?.textContent);
  if (time) details.append(metaItem('clock', time));
  const published = clean(fields.date?.textContent) || getMetadata('publication-date')
    || getMetadata('published-time');
  if (published) {
    const date = metaItem('date', formatDate(published), 'time');
    date.setAttribute('datetime', published);
    details.append(date);
  }
  if (details.children.length) meta.append(details);
  if (meta.children.length) content.append(meta);

  // banner + actions
  const picture = fields.image?.querySelector('picture, img')
    || looseNodes.map((el) => el.querySelector('picture, img') || (el.matches('picture, img') ? el : null))
      .find(Boolean);
  const media = document.createElement('div');
  media.className = 'article-header-media';
  if (picture) {
    const img = picture.querySelector('img') || picture;
    img.loading = 'eager';
    img.setAttribute('fetchpriority', 'high');
    media.append(withMobileImage(picture, fields.mobileImage?.querySelector('img')));
  }

  const actions = document.createElement('div');
  actions.className = 'article-header-actions';
  const titleText = clean(title.textContent);
  const share = fallbackShare(titleText);
  const blogId = clean(fields.blogId?.textContent) || getMetadata('blog-id');
  const bookmark = wishlistButton(blogId, titleText);
  actions.append(share, bookmark);
  media.append(actions);

  const tags = tagList(fields.tags?.textContent);
  let chips;
  if (tags.length) {
    chips = document.createElement('ul');
    chips.className = 'article-header-tags';
    tags.forEach((tag) => {
      const li = document.createElement('li');
      li.textContent = tag;
      chips.append(li);
    });
  }

  block.replaceChildren(...[content, media, chips].filter(Boolean));
  if (!picture) block.classList.add('no-image');

  adoptShare(block, share);
  initWishlist(block, bookmark);
}
