/**
 * What the home page does when a visitor touches it: the sky over the opening (sky.ts draws it), the border between the
 * two files, the request, the tour, the bar under the head, the letter's form. Plain DOM: React wrote the page at build
 * time (Home.tsx) and is not sent to the browser. Day and night is ../page/light.js.
 */
import "@/styles/frame.css";
import "./home.css";
import skyDark from "./img/sky-dark.webp";
import skyLight from "./img/sky-light.webp";
import stillDarkTall from "./img/still-dark-tall.webp";
import stillDark from "./img/still-dark-wide.webp";
import stillLightTall from "./img/still-light-tall.webp";
import stillLight from "./img/still-light-wide.webp";
import { request, type Format } from "./request";
import { sky, type Sky, type Theme } from "./sky";

const $ = <E extends Element = HTMLElement>(selector: string, root: ParentNode = document) => root.querySelector<E>(selector)!;
const $$ = <E extends Element = HTMLElement>(selector: string, root: ParentNode = document) => [...root.querySelectorAll<E>(selector)];
/** Sets a text only when it changes, so that nothing is said aloud twice. */
const put = (element: Element, text: string) => {
  if (element.textContent !== text) element.textContent = text;
};
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ------------------------------------------------------------------ the sky over the opening */

const LIGHTS: Record<Theme, string> = { light: skyLight, dark: skyDark };
const STILLS: Record<Theme, { wide: string; tall: string }> = { light: { wide: stillLight, tall: stillLightTall }, dark: { wide: stillDark, tall: stillDarkTall } };

const art = $("#art");
const theme = () => document.documentElement.dataset.theme as Theme;
/** The words are drawn before the sky is begun. */
const wordsDrawn = new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve)));
/** The lights fetched so far; only the one that is shown is ever asked for. */
const lights: Partial<Record<Theme, Promise<HTMLImageElement>>> = {};

async function fetchLight(t: Theme): Promise<HTMLImageElement> {
  const image = new Image();
  image.src = LIGHTS[t];
  try {
    await image.decode();
    return image;
  } catch (error) {
    delete lights[t];
    throw error;
  }
}

/** Not tried yet; then the sky, or null where the graphics can't draw it. */
let drawn: Sky | null | undefined;

/**
 * Shows the sky for the theme in force. Where the graphics can't draw it, or its light doesn't load, a finished picture
 * of the same sky stands there; without that either, the opening keeps its plain colour. When the visitor has switched
 * again meanwhile, this call leaves the rest to the later one.
 */
async function showSky(): Promise<void> {
  const t = theme();
  const late = () => t !== theme();
  await wordsDrawn;
  if (late()) return;
  if (drawn === undefined) {
    drawn = sky(art, {
      still,
      lost() {
        drawn = null;
        void showSky();
      },
    });
  }
  if (drawn) {
    try {
      const light = drawn.has(t) ? null : await (lights[t] ??= fetchLight(t));
      if (late()) return;
      // The graphics may be lost at any await: `drawn` is read afresh.
      if (await drawn?.show(t, light)) {
        if (late()) return;
        art.querySelector(".still")?.remove();
        art.classList.add("lit");
        return;
      }
      if (drawn) return;
    } catch (error) {
      console.warn("sky:", error);
    }
  }
  const picture = document.createElement("picture");
  picture.className = "still";
  const tall = Object.assign(document.createElement("source"), { media: "(max-aspect-ratio: 1/1)", srcset: STILLS[t].tall });
  const wide = Object.assign(new Image(), { src: STILLS[t].wide, alt: "" });
  picture.append(tall, wide);
  try {
    await wide.decode();
  } catch {
    if (!late()) art.classList.remove("lit");
    return;
  }
  if (late()) return;
  art.querySelector(".still")?.remove();
  art.append(picture);
  art.classList.add("lit");
}
void showSky();
document.addEventListener("light", (e) => (e as CustomEvent<Promise<void>[]>).detail.push(showSky()));

/* ------------------------------------------------------------------ 02: the border between before and after */

const turn = $(".turn");
$("input", turn).addEventListener("input", (e) => turn.style.setProperty("--s", `${(e.target as HTMLInputElement).value}%`));

