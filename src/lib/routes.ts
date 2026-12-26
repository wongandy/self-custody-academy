// Which screens have their own URL, and the <head> tags each one gets.
// Shared by the app and by the build step that writes a static HTML file per page
// (scripts/prerender.ts), so both always agree. Keep this free of browser APIs.
import { LESSONS, lessonPath } from '@/lib/lessons';
import type { PageMeta } from '@/lib/pageMeta';
import type { Dictionary } from '@/locales/en';

export type Screen = 'home' | 'andy-intro' | 'path-selector' | 'roadmap' | 'scenario-1' | 'scenario-2' | 'scenario-3' | 'scenario-4' | 'scenario-5' | 'scenario-6' | 'scenario-7' | 'playground' | 'mistake-test' | 'mistake-2-test' | 'mistake-3-test' | 'mistake-4-test' | 'solo-test' | 'scenario-1-bag-test' | 'auth' | 'about' | 'contact' | 'donate';

export const SCENARIO_SCREENS: Screen[] = ['scenario-1', 'scenario-2', 'scenario-3', 'scenario-4', 'scenario-5', 'scenario-6', 'scenario-7'];

// Pages that have their own URL. Every other screen lives at "/".
export const SCREEN_PATHS: Partial<Record<Screen, string>> = {
  'andy-intro': '/get-started',
  'path-selector': '/choose-your-journey',
  roadmap: '/roadmap',
  ...Object.fromEntries(LESSONS.map((lesson) => [`scenario-${lesson.number}`, lessonPath(lesson)])),
  about: '/about',
  contact: '/contact',
  donate: '/tip-jar',
  // TEMPORARY: device playground, reachable only by typing the URL
  playground: '/test',
  // TEST: Common mistakes, Case 1 (the pre-filled recovery sheet), reachable only by typing the URL
  'mistake-test': '/common-mistakes-test',
  // TEST (prototype): Common mistakes, Case 2 (the fake support message)
  'mistake-2-test': '/common-mistakes-2-test',
  // TEST (prototype): Common mistakes, Case 3 (the lookalike address)
  'mistake-3-test': '/common-mistakes-3-test',
  // TEST (prototype): Common mistakes, Case 4 (the wrong word)
  'mistake-4-test': '/common-mistakes-4-test',
  // TEST (prototype): Solo mode, one big no-hints scenario
  'solo-test': '/solo-test',
  'scenario-1-bag-test': '/lessons/set-up-hardware-wallet-test',
  // TEST (prototype): Lesson 1 with a bag of things under Andy's portrait
};

// Old URLs that still open their page (the address bar then shows the new one).
export const PATH_ALIASES: Record<string, Screen> = {
  '/donate': 'donate',
  '/contact-us': 'contact',
  // Lesson 2's review URL from before it joined the roadmap
  '/lessons/store-recovery-phrase-test': 'scenario-2',
};

/** Real lessons (not the temporary playground): leaving one asks first and progress is loaded. */
export function isLessonScreen(screen: Screen): boolean {
  return SCENARIO_SCREENS.includes(screen);
}

export function screenFromPath(pathname: string): Screen | null {
  const path = pathname.replace(/\/+$/, '') || '/';
  const match = Object.entries(SCREEN_PATHS).find(([, p]) => p === path);
  return match ? (match[0] as Screen) : PATH_ALIASES[path] ?? null;
}

/** Title and description for each page's <head>; pages without their own URL get the home page's. */
export function pageMeta(screen: Screen, t: Dictionary): PageMeta {
  const path = SCREEN_PATHS[screen] ?? '/';
  const lessonNumber = SCENARIO_SCREENS.indexOf(screen) + 1;
  switch (screen) {
    case 'andy-intro':
      return { path, ...t.seo.getStarted };
    case 'path-selector':
      return { path, ...t.seo.chooseYourJourney };
    case 'roadmap':
      return { path, ...t.seo.roadmap };
    case 'about':
      return { path, title: t.home.footerAbout, description: t.about.intro.join(' ') };
    case 'contact':
      return { path, title: t.home.footerContact, description: t.contact.intro };
    case 'donate':
      return { path, title: t.home.footerDonate, description: t.donate.lead };
    case 'playground':
      return { path, title: 'Device playground', noindex: true };
    case 'mistake-2-test':
      return { path, title: `${t.commonMistakes.section}: The support message`, noindex: true };
    case 'mistake-3-test':
      return { path, title: `${t.commonMistakes.section}: The lookalike address`, noindex: true };
    case 'mistake-4-test':
      return { path, title: `${t.commonMistakes.section}: The wrong word`, noindex: true };
    case 'scenario-1-bag-test':
      return { path, title: `${t.seo.lessons[0].title} (bag test)`, noindex: true };
    case 'solo-test':
      return { path, title: 'Solo mode', noindex: true };
    case 'mistake-test':
      return { path, title: `${t.commonMistakes.section}: ${t.commonMistakes.case1.title}`, noindex: true };
    default:
      if (isLessonScreen(screen)) {
        return { path, ...t.seo.lessons[lessonNumber - 1] };
      }
      return { path: '/' };
  }
}
