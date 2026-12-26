import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight, Check, ClipboardPaste, Copy, ListChecks, ShieldCheck, Usb } from 'lucide-react';
import HardwareWallet from '@/components/HardwareWallet';
import andyPortrait from '@/components/Andy.webp';
import mariaPortrait from '@/components/Maria.webp';
import { RecoverySheetPaper, SheetIcon } from '@/components/RecoverySheet';
import { BagIcon, ItemIcon } from '@/components/BagIcons';
import { fmt, useI18n } from '@/lib/i18n';
import { useTypewriter } from '@/lib/useTypewriter';
import { getSessionMnemonic } from '@/lib/walletSession';
import { STORY_ADDRESSES, formatBtc } from '@/lib/walletLedger';

// Solo mode: one big scenario, no hints. A checklist of jobs, done in any order with the
// learner's own tools (device, laptop, phone, recovery sheet). Each job is struck through
// when its real end state happens; the scenario ends when all are done.
// Hidden test page (/solo-test): nothing is saved.
// PROTOTYPE: English only, hardcoded here; moves to the dictionary (en + th) before shipping.

const RECEIVE = STORY_ADDRESSES.receive;
const BEN = 'bc1q9h7garjqrvnmxl0zp3h4c5kwtfyjvx6g8sd2ne';
const RECEIVE_SATS = 2_000_000;
const SEND_AMOUNT = '0.01';
const SEND_SATS = 1_000_000;
const FEE = '0.00000480';
const FEE_SATS = 480;

const COPY = {
  // Andy's default line, back in the bubble whenever a reaction fades.
  intro: "This one's a test. I'll just watch.",
  emptyHint: 'Open your bag to start.',
  // Andy is there the whole time but only reacts after something happens: never what to do next.
  react: { setup: "Wallet's ready.", receive: 'Payment in.', send: 'Sent.' },
  debrief: {
    checked: 'All done, and you checked the address on your device. Nice work.',
    unchecked: "All done. But you gave Maria an address you never checked on your device.",
  },
  tasks: {
    setup: 'Set up your hardware wallet',
    receive: 'Receive 0.02 BTC from Maria',
    send: 'Send 0.01 BTC to Ben',
  },
  mission: 'Your list',
  tools: { device: 'Hardware wallet', laptop: 'Laptop', phone: 'Phone', sheet: 'Recovery sheet' },
  emptyDesk: '',
  things: 'Your things',
  noWallet: 'No wallet on this device yet.',
  noFunds: 'Not enough funds.',
  maria: {
    ask: 'Hey! I owe you 0.02 BTC. What’s your address?',
    thanks: 'Sent! 🙌',
  },
  ben: { ask: 'Can you send me 0.01 BTC? My address:', thanks: 'Got it, thanks!' },
  pasteReply: 'Paste address',
  endTitle: 'Solo mode complete',
  backToRoadmap: 'Back to roadmap',
} as const;

type TaskId = 'setup' | 'receive' | 'send';
type Tool = 'device' | 'laptop' | 'phone' | 'sheet';
// One scene at a time, like the lessons; the phone and sheet are held up over it.
type Scene = 'device' | 'laptop';
type Overlay = 'phone' | 'sheet';
type DeviceJob = 'idle' | 'verify' | 'send';

const group = (address: string) => address.match(/.{1,4}/g) ?? [];

