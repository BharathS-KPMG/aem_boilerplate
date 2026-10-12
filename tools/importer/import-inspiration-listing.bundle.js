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
  function colourPagePath(pagePath, colour) {
    const slug = pagePath.split("/").pop();
    const parts = slug.split("-");
    const at = parts.findIndex((part) => ["colour", "texture", "wallpaper", "wood", "designer"].includes(part));
    const twoWordRoom = parts.length >= 2 && ["living", "kids"].includes(parts[0]) && parts[1] === "room";
    if (twoWordRoom) {
      if (at === -1 || at === 2) parts.splice(2, 0, colour);
      else parts.splice(2, at - 2, colour);
    } else if (at !== -1) {
      parts.splice(1, Math.max(0, at - 1), colour);
    } else {
      parts.splice(1, 0, colour);
    }
    return pagePath.replace(/[^/]+$/, parts.join("-"));
  }
  function parse(element, { document, params }) {
    var _a, _b, _c, _d, _e, _f;
    const pagePath = sitePath((params == null ? void 0 : params.originalURL) || ((_a = document.location) == null ? void 0 : _a.href) || "");
    const cells = [];
    const title = (_b = element.querySelector(".ci-container-title")) == null ? void 0 : _b.textContent.trim();
    if (title) cells.push(["Title", title]);
    if (pagePath && pagePath !== "/") cells.push(["Inspiration detail page", link(document, pagePath, pagePath)]);
    cells.push(["CTA Text", ((_c = element.querySelector(".book-color-consultation a")) == null ? void 0 : _c.textContent.trim()) || "Book Colour Consultation"]);
    cells.push(["CTA Popup Form", link(document, "/eds/forms/book-free-site-visit", "/eds/forms/book-free-site-visit")]);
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
    if (pagePath && pagePath !== "/") cells.push(["Clear all URL", link(document, pagePath, pagePath)]);
    cells.push(["Cards per load", "12"]);
    cells.push(["Filters label", ((_d = element.querySelector(".inspiration-filter a")) == null ? void 0 : _d.textContent.trim()) || "Filters"]);
    cells.push(["Clear all label", ((_e = element.querySelector(".clear-filter a")) == null ? void 0 : _e.textContent.trim()) || "Clear All"]);
    cells.push(["Load more label", ((_f = element.querySelector(".load-more-cta a")) == null ? void 0 : _f.textContent.trim()) || "Load more"]);
    const colours = [...element.querySelectorAll(".filter-dropdown-section .filter_radio-input")].map((input) => (input.value || "").trim().toLowerCase()).filter(Boolean);
    if (colours.length && pagePath && pagePath !== "/") {
      cells.push(["Colour", "URL"]);
      colours.forEach((colour) => {
        const path = colourPagePath(pagePath, colour);
        cells.push([colour, link(document, path, path)]);
      });
    }
    const block = WebImporter.Blocks.createBlock(document, { name: "Colorinspirationlisting", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/cards-inspiration.js
  var API_ROOMS = {
    "living-room": "/eds/inspiration-cards-living-room.json"
  };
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
  var clean = (text) => String(text || "").replace(/ /g, " ").replace(/\s+/g, " ").trim();
  function parse2(element, { document, params }) {
    var _a;
    const room = roomOf((params == null ? void 0 : params.originalURL) || ((_a = document.location) == null ? void 0 : _a.href) || "");
    const cells = [];
    if (API_ROOMS[room]) {
      const a = document.createElement("a");
      a.href = API_ROOMS[room];
      a.textContent = API_ROOMS[room];
      cells.push(["Cards API Endpoint", a]);
      const block2 = WebImporter.Blocks.createBlock(document, { name: `Cards Inspiration (${room})`, cells });
      element.replaceWith(block2);
      return;
    }
    element.querySelectorAll(".image-card").forEach((card) => {
      var _a2;
      const title = clean((_a2 = card.querySelector(".title")) == null ? void 0 : _a2.textContent);
      const href = card.getAttribute("page-url");
      if (!title || !href) return;
      let picture = "";
      const source = card.querySelector("picture img, img");
      if (source) {
        picture = document.createElement("img");
        const src = source.getAttribute("src") || "";
        picture.src = src.startsWith("//") ? `https:${src}` : src;
        picture.alt = clean(source.getAttribute("alt")) || title;
        picture.title = title;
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

  // tools/importer/transformers/asianpaints-cleanup.js
  function section(document, style, ...children) {
    const wrapper = document.createElement("div");
    wrapper.dataset.ciSection = style;
    wrapper.append(...children.filter(Boolean));
    return wrapper;
  }
  function transform(hookName, element, payload) {
    const { document } = payload;
    if (hookName !== "beforeTransform") return;
    const sections = [];
    const listing = document.querySelector(".colorinspirationlisting .ci-interior-design");
    if (listing) {
      const cards = listing.querySelector(".ci-image-row");
      listing.querySelectorAll(".load-more-cta").forEach((el) => el.remove());
      const host = listing.closest(".colorinspirationlisting");
      sections.push(section(document, "full-width", host));
      if (cards) {
        const cardsHost = document.createElement("div");
        cardsHost.className = "colorinspirationlisting";
        cardsHost.append(cards);
        sections.push(section(document, "inspiration-listing", cardsHost));
      }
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
    "cards-inspiration": parse2
  };
  var PAGE_TEMPLATE = {
    name: "inspiration-listing",
    description: "Colour inspiration listing pages by room (legacy colorinspirationlisting): room tabs, colour filter and inspiration cards (only colorinspirationlisting and cards-inspiration)",
    urls: [
      "https://www.asianpaints.com/inspiration/bedroom-colour-combination.html",
      "https://www.asianpaints.com/inspiration/exterior-colour-combination.html",
      "https://www.asianpaints.com/inspiration/living-room-colour-combination.html"
    ],
    blocks: [
      { name: "colorinspirationlisting", instances: [".colorinspirationlisting .ci-interior-design"], section: "full-width" },
      { name: "cards-inspiration", instances: [".colorinspirationlisting .ci-image-row"], section: "inspiration-listing" }
    ],
    sections: [
      { id: "section-1", name: "Filter panel", selector: [".colorinspirationlisting .ci-interior-design"], style: "full-width", blocks: ["colorinspirationlisting"], defaultContent: [] },
      { id: "section-2", name: "Inspiration cards", selector: [".colorinspirationlisting .ci-image-row"], style: "inspiration-listing", blocks: ["cards-inspiration"], defaultContent: [] }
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
        Description: meta("description")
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
