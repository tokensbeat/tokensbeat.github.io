/**
 * / and /zh/: the home page's own part, between the common head and foot (../page/chrome.tsx). React writes it once, at
 * build time; what a visitor can move is page.ts and sky.ts, plain scripts that find their places by id. One centred
 * column in hairlines with a square on every crossing, the Milky Way on top, then six drawings of what one can do here,
 * and a chapter for each. The models come from the public list (facts.ts), every word from words.json. The page is about
 * the products: it names the models they work with and says no price of a model and no cost of a use.
 */
import type { CSSProperties, ReactNode } from "react";
import { AHA_URL, consoleUrl } from "@/content/links";
import { legalPath } from "@/content/routes";
import { pagePath } from "@/content/site";
import type { Lang } from "@/i18n";
import { CHAPTERS } from "@/page/chrome";
import { Sign } from "@/page/signs";
import { patterns, plates, round, type Drawing } from "./drawings";
import { makerName, megabytes, type HomeFacts } from "./facts";
import { request } from "./request";
import stillDay from "./img/still-light-wide.webp";
import stillDayTall from "./img/still-light-tall.webp";
import { sayIn, SECTIONS, withParts, type Say } from "./words";

/** Where the letter's form and pages send what a visitor asks for; empty while sign-up is closed. */
export const LETTER_API = import.meta.env.VITE_HOME_LETTER_API || "";

const vars = (values: Record<`--${string}`, string | number>) => values as CSSProperties;
const two = (n: number) => String(n).padStart(2, "0");

/** The textures every drawing on a page is filled with. */
export function Textures() {
  return (
    <svg className="defs" aria-hidden="true" width="0" height="0">
      <defs dangerouslySetInnerHTML={{ __html: patterns() }} />
    </svg>
  );
}
export function Plate({ drawing }: { drawing: Drawing }) {
  return <svg className="plate" viewBox={drawing.viewBox} aria-hidden="true" dangerouslySetInnerHTML={{ __html: drawing.inside }} />;
}

interface Part {
  lang: Lang;
  say: Say;
  facts: HomeFacts;
}
type ChapterId = (typeof CHAPTERS)[number];

