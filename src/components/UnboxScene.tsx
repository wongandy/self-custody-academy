// Lesson 1 opens with the hardware wallet ("Bastion") still in its
// retail box, seen from above. Clicking it lifts the lid off toward the viewer, showing
// the tray: the device, a USB cable and one blank recovery sheet.
//
// The art is one illustration (closed box and open tray side by side) cut into two
// same-size layers by D:\sca-testing\box\g4\cut4.js: the lid sits exactly over the tray.
// The tray's device is a render of the live device switched off, pasted in by
// D:\sca-testing\box\g5\recolor5.js, so the swap as it flies out can't be seen.
//
// When Andy moves on to the power button, the live device takes off from the tray:
// Lesson 1 measures `.unbox-device-spot` (the device's place in the tray art) and flies
// the real device from there to its normal place, while UnboxGhost, a copy of the open
// tray with the device's slot now empty (and the box's label), fades out where the box was.
import type { CSSProperties, ReactNode } from 'react';
import { useI18n } from '@/lib/i18n';
import lidImage from '@/components/unbox-lid.webp';
import trayImage from '@/components/unbox-tray.webp';

/** Where the device sits in the tray art, as fractions of the art's size (394×750). */
export const DEVICE_SPOT = { left: 0.1853, top: 0.0867, width: 0.6269, height: 0.4787 };

/** Where the recovery sheet sits in the tray art, same fractions. */
export const SHEET_SPOT = { left: 0.462, top: 0.615, width: 0.409, height: 0.315 };

const sheetSpotStyle: CSSProperties = {
  left: `${SHEET_SPOT.left * 100}%`,
  top: `${SHEET_SPOT.top * 100}%`,
  width: `${SHEET_SPOT.width * 100}%`,
  height: `${SHEET_SPOT.height * 100}%`,
};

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
  /** Words already handwritten on the tray's sheet (Common mistakes: a scam box). */
  sheetWords?: readonly string[];
  /** Drawn over the open tray, sized to the art (Common mistakes: clickable items). */
  overlay?: ReactNode;
};

/** Where the sheet's 12 ruled lines sit, as fractions of the sheet's height (first line, then spacing). */
const SHEET_LINE_TOP = 0.198;
const SHEET_LINE_STEP = 0.0661;

function UnboxScene({ open, onOpen, locked, sheetWords, overlay }: UnboxSceneProps) {
  const { t } = useI18n();
  const u = t.lesson1.box;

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
          {sheetWords && (
            <span className="unbox-sheet-words" style={sheetSpotStyle} aria-hidden="true">
              {sheetWords.map((word, i) => (
                <span key={i} lang="en" style={{ top: `${(SHEET_LINE_TOP + i * SHEET_LINE_STEP) * 100}%` }}>
                  {word}
                </span>
              ))}
            </span>
          )}
          <img className="unbox-layer unbox-lid" src={lidImage} alt="" draggable={false} />
          {open && overlay}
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

export default UnboxScene;
