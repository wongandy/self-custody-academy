// Which screens have their own URL, and the <head> tags each one gets.
// Shared by the app and by the build step that writes a static HTML file per page
// (scripts/prerender.ts), so both always agree. Keep this free of browser APIs.
import { fmt } from '@/lib/i18n';
import { LESSONS, lessonPath } from '@/lib/lessons';
import type { PageMeta } from '@/lib/pageMeta';
import type { Dictionary } from '@/locales/en';

export type Screen = 'home' | 'andy-intro' | 'path-selector' | 'roadmap' | 'scenario-1' | 'scenario-2' | 'scenario-3' | 'scenario-4' | 'scenario-5' | 'scenario-6' | 'scenario-7' | 'playground' | 'auth' | 'about' | 'contact' | 'donate';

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
