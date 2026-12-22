/**
 * / and /zh/: the home page's own part, between the common head and foot (../page/chrome.tsx). React writes it once, at
 * build time; what a visitor can move is page.ts and sky.ts, plain scripts that find their places by id. One centred
 * column in hairlines with a square on every crossing, the Milky Way on top, then the six things one balance does as
 * drawings, and a chapter for each. Every number comes from the saved price list (facts.ts), every word from words.json.
 */
import type { CSSProperties, ReactNode } from "react";
import { AHA_URL, consoleUrl } from "@/content/links";
import { legalPath } from "@/content/routes";
import { pagePath } from "@/content/site";
import type { Lang } from "@/i18n";
import { CHAPTERS } from "@/page/chrome";
import { Sign } from "@/page/signs";
import { patterns, plates, type Drawing } from "./drawings";
import { cents, FILM_SIZES, filmPrice, inWords, makerName, megabytes, sizePrice, tokenCount, usdText, type HomeFacts } from "./facts";
import { request } from "./request";
import stillDay from "./img/still-light-wide.webp";
import stillDayTall from "./img/still-light-tall.webp";
import { sayIn, SECTIONS, withParts, type Say } from "./words";

/** Aha's page of a bot, by file name: aha-<en|zh>-<light|dark>-<wide|tall>.webp. */
const SHOTS = import.meta.glob<string>("./img/aha-*.webp", { eager: true, import: "default" });

/** Where the letter's form and pages send what a visitor asks for; empty while sign-up is closed. */
export const LETTER_API = import.meta.env.VITE_HOME_LETTER_API || "";

const vars = (values: Record<`--${string}`, string | number>) => values as CSSProperties;
const percent = (n: number, digits = 2) => `${(n * 100).toFixed(digits)}%`;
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
function Chapter({ id, say, title, words, actions, children }: { id: ChapterId; say: Say; title: string; words: string[]; actions?: ReactNode; children: ReactNode }) {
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
        {words.map((p) => (
          <p key={p}>{p}</p>
        ))}
      </div>
      {children}
      {actions && <p className="text go">{actions}</p>}
    </section>
  );
}

function PillLink({ href, sign, quiet = false, children }: { href: string; sign: "out" | "down"; quiet?: boolean; children: ReactNode }) {
  return (
    <a className={quiet ? "pill quiet" : "pill"} href={href}>
      {children}
      <Sign of={sign} />
    </a>
  );
}

function Opening({ say, facts, lang }: Part) {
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
          <p>{say("lead", { makers: inWords(facts.makers.size, lang) })}</p>
          <PillLink href="#sheet" sign="down">
            {say("see")}
          </PillLink>
        </div>
      </div>
    </section>
  );
}

/** The six drawings; pressed, each leads to its chapter. The tour shows them one after the other, large. */
function Sheet({ say, facts, lang }: Part) {
  const makers = inWords(facts.makers.size, lang);
  const drawings = plates(facts.texts, facts.makers.size);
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
                {say(`s-${id}`, { makers })}
              </span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

function AhaChapter({ say, facts, lang }: Part) {
  const shot = (light: "light" | "dark", shape: "wide" | "tall") => SHOTS[`./img/aha-${lang}-${light}-${shape}.webp`];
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
      <figure className="shot">
        {(["light", "dark"] as const).map((light) => (
          <picture key={light} className={light === "light" ? "day" : "night"}>
            <source media="(max-width: 700px)" srcSet={shot(light, "tall")} width="800" height="1400" />
            <img src={shot(light, "wide")} width="2280" height="1652" loading="lazy" decoding="async" alt={say("aha-alt")} />
          </picture>
        ))}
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
          <PillLink href={consoleUrl("/models", lang)} sign="out" quiet>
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
                <option key={m.model} value={m.model}>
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
          <b>{facts.texts[0].model}</b>
          {after}
        </pre>
        <figcaption>{say("key-fig")}</figcaption>
      </figure>
    </Chapter>
  );
}

