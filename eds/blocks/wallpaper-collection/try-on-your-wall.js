/*
 * wallpaper-collection: "Try on your wall"
 * The wallpaper PDP's modal (.migration/wallpaperpdpnew try-on-wall), ported to the listing:
 * the same four screens and look (try-on-your-wall.css), in plain JS. wallpaper-collection.js loads
 * this file on the first "Try on your wall" click and calls open() with the card's wallpaper.
 *
 *   choose   : upload a wall photo (click, keyboard or drag and drop; type / size checked, an
 *              "Uploading..." fill) OR pick a template (clicking the selected one deselects it);
 *              either one moves on to screen 2 after a short pause
 *   selected : the photo / template, "Change image" and "Generate image"
 *   loading  : "Processing", the loader
 *   result   : the preview (wishlist / share / download on it), "Change image" and Add to cart.
 *              Every preview of this wallpaper made during the visit stays in a slider (from 2):
 *              arrows + dots on desktop, swipe + dots on mobile; kept in sessionStorage per
 *              wallpaper, so they are still there after a reload in the same tab.
 *
 * The card stays the single source: Add to cart / − / + click the card's own cart buttons and the
 * modal follows the card's cart (button or stepper, quantity, busy state, message); the heart
 * clicks the card's heart (the site's shared wishlist, its login when signed out) and follows its
 * state. Share is the site's share block (blocks/share, as on the PDP banner): its round button
 * opens the menu of Facebook, Whatsapp (mobile), Twitter, Pinterest and Mail, sharing the
 * wallpaper's page, name and photo. Without that block (another site) the button opens the
 * device's share sheet (or copies the wallpaper's link).
 *
 * Until the generate API is available the preview is drawn here (canvas): the wallpaper image is
 * repeated over the wall area of the photo / template and the photo's light and shadow are kept
 * on top. The wallpaper image is the authored "Try on wall tile" (as the PDP), else the card's
 * photo cut to "Try on wall tile crop". Remote images must be readable for the canvas (CORS).
 */

import { buildBlock, decorateBlock, loadBlock } from '../../scripts/aem.js';

const P = 'wc-tryonwall';
// the networks of the share menu, as on the PDP banner
const SHARE_OPTIONS = 'facebook, whatsapp, twitter, pinterest, mail';
const STEPS = ['choose', 'selected', 'loading', 'result'];
const STORAGE_KEY = 'wallpaper-collection-tryonwall:';
const DEFAULTS = {
  title: 'Try It on Your Wall',
  subtitle: 'Upload a room photo or choose a template for an instant preview.',
  uploadTitle: 'Upload a photo of your wall',
  uploadHint: 'JPG, PNG up to {max} MB.<br>Ensure the wall is clearly visible.',
  templatesTitle: 'Visualise with our templates',
  selectedTitle: 'Uploaded image',
  loadingTitle: 'Processing',
  resultTitle: 'Wallpaper Preview',
  loaderTitle: 'Analysing your <br>wall image',
  loaderText: 'Generating your preview…',
  change: 'Change image',
  changeMobile: 'Change room',
  generate: 'Generate image',
  addToCart: 'Add to cart',
  errorType: 'Please upload a JPG or PNG image.',
  errorSize: 'Please upload an image of {max} MB or less.',
  errorRead: "We couldn't read this image. Please try another one.",
  errorGenerate: "We couldn't create your preview. Please try again.",
};
const STATUS = {
  uploading: 'Uploading your photo.',
  uploaded: 'Photo uploaded.',
  removed: 'Photo removed.',
  template: '{name} selected.',
  deselected: '{name} deselected.',
  selected: 'Your image is ready. Generate your preview or change the image.',
  loading: 'Creating your preview. Please wait.',
  ready: 'Your preview is ready.',
  slide: 'Preview {current} of {total}.',
  copied: 'Link copied.',
};
const TIMING = { minUploadMs: 900, minLoaderMs: 1800, advanceMs: 700 };
const PREVIEW = { maxWidth: 1600, minWidth: 1200, shading: 0.55 };

