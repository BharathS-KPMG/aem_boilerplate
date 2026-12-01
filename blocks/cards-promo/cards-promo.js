import { createOptimizedPicture } from '../../scripts/aem.js';

export default function decorate(block) {
  const ul = document.createElement('ul');

  [...block.children].forEach((row) => {
    const li = document.createElement('li');
    li.className = 'cards-promo-card';

    const cells = [...row.children];
    const imageCell = cells.find((cell) => cell.querySelector('picture, img')
      && !cell.textContent.trim());
    const bodyCells = cells.filter((cell) => cell !== imageCell && (cell.textContent.trim()
      || cell.querySelector('a')));

    if (imageCell) {
      imageCell.className = 'cards-promo-card-image';
      li.append(imageCell);
    } else {
      li.classList.add('cards-promo-card-no-image');
    }

    if (bodyCells.length) {
      const body = document.createElement('div');
      body.className = 'cards-promo-card-body';
      bodyCells.forEach((cell) => body.append(...cell.childNodes));

      // Eyebrow: first paragraph before the heading that has no link.
      const heading = body.querySelector('h1, h2, h3, h4, h5, h6');
      const firstEl = body.firstElementChild;
      if (heading && firstEl && firstEl !== heading && firstEl.tagName === 'P'
        && !firstEl.querySelector('a')) {
        firstEl.classList.add('cards-promo-card-eyebrow');
      }

      // CTA: last link-only paragraph.
      const ctas = [...body.querySelectorAll('p')].filter((p) => {
        const a = p.querySelector('a');
        return a && p.textContent.trim() === a.textContent.trim();
      });
      if (ctas.length) ctas[ctas.length - 1].classList.add('cards-promo-card-cta');

      li.append(body);
    }

    if (li.children.length) ul.append(li);
  });

  ul.querySelectorAll('picture > img').forEach((img) => {
    const url = new URL(img.src, window.location.href);
    if (url.origin !== window.location.origin || /\.svg$/i.test(url.pathname)) return;
    img.closest('picture').replaceWith(createOptimizedPicture(img.src, img.alt, false, [{ width: '750' }]));
  });

  block.replaceChildren(ul);
}
