import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode, type Ref } from 'react';
import { Check, CheckCircle2, ChevronRight, FileText, Power, XCircle } from 'lucide-react';
import HardwareWallet, { type ExpectedAction, type WalletPhase } from '@/components/HardwareWallet';
import UnboxScene, { RecoverySheetPaper, SheetIcon, UnboxGhost, attachDeviceArt } from '@/components/UnboxScene';
import { getSessionMnemonic, persistMnemonic } from '@/lib/walletSession';
import { useFitScale } from '@/lib/useFitScale';
import { useContinueNudge } from '@/lib/useContinueNudge';
import andyPortrait from '@/components/Andy.webp';
import en from '@/locales/en';
import { fmt, renderWithIcon, useI18n, withIconMark } from '@/lib/i18n';
import { termForLine, withTerm } from '@/components/TermPopup';

const NUDGE_DURATION_MS = 1250;
// `{paper}` in a line marks the paper button's icon, next to any `{icon}` device button.
// Like ICON_MARK, a single private-use character so the typewriter reveals it in one step.
const PAPER_MARK = '';

type ScenarioBriefingProps = {
  onComplete: () => void;
  /** TEST (/lesson1-test): the device starts in a sealed box the learner opens. */
  unboxing?: boolean;
};

// Andy's lines live in the dictionary (`lesson1`). He reads `intro` in order
// while the device is still hidden; the power-button line (`powerOn`) always
// comes right after them, and the wallet window appears on it. Resolving the
// handover by structure means lines added to `intro` play first, in the spotlight.
const POWER_ON_INDEX = en.lesson1.intro.length;
// With `unboxing`, two box lines (arrive, opened) sit between the intro and powerOn.
const UNBOX_LINES = 2;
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

