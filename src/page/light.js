/*
 * Day and night. vite.config.ts writes this script into every page's <head>, so it runs before anything is drawn and
 * nothing flashes (scripts/prerender.mjs puts its hash into the policy). It shows the system's choice until the visitor
 * makes one with the head's button (#light). The page fades from one to the other as a whole: a "light" event tells
 * it, and who needs a moment to get ready puts a promise into the event's `detail`; the fade waits up to a second for
 * it. data-js says that scripts run: without it the styles hide every control that needs them.
 */
((root, system) => {
  const KEY = "tb-home-theme";
  const read = () => {
    try {
      const own = localStorage.getItem(KEY);
      return own === "light" || own === "dark" ? own : null;
    } catch {
      return null;
    }
  };
  const now = () => (system.matches ? "dark" : "light");
  const turn = (theme) => {
    const wait = [];
    root.dataset.theme = theme;
    document.dispatchEvent(new CustomEvent("light", { detail: wait }));
    return Promise.race([Promise.all(wait), new Promise((done) => setTimeout(done, 1000))]);
  };
  const set = (theme) => {
    if (document.startViewTransition && !matchMedia("(prefers-reduced-motion: reduce)").matches) document.startViewTransition(() => turn(theme)).ready.catch(() => {});
    else turn(theme);
  };
  root.dataset.js = "";
  root.dataset.theme = read() || now();
  system.addEventListener("change", () => {
    if (!read()) set(now());
  });
  addEventListener("click", (e) => {
    if (!e.target.closest?.("#light")) return;
    const theme = root.dataset.theme === "dark" ? "light" : "dark";
    try {
      localStorage.setItem(KEY, theme);
    } catch {
      // No storage: the choice lasts for this page.
    }
    set(theme);
  });
})(document.documentElement, matchMedia("(prefers-color-scheme: dark)"));
