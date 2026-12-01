/* eslint-disable */
/* global WebImporter */

// PARSER IMPORTS
import tableOfContentsParser from './parsers/table-of-contents.js';
import columnsParser from './parsers/columns.js';
import accordionFaqParser from './parsers/accordion-faq.js';
import cardsPromoParser from './parsers/cards-promo.js';
import cardsInspirationPopularParser from './parsers/cards-inspiration-popular.js';

// TRANSFORMER IMPORTS (blog-article only; the asianpaints-* transformers belong to inspiration-listing)
import cleanupTransformer from './transformers/blog-cleanup.js';
import sectionsTransformer from './transformers/blog-sections.js';

// PAGE TEMPLATE CONFIGURATION - Embedded from page-templates.json
const PAGE_TEMPLATE = {
  "name": "blog-article",
  "urls": [
    "https://beta.asianpaints.com/blogs/how-mood-boards-help-homeowners.html"
  ],
  "representativeUrl": "https://beta.asianpaints.com/blogs/how-mood-boards-help-homeowners.html",
  "description": "Blog article detail page: tags, H1 + intro, In This Article jump list, image+pointer sections, FAQ",
  "blocks": [
    {
      "name": "table-of-contents",
      "instances": [
        ".blog-details-profile-info-left-column-wrapper .tableofcontent"
      ]
    },
    {
      "name": "columns",
      "instances": [
        ".blog-details-profile-info-left-column-wrapper .twovariantscolumn"
      ]
    },
    {
      "name": "accordion-faq",
      "instances": [
        ".blog-details-profile-info-left-column-wrapper .rte.text:has(> #faqs)"
      ]
    },
    {
      "name": "cards-promo",
      "instances": [
        ".blog-details-right-column-wrapper .responsivegrid.textOverImageWrap__parent"
      ]
    },
    {
      "name": "cards-inspiration-popular",
      "instances": [
        ".blog-details-right-column-wrapper .popularthisweek .popular-this-week",
        ".blog-details-right-column-wrapper .popular-this-week"
      ]
    }
  ],
  "urlPattern": "/blogs/*",
  "sections": [
    {
      "id": "section-1",
      "name": "Hero banner image",
      "selector": [
        ".blog-details-image-banner-wrapper .bannercarousel"
      ],
      "style": null,
      "blocks": [],
      "defaultContent": [
        ".blog-details-image-banner-wrapper .bannercarousel img"
      ]
    },
    {
      "id": "section-2",
      "name": "Article intro (tags, H1, intro)",
      "selector": [
        ".blog-details-profile-info-left-column-wrapper .profileinfo"
      ],
      "style": null,
      "blocks": [],
      "defaultContent": [
        ".blog-details-profile-info-left-column-wrapper .profileinfo .blog-profile-info--tabs",
        ".blog-details-profile-info-left-column-wrapper .profileinfo h1",
        ".blog-details-profile-info-left-column-wrapper .profileinfo h1 + p"
      ]
    },
    {
      "id": "section-3",
      "name": "In this article (jump list)",
      "selector": [
        ".blog-details-profile-info-left-column-wrapper .tableofcontent"
      ],
      "style": null,
      "blocks": [
        "table-of-contents"
      ],
      "defaultContent": []
    },
    {
      "id": "section-4",
      "name": "Article: What Is a Mood Board and Why Is It Important for Home Design?",
      "selector": [
        ".blog-details-profile-info-left-column-wrapper .rte.text:has(> #what)",
        ".blog-details-profile-info-left-column-wrapper .rte.text:has(> #what) + .twovariantscolumn",
        ".blog-details-profile-info-left-column-wrapper .rte.text:has(> #what) + .twovariantscolumn + .rte.text"
      ],
      "style": null,
      "blocks": [
        "columns"
      ],
      "defaultContent": [
        ".blog-details-profile-info-left-column-wrapper .rte.text:has(> #what) h2",
        ".blog-details-profile-info-left-column-wrapper .rte.text:has(> #what) + .twovariantscolumn + .rte.text h3",
        ".blog-details-profile-info-left-column-wrapper .rte.text:has(> #what) + .twovariantscolumn + .rte.text p",
        ".blog-details-profile-info-left-column-wrapper .rte.text:has(> #what) + .twovariantscolumn + .rte.text ul"
      ]
    },
    {
      "id": "section-5",
      "name": "Article: How Mood Boards Help Homeowners Make Better Design Decisions",
      "selector": [
        ".blog-details-profile-info-left-column-wrapper .rte.text:has(> #how)",
        ".blog-details-profile-info-left-column-wrapper .rte.text:has(> #how) + .twovariantscolumn",
        ".blog-details-profile-info-left-column-wrapper .rte.text:has(> #how) + .twovariantscolumn + .rte.text"
      ],
      "style": null,
      "blocks": [
        "columns"
      ],
      "defaultContent": [
        ".blog-details-profile-info-left-column-wrapper .rte.text:has(> #how) h2",
        ".blog-details-profile-info-left-column-wrapper .rte.text:has(> #how) + .twovariantscolumn + .rte.text h3",
        ".blog-details-profile-info-left-column-wrapper .rte.text:has(> #how) + .twovariantscolumn + .rte.text p",
        ".blog-details-profile-info-left-column-wrapper .rte.text:has(> #how) + .twovariantscolumn + .rte.text ul"
      ]
    },
    {
      "id": "section-6",
      "name": "Article: Where Can I Find Reliable Paint Colour Ideas and Swatches for a Renovation Project?",
      "selector": [
        ".blog-details-profile-info-left-column-wrapper .rte.text:has(> #where)",
        ".blog-details-profile-info-left-column-wrapper .rte.text:has(> #where) + .twovariantscolumn",
        ".blog-details-profile-info-left-column-wrapper .rte.text:has(> #where) + .twovariantscolumn + .rte.text"
      ],
      "style": null,
      "blocks": [
        "columns"
      ],
      "defaultContent": [
        ".blog-details-profile-info-left-column-wrapper .rte.text:has(> #where) h2",
        ".blog-details-profile-info-left-column-wrapper .rte.text:has(> #where) + .twovariantscolumn + .rte.text h3",
        ".blog-details-profile-info-left-column-wrapper .rte.text:has(> #where) + .twovariantscolumn + .rte.text p",
        ".blog-details-profile-info-left-column-wrapper .rte.text:has(> #where) + .twovariantscolumn + .rte.text ul"
      ]
    },
    {
      "id": "section-7",
      "name": "Article: How Can I Choose the Right Colour Swatches for a Home Project and Compare Brand Options?",
      "selector": [
        ".blog-details-profile-info-left-column-wrapper .rte.text:has(> #choose)",
        ".blog-details-profile-info-left-column-wrapper .rte.text:has(> #choose) + .twovariantscolumn",
        ".blog-details-profile-info-left-column-wrapper .rte.text:has(> #choose) + .twovariantscolumn + .rte.text"
      ],
      "style": null,
      "blocks": [
        "columns"
      ],
      "defaultContent": [
        ".blog-details-profile-info-left-column-wrapper .rte.text:has(> #choose) h2",
        ".blog-details-profile-info-left-column-wrapper .rte.text:has(> #choose) + .twovariantscolumn + .rte.text h3",
        ".blog-details-profile-info-left-column-wrapper .rte.text:has(> #choose) + .twovariantscolumn + .rte.text p",
        ".blog-details-profile-info-left-column-wrapper .rte.text:has(> #choose) + .twovariantscolumn + .rte.text ul"
      ]
    },
    {
      "id": "section-8",
      "name": "Article: How Do I Choose a Smart Colour Palette for a Living Room to Match Lighting and Furniture?",
      "selector": [
        ".blog-details-profile-info-left-column-wrapper .rte.text:has(> #match)",
        ".blog-details-profile-info-left-column-wrapper .rte.text:has(> #match) + .twovariantscolumn",
        ".blog-details-profile-info-left-column-wrapper .rte.text:has(> #match) + .twovariantscolumn + .rte.text"
      ],
      "style": null,
      "blocks": [
        "columns"
      ],
      "defaultContent": [
        ".blog-details-profile-info-left-column-wrapper .rte.text:has(> #match) h2",
        ".blog-details-profile-info-left-column-wrapper .rte.text:has(> #match) + .twovariantscolumn + .rte.text h3",
        ".blog-details-profile-info-left-column-wrapper .rte.text:has(> #match) + .twovariantscolumn + .rte.text p",
        ".blog-details-profile-info-left-column-wrapper .rte.text:has(> #match) + .twovariantscolumn + .rte.text ul"
      ]
    },
    {
      "id": "section-9",
      "name": "Article: Using Mood Boards to Match Colours, Materials, and Finishes",
      "selector": [
        ".blog-details-profile-info-left-column-wrapper .rte.text:has(> #use)",
        ".blog-details-profile-info-left-column-wrapper .rte.text:has(> #use) + .twovariantscolumn",
        ".blog-details-profile-info-left-column-wrapper .rte.text:has(> #use) + .twovariantscolumn + .rte.text"
      ],
      "style": null,
      "blocks": [
        "columns"
      ],
      "defaultContent": [
        ".blog-details-profile-info-left-column-wrapper .rte.text:has(> #use) h2",
        ".blog-details-profile-info-left-column-wrapper .rte.text:has(> #use) + .twovariantscolumn + .rte.text h3",
        ".blog-details-profile-info-left-column-wrapper .rte.text:has(> #use) + .twovariantscolumn + .rte.text p",
        ".blog-details-profile-info-left-column-wrapper .rte.text:has(> #use) + .twovariantscolumn + .rte.text ul"
      ]
    },
    {
      "id": "section-10",
      "name": "Article: Where Can I Find Reliable Sources for Asian Home Décor Inspiration and Products Online?",
      "selector": [
        ".blog-details-profile-info-left-column-wrapper .rte.text:has(> #products)",
        ".blog-details-profile-info-left-column-wrapper .rte.text:has(> #products) + .twovariantscolumn",
        ".blog-details-profile-info-left-column-wrapper .rte.text:has(> #products) + .twovariantscolumn + .rte.text"
      ],
      "style": null,
      "blocks": [
        "columns"
      ],
      "defaultContent": [
        ".blog-details-profile-info-left-column-wrapper .rte.text:has(> #products) h2",
        ".blog-details-profile-info-left-column-wrapper .rte.text:has(> #products) + .twovariantscolumn + .rte.text h3",
        ".blog-details-profile-info-left-column-wrapper .rte.text:has(> #products) + .twovariantscolumn + .rte.text p",
        ".blog-details-profile-info-left-column-wrapper .rte.text:has(> #products) + .twovariantscolumn + .rte.text ul"
      ]
    },
    {
      "id": "section-11",
      "name": "Article: How Should I Prepare Walls and Choose Colours Before Painting My Home Interior?",
      "selector": [
        ".blog-details-profile-info-left-column-wrapper .rte.text:has(> #prepare)",
        ".blog-details-profile-info-left-column-wrapper .rte.text:has(> #prepare) + .twovariantscolumn",
        ".blog-details-profile-info-left-column-wrapper .rte.text:has(> #prepare) + .twovariantscolumn + .rte.text"
      ],
      "style": null,
      "blocks": [
        "columns"
      ],
      "defaultContent": [
        ".blog-details-profile-info-left-column-wrapper .rte.text:has(> #prepare) h2",
        ".blog-details-profile-info-left-column-wrapper .rte.text:has(> #prepare) + .twovariantscolumn + .rte.text h3",
        ".blog-details-profile-info-left-column-wrapper .rte.text:has(> #prepare) + .twovariantscolumn + .rte.text p",
        ".blog-details-profile-info-left-column-wrapper .rte.text:has(> #prepare) + .twovariantscolumn + .rte.text ul"
      ]
    },
    {
      "id": "section-12",
      "name": "Article: How Digital Tools and Mood Boards Improve Design Confidence",
      "selector": [
        ".blog-details-profile-info-left-column-wrapper .rte.text:has(> #tools)",
        ".blog-details-profile-info-left-column-wrapper .rte.text:has(> #tools) + .twovariantscolumn",
        ".blog-details-profile-info-left-column-wrapper .rte.text:has(> #tools) + .twovariantscolumn + .rte.text"
      ],
      "style": null,
      "blocks": [
        "columns"
      ],
      "defaultContent": [
        ".blog-details-profile-info-left-column-wrapper .rte.text:has(> #tools) h2",
        ".blog-details-profile-info-left-column-wrapper .rte.text:has(> #tools) + .twovariantscolumn + .rte.text h3",
        ".blog-details-profile-info-left-column-wrapper .rte.text:has(> #tools) + .twovariantscolumn + .rte.text p",
        ".blog-details-profile-info-left-column-wrapper .rte.text:has(> #tools) + .twovariantscolumn + .rte.text ul"
      ]
    },
    {
      "id": "section-13",
      "name": "Article: Common Mistakes Homeowners Make Without a Mood Board",
      "selector": [
        ".blog-details-profile-info-left-column-wrapper .rte.text:has(> #common)",
        ".blog-details-profile-info-left-column-wrapper .rte.text:has(> #common) + .twovariantscolumn",
        ".blog-details-profile-info-left-column-wrapper .rte.text:has(> #common) + .twovariantscolumn + .rte.text"
      ],
      "style": null,
      "blocks": [
        "columns"
      ],
      "defaultContent": [
        ".blog-details-profile-info-left-column-wrapper .rte.text:has(> #common) h2",
        ".blog-details-profile-info-left-column-wrapper .rte.text:has(> #common) + .twovariantscolumn + .rte.text h3",
        ".blog-details-profile-info-left-column-wrapper .rte.text:has(> #common) + .twovariantscolumn + .rte.text p",
        ".blog-details-profile-info-left-column-wrapper .rte.text:has(> #common) + .twovariantscolumn + .rte.text ul"
      ]
    },
    {
      "id": "section-14",
      "name": "Article: Expert Tips for Creating an Effective Home Design Mood Board",
      "selector": [
        ".blog-details-profile-info-left-column-wrapper .rte.text:has(> #tips)",
        ".blog-details-profile-info-left-column-wrapper .rte.text:has(> #tips) + .twovariantscolumn",
        ".blog-details-profile-info-left-column-wrapper .rte.text:has(> #tips) + .twovariantscolumn + .rte.text"
      ],
      "style": null,
      "blocks": [
        "columns"
      ],
      "defaultContent": [
        ".blog-details-profile-info-left-column-wrapper .rte.text:has(> #tips) h2",
        ".blog-details-profile-info-left-column-wrapper .rte.text:has(> #tips) + .twovariantscolumn + .rte.text h3",
        ".blog-details-profile-info-left-column-wrapper .rte.text:has(> #tips) + .twovariantscolumn + .rte.text p",
        ".blog-details-profile-info-left-column-wrapper .rte.text:has(> #tips) + .twovariantscolumn + .rte.text ul"
      ]
    },
    {
      "id": "section-15",
      "name": "Frequently Asked Questions",
      "selector": [
        ".blog-details-profile-info-left-column-wrapper .rte.text:has(> #faqs)"
      ],
      "style": null,
      "blocks": [
        "accordion-faq"
      ],
      "defaultContent": [
        ".blog-details-profile-info-left-column-wrapper .rte.text:has(> #faqs) h2"
      ]
    },
    {
      "id": "section-16",
      "name": "Right rail: Royale Play promo",
      "selector": [
        ".blog-details-right-column-wrapper .responsivegrid.textOverImageWrap__parent"
      ],
      "style": null,
      "blocks": [
        "cards-promo"
      ],
      "defaultContent": []
    },
    {
      "id": "section-17",
      "name": "Right rail: Popular this week",
      "selector": [
        ".blog-details-right-column-wrapper .popularthisweek .popular-this-week"
      ],
      "style": null,
      "blocks": [
        "cards-inspiration-popular"
      ],
      "defaultContent": [
        ".blog-details-right-column-wrapper .popularthisweek h4"
      ]
    }
  ]
};

