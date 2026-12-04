/*
 * Table of Contents
 * In-page jump list.
 *   - default: authored label row ("IN THIS ARTICLE") + a list of links to headings, with a
 *     Hide/Show toggle. A link whose #id is missing is matched to a heading by its text.
 *   - sidebar: authored links, else built from the Article Section blocks (see decorateSidebar).
 */
let tocCount = 0;

function normalize(text) {
  return (text || '').replace(/\s+/g, ' ').trim().toLowerCase();
}

/**
 * Resolves a link's in-page target. Uses the #hash id when it exists on the
 * page, otherwise matches the link text against heading text.
 */
function resolveTarget(link, block) {
  const href = link.getAttribute('href') || '';
  const hashIndex = href.indexOf('#');
  if (hashIndex >= 0) {
    const id = decodeURIComponent(href.slice(hashIndex + 1));
    if (id) {
      const byId = document.getElementById(id);
      if (byId && !block.contains(byId)) return byId;
    }
  }
  const text = normalize(link.textContent);
  if (!text) return null;
  const headings = [...document.querySelectorAll('main h2, main h3')]
    .filter((h) => !block.contains(h));
  return headings.find((h) => normalize(h.textContent) === text) || null;
}

function isInPageLink(link) {
  const href = link.getAttribute('href') || '';
  if (href.startsWith('#')) return true;
  try {
    const url = new URL(href, window.location.href);
    return url.hash && url.pathname === window.location.pathname;
  } catch (e) {
    return false;
  }
}

