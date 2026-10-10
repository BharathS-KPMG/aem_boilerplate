/* eslint-disable */
/* global WebImporter */
/**
 * Sections for the colour inspiration listing pages. afterTransform: a section break (<hr>)
 * between the section wrappers made by asianpaints-cleanup, and a Section Metadata block with
 * the section's style (data-ci-section) at the end of each section.
 */
export default function transform(hookName, element, payload) {
  const { document } = payload;
  if (hookName !== 'afterTransform') return;
  const wrappers = [...element.querySelectorAll('[data-ci-section]')];
  wrappers.forEach((wrapper, index) => {
    const style = wrapper.dataset.ciSection;
    if (style) {
      wrapper.append(WebImporter.Blocks.createBlock(document, {
        name: 'Section Metadata',
        cells: { Style: style },
      }));
    }
    if (index > 0) wrapper.before(document.createElement('hr'));
    wrapper.removeAttribute('data-ci-section');
  });
}
