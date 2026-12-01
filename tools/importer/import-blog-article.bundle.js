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

  // tools/importer/import-blog-article.js
  var import_blog_article_exports = {};
  __export(import_blog_article_exports, {
    default: () => import_blog_article_default
  });

  // tools/importer/parsers/table-of-contents.js
  function slug(text2) {
    return text2.toLowerCase().replace(/[^\p{L}\p{M}\p{N}\p{Pc} -]/gu, "").replace(/ /g, "-");
  }
  function createSlugger() {
    const seen = {};
    return (text2) => {
      const base = slug(text2);
      let id = base;
      if (Object.prototype.hasOwnProperty.call(seen, base)) {
        let n = seen[base];
        do {
          n += 1;
          id = `${base}-${n}`;
        } while (Object.prototype.hasOwnProperty.call(seen, id));
        seen[base] = n;
      }
      seen[id] = 0;
      return id;
    };
  }
  var clean = (text2) => (text2 || "").replace(/ /g, " ").replace(/\s+/g, " ").trim();
  function parse(element, { document }) {
    var _a;
    const label = clean((_a = element.querySelector(".table-of-content--titleNcta h4")) == null ? void 0 : _a.textContent) || "IN THIS ARTICLE";
    const slugger = createSlugger();
    const h1 = document.querySelector("h1");
    if (h1) slugger(clean(h1.textContent));
    const list = document.createElement("ul");
    element.querySelectorAll(".table-of-content--jumplinks a[href]").forEach((link) => {
      const text2 = clean(link.textContent);
      if (!text2) return;
      const sourceHash = link.getAttribute("href") || "";
      let headingText = "";
      if (sourceHash.startsWith("#") && sourceHash.length > 1) {
        const target = document.getElementById(sourceHash.slice(1));
        const heading = target && (target.matches("h1, h2, h3, h4, h5, h6") ? target : target.querySelector("h2, h3"));
        headingText = clean(heading == null ? void 0 : heading.textContent);
      }
      const li = document.createElement("li");
      const a = document.createElement("a");
      a.href = `#${slugger(headingText || text2)}`;
      a.textContent = text2;
      li.append(a);
      list.append(li);
    });
    const labelP = document.createElement("p");
    labelP.textContent = label;
    const cells = [[labelP], [list]];
    const block = WebImporter.Blocks.createBlock(document, { name: "Table of Contents", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/columns.js
  function absoluteSrc(src) {
    if (!src) return "";
    if (src.startsWith("//")) return `https:${src}`;
    if (src.startsWith("/")) return `https://static-beta.asianpaints.com${src}`;
    return src;
  }
  function sitePath(href) {
    if (!href || href.startsWith("#") || /^(mailto|tel|javascript):/i.test(href)) return href;
    try {
      const url = new URL(href, "https://www.asianpaints.com");
      if (!/(^|\.)asianpaints\.com$/.test(url.hostname) || !url.pathname.startsWith("/content/ap/en/home")) return href;
      const path = url.pathname.replace(/^\/content\/ap\/en\/home/, "").replace(/\.html$/, "").replace(/\/$/, "") || "/";
      return `${path}${url.search}${url.hash}`;
    } catch (e) {
      return href;
    }
  }
  function buildImage(document, scope) {
    var _a, _b;
    const img = scope == null ? void 0 : scope.querySelector("img");
    if (!img) return null;
    const src = img.getAttribute("src") || ((_b = (_a = scope.querySelector('source[media^="(min-width:992px)"]')) == null ? void 0 : _a.getAttribute("srcset")) == null ? void 0 : _b.split(" ")[0]);
    if (!src) return null;
    const out = document.createElement("img");
    out.src = absoluteSrc(src);
    out.alt = img.getAttribute("alt") || "";
    return out;
  }
  function isEmpty(node) {
    return !node.querySelector("img, picture, a[href]") && !node.textContent.replace(/ /g, " ").trim();
  }
  function trimTrailingBreaks(p) {
    let last = p.lastChild;
    while (last && (last.nodeType === 3 && !last.textContent.replace(/ /g, " ").trim() || last.nodeType === 1 && last.tagName === "BR")) {
      last.remove();
      last = p.lastChild;
    }
  }
  function parse2(element, { document }) {
    const imageScope = element.querySelector(".contentdiv") || element;
    const image2 = buildImage(document, imageScope);
    const text2 = document.createElement("div");
    const aside = element.querySelector(".asidediv");
    const textScope = (aside == null ? void 0 : aside.querySelector(".rte.text")) || aside || element;
    const nodes = [...textScope.querySelectorAll("h1, h2, h3, h4, h5, h6, p, ul, ol")].filter((node) => !node.parentElement.closest("h1, h2, h3, h4, h5, h6, p, ul, ol") && !node.closest(".contentdiv"));
    nodes.forEach((child) => {
      if (child.matches("p.read-more-less")) return;
      if (!isEmpty(child)) {
        if (child.tagName === "P") trimTrailingBreaks(child);
        child.querySelectorAll("a[href]").forEach((a) => a.setAttribute("href", sitePath(a.getAttribute("href"))));
        text2.append(child);
      }
    });
    const cells = [[image2 || "", text2]];
    const block = WebImporter.Blocks.createBlock(document, { name: "Columns", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/accordion-faq.js
  var isBlank = (node) => !node.textContent.replace(/ /g, " ").trim() && !(node.nodeType === 1 && node.querySelector("img, picture, a[href]"));
  function trimTrailingBreaks2(el) {
    let last = el.lastChild;
    while (last && (last.nodeType === 3 && !last.textContent.replace(/ /g, " ").trim() || last.nodeType === 1 && last.tagName === "BR")) {
      last.remove();
      last = el.lastChild;
    }
  }
  function sitePath2(href) {
    if (!href || href.startsWith("#") || /^(mailto|tel|javascript):/i.test(href)) return href;
    try {
      const url = new URL(href, "https://www.asianpaints.com");
      if (!/(^|\.)asianpaints\.com$/.test(url.hostname) || !url.pathname.startsWith("/content/ap/en/home")) return href;
      const path = url.pathname.replace(/^\/content\/ap\/en\/home/, "").replace(/\.html$/, "").replace(/\/$/, "") || "/";
      return `${path}${url.search}${url.hash}`;
    } catch (e) {
      return href;
    }
  }
  function parseBlogFaq(element, document, faqs) {
    const cells = [];
    const intro = [];
    let current = null;
    [...faqs.children].forEach((child) => {
      if (child.matches("p.read-more-less")) return;
      if (child.tagName === "H3") {
        const question = child.textContent.replace(/ /g, " ").replace(/\s+/g, " ").trim();
        if (!question) return;
        current = { question, answer: document.createElement("div") };
        cells.push(current);
        return;
      }
      if (isBlank(child)) return;
      if (!current) {
        intro.push(child);
        return;
      }
      trimTrailingBreaks2(child);
      child.querySelectorAll("a[href]").forEach((a) => a.setAttribute("href", sitePath2(a.getAttribute("href"))));
      current.answer.append(child);
    });
    const rows = cells.filter((item) => item.answer.childNodes.length).map((item) => [item.question, item.answer]);
    const block = WebImporter.Blocks.createBlock(document, { name: "Accordion (faq)", cells: rows });
    intro.forEach((node) => element.before(node));
    element.replaceWith(block);
  }
  function parse3(element, { document }) {
    const blogFaqs = element.matches("#faqs") ? element : element.querySelector("#faqs");
    if (blogFaqs && blogFaqs.querySelector("h3")) {
      parseBlogFaq(element, document, blogFaqs);
      return;
    }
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

  // tools/importer/parsers/cards-promo.js
  function absoluteSrc2(src) {
    if (!src) return "";
    if (src.startsWith("//")) return `https:${src}`;
    if (src.startsWith("/")) return `https://static-beta.asianpaints.com${src}`;
    return src;
  }
  function sitePath3(href) {
    if (!href || href.startsWith("#") || /^(mailto|tel|javascript):/i.test(href)) return href;
    try {
      const url = new URL(href, "https://www.asianpaints.com");
      if (!/(^|\.)asianpaints\.com$/.test(url.hostname) || !url.pathname.startsWith("/content/ap/en/home")) return href;
      const path = url.pathname.replace(/^\/content\/ap\/en\/home/, "").replace(/\.html$/, "").replace(/\/$/, "") || "/";
      return `${path}${url.search}${url.hash}`;
    } catch (e) {
      return href;
    }
  }
  var clean2 = (text2) => (text2 || "").replace(/ /g, " ").replace(/\s+/g, " ").trim();
  function parse4(element, { document }) {
    var _a, _b, _c;
    const cells = [];
    const sourceImg = [...element.querySelectorAll("img")].find((img) => !img.closest(".textOverImageWrap"));
    let image2 = "";
    if (sourceImg) {
      const src = sourceImg.getAttribute("src") || ((_c = (_b = (_a = sourceImg.closest("picture")) == null ? void 0 : _a.querySelector("source")) == null ? void 0 : _b.getAttribute("srcset")) == null ? void 0 : _c.split(" ")[0]);
      if (src) {
        image2 = document.createElement("img");
        image2.src = absoluteSrc2(src);
        image2.alt = sourceImg.getAttribute("alt") || "";
      }
    }
    const body = document.createElement("div");
    const overlay = element.querySelector(".textOverImageWrap") || element;
    const rte = overlay.querySelector(".rte.text");
    if (rte) {
      rte.querySelectorAll("p, h1, h2, h3, h4, h5, h6").forEach((node) => {
        if (node.matches("p.read-more-less") || !clean2(node.textContent)) return;
        const out = document.createElement(node.tagName.toLowerCase());
        out.textContent = clean2(node.textContent);
        body.append(out);
      });
    }
    overlay.querySelectorAll(".cta a[href], .ctaComp a[href]").forEach((link) => {
      const text2 = clean2(link.textContent);
      if (!text2) return;
      const p = document.createElement("p");
      const a = document.createElement("a");
      a.href = sitePath3(link.getAttribute("href"));
      a.textContent = text2;
      p.append(a);
      body.append(p);
    });
    if (image2 || body.childNodes.length) cells.push([image2, body]);
    const block = WebImporter.Blocks.createBlock(document, { name: "Cards Promo", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/cards-inspiration-popular.js
  function sitePath4(href) {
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
  function blogPath(href) {
    const path = sitePath4(href);
    return path.startsWith("/content/ap/en/home") ? path.replace(/^\/content\/ap\/en\/home/, "") || "/" : path;
  }
  function originalSrc(src) {
    return src ? src.replace(/\.transform\/.*$/, "") : src;
  }
  function parseBlogPopular(element, document) {
    const cells = [];
    element.querySelectorAll(".popular-this-week--contentWrap__content").forEach((teaser) => {
      var _a, _b, _c, _d, _e;
      const textWrap = teaser.querySelector(".popular-this-week--contentText");
      const paragraphs = textWrap ? [...textWrap.querySelectorAll("p")] : [];
      const tags = paragraphs.filter((p) => p.matches(".popularTag-withotredirection, .trackTagTitle")).map((p) => p.textContent.trim()).filter(Boolean);
      const titleP = paragraphs.filter((p) => !p.matches(".popularTag-withotredirection, .trackTagTitle")).pop();
      const img = teaser.querySelector("img");
      const title = (titleP == null ? void 0 : titleP.textContent.trim()) || ((_a = img == null ? void 0 : img.getAttribute("alt")) == null ? void 0 : _a.trim()) || "";
      const href = teaser.getAttribute("href") || ((_b = teaser.querySelector("a[href]")) == null ? void 0 : _b.getAttribute("href"));
      if (!title) return;
      const images = document.createElement("div");
      const src = originalSrc((img == null ? void 0 : img.getAttribute("src")) || ((_d = (_c = teaser.querySelector("source")) == null ? void 0 : _c.getAttribute("srcset")) == null ? void 0 : _d.split(" ")[0]));
      if (src) images.append(image(document, src, ((_e = img == null ? void 0 : img.getAttribute("alt")) == null ? void 0 : _e.trim()) || title));
      const text2 = document.createElement("div");
      if (tags.length) {
        const badge = document.createElement("p");
        const em = document.createElement("em");
        em.textContent = tags.join(", ");
        badge.append(em);
        text2.append(badge);
      }
      const h3 = document.createElement("h3");
      if (href) {
        const a = document.createElement("a");
        a.href = blogPath(href);
        a.textContent = title;
        h3.append(a);
      } else {
        h3.textContent = title;
      }
      text2.append(h3);
      cells.push([images, text2]);
    });
    const label = element.querySelector(":scope > h4");
    const viewMore = element.querySelector(":scope > .ctaComp a[href]");
    const block = WebImporter.Blocks.createBlock(document, { name: "Cards Inspiration Popular", cells });
    if (label && label.textContent.trim()) element.before(label);
    element.replaceWith(block);
    if (viewMore && viewMore.textContent.trim()) {
      const p = document.createElement("p");
      const a = document.createElement("a");
      a.href = blogPath(viewMore.getAttribute("href"));
      a.textContent = viewMore.textContent.trim();
      p.append(a);
      block.after(p);
    }
  }
  function parse5(element, { document }) {
    if (element.matches(".popular-this-week") || element.querySelector(".popular-this-week--contentWrap__content")) {
      const rail = element.matches(".popular-this-week") ? element : element.querySelector(".popular-this-week") || element;
      if (rail !== element) {
        parseBlogPopular(rail, document);
        element.replaceWith(...element.childNodes);
      } else {
        parseBlogPopular(element, document);
      }
      return;
    }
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
      a.href = sitePath4(href);
      a.textContent = title;
      h3.append(a);
      cells.push([images, h3]);
    });
    const block = WebImporter.Blocks.createBlock(document, { name: "Cards Inspiration Popular", cells });
    element.replaceWith(block);
  }

  // tools/importer/transformers/blog-cleanup.js
  var REMOVE_BEFORE = [
    // global header / footer
    ".headerUnification",
    ".footerUnification",
    "header",
    "footer",
    "footer.footer-container",
    // pop-ups, overlays, widgets
    ".fullwidthpopup",
    "#splash-popup",
    ".splash-modal-container",
    ".pageInsights",
    "#metricsSidebar",
    ".daterangepicker",
    ".modal-backdrop",
    '[id^="onetrust-"]',
    "#onetrust-consent-sdk",
    ".embeddedServiceHelpButton",
    ".chatboxScript",
    "#fb-root",
    ".unbxdScript",
    "#apLeadFormStateConfig",
    ".checkoutloading",
    // article chrome
    ".likedislike",
    ".sharetool",
    "#investorVideoModal",
    ".relatedblogs",
    // lead / OTP forms ("Call us for Painting Services", "Need help with your painting needs?")
    ".ccforms",
    "#otpValidatePopup",
    "#exitPopupmodal",
    // read-more placeholders inside every .rte.text
    "p.read-more-less",
    // non-content
    "script",
    "style",
    "noscript",
    "link",
    "iframe",
    "input"
  ];
  var TRACKING_ATTRS = [
    "data-track",
    "data-tracking",
    "data-analytics",
    "data-gtm",
    "onclick",
    "data-sly-test",
    "data-cmp-data-layer",
    "data-link-name"
  ];
  function isEmptyParagraph(p) {
    if (p.querySelector("img, picture, video, iframe, a[href]")) return false;
    return p.textContent.replace(/ /g, " ").trim() === "";
  }
  function isEmptyWrapper(el) {
    if (el.querySelector("img, picture, video, iframe, hr, table, a[href]")) return false;
    return el.textContent.replace(/ /g, " ").trim() === "";
  }
  function rewriteHref(href) {
    if (!href) return href;
    const m = href.match(/^(?:https?:\/\/(?:beta\.|www\.)?asianpaints\.com)?\/content\/ap\/en\/home(\/[^?#]*?)?(?:\.html)?([?#].*)?$/i);
    if (m) {
      const path = m[1] || "/";
      return `${path}${m[2] || ""}`;
    }
    const b = href.match(/^https?:\/\/beta\.asianpaints\.com(\/[^?#]*?)?(?:\.html)?([?#].*)?$/i);
    if (b) return `${b[1] || "/"}${b[2] || ""}`;
    return href;
  }
  function transform(hookName, element, payload) {
    const { document } = payload;
    if (hookName === "beforeTransform") {
      WebImporter.DOMUtils.remove(element, REMOVE_BEFORE);
      element.querySelectorAll("p").forEach((p) => {
        if (isEmptyParagraph(p)) p.remove();
      });
      const left = element.querySelector(".blog-details-profile-info-left-column-wrapper");
      const right = element.querySelector(".blog-details-right-column-wrapper");
      if (left && right && (left.compareDocumentPosition(right) & 4) === 0) {
        left.after(right);
      }
    }
    if (hookName === "afterTransform") {
      element.querySelectorAll("a[href]").forEach((a) => {
        const href = a.getAttribute("href");
        const next = rewriteHref(href);
        if (next !== href) a.setAttribute("href", next);
        a.removeAttribute("target");
        a.removeAttribute("rel");
      });
      element.querySelectorAll('a[href^="javascript:"], a[href=""], a[href="#"], a:not([href])').forEach((a) => {
        a.replaceWith(...a.childNodes);
      });
      element.querySelectorAll("*").forEach((el) => {
        TRACKING_ATTRS.forEach((attr) => el.removeAttribute(attr));
        [...el.attributes].forEach(({ name }) => {
          if (/^data-(track|analytics|gtm|cmp)/i.test(name)) el.removeAttribute(name);
        });
      });
      element.querySelectorAll("p").forEach((p) => {
        if (isEmptyParagraph(p)) p.remove();
      });
      [...element.querySelectorAll("div, span")].reverse().forEach((el) => {
        if (el.closest("table")) return;
        if (isEmptyWrapper(el)) el.remove();
      });
    }
  }

  // tools/importer/transformers/blog-sections.js
  var TEMPLATE_NAME = "blog-article";
  function safeQuery(root, selector) {
    try {
      return root.querySelector(selector);
    } catch (e) {
      return null;
    }
  }
  function findSectionElement(root, section) {
    const selectors = Array.isArray(section.selector) ? section.selector : [section.selector];
    for (const selector of selectors) {
      if (!selector) continue;
      const el = safeQuery(root, selector);
      if (el) return el;
    }
    return null;
  }
  function meta(document, name) {
    const el = document.querySelector(`meta[name="${name}"]`) || document.querySelector(`meta[property="${name}"]`);
    return el ? (el.getAttribute("content") || "").trim() : "";
  }
  function text(el) {
    return el ? el.textContent.replace(/\s+/g, " ").trim() : "";
  }
  function buildMetadata(document, element) {
    const tags = [...element.querySelectorAll(".blog-profile-info--tabs p")].map(text).filter(Boolean);
    const keywords = meta(document, "keywords");
    const tagList = tags.length ? tags : keywords.split(",").map((t) => t.trim()).filter(Boolean);
    const headTitle = document.head ? text(document.head.querySelector("title")) : "";
    const title = meta(document, "og:title") || headTitle || text(element.querySelector("h1"));
    const intro = element.querySelector("h1 + p");
    const description = meta(document, "description") || meta(document, "og:description") || text(intro);
    const cells = {};
    if (title) cells.Title = title;
    if (description) cells.Description = description;
    if (keywords || tagList.length) cells.Keywords = keywords || tagList.join(", ");
    if (tagList.length) cells.Tags = tagList.join(", ");
    cells.Template = TEMPLATE_NAME;
    const heroImg = element.querySelector(".bannercarousel img") || element.querySelector(".blog-details-image-banner-wrapper img");
    if (heroImg) {
      const img = document.createElement("img");
      img.src = heroImg.getAttribute("src");
      if (heroImg.getAttribute("alt")) img.alt = heroImg.getAttribute("alt");
      cells.Image = img;
    } else {
      const ogImage = meta(document, "og:image");
      if (ogImage) {
        const img = document.createElement("img");
        img.src = ogImage;
        cells.Image = img;
      }
    }
    return cells;
  }
  function transform2(hookName, element, payload) {
    const { document } = payload;
    const sections = payload.template && payload.template.sections || [];
    if (hookName === "beforeTransform") {
      payload.blogMetadata = buildMetadata(document, element);
      for (let i = sections.length - 1; i >= 0; i -= 1) {
        const section = sections[i];
        const el = findSectionElement(element, section);
        if (!el) continue;
        if (i === 0 && !section.style) continue;
        const hr = document.createElement("hr");
        if (section.style) hr.dataset.excatSectionId = section.id;
        if (i === 0) hr.dataset.excatFirstSection = "true";
        el.before(hr);
      }
      return;
    }
    if (hookName === "afterTransform") {
      for (let i = sections.length - 1; i >= 0; i -= 1) {
        const section = sections[i];
        if (!section.style) continue;
        const marker = element.querySelector(`hr[data-excat-section-id="${section.id}"]`);
        if (!marker) continue;
        const sectionMetadata = WebImporter.Blocks.createBlock(document, {
          name: "Section Metadata",
          cells: { style: section.style }
        });
        let end = marker.nextElementSibling;
        let last = marker;
        while (end && end.tagName !== "HR") {
          last = end;
          end = end.nextElementSibling;
        }
        last.after(sectionMetadata);
        marker.removeAttribute("data-excat-section-id");
      }
      element.querySelectorAll("hr[data-excat-first-section]").forEach((hr) => hr.remove());
      const cells = payload.blogMetadata || buildMetadata(document, element);
      element.append(WebImporter.Blocks.createBlock(document, { name: "Metadata", cells }));
    }
  }

  // tools/importer/import-blog-article.js
  var PAGE_TEMPLATE = {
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
        "name": "Article: Where Can I Find Reliable Sources for Asian Home D\xE9cor Inspiration and Products Online?",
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
  var parsers = {
    "table-of-contents": parse,
    columns: parse2,
    "accordion-faq": parse3,
    "cards-promo": parse4,
    "cards-inspiration-popular": parse5
  };
  var sectionTransformers = [transform2];
  var fragmentTransformers = [];
  var lateTransformers = [...sectionTransformers, ...fragmentTransformers];
  var correctionTransformers = [];
  var transformers = [transform, ...lateTransformers, ...correctionTransformers];
  var earlyTransformers = transformers.filter((fn) => !lateTransformers.includes(fn));
  var CATALOG = Boolean(PAGE_TEMPLATE.pageCleanup || PAGE_TEMPLATE.blocks.some((b) => b.pageInstances));
  function executeTransformers(hookName, element, payload, list = transformers) {
    var _a, _b;
    payload.template = ((_b = (_a = payload.params) == null ? void 0 : _a.targets) == null ? void 0 : _b.template) || PAGE_TEMPLATE;
    list.forEach((fn) => {
      try {
        fn(hookName, element, payload);
      } catch (e) {
        console.error(`Transformer failed at ${hookName}:`, e);
      }
    });
  }
  function findBlocksOnPage(document, template, url) {
    const pageBlocks = [];
    const pageKey = (u) => {
      try {
        const { origin, pathname } = new URL(u);
        return `${origin}${pathname.replace(/\/$/, "")}`;
      } catch (e) {
        return u;
      }
    };
    const key = pageKey(url);
    const claim = (blockDef, selector) => {
      let matches = [];
      try {
        matches = document.querySelectorAll(selector);
      } catch (e) {
        return;
      }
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
    executeTransformers("beforeTransform", document.body, payload, earlyTransformers);
    const blocks = findBlocksOnPage(document, PAGE_TEMPLATE, params.originalURL).map(({ name, selector, element }, i) => {
      element.setAttribute("data-excat-block", String(i));
      return { name, selector };
    });
    const sections = (PAGE_TEMPLATE.sections || []).map((section, i) => {
      const target = (section.selector || []).map((s) => {
        try {
          return document.querySelector(s);
        } catch (e) {
          return null;
        }
      }).find(Boolean);
      if (!target) return section;
      target.setAttribute("data-excat-section", String(i));
      return __spreadProps(__spreadValues({}, section), { selector: [`[data-excat-section="${i}"]`] });
    });
    params.targets = { blocks, template: __spreadProps(__spreadValues({}, PAGE_TEMPLATE), { sections }) };
  }
  var import_blog_article_default = {
    preprocess: (payload) => {
      if (CATALOG) markPageTargets(payload);
    },
    transform: (payload) => {
      const { document, url, params } = payload;
      const main = document.body;
      params.fragments = [];
      if (!params.targets) markPageTargets(payload);
      const pageBlocks = params.targets.blocks.map((block, i) => __spreadProps(__spreadValues({}, block), { element: document.querySelector(`[data-excat-block="${i}"]`) })).filter((block) => block.element);
      payload.pageBlocks = pageBlocks;
      executeTransformers("beforeTransform", main, payload, lateTransformers);
      pageBlocks.forEach((block) => {
        if (!main.contains(block.element)) return;
        const parser = parsers[block.name];
        if (!parser) return;
        try {
          parser(block.element, { document, url, params });
        } catch (e) {
          console.error(`Failed to parse ${block.name} (${block.selector}):`, e);
        }
      });
      executeTransformers("afterTransform", main, payload);
      WebImporter.rules.transformBackgroundImages(main, document);
      WebImporter.rules.adjustImageUrls(main, url, params.originalURL);
      params.fragments.forEach(({ element }) => {
        executeTransformers("afterTransform", element, payload, earlyTransformers);
        WebImporter.rules.transformBackgroundImages(element, document);
        WebImporter.rules.adjustImageUrls(element, url, params.originalURL);
      });
      const rawPath = new URL(params.originalURL).pathname.replace(/\/$/, "").replace(/\.html?$/, "");
      const path = WebImporter.FileUtils.sanitizePath(rawPath === "" ? "/index" : rawPath);
      return [{
        element: main,
        path,
        report: { title: document.title, template: PAGE_TEMPLATE.name, blocks: pageBlocks.map((b) => b.name) }
      }, ...params.fragments];
    }
  };
  return __toCommonJS(import_blog_article_exports);
})();
