/**
 * The own part of a page that React hydrates (every page but the home page and the letter's two), in one language: what
 * stands between the head and the foot, which are written once (src/page/chrome.tsx). The same tree is rendered to HTML
 * at build time (entry-server.tsx) and hydrated in the browser (main.tsx); nothing in it may differ between the two (no
 * dates, no storage, no window). A content page (a guide or a legal document: src/content/routes.ts) needs its words,
 * `content` (src/docs/data.ts), which the prerender imports and the browser loads before it hydrates such a page.
 */
import { isContentPage, type AppPage } from "@/content/routes";
import { ContentPage } from "@/docs/ContentPage";
import type { ContentData } from "@/docs/data";
import { I18nProvider, type Lang } from "@/i18n";
import { KitWords } from "@/i18n/kitWords";
import { NotFound } from "@/page/NotFound";
import { PAGE_COMPONENTS } from "@/page/pages";

function Own({ page, content }: { page: AppPage; content: ContentData | null }) {
  if (page === "404") return <NotFound />;
  if (isContentPage(page)) return <ContentPage page={page} data={content} />;
  const Page = PAGE_COMPONENTS[page as keyof typeof PAGE_COMPONENTS];
  if (!Page) throw new Error(`no component for page ${page}`);
  return <Page />;
}

export function App({ lang, page, content = null }: { lang: Lang; page: AppPage; content?: ContentData | null }) {
  const titleId = page === "404" ? "nf-title" : isContentPage(page) ? "content-title" : `${page}-title`;
  return (
    <I18nProvider lang={lang}>
      <KitWords>
        <main id="main" className="h-main" tabIndex={-1} aria-labelledby={titleId}>
          <Own page={page} content={content} />
        </main>
      </KitWords>
    </I18nProvider>
  );
}
