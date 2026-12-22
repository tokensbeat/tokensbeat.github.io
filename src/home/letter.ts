/**
 * The letter's two small pages, confirm and unsubscribe (Letter.tsx). Opening one sends nothing, because mail programs
 * open links by themselves: the token waits in the address until the button is pressed, behind the #, so not even this
 * site's own server gets to see it. `data-post` on <main> is where the button sends it; while sign-up is closed there is
 * no such address, no mail carries a link, and the page says that the link doesn't work.
 */
import "@/styles/frame.css";
import "./home.css";

const $ = <E extends HTMLElement = HTMLElement>(selector: string) => document.querySelector<E>(selector);
const main = $("main")!;
const slip = $("#slip")!;
const { letter, post } = main.dataset;
const zh = document.documentElement.lang.startsWith("zh");
const token = new URLSearchParams(location.hash.slice(1)).get("t") ?? "";

type State = "ask" | "wait" | "done" | "old" | "fail";

function show(state: State, focus = true) {
  slip.dataset.state = state;
  $<HTMLButtonElement>("#go")!.disabled = state === "wait";
  $("#said")!.textContent = state === "wait" ? $(".busy")!.textContent : "";
  if (focus) $(`#slip [data-for=${state}]`)?.focus({ preventScroll: true });
}

async function send() {
  show("wait", false);
  try {
    const answer = await fetch(`${post}/${letter}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ t: token, l: zh ? "zh" : "en" }),
      credentials: "omit",
      signal: AbortSignal.timeout(12_000),
    });
    show(answer.ok ? "done" : answer.status === 404 || answer.status === 410 ? "old" : "fail");
  } catch {
    show("fail");
  }
}
$("#go")!.addEventListener("click", () => void send());
$("#again")!.addEventListener("click", () => void send());

// Another mail's link opened in the same tab changes only what is behind the #: the page begins anew with it.
addEventListener("hashchange", () => {
  if (location.hash.startsWith("#t=")) location.reload();
});

// The other language keeps the link's token.
if (token) $<HTMLAnchorElement>("#other")!.hash = `t=${token}`;

// When the next letter comes, on the reader's own clock: seven in the morning in Beijing is 23:00 UTC.
const when = $("#when");
const next = new Date();
next.setUTCHours(23, 0, 0, 0);
if (next < new Date()) next.setUTCDate(next.getUTCDate() + 1);
if (when && next.getTimezoneOffset() !== -480) {
  const time = new Intl.DateTimeFormat(zh ? "zh-CN" : "en-GB", { hour: "2-digit", minute: "2-digit" }).format(next);
  when.textContent = when.dataset.say!.replace("{t}", time);
}

show(post && /^[\w-]{43}$/.test(token) ? "ask" : "old", false);
