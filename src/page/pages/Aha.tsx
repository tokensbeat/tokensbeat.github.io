/**
 * /aha/: Aha, the assistant: what it does in a chat, its bots (beside the home page's picture of one), its apps, and
 * Aha Work, the Windows app for code.
 */
import { Bot, Check, FileText, FolderOpen, Globe, Image, LayoutGrid } from "lucide-react";
import { C } from "@/content/copy";
import { ahaAppUrl, docUrl, links } from "@/content/links";
import { pagePath } from "@/content/site";
import { useI18n } from "@/i18n";
import { CtaArt } from "../CtaArt";
import { Spread } from "../figures";
import { CtaBand, FeatureCells, Lines, LinkButton, More, PageHero, Section, SectionHead } from "../parts";

const TILES = [
  { id: "search", icon: Globe, label: C.aha.today.searchTitle },
  { id: "files", icon: FileText, label: C.aha.today.filesTitle },
  { id: "pictures", icon: Image, label: C.aha.today.picturesTitle },
  { id: "projects", icon: FolderOpen, label: C.aha.today.projectsTitle },
  { id: "bots", icon: Bot, label: C.aha.bots.eyebrow },
  { id: "apps", icon: LayoutGrid, label: C.aha.apps.eyebrow },
] as const;

const TODAY = ["ask", "search", "files", "pictures", "projects", "session"] as const;
const APPS = ["latex", "engineering", "metro", "beads", "diary", "readings"] as const;

export function Aha() {
  const { lang, t } = useI18n();
  const to = links(lang);
  const A = C.aha;
  return (
    <>
      <PageHero
        id="aha-title"
        eyebrow={t(A.eyebrow)}
        title={t(A.title)}
        lead={t(A.lead)}
        note={t(A.note)}
        actions={
          <>
            <LinkButton href={to.aha} variant="go">
              {t(C.common.openAha)}
            </LinkButton>
            <More href={docUrl("agent", lang)}>{t(C.common.readDocs)}</More>
          </>
        }
        visual={
          <div className="h-slab h-night h-tiles" data-theme="dark" aria-hidden="true">
            <p className="h-slab__bar">
              <span className="h-slab__title">aha.tokensbeat.com</span>
            </p>
            <ul className="h-tiles__grid">
              {TILES.map((tile) => (
                <li key={tile.id}>
                  <tile.icon className="h-tiles__icon" focusable="false" />
                  <span>{t(tile.label)}</span>
                </li>
              ))}
            </ul>
          </div>
        }
      />

      <Section id="aha-today">
        <SectionHead id="aha-today" eyebrow={t(A.today.eyebrow)} title={t(A.today.title)} />
        <FeatureCells items={TODAY.map((id) => ({ id, title: t(A.today[`${id}Title`]), body: t(A.today[`${id}Body`]) }))} />
      </Section>

      <Section id="aha-bots" band>
        <SectionHead id="aha-bots" eyebrow={t(A.bots.eyebrow)} title={t(A.bots.title)} lead={t(A.bots.lead)} />
        <Spread shot="bot" points={(["tell", "runs", "waits"] as const).map((id) => ({ id, body: t(A.bots[id]) }))} />
      </Section>

      <Section id="aha-apps">
        <SectionHead id="aha-apps" eyebrow={t(A.apps.eyebrow)} title={t(A.apps.title)} lead={t(A.apps.lead)} />
        <FeatureCells items={APPS.map((id) => ({ id, title: t(A.apps[`${id}Title`]), body: t(A.apps[`${id}Body`]), href: ahaAppUrl(id), linkLabel: t(A.apps.open) }))} />
      </Section>

      <Section id="aha-work" band>
        <SectionHead id="aha-work" eyebrow={t(A.work.eyebrow)} title={t(A.work.title)} lead={t(A.work.lead)} />
        <Lines icon={Check} items={(["stays", "undo", "others"] as const).map((id) => t(A.work[id]))} />
        <p className="h-after">
          <More href={`${pagePath("home", lang)}#aha-work`}>{t(A.work.more)}</More>
        </p>
      </Section>

      <CtaBand id="aha-cta" title={t(A.cta.title)} lead={t(A.cta.lead)} aside={<CtaArt art="aha" />}>
        <LinkButton href={to.aha} variant="go">
          {t(C.common.openAha)}
        </LinkButton>
        <LinkButton href={pagePath("pricing", lang)}>{t(C.common.seePricing)}</LinkButton>
      </CtaBand>
    </>
  );
}
