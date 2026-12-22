// The pages React hydrates (index.html's script): every page but the home page and the letter's two, which have their own
// (src/home/page.ts, src/home/letter.ts). The stylesheets first, in cascade order: what every page shares, the base
// (layers declared), the colours, the pages.
import "./styles/frame.css";
import "./styles/app.css";
import "./styles/theme.css";
import "./styles/pages.css";
import "./styles/docs.css";
import { StrictMode } from "react";
import { hydrateRoot } from "react-dom/client";
import { App } from "./App";
import { isContentPage, type AppPage } from "./content/routes";
import type { ContentData } from "./docs/data";
import { langOfPath } from "./i18n";

// The page says what it is: data-page on its root (src/entry-server.tsx), the language in its address.
const root = document.getElementById("root")!;
const page = root.dataset.page as AppPage;

function start(content: ContentData | null) {
  hydrateRoot(
    root,
    <StrictMode>
      <App lang={page === "404" ? "en" : langOfPath(location.pathname)} page={page} content={content} />
    </StrictMode>,
  );
}

// A guide or a legal document hydrates with its words, a module of their own (src/docs/data.ts); the other pages
// never load it.
if (isContentPage(page)) void import("./docs/data").then((m) => start(m.CONTENT_DATA));
else start(null);
