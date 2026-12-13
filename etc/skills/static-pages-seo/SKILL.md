---
name: static-pages-seo
description: How selfcustody.academy gives every page its own HTML file (title, description, canonical, page text) and a real 404, and how that reaches the live site through Bolt and Netlify. Use when adding or renaming a page or lesson, changing page titles or descriptions, touching the build, _redirects, sitemap or 404 page, or when the live site shows wrong titles, every page as the home page, or Netlify's own "Page not found".
---

# Static page files for SEO, and getting them live

## Why this exists

The site is a single-page React app (Vite). Before this, every URL served the same
`index.html`, whose canonical pointed at `/`. Google treated every lesson as a copy of the
home page, and found no links to them, because links only appear once the JavaScript runs.
Only the home page was indexed.

Now the build writes a real HTML file for each page. Each file has its own `<title>`,
description, og/twitter tags and canonical, plus readable text and internal links inside
`#root`. The React app replaces that text as soon as it loads.

## How it works

| Piece | Role |
|---|---|
| `src/lib/routes.ts` | Lists every page with its own URL (`SCREEN_PATHS`), old URLs (`PATH_ALIASES`) and `pageMeta()` (each page's title and description). The app and the build both use it. |
| `src/lib/pageMeta.ts` | `headTags()` turns the meta into final tags; `applyPageMeta()` sets them in the browser. |
| `src/prerender/staticPages.tsx` | The static text for each page, and `NotFoundPage` (the 404 page: the app's header, language and theme toggles, and footer, centred "404", plus a small inline script, since it loads no React). `staticPages()` returns `{file, meta, body}` for each page. |
| `scripts/prerender.mjs` | `prerender()`: loads the two modules above through Vite's `ssrLoadModule`, then fills each page into `dist/index.html` and writes `dist/<path>.html` (e.g. `about.html`, `lessons/send-bitcoin.html`) and `dist/404.html`. Each replacement must match exactly once, or the build fails. Noindex pages get `robots noindex` and no canonical, and lose the app script. |
| `vite.config.ts` → `prerenderPages()` | Runs `prerender()` in `closeBundle`, **inside the build process**. |
| `public/_redirects` | 301s for old URLs, `/test` → app, and a 200 fallback to `/index.html` for every page. There is no `/*` catch-all. |
| `public/sitemap.xml` | Must list exactly the indexable pages. |
| `index.html` + `src/index.css` | Hide the static text with `.has-js .static-page-preload` (it reappears after 4s if the app never loads). |
| `src/prerender/staticPages.test.tsx` | Checks the sitemap matches the pages, each file name matches its path, the 404 page, and that `_redirects` has a fallback for every page. |

Files are named `about.html`, not `about/index.html`, so Netlify serves `/about` directly.
`/about/` gets a 301 to `/about`.

## How it reaches the live site

- **Flow:** GitHub `main` → Bolt (its own copy of the project) → Bolt builds → Netlify serves `dist/`.
- **Pushing to GitHub alone does not publish anything.** The user must sync Bolt with the latest `main`, then deploy from Bolt.
- **Bolt runs `vite build` directly, not `npm run build`, and builds in a browser sandbox.** Anything that only runs from the npm script, or that starts a separate node process (`execFileSync`, `spawn`), gets skipped or fails silently, and Bolt still publishes `dist/`. That is why the page step lives in a Vite plugin hook and runs in the same process. Keep it that way.
- **Netlify:** if a file exists at the URL (`/about` → `about.html`), it is served and `_redirects` rules (not forced) are ignored. An unknown URL with no matching rule gets `dist/404.html` with status 404.

## Lessons from what went wrong

1. After the first deploy, nothing changed: Bolt hadn't pulled the new `main`.
2. Then every page except `/` showed Netlify's default "Page not found". The catch-all was gone, but the page files were never written, because the step only ran in `npm run build`.
3. Moving it into a `closeBundle` hook that used `execFileSync` still produced no files on Bolt. Running it in-process (`await import('./scripts/prerender.mjs')` then `await prerender()`) worked.
4. The per-page 200 fallbacks in `_redirects` mean a broken build can't take pages down again. Pages would then show the home page's title instead of a 404.

## When adding or renaming a page or lesson

1. Add it to `SCREEN_PATHS` and to `pageMeta()` in `src/lib/routes.ts`. Lessons come from `LESSONS` in `src/lib/lessons.ts`. Never change a slug that's already live; add the old URL to `PATH_ALIASES` and a 301 in `_redirects`.
2. Add its static text in `src/prerender/staticPages.tsx`.
3. Add a 200 fallback line in `public/_redirects`, and add it to `public/sitemap.xml` (skip both for noindex pages).
4. Check locally (Node 26 needs the flag for jsdom tests):
   ```sh
   rm -rf dist && npx vite build          # must print "prerender: <file>" per page
   NODE_OPTIONS=--no-experimental-webstorage npx vitest run
   npm run typecheck && npx tsc --noEmit -p tsconfig.node.json
   npx vite preview --port 4173           # view-source of each URL; the dev server never shows this
   ```
   `vite dev` and `vite preview` fall back to the app for unknown URLs and ignore `_redirects`. Only the live site shows real 404s and redirects.
5. Push `dev`, merge into `main` with `--no-ff` (repo convention), and push. Then ask the user to sync and deploy from Bolt.

## Checking the live site

```sh
for p in / /roadmap /lessons/set-up-hardware-wallet /about /about/ /donate /xyz-not-real; do
  printf "%-36s %s | %s | %s\n" "$p" \
    "$(curl -s -o /tmp/p.html -w '%{http_code} %{redirect_url}' https://selfcustody.academy$p)" \
    "$(grep -o '<title>[^<]*</title>' /tmp/p.html | head -1)" \
    "$(grep -o '<link rel="canonical" href="[^"]*"\|name="robots" content="[^"]*"' /tmp/p.html | head -1)"
done
```

Expected: each page returns 200 with its own title and canonical. `/about/` and `/donate` return 301. Unknown URLs return 404 with "Page not found · Self-Custody Academy" and `noindex`.

How to read the symptoms:
- **Every page has the home page's title, and the home page's JS file name hasn't changed.** Bolt deployed an old copy; sync it.
- **Netlify's default 404 page, or the home page's title on every page.** The page files weren't written (pages only load at all thanks to the fallbacks). Check that `prerenderPages()` still runs in-process, and ask the user for Bolt's build log.
- **`/donate` doesn't redirect.** The new `_redirects` isn't deployed.

After a deploy that changes pages, tell the user to request indexing in Search Console (URL inspection → Test live URL → Request indexing, about 10 a day) and to resubmit `sitemap.xml`.
