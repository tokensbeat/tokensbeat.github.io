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
import { ModelsContext, type NamedModels } from "./content/models";
import { isContentPage, type AppPage } from "./content/routes";
import type { ContentData } from "./docs/data";
import { langOfPath } from "./i18n";

// The page says what it is, and which models it names: data-page and data-models on its root (src/entry-server.tsx),
// the language in its address.
const root = document.getElementById("root")!;
const page = root.dataset.page as AppPage;
const models = JSON.parse(root.dataset.models!) as NamedModels;

function start(content: ContentData | null) {
  hydrateRoot(
    root,
    <StrictMode>
      <ModelsContext value={models}>
        <App lang={page === "404" ? "en" : langOfPath(location.pathname)} page={page} content={content} />
      </ModelsContext>
    </StrictMode>,
  );
}

// A guide or a legal document hydrates with its words, a module of their own (src/docs/data.ts); the other pages
// never load it.
if (isContentPage(page)) void import("./docs/data").then((m) => start(m.withModels(m.CONTENT_DATA, models)));
else start(null);
