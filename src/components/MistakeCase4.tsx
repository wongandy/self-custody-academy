import { useCallback, useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, ChevronRight, ChevronUp, Power, ShieldCheck, X } from 'lucide-react';
import andyPortrait from '@/components/Andy.webp';
import { RecoverySheetPaper } from '@/components/RecoverySheet';
import { fmt, useI18n } from '@/lib/i18n';
import { useTypewriter } from '@/lib/useTypewriter';
import { useFitScale } from '@/lib/useFitScale';

// Common mistakes, Case 4: "The wrong word". The learner's new device shows its 12 words and
// they copy them onto the recovery sheet. Word 8 goes down wrong ("cable" for "table"), in
// plain sight beside the device. They decide: add bitcoin now, or test the backup by
// recovering the wallet from the sheet first. Andy explains only after the decision.
// Hidden test page for now (/common-mistakes-4-test): nothing is saved.
// PROTOTYPE: English only, hardcoded here; moves to the dictionary (en + th) before shipping.

const DEVICE_WORDS = ['mirror', 'season', 'velvet', 'harbor', 'orbit', 'glimpse', 'sudden', 'table', 'pepper', 'crowd', 'island', 'grape'];
const WRONG_INDEX = 7;
const SHEET_WORDS = DEVICE_WORDS.map((w, i) => (i === WRONG_INDEX ? 'cable' : w));

const COPY = {
  create: 'Press ✓ to create your wallet.',
  write: 'Okay, time to copy the phrase onto your sheet.',
  ask: 'Your words are on the sheet. What next?',
  fund: 'Add bitcoin',
  test: 'Test the backup first',
  first: {
    right: 'Good call. A test recovery would catch this: word 8 says “cable”, the device said “table”.',
    wrong: 'Look at word 8. Your sheet says “cable”, the device said “table”.',
  },
  rest: [
    'One wrong word, and the sheet can’t bring your bitcoin back.',
    'After writing the words, reset the device and recover it from your sheet. Add bitcoin only once that works.',
  ],
  lesson: 'Test your backup by recovering from it.',
  title: 'The wrong word',
  kicker: { right: 'Case solved', wrong: 'Case closed' },
  backToRoadmap: 'Back to roadmap',
  sheetTitle: 'Recovery phrase',
} as const;

type Step = 'create' | 'write' | 'writing' | 'decide' | 'explain-0' | 'explain-1' | 'explain-2' | 'end';
type Verdict = 'right' | 'wrong';