/** A chapter: its number and name (back to the sheet), its heading and words, its figure, its buttons. */
function Chapter({ id, say, title, words, actions, children }: { id: ChapterId; say: Say; title: string; words: ReactNode[]; actions?: ReactNode; children?: ReactNode }) {
  return (
    <section className="row chapter" id={id}>
      <div className="text">
        <a className="back" href="#sheet">
          <Sign of="up" />
          <span className="mono">{two(CHAPTERS.indexOf(id) + 1)}</span>
          <i>/</i>
          {say(`t-${id}`)}
        </a>
        <h2>{title}</h2>
        {words.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </div>
      {children}
      {actions && <p className="text go">{actions}</p>}
    </section>
  );
}

function PillLink({ href, sign, quiet = false, children }: { href: string; sign: "out" | "down" | "next"; quiet?: boolean; children: ReactNode }) {
  return (
    <a className={quiet ? "pill quiet" : "pill"} href={href}>
      {children}
      <Sign of={sign} />
    </a>
  );
}

function Opening({ say }: Part) {
  return (
    <section className="open">
      <div className="art" id="art" aria-hidden="true" data-name={say("sky-name")}>
        <canvas />
        <noscript>
          <picture className="still">
            <source media="(max-aspect-ratio: 1/1)" srcSet={stillDayTall} />
            <img src={stillDay} alt="" />
          </picture>
        </noscript>
      </div>
      <div className="row title">
        <h1>
          {say("over")} <strong>{say("big")}</strong>
        </h1>
        <div>
          <p>{say("lead")}</p>
          <PillLink href="#sheet" sign="down">
            {say("see")}
          </PillLink>
        </div>
      </div>
    </section>
  );
}

/** The six drawings; pressed, each leads to its chapter. The tour shows them one after the other, large. */
function Sheet({ say, facts }: Part) {
  const drawings = plates(facts.makers.map((m) => m.models.length));
  return (
    <section className="row sheet-row" id="sheet" aria-labelledby="sheet-title">
      <div className="sheet-head">
        <h2 id="sheet-title">{say("sheet-title")}</h2>
        <button className="pill dark" id="tour-open" type="button" aria-controls="tour" aria-expanded="false">
          <Sign of="play" />
          {say("tour")}
        </button>
      </div>
      <div className="tour" id="tour" hidden role="region" aria-label={say("tour-name")} data-stop={say("tour-stop")} data-go={say("tour-go")}>
        <div className="stage" />
        <div className="told">
          <button className="plain close" type="button" aria-label={say("tour-close")}>
            <Sign of="close" />
          </button>
          <p className="mono count" />
          <h3 />
          <p className="line" aria-live="polite" />
          <a className="link" href="#aha">
            {say("tour-read")}
          </a>
          <div className="steps">
            <button type="button" className="plain" data-step="-1" aria-label={say("tour-back")}>
              <Sign of="back" />
            </button>
            <button type="button" className="plain" data-step="0">
              <span className="stop">
                <Sign of="pause" />
              </span>
              <span className="go">
                <Sign of="play" />
              </span>
              <span className="sr">{say("tour-stop")}</span>
            </button>
            <button type="button" className="plain" data-step="1" aria-label={say("tour-next")}>
              <Sign of="next" />
            </button>
            <i className="bar" />
          </div>
        </div>
      </div>
      <ul className="tiles">
        {CHAPTERS.map((id, i) => (
          <li key={id}>
            <a className="tile" href={`#${id}`}>
              <span className="mono">{two(i + 1)}</span>
              <Plate drawing={drawings[i]} />
              <h3>{say(`t-${id}`)}</h3>
              <Sign of="down" />
              <span className="told-line" hidden>
                {say(`s-${id}`)}
              </span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** A bot that asks, drawn: where it is on its round, and what it says there. For a screen reader it is one sentence. */
function AskingBot({ say }: { say: Say }) {
  return (
    <div className="round" role="img" aria-label={say("aha-alt")}>
      <div className="stage">
        <Plate drawing={round()} />
      </div>
      <div className="asks">
        <p className="who">
          <svg viewBox="0 0 20 12">
            <path d="M0 0h4v4H0zM8 0h4v4H8zM16 0h4v4h-4zM0 8h4v4H0zM8 8h4v4H8zM16 8h4v4h-4z" />
          </svg>
          {say("aha-bot")} <span className="mono">08:09</span>
        </p>
        <p>{say("aha-read")}</p>
        <p className="big">{say("aha-ask")}</p>
        <p className="mono at">millers.example/flour</p>
        <p className="answers">
          <span>
            <Sign of="check" />
            {say("aha-yes")}
          </span>{" "}
          <span>
            <Sign of="close" />
            {say("aha-no")}
          </span>
        </p>
        <p className="daily">
          {say("aha-daily")} <span className="mono">08:08</span>
        </p>
      </div>
    </div>
  );
}

function AhaChapter({ say, facts }: Part) {
  return (
    <Chapter
      id="aha"
      say={say}
      title={say("aha-h")}
      words={[say("aha-1"), say("aha-2"), say("aha-3")]}
      actions={
        <>
          <PillLink href={`${AHA_URL}/`} sign="out">
            {say("aha-go")}
          </PillLink>
          <PillLink href={facts.android.url} sign="down" quiet>
            {say("droid-go", { size: megabytes(facts.android.size) })}
          </PillLink>
        </>
      }
    >
      <figure className="drawn">
        <AskingBot say={say} />
        <figcaption>{say("aha-fig")}</figcaption>
      </figure>
    </Chapter>
  );
}

/** The example of chapter 02, a file before and after a turn: the same nine lines, two of them changed. */
function File({ changed }: { changed: boolean }) {
  const lines = [
    "function remind(bills, today) {",
    "  const letters = [];",
    "  for (const b of bills) {",
    changed ? "    if (!b.paid && b.due < today) {" : "    if (b.due < today) {",
    "      letters.push(write(b));",
    "    }",
    "  }",
    changed ? "  return letters.sort(oldest);" : "  return letters;",
    "}",
  ];
  return lines.map((line, i) => (
    <span key={i} className={i === 3 || i === 7 ? "ch" : undefined}>
      <i>{i + 1}</i>
      {line}
    </span>
  ));
}

function WorkChapter({ say, facts }: Part) {
  return (
    <Chapter
      id="aha-work"
      say={say}
      title={say("work-h")}
      words={[say("work-1"), say("work-2"), say("work-3")]}
      actions={
        <PillLink href={facts.windows.url} sign="down">
          {say("work-go", { size: megabytes(facts.windows.size) })}
        </PillLink>
      }
    >
      <figure>
        <p className="ask">{say("work-ask")}</p>
        <div className="turn" style={vars({ "--s": "50%" })}>
          <pre className="old mono" aria-label={say("work-old")}>
            <File changed={false} />
          </pre>
          <pre className="new mono" aria-label={say("work-new")}>
            <File changed />
          </pre>
          <i className="cut" aria-hidden="true" />
          <input type="range" min="0" max="100" defaultValue="50" aria-label={say("work-knob")} />
          <span className="was">{say("work-old")}</span>
          <span className="is">{say("work-new")}</span>
        </div>
        <figcaption>{say("work-fig")}</figcaption>
      </figure>
    </Chapter>
  );
}

function KeyChapter({ say, facts, lang }: Part) {
  const [before, after] = request("openai", say("key-hello"));
  return (
    <Chapter
      id="key"
      say={say}
      title={say("key-h")}
      words={[say("key-1"), say("key-2")]}
      actions={
        <>
          <PillLink href={consoleUrl("/keys", lang)} sign="out">
            {say("key-go")}
          </PillLink>
          <PillLink href={`${pagePath("models", lang)}#models-list`} sign="next" quiet>
            {say("key-names")}
          </PillLink>
        </>
      }
    >
      <figure className="ask-api">
        <div className="ask-head">
          <fieldset>
            <legend className="sr">{say("key-format")}</legend>
            <label>
              <input type="radio" name="format" value="openai" defaultChecked />
              <span>OpenAI</span>
            </label>
            <label>
              <input type="radio" name="format" value="anthropic" />
              <span>Anthropic</span>
            </label>
          </fieldset>
          <label className="pick">
            <span>{say("key-model")}</span>
            <select id="ask-model">
              {facts.texts.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </label>
          <button className="pill small" type="button" id="ask-copy" data-done={say("key-copied")}>
            {say("key-copy")}
          </button>
        </div>
        <pre className="mono" id="ask-code" tabIndex={0} data-hello={say("key-hello")}>
          {before}
          <b>{facts.texts[0].id}</b>
          {after}
        </pre>
        <figcaption>{say("key-fig")}</figcaption>
      </figure>
    </Chapter>
  );
}

/** The supported models by their makers, and whose they are. */
function ModelsChapter({ say, facts, lang }: Part) {
  const privacy = <a href={legalPath("privacy", lang)}>{say("foot-privacy")}</a>;
  return (
    <Chapter id="models" say={say} title={say("models-h")} words={[say("models-1"), say("models-2"), withParts(say("models-3"), { link: privacy })]}>
      <figure>
        <ul className="makers">
          {facts.makers.map(({ maker, models }) => (
            <li key={maker}>
              <h3>{makerName(maker, lang)}</h3>
              <ul>
                {models.map((m) => (
                  <li key={m.id}>
                    {m.name} {m.kind !== "text" && <small>{say(`k-${m.kind}`)}</small>}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      </figure>
    </Chapter>
  );
}

function BalanceChapter({ say, lang }: Part) {
  return (
    <Chapter
      id="balance"
      say={say}
      title={say("balance-h")}
      words={[say("balance-1"), say("balance-2")]}
      actions={
        <PillLink href={consoleUrl("/", lang)} sign="out">
          {say("balance-go")}
        </PillLink>
      }
    />
  );
}

/** The letter as it is laid out: five top stories, then eight sections of up to three. Lines, not invented headlines. */
function Issue({ say, lang }: Part) {
  const widths = [88, 62, 74, 95, 58, 81, 69, 90, 77, 66];
  const line = (k: number) => <i style={vars({ "--w": `${widths[k % 10]}%` })} />;
  return (
    <div className="issue">
      <p className="mast">
        <span>TokensBeat Daily</span>
        <small>{say("i-when")}</small>
      </p>
      <div className="lead">
        <h3>{say("i-top")}</h3>
        <ol aria-hidden="true">
          {[0, 1, 2, 3, 4].map((k) => (
            <li key={k}>
              {line(k)}
              {line(k * 3 + 4)}
            </li>
          ))}
        </ol>
      </div>
      {SECTIONS[lang].map((name, i) => (
        <div key={name}>
          <h3>{name}</h3>
          <ol aria-hidden="true">
            {[0, 1, 2].map((k) => (
              <li key={k}>{line(i * 3 + k)}</li>
            ))}
          </ol>
        </div>
      ))}
    </div>
  );
}

/**
 * The sign-up. While it is closed its fields can't be used and one line says that it opens soon; page.ts then leaves it
 * alone. The button waits for page.ts, which alone can send the form.
 */
function SignUp({ say, lang }: Part) {
  const closed = !LETTER_API;
  return (
    <div className="text signup" id="signup" data-state="ready">
      <form noValidate data-post={LETTER_API || undefined}>
        <label htmlFor="mail">{say("f-mail")}</label>
        <div className="field">
          <input id="mail" type="email" autoComplete="email" inputMode="email" spellCheck="false" aria-describedby="mail-note" disabled={closed} />
          <button className="pill" type="submit" disabled>
            <span className="calm">{say("f-go")}</span>
            <span className="busy">{say("f-wait")}</span>
          </button>
        </div>
        {closed ? (
          <p className="soon" id="mail-note">
            {say("f-soon")}
          </p>
        ) : (
          <>
            <p className="sr" id="said" role="status" />
            <p className="note" id="mail-note" role="alert" data-empty={say("f-empty")} data-wrong={say("f-wrong")} />
          </>
        )}
        <fieldset disabled={closed}>
          <legend>{say("f-lang")}</legend>
          <label>
            <input type="radio" name="edition" value="en" defaultChecked={lang === "en"} /> English
          </label>
          <label>
            <input type="radio" name="edition" value="zh" defaultChecked={lang === "zh"} /> 中文
          </label>
        </fieldset>
      </form>
      {!closed && (
        <>
          <div className="answer" data-for="sent" tabIndex={-1} data-say={say("f-sent")}>
            <h3>{say("f-sent-h")}</h3>
            <p />
            <button className="link" type="button" data-to="ready">
              {say("f-other")}
            </button>
          </div>
          <div className="answer" data-for="fail" tabIndex={-1}>
            <h3>{say("f-fail-h")}</h3>
            <p>{say("f-fail")}</p>
            <button className="pill" type="button" data-to="again">
              {say("f-retry")}
            </button>
          </div>
        </>
      )}
    </div>
  );
}

function LetterChapter(part: Part) {
  const { say } = part;
  return (
    <Chapter id="letter" say={say} title={say("letter-h")} words={[say("letter-1"), say("letter-2")]}>
      <SignUp {...part} />
      <figure>
        <Issue {...part} />
        <figcaption>{say("letter-fig")}</figcaption>
      </figure>
    </Chapter>
  );
}

/** The bar under the head while the chapters are read: which one this is, and the way to the others (page.ts). */
function Here({ say }: { say: Say }) {
  return (
    <nav className="here" id="here" aria-label={say("here-label")} hidden>
      <div className="here-bar">
        <button type="button" aria-expanded="false" aria-controls="here-list">
          <span>
            <span className="mono" />
            <i>/</i>
            <b />
          </span>
          <Sign of="down" />
        </button>
        <ol id="here-list" hidden>
          {CHAPTERS.map((id, i) => (
            <li key={id}>
              <a href={`#${id}`}>
                <span className="mono">{two(i + 1)}</span>
                {say(`t-${id}`)}
              </a>
            </li>
          ))}
          <li>
            <a href="#sheet">{say("here-top")}</a>
          </li>
        </ol>
      </div>
    </nav>
  );
}

export function Home({ lang, facts }: { lang: Lang; facts: HomeFacts }) {
  const part: Part = { lang, facts, say: sayIn(lang) };
  const { say } = part;
  return (
    <>
      <Textures />
      <main id="main">
        <Opening {...part} />
        <section className="row reading">
          <div className="text">
            <p>{say("intro-1")}</p>
            <p>{say("intro-2")}</p>
          </div>
        </section>
        <div className="row gap" aria-hidden="true" />
        <Sheet {...part} />
        <div className="row mid lined" aria-hidden="true" />
        <AhaChapter {...part} />
        <WorkChapter {...part} />
        <KeyChapter {...part} />
        <ModelsChapter {...part} />
        <BalanceChapter {...part} />
        <LetterChapter {...part} />
        <div className="row lined" aria-hidden="true" />
        <section className="row end">
          <h2>{say("end-h")}</h2>
          <PillLink href={consoleUrl("/register", lang)} sign="out">
            {say("join")}
          </PillLink>
        </section>
      </main>
      <Here say={say} />
    </>
  );
}