export default function SoloPrototype({ onClose }: { onClose: () => void }) {
  const { t } = useI18n();
  const [done, setDone] = useState<Record<TaskId, boolean>>({ setup: false, receive: false, send: false });
  const [justDone, setJustDone] = useState<TaskId | null>(null);
  const [scene, setScene] = useState<Scene | null>(null);
  const [overlay, setOverlay] = useState<Overlay | null>(null);
  const [noteOpen, setNoteOpen] = useState(false);
  const [ending, setEnding] = useState(false);

  // Laptop wallet
  const [tab, setTab] = useState<'transactions' | 'send' | 'receive'>('transactions');
  const [balance, setBalance] = useState(0);
  const [clipboard, setClipboard] = useState<string | null>(null);
  const [recipient, setRecipient] = useState('');
  const [verified, setVerified] = useState(false);
  const [deviceJob, setDeviceJob] = useState<DeviceJob>('idle');
  const [sent, setSent] = useState(false);

  // Phone
  const [mariaReplied, setMariaReplied] = useState<string | null>(null);
  const [mariaPaid, setMariaPaid] = useState(false);
  const [benPaid, setBenPaid] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const later = (fn: () => void, ms: number) => timers.current.push(setTimeout(fn, ms));

  // A short reaction from Andy that fades on its own, so nothing waits on Continue.
  const [reaction, setReaction] = useState<string | null>(null);
  const reactionTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (reactionTimer.current) clearTimeout(reactionTimer.current); }, []);

  const complete = useCallback((id: TaskId) => {
    setDone((prev) => (prev[id] ? prev : { ...prev, [id]: true }));
    setJustDone(id);
    setReaction(COPY.react[id]);
    if (reactionTimer.current) clearTimeout(reactionTimer.current);
    reactionTimer.current = setTimeout(() => setReaction(null), 3200);
  }, []);

  const allDone = done.setup && done.receive && done.send;
  useEffect(() => {
    if (!allDone) return;
    const id = setTimeout(() => setEnding(true), 1400);
    return () => clearTimeout(id);
  }, [allDone]);

  const message = ending ? (verified ? COPY.debrief.checked : COPY.debrief.unchecked) : reaction ?? COPY.intro;
  const bubbleKey = ending ? 'end' : reaction ? `react-${reaction}` : 'intro';
  const { displayed, done: typed, skip } = useTypewriter(message, 6, bubbleKey);

  // The things button under Andy's portrait opens a picker, like the recovery sheet's button.
  const [picking, setPicking] = useState(false);
  const pickerRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!picking) return;
    const onDown = (e: MouseEvent) => {
      if (!pickerRef.current?.contains(e.target as Node)) setPicking(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [picking]);

  // Until the bag is first used, it pulses and the empty stage says to open it.
  const [bagUsed, setBagUsed] = useState(false);
  const [hintReady, setHintReady] = useState(false);
  useEffect(() => {
    if (typed) setHintReady(true);
  }, [typed]);

  const pickTool = (tool: Tool) => {
    if (ending) return;
    setPicking(false);
    setBagUsed(true);
    if (tool === 'device' || tool === 'laptop') setScene(tool);
    else setOverlay((prev) => (prev === tool ? null : tool));
  };

  const walletReady = done.setup;

  // New messages light a dot on the phone until it's looked at.
  const messageCount = 2 + (mariaReplied ? 1 : 0) + (mariaPaid ? 1 : 0) + (benPaid ? 1 : 0);
  const [seenMessages, setSeenMessages] = useState(0);
  useEffect(() => {
    if (overlay === 'phone') setSeenMessages(messageCount);
  }, [overlay, messageCount]);
  const unread = overlay !== 'phone' && messageCount > seenMessages;

  const copy = (address: string) => {
    navigator.clipboard?.writeText(address).catch(() => {});
    setClipboard(address);
  };

  const sendToMaria = () => {
    if (!clipboard) return;
    setMariaReplied(clipboard);
    const right = clipboard === RECEIVE;
    later(() => {
      setMariaPaid(true);
      if (right) {
        setBalance((b) => b + RECEIVE_SATS);
        complete('receive');
      }
    }, 1200);
  };

  const reviewSend = () => {
    if (!recipient || balance < SEND_SATS + FEE_SATS) return;
    setDeviceJob('send');
  };

  const onSendConfirm = () => {
    setSent(true);
    setDeviceJob('idle');
    setBalance((b) => b - SEND_SATS - FEE_SATS);
    later(() => {
      setBenPaid(true);
      if (recipient === BEN) complete('send');
    }, 1200);
  };

  const tasks: TaskId[] = ['setup', 'receive', 'send'];
  const doneCount = tasks.filter((id) => done[id]).length;
  const words = getSessionMnemonic() ?? [];

  const note = (
    <div className={`solo-note${noteOpen ? ' is-open' : ''}`}>
      <button type="button" className="solo-note-chip" onClick={() => setNoteOpen((o) => !o)}>
        <ListChecks size={16} strokeWidth={2.2} />
        <span>{COPY.mission} {doneCount}/{tasks.length}</span>
      </button>
      <div className="solo-note-paper">
        <div className="solo-note-title">{COPY.mission}</div>
        <ul className="solo-note-list">
          {tasks.map((id) => (
            <li key={id} className={`${done[id] ? 'is-done' : ''}${justDone === id ? ' is-new' : ''}`}>
              <span className="solo-note-box">{done[id] && <Check size={13} strokeWidth={3} />}</span>
              <span className="solo-note-text"><span>{COPY.tasks[id]}</span></span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );

  const device = (
    <div className="solo-item solo-item-device">
      {!done.setup ? (
        <HardwareWallet key="setup" mode="setup" onComplete={() => complete('setup')} onUnexpectedAction={() => {}} />
      ) : (
        <HardwareWallet
          key={`job-${deviceJob}-${verified}-${sent}`}
          mode="withdraw"
          initialPhase="connect-done"
          verifyRequest={deviceJob === 'verify'}
          verifyAddress={RECEIVE}
          onVerifyConfirm={() => {
            setVerified(true);
            later(() => setDeviceJob('idle'), 900);
          }}
          onVerifyReject={() => setDeviceJob('idle')}
          sendRequest={deviceJob === 'send'}
          sendAddress={recipient}
          sendAmount={SEND_AMOUNT}
          sendFee={FEE}
          onSendConfirm={onSendConfirm}
          onSendReject={() => setDeviceJob('idle')}
          onUnexpectedAction={() => {}}
          onComplete={() => {}}
        />
      )}
    </div>
  );

  const laptopCanvas = !done.setup ? (
    <div className="solo-laptop-empty"><Usb size={28} strokeWidth={1.8} /><span>{COPY.noWallet}</span></div>
  ) : tab === 'transactions' ? (
    <div className="wallet-transactions">
      <div className="wallet-tab-heading">
        <div className="wallet-tab-title"><ArrowLeftRight strokeWidth={2} /><span>Transactions</span></div>
      </div>
      <div className="wallet-tx-summary">
        <div className="wallet-tx-summary-item">
          <span className="wallet-tx-summary-label">Balance</span>
          <span className="wallet-tx-summary-value">{formatBtc(balance)} BTC</span>
        </div>
      </div>
    </div>
  ) : tab === 'receive' ? (
    <div className="send-form-screen">
      <div className="send-form-heading wallet-tab-heading">
        <div className="wallet-tab-title"><ArrowDownLeft strokeWidth={2} /><span>Receive</span></div>
      </div>
      <div className="solo-addr-box">
        <span className="solo-addr">{group(RECEIVE).join(' ')}</span>
        <button type="button" className={`mc3-copy${clipboard === RECEIVE ? ' is-copied' : ''}`} onClick={() => copy(RECEIVE)} aria-label="Copy address">
          {clipboard === RECEIVE ? <Check size={13} strokeWidth={2.6} /> : <Copy size={13} strokeWidth={2.2} />}
        </button>
      </div>
      <button className="tx-sim-btn primary" type="button" onClick={() => setDeviceJob('verify')} disabled={verified || deviceJob === 'verify'}>
        <ShieldCheck size={16} strokeWidth={2.2} />
        <span>{verified ? 'Verified on device' : 'Verify on device'}</span>
      </button>
    </div>
  ) : (
    <div className="send-form-screen">
      <div className="send-form-heading wallet-tab-heading">
        <div className="wallet-tab-title"><ArrowUpRight strokeWidth={2} /><span>Send Bitcoin</span></div>
        <span className="send-form-balance">Balance {formatBtc(balance)} BTC</span>
      </div>
      {sent ? (
        <div className="tx-sim-confirm-box">
          <div className="tx-confirm-row tx-confirm-row-address"><span>Sent to</span><strong className="tx-confirm-addr">{group(recipient).join(' ')}</strong></div>
          <div className="tx-confirm-row"><span>Amount</span><strong>{SEND_AMOUNT} BTC</strong></div>
        </div>
      ) : (
        <>
          <div className="send-form-fields">
            <label className="tx-sim-field">
              <span>Pay to</span>
              <div className="mc3-payto">
                <input className="tx-sim-addr" value={recipient} readOnly placeholder="bc1…" />
                {!recipient && clipboard && (
                  <button type="button" className="tx-sim-btn mc3-paste" onClick={() => setRecipient(clipboard)}>
                    <ClipboardPaste size={15} strokeWidth={2.2} /><span>Paste</span>
                  </button>
                )}
              </div>
            </label>
            <label className="tx-sim-field">
              <span>Amount</span>
              <div className="send-amount-field"><input value={SEND_AMOUNT} readOnly /><span>BTC</span></div>
            </label>
          </div>
          {balance < SEND_SATS + FEE_SATS ? (
            <p className="solo-warn">{COPY.noFunds}</p>
          ) : (
            recipient && (
              <button className="tx-sim-btn primary" type="button" onClick={reviewSend} disabled={deviceJob === 'send'}>
                <ShieldCheck size={16} strokeWidth={2.2} /><span>Review on hardware wallet</span>
              </button>
            )
          )}
        </>
      )}
    </div>
  );

  const laptop = (
    <div className="solo-item solo-item-laptop">
      <div className="wallet-laptop">
        <div className="wallet-laptop-body">
          <div className="wallet-window">
            <div className="wallet-window-titlebar">
              <span className="tl-dot red" /><span className="tl-dot yellow" /><span className="tl-dot green" />
              <span className="wallet-window-title">Cairn</span>
            </div>
            <div className="wallet-window-body">
              <div className="wallet-app">
                <aside className="wallet-sidebar">
                  {([
                    ['transactions', ArrowLeftRight, 'Transactions'],
                    ['send', ArrowUpRight, 'Send'],
                    ['receive', ArrowDownLeft, 'Receive'],
                  ] as const).map(([id, Icon, label]) => (
                    <button key={id} type="button" className={`wallet-nav-item${tab === id ? ' active' : ''}`} onClick={() => setTab(id)} disabled={!walletReady}>
                      <Icon strokeWidth={2.2} />
                      <span className="wallet-nav-label">{label}</span>
                    </button>
                  ))}
                </aside>
                <div className="wallet-canvas">{laptopCanvas}</div>
              </div>
            </div>
          </div>
          <div className="wallet-laptop-base" aria-hidden="true"><span className="wallet-laptop-notch" /></div>
        </div>
        <div className="device-caption">{t.common.captionWalletSoftware}</div>
      </div>
    </div>
  );

  const phone = (
    <div className="solo-item solo-item-phone">
      <div className="solo-phone">
        <div className="solo-phone-screen">
          <div className="solo-chat">
            <div className="solo-chat-head"><img src={mariaPortrait} alt="" /><span>Maria</span></div>
            <p className="solo-msg">{COPY.maria.ask}</p>
            {mariaReplied ? (
              <p className="solo-msg is-mine">{mariaReplied}</p>
            ) : (
              clipboard && (
                <button type="button" className="tx-sim-btn solo-reply" onClick={sendToMaria}>
                  <ClipboardPaste size={14} strokeWidth={2.2} /><span>{COPY.pasteReply}</span>
                </button>
              )
            )}
            {mariaPaid && <p className="solo-msg">{COPY.maria.thanks}</p>}
          </div>
          <div className="solo-chat">
            <div className="solo-chat-head"><span className="solo-avatar">B</span><span>Ben</span></div>
            <p className="solo-msg">
              {COPY.ben.ask}
              <span className="solo-msg-addr">{BEN}</span>
              <button type="button" className={`mc3-copy${clipboard === BEN ? ' is-copied' : ''}`} onClick={() => copy(BEN)} aria-label="Copy Ben's address">
                {clipboard === BEN ? <Check size={13} strokeWidth={2.6} /> : <Copy size={13} strokeWidth={2.2} />}
              </button>
            </p>
            {benPaid && <p className="solo-msg">{COPY.ben.thanks}</p>}
          </div>
        </div>
      </div>
      <div className="device-caption">{COPY.tools.phone}</div>
    </div>
  );

  const sheet = (
    <div className="solo-item solo-item-sheet">
      <RecoverySheetPaper title={t.common.recoverySheet.title} words={words.length ? words : Array(12).fill('')} written={done.setup ? words.length : 0} />
    </div>
  );

  const toolIcons: Record<Tool, JSX.Element> = {
    device: <ItemIcon item="device" />,
    laptop: <ItemIcon item="laptop" />,
    phone: <ItemIcon item="phone" />,
    sheet: <SheetIcon />,
  };
  const order: Tool[] = ['device', 'laptop', 'phone', 'sheet'];

  return (
    <main className="scenario-page scenario-page-fit lesson-fit solo-page">
      <div className="scenario-mentor-layout">
        <div className="solo-stage">
          {!ending && note}
          {ending ? (
            <div className="mc-end-card solo-end">
              <ShieldCheck className="mc-end-icon" size={34} strokeWidth={2} aria-hidden="true" />
              <div className="knowledge-check-kicker">{COPY.endTitle}</div>
              <ul className="solo-note-list">
                {tasks.map((id) => <li key={id} className="is-done"><span className="solo-note-text"><span>{COPY.tasks[id]}</span></span></li>)}
              </ul>
              <button type="button" className="knowledge-check-submit" onClick={onClose}>{COPY.backToRoadmap}</button>
            </div>
          ) : (
            <>
              {/* Keyed so the device keeps its state when the laptop joins or leaves it. */}
              <div className={`solo-desk${scene === 'laptop' ? ' is-laptop' : ''}`}>
                {scene === 'laptop' && <div key="laptop" className="solo-desk-slot">{laptop}</div>}
                {scene === 'laptop' && <div key="cable" className="solo-cable" aria-hidden="true" />}
                {scene && <div key="device" className="solo-desk-slot">{device}</div>}
              </div>
              {overlay && <div key={overlay} className="solo-overlay">{overlay === 'phone' ? phone : sheet}</div>}
              {!scene && !overlay && hintReady && <div className="solo-empty">{COPY.emptyHint}</div>}
            </>
          )}
        </div>

        <div ref={pickerRef} className="mentor-row solo-andy">
          <div className="mentor-portrait" role="img" aria-label={fmt(t.common.mentorAria, { name: 'Andy' })}>
            <div className="mentor-portrait-glow" />
            <div className="mentor-portrait-ring"><img className="mentor-portrait-image" src={andyPortrait} alt={fmt(t.common.mentorAria, { name: 'Andy' })} /></div>
            <div className="mentor-portrait-badge">Andy</div>
            {!ending && (
              <div className="solo-things">
                <button
                  type="button"
                  className={`paper-reveal-btn solo-things-btn${picking ? ' active' : bagUsed ? '' : ' paper-reveal-pulse'}`}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => setPicking((p) => !p)}
                  aria-label={COPY.things}
                  aria-expanded={picking}
                  title={COPY.things}
                >
                  <BagIcon size={15} />
                  {unread && <span className="solo-tool-dot" aria-label="New message" />}
                </button>
              </div>
            )}
          </div>
          {/* The bag's tray takes the bubble's place while it's open, so nothing opens below it. */}
          {picking ? (
            <div className="bag-tray" role="menu" aria-label={COPY.things}>
              {order.map((tool) => (
                <button
                  key={tool}
                  type="button"
                  role="menuitem"
                  className={`bag-slot${scene === tool || overlay === tool ? ' is-out' : ''}`}
                  onClick={() => pickTool(tool)}
                >
                  <span className="bag-slot-circle">
                    {toolIcons[tool]}
                    {tool === 'phone' && unread && <span className="solo-tool-dot" />}
                  </span>
                  <span>{COPY.tools[tool]}</span>
                </button>
              ))}
            </div>
          ) : (
            <div className="mentor-bubble" onClick={() => !typed && skip()}>
              <div className="mentor-bubble-content" key={bubbleKey}>
                <span className="mentor-bubble-name">Andy</span>
                <div className="mentor-bubble-text-wrap">
                  <p className="mentor-bubble-text-ghost">{message}</p>
                  <p className="mentor-bubble-text">{displayed}{!typed && <span className="typewriter-cursor" />}</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}