// PARSER REGISTRY
const parsers = {
  'table-of-contents': tableOfContentsParser,
  columns: columnsParser,
  'accordion-faq': accordionFaqParser,
  'cards-promo': cardsPromoParser,
  'cards-inspiration-popular': cardsInspirationPopularParser,
};

// Late transformers change the DOM (section <hr> markers, shared fragments), so their beforeTransform
// runs after block discovery.
const sectionTransformers = [sectionsTransformer];
const fragmentTransformers = [];
const lateTransformers = [...sectionTransformers, ...fragmentTransformers];
// Page corrections ({sitename}-page-corrections.js, when it exists) run last.
const correctionTransformers = [];
const transformers = [cleanupTransformer, ...lateTransformers, ...correctionTransformers];
const earlyTransformers = transformers.filter((fn) => !lateTransformers.includes(fn));
const CATALOG = Boolean(PAGE_TEMPLATE.pageCleanup || PAGE_TEMPLATE.blocks.some((b) => b.pageInstances));

function executeTransformers(hookName, element, payload, list = transformers) {
  // Shared payload object: blog-sections stores metadata in beforeTransform and reads it in afterTransform.
  payload.template = payload.params?.targets?.template || PAGE_TEMPLATE;
  list.forEach((fn) => {
    try { fn(hookName, element, payload); }
    catch (e) { console.error(`Transformer failed at ${hookName}:`, e); }
  });
}

