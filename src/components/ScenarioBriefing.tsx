import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { Check, CheckCircle2, ChevronRight, Power, XCircle } from 'lucide-react';
import { BagIcon, ItemIcon } from '@/components/BagIcons';
import bagImage from '@/components/bag.webp';
import { createPortal } from 'react-dom';
import HardwareWallet, { type ExpectedAction, type WalletPhase } from '@/components/HardwareWallet';
import UnboxScene, { UnboxGhost, attachDeviceArt } from '@/components/UnboxScene';
import {
  RecoverySheetPaper,
  SheetIcon,
  SheetRow,
  useSheetRowShift,
  type SheetMode,
} from '@/components/RecoverySheet';
import { getSessionMnemonic, persistMnemonic } from '@/lib/walletSession';
import { useFitScale } from '@/lib/useFitScale';
import { useContinueNudge } from '@/lib/useContinueNudge';
import andyPortrait from '@/components/Andy.webp';
import en from '@/locales/en';
import { fmt, renderWithIcon, useI18n, withIconMark } from '@/lib/i18n';
import { termForLine, withTerm } from '@/components/TermPopup';
import MentorDots, { type DotRun } from '@/components/MentorDots';
import { useSkipToCheckIn } from '@/components/KnowledgeCheck';

const NUDGE_DURATION_MS = 1250;
// `{paper}` in a line marks the recovery sheet button's icon, next to any `{icon}` device button.
// Like ICON_MARK, a single private-use character so the typewriter reveals it in one step.
const PAPER_MARK = '';

type ScenarioBriefingProps = {
  onComplete: () => void;
  /** PROTOTYPE (/lessons/set-up-hardware-wallet-test): a bag of the learner's things replaces the sheet button. */
  bagPrototype?: boolean;
};

// PROTOTYPE: bag copy, English only.
const BAG = {
  label: 'Your things',
  items: { device: 'Hardware wallet', sheet: 'Recovery sheet', laptop: 'Laptop', phone: 'Phone' },
  takeOut: 'You brought your backpack. Take out your hardware wallet.',
} as const;

// Andy's lines live in the dictionary (`lesson1`). He reads `intro` in order
// while the device is still hidden. Then the device's box appears, closed (`box.arrive`,
// at BOX_INDEX), and opens (`box.opened`); the power-button line (`powerOn`) comes right
// after, as the device lifts out of the box. Resolving the steps by structure means lines
// added to `intro` play first, in the spotlight.
const BOX_INDEX = en.lesson1.intro.length;
const POWER_ON_INDEX = BOX_INDEX + 2;
const CREATE_DONE_COUNT = en.lesson1.createDone.length;

type KnowledgeQuestion = {
  id: string;
  /** Position of this question's text in `lesson1.questions`. */
  textIndex: number;
  optionIds: string[];
  correctId: string;
};

const KNOWLEDGE_QUESTIONS: KnowledgeQuestion[] = [
  { id: 'recovery-phrase', textIndex: 0, optionIds: ['photo', 'paper', 'phone'], correctId: 'paper' },
];

function shuffled<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

type KnowledgeFeedback = 'prompt' | 'wrong' | 'correct';

type QuizEntry = {
  question: KnowledgeQuestion;
  optionIds: string[];
};

function useTypewriter(text: string, speed = 6, resetKey = '') {
  const [displayed, setDisplayed] = useState('');
  const [done, setDone] = useState(false);
  const indexRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    setDisplayed('');
    setDone(false);
    indexRef.current = 0;

    if (!text) {
      setDone(true);
      return;
    }

    const timer = setInterval(() => {
      indexRef.current += 1;
      if (indexRef.current >= text.length) {
        setDisplayed(text);
        setDone(true);
        clearInterval(timer);
      } else {
        setDisplayed(text.slice(0, indexRef.current));
      }
    }, speed);

    timerRef.current = timer;
    return () => clearInterval(timer);
  }, [text, speed, resetKey]);

  const skip = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    setDisplayed(text);
    setDone(true);
  }, [text]);

  return { displayed, done, skip };
}

