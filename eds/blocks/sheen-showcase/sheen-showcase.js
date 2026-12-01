import { createOptimizedPicture } from '../../scripts/aem.js';

/**
 * sheen-showcase — auto-rotating vertical tabs over a full-width room image,
 * with a title and one product panel per tab.
 *
 * Authoring model (see README in sheen-showcase.css header): label | value
 * rows, then one row per tab:
 *   Eyebrow | Title | Auto-advance (seconds) | Indicator colour
 *   | Panel colour                                          <- label | value
 *   Tab | Background | Mobile background | Product image | Product name
 *   | Description | CTA label | CTA link | Second CTA label
 *   | Second CTA link | Tags (optional)                     <- header + rows
 * Unknown labels are ignored; the header row is recognised by its "Tab" and
 * "Background" cells. When every header name is a known column, the tab rows'
 * cells are read by those names (any order, any column optional); otherwise
 * (or without a header) by the original order, as before.
 * Tags (optional column, read by its header name): a short line under the
 * description, e.g. "Regal · Baroque · Couture · Heritage".
 * Mobile product image (optional column, collection variant only): the
 * product image / logo below 992px; Product image is then the desktop one.
 * Variant "collection" (sheen-showcase (collection)): the same tabs and panels
 * in the collection layout (styles only, see sheen-showcase.css).
 * Chapter images and timing (optional columns, read by their header names):
 *   Desktop image 1 / 2 / 3, Mobile image 1 / 2 / 3 (Background / Mobile
 *   background still work as image 1): the chapter's images, shown in turn;
 *   Image auto-scroll duration (seconds): time per image (empty / 0 = no
 *   auto-scroll: the chapter stays on its first image);
 *   Auto move to next chapter (Yes / No) and Delay before moving to next
 *   chapter (seconds): after the chapter's last image (or, without auto-scroll,
 *   from when the chapter opens) the next chapter starts after the delay.
 *   When any chapter fills one of these timing columns they drive the block
 *   (per chapter); otherwise the block-level Auto-advance works as before.
 * Mobile background (below 992px): the tab's own; else the block's shared
 * "Mobile background" row (older pages); else the tab's Background.
 *
 * As on the source, the tabs advance every N seconds (0 / empty = off) and a
 * picked tab stays for one more cycle. Rotation pauses while the pointer or
 * keyboard focus is inside the block, and never runs with reduced motion.
 */

// the site's analytics (scripts/analytics_1.js) when the site has it: loaded on its own, so a site
// without it still shows the block (a failed static import would stop the whole block)
let analytics = null;
// eslint-disable-next-line import/no-unresolved
import('../../scripts/analytics_1.js').then((module) => { analytics = module; }).catch(() => {});
const track = (name, data) => {
  try {
    if (analytics && typeof analytics[name] === 'function') analytics[name](data);
  } catch (e) {
    // analytics must never break the block
  }
};

const DESKTOP_MEDIA = '(min-width: 992px)';
const FIELDS = {
  eyebrow: 'eyebrow',
  title: 'title',
  'mobile background': 'mobileBg',
  'auto-advance (seconds)': 'auto',
  'auto-advance': 'auto',
  'indicator colour': 'accent',
  'indicator color': 'accent',
  'panel colour': 'panel',
  'panel color': 'panel',
};
const COLOUR = /^#[0-9a-f]{3,8}$|^(rgb|hsl)a?\([\d\s.,%/]+\)$/i;
// the tab rows' columns, by the header row's names
const COLUMNS = {
  tab: 'name',
  background: 'bg',
  'desktop background': 'bg',
  'mobile background': 'mobileBg',
  'product image': 'product',
  'desktop product image': 'product',
  'mobile product image': 'mobileProduct',
  'product name': 'title',
  description: 'desc',
  'cta label': 'ctaLabel',
  'cta link': 'ctaLink',
  'second cta label': 'cta2Label',
  'second cta link': 'cta2Link',
  tags: 'tags',
  // a chapter's images (1 = Background / Mobile background) and its timing
  'desktop image': 'bg',
  'desktop image 1': 'bg',
  'desktop image 2': 'bg2',
  'desktop image 3': 'bg3',
  'mobile image': 'mobileBg',
  'mobile image 1': 'mobileBg',
  'mobile image 2': 'mobileBg2',
  'mobile image 3': 'mobileBg3',
  'image auto-scroll duration': 'imageSeconds',
  'image auto-scroll': 'imageSeconds',
  'image auto scroll duration': 'imageSeconds',
  'image auto scroll': 'imageSeconds',
  'image duration': 'imageSeconds',
  'auto move to next chapter': 'autoNext',
  'auto move to next': 'autoNext',
  'auto next chapter': 'autoNext',
  'delay before moving to next chapter': 'nextSeconds',
  'delay before next chapter': 'nextSeconds',
  'next chapter delay': 'nextSeconds',
};

