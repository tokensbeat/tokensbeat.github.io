/**
 * The supported models follow from the public list, and nothing else: a model is named while it is on the list, one that
 * has no name here is reported, and a list the pages can't be made from is refused, not filled in.
 */
import SAVED from "./facts.json";
import { homeFacts, type Facts } from "./facts";

/** The saved facts with other names on the list; a model whose name becomes "" is gone. */
const listed = (name: (was: string) => string): Facts => ({
  ...SAVED,
  groups: SAVED.groups.map((g) => ({ ...g, models: g.models.map((m) => ({ ...m, name: name(m.name) })) })),
});
const without = (gone: RegExp) => listed((name) => (gone.test(name) ? "" : name));

const F = homeFacts(SAVED);
const names = (f: typeof F) => f.makers.flatMap((m) => m.models.map((x) => x.name));

describe("the supported models", () => {
  it("are every model on the list, once, under its maker", () => {
    expect(F.makers.flatMap((m) => m.models.map((x) => x.id)).sort()).toEqual([...new Set(SAVED.groups.flatMap((g) => g.models.map((m) => m.name)))].sort());
    expect(F.unnamed).toEqual([]);
    for (const { maker, models } of F.makers) expect(models.every((m) => m.maker === maker), maker).toBe(true);
    expect(new Set(F.makers.map((m) => m.maker)).size).toBe(F.makers.length);
  });

  it("go when they leave the list, their maker with the last one", () => {
    const fewer = homeFacts(without(/^minimax|^hy4$/));
    expect(names(fewer)).toEqual(names(F).filter((name) => !["MiniMax M4", "MiniMax H3", "HY4"].includes(name)));
    expect(fewer.makers.map((m) => m.maker)).not.toContain("MiniMax");
  });

  it("don't name one that has no name here; the build reports it", () => {
    const newer = homeFacts(listed((name) => name.replace("gpt-6.2-sol", "gpt-6.4-nova")));
    expect(newer.unnamed).toEqual(["gpt-6.4-nova"]);
    expect(names(newer)).toEqual(names(F).filter((name) => name !== "GPT-6.2 Sol"));
  });
});

describe("the top models", () => {
  const top = (change: object, facts: Facts = SAVED): Facts => ({ ...facts, top_models: { ...facts.top_models, ...change } });

  it("are those the list closes, by name, with the amounts that open them; one that only reads less is apart", () => {
    expect(F.named.top).toEqual({
      balance: 25,
      month: 20,
      models: [
        { id: "claude-opus-5-5", name: "Claude Opus 5.5" },
        { id: "claude-opus-5-6", name: "Claude Opus 5.6" },
        { id: "claude-fable-5-2", name: "Claude Fable 5.2" },
        { id: "gpt-6.2-sol", name: "GPT-6.2 Sol" },
        { id: "gpt-6.3-astra", name: "GPT-6.3 Astra" },
      ],
      shorter: [{ id: "deepseek-v4.1-flash-1214", name: "DeepSeek V4.1 Flash" }],
    });
    expect(homeFacts(top({ balance_usd: 40, models: [{ model: "glm-5.4", below: null }] })).named.top).toEqual({ balance: 40, month: 20, models: [{ id: "glm-5.4", name: "GLM-5.4" }], shorter: [] });
  });

  it("are named only while they are on the list", () => {
    expect(homeFacts(without(/^claude-opus/)).named.top.models.map((m) => m.id)).toEqual(["claude-fable-5-2", "gpt-6.2-sol", "gpt-6.3-astra"]);
  });

  it.each([
    ["nothing says what opens them", { ...SAVED, top_models: undefined } as unknown as Facts],
    ["the balance opens nothing any more", top({ balance_usd: 0 })],
    ["there is no subscription", top({ monthly_usd: 0 })],
    ["none is closed", top({ models: [{ model: "deepseek-v4.1-flash-1214", below: 262144 }] })],
  ])("make no page that would say something else: %s", (_, facts) => {
    expect(() => homeFacts(facts)).toThrow(/top models/);
  });
});

describe("a list the pages can't be made from", () => {
  it.each<[string, Facts]>([
    ["no list", { ...SAVED, groups: "closed" as unknown as unknown[] }],
    ["an empty list", { ...SAVED, groups: [] }],
    ["no text model", without(/^(claude|gpt-6|deepseek|glm|hy4|minimax-)/)],
    ["no picture model", without(/image|banana/)],
    ["no date", { ...SAVED, read: "" }],
    ["a download from somewhere else", { ...SAVED, android: { url: "https://example.com/a.apk", size: 1 } }],
  ])("is refused: %s", (_, facts) => {
    expect(() => homeFacts(facts)).toThrow();
  });
});

describe("the models the docs name", () => {
  it("are on the list, a stand-in of the same maker when the first choice has left it", () => {
    expect(F.named).toMatchObject({ gpt: "gpt-6.1-terra", claude: "claude-haiku-5-5", sonnet: "claude-sonnet-5-5", opus: "claude-opus-5-5", image: "gpt-image-2" });
    expect(homeFacts(without(/^(gpt-6.1-terra|claude-haiku-5-5|claude-opus-5-5|gpt-image-2)$/)).named).toMatchObject({ gpt: "gpt-6.2-sol", claude: "claude-sonnet-5-5", opus: "claude-opus-5-6", image: "gpt-image-2.5-flare" });
    expect(homeFacts(without(/^claude-(sonnet|opus)-5-5$/)).named, "its next version").toMatchObject({ sonnet: "claude-sonnet-5-6", opus: "claude-opus-5-6" });
    expect(homeFacts(without(/^gpt-image/)).named.image, "of another maker when the last of its own has left").toBe("nano-banana-3");
  });

  it("are all of them, by the name to write in a request, under their maker's name in the reader's language", () => {
    expect(F.named.makers.map((m) => m.models)).toEqual(F.makers.map((m) => m.models.map((x) => x.id)));
    expect(F.named.makers.find((m) => m.name.en === "Zhipu")).toEqual({ name: { en: "Zhipu", zh: "智谱" }, models: ["glm-5.4"] });
  });
});
