/**
 * /letter/confirm/ and /letter/unsubscribe/ (and under /zh/): where a mail's link leads. Each has one button and five
 * states: opened, sending, done, a link that doesn't work any more, no answer. Opening a page sends nothing, because
 * mail programs open links by themselves; the token waits behind the # of the address, which browsers never send, until
 * the button is pressed (letter.ts).
 */
import { pagePath } from "@/content/site";
import type { LetterId } from "@/content/routes";
import type { Lang } from "@/i18n";
import { letter } from "./drawings";
import { LETTER_API, Plate, Textures } from "./Home";
import { sayIn, withParts } from "./words";

export function Letter({ id, lang }: { id: LetterId; lang: Lang }) {
  const say = sayIn(lang);
  const w = id === "confirm" ? "lc" : "lu";
  const home = pagePath("home", lang);
  const again = { href: `${home}#letter`, label: say("lc-old-b") };
  const toHome = { href: home, label: say("l-home") };
  const [afterDone, afterOld] = id === "confirm" ? [toHome, again] : [again, toHome];
  return (
    <>
      <Textures />
      <main id="main" className="small" data-letter={id} data-post={LETTER_API || undefined}>
        <div className="row gap" aria-hidden="true" />
        <p className="sr" id="said" role="status" />
        <section className="row mid slip" id="slip" data-state="ask">
          <div className="stage">
            <Plate drawing={letter()} />
          </div>
          <div className="says">
            <p className="over">TokensBeat Daily</p>
            <div data-for="ask">
              <h1>{say(`${w}-ask-h`)}</h1>
              <p>{say(`${w}-ask`)}</p>
              <button className="pill" id="go" type="button">
                <span className="calm">{say(`${w}-ask-b`)}</span>
                <span className="busy">{say("l-wait")}</span>
              </button>
              <noscript>
                <p>{say("l-script")}</p>
              </noscript>
            </div>
            <div data-for="done" tabIndex={-1}>
              <h1>{say(`${w}-done-h`)}</h1>
              <p>{withParts(say(`${w}-done`), { when: <span id="when" data-say={say("lc-when")} /> })}</p>
              <a className="pill" href={afterDone.href}>
                {afterDone.label}
              </a>
            </div>
            <div data-for="old" tabIndex={-1}>
              <h1>{say("l-old-h")}</h1>
              <p>{say(`${w}-old`)}</p>
              <a className="pill" href={afterOld.href}>
                {afterOld.label}
              </a>
            </div>
            <div data-for="fail" tabIndex={-1}>
              <h1>{say("l-fail-h")}</h1>
              <p>{say(`${w}-fail`)}</p>
              <button className="pill" id="again" type="button">
                {say("l-again")}
              </button>
            </div>
          </div>
        </section>
        <div className="row lined" aria-hidden="true" />
      </main>
    </>
  );
}