function findBlocksOnPage(document, template, url) {
  const pageBlocks = [];
  const pageKey = (u) => {
    try { const { origin, pathname } = new URL(u); return `${origin}${pathname.replace(/\/$/, '')}`; }
    catch { return u; }
  };
  const key = pageKey(url);
  const claim = (blockDef, selector) => {
    let matches = [];
    try { matches = document.querySelectorAll(selector); } catch { return; }
    matches.forEach((element) => {
      if (pageBlocks.some((b) => b.element === element || b.element.contains(element) || element.contains(b.element))) return;
      pageBlocks.push({ name: blockDef.name, selector, element });
    });
  };
  template.blocks.forEach((blockDef) => {
    const entry = Object.entries(blockDef.pageInstances || {}).find(([u]) => pageKey(u) === key);
    (entry ? entry[1] : []).forEach((selector) => claim(blockDef, selector));
  });
  template.blocks.forEach((blockDef) => (blockDef.instances || []).forEach((selector) => claim(blockDef, selector)));
  return pageBlocks;
}

function markPageTargets(payload) {
  const { document, params } = payload;
  executeTransformers('beforeTransform', document.body, payload, earlyTransformers);
  const blocks = findBlocksOnPage(document, PAGE_TEMPLATE, params.originalURL).map(({ name, selector, element }, i) => {
    element.setAttribute('data-excat-block', String(i));
    return { name, selector };
  });
  const sections = (PAGE_TEMPLATE.sections || []).map((section, i) => {
    const target = (section.selector || []).map((s) => { try { return document.querySelector(s); } catch { return null; } }).find(Boolean);
    if (!target) return section;
    target.setAttribute('data-excat-section', String(i));
    return { ...section, selector: [`[data-excat-section="${i}"]`] };
  });
  params.targets = { blocks, template: { ...PAGE_TEMPLATE, sections } };
}

