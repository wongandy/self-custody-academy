import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import en from '@/locales/en';
import th from '@/locales/th';
import { headTags } from '@/lib/pageMeta';
import { SCREEN_PATHS } from '@/lib/routes';
import { staticPages } from './staticPages';

const defaults = { title: 'Home title', description: 'Home description' };
const pages = staticPages();

describe('static pages', () => {
  it('has a _redirects fallback for every page, in case a build ships without the page files', () => {
    const redirects = readFileSync(resolve(__dirname, '../../public/_redirects'), 'utf8');
    const fallbacks = redirects
      .split('\n')
      .map((line) => line.trim().split(/\s+/))
      .filter(([from, to, status]) => from?.startsWith('/') && to === '/index.html' && status === '200')
      .map(([from]) => from);
    expect(new Set(fallbacks)).toEqual(new Set(Object.values(SCREEN_PATHS)));
  });

  it('writes one page per sitemap URL, each with its own canonical', () => {
    const xml = readFileSync(resolve(__dirname, '../../public/sitemap.xml'), 'utf8');
    const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
    const indexable = pages.filter((page) => !page.meta.noindex);
    expect(indexable.map((page) => headTags(page.meta, defaults).url).sort()).toEqual([...urls].sort());
  });

  it('serves each page from a file matching its URL', () => {
    for (const page of pages.filter((p) => !p.meta.noindex)) {
      const expected = page.meta.path === '/' ? 'index.html' : `${page.meta.path.slice(1)}.html`;
      expect(page.file).toBe(expected);
    }
  });

  it('gives a lesson its own heading, mentor text and links to its neighbours', () => {
    const page = pages.find((p) => p.file === 'lessons/receive-bitcoin.html')!;
    expect(page.body).toContain(`<h1>Lesson 4: ${en.roadmap.titles[3]}</h1>`);
    expect(page.body).toContain('Let&#x27;s walk through receiving Bitcoin');
    expect(page.body).toContain('href="/lessons/connect-wallet-software"');
    expect(page.body).toContain('href="/lessons/recover-hardware-wallet"');
  });

  it('drops inline icon markers from mentor lines', () => {
    for (const page of pages) expect(page.body).not.toMatch(/\{(icon|paper)\}/);
  });

  it('keeps the 404 page out of search', () => {
    const page = pages.find((p) => p.file === '404.html')!;
    expect(page.meta.noindex).toBe(true);
  });

  it('builds the 404 page from the site shell, centred', () => {
    const { body } = pages.find((p) => p.file === '404.html')!;
    expect(body).toContain('class="app-shell"');
    expect(body).toContain('class="site-header"');
    expect(body).toContain('class="site-footer"');
    expect(body).toContain('>404</h1>');
    expect(body).not.toContain('not-found-sign');
    expect(body).toContain('class="primary-button" href="/"');
    expect(body).toContain('href="/roadmap"');
    // Visitors see this page, so it isn't the hidden search-engine text
    expect(body).not.toContain('static-page');
  });

  it('gives the 404 page a working language menu and theme button', () => {
    const { body } = pages.find((p) => p.file === '404.html')!;
    expect(body).toContain('class="locale-toggle"');
    expect(body).toContain('class="theme-toggle"');
    expect(body).toContain(th.notFound.lead);
    expect(body).toContain("localStorage.setItem('sca-theme'");
    expect(body).toContain("localStorage.setItem('sca-locale'");
  });
});
