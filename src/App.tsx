import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Moon, RotateCcw, Sun } from 'lucide-react';
import AndyIntro from '@/components/AndyIntro';
import Roadmap from '@/components/Roadmap';
import PathSelector, { preloadPathImages } from '@/components/PathSelector';
import ScenarioBriefing from '@/components/ScenarioBriefing';
import WithdrawScenario from '@/components/WithdrawScenario';
import ConnectScenario from '@/components/ConnectScenario';
import SendScenario from '@/components/SendScenario';
import ReceiveScenario from '@/components/ReceiveScenario';
import RecoverScenario from '@/components/RecoverScenario';
import BackupScenario from '@/components/BackupScenario';
import DevicePlayground from '@/components/DevicePlayground'; // TEMPORARY: device playground at /test
import AuthScreen from '@/components/AuthScreen';
import LocaleSwitcher from '@/components/LocaleSwitcher';
import AccountMenu from '@/components/AccountMenu';
import LeaveLessonDialog from '@/components/LeaveLessonDialog';
import { AboutPage, CODE_ORANGE_URL, ContactPage } from '@/components/InfoPages';
import { DonatePage } from '@/components/DonatePage';
import heroImage from '@/components/hero.webp';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import { clearLocalProgress, getLocalLessons, mergeLessons, normalizeLessons, setLocalLessons } from '@/lib/localProgress';
import { applyTheme, getStoredTheme, type Theme } from '@/lib/theme';
import { fmt, useI18n } from '@/lib/i18n';
import { clearStoredMnemonic } from '@/lib/walletSession';
import { clearLedger, syncLedger } from '@/lib/walletLedger';
import { LESSONS, lessonPath } from '@/lib/lessons';
import { inAppClick } from '@/lib/links';
import { applyPageMeta, type PageMeta } from '@/lib/pageMeta';
import type { Dictionary } from '@/locales/en';

function CustodyIllustration() {
  const { t } = useI18n();
  return (
    <div className="illustration-card" aria-label={t.home.illustrationAria} role="img">
      <img src={heroImage} alt="" className="illustration-image" />
    </div>
  );
}

type Screen = 'home' | 'andy-intro' | 'path-selector' | 'roadmap' | 'scenario-1' | 'scenario-2' | 'scenario-3' | 'scenario-4' | 'scenario-5' | 'scenario-6' | 'store-recovery-phrase-test' | 'playground' | 'auth' | 'about' | 'contact' | 'donate';

const SCENARIO_SCREENS: Screen[] = ['scenario-1', 'scenario-2', 'scenario-3', 'scenario-4', 'scenario-5', 'scenario-6'];

// Pages that have their own URL. Every other screen lives at "/".
const SCREEN_PATHS: Partial<Record<Screen, string>> = {
  'andy-intro': '/get-started',
  'path-selector': '/choose-your-journey',
  roadmap: '/roadmap',
  ...Object.fromEntries(LESSONS.map((lesson) => [`scenario-${lesson.number}`, lessonPath(lesson)])),
  about: '/about',
  contact: '/contact',
  donate: '/tip-jar',
  // Hidden Lesson 7 (not on the roadmap yet): reachable only by typing the URL
  'store-recovery-phrase-test': '/lessons/store-recovery-phrase-test',
  // TEMPORARY: device playground, reachable only by typing the URL
  playground: '/test',
};

// Old URLs that still open their page (the address bar then shows the new one).
const PATH_ALIASES: Record<string, Screen> = {
  '/donate': 'donate',
  '/contact-us': 'contact',
};

/** Real lessons (not the temporary playground): leaving one asks first and progress is loaded. */
function isLessonScreen(screen: Screen): boolean {
  return SCENARIO_SCREENS.includes(screen);
}

function screenFromPath(pathname: string): Screen | null {
  const path = pathname.replace(/\/+$/, '') || '/';
  const match = Object.entries(SCREEN_PATHS).find(([, p]) => p === path);
  return match ? (match[0] as Screen) : PATH_ALIASES[path] ?? null;
}

