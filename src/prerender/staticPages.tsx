// The HTML each public page is served with before the app's JavaScript runs.
// Search engines and link previews read this; the app replaces it as soon as it starts
// (createRoot().render() clears #root). It is real page text, the same copy the app shows,
// so crawlers that don't run JavaScript still see what each page is about and can follow
// its links. Built at deploy time by scripts/prerender.mjs; English only.
// Never hot-reloaded in the browser, so fast-refresh export rules don't apply.
/* eslint-disable react-refresh/only-export-components */
import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import en, { type Dictionary } from '@/locales/en';
import th from '@/locales/th';
import { Check, Languages, Moon, Sun } from 'lucide-react';
import { fmt, LOCALES, type Locale } from '@/lib/i18n';
import { LESSONS, lessonPath } from '@/lib/lessons';
import { SITE_NAME, type PageMeta } from '@/lib/pageMeta';
import { pageMeta, SCREEN_PATHS, type Screen } from '@/lib/routes';
import { CODE_ORANGE_URL } from '@/components/InfoPages';
import { homeJsonLd, lessonJsonLd, roadmapJsonLd, simplePageJsonLd, type JsonLd } from './structuredData';

const t = en;
const DICTIONARIES: Record<Locale, Dictionary> = { en, th };

/** Mentor lines mark inline icons with {icon}, {paper}…; the static text drops them. */
function plain(line: string): string {
  return line.replace(/\s*\{(icon|paper)\}/g, '').trim();
}

function lessonTitle(index: number): string {
  return `${fmt(t.roadmap.lessonLabel, { n: index + 1 })}: ${t.roadmap.titles[index]}`;
}

/** The first lines the mentor says in each lesson, in order. */
const LESSON_INTROS: readonly (readonly string[])[] = [
  t.lesson1.intro,
  t.lesson2.intro,
  t.lesson3.solo,
  t.lesson4.intro,
  t.lesson5.intro,
  t.lesson6.intro,
  t.lesson7.intro,
];

/** The app replaces this text, so visitors with JavaScript don't see it (.static-page-preload). */
function Layout({ children }: { children: ReactNode }) {
  return (
    <div className="static-page static-page-preload">
      <header className="static-header">
        <a href="/" className="static-brand">Self-Custody Academy</a>
        <nav aria-label={t.home.footerNavAria}>
          <a href={SCREEN_PATHS.roadmap}>{t.roadmap.label}</a>
          <a href={SCREEN_PATHS.about}>{t.home.footerAbout}</a>
          <a href={SCREEN_PATHS.contact}>{t.home.footerContact}</a>
          <a href={SCREEN_PATHS.donate}>{t.home.footerDonate}</a>
        </nav>
      </header>
      <main>{children}</main>
      <footer className="static-footer">
        <h2>{t.pathSelector.fundamentals}</h2>
        <ol>
          {LESSONS.map((lesson, i) => (
            <li key={lesson.slug}>
              <a href={lessonPath(lesson)}>{t.roadmap.titles[i]}</a>
            </li>
          ))}
        </ol>
        <p>
          {t.home.footerMode} · {t.home.footerNoBtc}
        </p>
      </footer>
    </div>
  );
}

function LessonList() {
  return (
    <ol className="static-lessons">
      {LESSONS.map((lesson, i) => (
        <li key={lesson.slug}>
          <a href={lessonPath(lesson)}>{lessonTitle(i)}</a>
          <p>{t.roadmap.descriptions[i]}</p>
        </li>
      ))}
    </ol>
  );
}

function Paragraphs({ lines }: { lines: readonly string[] }) {
  return (
    <>
      {lines.map((line) => (
        <p key={line}>{plain(line)}</p>
      ))}
    </>
  );
}

function HomePage() {
  return (
    <>
      <h1>
        {t.home.titleBefore}
        {t.home.titleEm}
        {t.home.titleAfter}
      </h1>
      <Paragraphs lines={t.andyIntro.lines} />
      <p>
        <a href={SCREEN_PATHS['andy-intro']}>{t.home.getStarted}</a>
      </p>
      <h2>{t.roadmap.label}</h2>
      <LessonList />
    </>
  );
}

function GetStartedPage() {
  return (
    <>
      <h1>{t.home.getStarted}</h1>
      <Paragraphs lines={t.andyIntro.lines} />
      <p>
        <a href={SCREEN_PATHS['path-selector']}>{t.pathSelector.title}</a>
      </p>
      <LessonList />
    </>
  );
}

