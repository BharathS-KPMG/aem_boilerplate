/* eslint-disable */
/* global WebImporter */
/**
 * Parser for table-of-contents. Source: the blog "IN THIS ARTICLE" jump links (.tableofcontent,
 * p.table-of-content--jumplinks > a[href="#what"] pointing at <div id="what"><h2>...</h2></div>).
 * Output: block "Table of Contents" (1 column):
 *   row 1 | IN THIS ARTICLE |
 *   row 2 | <ul> of links, href = #<EDS heading id> of the matching H2 |
 * The EDS heading ids are github-slugger ids, counted in document order with the H1 first, so an
 * H2 repeating the H1 text gets the "-1" suffix. The HIDE toggle button is dropped.
 */

/** github-slugger style slug (lowercase, punctuation removed, spaces to hyphens). */
function slug(text) {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}\p{Pc} -]/gu, '')
    .replace(/ /g, '-');
}

function createSlugger() {
  const seen = {};
  return (text) => {
    const base = slug(text);
    let id = base;
    if (Object.prototype.hasOwnProperty.call(seen, base)) {
      let n = seen[base];
      do {
        n += 1;
        id = `${base}-${n}`;
      } while (Object.prototype.hasOwnProperty.call(seen, id));
      seen[base] = n;
    }
    seen[id] = 0;
    return id;
  };
}

const clean = (text) => (text || '').replace(/ /g, ' ').replace(/\s+/g, ' ').trim();

export default function parse(element, { document }) {
  const label = clean(element.querySelector('.table-of-content--titleNcta h4')?.textContent)
    || 'IN THIS ARTICLE';

  const slugger = createSlugger();
  const h1 = document.querySelector('h1');
  if (h1) slugger(clean(h1.textContent));

  const list = document.createElement('ul');
  element.querySelectorAll('.table-of-content--jumplinks a[href]').forEach((link) => {
    const text = clean(link.textContent);
    if (!text) return;
    const sourceHash = link.getAttribute('href') || '';
    let headingText = '';
    if (sourceHash.startsWith('#') && sourceHash.length > 1) {
      const target = document.getElementById(sourceHash.slice(1));
      const heading = target && (target.matches('h1, h2, h3, h4, h5, h6')
        ? target : target.querySelector('h2, h3'));
      headingText = clean(heading?.textContent);
    }
    const li = document.createElement('li');
    const a = document.createElement('a');
    a.href = `#${slugger(headingText || text)}`;
    a.textContent = text;
    li.append(a);
    list.append(li);
  });

  const labelP = document.createElement('p');
  labelP.textContent = label;
  const cells = [[labelP], [list]];
  const block = WebImporter.Blocks.createBlock(document, { name: 'Table of Contents', cells });
  element.replaceWith(block);
}
