import { useCallback, useEffect, useLayoutEffect, useRef, useState, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent } from 'react';
import { ChevronRight } from 'lucide-react';
import { SheetIcon } from '@/components/RecoverySheet';
import andyPortrait from '@/components/Andy.webp';
import roomWide from '@/components/backup-room.webp';
import roomTall from '@/components/backup-room-portrait.webp';
import en, { type Dictionary } from '@/locales/en';
import { fmt, renderWithIcon, useI18n, withIconMark } from '@/lib/i18n';
import { useTypewriter } from '@/lib/useTypewriter';
import { useFitScale } from '@/lib/useFitScale';
import { useMediaQuery } from '@/lib/useMediaQuery';
import { KnowledgeCheckCard, KnowledgeCheckKicker, useKnowledgeCheck, type KnowledgeQuestion } from '@/components/KnowledgeCheck';
import MentorDots, { dotRunFor } from '@/components/MentorDots';

// Lesson 2 — Store your recovery phrase. No device: after a short intro, Andy shows
// a room, and the learner puts their recovery sheet (the button under his
// portrait, as in Lesson 5) somewhere: drag it onto a spot, or tap the spot. Andy
// reacts to each spot; the paper springs back from every spot but the safe, where
// it stays and Continue unlocks.
// Wording lives in the dictionary (`lesson2`); verdicts and the answer key live here.

type Copy = Dictionary['lesson2'];
type Beat = {
  scene: 'spots' | null;
  task?: 'spots';
  line?: (l: Copy) => string;
};

// Andy reads `intro` alone in the spotlight; the room slides in after it.
const SPOTLIGHT_BEATS = en.lesson2.intro.length;

const BEATS: Beat[] = [
  ...en.lesson2.intro.map((_, i): Beat => ({ scene: null, line: (l) => l.intro[i] })),
  { scene: 'spots', task: 'spots' },
];

type SpotId = 'backpack' | 'fridge' | 'book' | 'safe' | 'relative';
type Verdict = 'risky' | 'okay' | 'good';
const SPOTS: { id: SpotId; verdict: Verdict }[] = [
  { id: 'relative', verdict: 'risky' },
  { id: 'backpack', verdict: 'risky' },
  { id: 'book', verdict: 'okay' },
  { id: 'fridge', verdict: 'risky' },
  { id: 'safe', verdict: 'good' },
];
// The one spot that keeps the paper.
const KEEPER: SpotId = 'safe';

type Marker = { x: number; y: number; above?: boolean };
type Room = { src: string; width: number; height: number; markers: Record<SpotId, Marker> };
// Phones get a portrait drawing of the same room, so it fills the tall screen.
// Marker positions are % of each picture, on its object; `above` puts the label
// over the marker instead of under it.
const ROOM_WIDE: Room = {
  src: roomWide,
  width: 1376,
  height: 768,
  markers: {
    relative: { x: 19.5, y: 27, above: true },
    backpack: { x: 42, y: 46 },
    book: { x: 60, y: 37, above: true },
    fridge: { x: 83.5, y: 49 },
    safe: { x: 27.7, y: 78 },
  },
};
const ROOM_TALL: Room = {
  src: roomTall,
  width: 1024,
  height: 1365,
  markers: {
    relative: { x: 28.5, y: 20, above: true },
    backpack: { x: 21.7, y: 57 },
    book: { x: 75.6, y: 26, above: true },
    fridge: { x: 76.6, y: 65 },
    safe: { x: 39.5, y: 86 },
  },
};
const PHONE_QUERY = '(max-width: 600px)';

// Answer key for the check-in; the wording is `lesson2.questions`.
const KNOWLEDGE_QUESTIONS: KnowledgeQuestion[] = [
  { optionIds: ['trust', 'fire', 'far'], correctId: 'trust' },
];

