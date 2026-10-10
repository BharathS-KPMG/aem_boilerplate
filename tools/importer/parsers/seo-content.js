/* eslint-disable */
/* global WebImporter */
/**
 * Parser for seo-content. Source: the long rich text (.rte.text with headings and paragraphs).
 * Output: block "Seo Content" with the text in one cell, without the source's spacer
 * paragraphs (&nbsp;).
 */
export default function parse(element, { document }) {
  const content = document.createElement('div');
  content.append(...element.childNodes);
  content.querySelectorAll('p').forEach((p) => {
    if (!p.textContent.replace(/ /g, ' ').trim() && !p.querySelector('img')) p.remove();
  });
  const block = WebImporter.Blocks.createBlock(document, { name: 'Seo Content', cells: [[content]] });
  element.replaceWith(block);
}