const svg = (body, cls = '') => `<svg${cls ? ` class="${cls}"` : ''} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${body}</svg>`;
const ICONS = {
  close: svg('<path d="M7 7l10 10M17 7L7 17" stroke="#222" stroke-width="1.6" stroke-linecap="round"/>'),
  upload: svg('<path d="M7.5 17.5H7a4.5 4.5 0 0 1-.6-8.96A6 6 0 0 1 18 9.5a4 4 0 0 1-.5 7.97h-1" stroke="#222" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 20.5v-8M9 15.5l3-3 3 3" stroke="#222" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>'),
  done: svg('<circle cx="12" cy="12" r="9" fill="#fff"/><path d="M8 12.5l2.6 2.6L16 9.6" stroke="#222" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>', `${P}-upload-done`),
  bin: svg('<path d="M4 7h16M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2m-9 0 1 13a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-13M10 11v6M14 11v6" stroke="#ED1C24" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>'),
  check: svg('<path d="M7 12.5l3.2 3.2L17 9" stroke="#222" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>'),
  change: svg('<path d="M19 8.5A7.5 7.5 0 0 0 5.6 7.2M5 15.5a7.5 7.5 0 0 0 13.4 1.3" stroke="#222" stroke-width="1.6" stroke-linecap="round"/><path d="M5 4v3.5h3.5M19 20v-3.5h-3.5" stroke="#222" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>'),
  generate: svg('<rect x="4" y="4" width="16" height="16" rx="3" stroke="#222" stroke-width="1.6"/><path d="M4.5 16.5l4.2-4.2a1.5 1.5 0 0 1 2.1 0l2.4 2.4 1.4-1.4a1.5 1.5 0 0 1 2.1 0l2.8 2.8" stroke="#222" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="15" cy="9" r="1.4" fill="#222"/>', `${P}-btn-icon`),
  prev: svg('<path d="M19 12H5M11 6l-6 6 6 6" stroke="#222" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>'),
  next: svg('<path d="M5 12h14M13 6l6 6-6 6" stroke="#222" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>'),
  heart: svg('<path d="M12 20.3s-7.8-4.6-7.8-10.3A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.8 2.4c0 5.7-7.8 10.3-7.8 10.3z" stroke="#4F5466" stroke-width="1.5" stroke-linejoin="round"/>'),
  share: svg('<circle cx="18" cy="5.5" r="2.5" stroke="#222" stroke-width="1.5"/><circle cx="6" cy="12" r="2.5" stroke="#222" stroke-width="1.5"/><circle cx="18" cy="18.5" r="2.5" stroke="#222" stroke-width="1.5"/><path d="M8.3 10.8l7.4-4.1M8.3 13.2l7.4 4.1" stroke="#222" stroke-width="1.5"/>'),
  download: svg('<path d="M12 4v10M7.5 9.5 12 14l4.5-4.5M5 15v3a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-3" stroke="#222" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>'),
  cart: svg('<circle cx="9" cy="20" r="1" fill="#222"/><circle cx="17" cy="20" r="1" fill="#222"/><path d="M2 3h2l2.4 12.2a2 2 0 0 0 2 1.6h7.2a2 2 0 0 0 2-1.6L20 7H5.2" stroke="#222" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>'),
  minus: svg('<path d="M6 12h12" stroke="#75787B" stroke-width="1.6" stroke-linecap="round"/>', `${P}-stepper-icon ${P}-stepper-icon-minus`),
  delete: svg('<path d="M4 7h16M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2m-9 0 1 13a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-13M10 11v6M14 11v6" stroke="#75787B" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>', `${P}-stepper-icon ${P}-stepper-icon-delete`),
  plus: svg('<path d="M12 6v12M6 12h12" stroke="#222" stroke-width="1.6" stroke-linecap="round"/>', `${P}-stepper-icon`),
};

/* ---------- pure helpers ---------- */

/** "x,y,width,height" in % -> { x, y, w, h } as 0..1, or the fallback when invalid */
export function parseArea(value, fallback) {
  const parts = String(value || '').split(',').map((part) => parseFloat(part));
  const valid = parts.length === 4 && parts.every((n) => !Number.isNaN(n) && n >= 0 && n <= 100);
  if (!valid) return fallback;
  return {
    x: parts[0] / 100,
    y: parts[1] / 100,
    w: Math.min(parts[2], 100 - parts[0]) / 100,
    h: Math.min(parts[3], 100 - parts[1]) / 100,
  };
}

