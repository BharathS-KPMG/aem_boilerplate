/* eslint-disable */
var CustomImportScript = (() => {
  var __defProp = Object.defineProperty;
  var __defProps = Object.defineProperties;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropDescs = Object.getOwnPropertyDescriptors;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getOwnPropSymbols = Object.getOwnPropertySymbols;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __propIsEnum = Object.prototype.propertyIsEnumerable;
  var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
  var __spreadValues = (a, b) => {
    for (var prop in b || (b = {}))
      if (__hasOwnProp.call(b, prop))
        __defNormalProp(a, prop, b[prop]);
    if (__getOwnPropSymbols)
      for (var prop of __getOwnPropSymbols(b)) {
        if (__propIsEnum.call(b, prop))
          __defNormalProp(a, prop, b[prop]);
      }
    return a;
  };
  var __spreadProps = (a, b) => __defProps(a, __getOwnPropDescs(b));
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // tools/importer/import-inspiration-listing.js
  var import_inspiration_listing_exports = {};
  __export(import_inspiration_listing_exports, {
    default: () => import_inspiration_listing_default
  });

  // tools/importer/parsers/colorinspirationlisting.js
  function sitePath(href) {
    try {
      const url = new URL(href, "https://www.asianpaints.com");
      if (!/(^|\.)asianpaints\.com$/.test(url.hostname)) return url.href;
      return url.pathname.replace(/\.html$/, "").replace(/\/$/, "") || "/";
    } catch (e) {
      return href;
    }
  }
  function link(document, href, text) {
    const a = document.createElement("a");
    a.href = sitePath(href);
    a.textContent = text;
    return a;
  }
  function parse(element, { document, params }) {
    var _a, _b, _c, _d, _e, _f;
    const pagePath = sitePath((params == null ? void 0 : params.originalURL) || ((_a = document.location) == null ? void 0 : _a.href) || "");
    const cells = [];
    const title = (_b = element.querySelector(".ci-container-title")) == null ? void 0 : _b.textContent.trim();
    if (title) cells.push(["Title", title]);
    if (pagePath && pagePath !== "/") cells.push(["Inspiration detail page", link(document, pagePath, pagePath)]);
    cells.push(["CTA Text", ((_c = element.querySelector(".book-color-consultation a")) == null ? void 0 : _c.textContent.trim()) || "Book Colour Consultation"]);
    cells.push(["CTA Popup Trigger", ""]);
    element.querySelectorAll(".room-type-redirections a.room-type").forEach((a) => {
      const label = a.textContent.trim();
      const href = a.getAttribute("href");
      if (!label || !href) return;
      let labelCell = label;
      if (sitePath(href) === pagePath || a.classList.contains("active-tab")) {
        labelCell = document.createElement("strong");
        labelCell.textContent = label;
      }
      cells.push([labelCell, link(document, href, label)]);
    });
    const room = (pagePath.split("/").pop() || "").replace(/-colour-combination$/, "");
    if (room) cells.push(["Room", room]);
    const activeTab = element.querySelector(".room-type-redirections a.room-type.active-tab");
    const roomPage = sitePath((activeTab == null ? void 0 : activeTab.getAttribute("href")) || pagePath);
    if (roomPage && roomPage !== "/") cells.push(["Clear all URL", link(document, roomPage, roomPage)]);
    cells.push(["Cards per load", "12"]);
    cells.push(["Filters label", ((_d = element.querySelector(".inspiration-filter a")) == null ? void 0 : _d.textContent.trim()) || "Filters"]);
    cells.push(["Clear all label", ((_e = element.querySelector(".clear-filter a")) == null ? void 0 : _e.textContent.trim()) || "Clear All"]);
    cells.push(["Load more label", ((_f = element.querySelector(".load-more-cta a")) == null ? void 0 : _f.textContent.trim()) || "Load more"]);
    const block = WebImporter.Blocks.createBlock(document, { name: "Colorinspirationlisting", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/cards-inspiration.js
  function sitePath2(href) {
    try {
      const url = new URL(href, "https://www.asianpaints.com");
      if (!/(^|\.)asianpaints\.com$/.test(url.hostname)) return url.href;
      return url.pathname.replace(/\.html$/, "").replace(/\/$/, "") || "/";
    } catch (e) {
      return href;
    }
  }
  function roomOf(pageUrl) {
    try {
      const slug = new URL(pageUrl).pathname.split("/").filter(Boolean).pop() || "";
      return slug.replace(/\.html$/, "").replace(/-colour-combination$/, "") || "all";
    } catch (e) {
      return "all";
    }
  }
  function parse2(element, { document, params }) {
    var _a;
    const room = roomOf((params == null ? void 0 : params.originalURL) || ((_a = document.location) == null ? void 0 : _a.href) || "");
    const cells = [];
    element.querySelectorAll(".image-card").forEach((card) => {
      var _a2;
      const title = (_a2 = card.querySelector(".title")) == null ? void 0 : _a2.textContent.trim();
      const href = card.getAttribute("page-url");
      if (!title || !href) return;
      let picture = "";
      const source = card.querySelector("picture img, img");
      if (source) {
        picture = document.createElement("img");
        const src = source.getAttribute("src") || "";
        picture.src = src.startsWith("//") ? `https:${src}` : src;
        picture.alt = source.getAttribute("alt") || title;
      }
      const h3 = document.createElement("h3");
      const a = document.createElement("a");
      a.href = sitePath2(href);
      a.textContent = title;
      h3.append(a);
      cells.push([picture, h3]);
    });
    const block = WebImporter.Blocks.createBlock(document, { name: `Cards Inspiration (${room})`, cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/cards-inspiration-popular.js
  function sitePath3(href) {
    try {
      const url = new URL(href, "https://www.asianpaints.com");
      if (!/(^|\.)asianpaints\.com$/.test(url.hostname)) return url.href;
      return url.pathname.replace(/\.html$/, "").replace(/\/$/, "") || "/";
    } catch (e) {
      return href;
    }
  }
  function image(document, src, alt) {
    const img = document.createElement("img");
    img.src = src.startsWith("//") ? `https:${src}` : src;
    img.alt = alt;
    return img;
  }
  function parse3(element, { document }) {
    const cells = [];
    element.querySelectorAll(".item figure").forEach((figure) => {
      var _a, _b, _c, _d, _e;
      const title = (_a = figure.querySelector("figcaption")) == null ? void 0 : _a.textContent.trim();
      const href = (_b = figure.querySelector("a[href]")) == null ? void 0 : _b.getAttribute("href");
      if (!title || !href) return;
      const desktop = (_c = figure.querySelector("img")) == null ? void 0 : _c.getAttribute("src");
      const mobile = (_e = (_d = figure.querySelector("source")) == null ? void 0 : _d.getAttribute("srcset")) == null ? void 0 : _e.split(" ")[0];
      const images = document.createElement("div");
      if (desktop) images.append(image(document, desktop, title));
      if (mobile && mobile !== desktop) images.append(image(document, mobile, title));
      const h3 = document.createElement("h3");
      const a = document.createElement("a");
      a.href = sitePath3(href);
      a.textContent = title;
      h3.append(a);
      cells.push([images, h3]);
    });
    const block = WebImporter.Blocks.createBlock(document, { name: "Cards Inspiration Popular", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/seo-content.js
  function parse4(element, { document }) {
    const content = document.createElement("div");
    content.append(...element.childNodes);
    content.querySelectorAll("p").forEach((p) => {
      if (!p.textContent.replace(/ /g, " ").trim() && !p.querySelector("img")) p.remove();
    });
    const block = WebImporter.Blocks.createBlock(document, { name: "Seo Content", cells: [[content]] });
    element.replaceWith(block);
  }

  // tools/importer/parsers/accordion-faq.js
  function parse5(element, { document }) {
    const cells = [];
    element.querySelectorAll(".each-container").forEach((item) => {
      var _a;
      const question = (_a = item.querySelector(".question")) == null ? void 0 : _a.textContent.trim();
      const answerSource = item.querySelector('.answer [itemprop="text"]') || item.querySelector(".answer");
      if (!question || !answerSource) return;
      const answer = document.createElement("div");
      answer.append(...answerSource.childNodes);
      cells.push([question, answer]);
    });
    const block = WebImporter.Blocks.createBlock(document, { name: "Accordion (faq)", cells });
    element.replaceWith(block);
  }

  // tools/importer/transformers/asianpaints-cleanup.js
  function section(document, style, ...children) {
    const wrapper = document.createElement("div");
    wrapper.dataset.ciSection = style;
    wrapper.append(...children.filter(Boolean));
    return wrapper;
  }
  function heading(document, text) {
    if (!text || !text.trim()) return null;
    const h2 = document.createElement("h2");
    h2.textContent = text.trim();
    return h2;
  }
  function transform(hookName, element, payload) {
    var _a, _b;
    const { document } = payload;
    if (hookName !== "beforeTransform") return;
    const sections = [];
    const listing = document.querySelector(".colorinspirationlisting .ci-interior-design");
    if (listing) {
      const cards = listing.querySelector(".ci-image-row");
      listing.querySelectorAll(".filter-dropdown-section, .load-more-cta").forEach((el) => el.remove());
      const host = listing.closest(".colorinspirationlisting");
      sections.push(section(document, "full-width", host));
      if (cards) {
        const cardsHost = document.createElement("div");
        cardsHost.className = "colorinspirationlisting";
        cardsHost.append(cards);
        sections.push(section(document, "inspiration-listing", cardsHost));
      }
    }
    const popular = document.querySelector(".mixedheightgrid");
    if (popular) {
      const titleText = (_b = (_a = popular.closest(".responsivegrid")) == null ? void 0 : _a.previousElementSibling) == null ? void 0 : _b.textContent;
      sections.push(section(document, "popular-inspirations", heading(document, titleText), popular));
    }
    const seo = document.querySelector(".rte.text:has(> h2 ~ p)");
    if (seo) sections.push(section(document, "sectionpadding, pt-0", seo));
    const faq = document.querySelector(".faq .q-and-a");
    if (faq) {
      const title = faq.querySelector(".main-title");
      const titleText = title == null ? void 0 : title.textContent;
      title == null ? void 0 : title.remove();
      sections.push(section(document, "sectionpadding", heading(document, titleText), faq.closest(".faq")));
    }
    element.replaceChildren(...sections);
  }

  // tools/importer/transformers/asianpaints-sections.js
  function transform2(hookName, element, payload) {
    const { document } = payload;
    if (hookName !== "afterTransform") return;
    const wrappers = [...element.querySelectorAll("[data-ci-section]")];
    wrappers.forEach((wrapper, index) => {
      const style = wrapper.dataset.ciSection;
      if (style) {
        wrapper.append(WebImporter.Blocks.createBlock(document, {
          name: "Section Metadata",
          cells: { Style: style }
        }));
      }
      if (index > 0) wrapper.before(document.createElement("hr"));
      wrapper.removeAttribute("data-ci-section");
    });
  }

  // tools/importer/import-inspiration-listing.js
  var parsers = {
    colorinspirationlisting: parse,
    "cards-inspiration": parse2,
    "cards-inspiration-popular": parse3,
    "seo-content": parse4,
    "accordion-faq": parse5
  };
  var PAGE_TEMPLATE = {
    name: "inspiration-listing",
    description: "Colour inspiration listing pages by room (legacy colorinspirationlisting): room tabs, filters and inspiration cards, popular ideas, SEO text and FAQ",
    urls: [
      "https://www.asianpaints.com/inspiration/bedroom-colour-combination.html"
    ],
    blocks: [
      { name: "colorinspirationlisting", instances: [".colorinspirationlisting .ci-interior-design"], section: "full-width" },
      { name: "cards-inspiration", instances: [".colorinspirationlisting .ci-image-row"], section: "inspiration-listing" },
      { name: "cards-inspiration-popular", instances: [".mixedheightgrid"], section: "popular-inspirations" },
      { name: "seo-content", instances: [".rte.text:has(> h2 ~ p)"], section: "sectionpadding, pt-0" },
      { name: "accordion-faq", instances: [".faq .q-and-a"], section: "sectionpadding" }
    ],
    sections: [
      { id: "section-1", name: "Filter panel", selector: [".colorinspirationlisting .ci-interior-design"], style: "full-width", blocks: ["colorinspirationlisting"], defaultContent: [] },
      { id: "section-2", name: "Inspiration cards", selector: [".colorinspirationlisting .ci-image-row"], style: "inspiration-listing", blocks: ["cards-inspiration"], defaultContent: [] },
      { id: "section-3", name: "Popular inspirations", selector: [".mixedheightgrid"], style: "popular-inspirations", blocks: ["cards-inspiration-popular"], defaultContent: ["h2"] },
      { id: "section-4", name: "SEO content", selector: [".rte.text:has(> h2 ~ p)"], style: "sectionpadding, pt-0", blocks: ["seo-content"], defaultContent: [] },
      { id: "section-5", name: "FAQ", selector: [".faq .q-and-a"], style: "sectionpadding", blocks: ["accordion-faq"], defaultContent: ["h2"] }
    ]
  };
  var transformers = [
    transform,
    ...PAGE_TEMPLATE.sections && PAGE_TEMPLATE.sections.length > 1 ? [transform2] : []
  ];
  function executeTransformers(hookName, element, payload) {
    const enhancedPayload = __spreadProps(__spreadValues({}, payload), { template: PAGE_TEMPLATE });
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
  var import_inspiration_listing_default = {
    transform: (payload) => {
      const { document, url, params } = payload;
      const main = document.body;
      const meta = (name) => {
        var _a;
        return ((_a = document.querySelector(`meta[name="${name}"], meta[property="${name}"]`)) == null ? void 0 : _a.getAttribute("content")) || "";
      };
      const metadata = {
        Title: document.title,
        Description: meta("description"),
        "inspiration-api": "/eds/inspirations.json?sheet=cards-{range}",
        "inspiration-feed": "/eds/inspirations.json?sheet=cards-popular"
      };
      const ogImage = meta("og:image");
      if (ogImage) {
        const img = document.createElement("img");
        img.src = ogImage.startsWith("//") ? `https:${ogImage}` : ogImage;
        metadata.Image = img;
      }
      executeTransformers("beforeTransform", main, payload);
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
      executeTransformers("afterTransform", main, payload);
      main.append(document.createElement("hr"));
      main.append(WebImporter.Blocks.getMetadataBlock(document, metadata));
      WebImporter.rules.transformBackgroundImages(main, document);
      WebImporter.rules.adjustImageUrls(main, url, params.originalURL);
      const rawPath = new URL(params.originalURL).pathname.replace(/\/$/, "").replace(/\.html?$/, "");
      const path = WebImporter.FileUtils.sanitizePath(rawPath === "" ? "/index" : rawPath);
      return [{
        element: main,
        path,
        report: {
          title: document.title,
          template: PAGE_TEMPLATE.name,
          blocks: pageBlocks.map((b) => b.name)
        }
      }];
    }
  };
  return __toCommonJS(import_inspiration_listing_exports);
})();
