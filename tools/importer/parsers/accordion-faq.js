/* eslint-disable */
/* global WebImporter */
/**
 * Parser for accordion (faq) (Accordion convention: 2 columns, one row per item).
 * Source (legacy FAQ): .each-container with .question and .answer.
 * Source (blog FAQ): .rte.text containing <div id="faqs"> with an H2, then H3 question + p answer
 *   pairs. The H2 stays default content before the block; questions become plain text.
 * Output: block "Accordion (faq)", each row | question (title cell) | answer (content cell) |.
 */

const isBlank = (node) => !node.textContent.replace(/ /g, ' ').trim()
  && !(node.nodeType === 1 && node.querySelector('img, picture, a[href]'));

/** Removes trailing <br> and &nbsp; whitespace at the end of an element. */
function trimTrailingBreaks(el) {
  let last = el.lastChild;
  while (last && ((last.nodeType === 3 && !last.textContent.replace(/ /g, ' ').trim())
    || (last.nodeType === 1 && last.tagName === 'BR'))) {
    last.remove();
    last = el.lastChild;
  }
}

function sitePath(href) {
  if (!href || href.startsWith('#') || /^(mailto|tel|javascript):/i.test(href)) return href;
  try {
    const url = new URL(href, 'https://www.asianpaints.com');
    if (!/(^|\.)asianpaints\.com$/.test(url.hostname) || !url.pathname.startsWith('/content/ap/en/home')) return href;
    const path = url.pathname.replace(/^\/content\/ap\/en\/home/, '').replace(/\.html$/, '').replace(/\/$/, '') || '/';
    return `${path}${url.search}${url.hash}`;
  } catch (e) {
    return href;
  }
}

/** Blog FAQ: H2 before the block, then one row per H3 question and the content until the next H3. */
function parseBlogFaq(element, document, faqs) {
  const cells = [];
  const intro = [];
  let current = null;
  [...faqs.children].forEach((child) => {
    if (child.matches('p.read-more-less')) return;
    if (child.tagName === 'H3') {
      const question = child.textContent.replace(/ /g, ' ').replace(/\s+/g, ' ').trim();
      if (!question) return;
      current = { question, answer: document.createElement('div') };
      cells.push(current);
      return;
    }
    if (isBlank(child)) return;
    if (!current) {
      intro.push(child);
      return;
    }
    trimTrailingBreaks(child);
    child.querySelectorAll('a[href]').forEach((a) => a.setAttribute('href', sitePath(a.getAttribute('href'))));
    current.answer.append(child);
  });

  const rows = cells.filter((item) => item.answer.childNodes.length)
    .map((item) => [item.question, item.answer]);
  const block = WebImporter.Blocks.createBlock(document, { name: 'Accordion (faq)', cells: rows });
  intro.forEach((node) => element.before(node));
  element.replaceWith(block);
}

export default function parse(element, { document }) {
  const blogFaqs = element.matches('#faqs') ? element : element.querySelector('#faqs');
  if (blogFaqs && blogFaqs.querySelector('h3')) {
    parseBlogFaq(element, document, blogFaqs);
    return;
  }

  const cells = [];
  element.querySelectorAll('.each-container').forEach((item) => {
    const question = item.querySelector('.question')?.textContent.trim();
    const answerSource = item.querySelector('.answer [itemprop="text"]') || item.querySelector('.answer');
    if (!question || !answerSource) return;
    const answer = document.createElement('div');
    answer.append(...answerSource.childNodes);
    cells.push([question, answer]);
  });
  const block = WebImporter.Blocks.createBlock(document, { name: 'Accordion (faq)', cells });
  element.replaceWith(block);
}