function ChooseYourJourneyPage() {
  return (
    <>
      <h1>{t.pathSelector.title}</h1>
      <p>{t.pathSelector.subtitle}</p>
      <h2>
        <a href={SCREEN_PATHS.roadmap}>{t.pathSelector.fundamentals}</a>
      </h2>
      <p>{t.pathSelector.fundamentalsDesc}</p>
      <ul>
        {t.pathSelector.fundamentalsTopics.map((topic) => (
          <li key={topic}>{topic}</li>
        ))}
      </ul>
      <h2>
        {t.pathSelector.deeper} ({t.pathSelector.comingSoon})
      </h2>
      <p>{t.pathSelector.deeperDesc}</p>
      <ul>
        {t.pathSelector.deeperTopics.map((topic) => (
          <li key={topic}>{topic}</li>
        ))}
      </ul>
    </>
  );
}

function RoadmapPage() {
  return (
    <>
      <h1>{t.roadmap.label}</h1>
      <p>{t.pathSelector.fundamentalsDesc}</p>
      <LessonList />
    </>
  );
}

function LessonPage({ index }: { index: number }) {
  const prev = LESSONS[index - 1];
  const next = LESSONS[index + 1];
  return (
    <>
      <h1>{lessonTitle(index)}</h1>
      <p>
        <strong>{t.roadmap.descriptions[index]}</strong>
      </p>
      <Paragraphs lines={LESSON_INTROS[index]} />
      <nav className="static-pager">
        {prev && <a href={lessonPath(prev)}>← {lessonTitle(index - 1)}</a>}
        {next && <a href={lessonPath(next)}>{lessonTitle(index + 1)} →</a>}
      </nav>
    </>
  );
}

function AboutPage() {
  return (
    <>
      <h1>
        {t.about.titleBefore}
        {t.about.titleEm}
        {t.about.titleAfter}
      </h1>
      <Paragraphs lines={t.about.intro} />
      <blockquote>{t.about.quote}</blockquote>
      <h2>{t.about.doingTitle}</h2>
      <ul>
        {t.about.doing.map((item) => (
          <li key={item.title}>
            <strong>{item.title}:</strong> {item.body}
          </li>
        ))}
      </ul>
      <h2>{t.about.eventsTitle}</h2>
      <p>{t.about.eventsIntro}</p>
      <ul>
        {t.about.events.map((event) => (
          <li key={event.caption}>
            {event.caption} ({event.place})
          </li>
        ))}
      </ul>
      <h2>{t.about.closingQuestion}</h2>
      <p>{t.about.closing}</p>
    </>
  );
}

function ContactPage() {
  return (
    <>
      <h1>
        {t.contact.titleBefore}
        {t.contact.titleEm}
        {t.contact.titleAfter}
      </h1>
      <p>{t.contact.intro}</p>
      <p>{t.contact.note}</p>
    </>
  );
}

function TipJarPage() {
  return (
    <>
      <h1>
        {t.donate.titleBefore}
        {t.donate.titleEm}
        {t.donate.titleAfter}
      </h1>
      <p>{t.donate.lead}</p>
      <p>{t.donate.note}</p>
    </>
  );
}

/** The 404 page's text in every locale; its script switches between them. */
function notFoundStrings(d: Dictionary) {
  return {
    pageTitle: `${d.notFound.pageTitle} · ${SITE_NAME}`,
    title: d.notFound.title,
    eyebrow: d.notFound.eyebrow,
    lead: d.notFound.lead,
    home: d.notFound.home,
    lessons: d.notFound.lessons,
    homeAria: d.header.homeAria,
    language: d.header.language,
    toLight: d.header.toLight,
    toDark: d.header.toDark,
    footerMode: d.home.footerMode,
    footerNoBtc: d.home.footerNoBtc,
    footerAbout: d.home.footerAbout,
    footerContact: d.home.footerContact,
    footerDonate: d.home.footerDonate,
    footerSupportedBy: d.home.footerSupportedBy,
    footerNavAria: d.home.footerNavAria,
  };
}

type NotFoundKey = keyof ReturnType<typeof notFoundStrings>;

/**
 * Makes the 404 page's language menu and theme button work without the app. Same
 * storage keys as the app (sca-locale, sca-theme), so the choice carries over.
 * Theme classes on <html> come from index.html's script; the CSS does the rest.
 */