const fill = (template, values) => String(template || '').replace(/\{(\w+)\}/g, (match, key) => (values[key] !== undefined ? values[key] : match));
const pad = (value) => String(value).padStart(2, '0');
const delay = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });
const escapeHtml = (text) => String(text || '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    // remote images must be CORS-readable for the canvas to be exportable (blob:/data: are local)
    if (!/^(blob|data):/.test(src)) img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Image failed to load: ${src}`));
    img.src = src;
  });
}

/** one repeat of the wallpaper, cut from the tile image and scaled to the preview */
function buildTile(tileImg, crop, repeatWidth) {
  const sx = tileImg.naturalWidth * crop.x;
  const sy = tileImg.naturalHeight * crop.y;
  const sw = Math.max(1, tileImg.naturalWidth * crop.w);
  const sh = Math.max(1, tileImg.naturalHeight * crop.h);
  const width = Math.max(8, Math.round(repeatWidth));
  const height = Math.max(8, Math.round(width * (sh / sw)));
  const tile = document.createElement('canvas');
  tile.width = width;
  tile.height = height;
  tile.getContext('2d').drawImage(tileImg, sx, sy, sw, sh, 0, 0, width, height);
  return tile;
}

/** the photo with the wallpaper repeated over its wall area, its light and shadow kept on top */
function compose(baseImg, tileImg, options) {
  const scale = baseImg.naturalWidth < PREVIEW.minWidth
    ? PREVIEW.minWidth / baseImg.naturalWidth
    : Math.min(1, PREVIEW.maxWidth / baseImg.naturalWidth);
  const width = Math.round(baseImg.naturalWidth * scale);
  const height = Math.round(baseImg.naturalHeight * scale);
  const area = options.wallArea;
  const rect = {
    x: Math.round(width * area.x),
    y: Math.round(height * area.y),
    w: Math.round(width * area.w),
    h: Math.round(height * area.h),
  };
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(baseImg, 0, 0, width, height);
  const tile = buildTile(tileImg, options.tileCrop, width * options.tileWidth);
  ctx.save();
  ctx.beginPath();
  ctx.rect(rect.x, rect.y, rect.w, rect.h);
  ctx.clip();
  ctx.fillStyle = ctx.createPattern(tile, 'repeat');
  ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
  ctx.globalCompositeOperation = 'multiply';
  ctx.globalAlpha = PREVIEW.shading;
  ctx.drawImage(baseImg, 0, 0, width, height);
  ctx.restore();
  return canvas;
}

/* ---------- the modal ---------- */

function markup(settings, labels, uid) {
  const templates = settings.templates.map((t, i) => `
    <li class="${P}-template-item">
      <button type="button" class="${P}-template" data-template="${i}" aria-pressed="false">
        <span class="${P}-template-media">
          <picture>
            ${t.mobileSrc ? `<source media="(max-width: 991px)" srcset="${escapeHtml(t.mobileSrc)}">` : ''}
            <img src="${escapeHtml(t.thumb || t.src)}" alt="" width="104" height="104">
          </picture>
          <span class="${P}-template-overlay" aria-hidden="true">
            <span class="${P}-template-check">${ICONS.check}</span>
            <span class="${P}-template-deselect">Deselect</span>
          </span>
        </span>
        <span class="${P}-template-name">${escapeHtml(t.name)}</span>
      </button>
    </li>`).join('');
  const change = `<button type="button" class="${P}-btn ${P}-btn-outline ${P}-btn-change" data-change>${ICONS.change}<span class="${P}-desktop-only">${escapeHtml(labels.change)}</span><span class="${P}-mobile-only">${escapeHtml(labels.changeMobile)}</span></button>`;
  return `
  <div class="${P}-overlay" data-close></div>
  <div class="${P}-panel ${P}-panel-choose" data-panel>
    <button type="button" class="${P}-close" data-close aria-label="Close try on your wall">${ICONS.close}</button>
    <div class="${P}-head">
      <div class="${P}-intro" data-head="choose" data-head-id="${uid}-title">
        <h2 id="${uid}-title" class="${P}-title">${escapeHtml(labels.title)}</h2>
        <p id="${uid}-desc" class="${P}-subtitle">${escapeHtml(labels.subtitle)}</p>
      </div>
      <h2 id="${uid}-selected" class="${P}-screen-title ${P}-hidden" data-head="selected" data-head-id="${uid}-selected">${escapeHtml(labels.selectedTitle)}</h2>
      <h2 id="${uid}-loading" class="${P}-screen-title ${P}-screen-title-center ${P}-hidden" data-head="loading" data-head-id="${uid}-loading">${escapeHtml(labels.loadingTitle)}<span class="${P}-mobile-only" aria-hidden="true">...</span></h2>
      <h2 id="${uid}-result" class="${P}-screen-title ${P}-hidden" data-head="result" data-head-id="${uid}-result">${escapeHtml(labels.resultTitle)}</h2>
    </div>

    <section class="${P}-upload" data-step="choose" aria-label="${escapeHtml(labels.uploadTitle)}">
      <div class="${P}-upload-box">
        <label class="${P}-dropzone" data-dropzone for="${uid}-file">
          <input type="file" id="${uid}-file" class="${P}-file-input" data-file aria-describedby="${uid}-hint ${uid}-error">
          <span class="${P}-dropzone-icon" aria-hidden="true">${ICONS.upload}</span>
          <span class="${P}-dropzone-title">${escapeHtml(labels.uploadTitle)}</span>
          <span class="${P}-dropzone-hint" id="${uid}-hint">${fill(labels.uploadHint, { max: settings.maxFileSizeMb })}</span>
        </label>
        <div class="${P}-uploading ${P}-hidden" data-uploading aria-hidden="true">
          <span class="${P}-uploading-fill" data-uploading-fill></span>
          <span class="${P}-uploading-text">Uploading...</span>
        </div>
        <div class="${P}-upload-preview ${P}-hidden" data-upload-preview>
          <img class="${P}-upload-img" data-upload-img src="" alt="Your uploaded wall photo">
          <div class="${P}-upload-bar">
            <span class="${P}-upload-name" data-upload-name></span>
            ${ICONS.done}
            <button type="button" class="${P}-upload-remove" data-upload-remove aria-label="Remove uploaded photo">${ICONS.bin}</button>
          </div>
        </div>
      </div>
      <p class="${P}-error" id="${uid}-error" data-error role="alert"></p>
    </section>

    ${templates ? `
    <section class="${P}-templates" data-step="choose" aria-labelledby="${uid}-templates">
      <p class="${P}-or ${P}-mobile-only" aria-hidden="true">-OR-</p>
      <h3 id="${uid}-templates" class="${P}-section-title"><span class="${P}-desktop-only">OR </span>${escapeHtml(labels.templatesTitle)}</h3>
      <ul class="${P}-template-list" aria-labelledby="${uid}-templates">${templates}</ul>
    </section>` : ''}

    <section class="${P}-stage ${P}-hidden" data-step="selected" aria-labelledby="${uid}-selected">
      <div class="${P}-media"><img class="${P}-media-img" data-selected-img src="" alt=""></div>
      <p class="${P}-error" data-generate-error role="alert"></p>
    </section>
    <div class="${P}-footer ${P}-hidden" data-step="selected">
      ${change}
      <button type="button" class="${P}-btn ${P}-btn-primary ${P}-btn-generate" data-generate>${ICONS.generate}<span>${escapeHtml(labels.generate)}</span></button>
    </div>

    <section class="${P}-loader ${P}-hidden" data-step="loading" aria-busy="true" aria-labelledby="${uid}-loading">
      <div class="${P}-loader-art">${settings.loader ? `<img class="${P}-loader-img" src="${escapeHtml(settings.loader)}" alt="">` : ''}</div>
      <p class="${P}-loader-title">${labels.loaderTitle}</p>
      <p class="${P}-loader-text">${escapeHtml(labels.loaderText)}</p>
    </section>

    <section class="${P}-stage ${P}-hidden" data-step="result" aria-labelledby="${uid}-result">
      <div class="${P}-media ${P}-media-result" data-result-media>
        <img class="${P}-media-img" data-result-img src="" alt="">
        <div class="${P}-slider ${P}-hidden" data-slider role="group" aria-label="Your previews">
          <button type="button" class="${P}-slider-arrow" data-slide-prev aria-label="Previous preview">${ICONS.prev}</button>
          <span class="${P}-slider-dots" data-slider-dots></span>
          <button type="button" class="${P}-slider-arrow" data-slide-next aria-label="Next preview">${ICONS.next}</button>
        </div>
        <div class="${P}-media-icons">
          <button type="button" class="${P}-icon-btn" data-wishlist aria-pressed="false" aria-label="Add to wishlist">${ICONS.heart}</button>
          <span class="${P}-share" data-share-host></span>
          <button type="button" class="${P}-icon-btn" data-share aria-label="Share this wallpaper">${ICONS.share}</button>
          <button type="button" class="${P}-icon-btn" data-download aria-label="Download the preview">${ICONS.download}</button>
        </div>
      </div>
    </section>
    <div class="${P}-footer ${P}-hidden" data-step="result">
      ${change}
      <div class="${P}-cart" data-cart>
        <button type="button" class="${P}-btn ${P}-btn-primary" data-add>${escapeHtml(labels.addToCart)}${ICONS.cart}</button>
        <div class="${P}-stepper ${P}-hidden" data-stepper role="group" aria-label="Quantity in cart">
          <button type="button" class="${P}-stepper-btn" data-minus aria-label="Decrease quantity">${ICONS.minus}${ICONS.delete}</button>
          <span class="${P}-stepper-value" data-qty aria-live="polite">01</span>
          <button type="button" class="${P}-stepper-btn" data-plus aria-label="Increase quantity">${ICONS.plus}</button>
        </div>
        <p class="${P}-cart-message ${P}-hidden" data-cart-message></p>
      </div>
    </div>

    <p class="${P}-visually-hidden" data-status aria-live="polite"></p>
  </div>`;
}

/**
 * The modal, built once on the first open.
 * @param {object} settings from the block's "Try on wall" rows (see wallpaper-collection.js)
 * @param {(event: string, data: object) => void} track analytics (the try_on_your_wall_* events)
 * @returns {{ open: (item: object) => void }}
 *   item: { name, code, url, price, image, heart, cart, opener }
 */
export default function createTryOnWall(settings, track = () => {}) {
  const authored = Object.entries(settings.labels || {}).filter(([, v]) => v);
  const labels = { ...DEFAULTS, ...Object.fromEntries(authored) };
  const uid = `${P}-${Math.random().toString(36).slice(2, 8)}`;
  const modal = document.createElement('div');
  modal.className = P;
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-labelledby', `${uid}-title`);
  modal.setAttribute('aria-describedby', `${uid}-desc`);
  modal.setAttribute('aria-hidden', 'true');
  modal.innerHTML = markup(settings, labels, uid);
  document.body.append(modal);

  const $ = (sel) => modal.querySelector(sel);
  const $$ = (sel) => [...modal.querySelectorAll(sel)];
  const hide = (el, hidden) => el && el.classList.toggle(`${P}-hidden`, hidden);
  const panel = $('[data-panel]');
  const fileInput = $('[data-file]');
  const dropzone = $('[data-dropzone]');
  const uploading = $('[data-uploading]');
  const uploadingFill = $('[data-uploading-fill]');
  const uploadPreview = $('[data-upload-preview]');
  const uploadImg = $('[data-upload-img]');
  const uploadName = $('[data-upload-name]');
  const error = $('[data-error]');
  const generateError = $('[data-generate-error]');
  const selectedImg = $('[data-selected-img]');
  const resultImg = $('[data-result-img]');
  const resultMedia = $('[data-result-media]');
  const slider = $('[data-slider]');
  const sliderDots = $('[data-slider-dots]');
  const slidePrev = $('[data-slide-prev]');
  const slideNext = $('[data-slide-next]');
  const statusEl = $('[data-status]');
  const generate = $('[data-generate]');
  const wishlistBtn = $('[data-wishlist]');
  const cartBox = $('[data-cart]');
  const addBtn = $('[data-add]');
  const stepper = $('[data-stepper]');
  const minus = $('[data-minus]');
  const plus = $('[data-plus]');
  const qtyEl = $('[data-qty]');
  const cartMessage = $('[data-cart-message]');
  const templates = $$('[data-template]');
  const shareHost = $('[data-share-host]');
  const shareFallback = $('[data-share]');

  fileInput.accept = settings.acceptedTypes.join(',');
  uploadingFill.style.transitionDuration = `${TIMING.minUploadMs}ms`;

  let item = null; // the card's wallpaper
  let source = null; // { type, src, wallArea, name, templateId }
  let uploadUrl = null;
  let resultSrc = null;
  let runId = 0;
  let uploadRunId = 0;
  let advanceTimer = null;
  let previews = [];
  let current = -1;
  let lastFocused = null;
  let cartObserver = null;
  let heartObserver = null;

  const announce = (message) => {
    statusEl.textContent = '';
    setTimeout(() => { statusEl.textContent = message; }, 50);
  };
  const isOpen = () => modal.classList.contains(`${P}-open`);

  const sourceInfo = () => ({
    imageSource: source && source.type === 'template' ? 'template' : 'uploaded_image',
    templateId: source && source.type === 'template' ? source.templateId : '',
  });
  const trackEvent = (event, extra = {}) => {
    try {
      track(event, {
        productName: item?.name || '', productSku: item?.code || '', productCategory: '', ...extra,
      });
    } catch (e) {
      // analytics must never break the modal
    }
  };
  const trackError = (errorType, errorCode, imageSource) => trackEvent('try_on_your_wall_error', {
    errorType, errorCode, imageSource, status: 'error',
  });

  /* ---- screens ---- */
  function showStep(name) {
    STEPS.forEach((step) => panel.classList.remove(`${P}-panel-${step}`));
    panel.classList.add(`${P}-panel-${name}`);
    $$('[data-step]').forEach((section) => hide(section, section.dataset.step !== name));
    $$('[data-head]').forEach((head) => {
      const visible = head.dataset.head === name;
      hide(head, !visible);
      if (visible) modal.setAttribute('aria-labelledby', head.dataset.headId);
    });
    if (name === 'choose') modal.setAttribute('aria-describedby', `${uid}-desc`);
    else modal.removeAttribute('aria-describedby');
    panel.scrollTop = 0;
  }

  const cancelAdvance = () => {
    clearTimeout(advanceTimer);
    advanceTimer = null;
  };

  function showSelected() {
    if (!source) return;
    selectedImg.src = source.src;
    selectedImg.alt = source.type === 'upload' ? 'Your uploaded wall photo' : source.name;
    generateError.textContent = '';
    showStep('selected');
    announce(STATUS.selected);
    generate.focus();
  }

  const advanceToSelected = () => {
    cancelAdvance();
    advanceTimer = setTimeout(() => {
      advanceTimer = null;
      showSelected();
    }, TIMING.advanceMs);
  };

  /* ---- templates ---- */
  function clearTemplates() {
    cancelAdvance();
    templates.forEach((t) => {
      t.classList.remove(`${P}-template-selected`);
      t.setAttribute('aria-pressed', 'false');
    });
    if (source && source.type === 'template') source = null;
  }

  // eslint-disable-next-line no-use-before-define
  const clearUploadSilently = () => clearUpload(true);

  templates.forEach((button) => {
    button.addEventListener('click', () => {
      const t = settings.templates[Number(button.dataset.template)];
      if (button.classList.contains(`${P}-template-selected`)) {
        clearTemplates();
        announce(fill(STATUS.deselected, { name: t.name }));
        return;
      }
      templates.forEach((other) => {
        other.classList.remove(`${P}-template-selected`);
        other.setAttribute('aria-pressed', 'false');
      });
      button.classList.add(`${P}-template-selected`);
      button.setAttribute('aria-pressed', 'true');
      clearUploadSilently();
      source = {
        type: 'template',
        src: t.src,
        wallArea: parseArea(t.wallArea, settings.uploadArea),
        name: t.name,
        templateId: t.name.toLowerCase().replace(/\s+/g, '_'),
      };
      trackEvent('try_on_your_wall_template_select', {
        imageSource: 'template', templateId: source.templateId, templatePosition: templates.indexOf(button) + 1,
      });
      error.textContent = '';
      announce(fill(STATUS.template, { name: t.name }));
      advanceToSelected();
    });
  });

  /* ---- upload ---- */
  function showUploadState(state) {
    hide(dropzone, state !== 'empty');
    hide(uploading, state !== 'uploading');
    hide(uploadPreview, state !== 'done');
    if (state !== 'uploading') uploading.classList.remove(`${P}-uploading-active`);
  }

  function clearUpload(silent) {
    uploadRunId += 1;
    cancelAdvance();
    if (uploadUrl) {
      URL.revokeObjectURL(uploadUrl);
      uploadUrl = null;
    }
    fileInput.value = '';
    uploadImg.removeAttribute('src');
    uploadName.textContent = '';
    showUploadState('empty');
    if (source && source.type === 'upload') {
      source = null;
      if (!silent) announce(STATUS.removed);
    }
  }

  function handleFile(file) {
    error.textContent = '';
    if (!file) return;
    if (!settings.acceptedTypes.includes(file.type)) {
      fileInput.value = '';
      error.textContent = labels.errorType;
      trackError('validation', 'INVALID_FILE_TYPE', 'uploaded_image');
      return;
    }
    if (file.size > settings.maxFileSizeMb * 1024 * 1024) {
      fileInput.value = '';
      error.textContent = fill(labels.errorSize, { max: settings.maxFileSizeMb });
      trackError('validation', 'FILE_TOO_LARGE', 'uploaded_image');
      return;
    }
    clearTemplates();
    clearUpload(true);
    const thisUpload = uploadRunId;
    const url = URL.createObjectURL(file);
    showUploadState('uploading');
    // restarts the fill transition
    // eslint-disable-next-line no-unused-expressions
    uploading.offsetHeight;
    uploading.classList.add(`${P}-uploading-active`);
    announce(STATUS.uploading);
    Promise.all([loadImage(url), delay(TIMING.minUploadMs)]).then(() => {
      if (thisUpload !== uploadRunId) {
        URL.revokeObjectURL(url);
        return;
      }
      uploadUrl = url;
      uploadImg.src = url;
      uploadName.textContent = file.name;
      showUploadState('done');
      source = {
        type: 'upload', src: url, wallArea: settings.uploadArea, name: file.name,
      };
      trackEvent('try_on_your_wall_image_upload', {
        imageSource: 'uploaded_image', fileType: file.type === 'image/png' ? 'png' : 'jpg', status: 'success',
      });
      announce(STATUS.uploaded);
      advanceToSelected();
    }).catch(() => {
      URL.revokeObjectURL(url);
      if (thisUpload !== uploadRunId) return;
      showUploadState('empty');
      fileInput.value = '';
      error.textContent = labels.errorRead;
      trackError('upload', 'FILE_READ_FAILED', 'uploaded_image');
    });
  }

  fileInput.addEventListener('change', () => handleFile(fileInput.files && fileInput.files[0]));
  ['dragenter', 'dragover'].forEach((type) => dropzone.addEventListener(type, (e) => {
    e.preventDefault();
    dropzone.classList.add(`${P}-dropzone-dragover`);
  }));
  ['dragleave', 'dragend'].forEach((type) => dropzone.addEventListener(type, () => {
    dropzone.classList.remove(`${P}-dropzone-dragover`);
  }));
  dropzone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropzone.classList.remove(`${P}-dropzone-dragover`);
    handleFile(e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]);
  });
  $('[data-upload-remove]').addEventListener('click', () => {
    clearUpload(false);
    fileInput.focus();
  });

  /* ---- previews of this wallpaper: a slider, kept in sessionStorage ---- */
  const storageKey = () => `${STORAGE_KEY}${item?.code || ''}`;
  function loadPreviews() {
    try {
      const stored = JSON.parse(window.sessionStorage.getItem(storageKey()));
      return (Array.isArray(stored) ? stored : [])
        .filter((p) => p && typeof p.src === 'string' && p.src.indexOf('data:image/') === 0)
        .slice(-settings.maxPreviews);
    } catch (e) {
      return [];
    }
  }
  function storePreviews() {
    const list = previews.slice();
    while (list.length) {
      try {
        window.sessionStorage.setItem(storageKey(), JSON.stringify(list));
        return;
      } catch (e) {
        list.shift(); // storage full: the oldest are left out of the stored copy
      }
    }
    try {
      window.sessionStorage.removeItem(storageKey());
    } catch (e) {
      // storage blocked
    }
  }

  function renderSlider() {
    const total = previews.length;
    hide(slider, total < 2);
    if (total < 2) return;
    if (sliderDots.children.length !== total) {
      sliderDots.replaceChildren(...previews.map((p, i) => {
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.className = `${P}-slider-dot`;
        dot.dataset.slideTo = String(i);
        dot.setAttribute('aria-label', fill(STATUS.slide, { current: i + 1, total }));
        return dot;
      }));
    }
    [...sliderDots.children].forEach((dot, i) => {
      dot.classList.toggle(`${P}-slider-dot-active`, i === current);
      dot.setAttribute('aria-current', i === current ? 'true' : 'false');
    });
    slidePrev.disabled = current <= 0;
    slideNext.disabled = current >= total - 1;
  }

  function showPreview(index, direction) {
    if (!previews.length) return;
    current = Math.max(0, Math.min(previews.length - 1, index));
    resultSrc = previews[current].src;
    resultImg.src = resultSrc;
    resultImg.alt = `Preview of ${item?.name || 'the wallpaper'} on your wall`;
    resultImg.classList.remove(`${P}-media-img-from-left`, `${P}-media-img-from-right`);
    if (direction) {
      // restarts the slide-in
      // eslint-disable-next-line no-unused-expressions
      resultImg.offsetWidth;
      resultImg.classList.add(`${P}-media-img-from-${direction}`);
    }
    renderSlider();
  }

  function goToPreview(index) {
    if (index < 0 || index >= previews.length || index === current) return;
    showPreview(index, index > current ? 'right' : 'left');
    announce(fill(STATUS.slide, { current: current + 1, total: previews.length }));
  }

  function addPreview(preview) {
    let index = previews.findIndex((p) => p.key === preview.key);
    if (index !== -1) previews[index] = preview;
    else {
      previews.push(preview);
      if (previews.length > settings.maxPreviews) previews.shift();
      index = previews.length - 1;
    }
    storePreviews();
    showPreview(index);
  }

  slidePrev.addEventListener('click', () => goToPreview(current - 1));
  slideNext.addEventListener('click', () => goToPreview(current + 1));
  sliderDots.addEventListener('click', (e) => {
    const dot = e.target.closest('[data-slide-to]');
    if (dot) goToPreview(Number(dot.dataset.slideTo));
  });
  slider.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    goToPreview(current + (e.key === 'ArrowLeft' ? -1 : 1));
  });
  let swipeStart = null;
  resultMedia.addEventListener('touchstart', (e) => {
    const touch = e.touches && e.touches[0];
    swipeStart = previews.length > 1 && touch && !e.target.closest(`.${P}-media-icons, [data-slider]`)
      ? { x: touch.clientX, y: touch.clientY } : null;
  }, { passive: true });
  resultMedia.addEventListener('touchend', (e) => {
    const touch = e.changedTouches && e.changedTouches[0];
    if (!swipeStart || !touch) {
      swipeStart = null;
      return;
    }
    const dx = touch.clientX - swipeStart.x;
    const dy = touch.clientY - swipeStart.y;
    swipeStart = null;
    if (Math.abs(dx) >= 40 && Math.abs(dx) > Math.abs(dy)) goToPreview(current + (dx < 0 ? 1 : -1));
  });

  /* ---- the card's cart and heart (the single source) ---- */
  const cardCart = () => {
    const node = item?.cart;
    if (!node) return null;
    return {
      node,
      add: node.querySelector('.wallpaper-collection-add'),
      stepper: node.querySelector('.wallpaper-collection-quantity'),
      steps: node.querySelectorAll('.wallpaper-collection-step'),
      count: node.querySelector('.wallpaper-collection-step-count'),
      message: node.querySelector('.wallpaper-collection-cart-message'),
    };
  };

  function renderCart() {
    const cart = cardCart();
    hide(cartBox, !cart);
    if (!cart) return;
    const qty = parseInt(cart.count?.textContent, 10) || 0;
    const inCart = !cart.add || cart.add.hidden;
    hide(addBtn, inCart);
    hide(stepper, !inCart);
    qtyEl.textContent = pad(Math.max(qty, 1));
    minus.classList.toggle(`${P}-stepper-btn-delete`, qty <= 1);
    minus.setAttribute('aria-label', qty <= 1 ? 'Remove from cart' : 'Decrease quantity');
    plus.disabled = Boolean(cart.steps[1]?.disabled);
    const busy = cart.node.classList.contains('is-busy') ? 'true' : 'false';
    [addBtn, minus, plus].forEach((button) => button.setAttribute('aria-disabled', busy));
    const text = cart.message && !cart.message.hidden ? cart.message.textContent : '';
    cartMessage.textContent = text;
    cartMessage.classList.toggle('is-error', Boolean(cart.message?.classList.contains('is-error')));
    hide(cartMessage, !text);
    if (isOpen() && !modal.contains(document.activeElement)) {
      // the card's own buttons take the focus after a change: bring it back to the modal's
      (inCart ? plus : addBtn).focus();
    }
  }

  function renderHeart() {
    const heart = item?.heart;
    hide(wishlistBtn, !heart);
    if (!heart) return;
    const saved = heart.getAttribute('aria-pressed') === 'true';
    wishlistBtn.setAttribute('aria-pressed', String(saved));
    wishlistBtn.setAttribute('aria-label', saved ? 'Remove from wishlist' : 'Add to wishlist');
  }

  const clickCard = (button) => {
    if (!button || button.getAttribute('aria-disabled') === 'true') return;
    button.click();
  };
  addBtn.addEventListener('click', () => {
    if (addBtn.getAttribute('aria-disabled') === 'true') return;
    clickCard(cardCart()?.add);
  });
  minus.addEventListener('click', () => {
    if (minus.getAttribute('aria-disabled') === 'true') return;
    clickCard(cardCart()?.steps[0]);
  });
  plus.addEventListener('click', () => {
    if (plus.getAttribute('aria-disabled') === 'true' || plus.disabled) return;
    clickCard(cardCart()?.steps[1]);
  });
  wishlistBtn.addEventListener('click', () => item?.heart?.click());

  // the site's share block, built once; its title / link / image cells are read when a network is
  // clicked, so each open only updates them for the wallpaper on show
  let share = null;
  const textCell = (value) => {
    const para = document.createElement('p');
    para.textContent = value;
    return para;
  };
  function loadShare() {
    share = share || (async () => {
      const block = buildBlock('share', [
        ['Share Options', { elems: [textCell(SHARE_OPTIONS)] }],
        ['Share Title', { elems: [textCell('')] }],
        ['Share Link', { elems: [textCell('')] }],
        ['Share Image', { elems: [document.createElement('a')] }],
        ['Button Label', { elems: [textCell('Share this wallpaper')] }],
      ]);
      const [, title, link, image] = [...block.children].map((row) => row.children[1]);
      const wrapper = document.createElement('div');
      wrapper.append(block);
      shareHost.append(wrapper);
      decorateBlock(block);
      await loadBlock(block);
      const ok = Boolean(block.querySelector('.share-wrap'));
      if (!ok) shareHost.replaceChildren(); // no share block on this site: the fallback button
      return ok ? { title, link, image } : null;
    })();
    return share;
  }
  async function updateShare() {
    const cells = await loadShare();
    hide(shareFallback, Boolean(cells));
    if (!cells) return;
    cells.title.firstElementChild.textContent = item?.name || document.title;
    cells.link.firstElementChild.textContent = item?.url || window.location.href;
    const a = cells.image.querySelector('a');
    if (item?.image) a.href = item.image;
    else a.removeAttribute('href');
  }

  shareFallback.addEventListener('click', async () => {
    const url = item?.url || window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: item?.name || document.title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      announce(STATUS.copied);
    } catch (e) {
      // share cancelled or not allowed
    }
  });
  $('[data-download]').addEventListener('click', () => {
    if (!resultSrc) return;
    const link = document.createElement('a');
    link.href = resultSrc;
    link.download = settings.downloadName || 'wallpaper-preview.jpg';
    document.body.append(link);
    link.click();
    link.remove();
  });

  /* ---- generate ---- */
  generate.addEventListener('click', () => {
    if (!source) return;
    runId += 1;
    const thisRun = runId;
    const used = source;
    const info = sourceInfo();
    const tile = settings.tile || item.image;
    trackEvent('try_on_your_wall_generate_click', {
      cta: generate.textContent.trim(), imageSource: info.imageSource, templateId: info.templateId, status: 'initiated',
    });
    generateError.textContent = '';
    showStep('loading');
    announce(STATUS.loading);
    $(`.${P}-close`).focus();
    const options = {
      wallArea: used.wallArea, tileCrop: settings.tileCrop, tileWidth: settings.tileWidth,
    };
    // toDataURL throws if an image is not CORS-readable: handled below like any other failure
    const work = Promise.all([loadImage(used.src), loadImage(tile)])
      .then(([room, tileImg]) => compose(room, tileImg, options).toDataURL('image/jpeg', 0.9));
    Promise.all([work, delay(TIMING.minLoaderMs)]).then(([src]) => {
      if (thisRun !== runId) return;
      addPreview({ src, key: `${used.src}|${tile}` });
      renderCart();
      showStep('result');
      trackEvent('try_on_your_wall_preview_success', {
        imageSource: info.imageSource, templateId: info.templateId, status: 'success',
      });
      announce(STATUS.ready);
      (addBtn.classList.contains(`${P}-hidden`) ? plus : addBtn).focus();
    }).catch(() => {
      if (thisRun !== runId) return;
      showStep('selected');
      trackError('generation', 'PREVIEW_GENERATION_FAILED', info.imageSource);
      generateError.textContent = labels.errorGenerate;
      generate.focus();
    });
  });

  /* ---- change image, reset, open / close ---- */
  function resetFlow() {
    runId += 1;
    cancelAdvance();
    resultSrc = null;
    resultImg.removeAttribute('src');
    selectedImg.removeAttribute('src');
    clearUpload(true);
    clearTemplates();
    source = null;
    error.textContent = '';
    generateError.textContent = '';
    showStep('choose');
  }

  $$('[data-change]').forEach((button) => button.addEventListener('click', () => {
    trackEvent('try_on_your_wall_change_image_click', {
      cta: button.textContent.trim(), imageSource: sourceInfo().imageSource, journeyStep: 'change_image',
    });
    resetFlow();
    fileInput.focus();
  }));

  function close(cta) {
    if (!isOpen()) return;
    trackEvent('try_on_your_wall_close', { cta, journeyStep: 'experience_close', imageSource: sourceInfo().imageSource });
    runId += 1;
    uploadRunId += 1;
    cancelAdvance();
    cartObserver?.disconnect();
    heartObserver?.disconnect();
    modal.classList.remove(`${P}-open`);
    modal.setAttribute('aria-hidden', 'true');
    document.documentElement.classList.remove(`${P}-lock`);
    lastFocused?.focus();
  }

  $$('[data-close]').forEach((el) => el.addEventListener('click', () => close('close')));
  // capture: seen before the share block's own Escape handling
  document.addEventListener('keydown', (e) => {
    if (!isOpen()) return;
    if (e.key === 'Escape') {
      // an open share menu closes first (the share block does it), the modal stays
      if (modal.querySelector('.share-menu:not([hidden])')) return;
      close('escape');
      return;
    }
    if (e.key !== 'Tab') return;
    // focus trap: Tab cycles through the visible, enabled controls
    const focusable = $$('button, input, [href], [tabindex]').filter((el) => !el.disabled
      && el.getAttribute('tabindex') !== '-1' && el.getClientRects().length && !el.closest(`.${P}-hidden`));
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }, true);

  function open(next) {
    item = next;
    lastFocused = next.opener || document.activeElement;
    resetFlow();
    previews = loadPreviews();
    current = -1;
    sliderDots.replaceChildren();
    renderCart();
    renderHeart();
    cartObserver?.disconnect();
    heartObserver?.disconnect();
    if (item.cart) {
      cartObserver = new MutationObserver(renderCart);
      cartObserver.observe(item.cart, {
        subtree: true, attributes: true, childList: true, characterData: true,
      });
    }
    if (item.heart) {
      heartObserver = new MutationObserver(renderHeart);
      heartObserver.observe(item.heart, { attributes: true, attributeFilter: ['aria-pressed'] });
    }
    updateShare();
    modal.classList.add(`${P}-open`);
    modal.setAttribute('aria-hidden', 'false');
    document.documentElement.classList.add(`${P}-lock`);
    fileInput.focus();
    trackEvent('try_on_your_wall_open', {
      cta: (lastFocused?.textContent || '').trim(),
      component: 'Wallpaper Collection',
      journeyStep: 'experience_open',
      productPrice: item.price || '',
      productQuantity: '',
      currency: 'INR',
    });
  }

  return { open };
}