function ScenarioBriefing({ onComplete, bagPrototype = false }: ScenarioBriefingProps) {
  const { t } = useI18n();
  const l1 = t.lesson1;
  const [introStep, setIntroStep] = useState(0);
  const [introDone, setIntroDone] = useState(false);
  const [walletPhase, setWalletPhase] = useState<WalletPhase>('off');
  const [menuSelection, setMenuSelection] = useState<'create-intro' | 'recover-intro' | 'send-blocked'>('create-intro');
  const [createWordsStep, setCreateWordsStep] = useState(0);
  const [createDoneStep, setCreateDoneStep] = useState(0);
  const [readyMenuHint, setReadyMenuHint] = useState(false);
  const [resetRefused, setResetRefused] = useState(false);
  const [knowledgeCheckActive, setKnowledgeCheckActive] = useState(false);
  const [quiz, setQuiz] = useState<QuizEntry[]>([]);
  const [quizIndex, setQuizIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [checkedAnswer, setCheckedAnswer] = useState(false);
  const [knowledgeFeedback, setKnowledgeFeedback] = useState<KnowledgeFeedback>('prompt');
  const [wrongOptionId, setWrongOptionId] = useState<string | null>(null);
  const [wrongAttempt, setWrongAttempt] = useState(0);
  const [nudgeActive, setNudgeActive] = useState(false);
  // The word check lets the learner look at "their paper" (the phrase they were told
  // to write down), since in a simulation few people really write it.
  const [showingWords, setShowingWords] = useState(false);
  // How many recovery words have been copied onto the sheet, and whether the sheet
  // has been put away into its button after the copying.
  const [wordsWritten, setWordsWritten] = useState(0);
  const [sheetTucked, setSheetTucked] = useState(false);
  // PROTOTYPE bag: open (its picker fills Andy's bubble) and a dot when something new went in.
  const [bagOpen, setBagOpen] = useState(false);
  const [bagNew, setBagNew] = useState(false);
  // The boxed device comes out of the bag before the box appears on the stage.
  const [boxTaken, setBoxTaken] = useState(false);
  const mentorRowRef = useRef<HTMLDivElement>(null);
  // The backpack on the stage, and its flight into the button under Andy's portrait once the
  // device is out: the button stays hidden (but measurable) until the flying backpack lands.
  const stageBagRef = useRef<HTMLImageElement>(null);
  const bagFlight = useRef<DOMRect | null>(null);
  const [bagGhost, setBagGhost] = useState<CSSProperties | null>(null);
  const [bagLanded, setBagLanded] = useState(false);
  useEffect(() => {
    if (!bagOpen) return;
    const onDown = (e: MouseEvent) => {
      if (!mentorRowRef.current?.contains(e.target as Node)) setBagOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [bagOpen]);
  const copyRowRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const paperButtonRef = useRef<HTMLButtonElement>(null);
  const nudgeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const portraitRef = useRef<HTMLDivElement>(null);
  const { continueRef, pointToContinue } = useContinueNudge();
  const bubbleRef = useRef<HTMLDivElement>(null);
  const fitSlotRef = useFitScale();
  const slotNodeRef = useRef<HTMLDivElement | null>(null);
  const walletSlotRef = useCallback(
    (node: HTMLDivElement | null) => {
      fitSlotRef(node);
      slotNodeRef.current = node;
    },
    [fitSlotRef],
  );
  // Where the device sat in the tray, so the live device can fly out from there.
  const deviceFlight = useRef<DOMRect | null>(null);
  // Where the box was on screen. The ghost is placed from it once the device is in, since the
  // slot can change size (on phones it does) when the device replaces the box.
  const boxRect = useRef<DOMRect | null>(null);
  const [boxGhost, setBoxGhost] = useState<CSSProperties | null>(null);
  // Stays set once the device has flown out: dropping the class would replay its slide-in.
  const [deviceFlew, setDeviceFlew] = useState(false);
  const flipRects = useRef<{ portrait: DOMRect; bubble: DOMRect } | null>(null);

  const isInIntro = !introDone;
  // The stage (the box, then the device) appears at BOX_INDEX, where the box is closed and
  // must be clicked; Andy stays in the spotlight until then.
  const boxClosed = isInIntro && introStep === BOX_INDEX;
  const awaitingBag = bagPrototype && isInIntro && introStep === BOX_INDEX && !boxTaken;
  const showBox = isInIntro && introStep < POWER_ON_INDEX && introStep >= BOX_INDEX && !awaitingBag;
  const walletVisible = introStep >= BOX_INDEX;
  const spotlight = isInIntro && introStep < BOX_INDEX;
  const createDoneLastStep = createDoneStep >= CREATE_DONE_COUNT - 1;
  // On Andy's last line the device moves on to its home menu, the screen Lesson 3 starts
  // on. It's only shown: the lesson itself stays on 'create-done' until the check-in.
  const showHomeMenu = walletPhase === 'create-done' && createDoneLastStep;
  const handlePhaseChange = useCallback((phase: WalletPhase) => {
    if (phase !== 'ready-menu') setWalletPhase(phase);
  }, []);
  const currentQuizEntry = quiz[quizIndex] ?? quiz[0] ?? null;
  const currentQuizText = currentQuizEntry ? l1.questions[currentQuizEntry.question.textIndex] : null;
  const quizOptionLabel = (optionId: string) =>
    (currentQuizText?.options as Record<string, string> | undefined)?.[optionId] ?? optionId;
  const powerOnLine = l1.powerOn;
  const introMessages = [...l1.intro, l1.box.arrive, l1.box.opened, powerOnLine];
  const createQuizLine = l1.createQuiz;
  // The phrase gets its own line on the device first, then a line for copying it onto the
  // recovery sheet from the box, then the "keep it safe" line.
  const createWordsLines = l1.createWords;
  const createWordsLastStep = createWordsStep >= createWordsLines.length - 1;
  const currentIntroMessage = introMessages[introStep];
  const knowledgePrompt = l1.knowledgePrompts[quizIndex] ?? l1.knowledgePrompts[0];
  // What Andy says for each device phase; phases without a line fall back to the power-on line.
  const phaseMessages: Partial<Record<WalletPhase, string>> = {
    off: powerOnLine,
    booting: l1.booting,
    menu: l1.menu,
    'create-intro': l1.createIntro,
    'create-words': createWordsLines[0],
    'create-backup': l1.createBackup,
    'create-quiz': createQuizLine,
    'create-done': l1.createDone[0],
    'recover-intro': l1.recoverLater,
    'send-blocked': l1.sendBlocked,
    settings: l1.readyMenu,
    'reset-warn': l1.factoryReset,
    'reset-confirm': l1.factoryReset,
    'reset-done': l1.factoryReset,
    'ready-menu': l1.readyMenu,
  };
  const sheetText = t.common.recoverySheet;
  // The recovery sheet from the box sits beside the device. On Andy's second words line it
  // comes out and the words are copied onto it ('copy'); on his next line it tucks away into
  // its button by his portrait ('tuck'), and at the word check that button opens it ('open').
  const copyingWords = walletPhase === 'create-words' && createWordsStep === 1;
  const paperAvailable =
    (walletPhase === 'create-quiz' || walletPhase === 'create-backup' || (walletPhase === 'create-words' && createWordsStep > 1)) &&
    !knowledgeCheckActive;
  const sheetMode: SheetMode = copyingWords
    ? 'copy'
    : showingWords && paperAvailable
      ? 'open'
      : walletPhase === 'create-words' && createWordsStep > 1 && !sheetTucked
        ? 'tuck'
        : null;
  const sheetWords = (sheetMode && getSessionMnemonic()) || [];
  const baseMentorMessage = awaitingBag
    ? BAG.takeOut
    : isInIntro
    ? currentIntroMessage
    : knowledgeCheckActive
      ? knowledgeFeedback === 'wrong'
        ? (wrongOptionId && (currentQuizText?.wrongLines as Record<string, string> | undefined)?.[wrongOptionId]) || t.common.wrongAnswer
        : knowledgeFeedback === 'correct'
          ? currentQuizText?.correctLine ?? knowledgePrompt
          : knowledgePrompt
      : resetRefused
      ? l1.factoryReset
      : walletPhase === 'menu' && menuSelection === 'recover-intro'
      ? l1.recoverLater
      : walletPhase === 'ready-menu' && readyMenuHint
        ? l1.readyMenu
        : walletPhase === 'create-words'
          ? createWordsLines[createWordsStep] ?? createWordsLines[0]
          : walletPhase === 'create-done'
            ? l1.createDone[createDoneStep] ?? l1.createDone[0]
            : phaseMessages[walletPhase] || powerOnLine;
  const mentorMessage = withIconMark(nudgeActive ? t.common.nudge : baseMentorMessage).replace('{paper}', PAPER_MARK);
  const mentorMessageKey = nudgeActive
    ? 'nudge'
    : knowledgeCheckActive
      ? `knowledge-check-${quizIndex}-${knowledgeFeedback}-${wrongAttempt}`
      : isInIntro
      ? `intro-${introStep}${awaitingBag ? '-bag' : ''}`
      : walletPhase === 'create-words'
        ? `create-words-${createWordsStep}`
        : walletPhase === 'create-done'
          ? `create-done-${createDoneStep}`
          : `${walletPhase}-${resetRefused}`;
  const { displayed, done, skip } = useTypewriter(mentorMessage, 6, mentorMessageKey);
  const knowledgeCheckCanAnswer = knowledgeCheckActive && !checkedAnswer && done;

  // Lines that name a device button mark it with `{icon}`; the chip mirrors that button.
  // Only the power-on line uses the power button — every other `{icon}` line is the checkmark.
  // Each `{icon}` line also names its button in words, so the chip is hidden from screen readers.
  const renderDeviceIcon = (text: string) =>
    renderWithIcon(
      text,
      <span className="mentor-copy-button-indicator device" aria-hidden="true">
        {baseMentorMessage === powerOnLine ? <Power size={12} strokeWidth={2.4} /> : <Check size={12} strokeWidth={2.6} />}
      </span>,
    );
  const renderMentorText = (text: string) => {
    const at = text.indexOf(PAPER_MARK);
    if (at === -1) return renderDeviceIcon(text);
    // Keep the paper icon glued to the word before it, as renderWithIcon does.
    const before = text.slice(0, at);
    const wordStart = before.search(/\S+$/);
    const splitAt = wordStart === -1 ? at : wordStart;
    return (
      <>
        {renderDeviceIcon(before.slice(0, splitAt))}
        <span style={{ whiteSpace: 'nowrap' }}>
          {before.slice(splitAt)}
          <span className="mentor-copy-button-indicator paper" aria-hidden="true">
            {bagPrototype ? <BagIcon className="bag-icon-chip" size={12} /> : <SheetIcon className="sheet-icon-chip" />}
          </span>
        </span>
        {text.slice(at + PAPER_MARK.length)}
      </>
    );
  };

  // Tappable terms (TermPopup): at most one per line, shown once the line has finished typing.
  const lineTerm = termForLine(mentorMessage, [
    [l1.intro[1], t.terms.secureChip],
    [l1.createDone[0], t.terms.blockchain],
  ]);

  const canContinue = nudgeActive
    ? false
    : isInIntro
      ? introStep < POWER_ON_INDEX && !boxClosed && done
      : knowledgeCheckActive
        ? false
        : walletPhase === 'create-words'
          ? !createWordsLastStep && done
        : walletPhase === 'create-done'
          ? done
          : walletPhase === 'ready-menu' && !knowledgeCheckActive;

  // Progress dots show when Andy explains one topic over several lines (intro, recovery phrase,
  // wallet created). Lines where the learner acts (open the box, press power, pick a menu item)
  // and lines on their own get none.
  const dotRun: DotRun | null = awaitingBag
    ? null
    : spotlight
    ? { total: BOX_INDEX, current: introStep }
    : !isInIntro && walletPhase === 'create-words'
      ? { total: createWordsLines.length, current: createWordsStep }
      : !isInIntro && walletPhase === 'create-done' && !knowledgeCheckActive
        ? { total: CREATE_DONE_COUNT, current: createDoneStep }
        : null;

  // The device ignores input while Andy is still talking — in the intro, while
  // he reads the recovery-phrase lines, and while he wraps up the new wallet.
  const deviceLocked =
    canContinue ||
    knowledgeCheckActive ||
    (isInIntro && !done) ||
    walletPhase === 'create-done' ||
    (walletPhase === 'create-words' && !done);

  useEffect(() => {
    if (walletPhase !== 'off' && !introDone) {
      setIntroDone(true);
    }
  }, [walletPhase, introDone]);

  useEffect(() => {
    if (walletPhase !== 'menu' && walletPhase !== 'ready-menu') {
      setResetRefused(false);
    }
  }, [walletPhase]);

  useEffect(() => {
    if (walletPhase === 'create-done') {
      setCreateDoneStep(0);
    }
    if (walletPhase !== 'create-quiz' && walletPhase !== 'create-backup') {
      setShowingWords(false);
    }
  }, [walletPhase]);

  // Once Andy's "write them on the sheet" line has typed out, the words are copied onto
  // the sheet one at a time while the same word glows on the device.
  useEffect(() => {
    if (!copyingWords || !done || wordsWritten >= sheetWords.length) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setWordsWritten(sheetWords.length);
      return;
    }
    const id = window.setTimeout(() => setWordsWritten((n) => n + 1), 210);
    return () => window.clearTimeout(id);
  }, [copyingWords, done, wordsWritten, sheetWords.length]);

  // On Andy's next line the written sheet shrinks into its button by his portrait.
  useLayoutEffect(() => {
    if (sheetMode !== 'tuck') return;
    const sheet = sheetRef.current;
    const button = paperButtonRef.current;
    if (!sheet || !button || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setSheetTucked(true);
      return;
    }
    const from = sheet.getBoundingClientRect();
    const to = button.getBoundingClientRect();
    // The sheet's own px are scaled by the slot's fit scale; the button pops in from a smaller
    // size, so its centre is used with its untransformed width.
    const k = from.width / sheet.offsetWidth || 1;
    const dx = (to.left + to.width / 2 - (from.left + from.width / 2)) / k;
    const dy = (to.top + to.height / 2 - (from.top + from.height / 2)) / k;
    const end = `translate(${dx}px, ${dy}px) scale(${button.offsetWidth / from.width})`;
    const tuck = sheet.animate(
      [{ transform: 'none', opacity: 1 }, { transform: end, opacity: 0.6, offset: 0.85 }, { transform: end, opacity: 0 }],
      { duration: 650, delay: 150, easing: 'cubic-bezier(0.5, 0, 0.2, 1)', fill: 'both' },
    );
    tuck.onfinish = () => {
      setSheetTucked(true);
      setBagNew(true);
    };
    return () => tuck.cancel();
  }, [sheetMode]);


  useSheetRowShift(copyRowRef, sheetMode !== null);

  useEffect(() => {
    if (walletPhase !== 'create-words') return;
    setCreateWordsStep(0);
    const words = getSessionMnemonic();
    if (words && words.length === 12) {
      persistMnemonic(words);
    }
  }, [walletPhase]);

  const startKnowledgeCheck = () => {
    setQuiz(shuffled(KNOWLEDGE_QUESTIONS).map((question) => ({ question, optionIds: shuffled(question.optionIds) })));
    setQuizIndex(0);
    setKnowledgeCheckActive(true);
  };

  useSkipToCheckIn(knowledgeCheckActive, () => {
    setBagOpen(false);
    setIntroDone(true);
    startKnowledgeCheck();
  });

  const handleContinue = () => {
    if (bagOpen) return;
    if (!done) {
      skip();
      return;
    }
    if (knowledgeCheckActive) {
      if (checkedAnswer) {
        handleContinueFromCheck();
      }
      return;
    }
    if (isInIntro && introStep < POWER_ON_INDEX) {
      if (boxClosed) return;
      const nextStep = introStep + 1;
      if (nextStep === POWER_ON_INDEX) {
        const slot = slotNodeRef.current;
        const scene = slot?.querySelector('.unbox-scene');
        const spot = slot?.querySelector('.unbox-device-spot');
        if (slot && scene && spot && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
          deviceFlight.current = spot.getBoundingClientRect();
          boxRect.current = scene.getBoundingClientRect();
          setDeviceFlew(true);
        }
      }
      if (nextStep === BOX_INDEX && portraitRef.current && bubbleRef.current) {
        flipRects.current = {
          portrait: portraitRef.current.getBoundingClientRect(),
          bubble: bubbleRef.current.getBoundingClientRect(),
        };
      }
      setIntroStep(nextStep);
      return;
    }
    if (walletPhase === 'create-words') {
      if (!createWordsLastStep) {
        setCreateWordsStep((step) => step + 1);
      }
      return;
    }
    if (walletPhase === 'create-done') {
      if (!createDoneLastStep) {
        setCreateDoneStep((step) => step + 1);
        return;
      }
      startKnowledgeCheck();
      return;
    }
    if (walletPhase === 'ready-menu') {
      onComplete();
    }
  };

  const handleOptionSelect = (optionId: string) => {
    if (!knowledgeCheckCanAnswer || !currentQuizEntry) return;
    setWrongOptionId(null);
    if (optionId === currentQuizEntry.question.correctId) {
      setSelectedOption(optionId);
      setKnowledgeFeedback('correct');
      setCheckedAnswer(true);
      return;
    }
    setSelectedOption(null);
    setWrongOptionId(optionId);
    setWrongAttempt((attempt) => attempt + 1);
    setKnowledgeFeedback('wrong');
  };

  const isLastQuizQuestion = quizIndex >= quiz.length - 1;

  const handleContinueFromCheck = () => {
    if (!checkedAnswer || !done) return;
    if (!isLastQuizQuestion) {
      setQuizIndex((index) => index + 1);
      setSelectedOption(null);
      setCheckedAnswer(false);
      setKnowledgeFeedback('prompt');
      setWrongOptionId(null);
      setWrongAttempt(0);
      return;
    }
    setReadyMenuHint(false);
    onComplete();
  };

  const handleFactoryResetAttempt = useCallback(() => {
    setReadyMenuHint(false);
    setResetRefused(true);
  }, []);

  const handleUnexpectedAction = useCallback(() => {
    setNudgeActive(true);
    if (nudgeTimer.current) clearTimeout(nudgeTimer.current);
    nudgeTimer.current = setTimeout(() => setNudgeActive(false), NUDGE_DURATION_MS);
  }, []);

  useEffect(() => {
    if (!nudgeActive) return;
    if (nudgeTimer.current) clearTimeout(nudgeTimer.current);
    nudgeTimer.current = setTimeout(() => setNudgeActive(false), NUDGE_DURATION_MS);
    return () => {
      if (nudgeTimer.current) clearTimeout(nudgeTimer.current);
    };
  }, [nudgeActive]);

  useEffect(() => () => {
    if (nudgeTimer.current) clearTimeout(nudgeTimer.current);
  }, []);

  useEffect(() => {
    if (nudgeActive) {
      setNudgeActive(false);
      if (nudgeTimer.current) clearTimeout(nudgeTimer.current);
    }
  }, [walletPhase]);

  const expectedAction: ExpectedAction =
    walletPhase === 'off'
      ? { type: 'power-on' }
      : walletPhase === 'menu'
        ? { type: 'confirm-menu-item', label: 'New seed' }
      : walletPhase === 'create-intro' || walletPhase === 'create-words' || walletPhase === 'create-backup' || walletPhase === 'create-quiz'
          ? { type: 'confirm' }
          : { type: 'none' };

  const handleReadyMenuSelect = useCallback(() => {
    setResetRefused(false);
    setReadyMenuHint(true);
  }, []);

  const bubbleKey = mentorMessageKey;

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) return;
      e.preventDefault();
      handleContinue();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  // The live device starts exactly over its picture in the tray, in three beats:
  // it lifts a little out of its slot, swaps from the drawn device to the live one while
  // still small (the two aren't drawn quite alike, and at tray size that can't be seen),
  // then grows into place.
  useLayoutEffect(() => {
    if (showBox || !deviceFlight.current) return;
    const from = deviceFlight.current;
    deviceFlight.current = null;
    const slot = slotNodeRef.current;
    const box = boxRect.current;
    boxRect.current = null;
    if (slot && box) {
      const slotRect = slot.getBoundingClientRect();
      setBoxGhost({ left: box.left - slotRect.left, top: box.top - slotRect.top, width: box.width, height: box.height });
    }
    const device = slot?.querySelector<HTMLElement>('.hw-wallet-device');
    if (!device) return;
    const to = device.getBoundingClientRect();
    const dx = from.left - to.left;
    const dy = from.top - to.top;
    const sx = from.width / to.width;
    const sy = from.height / to.height;
    // Lifted: 6% bigger, about its centre, and a few px up.
    const LIFT = 1.06;
    const liftDx = dx - (from.width * (LIFT - 1)) / 2;
    const liftDy = dy - (from.height * (LIFT - 1)) / 2 - 6;
    const timing = { duration: 1250, delay: 120 };
    const LIFTED = 0.26; // lift done
    const SWAPPED = 0.36; // drawn device gone; growing starts

    device.style.transformOrigin = 'top left';
    device.style.position = 'relative';
    const art = attachDeviceArt(device);
    const swap = art.animate(
      // The last keyframe must sit at 1: one that ends early is filled to the end by easing
      // back to the element's own opacity, so the drawn device would fade back in.
      [{ opacity: 1 }, { opacity: 1, offset: LIFTED }, { opacity: 0, offset: SWAPPED }, { opacity: 0 }],
      { ...timing, fill: 'both' },
    );
    swap.onfinish = swap.oncancel = () => {
      art.remove();
      device.style.position = '';
    };
    const lifted = `translate(${liftDx}px, ${liftDy}px) scale(${sx * LIFT}, ${sy * LIFT})`;
    device.animate(
      [
        { transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})`, easing: 'cubic-bezier(0.3, 0, 0.2, 1)' },
        { transform: lifted, offset: LIFTED },
        { transform: lifted, offset: SWAPPED, easing: 'cubic-bezier(0.5, 0, 0.2, 1)' },
        { transform: 'translate(0, 0) scale(1, 1)' },
      ],
      { ...timing, fill: 'backwards' },
    );
  }, [showBox]);

  // PROTOTYPE bag: once the device is out, a copy of the stage backpack flies to its button.
  useLayoutEffect(() => {
    if (!boxTaken || !bagFlight.current) return;
    const from = bagFlight.current;
    bagFlight.current = null;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setBagLanded(true);
      return;
    }
    setBagGhost({ left: from.left, top: from.top, width: from.width, height: from.height });
  }, [boxTaken]);

  useLayoutEffect(() => {
    if (!bagGhost || bagLanded) return;
    const ghost = document.querySelector<HTMLImageElement>('.bag-ghost');
    const button = paperButtonRef.current;
    if (!ghost || !button) {
      setBagLanded(true);
      setBagGhost(null);
      return;
    }
    const from = ghost.getBoundingClientRect();
    const to = button.getBoundingClientRect();
    const dx = to.left + to.width / 2 - (from.left + from.width / 2);
    const dy = to.top + to.height / 2 - (from.top + from.height / 2);
    const k = to.height / from.height;
    const flight = ghost.animate(
      [
        { transform: 'none', opacity: 1 },
        { transform: `translate(${dx}px, ${dy}px) scale(${k})`, opacity: 0.7, offset: 0.85 },
        { transform: `translate(${dx}px, ${dy}px) scale(${k})`, opacity: 0 },
      ],
      { duration: 700, delay: 120, easing: 'cubic-bezier(0.5, 0, 0.2, 1)', fill: 'both' },
    );
    flight.onfinish = () => {
      setBagLanded(true);
      setBagGhost(null);
    };
    return () => flight.cancel();
  }, [bagGhost, bagLanded]);

  useLayoutEffect(() => {
    if (spotlight || !flipRects.current) return;
    const portrait = portraitRef.current;
    const bubble = bubbleRef.current;
    if (!portrait || !bubble) return;

    const pFirst = flipRects.current.portrait;
    const bFirst = flipRects.current.bubble;
    const pLast = portrait.getBoundingClientRect();
    const bLast = bubble.getBoundingClientRect();
    flipRects.current = null;

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const opts: KeyframeAnimationOptions = {
      duration: 560,
      easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
    };

    portrait.style.transformOrigin = 'top left';
    portrait.animate(
      [
        {
          transform: `translate(${pFirst.left - pLast.left}px, ${pFirst.top - pLast.top}px) scale(${pFirst.width / pLast.width}, ${pFirst.height / pLast.height})`,
        },
        { transform: 'translate(0, 0) scale(1, 1)' },
      ],
      opts,
    );

    bubble.style.transformOrigin = 'top left';
    bubble.animate(
      [
        {
          transform: `translate(${bFirst.left - bLast.left}px, ${bFirst.top - bLast.top}px) scale(${bFirst.width / bLast.width}, ${bFirst.height / bLast.height})`,
        },
        { transform: 'translate(0, 0) scale(1, 1)' },
      ],
      opts,
    );
  }, [spotlight]);

  return (
    <main className={`scenario-page scenario-page-fit lesson-fit ${spotlight ? 'scenario-page-spotlight' : ''} ${knowledgeCheckActive ? 'knowledge-check-scene' : ''}`}>
      <div className={`scenario-mentor-layout ${spotlight ? 'spotlight' : ''} ${knowledgeCheckActive ? 'knowledge-check-layout' : ''}`}>
        {knowledgeCheckActive && <div className="knowledge-check-kicker">{t.quiz.checkIn}</div>}
        {!knowledgeCheckActive && (
          <div
            ref={walletSlotRef}
            className={`hw-wallet-slot fit-slot${walletVisible ? '' : ' hidden'}${deviceFlew ? ' hw-wallet-slot-flight' : ''}${sheetMode === 'tuck' ? ' is-tucking-sheet' : ''}`}
          >
            {awaitingBag ? (
              <button type="button" className="bag-stage" onClick={() => setBagOpen(true)} aria-label={BAG.label}>
                <img ref={stageBagRef} src={bagImage} alt="" draggable={false} />
              </button>
            ) : showBox ? (
              <UnboxScene open={!boxClosed} locked={!done} onOpen={() => setIntroStep((step) => step + 1)} />
            ) : (
            <SheetRow
              rowRef={copyRowRef}
              sheetMode={sheetMode}
              sheet={
                sheetMode && (
                  <RecoverySheetPaper
                    ref={sheetRef}
                    title={sheetText.title}
                    words={sheetWords}
                    written={sheetMode === 'copy' ? wordsWritten : sheetWords.length}
                    inking={sheetMode === 'copy'}
                  />
                )
              }
            >
            <HardwareWallet
              onComplete={() => {}}
              onPhaseChange={handlePhaseChange}
              onMenuSelectionChange={setMenuSelection}
              onReadyMenuSelect={handleReadyMenuSelect}
              onFactoryResetAttempt={handleFactoryResetAttempt}
              onUnexpectedAction={handleUnexpectedAction}
              advanceToReadyMenu={showHomeMenu}
              expectedAction={expectedAction}
              locked={deviceLocked}
              idle={canContinue}
              onIdlePress={pointToContinue}
              highlightWord={copyingWords && wordsWritten > 0 ? wordsWritten - 1 : undefined}
            />
            </SheetRow>
            )}
            {boxGhost && !showBox && <UnboxGhost style={boxGhost} onDone={() => setBoxGhost(null)} />}
            {bagGhost && createPortal(<img className="bag-ghost" src={bagImage} alt="" style={bagGhost} aria-hidden="true" />, document.body)}
          </div>
        )}
        <div ref={mentorRowRef} className={`mentor-row ${knowledgeCheckActive ? 'knowledge-check-mentor-row' : ''}`}>
          <div ref={portraitRef} className="mentor-portrait" aria-label={fmt(t.common.mentorAria, { name: 'Andy' })} role="img">
            <div className="mentor-portrait-glow" />
            <div className="mentor-portrait-ring">
              <img className="mentor-portrait-image" src={andyPortrait} alt={fmt(t.common.mentorAria, { name: 'Andy' })} />
            </div>
            <div className="mentor-portrait-badge">Andy</div>
            {bagPrototype && (bagLanded || bagGhost) && !knowledgeCheckActive && (
              <button
                ref={paperButtonRef}
                className={`paper-reveal-btn paper-reveal-pop solo-things-btn${bagLanded ? '' : ' is-flying'} ${bagOpen || showingWords ? 'active' : awaitingBag || walletPhase === 'create-quiz' ? 'paper-reveal-pulse' : ''}`}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={(e) => {
                  e.stopPropagation();
                  setBagNew(false);
                  setBagOpen((prev) => !prev);
                }}
                aria-label={BAG.label}
                aria-expanded={bagOpen}
                title={BAG.label}
              >
                <BagIcon size={15} />
                {bagNew && <span className="solo-tool-dot" aria-label="New" />}
              </button>
            )}
            {!bagPrototype && paperAvailable && (
              <button
                ref={paperButtonRef}
                className={`paper-reveal-btn paper-reveal-pop ${showingWords ? 'active' : walletPhase === 'create-quiz' ? 'paper-reveal-pulse' : ''}`}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={(e) => {
                  e.stopPropagation();
                  setSheetTucked(true);
                  setShowingWords((prev) => !prev);
                }}
                aria-label={showingWords ? sheetText.hide : sheetText.show}
                title={showingWords ? sheetText.hide : sheetText.show}
              >
                <SheetIcon />
              </button>
            )}
          </div>
          {bagPrototype && bagOpen ? (
          // PROTOTYPE: the bag's own tray takes the bubble's place while it's open (not Andy's
          // words, so no name, and its notch points at the bag button rather than his face).
          <div className={`bag-tray${awaitingBag ? ' no-notch' : ''}`} role="menu" aria-label={BAG.label}>
            <button
              type="button"
              role="menuitem"
              className={`bag-slot${awaitingBag ? '' : ' is-out'}`}
              disabled={!awaitingBag}
              onClick={() => {
                // The box takes the backpack's place on the stage; the backpack flies into its button.
                const bag = stageBagRef.current;
                if (bag) bagFlight.current = bag.getBoundingClientRect();
                setBagOpen(false);
                setBoxTaken(true);
              }}
            >
              <span className="bag-slot-circle"><ItemIcon item={isInIntro && introStep < POWER_ON_INDEX ? 'box' : 'device'} /></span>
              <span>{BAG.items.device}</span>
            </button>
            {(['laptop', 'phone'] as const).map((item) => (
              <button key={item} type="button" role="menuitem" className="bag-slot is-locked" disabled>
                <span className="bag-slot-circle"><ItemIcon item={item} /></span>
                <span>{BAG.items[item]}</span>
              </button>
            ))}
            {/* An item is in the bag only once the learner has put it there: the sheet joins
                (last, so nothing moves) when it's tucked away after the words are copied. */}
            {sheetTucked && (
              <button
                type="button"
                role="menuitem"
                className={`bag-slot${showingWords && paperAvailable ? ' is-out' : ''}${paperAvailable ? '' : ' is-locked'}`}
                disabled={!paperAvailable}
                onClick={() => {
                  setBagOpen(false);
                  setShowingWords((prev) => !prev);
                }}
              >
                <span className="bag-slot-circle"><SheetIcon /></span>
                <span>{BAG.items.sheet}</span>
              </button>
            )}
          </div>
          ) : (
          <div
            ref={bubbleRef}
            className={`mentor-bubble ${canContinue ? 'is-ready' : ''}${sheetMode === 'open' ? ' has-sheet-card' : ''}${dotRun ? ' has-dots' : ''}`}
            onClick={handleContinue}
          >
            <MentorDots run={dotRun} />
            <div className="mentor-bubble-content" key={bubbleKey}>
              <span className="mentor-bubble-name">Andy</span>
              {/* Phones only (CSS): at the word check the sheet opens here, in place of the line,
                  so the device beside it keeps its full size and its screen stays readable. */}
              {sheetMode === 'open' && (
                <RecoverySheetPaper
                  className="recovery-paper-compact"
                  title={sheetText.title}
                  words={sheetWords}
                  written={sheetWords.length}
                />
              )}
              <div className="mentor-bubble-text-wrap">
                <p className="mentor-bubble-text-ghost">{renderMentorText(mentorMessage)}</p>
                <p className="mentor-bubble-text">
                  {done && lineTerm
                    ? withTerm(mentorMessage, lineTerm.phrase, lineTerm)
                    : renderMentorText(displayed)}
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
          )}
        </div>
        {knowledgeCheckActive && (
          <div className="knowledge-check-card" role="group" aria-label={t.quiz.groupAria}>
            {quiz.length > 1 && (
              <div className="knowledge-check-header">
                <span>{fmt(t.quiz.progress, { current: quizIndex + 1, total: quiz.length })}</span>
              </div>
            )}
            <p className="knowledge-check-question">{currentQuizText?.question}</p>
            <div className="knowledge-check-options">
              {(currentQuizEntry?.optionIds ?? []).map((optionId) => {
                const isSelected = selectedOption === optionId;
                const isCorrect = checkedAnswer && optionId === currentQuizEntry.question.correctId;
                const isWrong = wrongOptionId === optionId;
                return (
                  <button
                    key={optionId}
                    type="button"
                    className={`knowledge-check-option ${isSelected ? 'selected' : ''} ${isCorrect ? 'correct' : ''} ${isWrong ? 'wrong' : ''}`}
                    onClick={() => handleOptionSelect(optionId)}
                    disabled={!knowledgeCheckCanAnswer}
                  >
                    {isCorrect ? <CheckCircle2 size={16} strokeWidth={2.2} /> : isWrong ? <XCircle size={16} strokeWidth={2.2} /> : null}
                    <span>{quizOptionLabel(optionId)}</span>
                  </button>
                );
              })}
            </div>
            <button
              className="knowledge-check-submit"
              type="button"
              onClick={handleContinueFromCheck}
              disabled={!checkedAnswer || !done}
            >
              {isLastQuizQuestion ? t.quiz.finish : t.quiz.next}
            </button>
          </div>
        )}
      </div>

      {/* <div className="character-footer">
        <div className="character-footer-inner">
          <button
            className="character-proceed"
            type="button"
            onClick={handleContinue}
            disabled={!canContinue}
          >
            <span>Continue</span>
            <ArrowRight size={18} strokeWidth={2.5} />
          </button>
        </div>
      </div> */}
    </main>
  );
}

export default ScenarioBriefing;
