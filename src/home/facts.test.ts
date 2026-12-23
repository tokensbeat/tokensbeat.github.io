/**
 * The home page's numbers follow from the price list, and nothing else: what each model costs, what $5.00 buys, the
 * example day's sums; a list that changes changes them; a list the page can't be made from is refused, not filled in.
 */
import SAVED from "./facts.json";
import { cents, filmPrice, homeFacts, inWords, sizePrice, tokenCount, type Facts } from "./facts";

interface ListModel {
  name: string;
  pricing: { input_price: number | null; output_price: number | null; per_request_price?: number | null; base_input_tokens?: number; intervals?: { per_request_price: number; tier_label?: string }[] } | null;
  rate_multiplier?: number;
  peak_multiplier?: number;
}
interface ListGroup {
  rate_multiplier: number;
  models: ListModel[];
}
/** The saved facts, with the list changed. */
function changed(change: (groups: ListGroup[]) => void): Facts {
  const facts = structuredClone(SAVED) as Facts;
  change(facts.groups as ListGroup[]);
  return facts;
}
const find = (groups: ListGroup[], name: string) => groups.flatMap((g) => g.models).find((m) => m.name === name)!;
const without = (...names: string[]) => changed((groups) => groups.forEach((g) => (g.models = g.models.filter((m) => !names.includes(m.name)))));

const F = homeFacts(SAVED);
const GROUPS = SAVED.groups as unknown as ListGroup[];

describe("the prices", () => {
  it("are the list's: a text model at its group's rate, cheapest first, only what has a name here", () => {
    expect(F.texts.length).toBeGreaterThanOrEqual(10);
    for (const m of F.texts) {
      const offers = GROUPS.flatMap((g) => g.models.filter((x) => x.name === m.model && x.pricing).map((x) => [x.pricing!.input_price! * 1e6 * g.rate_multiplier, x.pricing!.output_price! * 1e6 * g.rate_multiplier]));
      const [input, output] = offers.sort((a, b) => a[1] - b[1])[0];
      expect(m.input, m.model).toBeCloseTo(input, 8);
      expect(m.output, m.model).toBeCloseTo(output, 8);
    }
    expect(F.texts.map((m) => m.output)).toEqual(F.texts.map((m) => m.output).sort((a, b) => a - b));
    expect(F.texts.some((m) => /realtime|tts|asr|embedding/.test(m.model))).toBe(false);
  });

  it("of pictures and film stand on the list as they are paid, film by its size", () => {
    expect(F.pictures.map((m) => [m.model, m.unit])).toEqual([["nano-banana-3", 0.1], ["gpt-image-2", 0.15]]);
    const seedance = F.films.find((m) => m.model === "seedance-2.0-sss")!;
    expect([sizePrice(seedance, "480p"), sizePrice(seedance, "720p"), sizePrice(seedance, "1080p")]).toEqual([0.044787, 0.074645, 0.238864]);
    expect(sizePrice(F.films.find((m) => m.model === "seedance-2.0-mini-sss")!, "1080p")).toBeUndefined();
  });

  it("follow a model's own rate when the list sends one", () => {
    const own = homeFacts(changed((g) => void Object.assign(find(g, "gpt-6.2-sol"), { rate_multiplier: 1 })));
    expect(own.texts.find((m) => m.model === "gpt-6.2-sol")).toMatchObject({ input: 2, output: 10 });
    const dearer = homeFacts(changed((g) => void Object.assign(find(g, "gpt-image-2"), { rate_multiplier: 2 })));
    expect(dearer.pictures.find((m) => m.model === "gpt-image-2")!.unit).toBe(0.3);
  });

  it("of film show three decimals, rounded up, never down", () => {
    expect([0.089574, 0.134361, 0.253793, 0.017915, 0.09, 0.018, 0.0900000005].map(filmPrice)).toEqual(["$0.090", "$0.135", "$0.254", "$0.018", "$0.090", "$0.018", "$0.091"]);
    for (const m of F.films) for (const tier of m.tiers) expect(Number(filmPrice(tier.price).slice(1))).toBeGreaterThanOrEqual(tier.price);
  });

  it("keep their place on the scale, which grows when a price needs it", () => {
    for (const price of F.texts.flatMap((m) => [m.input, m.output])) {
      expect(F.along(price)).toBeGreaterThan(0);
      expect(F.along(price)).toBeLessThan(1);
    }
    const wide = homeFacts(changed((g) => Object.assign(find(g, "claude-fable-5-2").pricing!, { output_price: 1e-4 })));
    expect(wide.along(35)).toBeLessThan(1);
    expect(wide.along(35)).toBeGreaterThan(wide.along(20));
  });

  it("say how much input a price holds for: the usual amount, then the models that differ", () => {
    expect(F.upTo).toEqual({ usual: 272000, others: [{ name: "Claude Haiku 5.5", upTo: 100000 }] });
    expect(homeFacts(changed((g) => g.forEach((x) => x.models.forEach((m) => delete m.pricing?.base_input_tokens)))).upTo).toBeNull();
  });
});

