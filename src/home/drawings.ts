/**
 * The home page's drawings, made at build time as SVG: one plate for each of the six things, and one of a bot on its
 * round. A plate is a little
 * isometric scene; x runs to the lower right, y to the lower left, z up. What stands in it is counted from the real
 * thing: a bots' house has eight rooms, a key as many teeth as there are makers, a maker's tower a storey for each model.
 *
 * A fill is named by its ground and its texture: c sky, l lime, w paper; m a fine grid, d dots.
 */

/** A drawing: the window it is fitted into and what stands in it (the inside of an <svg>). */
export interface Drawing {
  viewBox: string;
  inside: string;
}

type Point = readonly [x: number, y: number, z?: number];

/** The three sides of a box as the eye sees them: top, lower left, lower right. */
const SIDES = { t: "matrix(.866 .5 -.866 .5 0 0)", l: "matrix(.866 .5 0 -1 0 0)", r: "matrix(-.866 .5 0 -1 0 0)" } as const;
const SHADE = { t: 0.62, l: 0.92, r: 0.36 } as const;
const GROUNDS = { c: "sky", l: "lime", w: "paper" } as const;

/** The textures of every side, for one hidden <svg> on the page. */
export function patterns(): string {
  const out: string[] = [];
  for (const [ground, name] of Object.entries(GROUNDS)) {
    for (const side of ["t", "l", "r"] as const) {
      const plain = ground === "w";
      const tile = (size: number) =>
        `<rect width="${size}" height="${size}" fill="var(--paper)"/>` + (plain ? "" : `<rect width="${size}" height="${size}" fill="var(--${name})" fill-opacity="${SHADE[side]}"/>`);
      const pattern = (texture: string, size: number, inside: string) =>
        `<pattern id="${ground}${texture}${side}" width="${size}" height="${size}" patternUnits="userSpaceOnUse" patternTransform="${SIDES[side]}">${tile(size)}${inside}</pattern>`;
      const dot = (at: number) => `<circle cx="${at}" cy="${at}" r=".62" fill="var(--jade)" fill-opacity=".6"/>`;
      out.push(pattern("m", 5, `<path d="M0 0H5M0 0V5" stroke="var(--jade)" stroke-width=".5" stroke-opacity="${plain ? 0.34 : 0.5}"/>`), pattern("d", 4, dot(1) + dot(3)));
    }
  }
  return out.join("");
}

/** Draws back to front: whoever calls puts far things first. */
class Plate {
  private out: string[] = [];
  private xs: number[] = [];
  private ys: number[] = [];

