// Structured data (schema.org JSON-LD) for each page's <head>: tells search engines what a
// page is (the site, the course, a lesson) and where it sits (breadcrumbs). Never shown on
// screen and never run by the browser. Written into the static files by scripts/prerender.mjs.
import type { Dictionary } from '@/locales/en';
import { LESSONS, lessonPath } from '@/lib/lessons';
import { SITE_NAME, SITE_ORIGIN } from '@/lib/pageMeta';
import { SCREEN_PATHS } from '@/lib/routes';

export type JsonLd = Record<string, unknown>;

const url = (path: string) => `${SITE_ORIGIN}${path}`;
const ORGANIZATION_ID = url('/#organization');
const WEBSITE_ID = url('/#website');
const COURSE_ID = url(`${SCREEN_PATHS.roadmap}#course`);
const ORGANIZATION: JsonLd = { '@type': 'Organization', '@id': ORGANIZATION_ID, name: SITE_NAME, url: url('/') };

function graph(...nodes: JsonLd[]): JsonLd {
  return { '@context': 'https://schema.org', '@graph': nodes };
}

/** Home › … › page. `trail` is everything after Home; the last item is the page itself. */
function breadcrumbs(trail: { name: string; path: string }[]): JsonLd {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: [{ name: SITE_NAME, path: '/' }, ...trail].map((crumb, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: crumb.name,
      item: url(crumb.path),
    })),
  };
}

const courseName = (t: Dictionary) => `Bitcoin Self-Custody ${t.pathSelector.fundamentals}`;

export function homeJsonLd(): JsonLd {
  return graph(
    ORGANIZATION,
    { '@type': 'WebSite', '@id': WEBSITE_ID, name: SITE_NAME, url: url('/'), inLanguage: ['en', 'th'], publisher: { '@id': ORGANIZATION_ID } },
  );
}

/** A page one level below home (Get started, About, Contact…). */
export function simplePageJsonLd(name: string, path: string): JsonLd {
  return graph(breadcrumbs([{ name, path }]));
}

export function roadmapJsonLd(t: Dictionary): JsonLd {
  return graph(
    {
      '@type': 'Course',
      '@id': COURSE_ID,
      name: courseName(t),
      description: t.seo.roadmap.description,
      url: url(SCREEN_PATHS.roadmap!),
      provider: ORGANIZATION,
      inLanguage: 'en',
      educationalLevel: 'Beginner',
      isAccessibleForFree: true,
      offers: { '@type': 'Offer', category: 'Free', price: 0, priceCurrency: 'USD' },
      hasCourseInstance: { '@type': 'CourseInstance', courseMode: 'Online' },
      hasPart: LESSONS.map((lesson, i) => ({
        '@type': 'LearningResource',
        name: t.seo.lessons[i].title,
        url: url(lessonPath(lesson)),
      })),
    },
    breadcrumbs([{ name: t.roadmap.label, path: SCREEN_PATHS.roadmap! }]),
  );
}

export function lessonJsonLd(t: Dictionary, index: number, visibleTitle: string): JsonLd {
  const lesson = LESSONS[index];
  return graph(
    {
      '@type': 'LearningResource',
      name: t.seo.lessons[index].title,
      description: t.seo.lessons[index].description,
      url: url(lessonPath(lesson)),
      learningResourceType: 'Interactive simulation',
      interactivityType: 'active',
      educationalLevel: 'Beginner',
      isAccessibleForFree: true,
      inLanguage: 'en',
      position: index + 1,
      // A bare reference to the roadmap's course, with no @type: typed as a Course here,
      // Google judges it as a full course on this page and flags it as invalid.
      isPartOf: { '@id': COURSE_ID },
      provider: ORGANIZATION,
    },
    breadcrumbs([
      { name: t.roadmap.label, path: SCREEN_PATHS.roadmap! },
      { name: visibleTitle, path: lessonPath(lesson) },
    ]),
  );
}
