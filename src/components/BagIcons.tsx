// PROTOTYPE: icons for the learner's bag of things (/solo-test and the Lesson 1 bag test).
import bagIcon from '@/components/bag-icon.webp';
import slotBox from '@/components/slot-box.webp';
import slotDevice from '@/components/slot-device.webp';
import slotLaptop from '@/components/slot-laptop.webp';
import slotPhone from '@/components/slot-phone.webp';

/** The learner's bag: a small generated backpack icon (bag-icon.webp, ~4 KB), drawn for small sizes. */
export function BagIcon({ size = 18, className = '' }: { size?: number; className?: string }) {
  return <img className={`bag-icon ${className}`} src={bagIcon} width={size} height={size} alt="" aria-hidden="true" draggable={false} />;
}

const ITEM_ICONS = { box: slotBox, device: slotDevice, laptop: slotLaptop, phone: slotPhone };

/** A thing in the bag, as a small generated picture in the backpack's style (~1–5 KB each). */
export function ItemIcon({ item }: { item: keyof typeof ITEM_ICONS }) {
  return <img className="item-icon" src={ITEM_ICONS[item]} alt="" aria-hidden="true" draggable={false} />;
}
