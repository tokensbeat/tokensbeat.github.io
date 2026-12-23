/**
 * One prerendered page from its template (index.html, home.html or letter.html as the client build wrote it;
 * scripts/prerender.mjs, through the server build): the page's <html lang>, its head between the template's <!--head-->
 * markers (and font preloads), its HTML in place of <!--body-->.
 */
export interface AssemblePage {
  lang: string;
  head: string;
  body: string;
  /** Font files to preload (/assets/…woff2). */
  preload?: string[];
}

export function assemble(template: string, page: AssemblePage): string {
  const html = /<html lang="[^"]*"/;
  const head = /<!--head-->[\s\S]*?<!--\/head-->/;
  const body = "<!--body-->";
  const checks: [string, boolean][] = [
    ["<html lang>", html.test(template)],
    ["<!--head--> markers", head.test(template)],
    ["one <!--body-->", template.split(body).length === 2],
  ];
  for (const [what, there] of checks) if (!there) throw new Error(`prerender: ${what} not found in the template`);
  const fonts = (page.preload ?? []).map((href) => `<link rel="preload" href="${href}" as="font" type="font/woff2" crossorigin />`);
  // Functions as replacements, so a "$" in the page ("From $5") is never read as a replacement pattern.
  return template
    .replace(html, () => `<html lang="${page.lang}"`)
    .replace(head, () => [page.head, ...fonts].join("\n    "))
    // Cloudflare, in front of tokensbeat.com, hides what reads like a mail address ("image=@lighthouse.png") unless told not to.
    .replace(body, () => `<!--email_off-->${page.body}<!--/email_off-->`);
}
