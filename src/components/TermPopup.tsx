import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { useI18n, withIconMark } from '@/lib/i18n';

// Tappable jargon inside a mentor line. Tapping the word opens a short explanation:
// a small card under the word on wider screens, a bottom sheet on phones.
// The lesson doesn't advance: the mentor bubble's own click handler never sees the tap.

export type Term = { title: string; body: readonly string[] };

const SHEET_QUERY = '(max-width: 639px)';
const CARD_WIDTH = 320;
const EDGE = 12;

function TermButton({ label, term }: { label: string; term: Term }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [isSheet, setIsSheet] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const titleId = useId();

  const close = useCallback(() => {
    setOpen(false);
    buttonRef.current?.focus();
  }, []);

  // Place the card under the word, kept inside the window; flip above if there's no room below.
  const place = useCallback(() => {
    const button = buttonRef.current;
    if (!button) return;
    const rect = button.getBoundingClientRect();
    // Open below (or above) the whole speech bubble, not just the word, so the card never
    // covers the rest of the mentor's line or the continue arrow.
    const bubble = button.closest('.mentor-bubble')?.getBoundingClientRect() ?? rect;
    const width = Math.min(CARD_WIDTH, window.innerWidth - EDGE * 2);
    const left = Math.min(Math.max(EDGE, rect.left + rect.width / 2 - width / 2), window.innerWidth - width - EDGE);
    const cardHeight = dialogRef.current?.offsetHeight ?? 200;
    const below = bubble.bottom + 10;
    const top = below + cardHeight > window.innerHeight - EDGE ? Math.max(EDGE, bubble.top - 10 - cardHeight) : below;
    setPos({ top, left });
  }, []);

  useLayoutEffect(() => {
    if (!open || isSheet) {
      setPos(null);
      return;
    }
    place();
  }, [open, isSheet, place]);

  // Move focus in once the popup is actually visible (the card stays hidden until placed).
  const visible = open && (isSheet || pos !== null);
  useEffect(() => {
    if (visible) dialogRef.current?.focus();
  }, [visible]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        close();
      }
    };
    const onPointer = (e: PointerEvent) => {
      const target = e.target as Node;
      if (dialogRef.current?.contains(target) || buttonRef.current?.contains(target)) return;
      close();
    };
    const onMove = () => {
      if (!window.matchMedia(SHEET_QUERY).matches) place();
    };
    window.addEventListener('keydown', onKey, true);
    document.addEventListener('pointerdown', onPointer, true);
    window.addEventListener('resize', onMove);
    window.addEventListener('scroll', onMove, true);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      document.removeEventListener('pointerdown', onPointer, true);
      window.removeEventListener('resize', onMove);
      window.removeEventListener('scroll', onMove, true);
    };
  }, [open, close, place]);

  const popup = open
    ? createPortal(
        <>
          {isSheet && <div className="term-backdrop" aria-hidden="true" />}
          <div
            ref={dialogRef}
            className={isSheet ? 'term-sheet' : 'term-card'}
            style={
              isSheet
                ? undefined
                : // Width is set before the first placement so the height measured for flipping is real.
                  { top: pos?.top ?? 0, left: pos?.left ?? 0, width: Math.min(CARD_WIDTH, window.innerWidth - EDGE * 2), visibility: pos ? undefined : 'hidden' }
            }
            role="dialog"
            aria-modal={isSheet}
            aria-labelledby={titleId}
            tabIndex={-1}
            onClick={(e) => e.stopPropagation()}
          >
            {isSheet && <span className="term-sheet-handle" aria-hidden="true" />}
            <div className="term-popup-head">
              <h2 id={titleId} className="term-popup-title">{term.title}</h2>
              <button type="button" className="term-popup-close" onClick={close} aria-label={t.terms.close}>
                <X size={16} strokeWidth={2.4} />
              </button>
            </div>
            {term.body.map((line) => (
              <p key={line} className="term-popup-text">{line}</p>
            ))}
            {isSheet && (
              <button type="button" className="term-popup-done" onClick={close}>
                {t.terms.gotIt}
              </button>
            )}
          </div>
        </>,
        // Inside .app-shell, which defines the theme colour variables; body doesn't.
        document.querySelector('.app-shell') ?? document.body,
      )
    : null;

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        className={`term-button ${open ? 'is-open' : ''}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={(e) => {
          // The mentor bubble advances the lesson on click; keep the tap to ourselves.
          e.stopPropagation();
          // Card or sheet is decided at tap time, so the popup never swaps form after opening.
          if (!open) setIsSheet(window.matchMedia(SHEET_QUERY).matches);
          setOpen((v) => !v);
        }}
      >
        {label}
      </button>
      {popup}
    </>
  );
}

export type LineTerm = Term & { phrase: string };

/**
 * The term attached to the mentor line being shown, if any. Lines are matched as written in
 * the dictionary or with their `{icon}` mark swapped in, since lessons show either form.
 */
export function termForLine(message: string, pairs: ReadonlyArray<readonly [string, LineTerm]>): LineTerm | null {
  for (const [line, term] of pairs) {
    if (message === line || message === withIconMark(line)) return term;
  }
  return null;
}

/**
 * Split `text` on the first `phrase` and make that phrase a tappable term. The text either
 * side goes through `renderRest` (e.g. a lesson's icon renderer). Returns the rendered text
 * unchanged if the phrase is absent.
 */
export function withTerm(
  text: string,
  phrase: string,
  term: Term,
  renderRest: (part: string) => ReactNode = (part) => part,
): ReactNode {
  const index = text.indexOf(phrase);
  if (index === -1) return renderRest(text);
  return (
    <>
      {renderRest(text.slice(0, index))}
      <TermButton label={phrase} term={term} />
      {renderRest(text.slice(index + phrase.length))}
    </>
  );
}
