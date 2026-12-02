/*
 * Expert Tip
 * A highlighted tip between article sections (Blogs-Revamp "PDP" design): bulb icon, title and
 * text in a cream box with an orange left border. It is not an article section, so it is not
 * listed in "In this article".
 *
 * Authoring: block "Expert Tip", one "Label | value" row per field (every row optional):
 *   | Title   | e.g. Expert Tip (default when empty)        |
 *   | Content | the tip: paragraphs, lists, inline links    |
 * Blocks authored without labels still work: a first short bold line or heading is the title,
 * everything else is the content.
 * Migration .md convention:  :::expert-tip  **Title**  text…  :::
 * Self-contained: it needs only scripts/aem.js.
 */
import { toClassName } from '../../scripts/aem.js';

const DEFAULT_TITLE = 'Expert Tip';

const FIELDS = {
  title: 'title',
  heading: 'title',
  'tip-title': 'title',
  content: 'content',
  text: 'content',
  tip: 'content',
  description: 'content',
};

const BULB = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.6.5 1 1.2 1 2V16h5.2v-.2c0-.8.4-1.5 1-2A6 6 0 0 0 12 3Z"/></svg>';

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

/** nodes of a rich-text cell; bare text (a single paragraph) gets its <p> back */
function richNodes(cell) {
  if (!cell) return [];
  const nodes = [...cell.childNodes].filter((n) => n.nodeType === 1 || clean(n.textContent));
  const inline = nodes.every((n) => n.nodeType === 3
    || ['A', 'STRONG', 'EM', 'B', 'I', 'SPAN', 'BR', 'U'].includes(n.tagName));
  if (nodes.length && inline) {
    const p = document.createElement('p');
    p.append(...nodes);
    return [p];
  }
  return nodes;
}

/** unlabelled content: a leading heading or a paragraph that is only bold text is the title */
function splitLoose(cells) {
  const nodes = cells.flatMap(richNodes);
  const first = nodes[0];
  const isTitle = first && first.nodeType === 1 && (/^H[1-6]$/.test(first.tagName)
    || (first.tagName === 'P' && first.children.length === 1
      && ['STRONG', 'B'].includes(first.firstElementChild.tagName)
      && clean(first.textContent) === clean(first.firstElementChild.textContent)));
  return isTitle
    ? { title: clean(first.textContent), content: nodes.slice(1) }
    : { title: '', content: nodes };
}

export default function decorate(block) {
  const { fields, loose } = readFields(block);
  let title = clean(fields.title?.textContent);
  let content = richNodes(fields.content);
  if (!fields.content && loose.length) {
    const split = splitLoose(loose);
    content = split.content;
    if (!title) title = split.title;
  }

  const icon = document.createElement('span');
  icon.className = 'expert-tip-icon';
  icon.setAttribute('aria-hidden', 'true');
  icon.innerHTML = BULB;

  const body = document.createElement('div');
  body.className = 'expert-tip-body';
  const heading = document.createElement('p');
  heading.className = 'expert-tip-title';
  heading.textContent = title || DEFAULT_TITLE;
  const text = document.createElement('div');
  text.className = 'expert-tip-content';
  text.append(...content);
  body.append(heading, text);

  block.setAttribute('role', 'note');
  block.setAttribute('aria-label', heading.textContent);
  block.replaceChildren(icon, body);
}