export default {
  preprocess: (payload) => {
    if (CATALOG) markPageTargets(payload);
  },
  transform: (payload) => {
    const { document, url, params } = payload;
    const main = document.body;
    params.fragments = [];

    if (!params.targets) markPageTargets(payload);
    const pageBlocks = params.targets.blocks
      .map((block, i) => ({ ...block, element: document.querySelector(`[data-excat-block="${i}"]`) }))
      .filter((block) => block.element);
    payload.pageBlocks = pageBlocks;
    executeTransformers('beforeTransform', main, payload, lateTransformers);

    pageBlocks.forEach((block) => {
      if (!main.contains(block.element)) return;
      const parser = parsers[block.name];
      if (!parser) return;
      try { parser(block.element, { document, url, params }); }
      catch (e) { console.error(`Failed to parse ${block.name} (${block.selector}):`, e); }
    });

    executeTransformers('afterTransform', main, payload);

    // blog-sections.js already appends the Metadata block (Title, Description, Keywords, Tags,
    // Template, Image), so WebImporter.rules.createMetadata is not called here.
    WebImporter.rules.transformBackgroundImages(main, document);
    WebImporter.rules.adjustImageUrls(main, url, params.originalURL);

    params.fragments.forEach(({ element }) => {
      executeTransformers('afterTransform', element, payload, earlyTransformers);
      WebImporter.rules.transformBackgroundImages(element, document);
      WebImporter.rules.adjustImageUrls(element, url, params.originalURL);
    });

    const rawPath = new URL(params.originalURL).pathname
      .replace(/\/$/, '')
      .replace(/\.html?$/, '');
    const path = WebImporter.FileUtils.sanitizePath(rawPath === '' ? '/index' : rawPath);

    return [{
      element: main,
      path,
      report: { title: document.title, template: PAGE_TEMPLATE.name, blocks: pageBlocks.map((b) => b.name) },
    }, ...params.fragments];
  },
};
