import { useCallback, useEffect, useState, type CSSProperties } from 'react';
import { CheckCircle2, ChevronRight, ShieldCheck, XCircle } from 'lucide-react';
import UnboxScene, { SHEET_SPOT } from '@/components/UnboxScene';
import andyPortrait from '@/components/Andy.webp';
import { fmt, useI18n } from '@/lib/i18n';
import { useTypewriter } from '@/lib/useTypewriter';
import { useFitScale } from '@/lib/useFitScale';

// Common mistakes, Case 1: "The online purchase". The learner bought a hardware wallet
// online and opens the box. The recovery sheet inside already has 12 words written on it,
// readable in the tray, and nobody points that out. They decide: "Set it up" or "Don't use
// it". Andy explains only after the decision, whichever it is.
// Hidden test page for now (/common-mistakes-test): nothing is saved.
// PROTOTYPE: these lines are English only, hardcoded here; they move to the dictionary
// (en + th) before this ships.

type Verdict = 'right' | 'wrong';

const COPY = {
  open: 'You bought a hardware wallet online. Click the box to open it.',
  // Shown in Andy's place while the learner decides: he stays quiet until they pick.
  ask: 'What do you do?',
  setUp: 'Set it up',
  dontUse: "Don't use it",
  // Andy's first line, by answer. The rest of the explanation is shared.
  first: {
    right: 'Right. A new recovery sheet is always blank. Someone already has these words.',
    wrong: 'Stop. The sheet already has words on it. Someone else has them.',
  },
  rest: [
    "If the sheet has words on it, or the device is already set up, it's a scam. Don't use it.",
    "Buy only from the maker's own store.",
  ],
  lesson: "Words on the sheet already? It's a scam.",
  title: 'The online purchase',
  kicker: { right: 'Case solved', wrong: 'Case closed' },
  backToRoadmap: 'Back to roadmap',
} as const;

// The words already on the sheet: valid BIP39 words.
const SHEET_WORDS = ['fortune', 'shadow', 'velvet', 'harbor', 'orbit', 'lucky', 'sudden', 'mask', 'trick', 'crowd', 'cable', 'grape'];

const sheetStyle: CSSProperties = {
  left: `${SHEET_SPOT.left * 100}%`,
  top: `${SHEET_SPOT.top * 100}%`,
  width: `${SHEET_SPOT.width * 100}%`,
  height: `${SHEET_SPOT.height * 100}%`,
};

type Step = 'open' | 'decide' | 'explain-0' | 'explain-1' | 'explain-2' | 'end';

type MistakeCaseProps = {
  onClose: () => void;
};

export default function MistakeCase({ onClose }: MistakeCaseProps) {
  const { t } = useI18n();

  const [step, setStep] = useState<Step>('open');
  const [verdict, setVerdict] = useState<Verdict | null>(null);

  const explaining = step === 'explain-0' || step === 'explain-1' || step === 'explain-2';

  const mentorMessage = (() => {
    switch (step) {
      case 'open': return COPY.open;
      case 'decide': return COPY.ask;
      case 'explain-0': return COPY.first[verdict ?? 'right'];
      case 'explain-1': return COPY.rest[0];
      case 'explain-2': return COPY.rest[1];
      case 'end': return COPY.lesson;
    }
  })();
  const { displayed, done, skip } = useTypewriter(mentorMessage, 6, step);

  const canContinue = done && explaining;

  const handleContinue = useCallback(() => {
    if (!done) {
      skip();
      return;
    }
    if (!canContinue) return;
    if (step === 'explain-0') setStep('explain-1');
    else if (step === 'explain-1') setStep('explain-2');
    else if (step === 'explain-2') setStep('end');
  }, [done, skip, canContinue, step]);

  // Space and Enter advance the bubble, as in the lessons.
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) return;
      // A focused button (the box, a choice) handles its own key.
      if (target?.tagName === 'BUTTON' && !target.classList.contains('bubble-next')) return;
      if (!canContinue && done) return;
      e.preventDefault();
      handleContinue();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  const decide = (v: Verdict) => {
    setVerdict(v);
    setStep('explain-0');
  };

  const stageRef = useFitScale();
  const showBox = step !== 'end';
  const boxOpen = step !== 'open';
  // While deciding, the choices take Andy's place: he speaks again once they pick.
  const deciding = step === 'decide';

  // Once Andy explains, the sheet is marked: green if they caught it, red if they missed it.
  const overlay = explaining && verdict && (
    <div className="mc-items">
      <div className={`mc-item ${verdict === 'right' ? 'is-right' : 'is-wrong'}`} style={sheetStyle}>
        {verdict === 'right'
          ? <CheckCircle2 size={22} strokeWidth={2.4} aria-hidden="true" />
          : <XCircle size={22} strokeWidth={2.4} aria-hidden="true" />}
      </div>
    </div>
  );

  return (
    <main className="scenario-page scenario-page-fit lesson-fit mistake-page">
      <div className="scenario-mentor-layout">
        <div ref={stageRef} className="mc-stage fit-slot">
          <div className="mc-stage-inner">
            {showBox && (
              <div className="mc-box">
                <UnboxScene
                  open={boxOpen}
                  locked={step !== 'open' || !done}
                  onOpen={() => setStep('decide')}
                  sheetWords={SHEET_WORDS}
                  overlay={overlay}
                />
              </div>
            )}
            {step === 'end' && (
              <div className="mc-end-card">
                <ShieldCheck className="mc-end-icon" size={34} strokeWidth={2} aria-hidden="true" />
                <div className="knowledge-check-kicker">{COPY.kicker[verdict ?? 'right']}</div>
                <h2 className="mc-end-title">{COPY.title}</h2>
                <button type="button" className="knowledge-check-submit" onClick={onClose}>
                  {COPY.backToRoadmap}
                </button>
              </div>
            )}
          </div>
        </div>

        {deciding ? (
          <div className="mc-choices" role="group" aria-label={COPY.ask}>
            <p className="mc-choices-ask">{COPY.ask}</p>
            <div className="mc-choices-buttons">
              <button type="button" className="knowledge-check-submit" onClick={() => decide('wrong')}>
                {COPY.setUp}
              </button>
              <button type="button" className="knowledge-check-option mc-something-wrong" onClick={() => decide('right')}>
                <span>{COPY.dontUse}</span>
              </button>
            </div>
          </div>
        ) : (
        <div className="mentor-row">
          <div className="mentor-portrait" aria-label={fmt(t.common.mentorAria, { name: 'Andy' })} role="img">
            <div className="mentor-portrait-glow" />
            <div className="mentor-portrait-ring">
              <img className="mentor-portrait-image" src={andyPortrait} alt={fmt(t.common.mentorAria, { name: 'Andy' })} />
            </div>
            <div className="mentor-portrait-badge">Andy</div>
          </div>
          <div className={`mentor-bubble${canContinue ? ' is-ready' : ''}`} onClick={handleContinue}>
            <div className="mentor-bubble-content" key={step}>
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
        )}
      </div>
    </main>
  );
}
