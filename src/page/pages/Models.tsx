/**
 * /ai-models/: a key for one's own programs. The base URL to copy and a first request in four tabs, every model on the price
 * list by its maker, the API's addresses, what a key can do, and where the prices are.
 */
import { Check } from "lucide-react";
import { Copy } from "@/components/s1lin/copy";
import { Tabs } from "@/components/s1lin/tabs";
import { VendorMark } from "@/components/app/VendorMark";
import { C } from "@/content/copy";
import { API_BASE_URL, docUrl, links } from "@/content/links";
import { nameModels, useModels } from "@/content/models";
import { API_STYLES, ENDPOINT_SNIPPETS, pagePath } from "@/content/site";
import { useI18n } from "@/i18n";
import { vendorOf } from "@/lib/vendor";
import { CtaArt } from "../CtaArt";
import { CtaBand, Lines, LinkButton, More, PageHero, Section, SectionHead } from "../parts";

/** A line of code with the base URL marked in jade, as v4 marks the line that carries it. */
function CodeLines({ code }: { code: string }) {
  return (
    <code>
      {code.split("\n").map((line, i) => {
        const at = line.indexOf(API_BASE_URL);
        return (
          <span key={i} className={at >= 0 ? "h-snippets__line is-key" : "h-snippets__line"}>
            {at >= 0 ? (
              <>
                {line.slice(0, at)}
                <mark>{API_BASE_URL}</mark>
                {line.slice(at + API_BASE_URL.length)}
              </>
            ) : (
              line || " "
            )}
          </span>
        );
      })}
    </code>
  );
}

/** The base URL with Copy, and the code examples in tabs on a night slab. */
function Endpoint() {
  const { t } = useI18n();
  const models = useModels();
  return (
    <>
      <div className="h-endpoint">
        <span className="h-endpoint__label">{t(C.models.endpointLabel)}</span>
        <code className="h-endpoint__url">{API_BASE_URL}</code>
        <Copy value={API_BASE_URL} label={t("kit::Copy {name}", { name: API_BASE_URL })} />
      </div>
      <div className="h-slab h-night h-snippets" data-theme="dark">
        <Tabs
          label={t(C.models.examples)}
          tabs={ENDPOINT_SNIPPETS.map((s) => {
            const code = nameModels(s.code, models);
            return {
              id: s.id,
              label: s.label,
              content: (
                <div className="h-snippets__panel">
                  <div className="h-snippets__file">
                    <span>{s.file}</span>
                    <Copy value={code} label={t("kit::Copy {name}", { name: s.label })} />
                  </div>
                  <pre tabIndex={0} role="region" aria-label={`${s.label} · ${s.file}`}>
                    <CodeLines code={code} />
                  </pre>
                  <p className="h-snippets__note">{t(C.models.notes[s.id])}</p>
                </div>
              ),
            };
          })}
        />
      </div>
    </>
  );
}

export function Models() {
  const { lang, t } = useI18n();
  const { makers } = useModels();
  const to = links(lang);
  const M = C.models;
  return (
    <>
      <PageHero
        id="models-title"
        eyebrow={t(M.eyebrow)}
        title={t(M.title)}
        lead={t(M.lead)}
        actions={
          <>
            <LinkButton href={to.keys} variant="go">
              {t(C.common.getKey)}
            </LinkButton>
            <LinkButton href={docUrl("quickstart", lang)}>{t(C.common.readDocs)}</LinkButton>
          </>
        }
        visual={<Endpoint />}
      />

      <Section id="models-list">
        <SectionHead id="models-list" eyebrow={t(M.list.eyebrow)} title={t(M.list.title)} lead={t(M.list.lead)} />
        <ul className="h-apis">
          {makers.map(({ name, models }) => (
            <li key={name.en}>
              <h3 className="h-apis__name">
                <VendorMark vendor={vendorOf(models[0])} label={name.en} size={28} />
                {name[lang]}
              </h3>
              {models.map((model) => (
                <code key={model}>{model}</code>
              ))}
            </li>
          ))}
        </ul>
      </Section>

      <Section id="models-apis" band>
        <SectionHead id="models-apis" eyebrow={t(M.apis.eyebrow)} title={t(M.apis.title)} lead={t(M.apis.lead)} />
        <ul className="h-apis">
          {API_STYLES.map((api) => (
            <li key={api.id}>
              <h3 className="h-apis__name">{t(M.apis[api.id])}</h3>
              <code>{api.path}</code>
            </li>
          ))}
        </ul>
        <p className="h-after">
          <More href={`${docUrl("models", lang)}#endpoints`}>{t(M.apis.more)}</More>
        </p>
      </Section>

      <Section id="models-keys">
        <SectionHead id="models-keys" eyebrow={t(M.keys.eyebrow)} title={t(M.keys.title)} />
        <Lines icon={Check} items={(["reach", "limits", "log", "check"] as const).map((id) => t(M.keys[id]))} />
      </Section>

      <Section id="models-prices" band>
        <SectionHead id="models-prices" eyebrow={t(M.prices.eyebrow)} title={t(M.prices.title)} lead={t(M.prices.lead)} />
        <p className="h-after--row">
          <More href={`${pagePath("pricing", lang)}#pricing-map`}>{t(M.prices.map)}</More>
          <More href={to.plaza}>{t(M.prices.console)}</More>
        </p>
      </Section>

      <CtaBand id="models-cta" title={t(M.cta.title)} lead={t(M.cta.lead)} aside={<CtaArt art="models" />}>
        <LinkButton href={to.keys} variant="go">
          {t(C.common.getKey)}
        </LinkButton>
        <LinkButton href={pagePath("pricing", lang)}>{t(C.common.seePricing)}</LinkButton>
      </CtaBand>
    </>
  );
}