/** Title and description for each page's <head>; pages without their own URL get the home page's. */
function pageMeta(screen: Screen, t: Dictionary): PageMeta {
  const path = SCREEN_PATHS[screen] ?? '/';
  const lessonNumber = SCENARIO_SCREENS.indexOf(screen) + 1;
  switch (screen) {
    case 'andy-intro':
      return { path, title: t.home.getStarted, description: t.andyIntro.lines[0] };
    case 'path-selector':
      return { path, title: t.pathSelector.title, description: t.pathSelector.subtitle };
    case 'roadmap':
      return { path, title: t.roadmap.label, description: t.pathSelector.fundamentalsDesc };
    case 'about':
      return { path, title: t.home.footerAbout, description: t.about.intro.join(' ') };
    case 'contact':
      return { path, title: t.home.footerContact, description: t.contact.intro };
    case 'donate':
      return { path, title: t.home.footerDonate, description: t.donate.lead };
    case 'playground':
      return { path, title: 'Device playground', noindex: true };
    case 'store-recovery-phrase-test':
      return { path, title: `${fmt(t.roadmap.lessonLabel, { n: 7 })}: ${t.lesson7.title}`, noindex: true };
    default:
      if (isLessonScreen(screen)) {
        return {
          path,
          title: `${fmt(t.roadmap.lessonLabel, { n: lessonNumber })}: ${t.roadmap.titles[lessonNumber - 1]}`,
          description: t.roadmap.descriptions[lessonNumber - 1],
        };
      }
      return { path: '/' };
  }
}