// the columns of pages without a header row (the original order)
const DEFAULT_ORDER = ['name', 'bg', 'product', 'title', 'desc', 'ctaLabel', 'ctaLink', 'cta2Label', 'cta2Link'];

const text = (cell) => (cell?.textContent || '').replace(/\s+/g, ' ').trim();
// a header name without its hint in brackets: "Image auto-scroll duration (seconds)" -> known name
const columnName = (cell) => text(cell).toLowerCase().replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ')
  .trim();
const YES = /^(yes|y|true|on|1)$/i;
const secondsOf = (value) => {
  const n = parseFloat(value);
  return Number.isFinite(n) && n > 0 ? n : 0;
};

function readModel(block) {
  const model = { tabs: [] };
  let inTabs = false;
  let order = DEFAULT_ORDER;
  [...block.children].forEach((row) => {
    const cells = [...row.children];
    const label = text(cells[0]).toLowerCase();
    const names = cells.map((cell) => COLUMNS[columnName(cell)]);
    if (label === 'tab' && (text(cells[1]).toLowerCase() === 'background'
      || (cells.length > 2 && names.every(Boolean)))) {
      inTabs = true;
      // by the header's names when every one is known; otherwise the original order, as before
      if (names.every(Boolean)) order = names;
      return;
    }
    const key = FIELDS[label];
    if (!inTabs && key && cells.length >= 2) {
      [, model[key]] = cells;
      return;
    }
    if (cells.length >= 3 && text(cells[0])) {
      const cell = (name) => cells[order.indexOf(name)];
      const ctaLink = cell('ctaLink');
      const cta2Link = cell('cta2Link');
      const cta2Href = cta2Link?.querySelector('a[href]')?.getAttribute('href') || text(cta2Link);
      model.tabs.push({
        name: text(cell('name')),
        bg: cell('bg')?.querySelector('img'),
        mobileBg: cell('mobileBg')?.querySelector('img'),
        // the chapter's images 2 and 3 (image 1 is bg / mobileBg)
        bgs: [cell('bg2'), cell('bg3')].map((c) => c?.querySelector('img') || null),
        mobileBgs: [cell('mobileBg2'), cell('mobileBg3')].map((c) => c?.querySelector('img') || null),
        imageSeconds: secondsOf(text(cell('imageSeconds'))),
        autoNext: YES.test(text(cell('autoNext'))),
        nextSeconds: secondsOf(text(cell('nextSeconds'))),
        timed: [cell('imageSeconds'), cell('autoNext'), cell('nextSeconds')].some((c) => text(c)),
        product: cell('product')?.querySelector('img'),
        mobileProduct: cell('mobileProduct')?.querySelector('img'),
        title: text(cell('title')),
        desc: cell('desc'),
        tags: text(cell('tags')),
        ctaLabel: text(cell('ctaLabel')),
        ctaLink: ctaLink?.querySelector('a[href]')?.href || text(ctaLink),
        cta2Label: text(cell('cta2Label')),
        cta2Link: cta2Href.replace(/#_blank$/, ''),
        cta2NewTab: /#_blank$/.test(cta2Href),
      });
    }
  });
  return model;
}

/**
 * A desktop image from 992px and a mobile one below (one image: both sizes of it).
 * Backgrounds use 1440 / 750; the collection's product image 400 / 400.
 */
function backgroundPicture(desktop, mobile, widths = { desktop: '1440', mobile: '750' }) {
  const src = mobile || desktop;
  const pic = createOptimizedPicture(src.src, desktop?.alt || mobile?.alt || '', false, mobile && desktop
    ? [{ width: widths.mobile }]
    : [{ media: DESKTOP_MEDIA, width: widths.desktop }, { width: widths.mobile }]);
  if (mobile && desktop) {
    const desk = createOptimizedPicture(desktop.src, desktop.alt || '', false, [{ width: widths.desktop }]);
    [...desk.querySelectorAll('source')].reverse().forEach((source) => {
      source.setAttribute('media', DESKTOP_MEDIA);
      pic.prepend(source);
    });
  }
  return pic;
}

export default function decorate(block) {
  const m = readModel(block);
  const tabs = m.tabs.filter((t) => t.name);
  if (!tabs.length) return;
  const uid = `sheen-showcase-${Math.random().toString(36).slice(2, 8)}`;
  if (COLOUR.test(text(m.accent))) block.style.setProperty('--sheen-showcase-indicator', text(m.accent));
  if (COLOUR.test(text(m.panel))) block.style.setProperty('--sheen-showcase-panel', text(m.panel));
  // the collection variant has a desktop and a mobile product image (logo)
  const twoProductImages = block.classList.contains('collection');
  // the shared mobile background of older pages, for tabs without their own
  const sharedMobileBg = m.mobileBg?.querySelector('img');

  const stage = document.createElement('div');
  stage.className = 'sheen-showcase-stage';

  // --- visual: backgrounds, tab list, title ---
  const visual = document.createElement('div');
  visual.className = 'sheen-showcase-visual';
  const bgs = document.createElement('div');
  bgs.className = 'sheen-showcase-backgrounds';
  const spacer = document.createElement('div');
  spacer.className = 'sheen-showcase-spacer';
  const tabsWrap = document.createElement('div');
  tabsWrap.className = 'sheen-showcase-tabs-wrap';
  const list = document.createElement('div');
  list.className = 'sheen-showcase-tabs';
  list.setAttribute('role', 'tablist');
  list.setAttribute('aria-orientation', 'vertical');
  tabsWrap.append(list);

  const titleBox = document.createElement('div');
  titleBox.className = 'sheen-showcase-title';
  if (text(m.eyebrow)) {
    const p = document.createElement('p');
    p.textContent = text(m.eyebrow);
    titleBox.append(p);
  }
  if (text(m.title)) {
    const h2 = document.createElement('h2');
    h2.textContent = text(m.title);
    titleBox.append(h2);
    list.setAttribute('aria-label', text(m.title));
  }
  visual.append(bgs, spacer, tabsWrap, titleBox);

  // --- product panels ---
  const panels = document.createElement('div');
  panels.className = 'sheen-showcase-panels';

  const buttons = [];
  const panelEls = [];
  const bgEls = [];
  tabs.forEach((tab, i) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'sheen-showcase-tab';
    button.id = `${uid}-tab-${i}`;
    button.setAttribute('role', 'tab');
    button.setAttribute('aria-controls', `${uid}-panel-${i}`);
    button.textContent = tab.name;
    list.append(button);
    buttons.push(button);

    const mobileBg = tab.mobileBg || sharedMobileBg;
    // the chapter's images: 1 (Background / Mobile background), then 2 and 3 when authored
    const images = [
      [tab.bg, mobileBg],
      [tab.bgs[0], tab.mobileBgs[0]],
      [tab.bgs[1], tab.mobileBgs[1]],
    ].filter(([desktop, mobile]) => desktop || mobile);
    let bg;
    if (images.length > 1) {
      bg = document.createElement('div');
      bg.classList.add('sheen-showcase-slides');
      images.forEach(([desktop, mobile], n) => {
        const slide = backgroundPicture(desktop, mobile);
        slide.classList.add('sheen-showcase-slide');
        slide.classList.toggle('is-active', n === 0);
        bg.append(slide);
      });
    } else {
      bg = images.length ? backgroundPicture(...images[0]) : document.createElement('div');
    }
    bg.classList.add('sheen-showcase-background');
    bgs.append(bg);
    bgEls.push(bg);

    const panel = document.createElement('div');
    panel.className = 'sheen-showcase-panel';
    panel.id = `${uid}-panel-${i}`;
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', button.id);
    const mobileProduct = twoProductImages ? tab.mobileProduct : null;
    if (tab.product || mobileProduct) {
      const product = mobileProduct
        ? backgroundPicture(tab.product, mobileProduct, { desktop: '400', mobile: '400' })
        : createOptimizedPicture(tab.product.src, tab.product.alt || '', false, [{ width: '400' }]);
      product.classList.add('sheen-showcase-product');
      panel.append(product);
    }
    const details = document.createElement('div');
    details.className = 'sheen-showcase-details';
    // name + description share one wrapper (source .rte), so the name spans
    // the description's width
    const copy = document.createElement('div');
    copy.className = 'sheen-showcase-copy';
    if (tab.title) {
      const h3 = document.createElement('h3');
      h3.textContent = tab.title;
      copy.append(h3);
    }
    if (text(tab.desc)) {
      const p = document.createElement('p');
      p.textContent = text(tab.desc);
      copy.append(p);
    }
    if (tab.tags) {
      const tags = document.createElement('p');
      tags.className = 'sheen-showcase-tags';
      tags.textContent = tab.tags;
      copy.append(tags);
    }
    if (copy.children.length) details.append(copy);
    if (tab.ctaLabel && tab.ctaLink) {
      const a = document.createElement('a');
      a.className = 'sheen-showcase-cta';
      a.href = tab.ctaLink;
      const label = document.createElement('span');
      label.textContent = tab.ctaLabel;
      const icon = document.createElement('span');
      icon.className = 'sheen-showcase-cta-icon';
      icon.setAttribute('aria-hidden', 'true');
      a.addEventListener('click', () => {
        const parentTitle = copy.querySelector('h3')?.textContent?.trim() || '';
        track('pushAdobeCtaClickEvent', {
          event: 'custom_cta_click',
          cta: tab.ctaLabel,
          parentTitle,
          destinationUrl: a.href,
        });
      });
      a.append(label, icon);
      details.append(a);
    }
    // ===== SECOND CTA (optional): text link below the CTA =====
    if (tab.cta2Label && tab.cta2Link) {
      const a2 = document.createElement('a');
      a2.className = 'sheen-showcase-cta-secondary';
      a2.href = tab.cta2Link;
      a2.textContent = tab.cta2Label;
      if (tab.cta2NewTab) {
        a2.target = '_blank';
        a2.rel = 'noopener';
      }
      a2.addEventListener('click', () => {
        const parentTitle = copy.querySelector('h3')?.textContent?.trim() || '';
        track('pushAdobeCtaClickEvent', {
          event: 'cta_link_text',
          cta: tab.cta2Label,
          parentTitle,
          destinationUrl: a2.href,
        });
      });
      details.append(a2);
    }
    panel.append(details);
    panels.append(panel);
    panelEls.push(panel);
  });

  stage.append(visual, panels);
  block.replaceChildren(stage);

  // --- tab state ---
  let current = -1;
  let slide = 0; // the image shown in the current chapter
  const slidesOf = (index) => [...bgEls[index].querySelectorAll(':scope > .sheen-showcase-slide')];
  const showSlide = (n) => {
    slide = n;
    slidesOf(current).forEach((el, i) => el.classList.toggle('is-active', i === n));
  };
  const select = (index, focus = false) => {
    if (index === current) {
      if (focus) buttons[index].focus();
      return;
    }
    current = index;
    // a chapter always starts on its first image
    slidesOf(index).forEach((el, i) => el.classList.toggle('is-active', i === 0));
    slide = 0;
    buttons.forEach((b, i) => {
      const on = i === index;
      b.setAttribute('aria-selected', on ? 'true' : 'false');
      b.tabIndex = on ? 0 : -1;
      b.classList.toggle('is-active', on);
      panelEls[i].hidden = !on;
      bgEls[i].hidden = !on;
    });
    if (focus) buttons[index].focus();
  };
  select(0);

  // source timing: tick every N ms, clicking tab `next`; a manual pick sets
  // `next` to the picked tab, so it stays for one more cycle
  const seconds = parseFloat(text(m.auto));
  const delay = Number.isFinite(seconds) && seconds > 0 ? seconds * 1000 : 0;
  let next = 1 % tabs.length;
  let hold = false;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // the chapters' own timing (images in turn, then the next chapter) when any chapter sets it
  const chapterTiming = tabs.some((t) => t.timed);
  let chapterTimer = null;
  // eslint-disable-next-line no-use-before-define
  const restartChapter = () => scheduleChapter();
  const pick = (index, focus) => {
    select(index, focus);
    next = index;
    if (chapterTiming) restartChapter();
  };
  buttons.forEach((b, i) => b.addEventListener('click', () => {
    const parentTitle = titleBox.querySelector('h2')?.textContent?.trim() || '';
    track('pushAdobeCalculatorEvents', {
      event: 'filter_click',
      filter: b.textContent.trim(),
      parentTitle,
    });
    pick(i);
  }));
  list.addEventListener('keydown', (e) => {
    const keys = {
      ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1,
    };
    let index;
    if (keys[e.key]) index = (current + keys[e.key] + tabs.length) % tabs.length;
    else if (e.key === 'Home') index = 0;
    else if (e.key === 'End') index = tabs.length - 1;
    else return;
    e.preventDefault();
    pick(index, true);
  });

  // as the rotation below: paused while the pointer or keyboard focus is inside the block
  const watchHold = () => {
    const pause = () => { hold = true; };
    const resume = () => { hold = block.matches(':hover') || block.contains(document.activeElement); };
    block.addEventListener('pointerenter', pause);
    block.addEventListener('pointerleave', resume);
    block.addEventListener('focusin', pause);
    block.addEventListener('focusout', () => setTimeout(resume));
  };

  // per chapter: image 1 -> 2 -> 3 every "Image auto-scroll duration"; after the last one (or at
  // once without auto-scroll) "Auto move to next chapter" waits its delay, then starts the next
  // chapter. A paused block waits until the pointer / focus leaves.
  function scheduleChapter() {
    clearTimeout(chapterTimer);
    chapterTimer = null;
    if (reduced) return;
    const tab = tabs[current];
    const count = slidesOf(current).length;
    const later = (action, ms) => {
      const run = () => {
        if (hold) {
          chapterTimer = setTimeout(run, 500);
          return;
        }
        action();
      };
      chapterTimer = setTimeout(run, ms);
    };
    if (tab.imageSeconds && slide < count - 1) {
      later(() => {
        showSlide(slide + 1);
        scheduleChapter();
      }, tab.imageSeconds * 1000);
      return;
    }
    if (tab.autoNext && tabs.length > 1) {
      const wait = tab.nextSeconds || tab.imageSeconds || seconds || 0;
      later(() => {
        select((current + 1) % tabs.length);
        scheduleChapter();
      }, wait * 1000);
    }
  }

  if (chapterTiming) {
    if (!reduced) {
      watchHold();
      scheduleChapter();
    }
  } else if (delay && tabs.length > 1 && !reduced) {
    watchHold();
    const tick = () => {
      if (!hold) {
        select(next);
        next = (next + 1) % tabs.length;
      }
      setTimeout(tick, delay);
    };
    setTimeout(tick, delay);
  }

  // hidden tabs' images load once the block is near the viewport, so a tab
  // change never shows an empty picture
  const preload = () => block.querySelectorAll('img[loading="lazy"]').forEach((img) => { img.loading = 'eager'; });
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      io.disconnect();
      preload();
    }, { rootMargin: '200px' });
    io.observe(block);
  } else preload();
}
