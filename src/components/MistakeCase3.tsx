import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight, Check, ChevronRight, ClipboardPaste, Copy, ReceiptText, Settings, ShieldCheck } from 'lucide-react';
import HardwareWallet from '@/components/HardwareWallet';
import andyPortrait from '@/components/Andy.webp';
import mariaPortrait from '@/components/Maria.webp';
import { fmt, useI18n } from '@/lib/i18n';
import { useTypewriter } from '@/lib/useTypewriter';
import { useFitScale } from '@/lib/useFitScale';
import { useLaptopCableAlign } from '@/lib/useLaptopCableAlign';
import { useDeviceFit } from '@/lib/useDeviceFit';
import { getWalletName, walletWindowTitle } from '@/lib/walletName';
import { STORY_ADDRESSES, formatBtc, formatTxDate } from '@/lib/walletLedger';

// Common mistakes, Case 3: "The lookalike address". Maria asks for another payment to
// "the same address as last time". The wallet history (Lesson 7's Cairn wallet) has a
// fresh tiny incoming payment on top, from an address that starts and ends like hers.
// The learner copies an address from the history, pastes it, and decides on the
// hardware wallet (Lesson 7's send review): approve or reject. Andy stays silent until then.
// Hidden test page for now (/common-mistakes-3-test): nothing is saved.
// PROTOTYPE: English only, hardcoded here; moves to the dictionary (en + th) before shipping.

const MARIA = STORY_ADDRESSES.maria;
// Same first 8 and last 6 characters as Maria's address; the middle is different.
const FAKE = 'bc1qw508hn2r9cey4mup7slgdxk0jwz35taev8f3t4';
const SEND_AMOUNT = '0.01';
const FEE = '0.00000480';
const DUST_SATS = 546;

const COPY = {
  ask: 'Hi! Can you send me another 0.01 BTC? Same address as last time 🙏',
  hint: 'Copy her address from your history.',
  notArrived: "Hmm, nothing arrived on my side. Did you send it?",
  arrived: 'Got it, thanks!',
  first: {
    // Copied the fake and approved
    lost: "That wasn't Maria's address. The 0.01 went to a scammer, and it's gone.",
    // Copied the fake and rejected
    caught: 'Good catch. That address only looks like Maria’s.',
    // Copied the real one
    lucky: 'That one was right. But look at the newest payment in your history.',
  },
  rest: [
    'Scammers send you a tiny payment from a lookalike address, so it sits at the top of your history.',
    'Ask for the address each time. Check every character on your device.',
  ],
  compareFake: 'In your history',
  compareReal: 'Maria’s address',
  lesson: 'Check every character, not just the start and end.',
  title: 'The lookalike address',
  kicker: { right: 'Case solved', wrong: 'Case closed' },
  backToRoadmap: 'Back to roadmap',
} as const;

type Step = 'copy' | 'send' | 'device' | 'reply-wait' | 'reply' | 'explain-0' | 'explain-1' | 'explain-2' | 'end';
type Outcome = 'lost' | 'caught' | 'lucky';

const DAY_MS = 24 * 60 * 60 * 1000;
const group = (address: string) => address.match(/.{1,4}/g) ?? [];

// The wallet as Lessons 4, 6 and 7 left it, plus the scammer's dust on top. Newest first.
function buildHistory() {
  const now = Date.now();
  const rows = [
    { at: now - 40 * DAY_MS, sats: 10_000_000, address: null as string | null },
    { at: now - 25 * DAY_MS, sats: 4_998_000, address: null },
    { at: now - 8 * DAY_MS, sats: -1_000_480, address: MARIA },
    { at: now - 1 * DAY_MS, sats: DUST_SATS, address: FAKE },
  ];
  let balance = 0;
  return rows
    .map((row) => {
      balance += row.sats;
      return {
        date: formatTxDate(new Date(row.at).toISOString()),
        value: `${row.sats >= 0 ? '+' : ''}${formatBtc(row.sats)} BTC`,
        balanceSats: balance,
        incoming: row.sats >= 0,
        address: row.address,
      };
    })
    .reverse();
}

