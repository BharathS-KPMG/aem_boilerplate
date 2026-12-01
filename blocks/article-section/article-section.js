/*
 * Article Section
 * One section of a blog article (Blogs-Revamp "PDP" design): the section header (H2, with a
 * divider) on top, the content on the left and the images in the right third (stacked when
 * there are several; below the content on mobile).
 *
 * Authoring: block "Article Section", one "Label | value" row per field:
 *   | Section Header | the section title: the H2, listed in "In this article"            |
 *   | Anchor ID      | optional jump target, e.g. why (no #); default: from the header   |
 *   | Content        | sub-points (H3 + paragraph), paragraphs, lists, tables              |
 *   | Images         | one or more images                                                  |
 * The section is reachable at #<Anchor ID>, so "In this article" (and any other link) can point
 * to it. Blocks authored without labels still work: the first heading is the header, images
 * go right, everything else is content.
 * Self-contained: it needs only scripts/aem.js.
 */
import { toClassName } from '../../scripts/aem.js';

const FIELDS = {
  'section-header': 'header',
  'section-title': 'header',
  header: 'header',
  title: 'header',
  'anchor-id': 'anchor',
  anchor: 'anchor',
  id: 'anchor',
  content: 'content',
  description: 'content',
  text: 'content',
  images: 'images',
  image: 'images',
};

const clean = (s) => (s || '').replace(/\s+/g, ' ').trim();

function readFields(block) {
  const fields = {};
  const loose = [];
  [...block.children].forEach((row) => {
    const [first, second] = row.children;
    const key = first && row.children.length > 1 && FIELDS[toClassName(clean(first.textContent))];
    if (key && !fields[key]) fields[key] = second;
    else loose.push(...row.children);
  });
  return { fields, loose };
}

function wrapTables(container) {
  container.querySelectorAll('table').forEach((table) => {
    if (table.parentElement.classList.contains('article-section-table')) return;
    const wrapper = document.createElement('div');
    wrapper.className = 'article-section-table';
    wrapper.tabIndex = 0;
    table.replaceWith(wrapper);
    wrapper.append(table);
  });
}

/** nodes of a rich-text cell; bare text (a single paragraph) gets its <p> back */
function richNodes(cell) {
  if (!cell) return [];
  const nodes = [...cell.childNodes].filter((n) => n.nodeType === 1 || clean(n.textContent));
  const inline = nodes.every((n) => n.nodeType === 3
    || ['A', 'STRONG', 'EM', 'B', 'I', 'SPAN', 'BR', 'U', 'SUB', 'SUP'].includes(n.tagName));
  if (nodes.length && inline) {
    const p = document.createElement('p');
    p.append(...nodes);
    return [p];
  }
  return nodes;
}

/** a unique, URL-safe id: the authored anchor, else the header text */
function anchorId(anchor, headerText) {
  const base = toClassName(clean(anchor).replace(/^#/, '')) || toClassName(headerText) || 'section';
  let id = base;
  let n = 2;
  while (document.getElementById(id)) {
    id = `${base}-${n}`;
    n += 1;
  }
  return id;
}

export default function decorate(block) {
  const { fields, loose } = readFields(block);

  // header text: the Section Header field, else the first authored heading
  const looseHeading = loose.map((cell) => cell.querySelector('h1, h2, h3')).find(Boolean);
  const headerText = clean((fields.header || looseHeading)?.textContent);

  // images: the Images field, else every image of the unlabelled cells
  const imageSource = fields.images ? [fields.images] : loose;
  const images = imageSource.flatMap((cell) => [...cell.querySelectorAll('picture')]
    .concat([...cell.querySelectorAll('img')].filter((img) => !img.closest('picture'))));
  images.forEach((pic) => pic.closest('p')?.replaceWith(pic));

  // content: the Content field, else the unlabelled cells without their header and images
  let contentNodes;
  if (fields.content) {
    contentNodes = richNodes(fields.content);
  } else {
    if (looseHeading && !fields.header) looseHeading.remove();
    contentNodes = loose.filter((cell) => clean(cell.textContent)).flatMap(richNodes);
  }

  const parts = [];
  if (headerText) {
    const header = document.createElement('div');
    header.className = 'article-section-header';
    const h2 = document.createElement('h2');
    h2.textContent = headerText;
    h2.id = anchorId(clean(fields.anchor?.textContent), headerText);
    header.append(h2);
    parts.push(header);
  }

  const body = document.createElement('div');
  body.className = 'article-section-body';
  if (contentNodes.length) {
    const content = document.createElement('div');
    content.className = 'article-section-content';
    content.append(...contentNodes);
    wrapTables(content);
    body.append(content);
  }
  if (images.length) {
    const media = document.createElement('div');
    media.className = 'article-section-media';
    images.forEach((pic) => {
      const img = pic.tagName === 'IMG' ? pic : pic.querySelector('img');
      if (img && !img.getAttribute('loading')) img.loading = 'lazy';
      media.append(pic);
    });
    body.append(media);
  }
  if (!contentNodes.length || !images.length) body.classList.add('single-column');
  if (body.children.length) parts.push(body);

  block.replaceChildren(...parts);
}