/* same rule as blocks/article-section (aem.js toClassName), so ids match without a shared import */
function toId(text) {
  return normalize(text).replace(/^#/, '').replace(/[^0-9a-z]/gi, '-').replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

const SIDEBAR_TITLE_LABELS = ['title', 'heading', 'label'];
const LINK_HEADER_LABELS = ['link text', 'link-text', 'text', 'label'];

/** a "Label | value" field of a not yet decorated block */
function rawField(block, labels) {
  const row = [...block.children].find((r) => r.children.length > 1
    && labels.includes(normalize(r.children[0].textContent)));
  return row ? row.children[1] : null;
}

/**
 * The article's sections, in page order: { text, id, block }. Read from the Article Section
 * blocks whether or not they are decorated yet (this block usually decorates first). Ids follow
 * the article-section rule: Anchor ID, else the Section Header; duplicates get -2, -3...
 */
function articleSections() {
  const used = new Set();
  return [...document.querySelectorAll('main .article-section')].map((section) => {
    const h2 = section.querySelector('.article-section-header h2');
    if (h2) {
      used.add(h2.id);
      return { text: h2.textContent.trim(), id: h2.id, block: section };
    }
    const header = rawField(section, ['section header', 'section title', 'header', 'title'])
      || section.querySelector('h1, h2, h3');
    const text = (header?.textContent || '').replace(/\s+/g, ' ').trim();
    const anchor = rawField(section, ['anchor id', 'anchor', 'id'])?.textContent || '';
    const base = toId(anchor) || toId(text) || 'section';
    let id = base;
    let n = 2;
    while (used.has(id)) {
      id = `${base}-${n}`;
      n += 1;
    }
    used.add(id);
    return { text, id, block: section };
  }).filter((s) => s.text);
}

/** the element a link points to: its #id, else the section whose header has the link's text */
function sidebarTarget(a, sections) {
  const id = decodeURIComponent((a.getAttribute('href') || '').split('#')[1] || '');
  const byId = id && document.getElementById(id);
  if (byId) return byId;
  const text = normalize(a.textContent);
  const section = sections.find((s) => normalize(s.text) === text || s.id === id);
  return section ? (section.block.querySelector('h2') || section.block) : null;
}

/** Marks the link of the section most recently scrolled to as the current one. */
function trackActive(links, sections) {
  if (!('IntersectionObserver' in window) || !links.length) return;
  const blocks = links.map((a) => {
    const target = sidebarTarget(a, sections);
    return target ? target.closest('.article-section') || target : null;
  });
  const setActive = (index) => links.forEach((a, i) => {
    if (i === index) a.setAttribute('aria-current', 'true');
    else a.removeAttribute('aria-current');
  });
  // Behaviour on load, while the top of the page (banner) is shown and no section has been
  // reached yet: true  = the first item is highlighted (current requirement)
  //                false = nothing is highlighted until a section is reached
  // UAT may ask for "no default selection on load": set this to false (one-line change).
  const SELECT_FIRST_ON_LOAD = true;
  const NONE_REACHED = SELECT_FIRST_ON_LOAD ? 0 : -1;

  const update = () => {
    // the current section: the last one whose top is above 40% of the viewport
    const line = window.innerHeight * 0.4;
    let current = NONE_REACHED;
    blocks.forEach((b, i) => {
      // skip sections without layout (hidden/not loaded yet): their rect top is 0
      if (!b || !b.getClientRects().length) return;
      if (b.getBoundingClientRect().top <= line) current = i;
    });
    setActive(current);
  };

  update();
  // IntersectionObserver only fires on threshold crossings, so layout shifts while the page
  // loads (banner, images, lazy sections) would leave a stale result: recompute on those too.
  const observer = new IntersectionObserver(update, {
    rootMargin: '0px 0px -60% 0px',
    threshold: [0, 1],
  });
  blocks.filter(Boolean).forEach((b) => observer.observe(b));
  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  window.addEventListener('load', update);
  if ('ResizeObserver' in window) new ResizeObserver(update).observe(document.body);
}

/**
 * Sidebar variant ("Table of Contents (sidebar)", Blogs-Revamp PDP design).
 * Authoring, "Label | value" rows:
 *   | Title     | In this article |
 *   | Link Text | Link            |   <- header row of the link list
 *   | What is a primer? | #what   |   <- one row per link (an #anchor or a link to it)
 * Without link rows the list is built from the page's Article Section blocks (Section Header,
 * #Anchor ID), so migrated pages need none. A link whose #id is missing is matched to a section
 * by its text. The current section is highlighted while reading. From 900px the block's section
 * becomes a sticky right-hand column beside the rest of the page (see the CSS).
 */
function decorateSidebar(block) {
  const rows = [...block.children];
  const titleCell = rawField(block, SIDEBAR_TITLE_LABELS);
  const linkRows = rows.filter((r) => {
    const [first, second] = r.children;
    if (!first || !second || second === titleCell) return false;
    if (LINK_HEADER_LABELS.includes(normalize(first.textContent))
      && ['link', 'url', 'anchor', 'target'].includes(normalize(second.textContent))) return false;
    return normalize(first.textContent) && (second.querySelector('a') || normalize(second.textContent));
  });
  const label = (titleCell?.textContent
    || (rows.length === 1 && rows[0].children.length === 1 ? rows[0].textContent : '')
    || 'In this article').trim();

  const title = document.createElement('h2');
  title.className = 'table-of-contents-title';
  title.textContent = label;
  title.id = `table-of-contents-title-${tocCount}`;
  const nav = document.createElement('nav');
  nav.setAttribute('aria-labelledby', title.id);
  const list = document.createElement('ul');
  list.className = 'table-of-contents-list';
  list.id = `table-of-contents-list-${tocCount}`;
  nav.append(list);

  const sections = articleSections();
  const entries = linkRows.length
    ? linkRows.map((r) => {
      const [textCell, linkCell] = r.children;
      const raw = linkCell.querySelector('a')?.getAttribute('href') || linkCell.textContent.trim();
      const href = raw.startsWith('#') || raw.includes('#') ? raw : `#${toId(raw)}`;
      return { text: textCell.textContent.trim(), href };
    })
    : sections.map((s) => ({ text: s.text, href: `#${s.id}` }));

  entries.forEach(({ text, href }) => {
    const li = document.createElement('li');
    const a = document.createElement('a');
    a.href = href;
    a.textContent = text;
    a.addEventListener('click', (e) => {
      const target = sidebarTarget(a, articleSections());
      if (!target) return;
      e.preventDefault();
      if (!target.id) target.id = toId(a.textContent);
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      window.history.replaceState(null, '', `#${target.id}`);
    });
    li.append(a);
    list.append(li);
  });

  block.replaceChildren(title, nav);
  if (!entries.length) {
    block.hidden = true;
    return;
  }
  // the section blocks are already in the page (decorated or not): track them right away
  trackActive([...list.querySelectorAll('a')], sections);
}

export default function decorate(block) {
  tocCount += 1;
  if (block.classList.contains('sidebar')) {
    decorateSidebar(block);
    return;
  }
  const rows = [...block.children];

  // Find the row holding links; the label is any earlier row with text and no links.
  const linkRowIndex = rows.findIndex((row) => row.querySelector('a'));
  const labelRow = rows.find((row, i) => (linkRowIndex < 0 || i < linkRowIndex)
    && !row.querySelector('a') && row.textContent.trim());
  const label = labelRow ? labelRow.textContent.trim() : '';

  // Collect every link across all link-bearing rows (authors may split them).
  const links = rows
    .filter((row) => row !== labelRow)
    .flatMap((row) => [...row.querySelectorAll('a')]);

  const list = document.createElement('ul');
  list.className = 'table-of-contents-list';
  list.id = `table-of-contents-list-${tocCount}`;

  links.forEach((link) => {
    const li = document.createElement('li');
    const a = document.createElement('a');
    a.textContent = link.textContent.trim();
    a.href = link.getAttribute('href') || '#';
    if (isInPageLink(link)) {
      a.addEventListener('click', (e) => {
        const target = resolveTarget(link, block);
        if (!target) return;
        e.preventDefault();
        if (!target.id) target.id = `toc-target-${tocCount}-${list.children.length}`;
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        window.history.replaceState(null, '', `#${target.id}`);
      });
    }
    li.append(a);
    list.append(li);
  });

  // Fix hrefs once headings exist so links work without JS click handling too.
  window.requestAnimationFrame(() => {
    list.querySelectorAll('a').forEach((a, i) => {
      if (!isInPageLink(links[i])) return;
      const target = resolveTarget(links[i], block);
      if (target && target.id) a.href = `#${target.id}`;
    });
  });

  const header = document.createElement('div');
  header.className = 'table-of-contents-header';

  if (label) {
    const title = document.createElement('p');
    title.className = 'table-of-contents-label';
    title.textContent = label;
    header.append(title);
  }

  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'table-of-contents-toggle';
  toggle.setAttribute('aria-controls', list.id);
  toggle.setAttribute('aria-expanded', 'true');
  toggle.textContent = 'Hide';
  if (label) toggle.setAttribute('aria-label', `Hide ${label}`);
  toggle.addEventListener('click', () => {
    const expanded = toggle.getAttribute('aria-expanded') === 'true';
    toggle.setAttribute('aria-expanded', expanded ? 'false' : 'true');
    toggle.textContent = expanded ? 'Show' : 'Hide';
    if (label) toggle.setAttribute('aria-label', `${expanded ? 'Show' : 'Hide'} ${label}`);
    list.hidden = expanded;
  });
  header.append(toggle);

  if (!links.length) toggle.hidden = true;

  block.replaceChildren(header, list);
}