/** A model in a table: its name, a star when longer requests cost more, its maker. */
function Named({ model, lang }: { model: { name: string; maker: string; upTo: number | null }; lang: Lang }) {
  return (
    <th scope="row">
      {model.name}
      {model.upTo !== null && "*"} <small>{makerName(model.maker, lang)}</small>
    </th>
  );
}

function PricesChapter({ say, facts, lang }: Part) {
  const zh = lang === "zh";
  const others = facts.upTo?.others.map((m) => `${m.name}${zh ? " 为 " : ": "}${m.upTo.toLocaleString("en")}`) ?? [];
  const aside = zh ? `（${others.join("，")}）` : ` (${others.join(", ")})`;
  const ticks = [
    [0.1, "$0.10"],
    [1, "$1"],
    [10, "$10"],
  ] as const;
  const scale = vars({ "--t0": facts.along(0.1).toFixed(4), "--t1": facts.along(1).toFixed(4), "--t2": facts.along(10).toFixed(4) });
  return (
    <Chapter id="prices" say={say} title={say("prices-h")} words={[say("prices-1"), say("prices-2", { day: dayIn(lang, facts.read), minute: `${facts.read.toISOString().slice(11, 16)} UTC` })]}>
      <figure>
        <table className="list scale num" style={scale}>
          <thead>
            <tr>
              <th scope="col">{say("th-model")}</th>
              <th scope="col">
                {say("th-read")} <small>{say("th-million")}</small>
              </th>
              <th scope="col">
                {say("th-written")} <small>{say("th-million")}</small>
              </th>
              <td className="track" aria-hidden="true">
                {ticks.map(([price, label]) => (
                  <span key={label} style={vars({ "--p": facts.along(price).toFixed(4) })}>
                    {label}
                  </span>
                ))}
              </td>
            </tr>
          </thead>
          <tbody>
            {facts.texts.map((m) => (
              <tr key={m.model}>
                <Named model={m} lang={lang} />
                <td>{usdText(m.input)}</td>
                <td>{usdText(m.output)}</td>
                <td className="track" aria-hidden="true">
                  <i style={vars({ "--a": percent(facts.along(m.input)), "--b": percent(facts.along(m.output)) })} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <figcaption>
          {say("prices-fig")} {facts.upTo && say("prices-long", { most: facts.upTo.usual.toLocaleString("en"), others: others.length ? aside : "" })}
        </figcaption>
        <div className="two">
          <table className="list num">
            <thead>
              <tr>
                <th scope="col">{say("th-image")}</th>
                <th scope="col">{say("th-each")}</th>
              </tr>
            </thead>
            <tbody>
              {facts.pictures.map((m) => (
                <tr key={m.model}>
                  <Named model={m} lang={lang} />
                  <td>{usdText(m.unit!)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div>
            <table className="list num">
              <thead>
                <tr>
                  <th scope="col">{say("th-video")}</th>
                  {FILM_SIZES.map((size) => (
                    <th key={size} scope="col">
                      {size}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {facts.films.map((m) => (
                  <tr key={m.model}>
                    <Named model={m} lang={lang} />
                    {FILM_SIZES.map((size) => {
                      const price = sizePrice(m, size);
                      return <td key={size}>{price === undefined ? "–" : filmPrice(price)}</td>;
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="fine">{withParts(say("prices-film"), { link: <a href={`${pagePath("pricing", lang)}#pricing-map`}>{say("prices-film-link")}</a> })}</p>
          </div>
        </div>
      </figure>
      <figure>
        <table className="five num" style={vars({ "--most": Math.ceil(Math.max(...facts.five.map((m) => m.squares))) })}>
          <thead>
            <tr>
              <th scope="col">{say("th-model")}</th>
              <th scope="col">{say("th-five")}</th>
              <td className="track" aria-hidden="true">
                {say("five-square")}
              </td>
            </tr>
          </thead>
          <tbody>
            {facts.five.map((m) => (
              <tr key={m.model}>
                <Named model={m} lang={lang} />
                <td>{tokenCount(m.tokens, lang)}</td>
                <td className="track" aria-hidden="true">
                  <i style={vars({ "--n": m.drawn.toFixed(2) })} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <figcaption>{say("five-fig", { makers: inWords(facts.five.length, lang) })}</figcaption>
      </figure>
    </Chapter>
  );
}

/** "22 December 2026"; 2026 年 12 月 22 日. */
function dayIn(lang: Lang, date: Date): string {
  if (lang === "zh") return `${date.getUTCFullYear()} 年 ${date.getUTCMonth() + 1} 月 ${date.getUTCDate()} 日`;
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(date);
}

function BalanceChapter({ say, facts, lang }: Part) {
  const zh = lang === "zh";
  const bar = (left: number, before: number) => vars({ "--a": percent(left / 500, 1), "--b": percent(before / 500, 1) });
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
    >
      <figure>
        <table className="day-list num">
          <thead>
            <tr>
              <td className="when" />
              <th scope="row">{say("day-start")}</th>
              <td>{cents(500)}</td>
              <td className="track" aria-hidden="true">
                <i style={bar(500, 500)} />
              </td>
            </tr>
          </thead>
          <tbody>
            {facts.day.map((use) => {
              let amount = say("u-picture");
              if ("seconds" in use) amount = say("u-film");
              if ("read" in use) {
                const [read, written] = [use.read.toLocaleString("en"), use.written.toLocaleString("en")];
                amount = zh ? `${say("day-read")} ${read}，${say("day-write")} ${written}` : `${read} ${say("day-read")}, ${written} ${say("day-write")}`;
              }
              return (
                <tr key={use.at}>
                  <td className="when mono">{use.at}</td>
                  <th scope="row">
                    {say(use.what)}{" "}
                    <small>
                      {use.where === "key" ? say("t-key") : use.where} · {use.model} · {amount}
                    </small>
                  </th>
                  <td>−{cents(use.spent)}</td>
                  <td className="track" aria-hidden="true">
                    <i style={bar(use.left, use.before)} />
                  </td>
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr>
              <td className="when" />
              <th scope="row">{say("day-end")}</th>
              <td>{cents(500 - facts.left)}</td>
              <td className="track">
                <b style={vars({ "--a": percent(facts.left / 500, 1) })}>
                  {cents(facts.left)} {say("day-left")}
                </b>
              </td>
            </tr>
          </tfoot>
        </table>
        <figcaption>{say("balance-fig", { day: dayIn(lang, facts.read) })}</figcaption>
      </figure>
    </Chapter>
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

/** Whose models these are, maker by maker. */
function Whose({ say, facts, lang }: Part) {
  return (
    <section className="row mid whose">
      <div>
        <h2>{say("whose-h")}</h2>
        <p>{say("whose-1", { makers: inWords(facts.makers.size, lang) })}</p>
        <p>{say("whose-2")}</p>
        <p>{withParts(say("whose-3"), { link: <a href={legalPath("privacy", lang)}>{say("foot-privacy")}</a> })}</p>
      </div>
      <ul>
        {[...facts.makers].map(([maker, names]) => (
          <li key={maker}>
            <h3>{makerName(maker, lang)}</h3>
            <p>{names.join(lang === "zh" ? "、" : ", ")}</p>
          </li>
        ))}
      </ul>
    </section>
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
  const counts = { texts: facts.texts.length, pictures: facts.pictures.length, films: facts.films.length };
  return (
    <>
      <Textures />
      <main id="main">
        <Opening {...part} />
        <section className="row reading">
          <div className="text">
            <p>{say("intro-1", counts)}</p>
            <p>{say("intro-2")}</p>
          </div>
        </section>
        <div className="row gap" aria-hidden="true" />
        <Sheet {...part} />
        <div className="row mid lined" aria-hidden="true" />
        <AhaChapter {...part} />
        <WorkChapter {...part} />
        <KeyChapter {...part} />
        <PricesChapter {...part} />
        <BalanceChapter {...part} />
        <LetterChapter {...part} />
        <div className="row lined" aria-hidden="true" />
        <Whose {...part} />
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
