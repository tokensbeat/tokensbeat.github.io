/*
 * Day and night. vite.config.ts writes this script into every page's <head>, so it runs before anything is drawn and
 * nothing flashes (scripts/prerender.mjs puts its hash into the policy). It shows the system's choice until the visitor
 * makes one with a .light button, in the head or the foot. The page fades from one to the other as a whole: a "light" event tells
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
  /* What was chosen last: a fade begins a moment later, and the next click must not wait for it. */
  let chosen = read() || now();
  const set = (theme) => {
    chosen = theme;
    if (document.startViewTransition && !matchMedia("(prefers-reduced-motion: reduce)").matches) document.startViewTransition(() => turn(theme)).ready.catch(() => {});
    else turn(theme);
  };
  /* While the page fades, nothing on it can be hit: a click on the button then reaches only the root. */
  const onButton = (e) => {
    if (e.target !== root) return e.target.closest?.(".light");
    return [...document.querySelectorAll(".light")].some((button) => {
      const box = button.getBoundingClientRect();
      return e.clientX > box.left && e.clientX < box.right && e.clientY > box.top && e.clientY < box.bottom;
    });
  };
  root.dataset.js = "";
  root.dataset.theme = chosen;
  system.addEventListener("change", () => {
    if (!read()) set(now());
  });
  addEventListener("click", (e) => {
    if (!onButton(e)) return;
    const theme = chosen === "dark" ? "light" : "dark";
    try {
      localStorage.setItem(KEY, theme);
    } catch {
      // No storage: the choice lasts for this page.
    }
    set(theme);
  });
})(document.documentElement, matchMedia("(prefers-color-scheme: dark)"));