  private at([x, y, z = 0]: Point): readonly [number, number] {
    const X = (x - y) * 0.866;
    const Y = (x + y) * 0.5 - z;
    this.xs.push(X);
    this.ys.push(Y);
    return [X, Y];
  }
  poly(points: readonly Point[], cls = "", fill: string | null = null, close = true): this {
    const d = points.map((p) => this.at(p).map((v) => v.toFixed(1)).join(" ")).join("L");
    this.out.push(`<path${cls && ` class="${cls}"`}${fill ? ` fill="url(#${fill})"` : ""} d="M${d}${close ? "Z" : ""}"/>`);
    return this;
  }
  line(points: readonly Point[], cls = "o"): this {
    return this.poly(points, cls, null, false);
  }
  top(x: number, y: number, z: number, dx: number, dy: number, fill: string | null = "wm", cls = ""): this {
    return this.poly([[x, y, z], [x + dx, y, z], [x + dx, y + dy, z], [x, y + dy, z]], cls, fill && `${fill}t`);
  }
  left(x: number, y: number, z: number, dx: number, dz: number, fill: string | null = "wm", cls = ""): this {
    return this.poly([[x, y, z], [x + dx, y, z], [x + dx, y, z + dz], [x, y, z + dz]], cls, fill && `${fill}l`);
  }
  right(x: number, y: number, z: number, dy: number, dz: number, fill: string | null = "wm", cls = ""): this {
    return this.poly([[x, y, z], [x, y + dy, z], [x, y + dy, z + dz], [x, y, z + dz]], cls, fill && `${fill}r`);
  }
  box(x: number, y: number, z: number, dx: number, dy: number, dz: number, top = "wm", left = "cm", right = "cd"): this {
    return this.left(x, y + dy, z, dx, dz, left)
      .right(x + dx, y, z, dy, dz, right)
      .top(x, y, z + dz, dx, dy, top);
  }
  /** A handle: a small square, its middle on the point. */
  handle(x: number, y: number, z: number): this {
    const [X, Y] = this.at([x, y, z]).map((v) => Number(v.toFixed(1)));
    this.out.push(`<rect class="k" x="${(X - 1.9).toFixed(1)}" y="${(Y - 1.9).toFixed(1)}" width="3.8" height="3.8"/>`);
    return this;
  }
  /** What follows, up to `end`, moves by this much under the pointer. */
  move(dx: number, dy: number): this {
    this.out.push(`<g class="mv" style="--x:${dx}px;--y:${dy}px">`);
    return this;
  }
  end(): this {
    this.out.push("</g>");
    return this;
  }
  /** The finished drawing, fitted into the 2:1 window the six share, or `close` into one of its own shape. */
  drawn(close = false): Drawing {
    const [x0, x1, y0, y1] = [Math.min(...this.xs), Math.max(...this.xs), Math.min(...this.ys), Math.max(...this.ys)];
    const inside = this.out.join("");
    if (close) return { viewBox: [x0 - 4, y0 - 4, x1 - x0 + 8, y1 - y0 + 8].map((v) => v.toFixed(0)).join(" "), inside };
    const w = Math.max((x1 - x0) / 0.6, ((y1 - y0) / 0.84) * 2);
    return { viewBox: [(x0 + x1) / 2 - w / 2, (y0 + y1) / 2 - w / 4, w, w / 2].map((v) => v.toFixed(0)).join(" "), inside };
  }
}

/** The bots' house: two storeys, eight rooms, one for each bot an account may have. */
function aha(): Drawing {
  const p = new Plate();
  const [W, D, H, E] = [46, 26, 40, 4 * 46];
  const busy: Record<number, string> = { 0: "l", 2: "c", 5: "l", 7: "l" };
  for (const floor of [0, 1]) {
    const z = floor * (H + 3);
    if (floor) p.move(0, -13);
    p.box(0, 0, z, E, D, 3);
    for (let i = 0; i < 4; i++) {
      const x = i * W;
      const b = z + 3;
      const bot = busy[floor * 4 + i];
      p.left(x, 0, b, W, H, bot ? "cd" : "wm").right(x, 0, b, 10, H, "wd");
      if (bot) p.left(x + 16, 1, b + 14, 15, 13, `${bot}m`).box(x + 12, 9, b, 21, 9, 8, "wm", "wm", `${bot}d`);
      else p.top(x + 15, 8, b, 13, 13, null, "o").line([[x + 18, 14.5, b], [x + 25, 14.5, b]], "").line([[x + 21.5, 11, b], [x + 21.5, 18, b]], "");
    }
    for (let x = 0; x <= E; x += W) p.line([[x, D, z + 3], [x, D, z + 3 + H]]);
    if (floor) p.top(0, 0, z + 3 + H, E, D, null, "o").left(0, 0, z + 3 + H, E, 0, null).end();
    else p.line([[E, 0, 3], [E, 0, 3 + H]]);
  }
  return p.drawn();
}

/** A computer, the file as it was behind it, and the change held in front until you let it in. */
function ahaWork(): Drawing {
  const p = new Plate();
  const rows = [[6, 40], [12, 62], [12, 34], [18, 70], [18, 46], [12, 28], [6, 52], [12, 66]] as const;
  p.move(9, -5).left(14, -30, 14, 112, 66, null, "p o");
  rows.forEach(([a, w], i) => p.line([[14 + a, -30, 72 - i * 7.4], [14 + a + w, -30, 72 - i * 7.4]]));
  p.end().left(0, 3, 5, 118, 80, null, "p").right(118, 0, 5, 3, 80, "cm").top(0, 0, 85, 118, 3, "cm");
  rows.forEach(([a, w], i) => {
    const gone = i === 5;
    p.left(a, 3, 74 - i * 7.6, w, 3.4, gone ? null : i === 3 || i === 4 ? "lm" : "cm", gone ? "o" : "");
  });
  p.box(0, 3, 0, 118, 74, 5);
  for (let r = 0; r < 4; r++) p.top(9, 13 + r * 9, 5, 100, 6.4, "cd");
  p.top(38, 53, 5, 42, 18, "wd").move(-15, 9);
  p.line([[18, 3, 55], [18, 62, 55]]).line([[90, 3, 55], [90, 62, 55]]).left(18, 62, 21, 72, 34, "ld");
  p.left(25, 62, 45, 54, 4, null, "p").left(25, 62, 37, 38, 4, null, "p").left(25, 62, 28, 46, 3.4, null, "o");
  p.handle(18, 62, 55).handle(90, 62, 55).handle(18, 62, 21).handle(90, 62, 21).end();
  return p.drawn();
}

