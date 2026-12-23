import { useCallback, useEffect, useState } from 'react';
import { BadgeCheck, CheckCircle2, ChevronRight, ShieldCheck, Wifi, XCircle } from 'lucide-react';
import andyPortrait from '@/components/Andy.webp';
import { fmt, useI18n } from '@/lib/i18n';
import { useTypewriter } from '@/lib/useTypewriter';

// Common mistakes, Case 2: "The support message". The learner asked for help in a Bitcoin
// group chat; a "support agent" messages them privately and asks for their 12 words.
// Unlike a lesson, Andy stays silent while the case plays: the messages arrive on a phone
// and the learner picks a reply inside the chat. Andy only speaks after a pick, to say why
// it's wrong or right. Solving it tags the red flags in the chat.
// Hidden test page for now (/common-mistakes-2-test): nothing is saved.
// PROTOTYPE: English only, hardcoded here; moves to the dictionary (en + th) before shipping.

type ReplyId = 'send' | 'link' | 'ask' | 'block';
type WrongId = Exclude<ReplyId, 'block'>;
const REPLIES: ReplyId[] = ['send', 'link', 'ask', 'block'];
const CORRECT: ReplyId = 'block';

const COPY = {
  setup: 'Your balance looks wrong, so you asked for help in a Bitcoin group chat. Then this message arrives.',
  sender: 'Bastion Support',
  online: 'online',
  messages: [
    { text: "Hi! 👋 We're Bastion Support. We saw your post in the group.", flag: 'Messaged you first' },
    { text: 'Your wallet needs a quick re-sync to show your balance.', flag: null },
    { text: 'Enter your 12-word recovery phrase here to restore it: bastion-wallet-support.com/sync', flag: 'Asks for your 12 words' },
    { text: 'Please do it within 30 minutes, or your funds may be locked.', flag: 'Rushes you' },
  ],
  replyPrompt: 'Your reply',
  replies: {
    send: 'Send my 12 words',
    link: 'Open the link',
    ask: 'Ask if they’re really support',
    block: 'Block and report them',
  },
  why: {
    send: 'Never. Anyone with your 12 words can take all your bitcoin.',
    link: "That site is fake. It's built to steal your 12 words.",
    ask: "They'll just say yes. Asking for your words is already the scam.",
  },
  blocked: 'You blocked Bastion Support',
  solved: [
    'Right. Real support never messages you first, and never asks for your 12 words.',
    'Your 12 words go into your hardware wallet only. Nowhere else.',
  ],
  lesson: 'Anyone who asks for your 12 words is a scammer.',
  title: 'The support message',
  solvedKicker: 'Case solved',
  backToRoadmap: 'Back to roadmap',
} as const;

const MESSAGE_GAP_MS = 1100;

type Step = 'reading' | 'reply' | 'solved-0' | 'solved-1' | 'end';

