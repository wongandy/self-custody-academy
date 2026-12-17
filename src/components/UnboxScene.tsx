// TEST (/lesson1-test): Lesson 1 opens with the hardware wallet ("Bastion") still in its
// retail box, seen from above. Clicking it lifts the lid off toward the viewer, showing
// the tray: the device, a USB cable and one blank recovery sheet.
//
// The art is one illustration (closed box and open tray side by side) cut into two
// same-size layers by D:\sca-testing\box\g4\cut4.js (tray device recoloured to the live
// palette by recolor4.js): the lid sits exactly over the tray.
//
// When Andy moves on to the power button, the live device takes off from the tray:
// Lesson 1 measures `.unbox-device-spot` (the device's place in the tray art) and flies
// the real device from there to its normal place, while UnboxGhost, a copy of the open
// tray with the device's slot now empty (and the box's label), fades out where the box was.
import { forwardRef, type CSSProperties } from 'react';
import { useI18n } from '@/lib/i18n';
import lidImage from '@/components/unbox-lid.webp';
import trayImage from '@/components/unbox-tray.webp';

/** Where the device sits in the tray art, as fractions of the art's size (394×750). */
const DEVICE_SPOT = { left: 0.1853, top: 0.0867, width: 0.6269, height: 0.4787 };

const spotStyle: CSSProperties = {
  left: `${DEVICE_SPOT.left * 100}%`,
  top: `${DEVICE_SPOT.top * 100}%`,
  width: `${DEVICE_SPOT.width * 100}%`,
  height: `${DEVICE_SPOT.height * 100}%`,
};

/**
 * Lays the drawn device from the tray art over the live device (`width`×`height`, its
 * border box) as it flies out, so it starts out looking exactly like the box's device;
 * the caller fades it away to reveal the live one. Returns the element, already attached.
 */
export function attachDeviceArt(device: HTMLElement): HTMLElement {
  const width = device.offsetWidth;
  const height = device.offsetHeight;
  const border = parseFloat(getComputedStyle(device).borderTopWidth) || 0;
  const artWidth = width / DEVICE_SPOT.width;
  const artHeight = height / DEVICE_SPOT.height;
  const art = document.createElement('div');
  art.className = 'unbox-device-art';
  Object.assign(art.style, {
    inset: `${-border}px`,
    backgroundImage: `url(${trayImage})`,
    backgroundSize: `${artWidth}px ${artHeight}px`,
    backgroundPosition: `${-DEVICE_SPOT.left * artWidth}px ${-DEVICE_SPOT.top * artHeight}px`,
  });
  device.appendChild(art);
  return art;
}

type UnboxSceneProps = {
  open: boolean;
  onOpen: () => void;
  /** True while Andy is still typing: the box can't be opened yet. */
  locked: boolean;
};

function UnboxScene({ open, onOpen, locked }: UnboxSceneProps) {
  const { t } = useI18n();
  const u = t.lesson1.unbox;

  return (
    <div className="unbox-stage">
      {/* The frame holds the label still while the box inside it wiggles and grows. */}
      <div className="unbox-frame">
        <div className={`unbox-scene${open ? ' is-open' : ''}${!open && !locked ? ' is-ready' : ''}`}>
          <img
            className="unbox-layer unbox-tray"
            src={trayImage}
            alt={open ? u.trayAlt : ''}
            aria-hidden={!open}
            draggable={false}
          />
          <span className="unbox-device-spot" style={spotStyle} aria-hidden="true" />
          <img className="unbox-layer unbox-lid" src={lidImage} alt="" draggable={false} />
          {!open && (
            <button type="button" className="unbox-hit" onClick={onOpen} disabled={locked} aria-label={u.boxAria} />
          )}
        </div>
        <div className="hw-device-label unbox-caption">{t.common.captionHardwareWallet}</div>
      </div>
    </div>
  );
}

/** The open tray left behind as the device flies out: its slot shows empty, and it fades away. */
export function UnboxGhost({ style, onDone }: { style: CSSProperties; onDone: () => void }) {
  const { t } = useI18n();
  return (
    <div className="unbox-ghost" style={style} aria-hidden="true" onAnimationEnd={onDone}>
      <img className="unbox-layer unbox-tray" src={trayImage} alt="" draggable={false} />
      <span className="unbox-device-spot unbox-empty-slot" style={spotStyle} />
      <div className="hw-device-label unbox-caption">{t.common.captionHardwareWallet}</div>
    </div>
  );
}

/** A tiny drawing of the recovery sheet from the box, for the button and chip that open it. */
export function SheetIcon({ className = '' }: { className?: string }) {
  return (
    <span className={`sheet-icon ${className}`} aria-hidden="true">
      <span className="sheet-icon-title" />
      <span className="sheet-icon-line" />
      <span className="sheet-icon-line" />
      <span className="sheet-icon-line" />
    </span>
  );
}

/**
 * The recovery sheet from the box, beside the device: one column of 12 numbered lines, as on
 * the tray's sheet. The first `written` words are handwritten in; while `inking` (the words
 * are being copied), the newest one inks in.
 */
export const RecoverySheetPaper = forwardRef<
  HTMLDivElement,
  { title: string; words: string[]; written: number; inking?: boolean; className?: string }
>(function RecoverySheetPaper({ title, words, written, inking = false, className = '' }, ref) {
  return (
    <div ref={ref} className={`recovery-paper ${className}`}>
      <div className="recovery-paper-title">{title}</div>
      <ol className="recovery-paper-lines">
        {words.map((word, i) => (
          <li key={i}>
            <span className="recovery-paper-num">{i + 1}.</span>
            {/* The recovery words themselves are never translated. */}
            <span
              className={`recovery-paper-word${i < written ? ' is-written' : ''}${inking && i === written - 1 ? ' is-new' : ''}`}
              lang="en"
              aria-hidden={i >= written}
            >
              {word}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
});

export default UnboxScene;