describe("what $5.00 buys", () => {
  it("is one model of each maker, the most tokens first, a square for every 500,000", () => {
    expect(F.five).toHaveLength(6);
    expect(new Set(F.five.map((m) => m.maker)).size).toBe(6);
    for (const m of F.five) {
      expect(m.tokens).toBeCloseTo(5e6 / m.output, 3);
      expect(Math.floor(m.drawn)).toBe(Math.floor(m.tokens / 5e5));
    }
    expect(F.five.map((m) => m.tokens)).toEqual(F.five.map((m) => m.tokens).sort((a, b) => b - a));
    expect([tokenCount(28571428, "en"), tokenCount(416667, "en"), tokenCount(28571428, "zh"), tokenCount(416667, "zh")]).toEqual(["28.6M", "417k", "2857 万", "41.7 万"]);
  });

  it("takes the maker's nearest model when one leaves the list, and one maker fewer when the last one does", () => {
    expect(homeFacts(without("gpt-6.3-astra")).five.map((m) => m.model)).toContain("gpt-6.2-sol");
    expect(homeFacts(without("claude-haiku-5-5")).five.map((m) => m.model)).toContain("claude-sonnet-5-5");
    expect(homeFacts(without("minimax-m4")).five).toHaveLength(5);
  });
});

describe("the example day", () => {
  it("adds up to the cent", () => {
    expect(F.day).toHaveLength(6);
    let left = 500;
    for (const use of F.day) {
      expect(use.before).toBe(left);
      expect(use.spent).toBeGreaterThan(0);
      left -= use.spent;
      expect(use.left).toBe(left);
    }
    expect(F.left).toBe(left);
    expect(cents(left)).toMatch(/^\$\d\.\d\d$/);
  });

  it("works each cost out from the exact price", () => {
    // Five seconds at 720p: 5 x $0.074645 = $0.373, not 5 x the rounded $0.075.
    expect(F.day.find((use) => use.what === "d-film")!.spent).toBe(37);
    expect(F.day.find((use) => use.what === "d-picture")!.spent).toBe(10);
  });

  it("rounds half a cent up", () => {
    // $0.145 is 14.499999999999998 cents in binary fractions.
    const facts = homeFacts(changed((g) => Object.assign(find(g, "nano-banana-3").pricing!, { per_request_price: 0.145, intervals: [] })));
    expect(facts.day.find((use) => use.what === "d-picture")!.spent).toBe(15);
  });

  it("films with a model that has a price for 720p", () => {
    const facts = homeFacts(changed((g) => {
      const film = find(g, "seedance-2.0-sss").pricing!;
      film.intervals = film.intervals!.filter((tier) => tier.tier_label !== "720p");
    }));
    expect(facts.day.find((use) => use.what === "d-film")!.model).toBe("Seedance 2.0 fast");
  });

  it("goes on with the maker's nearest model when its own leaves the list, else with the cheapest of its kind", () => {
    const day = homeFacts(without("claude-opus-5-5", "nano-banana-3")).day;
    expect(day.find((use) => use.what === "d-letter")!.model).toBe("Claude Sonnet 5.5");
    expect(day.find((use) => use.what === "d-picture")!.model).toBe("GPT Image 2");
  });
});

