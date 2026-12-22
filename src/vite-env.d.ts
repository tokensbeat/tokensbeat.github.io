/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** The site's public origin, for canonical links, hreflang, Open Graph and the sitemap (src/seo/head.ts). */
  readonly VITE_HOME_SITE_URL?: string;
  /** The API origin the live checks call (src/page/live.ts); unset: this site's own origin. */
  readonly VITE_HOME_API_ORIGIN?: string;
  /** "1": keep every page out of search engines (a preview build; src/seo/head.ts). */
  readonly VITE_HOME_NOINDEX?: string;
  /** The daily letter's server (https://<host>/<path>): it opens the sign-up form and the letter's pages; unset, both
   *  say that sign-up opens soon and send nothing (src/home/Home.tsx). */
  readonly VITE_HOME_LETTER_API?: string;
}