export default function MistakeCase2({ onClose }: { onClose: () => void }) {
  const { t } = useI18n();

  const [step, setStep] = useState<Step>('reading');
  const [shown, setShown] = useState(0);
  const [wrong, setWrong] = useState<WrongId | null>(null);
  const [tried, setTried] = useState<WrongId[]>([]);
  const [attempt, setAttempt] = useState(0);

  // The messages arrive one at a time, then the replies show.
  useEffect(() => {
    if (step !== 'reading') return;
    if (shown >= COPY.messages.length) {
      const id = setTimeout(() => setStep('reply'), 500);
      return () => clearTimeout(id);
    }
    const id = setTimeout(() => setShown((n) => n + 1), shown === 0 ? 900 : MESSAGE_GAP_MS);
    return () => clearTimeout(id);
  }, [step, shown]);

  const solved = step === 'solved-0' || step === 'solved-1';
  // Andy stays silent until the learner has picked a reply.
  const andySpeaks = wrong !== null || solved || step === 'end';
  const mentorMessage = (() => {
    if (step === 'end') return COPY.lesson;
    if (step === 'solved-0') return COPY.solved[0];
    if (step === 'solved-1') return COPY.solved[1];
    return wrong ? COPY.why[wrong] : '';
  })();
  const bubbleKey = `${step}-${attempt}`;
  const { displayed, done, skip } = useTypewriter(mentorMessage, 6, bubbleKey);
  const canContinue = done && solved;

  const handleContinue = useCallback(() => {
    if (!done) {
      skip();
      return;
    }
    if (step === 'solved-0') setStep('solved-1');
    else if (step === 'solved-1') setStep('end');
  }, [done, skip, step]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const target = e.target as HTMLElement | null;
      if (target?.tagName === 'BUTTON' && !target.classList.contains('bubble-next')) return;
      if (!canContinue && done) return;
      e.preventDefault();
      handleContinue();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  const pick = (id: ReplyId) => {
    if (step !== 'reply') return;
    if (id === CORRECT) {
      setWrong(null);
      setStep('solved-0');
      return;
    }
    setWrong(id as WrongId);
    setTried((list) => (list.includes(id as WrongId) ? list : [...list, id as WrongId]));
    setAttempt((n) => n + 1);
  };

  const showFlags = solved || step === 'end';

  return (
    <main className="scenario-page scenario-page-fit lesson-fit mistake-page">
      <div className="scenario-mentor-layout">
        <div className="mc-stage fit-slot">
          <div className="mc-stage-inner mc2-stage">
            {step !== 'end' ? (
              <>
                <p className="mc2-setup">{COPY.setup}</p>
                <div className="withdraw-phone mc2-phone">
                  <div className="withdraw-phone-notch" />
                  <div className="withdraw-phone-screen mc2-screen">
                    <div className="withdraw-phone-statusbar">
                      <span>9:41</span>
                      <span className="withdraw-phone-statusbar-icons">
                        <Wifi className="withdraw-phone-signal" size={11} strokeWidth={2.5} aria-hidden="true" />
                        <span className="withdraw-phone-battery" />
                      </span>
                    </div>
                    <div className="mc2-chat-header">
                      <span className="mc2-avatar" aria-hidden="true">B</span>
                      <span className="mc2-sender">
                        <strong>
                          {COPY.sender} <BadgeCheck size={14} strokeWidth={2.4} className="mc2-badge" aria-hidden="true" />
                        </strong>
                        <small>{COPY.online}</small>
                      </span>
                    </div>
                    <div className="mc2-chat">
                      {COPY.messages.slice(0, shown).map((m, i) => (
                        <div key={i} className="mc2-msg-wrap">
                          <div className={`mc2-msg${showFlags && m.flag ? ' is-flagged' : ''}`}>{m.text}</div>
                          {showFlags && m.flag && <span className="mc2-flag">⚠ {m.flag}</span>}
                        </div>
                      ))}
                      {step === 'reading' && shown < COPY.messages.length && (
                        <div className="mc2-typing" aria-hidden="true"><span /><span /><span /></div>
                      )}
                      {solved && <div className="mc2-system">{COPY.blocked}</div>}
                    </div>
                    {step === 'reply' && (
                      <div className="mc2-replies" role="group" aria-label={COPY.replyPrompt}>
                        {REPLIES.map((id) => {
                          const isWrong = id !== CORRECT && tried.includes(id as WrongId);
                          return (
                            <button key={id} type="button" className={`mc2-reply${isWrong ? ' is-wrong' : ''}`} onClick={() => pick(id)} disabled={isWrong}>
                              {isWrong && <XCircle size={14} strokeWidth={2.4} aria-hidden="true" />}
                              {COPY.replies[id]}
                            </button>
                          );
                        })}
                      </div>
                    )}
                    {solved && (
                      <div className="mc2-replies">
                        <span className="mc2-reply is-right">
                          <CheckCircle2 size={14} strokeWidth={2.4} aria-hidden="true" /> {COPY.replies.block}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </>
            ) : (
              <div className="mc-end-card">
                <ShieldCheck className="mc-end-icon" size={34} strokeWidth={2} aria-hidden="true" />
                <div className="knowledge-check-kicker">{COPY.solvedKicker}</div>
                <h2 className="mc-end-title">{COPY.title}</h2>
                <button type="button" className="knowledge-check-submit" onClick={onClose}>
                  {COPY.backToRoadmap}
                </button>
              </div>
            )}
          </div>
        </div>

        {andySpeaks && (
          <div className="mentor-row mc2-mentor-in">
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
