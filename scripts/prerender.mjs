// Runs at the end of `vite build` (see prerenderPages in vite.config.ts): writes one HTML file per public page into dist/, each with
// its own <title>, description, canonical URL and real page text (see
// src/prerender/staticPages.tsx). Without this every URL served the same empty
// index.html whose canonical pointed at the home page, so search engines treated
// the lessons as copies of the home page.
//
// Also writes dist/404.html, which Netlify serves with a real 404 status for unknown URLs.
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dist = resolve(root, 'dist');

const escapeAttr = (value) =>
  value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const escapeText = (value) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Replace exactly one match, or stop the build: a silent miss would ship wrong tags. */
function replaceOnce(html, pattern, replacement, what) {
  const matches = html.match(new RegExp(pattern.source, pattern.flags.replace('g', '') + 'g'));
  if (!matches || matches.length !== 1) {
    throw new Error(`prerender: expected one ${what} in dist/index.html, found ${matches?.length ?? 0}`);
  }
  return html.replace(pattern, () => replacement);
}

function setContent(html, attr, key, value) {
  return replaceOnce(
    html,
    new RegExp(`<meta ${attr}="${key}" content="[^"]*"\\s*/?>`),
    `<meta ${attr}="${key}" content="${escapeAttr(value)}" />`,
    `${attr}="${key}" tag`,
  );
}

/**
 * Write the page files into dist/. Runs inside `vite build` (prerenderPages in
 * vite.config.ts), in the same process: Bolt builds in a browser sandbox where
 * starting a separate node process is not reliable.
 */
export async function prerender() {
  const vite = await createServer({
    root,
    logLevel: 'error',
    server: { middlewareMode: true, hmr: false },
    appType: 'custom',
  });

  try {
    const { staticPages } = await vite.ssrLoadModule('/src/prerender/staticPages.tsx');
    const { headTags } = await vite.ssrLoadModule('/src/lib/pageMeta.ts');

    const template = readFileSync(resolve(dist, 'index.html'), 'utf8');
    const defaults = {
      title: template.match(/<title>([^<]*)<\/title>/)[1],
      description: template.match(/<meta name="description" content="([^"]*)"/)[1],
    };

    for (const page of staticPages()) {
      const head = headTags(page.meta, defaults);
      let html = template;
      html = replaceOnce(html, /<title>[^<]*<\/title>/, `<title>${escapeText(head.title)}</title>`, '<title>');
      html = setContent(html, 'name', 'description', head.description);
      html = setContent(html, 'property', 'og:title', head.title);
      html = setContent(html, 'property', 'og:description', head.description);
      html = setContent(html, 'property', 'og:url', head.url);
      html = setContent(html, 'name', 'twitter:title', head.title);
      html = setContent(html, 'name', 'twitter:description', head.description);

      const canonical = /<link rel="canonical" href="[^"]*"\s*\/?>/;
      if (head.noindex) {
        // The 404 page: no canonical, kept out of search, and no app script. The app
        // would otherwise draw the home page at a broken URL.
        html = replaceOnce(html, canonical, '<meta name="robots" content="noindex" />', 'canonical link');
        html = replaceOnce(html, /\s*<script type="module"[^>]*><\/script>/, '', 'app script');
        html = replaceOnce(html, /\s*<script>if \(location\.pathname === '\/'\)[^<]*<\/script>/, '', 'hero preload');
      } else {
        html = replaceOnce(html, canonical, `<link rel="canonical" href="${escapeAttr(head.url)}" />`, 'canonical link');
      }

      if (page.jsonLd) {
        // Escape "<" so the data can never close the script tag early.
        const json = JSON.stringify(page.jsonLd).replace(/</g, '\\u003c');
        html = replaceOnce(html, /<\/head>/, `    <script type="application/ld+json">${json}</script>\n  </head>`, '</head>');
      }

    html = replaceOnce(html, /<div id="root"><\/div>/, `<div id="root">${page.body}</div>`, '#root');

      const out = resolve(dist, page.file);
      mkdirSync(dirname(out), { recursive: true });
      writeFileSync(out, html);
      console.log(`prerender: ${page.file}`);
    }
  } finally {
    await vite.close();
  }
}

