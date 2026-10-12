/* eslint-disable */
/* global WebImporter */
/**
 * Cleanup for the colour inspiration listing pages (asianpaints.com/inspiration/<room>-colour-combination).
 * beforeTransform: keeps the two parts of the page the listing template migrates, each moved (not
 * copied, so the template's selectors still match) into a section wrapper whose data-ci-section
 * is the section style:
 *   1. the listing (title, room tabs, filter colours, labels)   .colorinspirationlisting .ci-interior-design
 *   2. the inspiration cards                                     .colorinspirationlisting .ci-image-row
 * Everything else (header, footer, breadcrumb, carousels, popular ideas, SEO text, FAQ, forms,
 * pop-ups) is left out.
 */
function section(document, style, ...children) {
  const wrapper = document.createElement('div');
  wrapper.dataset.ciSection = style;
  wrapper.append(...children.filter(Boolean));
  return wrapper;
}

export default function transform(hookName, element, payload) {
  const { document } = payload;
  if (hookName !== 'beforeTransform') return;

  const sections = [];
  const listing = document.querySelector('.colorinspirationlisting .ci-interior-design');
  if (listing) {
    const cards = listing.querySelector('.ci-image-row');
    // the listing block is configuration only: Load More is built by the block (the filter
    // panel stays: its colours become the block's Colour | URL rows)
    listing.querySelectorAll('.load-more-cta').forEach((el) => el.remove());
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

  element.replaceChildren(...sections);
}
