/*
 * Cards Inspiration Popular
 * The popular / trending inspirations under the listing (section style popular-inspirations).
 * Not filtered by colorinspirationlisting.
 *
 * Authoring: block "Cards Inspiration Popular", one row per card in the cards-inspiration format
 * (scripts/inspiration.js): | room image (desktop, then optional mobile) | badge, linked title |.
 * A block without rows shows the feed instead: the page metadata inspiration-feed
 * (default /eds/inspirations.json?sheet=cards-popular), its first 8 cards. The block option
 * "max-<n>" (e.g. "Cards Inspiration Popular (max-4)") caps the number of cards, authored or fed.
 */
import {
  blockOptions, buildCard, CARDS_EVENT, loadFeedRecords, readCardRecord, readCardRow,
} from '../../scripts/inspiration.js';
import { moveInstrumentation } from '../../scripts/scripts.js';

const NAME = 'cards-inspiration-popular';
const DEFAULT_MAX = 8;

export default async function decorate(block) {
  const max = Number(blockOptions(block, NAME)
    .map((option) => option.match(/^max-(\d+)$/)?.[1]).find(Boolean)) || 0;
  const list = document.createElement('ul');
  list.className = `${NAME}-list`;

  [...block.children].forEach((row) => {
    const data = readCardRow(row);
    if (!data) return;
    const item = buildCard(data, NAME);
    moveInstrumentation(row, item);
    list.append(item);
  });

  if (!list.children.length) {
    const records = await loadFeedRecords();
    records.map((record) => readCardRecord(record))
      .filter((data) => data.title && data.link)
      .slice(0, max || DEFAULT_MAX)
      .forEach((data) => list.append(buildCard(data, NAME)));
  }
  if (max) [...list.children].slice(max).forEach((item) => item.remove());

  block.replaceChildren(list);
  // nothing to show (no rows, no feed): the section's heading would stand alone
  if (!list.children.length) block.closest('.section')?.setAttribute('hidden', '');
  document.dispatchEvent(new CustomEvent(CARDS_EVENT, { detail: { block } }));
}