// The paper's flight between Andy and a spot.
const FLY_MS = 380;
// A press that moves less than this is a tap, not a drag.
const DRAG_THRESHOLD = 6;
// The one-time "I can move" lift of the paper (matches bk-paper-hint in index.css).
const PAPER_HINT_MS = 1300;
// How far outside a spot's marker and label a drop still counts as on it.
const DROP_SLOP = 14;

const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

type Point = { x: number; y: number };
// The paper while it's off its button: following a drag, or flying (`fly`) to a point.
type Ghost = Point & { fly: boolean };

type BackupScenarioProps = {
  onComplete: () => void;
};

export default function BackupScenario({ onComplete }: BackupScenarioProps) {
  const { t } = useI18n();
  const l = t.lesson2;

  const [beatIndex, setBeatIndex] = useState(0);
  const beat = BEATS[beatIndex];
  const spotlight = beatIndex < SPOTLIGHT_BEATS;

  const [explored, setExplored] = useState<SpotId[]>([]);
  const [lastSpot, setLastSpot] = useState<SpotId | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [placed, setPlaced] = useState(false);
  const [ghost, setGhost] = useState<Ghost | null>(null);
  const [hoverSpot, setHoverSpot] = useState<SpotId | null>(null);
  const busy = useRef(false);
  const drag = useRef<{ start: Point; moved: boolean } | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const paperRef = useRef<HTMLButtonElement>(null);
  const spotEls = useRef<Partial<Record<SpotId, HTMLButtonElement | null>>>({});

  const check = useKnowledgeCheck(KNOWLEDGE_QUESTIONS, l, onComplete);

  const solved = beat.task === 'spots' ? placed : true;

  let mentorMessage: string;
  let bubbleKey: string;
  if (check.active) {
    mentorMessage = check.mentorLine;
    bubbleKey = check.mentorKey;
  } else if (beat.task === 'spots') {
    mentorMessage = withIconMark(lastSpot ? l.spots.reactions[lastSpot] : l.spots.intro);
    bubbleKey = `spots-${lastSpot}-${attempt}`;
  } else {
    mentorMessage = beat.line?.(l) ?? '';
    bubbleKey = `beat-${beatIndex}`;
  }
  const renderMentorText = (text: string) =>
    renderWithIcon(
      text,
      <span className="mentor-copy-button-indicator paper" aria-hidden="true">
        <SheetIcon className="sheet-icon-chip" />
      </span>,
    );

  const { displayed, done, skip } = useTypewriter(mentorMessage, 6, bubbleKey);
  const dotRun = dotRunFor(mentorMessage, [l.intro]);
  const canContinue = !check.active && done && solved;

  const portraitRef = useRef<HTMLDivElement>(null);
  const bubbleRef = useRef<HTMLDivElement>(null);
  const stageRef = useFitScale();
  const flipRects = useRef<{ portrait: DOMRect; bubble: DOMRect } | null>(null);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  // Leaving the spotlight: Andy and his bubble glide from the centre to their lesson spot.
  useLayoutEffect(() => {
    if (spotlight || !flipRects.current) return;
    const portrait = portraitRef.current;
    const bubble = bubbleRef.current;
    if (!portrait || !bubble) return;
    const first = flipRects.current;
    flipRects.current = null;
    if (reduceMotion()) return;

    const opts: KeyframeAnimationOptions = { duration: 560, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' };
    const glide = (el: HTMLElement, from: DOMRect) => {
      const to = el.getBoundingClientRect();
      el.style.transformOrigin = 'top left';
      el.animate(
        [
          { transform: `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.width / to.width}, ${from.height / to.height})` },
          { transform: 'translate(0, 0) scale(1, 1)' },
        ],
        opts,
      );
    };
    glide(portrait, first.portrait);
    glide(bubble, first.bubble);
  }, [spotlight]);

  const handleContinue = useCallback(() => {
    if (!done) {
      skip();
      return;
    }
    if (check.active) {
      if (check.answered) check.advance();
      return;
    }
    if (!canContinue) return;
    if (beatIndex === SPOTLIGHT_BEATS - 1 && portraitRef.current && bubbleRef.current) {
      flipRects.current = {
        portrait: portraitRef.current.getBoundingClientRect(),
        bubble: bubbleRef.current.getBoundingClientRect(),
      };
    }
    if (beatIndex >= BEATS.length - 1) {
      check.start();
    } else {
      setBeatIndex(beatIndex + 1);
    }
  }, [done, skip, check, canContinue, beatIndex]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) return;
      if (target?.closest('.bk-spot, .bk-paper-drag')) return;
      if (!canContinue && !check.active && done) return;
      e.preventDefault();
      handleContinue();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  // ── Placing the paper ──

  const centreOf = (el: Element | null | undefined): Point | null => {
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  };
  const paperHome = () => centreOf(paperRef.current);
  const spotTarget = (id: SpotId) => centreOf(spotEls.current[id]?.querySelector('.bk-spot-dot'));

  /** The spot (marker or label) under a point, if any. */
  const spotAt = (p: Point): SpotId | null => {
    for (const { id } of SPOTS) {
      const el = spotEls.current[id];
      if (!el) continue;
      const r = el.getBoundingClientRect();
      if (p.x >= r.left - DROP_SLOP && p.x <= r.right + DROP_SLOP && p.y >= r.top - DROP_SLOP && p.y <= r.bottom + DROP_SLOP) return id;
    }
    return null;
  };

  const later = (fn: () => void, ms: number) => {
    timers.current.push(setTimeout(fn, ms));
  };

  /**
   * Fly the paper from `from` (Andy, or where a drag let go) to a spot; Andy reacts when it lands.
   * The learner checks every spot. Until the last one, the paper springs back to Andy; after the
   * last, it settles in the safe (the best spot) and the lesson can go on.
   */
  const placeAt = (id: SpotId, from: Point | null) => {
    if (busy.current || placed) return;
    const target = spotTarget(id);
    const home = paperHome();
    const start = from ?? home;
    const keeperTarget = spotTarget(KEEPER);
    if (!target || !start || !home || !keeperTarget) return;
    busy.current = true;
    const ms = reduceMotion() ? 0 : FLY_MS;
    const allSeen = SPOTS.every((spot) => spot.id === id || explored.includes(spot.id));
    setGhost({ ...start, fly: false });
    // Two frames so the start position paints before the flight's transition begins.
    requestAnimationFrame(() => requestAnimationFrame(() => setGhost({ ...target, fly: true })));
    later(() => {
      setLastSpot(id);
      setAttempt((n) => n + 1);
      setExplored((list) => (list.includes(id) ? list : [...list, id]));
      const settle = () => {
        setPlaced(true);
        setGhost(null);
        busy.current = false;
      };
      if (allSeen && id === KEEPER) {
        settle();
        return;
      }
      // A beat on the spot, then the paper springs back to Andy, or into the safe once every spot is checked.
      later(() => {
        setGhost({ ...(allSeen ? keeperTarget : home), fly: true });
        later(() => {
          if (allSeen) {
            settle();
            return;
          }
          setGhost(null);
          busy.current = false;
        }, ms);
      }, ms ? 260 : 0);
    }, ms);
  };

  const onPaperDown = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (busy.current || placed || e.button > 0) return;
    draggedClick.current = false;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { start: { x: e.clientX, y: e.clientY }, moved: false };
  };

  const onPaperMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    if (!d) return;
    const p = { x: e.clientX, y: e.clientY };
    if (!d.moved && Math.hypot(p.x - d.start.x, p.y - d.start.y) < DRAG_THRESHOLD) return;
    d.moved = true;
    setGhost({ ...p, fly: false });
    setHoverSpot(spotAt(p));
  };

  const onPaperUp = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    drag.current = null;
    setHoverSpot(null);
    if (!d?.moved) return;
    // The browser still sends a click after a drag; that one isn't a tap.
    draggedClick.current = true;
    const p = { x: e.clientX, y: e.clientY };
    const id = spotAt(p);
    if (id) {
      placeAt(id, p);
      return;
    }
    // Dropped on nothing: back to Andy.
    const home = paperHome();
    if (!home) {
      setGhost(null);
      return;
    }
    busy.current = true;
    setGhost({ ...home, fly: true });
    later(() => {
      setGhost(null);
      busy.current = false;
    }, reduceMotion() ? 0 : FLY_MS);
  };

  const onPaperCancel = () => {
    drag.current = null;
    setHoverSpot(null);
    if (!busy.current) setGhost(null);
  };

  const showPaper = beat.task === 'spots' && !check.active && !placed;

  // Once Andy has asked for the paper, it lifts toward the room and settles back, once,
  // to show it can be moved. Lessons 1 and 5 keep their paper still: there it's only tapped.
  const [hinting, setHinting] = useState(false);
  const hinted = useRef(false);
  // `displayed` (not `done`): for one render after the room appears, `done` still
  // belongs to Andy's previous line.
  const askingForPaper = showPaper && lastSpot === null && done && displayed === mentorMessage;
  useEffect(() => {
    if (!askingForPaper || hinted.current || reduceMotion()) return;
    hinted.current = true;
    const start = setTimeout(() => setHinting(true), 350);
    const stop = setTimeout(() => setHinting(false), 350 + PAPER_HINT_MS);
    return () => {
      clearTimeout(start);
      clearTimeout(stop);
    };
  }, [askingForPaper]);

  // A tap on the paper (not a drag) replays that lift, and the spots swell once
  // while it's up: "move me over there". So the tap isn't wasted.
  const [nudging, setNudging] = useState(false);
  const draggedClick = useRef(false);
  const nudgeRun = useRef(0);
  const nudge = () => {
    if (busy.current || placed) return;
    const run = ++nudgeRun.current;
    setHinting(false);
    setNudging(false);
    // Two frames so the classes come off and the animations restart.
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        if (run !== nudgeRun.current) return;
        if (!reduceMotion()) setHinting(true);
        setNudging(true);
        later(() => {
          if (run !== nudgeRun.current) return;
          setHinting(false);
          setNudging(false);
        }, PAPER_HINT_MS);
      }),
    );
  };
  const onPaperClick = (e: ReactMouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (draggedClick.current) {
      draggedClick.current = false;
      return;
    }
    nudge();
  };

  return (
    <main className={`scenario-page scenario-page-fit lesson-fit backup-page ${spotlight ? 'scenario-page-spotlight' : ''} ${check.active ? 'knowledge-check-scene' : ''}`}>
      <div className={`scenario-mentor-layout ${spotlight ? 'spotlight' : ''} ${check.active ? 'knowledge-check-layout' : ''}`}>
        {check.active && <KnowledgeCheckKicker />}
        {!spotlight && !check.active && beat.scene && (
          <div ref={stageRef} className="backup-stage fit-slot">
            <div className="backup-stage-inner">
              <SpotsScene
                l={l}
                explored={explored}
                current={lastSpot}
                hover={hoverSpot}
                placed={placed}
                nudging={nudging}
                onPick={(id) => placeAt(id, null)}
                spotRef={(id, el) => {
                  spotEls.current[id] = el;
                }}
              />
            </div>
          </div>
        )}

        <div className="mentor-row">
          <div ref={portraitRef} className="mentor-portrait" aria-label={fmt(t.common.mentorAria, { name: 'Andy' })} role="img">
            <div className="mentor-portrait-glow" />
            <div className="mentor-portrait-ring">
              <img className="mentor-portrait-image" src={andyPortrait} alt={fmt(t.common.mentorAria, { name: 'Andy' })} />
            </div>
            <div className="mentor-portrait-badge">Andy</div>
            {showPaper && (
              <button
                ref={paperRef}
                className={`paper-reveal-btn paper-reveal-pop bk-paper-drag ${ghost ? 'is-away' : 'paper-reveal-pulse'} ${hinting && !ghost ? 'is-hinting' : ''}`}
                type="button"
                onPointerDown={onPaperDown}
                onPointerMove={onPaperMove}
                onPointerUp={onPaperUp}
                onPointerCancel={onPaperCancel}
                onClick={onPaperClick}
                aria-label={l.spots.paperAria}
                title={l.spots.paperAria}
              >
                <SheetIcon />
              </button>
            )}
          </div>
          <div ref={bubbleRef} className={`mentor-bubble ${canContinue ? 'is-ready' : ''}${dotRun ? ' has-dots' : ''}`} onClick={handleContinue}>
            <MentorDots run={dotRun} />
            <div className="mentor-bubble-content" key={bubbleKey}>
              <span className="mentor-bubble-name">Andy</span>
              <div className="mentor-bubble-text-wrap">
                <p className="mentor-bubble-text-ghost">{renderMentorText(mentorMessage)}</p>
                <p className="mentor-bubble-text">
                  {renderMentorText(displayed)}
                  {!done && <span className="typewriter-cursor" />}
                </p>
              </div>
            </div>
            <button
              className={`bubble-next ${canContinue ? 'ready' : ''}`}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleContinue();
              }}
              disabled={!canContinue}
              aria-label={t.common.continue}
            >
              <ChevronRight size={18} strokeWidth={2.5} />
            </button>
          </div>
        </div>
        {check.active && <KnowledgeCheckCard check={check} ready={done} />}
      </div>
      {ghost && (
        <div
          className={`bk-paper-ghost ${ghost.fly ? 'is-flying' : ''}`}
          style={{ left: ghost.x, top: ghost.y, transitionDuration: ghost.fly ? `${reduceMotion() ? 0 : FLY_MS}ms` : '0ms' }}
          aria-hidden="true"
        >
          <SheetIcon className="sheet-icon-big" />
        </div>
      )}
    </main>
  );
}