/* ------------------------------------------------------------------ 03: the request, in either format, for any text model */

const code = $("#ask-code");
const model = $<HTMLSelectElement>("#ask-model");
const copy = $("#ask-copy");

function showRequest() {
  const [before, after] = request($<HTMLInputElement>("[name=format]:checked").value as Format, code.dataset.hello!);
  const name = document.createElement("b");
  name.textContent = model.value;
  code.replaceChildren(before, name, after);
}
$(".ask-head").addEventListener("change", showRequest);
showRequest();

const copyLabel = copy.textContent;
let copied = 0;
copy.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(code.textContent);
  } catch {
    getSelection()!.selectAllChildren(code);
    if (!document.execCommand("copy")) return;
    getSelection()!.removeAllRanges();
  }
  copy.textContent = copy.dataset.done!;
  clearTimeout(copied);
  copied = window.setTimeout(() => (copy.textContent = copyLabel), 1600);
});

/* ------------------------------------------------------------------ the tour: the six drawings, large, one after the other */

/** How long the tour rests on a drawing, in milliseconds. It runs while it is in view and nobody has stopped it. */
const HOLD = 6500;
const tour = $("#tour");
const tiles = $$<HTMLAnchorElement>(".tile");
const open = $("#tour-open");
const stage = $(".stage", tour);
const hold = $("[data-step='0']", tour);
let at = 0;
let rested = 0;
let inView = true;
let playing = false;
let clock = 0;

const showRest = () => $(".bar", tour).style.setProperty("--done", String(Math.min(1, rested / HOLD)));
function showTile(i: number) {
  at = (i + tiles.length) % tiles.length;
  rested = 0;
  showRest();
  const tile = tiles[at];
  stage.replaceChildren($<SVGElement>(".plate", tile).cloneNode(true));
  stage.classList.remove("on");
  requestAnimationFrame(() => requestAnimationFrame(() => stage.classList.add("on")));
  put($(".count", tour), `${$(".mono", tile).textContent} / 0${tiles.length}`);
  put($("h3", tour), $("h3", tile).textContent);
  put($(".line", tour), $(".told-line", tile).textContent);
  $<HTMLAnchorElement>(".told > .link", tour).href = tile.hash;
}
function tick() {
  clearInterval(clock);
  if (!playing || !inView || document.hidden) return;
  clock = window.setInterval(() => {
    rested += 100;
    if (rested >= HOLD) showTile(at + 1);
    else showRest();
  }, 100);
}
function play(on: boolean) {
  playing = on;
  tick();
  hold.classList.toggle("held", !on);
  put($(".sr", hold), on ? tour.dataset.stop! : tour.dataset.go!);
}
function showTour(on: boolean) {
  tour.hidden = !on;
  open.hidden = on;
  open.setAttribute("aria-expanded", String(on));
  if (on) showTile(0);
  play(on && !still);
  (on ? hold : open).focus({ preventScroll: true });
}
open.addEventListener("click", () => showTour(true));
$(".close", tour).addEventListener("click", () => showTour(false));
tour.addEventListener("keydown", (e) => {
  if (e.key === "Escape") showTour(false);
});
for (const button of $$("[data-step]", tour)) {
  button.addEventListener("click", () => {
    const step = Number(button.dataset.step);
    if (!step) return play(!playing);
    play(false);
    showTile(at + step);
  });
}
new IntersectionObserver((entries) => {
  inView = entries[0].isIntersecting;
  tick();
}).observe(tour);
document.addEventListener("visibilitychange", tick);

/* ------------------------------------------------------------------ the bar under the head: this chapter, and the others */

const here = $("#here");
const hereButton = $("button", here);
const hereList = $("#here-list");
const chapters = $$(".chapter");
const links = $$<HTMLAnchorElement>("#here-list a");
/** Where a chapter begins: under the head, the bar and a little of the page. */
const LINE = 64 + 44 + 90;
let chapter = -1;
let due = false;

