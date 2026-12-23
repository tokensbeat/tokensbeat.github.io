/**
 * The head and the foot of every page, written once at build time (src/entry-server.tsx) round the page's own part, so
 * they are the same everywhere and need no script of their own; day and night is light.js, in every page's <head>.
 * The head names the home page's chapters: on the home page they are places on it, elsewhere they lead there. The
 * letter's two small pages have a head and a foot with only what such a page needs.
 */
import { AHA_URL, consoleUrl } from "@/content/links";
import { appPagePath, docPath, legalPath, type AppPage } from "@/content/routes";
import { pagePath } from "@/content/site";
import type { Facts } from "@/home/facts";
import { sayIn } from "@/home/words";
import { tagOf, type Lang } from "@/i18n";
import { Sign } from "./signs";

/** The home page's chapters, in its order. */
export const CHAPTERS = ["aha", "aha-work", "key", "models", "balance", "letter"] as const;

const isLetter = (page: AppPage) => page.startsWith("letter:");
/** An address on the home page: "#models" there, "/#models" elsewhere. */
const homePlace = (page: AppPage, lang: Lang, place: string) => (page === "home" ? "" : pagePath("home", lang)) + `#${place}`;

/** Day and night (light.js). The head's has the id; the foot has a second one. */
function LightButton({ label, id }: { label: string; id?: string }) {
  return (
    <button className="plain light" id={id} type="button" aria-label={label}>
      <svg className="moon" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" aria-hidden="true">
        <path d="M15.2 11.1A6.7 6.7 0 0 1 6.9 2.8a6.7 6.7 0 1 0 8.3 8.3Z" />
      </svg>
      <svg className="sun" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" aria-hidden="true">
        <circle cx="9" cy="9" r="3.1" />
        <path d="M9 1.6v1.6M9 14.8v1.6M1.6 9h1.6M14.8 9h1.6M3.8 3.8l1.1 1.1M13.1 13.1l1.1 1.1M3.8 14.2l1.1-1.1M13.1 4.9l1.1-1.1" />
      </svg>
    </button>
  );
}

export function Head({ page, lang }: { page: AppPage; lang: Lang }) {
  const say = sayIn(lang);
  const other: Lang = lang === "zh" ? "en" : "zh";
  return (
    <>
      <a className="skip" href="#main">
        {say("skip")}
      </a>
      <header className="top">
        <a className="brand" href={pagePath("home", lang)}>
          TokensBeat
        </a>
        {!isLetter(page) && (
          <nav aria-label={say(page === "home" ? "nav-label" : "nav-label-away")}>
            {CHAPTERS.filter((id) => id !== "balance").map((id) => (
              <a key={id} href={homePlace(page, lang, id)}>
                {say(`t-${id}`)}
              </a>
            ))}
          </nav>
        )}
        <div className="right">
          <a className="plain" id="other" href={appPagePath(page, other)} lang={tagOf(other)} hrefLang={tagOf(other)}>
            {other === "zh" ? "中文" : "English"}
          </a>
          <LightButton label={say("light-label")} id="light" />
          {!isLetter(page) && (
            <a className="pill dark" href={consoleUrl("/register", lang)}>
              {say("join")}
              <Sign of="out" />
            </a>
          )}
        </div>
      </header>
    </>
  );
}

/**
 * The TokensBeat mark in one colour, the console's drawing (public/favicon.svg has the same): the core, cut where the
 * orbit crosses it; the orbit, cut around the moon; the moon.
 */
function Mark() {
  const orbit = { d: "M78 256A178 62 0 0 0 434 256", transform: "rotate(-22 256 256)", fill: "none", strokeLinecap: "round" } as const;
  const whole = { maskUnits: "userSpaceOnUse", x: -64, y: -64, width: 640, height: 640 } as const;
  return (
    <svg viewBox="0 0 512 512" aria-hidden="true">
      <mask id="mark-core" {...whole}>
        <rect x="-64" y="-64" width="640" height="640" fill="#fff" />
        <path {...orbit} stroke="#000" strokeWidth="54" />
      </mask>
      <mask id="mark-orbit" {...whole}>
        <rect x="-64" y="-64" width="640" height="640" fill="#fff" />
        <circle cx="421" cy="189" r="37" />
      </mask>
      <g transform="translate(256 256) scale(1.08) translate(-265 -254)" fill="currentColor">
        <circle cx="256" cy="256" r="92" mask="url(#mark-core)" />
        <g mask="url(#mark-orbit)">
          <path {...orbit} stroke="currentColor" strokeWidth="26" />
        </g>
        <circle cx="421" cy="189" r="30" />
      </g>
    </svg>
  );
}

export function Foot({ page, lang, facts }: { page: AppPage; lang: Lang; facts: Facts }) {
  const say = sayIn(lang);
  const other: Lang = lang === "zh" ? "en" : "zh";
  const owner = `© ${new Date(facts.read).getUTCFullYear()} TokensBeat`;
  const rules = [
    { href: legalPath("terms", lang), label: say("foot-terms") },
    { href: legalPath("privacy", lang), label: say("foot-privacy") },
  ];
  if (isLetter(page)) {
    return (
      <footer className="foot">
        <p>
          {owner} <a href={rules[0].href}>{rules[0].label}</a> <a href={rules[1].href}>{rules[1].label}</a>
        </p>
      </footer>
    );
  }
  const columns = [
    {
      title: say("foot-use"),
      links: [
        { href: `${AHA_URL}/`, label: "Aha" },
        { href: facts.windows.url, label: say("foot-win") },
        { href: facts.android.url, label: say("foot-droid") },
        { href: homePlace(page, lang, "letter"), label: say("t-letter") },
      ],
    },
    {
      title: say("foot-look"),
      links: [
        { href: pagePath("models", lang), label: say("foot-models") },
        // The home page leads to no prices.
        ...(page === "home" ? [] : [{ href: pagePath("pricing", lang), label: say("foot-prices") }]),
        { href: docPath("quickstart", lang), label: say("foot-docs") },
        { href: pagePath("help", lang), label: say("foot-help") },
        { href: pagePath("status", lang), label: say("foot-status") },
      ],
    },
    {
      title: say("foot-account"),
      links: [
        { href: consoleUrl("/register", lang), label: say("join") },
        { href: consoleUrl("/login", lang), label: say("foot-sign") },
        { href: consoleUrl("/keys", lang), label: say("foot-keys") },
        { href: consoleUrl("/purchase", lang), label: say("foot-top") },
      ],
    },
    { title: say("foot-rules"), links: rules },
  ];
  return (
    <footer className="foot">
      <div className="cols">
        <a className="own" href={pagePath("home", lang)}>
          <Mark />
          TokensBeat
        </a>
        {columns.map((column) => (
          <div key={column.title}>
            <h2>{column.title}</h2>
            <ul>
              {column.links.map((link) => (
                <li key={link.href}>
                  <a href={link.href}>{link.label}</a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="last">
        <p>{owner}</p>
        <a className="plain" href={appPagePath(page, other)} lang={tagOf(other)} hrefLang={tagOf(other)}>
          {other === "zh" ? "中文" : "English"}
        </a>
        <LightButton label={say("light-label")} />
      </div>
      <p className="name" aria-hidden="true">
        TokensBeat
      </p>
    </footer>
  );
}