export default function MistakeCase4({ onClose }: { onClose: () => void }) {
  const { t } = useI18n();
  const [step, setStep] = useState<Step>('create');
  const [written, setWritten] = useState(0);
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stageRef = useFitScale();

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  // Copying: one word inks in every 320ms, lit on the device as it goes.
  useEffect(() => {
    if (step !== 'writing') return;
    if (written >= DEVICE_WORDS.length) {
      timer.current = setTimeout(() => setStep('decide'), 500);
      return;
    }
    timer.current = setTimeout(() => setWritten((n) => n + 1), 320);
  }, [step, written]);

  const explaining = step === 'explain-0' || step === 'explain-1' || step === 'explain-2';
  const message = (() => {
    switch (step) {
      case 'create': return COPY.create;
      case 'write':
      case 'writing': return COPY.write;
      case 'explain-0': return COPY.first[verdict ?? 'right'];
      case 'explain-1': return COPY.rest[0];
      case 'explain-2': return COPY.rest[1];
      case 'end': return COPY.lesson;
      default: return '';
    }
  })();
  const bubbleKey = step === 'writing' ? 'write' : step;
  const { displayed, done, skip } = useTypewriter(message, 6, bubbleKey);
  const canContinue = done && (explaining || step === 'write');

  const handleContinue = useCallback(() => {
    if (!done) {
      skip();
      return;
    }
    if (step === 'write') setStep('writing');
    else if (step === 'explain-0') setStep('explain-1');
    else if (step === 'explain-1') setStep('explain-2');
    else if (step === 'explain-2') setStep('end');
  }, [done, skip, step]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const target = e.target as HTMLElement | null;
      if (target?.tagName === 'BUTTON' && !target.classList.contains('bubble-next')) return;
      e.preventDefault();
      handleContinue();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleContinue]);

  // The device's ✓ creates the wallet: its 12 words appear.
  const createWallet = () => {
    if (step !== 'create' || !done) return;
    setStep('write');
  };

  const decide = (v: Verdict) => {
    setVerdict(v);
    setStep('explain-0');
  };

  const marked = explaining;
  const half = DEVICE_WORDS.length / 2;
  const wordRow = (word: string, i: number) => (
    <div
      key={i}
      className={`hw-word-row${step === 'writing' && i === written - 1 ? ' is-copying' : ''}${marked && i === WRONG_INDEX ? ' mc4-word-right' : ''}`}
    >
      <span className="hw-word-num">{i + 1}.</span>
      <span className="hw-word-text">{word}</span>
    </div>
  );

  return (
    <main className="scenario-page scenario-page-fit lesson-fit mistake-page">
      <div className="scenario-mentor-layout">
        <div ref={stageRef} className="mc-stage fit-slot">
          <div className="mc-stage-inner">
            {step !== 'end' ? (
              <div className={`hw-copy-row has-sheet sheet-open mc4-row${marked ? ' is-marked' : ''}`}>
                <div className="hw-wallet-stage">
                  <div className="hw-wallet-device">
                    <div className="hw-power-led on" />
                    <div className="hw-wallet-bezel">
                      <div className="hw-wallet-screen">
                        {step === 'create' && (
                          <div className="hw-screen-text">
                            <span className="hw-screen-title">Create wallet</span>
                            <p className="hw-screen-body">
                              You will receive a 12-word recovery phrase. Write it down on paper — never photograph or type it on a computer.
                            </p>
                          </div>
                        )}
                        {step !== 'create' && (
                          <div className="hw-screen-text hw-screen-words-all">
                            <span className="hw-screen-title">Your recovery phrase</span>
                            <div className="hw-words-grid">
                              <div className="hw-words-column">{DEVICE_WORDS.slice(0, half).map((w, i) => wordRow(w, i))}</div>
                              <div className="hw-words-column">{DEVICE_WORDS.slice(half).map((w, i) => wordRow(w, i + half))}</div>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="hw-controls">
                      <button className="hw-btn hw-btn-power on" type="button" disabled aria-label="Power">
                        <Power size={16} strokeWidth={2.4} />
                      </button>
                      <div className="hw-controls-dpad">
                        <button className="hw-btn hw-btn-nav" type="button" disabled aria-label="Up"><ChevronUp size={18} strokeWidth={2.4} /></button>
                        <button className="hw-btn hw-btn-nav" type="button" disabled aria-label="Down"><ChevronDown size={18} strokeWidth={2.4} /></button>
                      </div>
                      <div className="hw-controls-actions">
                        <button className="hw-btn hw-btn-nav hw-btn-cancel" type="button" disabled aria-label="Cancel"><X size={16} strokeWidth={2.4} /></button>
                        <button
                          className={`hw-btn hw-btn-nav hw-btn-enter${step === 'create' && done ? ' mc4-pulse' : ''}`}
                          type="button"
                          onClick={createWallet}
                          disabled={step !== 'create' || !done}
                          aria-label="Confirm"
                        ><Check size={18} strokeWidth={2.6} /></button>
                      </div>
                    </div>
                  </div>
                  <div className="hw-device-label">{t.common.captionHardwareWallet}</div>
                </div>

                <div className="mc4-sheet">
                  <RecoverySheetPaper
                    title={COPY.sheetTitle}
                    words={SHEET_WORDS}
                    written={written}
                    inking={step === 'writing'}
                    className={marked ? 'mc4-paper-marked' : ''}
                  />
                </div>
              </div>
            ) : (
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

        {step === 'decide' ? (
          <div className="mc-choices" role="group" aria-label={COPY.ask}>
            <p className="mc-choices-ask">{COPY.ask}</p>
            <div className="mc-choices-buttons">
              <button type="button" className="knowledge-check-submit" onClick={() => decide('wrong')}>
                {COPY.fund}
              </button>
              <button type="button" className="knowledge-check-option mc-something-wrong" onClick={() => decide('right')}>
                <span>{COPY.test}</span>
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
              <div className="mentor-bubble-content" key={bubbleKey}>
                <span className="mentor-bubble-name">Andy</span>
                <div className="mentor-bubble-text-wrap">
                  <p className="mentor-bubble-text-ghost">{message}</p>
                  <p className="mentor-bubble-text">
                    {displayed}
                    {!done && <span className="typewriter-cursor" />}
                  </p>
                </div>
              </div>
              {step !== 'end' && (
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
              )}
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