function fold(on: boolean) {
  hereList.hidden = !on;
  hereButton.setAttribute("aria-expanded", String(on));
}
function follow() {
  due = false;
  const boxes = chapters.map((c) => c.getBoundingClientRect());
  const i = boxes.findLastIndex((box) => box.top < LINE);
  here.hidden = i < 0 || boxes.at(-1)!.bottom < LINE;
  if (here.hidden) {
    fold(false);
    chapter = -1;
    return;
  }
  here.style.setProperty("--read", Math.min(1, Math.max(0, (LINE - boxes[i].top) / boxes[i].height)).toFixed(3));
  if (i === chapter) return;
  chapter = i;
  put($(".mono", hereButton), $(".mono", links[i]).textContent);
  put($("b", hereButton), links[i].lastChild!.textContent!);
  links.forEach((link, k) => (k === i ? link.setAttribute("aria-current", "location") : link.removeAttribute("aria-current")));
}
addEventListener(
  "scroll",
  () => {
    if (due) return;
    due = true;
    requestAnimationFrame(follow);
  },
  { passive: true },
);
addEventListener("resize", follow);
follow();
hereButton.addEventListener("click", () => fold(Boolean(hereList.hidden)));
hereList.addEventListener("click", () => fold(false));
here.addEventListener("keydown", (e) => {
  if (e.key !== "Escape" || hereList.hidden) return;
  fold(false);
  hereButton.focus();
});
document.addEventListener("pointerdown", (e) => {
  if (!here.contains(e.target as Node)) fold(false);
});

/* ------------------------------------------------------------------ 06: the letter's form */

type FormState = "ready" | "empty" | "wrong" | "wait" | "sent" | "fail";
const ADDRESS = /^[^\s@"'<>,;]{1,64}@([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,63}$/i;

/** The form, sending to `post`; while sign-up is closed the page has no such address, and its form stays shut. */
function letterForm(sign: HTMLElement, form: HTMLFormElement, post: string) {
  const mail = $<HTMLInputElement>("#mail", sign);
  const submit = $<HTMLButtonElement>("[type=submit]", sign);
  const editions = $<HTMLFieldSetElement>("fieldset", sign);
  const note = $("#mail-note", sign);

  function show(state: FormState, focus = true) {
    sign.dataset.state = state;
    mail.readOnly = state === "wait";
    submit.disabled = editions.disabled = state === "wait";
    put($("#said", sign), state === "wait" ? $(".busy", sign).textContent : "");
    const wrong = state === "empty" || state === "wrong";
    note.textContent = wrong ? note.dataset[state]! : "";
    if (wrong) mail.setAttribute("aria-invalid", "true");
    else mail.removeAttribute("aria-invalid");
    if (state === "sent") {
      const [before, after] = $("[data-for=sent]", sign).dataset.say!.split("{mail}");
      const address = document.createElement("strong");
      address.textContent = mail.value.trim();
      $("[data-for=sent] p", sign).replaceChildren(before, address, after);
    }
    if (focus) (sign.querySelector<HTMLElement>(`.answer[data-for=${state}]`) ?? mail).focus({ preventScroll: true });
  }
  async function send() {
    const email = mail.value.trim();
    if (!ADDRESS.test(email)) return show(email ? "wrong" : "empty");
    show("wait", false);
    const lang = $<HTMLInputElement>("[name=edition]:checked", form).value;
    try {
      const answer = await fetch(`${post}/subscribe`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, lang }),
        credentials: "omit",
        signal: AbortSignal.timeout(12_000),
      });
      show(answer.ok ? "sent" : answer.status === 400 ? "wrong" : "fail");
    } catch {
      show("fail");
    }
  }
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (sign.dataset.state !== "wait") void send();
  });
  mail.addEventListener("input", () => show("ready", false));
  sign.addEventListener("click", (e) => {
    const to = (e.target as Element).closest<HTMLElement>("[data-to]")?.dataset.to;
    if (to === "again") void send();
    if (to === "ready") show("ready");
  });
  submit.disabled = false;
}
const signUp = $("#signup");
const signUpForm = $<HTMLFormElement>("form", signUp);
if (signUpForm.dataset.post) letterForm(signUp, signUpForm, signUpForm.dataset.post);