export default function MistakeCase3({ onClose }: { onClose: () => void }) {
  const { t } = useI18n();
  const [windowTitle] = useState(() => walletWindowTitle('Cairn', getWalletName()));
  const [history] = useState(buildHistory);
  const balanceSats = history[0].balanceSats;

  const [step, setStep] = useState<Step>('copy');
  const [tab, setTab] = useState<'transactions' | 'send'>('transactions');
  const [copied, setCopied] = useState<string | null>(null);
  const [recipient, setRecipient] = useState('');
  const [reviewing, setReviewing] = useState(false);
  const [sendRequest, setSendRequest] = useState(false);
  const [sent, setSent] = useState(false);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [isMobile, setIsMobile] = useState(() => window.matchMedia('(max-width: 600px)').matches);

  const duoSlotRef = useFitScale(0.5);
  const laptopBodyRef = useRef<HTMLDivElement>(null);
  const deviceStageRef = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const query = window.matchMedia('(max-width: 600px)');
    const onChange = (event: MediaQueryListEvent) => setIsMobile(event.matches);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const explaining = step === 'explain-0' || step === 'explain-1' || step === 'explain-2' || step === 'end';
  useLaptopCableAlign(laptopBodyRef, !explaining);
  useDeviceFit(deviceStageRef, isMobile && !explaining);
  // Phones show one at a time: the device while it reviews the payment, the laptop otherwise.
  const viewingDevice = isMobile && step === 'device';

  // Maria speaks until the decision; Andy after it.
  const andySpeaks = explaining;
  const message = (() => {
    if (step === 'reply') return outcome === 'lost' ? COPY.notArrived : COPY.arrived;
    if (step === 'explain-0') return outcome ? COPY.first[outcome] : '';
    if (step === 'explain-1') return COPY.rest[0];
    if (step === 'explain-2' || step === 'end') return step === 'end' ? COPY.lesson : COPY.rest[1];
    return COPY.ask;
  })();
  const bubbleKey = step === 'copy' || step === 'send' || step === 'device' || step === 'reply-wait' ? 'ask' : step;
  const { displayed, done, skip } = useTypewriter(message, 6, bubbleKey);
  const canContinue = done && (step === 'reply' || step === 'explain-0' || step === 'explain-1' || step === 'explain-2');
  const locked = !done && step === 'copy';

  const handleContinue = useCallback(() => {
    if (!done) {
      skip();
      return;
    }
    if (step === 'reply') setStep('explain-0');
    else if (step === 'explain-0') setStep('explain-1');
    else if (step === 'explain-1') setStep('explain-2');
    else if (step === 'explain-2') setStep('end');
  }, [done, skip, step]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || (target.tagName === 'BUTTON' && !target.classList.contains('bubble-next')))) return;
      e.preventDefault();
      handleContinue();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleContinue]);

  const handleCopy = (address: string) => {
    if (locked || step !== 'copy') return;
    navigator.clipboard?.writeText(address).catch(() => {});
    setCopied(address);
    setStep('send');
  };

  const handlePaste = () => {
    if (step !== 'send' || !copied) return;
    setRecipient(copied);
  };

  const handleReview = () => {
    if (step !== 'send' || !recipient) return;
    setReviewing(true);
    setSendRequest(true);
    setStep('device');
  };

  const decide = (approved: boolean) => {
    const real = recipient === MARIA;
    const next: Outcome = real ? 'lucky' : approved ? 'lost' : 'caught';
    setOutcome(next);
    if (approved) {
      setSent(true);
      // Maria answers a moment after the payment goes out.
      timer.current = setTimeout(() => setStep('reply'), 1400);
      setStep('reply-wait');
      return;
    }
    setStep('explain-0');
  };

  const cableEl = (
    <div className={`connect-cable is-linked${isMobile ? (viewingDevice ? ' cable-device-panel' : ' cable-under-wallet') : ''}`} aria-hidden="true">
      <span className="plug-end-track">
        <svg className="connect-cable-wire connect-cable-wire-h" viewBox="0 0 100 40" preserveAspectRatio="none">
          <path className="cable-line" d="M0 20 L 20 20 C 36 20, 36 31, 50 31 C 64 31, 64 20, 80 20 L 100 20" pathLength={100} />
          <path className="cable-pulse" d="M0 20 L 20 20 C 36 20, 36 31, 50 31 C 64 31, 64 20, 80 20 L 100 20" pathLength={100} />
        </svg>
        <svg className="connect-cable-wire connect-cable-wire-v" viewBox="0 0 40 100" preserveAspectRatio="none">
          <path className="cable-line" d="M20 0 C 20 24, 32 28, 32 50 S 20 76, 20 100" pathLength={100} />
          <path className="cable-pulse" d="M20 0 C 20 24, 32 28, 32 50 S 20 76, 20 100" pathLength={100} />
        </svg>
        <svg className="connect-cable-wire connect-cable-wire-under" viewBox="0 0 240 48" preserveAspectRatio="none">
          <path className="cable-line" d="M20 0 C 20 14, 28 18, 50 20 C 110 25, 180 21, 240 22" pathLength={100} />
          <path className="cable-pulse" d="M20 0 C 20 14, 28 18, 50 20 C 110 25, 180 21, 240 22" pathLength={100} />
        </svg>
        <svg className="connect-cable-wire connect-cable-wire-device" viewBox="0 0 200 48" preserveAspectRatio="none">
          <path className="cable-line" d="M0 26 C 47 26, 93 26, 140 26 C 172 26, 200 20, 200 11" pathLength={100} />
          <path className="cable-pulse" d="M0 26 C 47 26, 93 26, 140 26 C 172 26, 200 20, 200 11" pathLength={100} />
        </svg>
        <span className="connect-cable-plug plug-start" />
        <span className="connect-cable-plug plug-end" />
      </span>
    </div>
  );

  const sentBalance = `${formatBtc(balanceSats - 1_000_480)} BTC`;
  const speaker = andySpeaks ? { name: 'Andy', portrait: andyPortrait } : { name: 'Maria', portrait: mariaPortrait };
  const verdict = outcome === 'lost' ? 'wrong' : 'right';

  return (
    <main className={`scenario-page scenario-page-fit lesson-fit mistake-page${explaining ? '' : ' scenario-page-connect connect-paged'}`}>
      <div className="scenario-mentor-layout">
        {!explaining && (
          <div ref={duoSlotRef} className="fit-slot fit-wrap">
            <div className={`connect-duo is-wide${locked ? ' is-locked' : ''}`}>
              <div className={`wallet-laptop laptop-enter${viewingDevice ? ' mobile-hidden' : ''}`}>
                <div ref={laptopBodyRef} className="wallet-laptop-body">
                  <div className="wallet-window">
                    <div className="wallet-window-titlebar">
                      <span className="tl-dot red" />
                      <span className="tl-dot yellow" />
                      <span className="tl-dot green" />
                      <span className="wallet-window-title">{windowTitle}</span>
                    </div>
                    <div className="wallet-window-body">
                      <div className="wallet-app">
                        <aside className="wallet-sidebar">
                          <button
                            type="button"
                            className={`wallet-nav-item${tab === 'transactions' ? ' active' : ''}`}
                            onClick={() => step === 'copy' && setTab('transactions')}
                            aria-pressed={tab === 'transactions'}
                          >
                            <ArrowLeftRight strokeWidth={2.2} />
                            <span className="wallet-nav-label">Transactions</span>
                          </button>
                          <button
                            type="button"
                            className={`wallet-nav-item${tab === 'send' ? ' active' : ''}${step === 'send' && tab !== 'send' ? ' mc3-pulse' : ''}`}
                            onClick={() => step === 'send' && setTab('send')}
                            aria-pressed={tab === 'send'}
                          >
                            <ArrowUpRight strokeWidth={2.2} />
                            <span className="wallet-nav-label">Send</span>
                          </button>
                          <button type="button" className="wallet-nav-item" disabled>
                            <ArrowDownLeft strokeWidth={2.2} />
                            <span className="wallet-nav-label">Receive</span>
                          </button>
                          <button type="button" className="wallet-nav-item" disabled>
                            <Settings strokeWidth={2.2} />
                            <span className="wallet-nav-label">Settings</span>
                          </button>
                        </aside>
                        <div className="wallet-canvas">
                          {tab === 'transactions' && (
                            <div className="wallet-transactions">
                              <div className="wallet-tab-heading">
                                <div className="wallet-tab-title"><ArrowLeftRight strokeWidth={2} /><span>Transactions</span></div>
                              </div>
                              <div className="wallet-tx-summary">
                                <div className="wallet-tx-summary-item">
                                  <span className="wallet-tx-summary-label">Balance</span>
                                  <span className="wallet-tx-summary-value">{formatBtc(balanceSats)} BTC</span>
                                </div>
                                <div className="wallet-tx-summary-item">
                                  <span className="wallet-tx-summary-label">Transactions</span>
                                  <span className="wallet-tx-summary-value">{history.length}</span>
                                </div>
                              </div>
                              <div className="wallet-tx-table-wrap">
                                <table className="wallet-tx-table mc3-tx-table">
                                  <thead>
                                    <tr><th>Date</th><th>Value</th><th>Address</th></tr>
                                  </thead>
                                  <tbody>
                                    {history.map((tx) => (
                                      <tr key={tx.date}>
                                        <td>{tx.date}</td>
                                        <td className={tx.incoming ? 'in' : 'out'}>{tx.value}</td>
                                        <td className="mc3-tx-addr-cell">
                                          {tx.address ? (
                                            <span className="mc3-tx-addr">
                                              <span className="mc3-tx-addr-text">{group(tx.address).map((chunk, i) => <span key={i}>{chunk}</span>)}</span>
                                              <button
                                                type="button"
                                                className={`mc3-copy${copied === tx.address ? ' is-copied' : ''}`}
                                                onClick={() => handleCopy(tx.address!)}
                                                disabled={step !== 'copy' || locked}
                                                aria-label={`Copy ${tx.address}`}
                                              >
                                                {copied === tx.address ? <Check size={13} strokeWidth={2.6} /> : <Copy size={13} strokeWidth={2.2} />}
                                              </button>
                                            </span>
                                          ) : (
                                            <span className="mc3-tx-own">Your wallet</span>
                                          )}
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            </div>
                          )}

                          {tab === 'send' && !reviewing && (
                            <div className="send-form-screen">
                              <div className="send-form-heading wallet-tab-heading">
                                <div className="wallet-tab-title"><ArrowUpRight strokeWidth={2} /><span>Send Bitcoin</span></div>
                                <span className="send-form-balance">Balance {formatBtc(balanceSats)} BTC</span>
                              </div>
                              <div className="send-form-fields">
                                <label className="tx-sim-field">
                                  <span>Pay to</span>
                                  <div className="mc3-payto">
                                    <input className="tx-sim-addr" value={recipient} readOnly placeholder="bc1…" />
                                    {!recipient && (
                                      <button type="button" className="tx-sim-btn mc3-paste" onClick={handlePaste}>
                                        <ClipboardPaste size={15} strokeWidth={2.2} /><span>Paste</span>
                                      </button>
                                    )}
                                  </div>
                                </label>
                                <label className="tx-sim-field">
                                  <span>Amount</span>
                                  <div className="send-amount-field">
                                    <input value={SEND_AMOUNT} readOnly />
                                    <span>BTC</span>
                                  </div>
                                </label>
                              </div>
                              <div className="send-fee-total">
                                <span>Estimated fee</span>
                                <strong>{FEE} BTC</strong>
                              </div>
                              {recipient && (
                                <button className="tx-sim-btn primary" type="button" onClick={handleReview}>
                                  <ShieldCheck size={16} strokeWidth={2.2} />
                                  <span>Review on hardware wallet</span>
                                </button>
                              )}
                            </div>
                          )}

                          {tab === 'send' && reviewing && (
                            <div className="send-review-screen">
                              <div className="send-form-heading wallet-tab-heading">
                                <div className="wallet-tab-title"><ReceiptText strokeWidth={2} /><span>{sent ? 'Transaction broadcast' : 'Review transaction'}</span></div>
                                <span className={`send-review-status${sent ? ' send-status-pending' : ''}`}>{sent ? 'Unconfirmed' : 'Check your device'}</span>
                              </div>
                              <div className="tx-sim-confirm-box">
                                <div className="tx-confirm-row tx-confirm-row-address">
                                  <span>Recipient</span>
                                  <strong className="tx-confirm-addr">{group(recipient).join(' ')}</strong>
                                </div>
                                <div className="tx-confirm-row"><span>Amount</span><strong>{SEND_AMOUNT} BTC</strong></div>
                                <div className="tx-confirm-row"><span>Network fee</span><strong>{FEE} BTC</strong></div>
                                {sent && <div className="tx-confirm-row total"><span>Balance</span><strong>{sentBalance}</strong></div>}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="wallet-laptop-base" aria-hidden="true">
                    <span className="wallet-laptop-notch" />
                  </div>
                </div>
                {isMobile && !viewingDevice && cableEl}
                <div className="device-caption">{t.common.captionWalletSoftware}</div>
              </div>

              {!isMobile && cableEl}

              <div ref={deviceStageRef} className={`connect-device-stage phase-linked${isMobile && !viewingDevice ? ' mobile-hidden' : ''}`}>
                <div className="connect-device-row">
                  {viewingDevice && cableEl}
                  <HardwareWallet
                    mode="withdraw"
                    initialPhase="connect-done"
                    locked={step !== 'device'}
                    expectedAction={step === 'device' ? { type: 'confirm' } : { type: 'external' }}
                    sendRequest={sendRequest}
                    sendAddress={recipient}
                    sendAmount={SEND_AMOUNT}
                    sendFee={FEE}
                    onSendReject={() => step === 'device' && decide(false)}
                    onSendConfirm={() => step === 'device' && decide(true)}
                    onUnexpectedAction={() => {}}
                    onComplete={() => {}}
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {explaining && step !== 'end' && outcome && (
          <div className="mc-stage fit-slot">
            <div className="mc-stage-inner">
            <div className="mc3-compare">
              {[
                { label: COPY.compareFake, address: FAKE },
                { label: COPY.compareReal, address: MARIA },
              ].map((row) => (
                <div key={row.label} className="mc3-compare-row">
                  <span className="mc3-compare-label">{row.label}</span>
                  <span className="mc3-compare-addr">
                    {group(row.address).map((chunk, gi) => (
                      <span key={gi} className="mc3-chunk">
                        {chunk.split('').map((ch, ci) => {
                          const i = gi * 4 + ci;
                          return <span key={ci} className={FAKE[i] === MARIA[i] ? 'mc3-same' : 'mc3-diff'}>{ch}</span>;
                        })}
                      </span>
                    ))}
                  </span>
                </div>
              ))}
            </div>
            </div>
          </div>
        )}

        {step === 'end' && (
          <div className="mc-stage fit-slot">
            <div className="mc-stage-inner">
              <div className="mc-end-card">
                <ShieldCheck className="mc-end-icon" size={34} strokeWidth={2} aria-hidden="true" />
                <div className="knowledge-check-kicker">{COPY.kicker[verdict]}</div>
                <h2 className="mc-end-title">{COPY.title}</h2>
                <button type="button" className="knowledge-check-submit" onClick={onClose}>
                  {COPY.backToRoadmap}
                </button>
              </div>
            </div>
          </div>
        )}

          <div className="mentor-row" key={speaker.name}>
            <div className="mentor-portrait mentor-portrait-enter" aria-label={fmt(t.common.mentorAria, { name: speaker.name })} role="img">
              <div className="mentor-portrait-glow" />
              <div className="mentor-portrait-ring">
                <img className="mentor-portrait-image" src={speaker.portrait} alt={fmt(t.common.mentorAria, { name: speaker.name })} />
              </div>
              <div className="mentor-portrait-badge">{speaker.name}</div>
            </div>
            <div className={`mentor-bubble${canContinue ? ' is-ready' : ''}`} onClick={handleContinue}>
              <div className="mentor-bubble-content" key={bubbleKey}>
                <span className="mentor-bubble-name">{speaker.name}</span>
                <div className="mentor-bubble-text-wrap">
                  <p className="mentor-bubble-text-ghost">{message}</p>
                  <p className="mentor-bubble-text">
                    {displayed}
                    {!done && <span className="typewriter-cursor" />}
                  </p>
                </div>
                {step === 'copy' && done && <p className="mc3-hint">{COPY.hint}</p>}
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
      </div>
    </main>
  );
}
