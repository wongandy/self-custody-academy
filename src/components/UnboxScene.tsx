// TEST (/lesson1-test): Lesson 1 opens with the hardware wallet ("Bastion") still in its
// sealed retail box, seen from above. Clicking it tears the seal and lifts the lid off
// toward the viewer, showing the tray: the device, a USB cable and one blank recovery
// sheet, so Andy can point out the scam check (words already on the sheet, or a device
// already set up).
//
// The art is one illustration (closed box and open tray side by side) cut into two
// same-size layers by D:\sca-testing\box\cut3.js: the lid sits exactly over the tray.
//
// When Andy moves on to the power button, the live device takes off from the tray:
// Lesson 1 measures `.unbox-device-spot` (the device's place in the tray art) and flies
// the real device from there to its normal place, while UnboxGhost, a copy of the open
// tray with the device's slot now empty, fades out where the box was.
import type { CSSProperties } from 'react';
import { useI18n } from '@/lib/i18n';
import lidImage from '@/components/unbox-lid.webp';
import trayImage from '@/components/unbox-tray.webp';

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
      <div className={`unbox-scene${open ? ' is-open' : ''}${!open && !locked ? ' is-ready' : ''}`}>
        <img
          className="unbox-layer unbox-tray"
          src={trayImage}
          alt={open ? u.trayAlt : ''}
          aria-hidden={!open}
          draggable={false}
        />
        <span className="unbox-device-spot" aria-hidden="true" />
        <img className="unbox-layer unbox-lid" src={lidImage} alt="" draggable={false} />
        <span className="unbox-seal" aria-hidden="true">
          <span className="unbox-seal-half left" />
          <span className="unbox-seal-half right" />
        </span>
        {!open && (
          <button type="button" className="unbox-hit" onClick={onOpen} disabled={locked} aria-label={u.boxAria} />
        )}
        <div className="hw-device-label unbox-caption">{u.boxCaption}</div>
      </div>
    </div>
  );
}

/** The open tray left behind as the device flies out: its slot shows empty, and it fades away. */
export function UnboxGhost({ style, onDone }: { style: CSSProperties; onDone: () => void }) {
  return (
    <div className="unbox-ghost" style={style} aria-hidden="true" onAnimationEnd={onDone}>
      <img className="unbox-layer unbox-tray" src={trayImage} alt="" draggable={false} />
      <span className="unbox-device-spot unbox-empty-slot" />
    </div>
  );
}

export default UnboxScene;