function notFoundScript(): string {
  const strings = Object.fromEntries(LOCALES.map(({ code }) => [code, notFoundStrings(DICTIONARIES[code])]));
  const source = `(function () {
  var S = ${JSON.stringify(strings)};
  var root = document.documentElement;
  var switcher = document.querySelector('.locale-switcher');
  var toggle = switcher.querySelector('.locale-toggle');
  var menu = switcher.querySelector('.locale-menu');
  var themeButton = document.querySelector('.theme-toggle');
  var locale = 'en';
  try {
    var stored = localStorage.getItem('sca-locale');
    if (S[stored]) locale = stored;
    else if ((navigator.language || '').toLowerCase().indexOf('th') === 0) locale = 'th';
  } catch (e) {}

  function setLabel(el, text) { el.setAttribute('aria-label', text); el.setAttribute('title', text); }
  function isLight() { return root.classList.contains('theme-light'); }
  function render() {
    var s = S[locale];
    root.lang = locale;
    document.title = s.pageTitle;
    document.querySelectorAll('[data-i18n]').forEach(function (el) { el.textContent = s[el.getAttribute('data-i18n')]; });
    document.querySelectorAll('[data-i18n-label]').forEach(function (el) { el.setAttribute('aria-label', s[el.getAttribute('data-i18n-label')]); });
    switcher.querySelector('.locale-toggle-code').textContent = locale.toUpperCase();
    setLabel(toggle, s.language);
    menu.setAttribute('aria-label', s.language);
    menu.querySelectorAll('.locale-option').forEach(function (option) {
      var active = option.getAttribute('lang') === locale;
      option.classList.toggle('active', active);
      option.setAttribute('aria-checked', String(active));
      option.querySelector('.locale-option-check').style.display = active ? '' : 'none';
    });
    setLabel(themeButton, isLight() ? s.toDark : s.toLight);
  }
  function setOpen(open) { menu.hidden = !open; toggle.setAttribute('aria-expanded', String(open)); }

  toggle.addEventListener('click', function () { setOpen(menu.hidden); });
  menu.querySelectorAll('.locale-option').forEach(function (option) {
    option.addEventListener('click', function () {
      locale = option.getAttribute('lang');
      try { localStorage.setItem('sca-locale', locale); } catch (e) {}
      setOpen(false);
      render();
    });
  });
  document.addEventListener('pointerdown', function (e) { if (!switcher.contains(e.target)) setOpen(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setOpen(false); });
  themeButton.addEventListener('click', function () {
    var light = !isLight();
    root.classList.toggle('theme-light', light);
    root.classList.toggle('theme-dark', !light);
    try { localStorage.setItem('sca-theme', light ? 'light' : 'dark'); } catch (e) {}
    render();
  });
  render();
})();`;
  // Keep "</script>" inside a string from ending the script tag early.
  return source.replace(/<\//g, '<\\/');
}

/**
 * The 404 page: the one static page visitors really see, since it loads no app.
 * Built from the app's own shell markup (see App.tsx and LocaleSwitcher.tsx) so it
 * looks like the rest of the site. English in the HTML; its script switches language.
 */
function NotFoundPage() {
  const text = (key: NotFoundKey) => ({ 'data-i18n': key, children: notFoundStrings(t)[key] });
  return (
    <div className="app-shell">
      <header className="site-header">
        <a className="brand" href="/" aria-label={t.header.homeAria} data-i18n-label="homeAria">
          <span className="brand-name">
            <span>SELF-CUSTODY</span> <strong>ACADEMY</strong>
          </span>
        </a>
        <div className="header-actions">
          <div className="locale-switcher">
            <button
              className="locale-toggle"
              type="button"
              aria-haspopup="menu"
              aria-expanded="false"
              aria-label={t.header.language}
              title={t.header.language}
            >
              <Languages size={15} strokeWidth={2.1} />
              <span className="locale-toggle-code">EN</span>
            </button>
            <div className="locale-menu" role="menu" aria-label={t.header.language} hidden>
              {LOCALES.map((option) => (
                <button
                  key={option.code}
                  className={`locale-option${option.code === 'en' ? ' active' : ''}`}
                  type="button"
                  role="menuitemradio"
                  aria-checked={option.code === 'en'}
                  lang={option.code}
                >
                  <span className="locale-option-code">{option.short}</span>
                  <span className="locale-option-label">{option.label}</span>
                  <Check size={14} strokeWidth={2.6} className="locale-option-check" />
                </button>
              ))}
            </div>
          </div>
          <button className="theme-toggle" type="button" title={t.header.toLight} aria-label={t.header.toLight}>
            <Sun size={16} strokeWidth={2.1} className="theme-toggle-icon theme-toggle-sun" />
            <Moon size={16} strokeWidth={2.1} className="theme-toggle-icon theme-toggle-moon" />
          </button>
        </div>
      </header>

      <main className="not-found">
        <h1 className="not-found-title" {...text('title')} />
        <p className="not-found-eyebrow" {...text('eyebrow')} />
        <p className="not-found-lead" {...text('lead')} />
        <div className="hero-actions not-found-actions">
          <a className="primary-button" href="/">
            <span {...text('home')} />
          </a>
          <a className="profile-link" href={SCREEN_PATHS.roadmap} {...text('lessons')} />
        </div>
      </main>

      <footer className="site-footer">
        <div className="footer-note">
          <span {...text('footerMode')} />
          <span className="footer-separator">•</span>
          <span {...text('footerNoBtc')} />
        </div>
        <div className="footer-end">
          <nav className="footer-links" aria-label={t.home.footerNavAria} data-i18n-label="footerNavAria">
            <a href={SCREEN_PATHS.about} className="footer-link" {...text('footerAbout')} />
            <span className="footer-separator" aria-hidden="true">•</span>
            <a href={SCREEN_PATHS.contact} className="footer-link" {...text('footerContact')} />
            <span className="footer-separator" aria-hidden="true">•</span>
            <a href={SCREEN_PATHS.donate} className="footer-link" {...text('footerDonate')} />
          </nav>
          <span className="footer-divider" aria-hidden="true" />
          <a className="footer-backer" href={CODE_ORANGE_URL} target="_blank" rel="noopener noreferrer">
            <span className="footer-backer-label" {...text('footerSupportedBy')} />
            <img className="footer-backer-logo footer-backer-logo--light" src="/code-orange-logo-light.png" alt="Code Orange dev school" />
            <img className="footer-backer-logo footer-backer-logo--dark" src="/code-orange-logo-dark.png" alt="Code Orange dev school" />
          </a>
        </div>
      </footer>
      <script dangerouslySetInnerHTML={{ __html: notFoundScript() }} />
    </div>
  );
}

export type StaticPage = {
  /** File to write, relative to the build output folder. */
  file: string;
  meta: PageMeta;
  /** Markup for inside #root. */
  body: string;
  /** Structured data for <head> (see structuredData.ts). */
  jsonLd?: JsonLd;
};

function page(file: string, meta: PageMeta, content: ReactNode, jsonLd?: JsonLd): StaticPage {
  return { file, meta, body: renderToStaticMarkup(<Layout>{content}</Layout>), jsonLd };
}

/** `/lessons/x` → `lessons/x.html`, which Netlify serves at `/lessons/x` with no trailing-slash redirect. */
function fileFor(path: string): string {
  return path === '/' ? 'index.html' : `${path.slice(1)}.html`;
}

function screenPage(screen: Screen, content: ReactNode, jsonLd: (path: string) => JsonLd): StaticPage {
  const meta = pageMeta(screen, t);
  return page(fileFor(meta.path), meta, content, jsonLd(meta.path));
}

/** Breadcrumbs only: a page one level below home, named as it's shown on screen. */
const crumb = (name: string) => (path: string) => simplePageJsonLd(name, path);

/** Every public page, plus the 404 page. The temporary /test playground is left out on purpose. */
export function staticPages(): StaticPage[] {
  return [
    page('index.html', { path: '/' }, <HomePage />, homeJsonLd()),
    screenPage('andy-intro', <GetStartedPage />, crumb(t.home.getStarted)),
    screenPage('path-selector', <ChooseYourJourneyPage />, crumb(t.pathSelector.title)),
    screenPage('roadmap', <RoadmapPage />, () => roadmapJsonLd(t)),
    ...LESSONS.map((lesson, i) =>
      screenPage(`scenario-${lesson.number}` as Screen, <LessonPage index={i} />, () => lessonJsonLd(t, i, lessonTitle(i))),
    ),
    screenPage('about', <AboutPage />, crumb(t.home.footerAbout)),
    screenPage('contact', <ContactPage />, crumb(t.home.footerContact)),
    screenPage('donate', <TipJarPage />, crumb(t.home.footerDonate)),
    {
      file: '404.html',
      meta: { path: '/404', title: 'Page not found', noindex: true },
      body: renderToStaticMarkup(<NotFoundPage />),
    },
  ];
}
