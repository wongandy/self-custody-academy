import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type MouseEvent } from 'react';
import {
  Check,
  ChevronRight,
  Cloud,
  Eye,
  Flame,
  Hourglass,
  House,
  Minus,
  Package,
  Plus,
  SearchX,
  ShieldCheck,
  Trash2,
  VenetianMask,
  type LucideIcon,
} from 'lucide-react';
import andyPortrait from '@/components/Andy.webp';
import roomImage from '@/components/backup-room.webp';
import en, { type Dictionary } from '@/locales/en';
import { fmt, useI18n } from '@/lib/i18n';
import { useTypewriter } from '@/lib/useTypewriter';
import { useFitScale } from '@/lib/useFitScale';
import { useContinueNudge } from '@/lib/useContinueNudge';
import { BIP39_WORDLIST } from '@/lib/bip39';
import { KnowledgeCheckCard, KnowledgeCheckKicker, useKnowledgeCheck, type KnowledgeQuestion } from '@/components/KnowledgeCheck';

// Lesson 7 — Store your recovery phrase safely. The first lesson with no device:
// Andy walks the learner through a run of small scenes (`BEATS`). Some beats are
// tasks (pick an answer, sort cards, explore a room, stamp words) and Continue
// unlocks once the task is solved; the rest just wait for Continue.
// Wording lives in the dictionary (`lesson7`); answer keys live here.

type Copy = Dictionary['lesson7'];
type Scene = 'opener' | 'sort' | 'spots' | 'metal' | 'stamp' | 'copies';
type Task = 'opener' | 'sort' | 'spots' | 'stamp';
type MetalStage = 'ready' | 'fire' | 'flood';
type Beat = {
  scene: Scene | null;
  task?: Task;
  line?: (l: Copy) => string;
  metal?: MetalStage;
  copies?: number;
};

// Andy reads `intro` alone in the spotlight; the first scene slides in after it.
const SPOTLIGHT_BEATS = en.lesson7.intro.length;

const BEATS: Beat[] = [
  ...en.lesson7.intro.map((_, i): Beat => ({ scene: null, line: (l) => l.intro[i] })),
  { scene: 'opener', task: 'opener' },
  { scene: 'opener', line: (l) => l.opener.after },
  { scene: 'sort', task: 'sort' },
  { scene: 'sort', line: (l) => l.sort.done },
  { scene: 'spots', task: 'spots' },
  { scene: 'spots', line: (l) => l.spots.done },
  { scene: 'metal', metal: 'ready', line: (l) => l.metal.intro },
  { scene: 'metal', metal: 'fire', line: (l) => l.metal.fire },
  { scene: 'metal', metal: 'flood', line: (l) => l.metal.flood },
  { scene: 'stamp', task: 'stamp' },
  ...en.lesson7.copies.lines.map((_, i): Beat => ({ scene: 'copies', copies: i, line: (l) => l.copies.lines[i] })),
];

type Bin = 'loss' | 'theft';
// One per `sort.cards` entry, in the same order.
const SORT_KEY: { bin: Bin; icon: LucideIcon }[] = [
  { bin: 'loss', icon: Flame },
  { bin: 'theft', icon: Eye },
  { bin: 'loss', icon: Trash2 },
  { bin: 'theft', icon: Cloud },
  { bin: 'loss', icon: Hourglass },
  { bin: 'loss', icon: Package },
];
const BIN_ICONS: Record<Bin, LucideIcon> = { loss: SearchX, theft: VenetianMask };

type SpotId = 'drawer' | 'fridge' | 'book' | 'safe' | 'relative';
type Verdict = 'risky' | 'okay' | 'good';
// Positions are % of the room picture (backup-room.webp, 1376 × 768): each marker sits on
// its object. `above` puts the label over the marker instead of under it.
const SPOTS: { id: SpotId; verdict: Verdict; x: number; y: number; above?: boolean }[] = [
  { id: 'relative', verdict: 'good', x: 18.5, y: 28 },
  { id: 'book', verdict: 'okay', x: 55, y: 37 },
  { id: 'fridge', verdict: 'risky', x: 83.6, y: 50 },
  { id: 'drawer', verdict: 'risky', x: 22.2, y: 67 },
  { id: 'safe', verdict: 'good', x: 65.5, y: 80.5 },
];
const SPOTS_TO_CONTINUE = 2;

