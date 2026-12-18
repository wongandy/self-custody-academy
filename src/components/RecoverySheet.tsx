// The recovery sheet: the blank sheet that comes in Lesson 1's box, where the learner writes
// their 12 words. Lesson 1 copies the words onto it; Lessons 1 and 5 open it from the sheet
// button below Andy's portrait. It sits beside the device; on phones, when opened from the
// button, it shows in Andy's bubble instead (CSS), which then points at that button.
import { forwardRef, useLayoutEffect, useRef, type ReactNode, type RefObject } from 'react';

/** A tiny drawing of the recovery sheet, for the button and chip that open it. */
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
 * The recovery sheet: one column of 12 numbered lines, as on the sheet in the box. The first
 * `written` words are handwritten in; while `inking` (the words are being copied), the newest
 * one inks in.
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

/**
 * What the sheet beside the device is doing: words being copied onto it ('copy'), going back
 * into its button ('tuck'), or opened from that button ('open').
 */
export type SheetMode = 'copy' | 'tuck' | 'open' | null;

/** The device (`children`) in a row with the recovery sheet beside it. */
export function SheetRow({
  rowRef,
  sheetMode,
  sheet,
  children,
}: {
  rowRef: RefObject<HTMLDivElement>;
  sheetMode: SheetMode;
  sheet: ReactNode;
  children: ReactNode;
}) {
  return (
    <div ref={rowRef} className={`hw-copy-row${sheetMode ? ` has-sheet sheet-${sheetMode}` : ''}`}>
      {children}
      {sheet}
    </div>
  );
}

/**
 * When the sheet comes or goes, the device in the row slides (and on phones, while copying,
 * shrinks) to make room, animated from where it was (FLIP). Positions are kept relative to
 * the device area (`.fit-slot`), which doesn't move: the row itself re-centres in it.
 */
export function useSheetRowShift(rowRef: RefObject<HTMLDivElement>, hasSheet: boolean) {
  const place = useRef<{ x: number; y: number; w: number } | null>(null);
  const placedWith = useRef(hasSheet);

  const measure = () => {
    const row = rowRef.current;
    const parent = row?.closest<HTMLElement>('.fit-slot') ?? row?.parentElement;
    const stage = row?.querySelector<HTMLElement>('.hw-wallet-stage');
    if (!row || !parent || !stage) return null;
    // Phones shrink the device beside the sheet with `scale`, which needs its natural size
    // to take back the space it no longer fills.
    row.style.setProperty('--stage-w', `${stage.offsetWidth}px`);
    row.style.setProperty('--stage-h', `${stage.offsetHeight}px`);
    const parentRect = parent.getBoundingClientRect();
    const rect = stage.getBoundingClientRect();
    return { stage, parent, x: rect.left - parentRect.left, y: rect.top - parentRect.top, w: rect.width };
  };

  // Keep the device's resting place up to date (the page can shift after it arrives), but
  // not while it, or anything around it, is mid-animation.
  useLayoutEffect(() => {
    if (placedWith.current !== hasSheet) return;
    const m = measure();
    if (!m) {
      place.current = null;
      return;
    }
    const moving = m.parent
      .getAnimations({ subtree: true })
      .some((a) => a.playState === 'running' && a.effect instanceof KeyframeEffect && a.effect.target?.contains(m.stage));
    if (!moving) place.current = { x: m.x, y: m.y, w: m.w };
  });

  useLayoutEffect(() => {
    if (placedWith.current === hasSheet) return;
    placedWith.current = hasSheet;
    const m = measure();
    const before = place.current;
    place.current = m && { x: m.x, y: m.y, w: m.w };
    if (!m || !before || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (Math.abs(before.x - m.x) < 1 && Math.abs(before.y - m.y) < 1 && Math.abs(before.w - m.w) < 1) return;
    const k = m.w / m.stage.offsetWidth || 1;
    m.stage.animate(
      [
        {
          transformOrigin: 'top left',
          transform: `translate(${(before.x - m.x) / k}px, ${(before.y - m.y) / k}px) scale(${before.w / m.w})`,
        },
        { transformOrigin: 'top left', transform: 'none' },
      ],
      { duration: 550, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
    );
  }, [hasSheet]);
}

/**
 * Phones: with the sheet opened in Andy's bubble, the bubble is the sheet button's popover,
 * so its tail points at that button instead of at Andy (CSS reads --tail-top).
 */
export function useSheetTail(
  bubbleRef: RefObject<HTMLElement>,
  buttonRef: RefObject<HTMLElement>,
  open: boolean,
) {
  useLayoutEffect(() => {
    const bubble = bubbleRef.current;
    const button = buttonRef.current;
    if (!bubble) return;
    if (!open || !button) {
      bubble.style.removeProperty('--tail-top');
      return;
    }
    const b = bubble.getBoundingClientRect();
    const r = button.getBoundingClientRect();
    bubble.style.setProperty('--tail-top', `${Math.round(r.top + r.height / 2 - b.top - 6)}px`);
  }, [bubbleRef, buttonRef, open]);
}
