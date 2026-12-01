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

export default function decorate(block) {
  tocCount += 1;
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
