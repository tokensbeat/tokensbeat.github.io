/// <reference types="vitest/config" />
import { readFileSync } from "node:fs";
import path from "node:path";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";
import { vendorNotices } from "./scripts/vendor-notices.mjs";

const at = (file: string) => path.resolve(import.meta.dirname, file);

/** Writes src/page/light.js, without its comment, into every template's <head>: it must run before anything is drawn. */
const light: Plugin = {
  name: "light",
  transformIndexHtml: {
    order: "pre",
    handler: (html) => html.replace("<!--light-->", () => `<script>${readFileSync(at("src/page/light.js"), "utf8").replace(/^\/\*[^]*?\*\/\s*/, "").trim()}</script>`),
  },
};

/** The dev server answers every address with the page the build would write there, made afresh, with the saved prices. */
const pagesInDev: Plugin = {
  name: "pages-in-dev",
  apply: "serve",
  configureServer(server) {
    return () => {
      server.middlewares.use(async (req, res, next) => {
        try {
          const { pages, assemble } = await server.ssrLoadModule("/src/entry-server.tsx");
          const url = req.originalUrl ?? "/";
          const file = `${decodeURI(new URL(url, "http://dev").pathname).slice(1)}index.html`;
          const all: { file: string; template: string; lang: string; head: string; render: () => string }[] = pages(JSON.parse(readFileSync(at("src/home/facts.json"), "utf8")));
          const page = all.find((p) => p.file === file) ?? all.find((p) => p.file === "404.html")!;
          const template = await server.transformIndexHtml(url, readFileSync(at(`${page.template}.html`), "utf8"));
          res.writeHead(page.file === file ? 200 : 404, { "Content-Type": "text/html; charset=utf-8" });
          res.end(assemble(template, { ...page, body: page.render() }));
        } catch (error) {
          next(error);
        }
      });
    };
  },
};

// The site: a plain Vite + React app, prerendered. `npm run build` makes the client (dist/), then the server build of
// src/entry-server.tsx (dist-ssr/), then scripts/prerender.mjs writes every page (and 404.html, robots.txt, sitemap.xml)
// into dist/ as finished HTML, each with the pages' policy tags. Three templates: index.html for the pages React
// hydrates, home.html and letter.html for the home page and the letter's two, which have only their own small scripts.
// Build-time settings: VITE_HOME_SITE_URL (the public origin, https://tokensbeat.com by default), VITE_HOME_API_ORIGIN
// (where the live checks go; unset: this origin), VITE_HOME_LETTER_API (where the letter's form and pages send; unset:
// sign-up is closed) and VITE_HOME_NOINDEX=1 (a preview).
export default defineConfig({
  appType: "mpa",
  plugins: [light, react(), pagesInDev, vendorNotices(at("src"))],
  resolve: { alias: { "@": at("src") } },
  // The legal pages read legal/*.md (src/docs/legal.ts), inside this folder: the dev server may serve them.
  server: { host: "127.0.0.1", port: 5330, strictPort: true },
  preview: { host: "127.0.0.1", port: 4331, strictPort: true },
  build: {
    sourcemap: false,
    // A browser that knows no modulepreload fetches the same files a moment later.
    modulePreload: { polyfill: false },
    // Fonts are files, never data: URLs in the stylesheet (the pages' policy allows fonts from this origin only).
    assetsInlineLimit: (file) => (/\.(woff2?|ttf|otf)$/.test(file) ? false : undefined),
    rolldownOptions: { input: ["index.html", "home.html", "letter.html"].map(at) },
    // The home page is only in the server build: its pictures come from there (scripts/prerender.mjs).
    ssrEmitAssets: true,
  },
  test: {
    // At most 8 workers: on a many-core machine Vitest's default (one per CPU) starved the jsdom pages past their
    // findBy waits.
    maxWorkers: 8,
    environment: "jsdom",
    globals: true,
    setupFiles: ["./src/test/setup.ts"],
    css: false,
    restoreMocks: true,
  },
});