describe("a price the page has no place for", () => {
  it.each<[string, (groups: ListGroup[]) => unknown, string]>([
    ["free text", (g) => Object.assign(find(g, "glm-5.4").pricing!, { input_price: 0, output_price: 0 }), "GLM-5.4"],
    ["text free in one direction", (g) => Object.assign(find(g, "glm-5.4").pricing!, { input_price: 0 }), "GLM-5.4"],
    ["film without a size", (g) => Object.assign(find(g, "wan3.0-video").pricing!, { intervals: [], per_request_price: 0.1 }), "Wan 3.0"],
    ["film in other sizes", (g) => Object.assign(find(g, "wan3.0-video").pricing!, { intervals: [{ per_request_price: 0.1, tier_label: "4K" }] }), "Wan 3.0"],
  ])("is left out everywhere, and nothing else changes: %s", (_, change, gone) => {
    const facts = homeFacts(changed((g) => void change(g)));
    const names = (f: typeof F) => [...f.texts, ...f.pictures, ...f.films].map((m) => m.name);
    expect(names(facts)).toEqual(names(F).filter((name) => name !== gone));
    expect([...facts.makers.values()].flat()).not.toContain(gone);
    for (const m of facts.texts) expect(facts.along(m.input)).toBeCloseTo(F.along(m.input), 10);
  });
});

describe("a list the page can't be made from", () => {
  it.each<[string, Facts]>([
    ["no list", { ...SAVED, groups: "closed" as unknown as unknown[] }],
    ["an empty list", { ...SAVED, groups: [] }],
    ["no film", without(...GROUPS.flatMap((g) => g.models.map((m) => m.name)).filter((n) => /seedance|wan/.test(n)))],
    ["no date", { ...SAVED, read: "" }],
    ["a price that changes with the hour", changed((g) => void Object.assign(find(g, "glm-5.4"), { peak_multiplier: 2 }))],
    ["a day dearer than $5.00", changed((g) => Object.assign(find(g, "gpt-6.3-astra").pricing!, { input_price: 1e-4 }))],
    ["a download from somewhere else", { ...SAVED, android: { url: "https://example.com/a.apk", size: 1 } }],
  ])("is refused: %s", (_, facts) => {
    expect(() => homeFacts(facts)).toThrow();
  });

  it("names what is priced and has no name here", () => {
    expect(F.unnamed).toEqual([]);
    expect(homeFacts(changed((g) => void (find(g, "gpt-6.2-sol").name = "gpt-6.4-nova"))).unnamed).toEqual(["gpt-6.4-nova"]);
    // A speech model with a rate of its own is priced, but the page has no place for it.
    expect(homeFacts(changed((g) => void (find(g, "gpt-4o-mini-tts").rate_multiplier = 1))).unnamed).toEqual([]);
  });
});

describe("the models the docs name", () => {
  it("are on the list, a stand-in of the same maker when the first choice has left it", () => {
    expect(F.named).toMatchObject({ gpt: "gpt-6.1-terra", claude: "claude-haiku-5-5", sonnet: "claude-sonnet-5-5", opus: "claude-opus-5-5", image: "gpt-image-2" });
    expect(homeFacts(without("gpt-6.1-terra", "claude-haiku-5-5", "claude-opus-5-5", "gpt-image-2")).named).toMatchObject({ gpt: "gpt-6.2-sol", claude: "claude-sonnet-5-5", opus: "claude-sonnet-5-5", image: "nano-banana-3" });
  });

  it("are every text, picture and film model, under its maker's name in the reader's language", () => {
    expect(F.named.makers.flatMap((m) => m.models).sort()).toEqual([...F.texts, ...F.pictures, ...F.films].map((m) => m.model).sort());
    expect(F.named.makers.find((m) => m.name.en === "Zhipu")).toEqual({ name: { en: "Zhipu", zh: "智谱" }, models: ["glm-5.4"] });
  });
});

describe("the makers", () => {
  it("are counted in words, each with its models", () => {
    expect(inWords(F.makers.size, "en")).toBe("nine");
    expect(inWords(F.makers.size, "zh")).toBe("九");
    expect(F.makers.get("OpenAI")).toEqual(["GPT-6.1 Terra", "GPT-6.2 Sol", "GPT-6.3 Astra", "GPT Image 2"]);
    expect(inWords(13, "en")).toBe("13");
  });
});
