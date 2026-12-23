/**
 * A picture set as a paper sets a photograph: the capture in a hairline browser frame (a bar with three dots and the
 * address) on an offset plate, then the caption with the credit at the right, which says that the data is an example.
 *
 * Each figure carries its light and its dark capture, both lazy; the stylesheet shows the one for the reader's theme
 * and a picture that is not shown is never fetched. The picture keeps its shape before it arrives (its width and height),
 * so nothing on the page moves when it does. Every figure is below the first screen.
 */
import { Fragment, type ReactNode } from "react";
import { captureSrc, SHOTS, type ShotId } from "@/content/shots";
import { useI18n } from "@/i18n";

/** A credit's parts ("Aha · example data · 22 Dec 2026"): a line breaks between two, never inside one or before a dot. */
const SEP = " · ";

/** One picture: framed, captioned and credited. */
function Shot({ id }: { id: ShotId }) {
  const { lang } = useI18n();
  const { host, alt, caption, credit, wide, tall } = SHOTS[id];
  return (
    <figure className="h-fig" data-shot={id}>
      <div className="h-fig__frame">
        <p className="h-fig__bar" aria-hidden="true">
          <span className="h-fig__dots" />
          <span className="h-fig__host">{host}</span>
        </p>
        {(["light", "dark"] as const).map((theme) => (
          <picture key={theme} className={`h-fig__view h-fig__view--${theme}`} data-tone={theme}>
            {tall && <source media="(max-width: 700px)" srcSet={captureSrc(tall, theme, lang)} width={tall.width} height={tall.height} />}
            <img className="h-fig__img" src={captureSrc(wide, theme, lang)} width={wide.width} height={wide.height} loading="lazy" decoding="async" alt={alt[lang]} />
          </picture>
        ))}
      </div>
      <figcaption className="h-fig__cap">
        <span className="h-fig__credit">
          {credit[lang].split(SEP).map((part, i, all) => (
            <Fragment key={i}>
              {i > 0 && " "}
              <span className="h-fig__credit-part">{i < all.length - 1 ? `${part} ·` : part}</span>
            </Fragment>
          ))}
        </span>
        <span className="h-fig__text">{caption[lang]}</span>
      </figcaption>
    </figure>
  );
}

/** A section's picture beside its points. */
export function Spread({ shot, points, after }: { shot: ShotId; points: { id: string; body: string }[]; after?: ReactNode }) {
  return (
    <div className="h-spread">
      <Shot id={shot} />
      <div className="h-spread__copy">
        <ol className="h-spread__points">
          {points.map((p, i) => (
            <li key={p.id} data-point={p.id}>
              <span className="h-spread__n" aria-hidden="true">
                {String(i + 1).padStart(2, "0")}
              </span>
              <p className="h-spread__line">{p.body}</p>
            </li>
          ))}
        </ol>
        {after}
      </div>
    </div>
  );
}
