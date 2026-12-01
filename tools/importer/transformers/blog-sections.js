/* eslint-disable */
/* global WebImporter */
/**
 * Sections and metadata for the blog article pages (template blog-article).
 *
 * beforeTransform (while the parsers' target elements still exist): walks
 * payload.template.sections in reverse and inserts an <hr> before the first element matched by
 * each non-first section (selectors are tried in order). Styled sections get a temporary
 * data-excat-section-id marker on their <hr> (a styled first section gets a temporary marked
 * <hr> too). The blog-article sections all have style null, so normally no markers are set.
 *
 * afterTransform: adds a Section Metadata block for every marked (styled) section, removes the
 * markers and the first section's temporary <hr>, then appends the Metadata block:
 * Title, Description, Keywords, Tags (from .blog-profile-info--tabs p), Template, Image (hero).
 */

const TEMPLATE_NAME = 'blog-article';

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
  const el = document.querySelector(`meta[name="${name}"]`)
    || document.querySelector(`meta[property="${name}"]`);
  return el ? (el.getAttribute('content') || '').trim() : '';
}

function text(el) {
  return el ? el.textContent.replace(/\s+/g, ' ').trim() : '';
}

function buildMetadata(document, element) {
  const tags = [...element.querySelectorAll('.blog-profile-info--tabs p')]
    .map(text)
    .filter(Boolean);
  // tag pills may already be plain paragraphs (wrapper class gone); fall back to keywords
  const keywords = meta(document, 'keywords');
  const tagList = tags.length ? tags : keywords.split(',').map((t) => t.trim()).filter(Boolean);

  const headTitle = document.head ? text(document.head.querySelector('title')) : '';
  const title = meta(document, 'og:title') || headTitle || text(element.querySelector('h1'));
  const intro = element.querySelector('h1 + p');
  const description = meta(document, 'description') || meta(document, 'og:description') || text(intro);

  const cells = {};
  if (title) cells.Title = title;
  if (description) cells.Description = description;
  if (keywords || tagList.length) cells.Keywords = keywords || tagList.join(', ');
  if (tagList.length) cells.Tags = tagList.join(', ');
  cells.Template = TEMPLATE_NAME;

  const heroImg = element.querySelector('.bannercarousel img')
    || element.querySelector('.blog-details-image-banner-wrapper img');
  if (heroImg) {
    const img = document.createElement('img');
    img.src = heroImg.getAttribute('src');
    if (heroImg.getAttribute('alt')) img.alt = heroImg.getAttribute('alt');
    cells.Image = img;
  } else {
    const ogImage = meta(document, 'og:image');
    if (ogImage) {
      const img = document.createElement('img');
      img.src = ogImage;
      cells.Image = img;
    }
  }
  return cells;
}

export default function transform(hookName, element, payload) {
  const { document } = payload;
  const sections = (payload.template && payload.template.sections) || [];

  if (hookName === 'beforeTransform') {
    // metadata is read now, while the source markup (tag pill wrapper, banner) is intact
    payload.blogMetadata = buildMetadata(document, element);

    for (let i = sections.length - 1; i >= 0; i -= 1) {
      const section = sections[i];
      const el = findSectionElement(element, section);
      if (!el) continue;
      if (i === 0 && !section.style) continue;
      const hr = document.createElement('hr');
      if (section.style) hr.dataset.excatSectionId = section.id;
      if (i === 0) hr.dataset.excatFirstSection = 'true';
      el.before(hr);
    }
    return;
  }

  if (hookName === 'afterTransform') {
    for (let i = sections.length - 1; i >= 0; i -= 1) {
      const section = sections[i];
      if (!section.style) continue;
      const marker = element.querySelector(`hr[data-excat-section-id="${section.id}"]`);
      if (!marker) continue;
      const sectionMetadata = WebImporter.Blocks.createBlock(document, {
        name: 'Section Metadata',
        cells: { style: section.style },
      });
      // Section Metadata goes at the end of the section: before the next section break
      let end = marker.nextElementSibling;
      let last = marker;
      while (end && end.tagName !== 'HR') {
        last = end;
        end = end.nextElementSibling;
      }
      last.after(sectionMetadata);
      marker.removeAttribute('data-excat-section-id');
    }
    element.querySelectorAll('hr[data-excat-first-section]').forEach((hr) => hr.remove());

    const cells = payload.blogMetadata || buildMetadata(document, element);
    element.append(WebImporter.Blocks.createBlock(document, { name: 'Metadata', cells }));
  }
}
