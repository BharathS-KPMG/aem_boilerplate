/*
 * Section Metadata (fallback)
 * The AEM pipeline turns an authored "Section Metadata" table into its section's classes before
 * the page reaches the browser. Where the table is still in the page (e.g. local HTML previews),
 * this block does the same: Style values become section classes, other rows data attributes.
 */
import { readBlockConfig, toCamelCase, toClassName } from '../../scripts/aem.js';

export default function decorate(block) {
  const section = block.closest('.section');
  if (section) {
    Object.entries(readBlockConfig(block)).forEach(([key, value]) => {
      if (key === 'style') {
        String(value).split(',').map((style) => toClassName(style.trim())).filter(Boolean)
          .forEach((style) => section.classList.add(style));
      } else {
        section.dataset[toCamelCase(key)] = value;
      }
    });
  }
  (block.closest('.section-metadata-wrapper') || block).remove();
}
