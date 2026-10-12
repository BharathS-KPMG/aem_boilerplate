/* eslint-disable */
/* global WebImporter */

// PARSER IMPORTS
import colorinspirationlistingParser from './parsers/colorinspirationlisting.js';
import cardsInspirationParser from './parsers/cards-inspiration.js';

// TRANSFORMER IMPORTS
import cleanupTransformer from './transformers/asianpaints-cleanup.js';
import sectionsTransformer from './transformers/asianpaints-sections.js';

// PARSER REGISTRY
const parsers = {
  colorinspirationlisting: colorinspirationlistingParser,
  'cards-inspiration': cardsInspirationParser,
};

// PAGE TEMPLATE CONFIGURATION - Embedded from page-templates.json
const PAGE_TEMPLATE = {
  name: 'inspiration-listing',
  description: 'Colour inspiration listing pages by room (legacy colorinspirationlisting): room tabs, colour filter and inspiration cards (only colorinspirationlisting and cards-inspiration)',
  urls: [
    'https://www.asianpaints.com/inspiration/bedroom-colour-combination.html',
    'https://www.asianpaints.com/inspiration/exterior-colour-combination.html',
    'https://www.asianpaints.com/inspiration/living-room-colour-combination.html',
  ],
  blocks: [
    { name: 'colorinspirationlisting', instances: ['.colorinspirationlisting .ci-interior-design'], section: 'full-width' },
    { name: 'cards-inspiration', instances: ['.colorinspirationlisting .ci-image-row'], section: 'inspiration-listing' },
  ],
  sections: [
    { id: 'section-1', name: 'Filter panel', selector: ['.colorinspirationlisting .ci-interior-design'], style: 'full-width', blocks: ['colorinspirationlisting'], defaultContent: [] },
    { id: 'section-2', name: 'Inspiration cards', selector: ['.colorinspirationlisting .ci-image-row'], style: 'inspiration-listing', blocks: ['cards-inspiration'], defaultContent: [] },
  ],
};

// TRANSFORMER REGISTRY (sections after cleanup, in afterTransform)
const transformers = [
  cleanupTransformer,
  ...(PAGE_TEMPLATE.sections && PAGE_TEMPLATE.sections.length > 1 ? [sectionsTransformer] : []),
];

function executeTransformers(hookName, element, payload) {
  const enhancedPayload = { ...payload, template: PAGE_TEMPLATE };
  transformers.forEach((transformerFn) => {
    try {
      transformerFn.call(null, hookName, element, enhancedPayload);
    } catch (e) {
      console.error(`Transformer failed at ${hookName}:`, e);
    }
  });
}

function findBlocksOnPage(document, template) {
  const pageBlocks = [];
  template.blocks.forEach((blockDef) => {
    blockDef.instances.forEach((selector) => {
      const elements = document.querySelectorAll(selector);
      if (elements.length === 0) {
        console.warn(`Block "${blockDef.name}" selector not found: ${selector}`);
      }
      elements.forEach((element) => {
        pageBlocks.push({ name: blockDef.name, selector, element, section: blockDef.section || null });
      });
    });
  });
  console.log(`Found ${pageBlocks.length} block instances on page`);
  return pageBlocks;
}

export default {
  transform: (payload) => {
    const { document, url, params } = payload;
    const main = document.body;

    // the page metadata, read before cleanup replaces the page
    const meta = (name) => document.querySelector(`meta[name="${name}"], meta[property="${name}"]`)?.getAttribute('content') || '';
    const metadata = {
      Title: document.title,
      Description: meta('description'),
    };
    const ogImage = meta('og:image');
    if (ogImage) {
      const img = document.createElement('img');
      img.src = ogImage.startsWith('//') ? `https:${ogImage}` : ogImage;
      metadata.Image = img;
    }

    // 1. cleanup: only the template's parts, in section wrappers
    executeTransformers('beforeTransform', main, payload);

    // 2-3. blocks
    const pageBlocks = findBlocksOnPage(document, PAGE_TEMPLATE);
    pageBlocks.forEach((block) => {
      if (!block.element.parentNode) return;
      const parser = parsers[block.name];
      if (parser) {
        try {
          parser(block.element, { document, url, params });
        } catch (e) {
          console.error(`Failed to parse ${block.name} (${block.selector}):`, e);
        }
      } else {
        console.warn(`No parser found for block: ${block.name}`);
      }
    });

    // 4. section breaks and section metadata
    executeTransformers('afterTransform', main, payload);

    // 5. page metadata and image URLs
    main.append(document.createElement('hr'));
    main.append(WebImporter.Blocks.getMetadataBlock(document, metadata));
    WebImporter.rules.transformBackgroundImages(main, document);
    WebImporter.rules.adjustImageUrls(main, url, params.originalURL);

    // 6. path
    const rawPath = new URL(params.originalURL).pathname.replace(/\/$/, '').replace(/\.html?$/, '');
    const path = WebImporter.FileUtils.sanitizePath(rawPath === '' ? '/index' : rawPath);

    return [{
      element: main,
      path,
      report: {
        title: document.title,
        template: PAGE_TEMPLATE.name,
        blocks: pageBlocks.map((b) => b.name),
      },
    }];
  },
};
