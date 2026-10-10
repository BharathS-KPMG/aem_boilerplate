/* eslint-disable */
/* global WebImporter */
/**
 * Cleanup for the colour inspiration listing pages (asianpaints.com/inspiration/<room>-colour-combination).
 * beforeTransform: keeps the parts of the page that map to the listing template, each moved (not
 * copied, so the template's selectors still match) into a section wrapper whose data-ci-section
 * is the section style, in the template's order:
 *   1. the listing (title, room tabs, labels)       .colorinspirationlisting .ci-interior-design
 *   2. the inspiration cards                        .colorinspirationlisting .ci-image-row
 *   3. "Most popular ideas" heading and grid        .mixedheightgrid
 *   4. the SEO text                                 .rte.text with headings and paragraphs
 *   5. the FAQ heading and questions                .faq .q-and-a
 * Everything else (header, footer, breadcrumb, carousels, forms, pop-ups) is left out.
 */
function section(document, style, ...children) {
  const wrapper = document.createElement('div');
  wrapper.dataset.ciSection = style;
  wrapper.append(...children.filter(Boolean));
  return wrapper;
}

function heading(document, text) {
  if (!text || !text.trim()) return null;
  const h2 = document.createElement('h2');
  h2.textContent = text.trim();
  return h2;
}

export default function transform(hookName, element, payload) {
  const { document } = payload;
  if (hookName !== 'beforeTransform') return;

  const sections = [];
  const listing = document.querySelector('.colorinspirationlisting .ci-interior-design');
  if (listing) {
    const cards = listing.querySelector('.ci-image-row');
    // the listing block is configuration only: its filter panel and Load More are built by the block
    listing.querySelectorAll('.filter-dropdown-section, .load-more-cta').forEach((el) => el.remove());
    // listing.closest('.colorinspirationlisting') keeps the template selector working
    const host = listing.closest('.colorinspirationlisting');
    sections.push(section(document, 'full-width', host));
    if (cards) {
      const cardsHost = document.createElement('div');
      cardsHost.className = 'colorinspirationlisting';
      cardsHost.append(cards);
      sections.push(section(document, 'inspiration-listing', cardsHost));
    }
  }

  const popular = document.querySelector('.mixedheightgrid');
  if (popular) {
    const titleText = popular.closest('.responsivegrid')?.previousElementSibling?.textContent;
    sections.push(section(document, 'popular-inspirations', heading(document, titleText), popular));
  }

  const seo = document.querySelector('.rte.text:has(> h2 ~ p)');
  if (seo) sections.push(section(document, 'sectionpadding, pt-0', seo));

  const faq = document.querySelector('.faq .q-and-a');
  if (faq) {
    const title = faq.querySelector('.main-title');
    const titleText = title?.textContent;
    title?.remove();
    // the .faq host moves along, so the template selector (.faq .q-and-a) still matches
    sections.push(section(document, 'sectionpadding', heading(document, titleText), faq.closest('.faq')));
  }

  element.replaceChildren(...sections);
}