/* ── Scene ── */

function SpotsScene({
  l,
  explored,
  current,
  hover,
  placed,
  nudging,
  onPick,
  spotRef,
}: {
  l: Copy;
  explored: SpotId[];
  current: SpotId | null;
  hover: SpotId | null;
  placed: boolean;
  nudging: boolean;
  onPick: (id: SpotId) => void;
  spotRef: (id: SpotId, el: HTMLButtonElement | null) => void;
}) {
  const room = useMediaQuery(PHONE_QUERY) ? ROOM_TALL : ROOM_WIDE;
  const keeper = room.markers[KEEPER];
  return (
    <div className={`bk-card bk-room ${nudging ? 'is-nudging' : ''}`}>
      <div className="bk-canvas bk-room-canvas" role="group" aria-label={l.spots.roomAria}>
        <img className="bk-room-img" src={room.src} alt="" width={room.width} height={room.height} draggable={false} />
        {SPOTS.map((spot) => {
          const seen = explored.includes(spot.id);
          const marker = room.markers[spot.id];
          return (
            <button
              key={spot.id}
              ref={(el) => spotRef(spot.id, el)}
              type="button"
              className={`bk-spot ${marker.above ? 'is-above' : ''} ${seen ? `is-seen is-${spot.verdict}` : ''} ${current === spot.id ? 'is-current' : ''} ${hover === spot.id ? 'is-hover' : ''}`}
              style={{ left: `${marker.x}%`, top: `${marker.y}%` }}
              onClick={() => onPick(spot.id)}
              disabled={placed}
              aria-pressed={current === spot.id}
            >
              <span className="bk-spot-dot" aria-hidden="true" />
              <span className="bk-spot-label">
                {l.spots.names[spot.id]}
                {seen && <em className="bk-spot-verdict">{l.spots.verdicts[spot.verdict]}</em>}
              </span>
            </button>
          );
        })}
        {placed && (
          <span className="bk-paper-placed" style={{ left: `${keeper.x}%`, top: `${keeper.y}%` }} aria-hidden="true">
            <SheetIcon className="sheet-icon-big" />
          </span>
        )}
      </div>
    </div>
  );
}