/** One key. It has a tooth for every maker on the list, and each tooth lifts that maker's pin. */
function key(makers: number): Drawing {
  const p = new Plate();
  const lift = [9, 17, 6, 13, 20, 8, 15, 5, 11, 18, 7, 14];
  const step = 126 / makers;
  const teeth = Array.from({ length: makers }, (_, i) => ({ x: 66 + i * step, h: lift[i % lift.length] }));
  teeth.forEach(({ x }, i) => p.line([[x + 3, 100, 0], [x + 3, 118, 0]]).box(x - 2, 118, 0, 10, 10, 8, i % 3 === 1 ? "lm" : "cm", "wm", "cd"));
  const hole: Point[] = [[14, 14, 8], [36, 14, 8], [36, 36, 8], [14, 36, 8]];
  p.box(0, 0, 0, 50, 50, 8, "cm").poly(hole, "p").left(14, 14, 0, 22, 8).right(14, 14, 0, 22, 8).poly(hole);
  p.box(50, 17, 0, 142, 16, 8, "lm");
  for (const { x, h } of teeth) p.box(x, 33, 0, step * 0.56, h, 8, "lm");
  p.move(-10, 6);
  for (const { x, h } of teeth) p.box(x + step * 0.28 - 3, 41 + h, 0, 6, 59 - h, 5, "wm", "wm", "wd");
  return p.end().drawn();
}

/** The models by their makers: a tower for each maker, the tall ones behind, and a storey for each of its models. */
function towers(storeys: readonly number[]): Drawing {
  const p = new Plate();
  const side = Math.ceil(Math.sqrt(storeys.length));
  const [step, foot, high] = [46, 30, 12];
  p.box(-10, -10, -4, side * step + 4, side * step + 4, 4);
  const places = Array.from({ length: side * side }, (_, i) => [i % side, Math.floor(i / side)]).sort((a, b) => a[0] + a[1] - (b[0] + b[1]) || b[0] - a[0]);
  [...storeys]
    .sort((a, b) => b - a)
    .forEach((n, i) => {
      const [x, y] = places[i].map((v) => v * step);
      for (let k = 0; k < n - 1; k++) p.box(x, y, k * high, foot, foot, high - 2.4);
      p.move(0, -7).box(x, y, (n - 1) * high, foot, foot, high - 2.4, "lm", "lm", "ld").end();
    });
  return p.drawn();
}

/** One balance: what is topped up falls in above, and three pipes lead to the three ways of using it: Aha, Aha Work, a key. */
function balance(): Drawing {
  const p = new Plate();
  p.top(-8, -8, 0, 72, 72);
  p.line([[0, 0, 0], [0, 0, 104]]).line([[0, 0, 104], [56, 0, 104]]).line([[0, 0, 104], [0, 56, 104]]);
  for (let i = 0; i < 6; i++) p.box(0, 0, i * 9, 56, 56, 7.6, i === 5 ? "lm" : "wd");
  p.move(0, 5).top(0, 0, 60, 56, 56, "ld").end();
  for (const i of [7.6, 8.8, 10]) p.line([[0, 56, i * 9], [56, 56, i * 9], [56, 0, i * 9]]);
  p.line([[56, 0, 54], [56, 0, 104], [56, 56, 104], [56, 56, 54]]).line([[0, 56, 54], [0, 56, 104], [56, 56, 104]]);
  for (const d of [12, 38]) p.line([[d + 3, 56, 4], [d + 3, 92, 4]], "").box(d - 8, 92, 0, 22, 22, 7, "cd", "wm", "wd");
  p.line([[56, 28, 4], [92, 28, 4]], "").box(92, 17, 0, 22, 22, 7, "cd", "wm", "wd");
  return p.move(0, 13).line([[28, 28, 62], [28, 28, 112]]).box(18, 18, 112, 20, 20, 9, "lm", "lm", "ld").end().drawn();
}