function ScenarioBriefing({ onComplete, unboxing = false }: ScenarioBriefingProps) {
  const { t } = useI18n();
  const l1 = t.lesson1;
  const [introStep, setIntroStep] = useState(0);
  const [introDone, setIntroDone] = useState(false);
  const [walletPhase, setWalletPhase] = useState<WalletPhase>('off');
  const [menuSelection, setMenuSelection] = useState<'create-intro' | 'recover-intro' | 'send-blocked'>('create-intro');
  const [createWordsStep, setCreateWordsStep] = useState(0);
  const [createDoneStep, setCreateDoneStep] = useState(0);
  const [readyMenuSeen, setReadyMenuSeen] = useState(false);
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
  // Unboxing: how many recovery words have been copied onto the sheet, and whether the sheet
  // has been put away into its button after the copying.
  const [wordsWritten, setWordsWritten] = useState(0);
  const [sheetTucked, setSheetTucked] = useState(false);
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
  // Unboxing: where the device sat in the tray, so the live device can fly out from there.
  const deviceFlight = useRef<DOMRect | null>(null);
  // Where the box was on screen. The ghost is placed from it once the device is in, since the
  // slot can change size (on phones it does) when the device replaces the box.
  const boxRect = useRef<DOMRect | null>(null);
  const [boxGhost, setBoxGhost] = useState<CSSProperties | null>(null);
  // Stays set once the device has flown out: dropping the class would replay its slide-in.
  const [deviceFlew, setDeviceFlew] = useState(false);
  const flipRects = useRef<{ portrait: DOMRect; bubble: DOMRect } | null>(null);

  const isInIntro = !introDone;
  // The stage (box or device) appears at POWER_ON_INDEX; the power-button line comes
  // after the box lines when unboxing. At POWER_ON_INDEX the box is closed and must be clicked.
  const powerOnIndex = unboxing ? POWER_ON_INDEX + UNBOX_LINES : POWER_ON_INDEX;
  const boxClosed = unboxing && isInIntro && introStep === POWER_ON_INDEX;
  const showBox = unboxing && isInIntro && introStep < powerOnIndex && introStep >= POWER_ON_INDEX;
  // The device stays hidden, and Andy stays in the spotlight, until his
  // power-button line; that line is where the wallet window slides in.
  const walletVisible = introStep >= POWER_ON_INDEX;
  const spotlight = isInIntro && introStep < POWER_ON_INDEX;
  const createDoneLastStep = createDoneStep >= CREATE_DONE_COUNT - 1;
  const currentQuizEntry = quiz[quizIndex] ?? quiz[0] ?? null;
  const currentQuizText = currentQuizEntry ? l1.questions[currentQuizEntry.question.textIndex] : null;
  const quizOptionLabel = (optionId: string) =>
    (currentQuizText?.options as Record<string, string> | undefined)?.[optionId] ?? optionId;
  // Unboxing: the learner just took the device out, so Andy skips the "nice hardware wallet" greeting.
  const powerOnLine = unboxing ? l1.unbox.powerOn : l1.powerOn;
  const introMessages = unboxing
    ? [...l1.intro, l1.unbox.arrive, l1.unbox.opened, powerOnLine]
    : [...l1.intro, powerOnLine];
  const createQuizLine = unboxing ? l1.unbox.createQuiz : l1.createQuiz;
  // Unboxing: the paper is the recovery sheet from the box, by name too.
  // Unboxing: the phrase gets its own line on the device first, then a line for copying it onto
  // the recovery sheet from the box, then the usual "keep it safe" line.
  const createWordsLines = unboxing
    ? [l1.unbox.createWords0, l1.unbox.createWordsWrite, ...l1.createWords.slice(1)]
    : l1.createWords;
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
  const showPaperLabel = unboxing ? l1.unbox.showSheet : l1.showPhrase;
  const hidePaperLabel = unboxing ? l1.unbox.hideSheet : l1.hidePhrase;
  // Unboxing: the recovery sheet from the box sits beside the device. On Andy's second words
  // line it comes out and the words are copied onto it ('copy'); on his next line it tucks away
  // into its button by his portrait ('tuck'), and that button opens it beside the device ('open').
  // Otherwise the paper only helps with the word check, as a line in Andy's bubble.
  const copyingWords = unboxing && walletPhase === 'create-words' && createWordsStep === 1;
  const paperAvailable =
    (walletPhase === 'create-quiz' || (unboxing && walletPhase === 'create-words' && createWordsStep > 1)) &&
    !knowledgeCheckActive;
  const paperWords = showingWords && paperAvailable ? getSessionMnemonic() : null;
  const sheetMode: 'copy' | 'tuck' | 'open' | null = !unboxing
    ? null
    : copyingWords
      ? 'copy'
      : paperWords
        ? 'open'
        : walletPhase === 'create-words' && createWordsStep > 1 && !sheetTucked
          ? 'tuck'
          : null;
  const sheetWords = (sheetMode && getSessionMnemonic()) || [];
  // The recovery words themselves are never translated.
  const paperMessage =
    paperWords && !unboxing ? fmt(l1.paperWords, { words: paperWords.map((w, i) => `${i + 1}. ${w}`).join('  ') }) : null;
  const baseMentorMessage = paperMessage !== null
    ? paperMessage
    : isInIntro
    ? currentIntroMessage
    : knowledgeCheckActive
      ? knowledgeFeedback === 'wrong'
        ? t.common.wrongAnswer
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
    : paperMessage !== null
      ? 'paper-words'
    : knowledgeCheckActive
      ? `knowledge-check-${quizIndex}-${knowledgeFeedback}-${wrongAttempt}`
      : isInIntro
      ? `intro-${introStep}`
      : walletPhase === 'create-words'
        ? `create-words-${createWordsStep}`
        : walletPhase === 'create-done'
          ? `create-done-${createDoneStep}`
          : `${walletPhase}-${resetRefused}`;
  const { displayed, done, skip } = useTypewriter(mentorMessage, 6, mentorMessageKey);
  const knowledgeCheckCanAnswer = knowledgeCheckActive && !checkedAnswer && done;

  // Lines that name a device button mark it with `{icon}`; the chip mirrors that button.
  // Only the power-on line uses the power button — every other `{icon}` line is the checkmark.
  // After the menu line spells out "checkmark button", later lines show the chip alone,
  // so there the chip carries a spoken label instead of being hidden from screen readers.
  const iconOnlyLine =
    baseMentorMessage === l1.createIntro ||
    baseMentorMessage === createWordsLines[createWordsLines.length - 1] ||
    baseMentorMessage === createQuizLine;
  const renderDeviceIcon = (text: string) =>
    renderWithIcon(
      text,
      <span
        className="mentor-copy-button-indicator device"
        {...(iconOnlyLine ? { role: 'img', 'aria-label': t.common.checkmarkButton } : { 'aria-hidden': true })}
      >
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
            {unboxing ? <SheetIcon className="sheet-icon-chip" /> : <FileText size={12} strokeWidth={2.2} />}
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
      ? introStep < powerOnIndex && !boxClosed && done
      : knowledgeCheckActive
        ? false
        : walletPhase === 'create-words'
          ? !createWordsLastStep && done && (!copyingWords || wordsWritten >= sheetWords.length)
        : walletPhase === 'create-done'
          ? done
          : walletPhase === 'ready-menu' && !knowledgeCheckActive;

  // The device ignores input while Andy is still talking — in the intro, while
  // he reads the recovery-phrase lines, and while he wraps up the new wallet.
  const deviceLocked =
    canContinue ||
    knowledgeCheckActive ||
    (isInIntro && !done) ||
    ((walletPhase === 'create-words' || walletPhase === 'create-done') && !done);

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
    if (walletPhase !== 'create-quiz') {
      setShowingWords(false);
    }
  }, [walletPhase]);

  // Unboxing: once Andy's "write them on the sheet" line has typed out, the words are copied onto
  // the sheet one at a time while the same word glows on the device.
  useEffect(() => {
    if (!copyingWords || !done || wordsWritten >= sheetWords.length) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setWordsWritten(sheetWords.length);
      return;
    }
    const id = window.setTimeout(() => setWordsWritten((n) => n + 1), wordsWritten === 0 ? 300 : 380);
    return () => window.clearTimeout(id);
  }, [copyingWords, done, wordsWritten, sheetWords.length]);

  // Unboxing: on Andy's next line the written sheet shrinks into its button by his portrait.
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
    tuck.onfinish = () => setSheetTucked(true);
    return () => tuck.cancel();
  }, [sheetMode]);

  // Unboxing: when the sheet comes or goes, the device slides (and on phones shrinks) to make
  // room, animated from where it was (FLIP). Positions are kept relative to the slot.
  const stagePlace = useRef<{ x: number; y: number; w: number } | null>(null);
  const hasSheet = sheetMode !== null;
  useLayoutEffect(() => {
    const row = copyRowRef.current;
    const slot = slotNodeRef.current;
    const stage = row?.querySelector<HTMLElement>('.hw-wallet-stage');
    if (!row || !slot || !stage) {
      stagePlace.current = null;
      return;
    }
    // Phones shrink the device beside the sheet with `scale`, which needs its natural size
    // to take back the space it no longer fills.
    row.style.setProperty('--stage-w', `${stage.offsetWidth}px`);
    row.style.setProperty('--stage-h', `${stage.offsetHeight}px`);
    const slotRect = slot.getBoundingClientRect();
    const rect = stage.getBoundingClientRect();
    const now = { x: rect.left - slotRect.left, y: rect.top - slotRect.top, w: rect.width };
    const before = stagePlace.current;
    stagePlace.current = now;
    if (!before || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (Math.abs(before.x - now.x) < 1 && Math.abs(before.y - now.y) < 1 && Math.abs(before.w - now.w) < 1) return;
    const k = now.w / stage.offsetWidth || 1;
    stage.animate(
      [
        {
          transformOrigin: 'top left',
          transform: `translate(${(before.x - now.x) / k}px, ${(before.y - now.y) / k}px) scale(${before.w / now.w})`,
        },
        { transformOrigin: 'top left', transform: 'none' },
      ],
      { duration: 550, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
    );
  }, [hasSheet, showBox]);

  useEffect(() => {
    if (walletPhase !== 'create-words') return;
    setCreateWordsStep(0);
    const words = getSessionMnemonic();
    if (words && words.length === 12) {
      persistMnemonic(words);
    }
  }, [walletPhase]);

  const handleContinue = () => {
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
    if (isInIntro && introStep < powerOnIndex) {
      if (boxClosed) return;
      const nextStep = introStep + 1;
      if (unboxing && nextStep === powerOnIndex) {
        const slot = slotNodeRef.current;
        const scene = slot?.querySelector('.unbox-scene');
        const spot = slot?.querySelector('.unbox-device-spot');
        if (slot && scene && spot && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
          deviceFlight.current = spot.getBoundingClientRect();
          boxRect.current = scene.getBoundingClientRect();
          setDeviceFlew(true);
        }
      }
      if (nextStep === POWER_ON_INDEX && portraitRef.current && bubbleRef.current) {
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
      setQuiz(shuffled(KNOWLEDGE_QUESTIONS).map((question) => ({ question, optionIds: shuffled(question.optionIds) })));
      setQuizIndex(0);
      setKnowledgeCheckActive(true);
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
    setReadyMenuSeen(true);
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
        ? { type: 'confirm-menu-item', label: 'Create wallet' }
      : walletPhase === 'create-intro' || walletPhase === 'create-words' || walletPhase === 'create-quiz'
          ? { type: 'confirm' }
          : { type: 'none' };

  const handleReadyMenuSelect = useCallback(() => {
    setResetRefused(false);
    setReadyMenuHint(true);
  }, []);

  const bubbleKey = mentorMessageKey;

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Enter') return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) return;
      e.preventDefault();
      handleContinue();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  // Unboxing: the live device starts exactly over its picture in the tray, in three beats:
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
            {showBox ? (
              <UnboxScene open={!boxClosed} locked={!done} onOpen={() => setIntroStep((step) => step + 1)} />
            ) : (
            <CopyRow
              enabled={unboxing}
              rowRef={copyRowRef}
              sheetMode={sheetMode}
              sheet={
                sheetMode && (
                  <RecoverySheetPaper
                    ref={sheetRef}
                    title={l1.unbox.sheetTitle}
                    words={sheetWords}
                    written={sheetMode === 'copy' ? wordsWritten : sheetWords.length}
                    inking={sheetMode === 'copy'}
                  />
                )
              }
            >
            <HardwareWallet
              onComplete={() => {}}
              onPhaseChange={setWalletPhase}
              onMenuSelectionChange={setMenuSelection}
              onReadyMenuSelect={handleReadyMenuSelect}
              onFactoryResetAttempt={handleFactoryResetAttempt}
              onUnexpectedAction={handleUnexpectedAction}
              advanceToReadyMenu={readyMenuSeen}
              expectedAction={expectedAction}
              locked={deviceLocked}
              idle={canContinue}
              onIdlePress={pointToContinue}
              highlightWord={copyingWords && wordsWritten > 0 ? wordsWritten - 1 : undefined}
            />
            </CopyRow>
            )}
            {boxGhost && !showBox && <UnboxGhost style={boxGhost} onDone={() => setBoxGhost(null)} />}
          </div>
        )}
        <div className={`mentor-row ${knowledgeCheckActive ? 'knowledge-check-mentor-row' : ''}`}>
          <div ref={portraitRef} className="mentor-portrait" aria-label={fmt(t.common.mentorAria, { name: 'Andy' })} role="img">
            <div className="mentor-portrait-glow" />
            <div className="mentor-portrait-ring">
              <img className="mentor-portrait-image" src={andyPortrait} alt={fmt(t.common.mentorAria, { name: 'Andy' })} />
            </div>
            <div className="mentor-portrait-badge">Andy</div>
            {paperAvailable && (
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
                aria-label={showingWords ? hidePaperLabel : showPaperLabel}
                title={showingWords ? hidePaperLabel : showPaperLabel}
              >
                {unboxing ? <SheetIcon /> : <FileText size={18} strokeWidth={2.2} />}
              </button>
            )}
          </div>
          <div
            ref={bubbleRef}
            className={`mentor-bubble ${canContinue ? 'is-ready' : ''}${sheetMode === 'open' ? ' has-sheet-card' : ''}`}
            onClick={handleContinue}
          >
            <div className="mentor-bubble-content" key={bubbleKey}>
              <span className="mentor-bubble-name">Andy</span>
              {/* Phones only (CSS): at the word check the sheet opens here, in place of the line,
                  so the device beside it keeps its full size and its screen stays readable. */}
              {sheetMode === 'open' && (
                <RecoverySheetPaper
                  className="recovery-paper-compact"
                  title={l1.unbox.sheetTitle}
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

/**
 * Unboxing only: puts the device in a row with the recovery sheet beside it. Without
 * `enabled` the device renders exactly as before, with no wrapper.
 */
function CopyRow({
  enabled,
  rowRef,
  sheetMode,
  sheet,
  children,
}: {
  enabled: boolean;
  rowRef: Ref<HTMLDivElement>;
  sheetMode: 'copy' | 'tuck' | 'open' | null;
  sheet: ReactNode;
  children: ReactNode;
}) {
  if (!enabled) return <>{children}</>;
  return (
    <div ref={rowRef} className={`hw-copy-row${sheetMode ? ` has-sheet sheet-${sheetMode}` : ''}`}>
      {children}
      {sheet}
    </div>
  );
}