function App() {
  const { user, isReady, isRecovering, linkError, signOut } = useAuth();
  const { t } = useI18n();

  // Arriving from a password-reset email: show the "set a new password" form.
  // Arriving from an expired/invalid auth link: show the login screen (it opens the reset form).
  const [screen, setScreen] = useState<Screen>(
    isRecovering || linkError ? 'auth' : screenFromPath(window.location.pathname) ?? 'home',
  );
  const [completedLessons, setCompletedLessons] = useState<number[]>([]);
  // Whose saved progress `completedLessons` holds; the account menu shows it only once loaded.
  const [progressUserId, setProgressUserId] = useState<string | null>(null);
  const progressUserIdRef = useRef(progressUserId);
  progressUserIdRef.current = progressUserId;
  const [progressLoading, setProgressLoading] = useState(false);
  const [progressError, setProgressError] = useState<string | null>(null);
  const [authMode, setAuthMode] = useState<'register' | 'login'>(linkError ? 'login' : 'register');
  const [authReturnScreen, setAuthReturnScreen] = useState<Screen>('roadmap');
  const [, setActiveScenario] = useState(1);
  const [roadmapAnimate, setRoadmapAnimate] = useState(false);
  const [justCompletedScenario, setJustCompletedScenario] = useState<number | null>(null);
  // The lesson just finished was the last one left: Andy's full-page word comes first, then
  // the roadmap plays its checkmark. Replaying a lesson after the path is done doesn't set it.
  const [showFinale, setShowFinale] = useState(false);
  const [theme, setTheme] = useState<Theme>(getStoredTheme);
  // Bumped by the header's Replay button: remounts the open lesson so it starts over.
  const [lessonRun, setLessonRun] = useState(0);
  const [confirmReplay, setConfirmReplay] = useState(false);
  const replayLesson = useCallback(() => {
    setConfirmReplay(false);
    setLessonRun((run) => run + 1);
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, []);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((current) => (current === 'dark' ? 'light' : 'dark'));
  }, []);

  const loadLocalProgress = useCallback(() => {
    setCompletedLessons(getLocalLessons());
  }, []);

  const loadRemoteProgress = useCallback(async () => {
    if (!user) return;
    setProgressLoading(true);
    setProgressError(null);
    const { data, error } = await supabase
      .from('learning_progress')
      .select('completed_lessons, wallet_transactions')
      .eq('user_id', user.id)
      .maybeSingle();

    setProgressLoading(false);
    if (error) {
      setProgressError('We could not load saved progress. You can still start fresh.');
      return;
    }
    // The wallet's saved payments: keep the newer of this browser's and the account's.
    syncLedger(user.id, data?.wallet_transactions).catch(() => {});
    const remote = normalizeLessons(data?.completed_lessons);
    const local = getLocalLessons();
    const merged = mergeLessons(remote, local);
    // Keep what this session already holds for the same account: a lesson finished a moment ago
    // may not be in the fetched row yet (its save can still be in flight).
    const sameUser = progressUserIdRef.current === user.id;
    setCompletedLessons((prev) => (sameUser ? mergeLessons(merged, prev) : merged));
    setProgressUserId(user.id);
    if (merged.length > remote.length) {
      const { error: saveError } = await supabase
        .from('learning_progress')
        .upsert({ user_id: user.id, completed_lessons: merged, updated_at: new Date().toISOString() });
      if (saveError) {
        // Keep the guest's browser copy so the next roadmap visit can try again.
        setProgressError('We could not save your progress. Your current session still works.');
        return;
      }
    }
    clearLocalProgress();
  }, [user]);

  const goToRoadmap = useCallback(() => {
    setRoadmapAnimate(false);
    setScreen('roadmap');
  }, []);

  const [confirmLeave, setConfirmLeave] = useState(false);
  // Where "Leave lesson" goes: the roadmap, or the page picked in the account menu.
  const leaveTargetRef = useRef<Screen>('roadmap');
  const askToLeave = useCallback((target: Screen = 'roadmap') => {
    leaveTargetRef.current = target;
    setConfirmLeave(true);
  }, []);
  const leaveLesson = useCallback(() => {
    const target = leaveTargetRef.current;
    leaveTargetRef.current = 'roadmap';
    setRoadmapAnimate(false);
    setScreen(target);
  }, []);
  const screenRef = useRef(screen);
  screenRef.current = screen;

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    setConfirmLeave(false);
    setConfirmReplay(false);
  }, [screen]);

  // The path the app last put in (or read from) the address bar. popstate also fires
  // when only the #hash changes, e.g. when Supabase clears the token from a
  // password-reset link, and that must not navigate away from the current screen.
  const lastPathRef = useRef(window.location.pathname);

  // Staying after pressing Back puts the lesson's URL back in the address bar.
  const stayInLesson = useCallback(() => {
    setConfirmLeave(false);
    leaveTargetRef.current = 'roadmap';
    const target = SCREEN_PATHS[screenRef.current] ?? '/';
    if (window.location.pathname !== target) {
      window.history.pushState(null, '', target);
      lastPathRef.current = target;
    }
  }, []);

  // Keep the address bar in sync with the pages that have their own URL.
  useEffect(() => {
    const target = SCREEN_PATHS[screen] ?? '/';
    const current = window.location.pathname;
    lastPathRef.current = target;
    if (current === target) return;
    // Swap an old alias for the new URL in place, so Back doesn't bounce on it.
    if (PATH_ALIASES[current.replace(/\/+$/, '')] === screen) {
      window.history.replaceState(null, '', target);
    } else {
      window.history.pushState(null, '', target);
    }
  }, [screen]);

  useEffect(() => {
    applyPageMeta(pageMeta(screen, t));
  }, [screen, t]);

  // The path pictures load while the learner reads Andy's intro, so they're ready on the next page.
  useEffect(() => {
    if (screen === 'andy-intro') preloadPathImages();
  }, [screen]);

  // Browser back / forward between pages that have their own URL.
  useEffect(() => {
    const onPopState = () => {
      const path = window.location.pathname;
      if (path === lastPathRef.current) return;
      lastPathRef.current = path;
      // Back from inside a lesson asks first, like the header arrow. Leaving then
      // goes to the roadmap; staying pushes the lesson's URL back.
      if (isLessonScreen(screenRef.current)) {
        askToLeave();
        return;
      }
      setScreen(screenFromPath(path) ?? 'home');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [askToLeave]);

  useEffect(() => {
    if (isRecovering) {
      setAuthReturnScreen('roadmap');
      setScreen('auth');
    }
  }, [isRecovering]);

  useEffect(() => {
    if (!isReady) return;
    // Lessons need progress too when opened straight from a link or a reload.
    if (screen === 'roadmap' || isLessonScreen(screen)) {
      if (user) {
        loadRemoteProgress();
      } else {
        loadLocalProgress();
      }
    }
  }, [screen, user, isReady, loadRemoteProgress, loadLocalProgress]);

  // Signed in on any other page: load progress once so the account menu can offer
  // "Continue Lesson N". The roadmap and lessons load it themselves above.
  useEffect(() => {
    if (!isReady || !user || progressUserId === user.id) return;
    if (screenRef.current === 'roadmap' || isLessonScreen(screenRef.current)) return;
    loadRemoteProgress();
  }, [user, isReady, progressUserId, loadRemoteProgress]);

  const completeScenario = useCallback(
    async (scenarioNumber: number) => {
      const next = mergeLessons(completedLessons, [scenarioNumber]);
      setCompletedLessons(next);

      if (user) {
        const { error } = await supabase
          .from('learning_progress')
          .upsert({ user_id: user.id, completed_lessons: next, updated_at: new Date().toISOString() });
        if (error) {
          setProgressError('We could not save your progress. Your current session still works.');
        }
      } else {
        setLocalLessons(next);
      }
    },
    [user, completedLessons],
  );

  const handleScenarioComplete = useCallback(
    (scenarioNumber: number) => {
      completeScenario(scenarioNumber);
      setJustCompletedScenario(scenarioNumber);
      const before = new Set(completedLessons);
      const finishesPath =
        !before.has(scenarioNumber) && LESSONS.every((l) => l.number === scenarioNumber || before.has(l.number));
      setShowFinale(finishesPath);
      if (scenarioNumber === 1 && !user) {
        setAuthMode('register');
        setAuthReturnScreen('roadmap');
        setScreen('auth');
      } else {
        goToRoadmap();
      }
    },
    [completeScenario, completedLessons, user],
  );

  // The roadmap celebrates a just-finished lesson once. Leaving for anything but the roadmap
  // (or the sign-up that Lesson 1 detours through) drops it, so it never replays later.
  useEffect(() => {
    if (screen !== 'roadmap' && screen !== 'auth') {
      setJustCompletedScenario(null);
      setShowFinale(false);
    }
  }, [screen]);

  const handleAuthSuccess = useCallback(() => {
    setRoadmapAnimate(false);
    setScreen(authReturnScreen);
  }, [authReturnScreen]);

  const handleProfileLink = useCallback(() => {
    setAuthMode('login');
    setAuthReturnScreen('roadmap');
    setScreen('auth');
  }, []);

  const handleSignOut = useCallback(async () => {
    await signOut();
    clearLocalProgress();
    clearStoredMnemonic();
    clearLedger();
    setCompletedLessons([]);
    setProgressUserId(null);
    setScreen('home');
  }, [signOut]);

  // The hidden Lesson 7 isn't on the roadmap and saves no progress, but looks like a lesson.
  const isHiddenLesson = screen === 'store-recovery-phrase-test';
  // The playground gets the lesson header and leave dialog too, though it isn't a lesson.
  const isInScenario = isLessonScreen(screen) || isHiddenLesson || screen === 'playground';

  // Lessons don't save mid-way, so leaving one from the menu asks first, like the back arrow.
  const openFromAccountMenu = (target: Screen) => {
    if (target === screen) return;
    if (isInScenario) {
      askToLeave(target);
      return;
    }
    setRoadmapAnimate(false);
    setScreen(target);
  };
  // Lesson shown beside the back button (not on the temporary playground).
  const headerLesson = isLessonScreen(screen) ? SCENARIO_SCREENS.indexOf(screen) + 1 : null;
  const headerLabel = headerLesson !== null
    ? { n: headerLesson, title: t.roadmap.titles[headerLesson - 1] }
    : isHiddenLesson
      ? { n: 7, title: t.lesson7.title }
      : null;
  const showFooter = screen === 'home' || (screen === 'roadmap' && !showFinale) || screen === 'about' || screen === 'contact' || screen === 'donate';

  return (
    <div className={`app-shell theme-${theme}`}>
      <header className="site-header">
        {isInScenario || screen === 'andy-intro' || screen === 'path-selector' ? (
          <div className="header-lesson">
            <button
              className="close-button"
              type="button"
              onClick={() => {
                if (screen === 'andy-intro' || screen === 'path-selector') {
                  setScreen('home');
                } else {
                  askToLeave();
                }
              }}
              aria-label={screen === 'andy-intro' || screen === 'path-selector' ? t.header.backHome : t.header.backRoadmap}
            >
              <ArrowLeft size={20} strokeWidth={2.4} />
            </button>
            {headerLabel !== null && (
              <div className="header-lesson-label">
                <span className="header-lesson-eyebrow">{fmt(t.roadmap.lessonLabel, { n: headerLabel.n })}</span>
                <span className="header-lesson-title">{headerLabel.title}</span>
              </div>
            )}
          </div>
        ) : (
          <a
            className="brand"
            href="/"
            aria-label={t.header.homeAria}
            onClick={inAppClick(() => setScreen('home'))}
          >
            {/* <span className="brand-mark">
              <img src={bitcoinImage} alt="Bitcoin" className="brand-logo-image" />
            </span> */}
            <span className="brand-name">
              <span>SELF-CUSTODY</span> <strong>ACADEMY</strong>
            </span>
          </a>
        )}

        <div className="header-actions">
          {/* TEMPORARY: the device playground puts its dev controls here */}
          {screen === 'playground' &&<div id="playground-header-slot" className="playground-header-slot" />}
          {headerLabel !== null && (
            <button
              className="theme-toggle header-replay"
              type="button"
              onClick={() => setConfirmReplay(true)}
              title={t.header.replayLesson}
              aria-label={t.header.replayLesson}
            >
              <RotateCcw size={16} strokeWidth={2.1} aria-hidden="true" />
            </button>
          )}
          {/* Signed in on a phone, these two live in the account menu instead. */}
          <LocaleSwitcher className={user ? 'header-prefs-in-menu' : undefined} />
          <button
            className={`theme-toggle${user ? ' header-prefs-in-menu' : ''}`}
            type="button"
            onClick={toggleTheme}
            title={theme === 'dark' ? t.header.toLight : t.header.toDark}
            aria-label={theme === 'dark' ? t.header.toLight : t.header.toDark}
          >
            <Sun size={16} strokeWidth={2.1} className="theme-toggle-icon theme-toggle-sun" />
            <Moon size={16} strokeWidth={2.1} className="theme-toggle-icon theme-toggle-moon" />
          </button>
          {user && (
            <AccountMenu
              email={user.email ?? ''}
              completedLessons={progressUserId === user.id ? completedLessons : null}
              currentLesson={headerLesson}
              onOpenRoadmap={() => openFromAccountMenu('roadmap')}
              onContinueLesson={(n) => openFromAccountMenu(`scenario-${n}` as Screen)}
              onSignOut={handleSignOut}
              theme={theme}
              onToggleTheme={toggleTheme}
            />
          )}
        </div>
      </header>

      {confirmLeave && isInScenario && <LeaveLessonDialog onStay={stayInLesson} onLeave={leaveLesson} />}
      {confirmReplay && isInScenario && (
        <LeaveLessonDialog
          copy={t.header.replayLessonConfirm}
          onStay={() => setConfirmReplay(false)}
          onLeave={replayLesson}
        />
      )}

      {screen === 'home' && (
        <main id="top" className="hero-section">
          <div className="hero-visual">
            <CustodyIllustration />
          </div>

          <div className="hero-copy">
            <h1>
              {t.home.titleBefore}<em>{t.home.titleEm}</em>{t.home.titleAfter}
            </h1>
            {/* <p className="hero-description">
              Build confidence through hands-on lessons, helpful challenges, and a safe space to learn before your real sats are on the line.
            </p> */}
            <div className="hero-actions">
              <a
                className="primary-button"
                href={SCREEN_PATHS['andy-intro']}
                onClick={inAppClick(() => setScreen('andy-intro'))}
              >
                <span>{t.home.getStarted}</span>
              </a>
              {/* Wait for the saved session so the wrong button doesn't flash first. */}
              {!isReady ? null : user ? (
                <a
                  className="profile-link"
                  href={SCREEN_PATHS.roadmap}
                  onClick={inAppClick(() => setScreen('roadmap'))}
                >
                  {t.header.myRoadmap}
                </a>
              ) : (
                <button className="profile-link" type="button" onClick={handleProfileLink}>
                  {t.home.haveAccount}
                </button>
              )}
            </div>
            {/* <div className="trust-row">
              <div className="trust-item">
                <ShieldCheck size={17} strokeWidth={2.1} />
                <span>Practice safely</span>
              </div>
              <div className="trust-divider" />
              <div className="trust-item">
                <LockKeyhole size={17} strokeWidth={2.1} />
                <span>Keep your keys</span>
              </div>
            </div> */}
          </div>
        </main>
      )}

      {screen === 'andy-intro' && (
        <AndyIntro
          onProceed={() => setScreen('path-selector')}
        />
      )}

      {screen === 'path-selector' && (
        <PathSelector
          fundamentalsHref={SCREEN_PATHS.roadmap ?? '/'}
          onSelectFundamentals={() => {
            setRoadmapAnimate(true);
            setScreen('roadmap');
          }}
        />
      )}

      {screen === 'roadmap' && showFinale && (
        <AndyIntro
          lines={t.andyFinale.lines}
          onProceed={() => {
            setShowFinale(false);
            window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
          }}
        />
      )}

      {screen === 'roadmap' && !showFinale && (
        <Roadmap
          completedLessons={completedLessons}
          isLoading={progressLoading}
          errorMessage={progressError}
          isLoggedIn={!!user}
          animate={roadmapAnimate}
          justCompletedScenario={justCompletedScenario}
          onCelebrationDone={() => setJustCompletedScenario(null)}
          onSelectScenario={(n) => {
            setActiveScenario(n);
            setRoadmapAnimate(false);
            setScreen(`scenario-${n}` as Screen);
          }}
        />
      )}

      {screen === 'scenario-1' && (
        <ScenarioBriefing
          key={lessonRun}
          onComplete={() => handleScenarioComplete(1)}
        />
      )}

      {screen === 'scenario-2' && (
        <ConnectScenario
          key={lessonRun}
          completed={completedLessons.includes(2)}
          onComplete={() => handleScenarioComplete(2)}
        />
      )}

      {screen === 'scenario-3' && (
        <ReceiveScenario
          key={lessonRun}
          onBack={goToRoadmap}
          onComplete={() => handleScenarioComplete(3)}
        />
      )}

      {screen === 'scenario-4' && (
        <RecoverScenario
          key={lessonRun}
          completed={completedLessons.includes(4)}
          onClose={goToRoadmap}
          onComplete={() => handleScenarioComplete(4)}
          onBack={goToRoadmap}
        />
      )}

      {screen === 'scenario-5' && (
        <WithdrawScenario
          key={lessonRun}
          completed={completedLessons.includes(5)}
          onBack={goToRoadmap}
          onComplete={() => handleScenarioComplete(5)}
        />
      )}

      {screen === 'scenario-6' && (
        <SendScenario
          key={lessonRun}
          completed={completedLessons.includes(6)}
          onBack={goToRoadmap}
          onComplete={() => handleScenarioComplete(6)}
        />
      )}

      {/* Hidden Lesson 7: finishing it saves nothing and just returns to the roadmap. */}
      {screen === 'store-recovery-phrase-test' && (
        <BackupScenario
          key={lessonRun}
          onComplete={goToRoadmap}
        />
      )}

      {/* TEMPORARY: device playground (not saved as progress) */}
      {screen === 'playground' && <DevicePlayground />}

      {screen === 'auth' && (
        <AuthScreen
          key={isRecovering ? 'recovery' : 'auth'}
          mode={isRecovering ? 'recovery' : authMode}
          onBack={() => setScreen(authReturnScreen)}
          onSuccess={handleAuthSuccess}
          onSwitchMode={setAuthMode}
          onSkip={goToRoadmap}
        />
      )}

      {screen === 'about' && <AboutPage />}

      {screen === 'contact' && <ContactPage />}

      {screen === 'donate' && <DonatePage />}

      {showFooter && (
        <footer className="site-footer">
          <div className="footer-note">
            <span>{t.home.footerMode}</span>
            <span className="footer-separator">•</span>
            <span>{t.home.footerNoBtc}</span>
          </div>
          <div className="footer-end">
            <nav className="footer-links" aria-label={t.home.footerNavAria}>
              <a
                href={SCREEN_PATHS.about}
                className={`footer-link${screen === 'about' ? ' is-active' : ''}`}
                aria-current={screen === 'about' ? 'page' : undefined}
                onClick={inAppClick(() => setScreen('about'))}
              >
                {t.home.footerAbout}
              </a>
              <span className="footer-separator" aria-hidden="true">•</span>
              <a
                href={SCREEN_PATHS.contact}
                className={`footer-link${screen === 'contact' ? ' is-active' : ''}`}
                aria-current={screen === 'contact' ? 'page' : undefined}
                onClick={inAppClick(() => setScreen('contact'))}
              >
                {t.home.footerContact}
              </a>
              <span className="footer-separator" aria-hidden="true">•</span>
              <a
                href={SCREEN_PATHS.donate}
                className={`footer-link${screen === 'donate' ? ' is-active' : ''}`}
                aria-current={screen === 'donate' ? 'page' : undefined}
                onClick={inAppClick(() => setScreen('donate'))}
              >
                {t.home.footerDonate}
              </a>
            </nav>
            <span className="footer-divider" aria-hidden="true" />
            <a
              className="footer-backer"
              href={CODE_ORANGE_URL}
              target="_blank"
              rel="noopener noreferrer"
            >
              <span className="footer-backer-label">{t.home.footerSupportedBy}</span>
              <img
                className="footer-backer-logo footer-backer-logo--light"
                src="/code-orange-logo-light.png"
                alt="Code Orange dev school"
              />
              <img
                className="footer-backer-logo footer-backer-logo--dark"
                src="/code-orange-logo-dark.png"
                alt="Code Orange dev school"
              />
            </a>
          </div>
        </footer>
      )}
    </div>
  );
}

export default App;
