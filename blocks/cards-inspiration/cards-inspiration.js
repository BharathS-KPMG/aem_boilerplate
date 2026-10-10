/*
 * Cards Inspiration
 * The inspiration cards of one room on colour inspiration listing pages, filtered by the
 * colorinspirationlisting block above them (cards-nilaya pattern).
 *
 * Authoring: block "Cards Inspiration (<room>)", e.g. "Cards Inspiration (Bedroom)", which
 * renders as the classes `cards-inspiration bedroom`. One row per card:
 *   | room image (desktop, then optional mobile) | badge, linked title, labelled values |
 * (the card format is described in scripts/inspiration.js). The room option is the room of the
 * cards that have no "Room Type:" line.
 *
 * The cards are the authored ones on first load; the listing block adds cards of other rooms
 * from the JSON sheet when needed. Each render is announced with CARDS_EVENT on the document.
 */
import {
  blockOptions, buildCard, CARDS_EVENT, readCardRow,
} from '../../scripts/inspiration.js';
import { moveInstrumentation } from '../../scripts/scripts.js';

const NAME = 'cards-inspiration';

// "living-room" -> "Living Room"
const label = (key) => key.split('-').map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');

export default function decorate(block) {
  const rooms = blockOptions(block, NAME);
  const list = document.createElement('ul');
  list.className = `${NAME}-list`;
  [...block.children].forEach((row) => {
    const data = readCardRow(row, rooms.map(label));
    if (!data) return;
    const item = buildCard(data, NAME);
    moveInstrumentation(row, item);
    list.append(item);
  });
  block.replaceChildren(list);
  const [room] = rooms;
  if (room) block.dataset.room = room;
  document.dispatchEvent(new CustomEvent(CARDS_EVENT, { detail: { block } }));
}
