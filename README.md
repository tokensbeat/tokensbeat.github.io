# TokensBeat site

TokensBeat's public website: the home page, the product pages, the docs and the legal documents, in English and
Chinese, at <https://tokensbeat.com>. It is a Vite + React app, prerendered to static HTML and served from the Singapore
host (`deploy/singapore`). How it is built, published and served: the wiki page
[Homepage](https://github.com/tokensbeat/prototype/wiki/Homepage).

| Where | What |
|---|---|
| `src/home/` | The home page and the daily letter's two small pages. React writes them at build time only; what moves is plain scripts (`page.ts`, `sky.ts`, `letter.ts`). Every word is in `words.json`, the supported models come from `facts.ts`; the page says no price |
| `src/page/chrome.tsx`, `src/styles/frame.css` | The head, the foot, the type and the colours of every page |
| `src/page/`, `src/docs/`, `src/content/` | The product pages, the docs and legal pages, and their words |
| `scripts/facts.mjs` | The public price list and the newest downloads, read at every build |
| `scripts/art/` | The programs that made the pictures of the sky and the title fonts |

## Develop

Node 22.22 or later.

```sh
npm ci
npm run dev        # http://127.0.0.1:5330, with the models saved in src/home/facts.json
npm run check      # typecheck, lint, tests, and no reseller named in public text
```

## Build

```sh
VITE_HOME_API_ORIGIN=https://api.tokensbeat.com HOME_STATUS_PROBE=0 npm run build
SITE_ORIGIN=https://tokensbeat.com API_ORIGIN=https://api.tokensbeat.com npm run check:dist
npm run check:browser    # opens every page of dist/ in Google Chrome (CHROME=<path> for another one)
npm run preview          # serves dist/ on http://127.0.0.1:4331
```

`VITE_HOME_SITE_URL` is the public origin, `https://tokensbeat.com` by default. Only a build for that one is indexable;
any other origin marks every page `noindex` and writes no sitemap. `VITE_HOME_API_ORIGIN` is where the pages' live checks go (prices,
top-up status, API health). `VITE_HOME_LETTER_API` is the daily letter's server: with it the sign-up form and the
letter's pages are open; without it they say that sign-up opens soon and send nothing. The release for tokensbeat.com has
it. The GitHub Pages build doesn't, because the letter's server answers tokensbeat.com only.

The supported models on the home page are the public price list's at the time of the build, by their names only. If the
list can't be read, or no page can be made from it, the build takes the last good one: the published site's
(`/facts.json`), else the repository's, and leaves a warning. `HOME_FACTS=saved` takes the repository's without asking;
`node scripts/facts.mjs` renews it: do so whenever a download gets a new version, before the older file is taken away.
A model on the list that `src/home/models.json` gives no name is left out, and the build says which. The price page asks
for the prices itself, in the visitor's browser. What opens the top models (the two amounts and the models) comes with the
list at the build; while the list doesn't say it, the build takes it from `src/home/facts.json` and leaves a warning.

The docs and the AI models page name models too, all of them from that list: `{gpt}`, `{claude}`, `{image}`… in an
example (`src/content/examples.ts`) or a guide (`src/docs/articles.ts`) become one that is offered, and a test finds any
model name in the pages that isn't on the list.

## Pictures and fonts

The home page's pictures of the sky and the two title fonts are made by programs in `scripts/art/`, by hand and only when
they have to change; no build or check runs them. What each needs is written at its top.

```sh
python3 scripts/art/milkyway.py                        # the Milky Way, computed: src/home/img/sky-*.webp
npm run build && node scripts/art/stills.mjs           # the stills and the link previews: src/home/img/still-*.webp, public/og
npm run build && python3 scripts/art/fonts.py          # the title fonts, cut again for new Chinese headings: src/styles/fonts
python3 scripts/art/lock.py                            # the lock of the price map, a font of one sign: src/styles/fonts/lock.woff2
```

## Publish

`main` takes changes only through a pull request whose `build` check passed; nobody can force-push or delete it (the
repository's ruleset `main`). No review is required.

Two workflows check and build on every push to `main`, every six hours (to refresh the models, the downloads and the status
page's snapshot, `status.json`) and by hand:

- `.github/workflows/release.yml` publishes the build for https://tokensbeat.com as a GitHub Release (`home.tar.gz` and
  its sha256, packed by `scripts/release-pack.mjs`). The Singapore host's timer installs the newest release within five
  minutes (`deploy/singapore`). A pull request runs its build, its browser check and its pack without publishing;
- `.github/workflows/pages.yml` publishes a second copy on GitHub Pages at https://tokensbeat.github.io, every page
  `noindex`, until it is retired.

## Legal documents

`legal/` holds the Markdown of the terms, the privacy policy and the operators' compliance commitment. They are a
copy: the TokensBeat product repository owns these texts, and a check there fails while the two differ. Change them
there first, then copy the files here unchanged.