const STAMP_COUNT = 3;
const STAMP_LETTERS = 4;

// Answer key for the check-in; the wording is `lesson7.questions`, in this order.
const KNOWLEDGE_QUESTIONS: KnowledgeQuestion[] = [
  { optionIds: ['no', 'yes', 'strong'], correctId: 'no' },
  { optionIds: ['device', 'safe', 'relative'], correctId: 'device' },
  { optionIds: ['no', 'yes'], correctId: 'no' },
];

/** Three different practice words, long enough that "first 4 letters" means something. */
function pickPracticeWords(): string[] {
  const pool = BIP39_WORDLIST.filter((w) => w.length >= 6);
  const picked = new Set<string>();
  while (picked.size < STAMP_COUNT) picked.add(pool[Math.floor(Math.random() * pool.length)]);
  return [...picked];
}

const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

type BackupScenarioProps = {
  onComplete: () => void;
};

export default function BackupScenario({ onComplete }: BackupScenarioProps) {
  const { t } = useI18n();
  const l = t.lesson7;

  const [beatIndex, setBeatIndex] = useState(0);
  const beat = BEATS[beatIndex];
  const spotlight = beatIndex < SPOTLIGHT_BEATS;

  // Opener
  const [openerAnswer, setOpenerAnswer] = useState<'gone' | 'phrase' | null>(null);
  const [openerAttempt, setOpenerAttempt] = useState(0);
  // Sort
  const [sortIndex, setSortIndex] = useState(0);
  const [sortFeedback, setSortFeedback] = useState<'intro' | 'wrong' | 'why'>('intro');
  const [sortAttempt, setSortAttempt] = useState(0);
  // Spots
  const [explored, setExplored] = useState<SpotId[]>([]);
  const [lastSpot, setLastSpot] = useState<SpotId | null>(null);
  // Stamp
  const [stampWords] = useState(pickPracticeWords);
  const [stampIndex, setStampIndex] = useState(0);
  const [stampValue, setStampValue] = useState('');
  const [stampWrong, setStampWrong] = useState(false);
  const [stampAttempt, setStampAttempt] = useState(0);

  const check = useKnowledgeCheck(KNOWLEDGE_QUESTIONS, l, onComplete);

  const solved =
    beat.task === 'opener' ? openerAnswer === 'phrase'
      : beat.task === 'sort' ? sortIndex >= SORT_KEY.length
        : beat.task === 'spots' ? explored.length >= SPOTS_TO_CONTINUE
          : beat.task === 'stamp' ? stampIndex >= STAMP_COUNT
            : true;

  let mentorMessage: string;
  let bubbleKey: string;
  if (check.active) {
    mentorMessage = check.mentorLine;
    bubbleKey = check.mentorKey;
  } else if (beat.task === 'opener') {
    mentorMessage = openerAnswer === null ? l.opener.ask : openerAnswer === 'gone' ? l.opener.wrong : l.opener.right;
    bubbleKey = `opener-${openerAnswer}-${openerAttempt}`;
  } else if (beat.task === 'sort') {
    mentorMessage = sortFeedback === 'wrong'
      ? l.sort.wrong
      : sortFeedback === 'why'
        ? l.sort.cards[sortIndex - 1].why
        : l.sort.intro;
    bubbleKey = `sort-${sortIndex}-${sortFeedback}-${sortAttempt}`;
  } else if (beat.task === 'spots') {
    mentorMessage = lastSpot ? l.spots.reactions[lastSpot] : l.spots.intro;
    bubbleKey = `spots-${lastSpot}-${explored.length}`;
  } else if (beat.task === 'stamp') {
    mentorMessage = stampIndex >= STAMP_COUNT
      ? l.metal.stampDone
      : stampWrong
        ? fmt(l.metal.stampWrong, { word: stampWords[stampIndex] })
        : l.metal.stampIntro;
    bubbleKey = stampIndex >= STAMP_COUNT ? 'stamp-done' : stampWrong ? `stamp-wrong-${stampAttempt}` : 'stamp-intro';
  } else {
    mentorMessage = beat.line?.(l) ?? '';
    bubbleKey = `beat-${beatIndex}`;
  }

  const { displayed, done, skip } = useTypewriter(mentorMessage, 6, bubbleKey);
  const { continueRef, pointToContinue } = useContinueNudge();
  const canContinue = !check.active && done && solved;

  const portraitRef = useRef<HTMLDivElement>(null);
  const bubbleRef = useRef<HTMLDivElement>(null);
  const stageRef = useFitScale();
  const flipRects = useRef<{ portrait: DOMRect; bubble: DOMRect } | null>(null);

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
      if (e.key !== 'Enter') return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) return;
      if (!canContinue && !check.active && done) return;
      e.preventDefault();
      handleContinue();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  // ── Task handlers ──

  const pickOpener = (id: 'gone' | 'phrase') => {
    if (openerAnswer === 'phrase') return;
    setOpenerAnswer(id);
    if (id === 'gone') setOpenerAttempt((n) => n + 1);
  };

  const sortInto = (bin: Bin) => {
    if (sortIndex >= SORT_KEY.length) return;
    if (SORT_KEY[sortIndex].bin === bin) {
      setSortIndex(sortIndex + 1);
      setSortFeedback('why');
    } else {
      setSortFeedback('wrong');
      setSortAttempt((n) => n + 1);
    }
  };

  const exploreSpot = (id: SpotId) => {
    setLastSpot(id);
    setExplored((list) => (list.includes(id) ? list : [...list, id]));
  };

  const typeStamp = (raw: string) => {
    if (stampIndex >= STAMP_COUNT) return;
    const value = raw.toLowerCase().replace(/[^a-z]/g, '').slice(0, STAMP_LETTERS);
    const target = stampWords[stampIndex].slice(0, STAMP_LETTERS);
    if (value.length < STAMP_LETTERS) {
      setStampValue(value);
      return;
    }
    setStampValue('');
    if (value === target) {
      setStampIndex(stampIndex + 1);
      setStampWrong(false);
    } else {
      setStampWrong(true);
      setStampAttempt((n) => n + 1);
    }
  };

  // While Andy waits on Continue the scene is idle: a press on it points at Continue.
  // The room stays explorable once solved, so it never goes idle.
  const sceneIdle = canContinue && beat.task !== 'spots';
  const handleSceneClick = (e: MouseEvent) => {
    if (sceneIdle) pointToContinue(e);
  };

  const sceneKey = beat.scene === 'metal' ? `metal-${beat.metal}` : beat.scene;

  return (
    <main className={`scenario-page scenario-page-fit lesson-fit backup-page ${spotlight ? 'scenario-page-spotlight' : ''} ${check.active ? 'knowledge-check-scene' : ''}`}>
      <div className={`scenario-mentor-layout ${spotlight ? 'spotlight' : ''} ${check.active ? 'knowledge-check-layout' : ''}`}>
        {check.active && <KnowledgeCheckKicker />}
        {!spotlight && !check.active && beat.scene && (
          <div ref={stageRef} className="backup-stage fit-slot">
            <div className={`backup-stage-inner ${sceneIdle ? 'is-idle' : ''}`} key={beat.scene} onClickCapture={handleSceneClick}>
              {beat.scene === 'opener' && (
                <OpenerScene l={l} answer={openerAnswer} attempt={openerAttempt} onPick={pickOpener} />
              )}
              {beat.scene === 'sort' && (
                <SortScene l={l} index={sortIndex} attempt={sortAttempt} wrong={sortFeedback === 'wrong'} onSort={sortInto} />
              )}
              {beat.scene === 'spots' && (
                <SpotsScene l={l} explored={explored} current={lastSpot} onExplore={exploreSpot} />
              )}
              {beat.scene === 'metal' && <MetalScene key={sceneKey} l={l} stage={beat.metal ?? 'ready'} />}
              {beat.scene === 'stamp' && (
                <StampScene
                  l={l}
                  words={stampWords}
                  index={stampIndex}
                  value={stampValue}
                  wrong={stampWrong}
                  attempt={stampAttempt}
                  onType={typeStamp}
                />
              )}
              {beat.scene === 'copies' && <CopiesScene l={l} focus={beat.copies ?? 0} />}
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
          </div>
          <div ref={bubbleRef} className={`mentor-bubble ${canContinue ? 'is-ready' : ''}`} onClick={handleContinue}>
            <div className="mentor-bubble-content" key={bubbleKey}>
              <span className="mentor-bubble-name">Andy</span>
              <div className="mentor-bubble-text-wrap">
                <p className="mentor-bubble-text-ghost">{mentorMessage}</p>
                <p className="mentor-bubble-text">
                  {displayed}
                  {!done && <span className="typewriter-cursor" />}
                </p>
              </div>
            </div>
            <button
              ref={continueRef}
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
    </main>
  );
}

/* ── Scenes ── */

function CheckBadge({ className = '' }: { className?: string }) {
  return (
    <span className={`bk-check ${className}`} aria-hidden="true">
      <Check size={16} strokeWidth={3} />
    </span>
  );
}

/** A recovery-phrase sheet: paper with two columns of word lines. 100 × 120. */
function PaperSheet() {
  const rows = [0, 1, 2, 3, 4, 5];
  return (
    <svg className="bk-paper-svg" viewBox="0 0 100 120" aria-hidden="true">
      <g className="bk-paper-sheet">
        <rect x="6" y="4" width="88" height="112" rx="6" fill="var(--bk-paper)" stroke="var(--bk-ink)" strokeWidth="2.5" />
        <g className="bk-ink">
          {rows.map((r) => (
            <g key={r}>
              <circle cx="18" cy={20 + r * 16} r="2" fill="var(--bk-accent)" />
              <path d={`M24 ${20 + r * 16}h20`} stroke="var(--bk-ink)" strokeWidth="2.5" strokeLinecap="round" />
              <circle cx="56" cy={20 + r * 16} r="2" fill="var(--bk-accent)" />
              <path d={`M62 ${20 + r * 16}h20`} stroke="var(--bk-ink)" strokeWidth="2.5" strokeLinecap="round" />
            </g>
          ))}
        </g>
      </g>
      <g className="bk-ash">
        <path d="M22 112c6-8 14-10 22-6 6-6 16-6 22 0 6-3 12-1 14 6z" fill="var(--bk-ash)" />
        <path d="M34 104l4-6M58 102l-2-6" stroke="var(--bk-ash)" strokeWidth="2.5" strokeLinecap="round" />
      </g>
    </svg>
  );
}

/** A steel backup plate with stamped rows. 100 × 120. */
function SteelPlate() {
  const id = useId().replace(/:/g, '');
  const rows = [0, 1, 2, 3, 4, 5];
  return (
    <svg className="bk-plate-svg" viewBox="0 0 100 120" aria-hidden="true">
      <defs>
        <linearGradient id={`steel-${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#e9ecef" />
          <stop offset="0.45" stopColor="#b9c0c6" />
          <stop offset="1" stopColor="#8e979e" />
        </linearGradient>
      </defs>
      <g className="bk-plate-body">
        <rect x="6" y="4" width="88" height="112" rx="8" fill={`url(#steel-${id})`} stroke="var(--bk-ink)" strokeWidth="2.5" />
        <circle cx="16" cy="14" r="3" fill="none" stroke="var(--bk-ink)" strokeWidth="2" />
        <circle cx="84" cy="14" r="3" fill="none" stroke="var(--bk-ink)" strokeWidth="2" />
        {rows.map((r) => (
          <g key={r} fill="#5d666d">
            {[0, 1, 2, 3].map((k) => <rect key={k} x={20 + k * 8} y={24 + r * 15} width="5" height="7" rx="1" />)}
            {[0, 1, 2, 3].map((k) => <rect key={`b${k}`} x={56 + k * 8} y={24 + r * 15} width="5" height="7" rx="1" />)}
          </g>
        ))}
      </g>
      <rect className="bk-plate-shine" x="-30" y="0" width="22" height="120" fill="rgba(255,255,255,0.55)" transform="skewX(-18)" />
    </svg>
  );
}

function Flames() {
  return (
    <svg className="bk-flames" viewBox="0 0 100 60" preserveAspectRatio="none" aria-hidden="true">
      <g className="bk-flame bk-flame-a">
        <path d="M18 60c-10-14-4-26 6-36 0 10 8 12 8 22 4-6 4-12 2-18 10 8 14 20 8 32z" fill="#f7931a" />
        <path d="M24 60c-4-8 0-14 4-18 2 6 6 8 4 18z" fill="#ffd166" />
      </g>
      <g className="bk-flame bk-flame-b">
        <path d="M44 60c-12-18-2-36 10-48 0 14 12 18 10 32 6-6 6-12 4-18 10 12 10 26 2 34z" fill="#e85d2a" />
        <path d="M52 60c-6-10 0-18 6-24 2 8 8 12 4 24z" fill="#ffd166" />
      </g>
      <g className="bk-flame bk-flame-c">
        <path d="M72 60c-8-12-2-22 6-30 0 8 6 10 6 18 4-4 4-8 2-12 8 8 10 16 4 24z" fill="#f7931a" />
        <path d="M78 60c-3-6 0-10 3-14 2 5 5 7 3 14z" fill="#ffd166" />
      </g>
    </svg>
  );
}

function OpenerScene({
  l,
  answer,
  attempt,
  onPick,
}: {
  l: Copy;
  answer: 'gone' | 'phrase' | null;
  attempt: number;
  onPick: (id: 'gone' | 'phrase') => void;
}) {
  const solvedNow = answer === 'phrase';
  return (
    <div className="bk-card bk-opener">
      <div className="bk-canvas bk-opener-canvas" role="img" aria-label={l.opener.deviceAria}>
        <svg viewBox="0 0 240 120" aria-hidden="true">
          <ellipse cx="80" cy="100" rx="62" ry="12" fill="#bcd7ea" />
          <ellipse cx="80" cy="100" rx="44" ry="7" fill="#d6e8f4" />
          <g transform="rotate(-14 80 64)">
            <rect x="60" y="30" width="40" height="64" rx="9" fill="var(--bk-fill)" stroke="var(--bk-ink)" strokeWidth="2.5" />
            <rect x="66" y="38" width="28" height="24" rx="3" fill="#3a3f44" />
            <path d="M74 44l12 12M86 44l-12 12" stroke="#ec6a5e" strokeWidth="2.5" strokeLinecap="round" />
            <circle cx="73" cy="76" r="3.5" fill="var(--bk-paper)" />
            <circle cx="87" cy="76" r="3.5" fill="var(--bk-paper)" />
          </g>
          <path d="M42 46c-3 5-3 8 0 9s4-4 0-9zM118 36c-3 5-3 8 0 9s4-4 0-9zM112 70c-2 4-2 6 0 7s3-3 0-7z" fill="#7fb2d6" />
          <g className={`bk-opener-paper ${solvedNow ? 'is-saved' : ''}`}>
            <rect x="152" y="22" width="62" height="78" rx="5" fill="var(--bk-paper)" stroke="var(--bk-ink)" strokeWidth="2.5" />
            {[0, 1, 2, 3, 4].map((r) => (
              <g key={r}>
                <circle cx="161" cy={36 + r * 12} r="1.8" fill="var(--bk-accent)" />
                <path d={`M166 ${36 + r * 12}h12`} stroke="var(--bk-ink)" strokeWidth="2" strokeLinecap="round" />
                <circle cx="187" cy={36 + r * 12} r="1.8" fill="var(--bk-accent)" />
                <path d={`M192 ${36 + r * 12}h12`} stroke="var(--bk-ink)" strokeWidth="2" strokeLinecap="round" />
              </g>
            ))}
          </g>
        </svg>
        {solvedNow && <CheckBadge className="bk-opener-check" />}
      </div>
      <div className="bk-choices" role="group" aria-label={l.opener.choicesAria}>
        {(['gone', 'phrase'] as const).map((id) => {
          const state = answer === id ? (id === 'phrase' ? 'correct' : 'wrong') : '';
          return (
            <button
              key={id === 'gone' ? `gone-${attempt}` : id}
              type="button"
              className={`bk-choice ${state}`}
              onClick={() => onPick(id)}
              disabled={solvedNow}
            >
              {l.opener.options[id]}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function SortScene({
  l,
  index,
  attempt,
  wrong,
  onSort,
}: {
  l: Copy;
  index: number;
  attempt: number;
  wrong: boolean;
  onSort: (bin: Bin) => void;
}) {
  const total = SORT_KEY.length;
  const current = index < total ? SORT_KEY[index] : null;
  const CurrentIcon = current?.icon;
  return (
    <div className="bk-card bk-sort">
      <div className="bk-bins" role="group" aria-label={l.sort.binsAria}>
        {(['loss', 'theft'] as const).map((bin) => {
          const BinIcon = BIN_ICONS[bin];
          return (
            <div key={bin} className={`bk-bin bk-bin-${bin}`}>
              <div className="bk-bin-head">
                <BinIcon size={15} strokeWidth={2.3} aria-hidden="true" />
                {l.sort[bin]}
              </div>
              <ul className="bk-bin-items">
                {SORT_KEY.slice(0, index).map((card, i) => {
                  if (card.bin !== bin) return null;
                  const Icon = card.icon;
                  return (
                    <li key={i} className="bk-chip">
                      <Icon size={12} strokeWidth={2.3} aria-hidden="true" />
                      <span>{l.sort.cards[i].text}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </div>
      {current && CurrentIcon ? (
        <div className={`bk-sort-current ${wrong ? 'is-wrong' : ''}`} key={`${index}-${attempt}`}>
          <span className="bk-sort-progress">{fmt(l.sort.progress, { current: index + 1, total })}</span>
          <div className="bk-sort-card">
            <CurrentIcon size={20} strokeWidth={2.2} aria-hidden="true" />
            <span>{l.sort.cards[index].text}</span>
          </div>
          <div className="bk-sort-actions">
            {(['loss', 'theft'] as const).map((bin) => {
              const BinIcon = BIN_ICONS[bin];
              return (
                <button key={bin} type="button" className={`bk-sort-btn bk-sort-btn-${bin}`} onClick={() => onSort(bin)}>
                  <BinIcon size={15} strokeWidth={2.3} aria-hidden="true" />
                  {l.sort[bin]}
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="bk-sort-done">
          <CheckBadge />
        </div>
      )}
    </div>
  );
}

function SpotsScene({
  l,
  explored,
  current,
  onExplore,
}: {
  l: Copy;
  explored: SpotId[];
  current: SpotId | null;
  onExplore: (id: SpotId) => void;
}) {
  return (
    <div className="bk-card bk-room">
      <div className="bk-canvas bk-room-canvas" role="group" aria-label={l.spots.roomAria}>
        <img className="bk-room-img" src={roomImage} alt="" width={1376} height={768} draggable={false} />
        {SPOTS.map((spot) => {
          const seen = explored.includes(spot.id);
          return (
            <button
              key={spot.id}
              type="button"
              className={`bk-spot ${spot.above ? 'is-above' : ''} ${seen ? `is-seen is-${spot.verdict}` : ''} ${current === spot.id ? 'is-current' : ''}`}
              style={{ left: `${spot.x}%`, top: `${spot.y}%` }}
              onClick={() => onExplore(spot.id)}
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
      </div>
    </div>
  );
}

function MetalScene({ l, stage }: { l: Copy; stage: MetalStage }) {
  const struck = stage !== 'ready';
  return (
    <div className={`bk-card bk-metal is-${stage}`}>
      <div className="bk-duel">
        {(['paper', 'plate'] as const).map((item) => (
          <figure key={item} className={`bk-item bk-item-${item}`}>
            <div className="bk-canvas bk-item-art">
              {item === 'paper' ? <PaperSheet /> : <SteelPlate />}
              {stage === 'fire' && <Flames />}
              {stage === 'flood' && <div className="bk-water" aria-hidden="true" />}
              {struck && item === 'plate' && <CheckBadge className="bk-survived" />}
            </div>
            <figcaption>{item === 'paper' ? l.metal.paperLabel : l.metal.plateLabel}</figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}

function StampScene({
  l,
  words,
  index,
  value,
  wrong,
  attempt,
  onType,
}: {
  l: Copy;
  words: string[];
  index: number;
  value: string;
  wrong: boolean;
  attempt: number;
  onType: (value: string) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const finished = index >= words.length;

  useEffect(() => {
    if (!finished) inputRef.current?.focus({ preventScroll: true });
  }, [index, attempt, finished]);

  return (
    <div className="bk-card bk-stamp">
      <div className="bk-plate-big">
        {words.map((word, i) => {
          const stamped = i < index;
          const letters = stamped ? word : i === index ? value : '';
          return (
            <div key={word} className={`bk-plate-row ${stamped ? 'is-stamped' : ''} ${i === index ? 'is-current' : ''}`}>
              <span className="bk-plate-num">{i + 1}</span>
              <span className="bk-plate-slots">
                {Array.from({ length: STAMP_LETTERS }, (_, k) => (
                  <span key={k} className={`bk-plate-slot ${letters[k] ? 'is-filled' : ''}`} style={{ animationDelay: stamped ? `${k * 70}ms` : undefined }}>
                    {letters[k]?.toUpperCase() ?? ''}
                  </span>
                ))}
              </span>
              <span className="bk-plate-word">
                <span className="bk-plate-word-head">{word.slice(0, STAMP_LETTERS)}</span>
                {word.slice(STAMP_LETTERS)}
              </span>
            </div>
          );
        })}
        {finished && <CheckBadge className="bk-stamp-check" />}
      </div>
      {!finished && (
        <label className={`bk-stamp-field ${wrong ? 'is-wrong' : ''}`} key={attempt}>
          <span className="bk-stamp-label">{l.metal.stampLabel}</span>
          <input
            ref={inputRef}
            className="bk-stamp-input"
            value={value}
            onChange={(e) => onType(e.target.value)}
            aria-label={fmt(l.metal.stampAria, { word: words[index] })}
            autoComplete="off"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            inputMode="text"
            maxLength={STAMP_LETTERS}
          />
        </label>
      )}
    </div>
  );
}

function CopiesScene({ l, focus }: { l: Copy; focus: number }) {
  // Line 0 is about one copy, line 1 about two, the last line recommends two.
  const options = [
    { id: 'one', copy: l.copies.one, houses: 1 },
    { id: 'two', copy: l.copies.two, houses: 2 },
  ] as const;
  return (
    <div className="bk-card bk-copies">
      {options.map((opt, i) => {
        const active = focus === i || (focus >= 2 && i === 1);
        return (
          <div key={opt.id} className={`bk-copy ${active ? 'is-active' : ''} ${focus >= 2 && i === 1 ? 'is-pick' : ''}`}>
            <div className="bk-copy-houses" aria-hidden="true">
              {Array.from({ length: opt.houses }, (_, k) => (
                <span key={k} className="bk-copy-house">
                  <House size={22} strokeWidth={2} />
                </span>
              ))}
            </div>
            <h3 className="bk-copy-title">{opt.copy.title}</h3>
            <p className="bk-copy-line plus"><Plus size={13} strokeWidth={2.8} aria-hidden="true" />{opt.copy.plus}</p>
            <p className="bk-copy-line minus"><Minus size={13} strokeWidth={2.8} aria-hidden="true" />{opt.copy.minus}</p>
            {focus >= 2 && i === 1 && (
              <span className="bk-copy-pick" aria-hidden="true">
                <ShieldCheck size={16} strokeWidth={2.3} />
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}