/** The letter as it is made up: five top stories, then eight sections with three each. */
export function letter(): Drawing {
  const p = new Plate();
  p.poly([[0, 0, 3], [62, -46, 3], [132, 0, 3]], "p o").box(0, 0, 0, 132, 92, 3, "wd").line([[0, 92, 3], [56, 44, 3], [76, 44, 3], [132, 92, 3]], "");
  p.move(0, -11);
  for (const y of [4, 88]) for (const x of [8, 124]) p.line([[x, y, 34], [x, y, 3]]);
  p.box(8, 4, 34, 116, 84, 1.6).top(14, 9, 35.6, 46, 6, "lm");
  [52, 44, 58, 38, 48].forEach((w, i) => p.line([[14, 20 + i * 4.4, 35.6], [14 + w, 20 + i * 4.4, 35.6]], ""));
  p.top(76, 9, 35.6, 42, 30, "cd");
  for (let i = 0; i < 8; i++) {
    const x = 14 + (i % 4) * 27;
    const y = 45 + Math.floor(i / 4) * 21;
    p.top(x, y, 35.6, 6, 4, i === 0 || i === 5 ? "lm" : "cm");
    [21, 17, 19].forEach((w, q) => p.line([[x, y + 7.5 + q * 3.4, 35.6], [x + w, y + 7.5 + q * 3.4, 35.6]], ""));
  }
  return p.end().drawn();
}

/** A bot on its round: two pages read and ticked, the third not opened yet, with the bot's question pinned to it. */
export function round(): Drawing {
  const p = new Plate();
  const [step, W, H] = [100, 74, 88];
  p.box(-14, -10, -4, 3 * step + 2, 88, 4);
  for (const x of [0, step]) {
    p.right(x + W, -4, 0, 4, H, "cd").top(x, -4, H, W, 4).left(x, 0, 0, W, H, null, "p").left(x, 0, H - 13, W, 13, "cm");
    [52, 38, 58, 46, 30].forEach((w, k) => p.left(x + 8, 0, 62 - k * 8, w, 2.6, null, "p"));
    p.left(x + W - 25, 0, 7, 18, 18, "lm").line([[x + W - 21, 0, 15.5], [x + W - 17, 0, 11.5], [x + W - 11, 0, 20]], "");
  }
  const x = 2 * step;
  p.left(x, 0, 0, W, H, null, "o").line([[x, 0, H - 13], [x + W, 0, H - 13]]);
  p.left(x + 5, 10, 24, 64, 46, null, "p").left(x + 12, 10, 58, 34, 4, "cm").left(x + 12, 10, 50, 50, 4, null, "p");
  p.left(x + 12, 10, 31, 22, 11, "lm").left(x + 39, 10, 31, 22, 11, null, "p");
  for (const dx of [5, 69]) for (const z of [24, 70]) p.handle(x + dx, 10, z);
  // The way so far, a stop in front of each page; then the bot, with its sign of six squares.
  p.line([[W / 2, 50, 0], [x + 6, 50, 0]], "").handle(W / 2, 50, 0).handle(step + W / 2, 50, 0).box(x + 6, 36, 0, 32, 28, 24, "wm", "wm", "ld");
  for (const dx of [12, 20, 28]) for (const z of [7, 14]) p.left(x + dx, 64, z, 4, 4, null, "k");
  return p.drawn(true);
}

/** The six plates, in the page's order: Aha, Aha Work, a key, the models, the balance, the letter. `storeys`: each maker's models. */
export function plates(storeys: readonly number[]): Drawing[] {
  return [aha(), ahaWork(), key(storeys.length), towers(storeys), balance(), letter()];
}
