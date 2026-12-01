/* eslint-disable */
/* global WebImporter */
/**
 * Parser for accordion (faq) (Accordion convention: 2 columns, one row per item).
 * Source: the legacy FAQ (.each-container with .question and .answer).
 * Output: block "Accordion (faq)", each row | question (title cell) | answer (content cell) |.
 */
export default function parse(element, { document }) {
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
