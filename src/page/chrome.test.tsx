/**
 * The head and the foot every page has (chrome.tsx): the home page's chapters are places on it there and lead to it
 * from elsewhere; the other language is this page's own; the console speaks the page's language; the foot has our mark
 * and name, day and night once more, and the downloads the build read.
 */
import { render, screen, within } from "@testing-library/react";
import { appPagePath, CONTENT_PAGES, type AppPage } from "@/content/routes";
import { PAGE_IDS } from "@/content/site";
import FACTS from "@/home/facts.json";
import { LANGS, tagOf } from "@/i18n";
import { Foot, Head } from "./chrome";

const PAGES: AppPage[] = [...PAGE_IDS, ...CONTENT_PAGES, "letter:confirm", "letter:unsubscribe", "404"];

const hrefs = (scope: HTMLElement) => within(scope).getAllByRole("link").map((a) => a.getAttribute("href"));

describe.each(PAGES.flatMap((page) => LANGS.map((lang) => [page, lang] as const)))("%s in %s", (page, lang) => {
  it("has the head: home, the chapters, this page in the other language, day and night, an account", () => {
    render(<Head page={page} lang={lang} />);
    const head = screen.getByRole("banner");
    const home = lang === "zh" ? "/zh/" : "/";
    const other = lang === "zh" ? "en" : "zh";
    expect(within(head).getByRole("link", { name: "TokensBeat" })).toHaveAttribute("href", home);
    const switcher = within(head).getByRole("link", { name: other === "zh" ? "中文" : "English" });
    expect(switcher).toHaveAttribute("href", appPagePath(page, other));
    expect([switcher.lang, switcher.getAttribute("hreflang")]).toEqual([tagOf(other), tagOf(other)]);
    expect(within(head).getByRole("button")).toHaveAttribute("id", "light");
    expect(screen.getAllByRole("link")[0]).toHaveAttribute("href", "#main");
    if (page.startsWith("letter:")) {
      expect(within(head).queryByRole("navigation")).toBeNull();
      expect(hrefs(head)).toHaveLength(2);
      return;
    }
    const place = page === "home" ? "" : home;
    expect(hrefs(within(head).getByRole("navigation"))).toEqual(["#aha", "#aha-work", "#key", "#models", "#letter"].map((id) => place + id));
    expect(hrefs(head).at(-1)).toBe(`https://console.tokensbeat.com/register${lang === "zh" ? "?lang=zh" : ""}`);
  });

  it("has the foot: the models, prices, docs, help, status, terms and privacy policy in its language, and no page of ours twice", () => {
    render(<Foot page={page} lang={lang} facts={FACTS} />);
    const foot = screen.getByRole("contentinfo");
    const other = lang === "zh" ? "en" : "zh";
    // The other language's link is this page's own address: it is looked at by itself.
    const links = hrefs(foot).filter((href) => href !== appPagePath(page, other));
    expect(links).toContain(appPagePath("legal:terms", lang));
    expect(links).toContain(appPagePath("legal:privacy", lang));
    expect(new Set(links).size).toBe(links.length);
    if (page.startsWith("letter:")) return expect(links).toHaveLength(2);
    const own = within(foot).getByRole("link", { name: "TokensBeat" });
    expect(own).toHaveAttribute("href", appPagePath("home", lang));
    expect(own.querySelector("svg")).toBeInTheDocument();
    expect(within(foot).getByRole("link", { name: other === "zh" ? "中文" : "English" })).toHaveAttribute("href", appPagePath(page, other));
    expect(within(foot).getByRole("button")).toHaveClass("light");
    // The large name is a picture of the one beside the mark: it is not read out twice.
    expect(foot.lastElementChild).toHaveTextContent(/^TokensBeat$/);
    expect(foot.lastElementChild).toHaveAttribute("aria-hidden", "true");
    expect(links).toEqual(expect.arrayContaining(["https://aha.tokensbeat.com/", FACTS.windows.url, FACTS.android.url]));
    expect(links).toContain(`${page === "home" ? "" : appPagePath("home", lang)}#letter`);
    expect(links).toEqual(expect.arrayContaining(["models", ...(page === "home" ? [] : ["pricing"]), "docs:quickstart", "help", "status"].map((id) => appPagePath(id as AppPage, lang))));
    expect(links.join(" ")).not.toMatch(/news\.tokensbeat|\/plaza|admin/);
  });
});
