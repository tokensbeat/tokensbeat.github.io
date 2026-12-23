/**
 * The opening's sky: the Milky Way as it looks from the Earth. No photograph is in it. Two small pictures hold its
 * computed light, one for the day and one for the night (img/sky-*.webp, 16 pixels a degree). Here that light is laid
 * out, the stars are strewn over it, and the sky turns when somebody drags it, taps it or presses an arrow key. Nothing
 * runs while nobody does.
 *
 * What belongs together: the pictures, SPAN and HALF (another crop or size moves every star); the noise in the light's
 * shader and the pictures' compression (without it the dark blue shows steps); the stars' sizes and their number.
 */
export type Theme = "light" | "dark";
type Pair = readonly [number, number];
type Colour = readonly [number, number, number];

const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

/** The brightest stars at about their true places: degrees to the right of the middle, degrees up, brightness (smaller is brighter). */
const STARS: readonly Colour[] = [
  [8.3, -2.2, 1.6], [12.9, -6.0, 1.9], [9.0, -4.7, 2.4], [8.7, -1.9, 2.7], [9.4, -6.1, 3.0], [15.6, -2.3, 3.3], [16.9, 0.8, 3.6], [13.9, 3.9, 3.0],
  [11.2, 6.6, 2.3], [8.5, 12.8, 2.8], [8.1, 15.1, 1.0], [8.7, 17.0, 2.9], [9.9, 22.5, 2.3], [6.8, 23.6, 2.6], [12.8, 20.2, 2.9], [0.8, -9.8, 1.8],
  [-0.9, -4.5, 3.0], [-3.0, -7.2, 2.7], [-7.7, -6.5, 2.8], [-8.0, -10.8, 3.2], [-9.6, -12.4, 2.0], [-9.3, -15.4, 3.3], [-6.8, -15.4, 2.6], [3.6, -9.7, 3.1],
  [-15.9, -13.3, 2.9], [-47.7, -8.9, 0.8], [-48.7, -7.1, 2.7], [-46.1, -11.1, 3.7], [-46.9, 3.2, 3.0], [-39.6, -6.1, 3.4], [-30.3, -5.5, 3.4], [-41.6, -18.1, 3.2],
  [-84.3, 2.0, 1.2], [-78.1, 1.9, 2.2], [-75.9, -5.7, 2.5], [-78.7, 10.2, 2.9], [-62.1, 4.6, 3.1], [-71.0, 3.4, 3.9], [-76.8, -12.4, 3.2], [-67.4, 19.2, 0.0],
  [-63.2, 14.8, 3.5], [-63.3, 12.8, 3.2], [59.9, -0.4, 0.8], [57.5, 3.2, 1.2], [59.8, 5.6, 1.6], [61.8, 3.8, 2.8], [44.3, -0.7, -0.3], [48.2, 1.3, 0.6],
  [49.8, 8.7, 2.3], [45.9, 14.2, 2.5], [37.2, 16.7, 2.3], [40.5, 24.1, 2.1], [58.7, 13.9, 2.2], [64.0, 11.6, 2.6], [65.5, -1.4, 3.1], [38.4, 11.4, 2.3],
  [33.8, 13.9, 2.7], [26.8, 11.9, 2.8], [19.3, -8.8, 2.9], [24.6, -11.0, 2.8], [27.2, -8.2, 3.1], [38.5, -15.3, 1.9], [38.2, -7.5, 2.8], [44.3, -9.6, 2.9],
  [81.5, -7.0, 2.2], [70.4, -4.9, 2.8], [85.7, -12.6, 1.9], [87.9, -7.4, 2.0], [84.1, -3.5, 2.5], [94.1, 2.8, 2.2], [97.2, -7.7, 1.8], [77.0, 8.6, 2.7],
  [-35.9, 22.6, 2.1], [-6.7, 14.0, 2.4], [-6.3, 23.6, 2.6], [-29.2, 17.2, 2.8], [-18.2, 7.0, 3.3], [-0.5, 6.6, 3.3], [-26.9, 5.4, 3.3], [-47.6, 4.4, 4.0],
  [-23.7, -0.2, 3.9], [0.5, -19.6, 4.1], [1.9, -20.2, 4.1],
];

/** How far the light reaches in degrees, to the sides and up and down. */
const SPAN = 100;
const HALF = 34;
/** How the sky lies in a wide and in a tall picture: its middle in parts of the picture, the band's tilt in degrees, how many degrees the picture is high. */
const WIDE = { x: 0.545, y: 0.53, tilt: 21, high: 43 };
const TALL = { x: 0.5, y: 0.56, tilt: 50, high: 47 };
/**
 * By day the sun has just set: `up` and `low` are the last light above and at the horizon, `dusk` is how much of the
 * stars it takes there. By night the sky sinks into the page's own black at its edges. `edge`: that colour and how far
 * it goes.
 */
interface Look {
  up: Colour;
  low: Colour;
  dusk: number;
  edge: readonly [...Colour, number];
}
const LOOK: Record<Theme, Look> = {
  light: { up: [0.01, 0.085, 0.165], low: [0.2, 0.52, 0.66], dusk: 0.72, edge: [0, 0, 0, 0.22] },
  dark: { up: [0, 0, 0], low: [0, 0, 0], dusk: 0, edge: [0.024, 0.039, 0.035, 0.62] },
};

/**
 * Where the sky lies in a picture of `width` by `height`, turned by `turn` degrees: its middle, the direction of the
 * band, pixels a degree, and how far it can be turned before its end shows.
 */
export function lie(width: number, height: number, turn = 0) {
  const shape = width / height > 1.12 ? WIDE : TALL;
  const tilt = (shape.tilt * Math.PI) / 180;
  const band: Pair = [Math.cos(tilt), Math.sin(tilt)];
  const x = shape.x * width;
  const y = shape.y * height;
  const corners = [0, width].flatMap((X) => [0, height].map((Y) => (X - x) * band[0] + (Y - y) * band[1]));
  const end = SPAN - 1;
  const degree = Math.max(height / shape.high, ...corners.map((d) => Math.abs(d) / end));
  const reach: Pair = [-end - Math.min(...corners) / degree, end - Math.max(...corners) / degree];
  const turned = clamp(turn, ...reach);
  const middle: Pair = [x - turned * degree * band[0], y - turned * degree * band[1]];
  return { band, degree, reach, turn: turned, middle };
}

const GL = "#version 300 es\nprecision highp float;\n";
const PLACE = "uniform vec2 R,C,A;uniform float deg,D;";
const FULL_VERTEX = `${GL}void main(){gl_Position=vec4(vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.,0,1);}`;
/* The light. A little noise keeps the dark gradients from showing steps. */
const LIGHT_FRAGMENT = `${GL}${PLACE}uniform sampler2D M;uniform vec3 up,low;uniform vec4 edge;out vec4 o;
void main(){vec2 p=vec2(gl_FragCoord.x,R.y*D-gl_FragCoord.y)/D,d=p-C,q=vec2(dot(d,A),dot(d,vec2(A.y,-A.x)))/deg,e=p/R-.5;float y=p.y/R.y;
 vec3 c=texture(M,clamp(vec2(q.x/${2 * SPAN}.+.5,.5-q.y/${2 * HALF}.),.002,.998)).rgb,h=fract(vec3(gl_FragCoord.xyx)*vec3(.1031,.1030,.0973));
 c=mix(c,edge.rgb,edge.a*smoothstep(.25,.95,length(e*vec2(1.1,1.25))));c=1.-(1.-c)*(1.-mix(up,low,y*y*(.35+.65*y)));h+=dot(h,h.yxz+33.33);o=vec4(c+(fract((h.xxy+h.yzz)*h.zyx)-.5)/140.,1.);}`;
/* The stars: a point of light each, the brightest with a soft glow. */
const STAR_VERTEX = `${GL}${PLACE}layout(location=0)in vec3 a;layout(location=1)in vec4 c;uniform float size,dusk;out vec4 col;out float r,big;
void main(){vec2 X=C+deg*(a.x*A+a.y*vec2(A.y,-A.x));big=step(1.3,a.z);r=a.z*size*D;float k=min(1.,r/.62);r=max(r,.62);col=vec4(c.rgb,c.a*k*k*(1.-dusk*smoothstep(.1,1.05,X.y/R.y)));gl_PointSize=(big>.5?r*7.:r+1.)*2.;gl_Position=vec4(X.x/R.x*2.-1.,1.-X.y/R.y*2.,0,1);}`;
const STAR_FRAGMENT = `${GL}in vec4 col;in float r,big;out vec4 o;void main(){float f=big>.5?r*7.:r+1.,d=length(gl_PointCoord-.5)*2.*f,a=smoothstep(r+.7,r-.5,d);vec3 c=mix(col.rgb,vec3(1.),.5*big)*a;if(big>.5)c+=col.rgb*(.34*exp(-d/(r*1.15))+.05*exp(-d/(r*3.2)))*(1.-smoothstep(.75,1.,d/f));o=vec4(c*col.a,0.);}`;

/** The light is read at this size to strew the stars. */
const COLUMNS = 800;
const ROWS = 272;
const TINTS: readonly Colour[] = [[158, 190, 255], [214, 226, 255], [255, 250, 240], [255, 226, 180], [255, 190, 130]];

function pixels(image: CanvasImageSource): Uint8ClampedArray {
  const canvas = Object.assign(document.createElement("canvas"), { width: COLUMNS, height: ROWS });
  const context = canvas.getContext("2d", { willReadFrequently: true })!;
  context.drawImage(image, 0, 0, COLUMNS, ROWS);
  return context.getImageData(0, 0, COLUMNS, ROWS).data;
}

/**
 * The stars, strewn once from the light: many where it is bright, few where dust hides it; most are faint, few are
 * bright. The dice always fall the same way, so the stars stand at the same places by day and by night.
 */
function strew(light: Uint8ClampedArray, many: number) {
  const cells = COLUMNS * ROWS;
  const sum = new Float64Array(cells + 1);
  for (let k = 0; k < cells; k++) sum[k + 1] = sum[k] + 0.012 + ((light[k * 4] * 0.3 + light[k * 4 + 1] * 0.55 + light[k * 4 + 2] * 0.15) / 255) ** 1.9;
  // Which cell a throw of the dice lands in.
  const doors = new Uint32Array(1 << 17);
  for (let j = 0, k = 0; j < doors.length; j++) {
    while (sum[k + 1] <= ((j + 0.5) / doors.length) * sum[cells]) k++;
    doors[j] = k;
  }
  let seed = 9;
  const dice = () => {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    return (seed >>> 0) / 4294967296;
  };
  const real = STARS.length;
  const count = real + many;
  const places = new Float32Array(count * 3);
  const cell = new Int32Array(count).fill(-1);
  const tint = new Uint8Array(count);
  const force = new Uint8Array(count).fill(255);
  STARS.forEach(([x, y, brightness], k) => {
    places.set([x, y, clamp(2.25 - brightness * 0.3, 1.3, 2.4)], k * 3);
    tint[k] = [2, 4, 1, 0, 1, 3, 1][k % 7];
  });
  for (let k = real; k < count; k++) {
    const wild = dice() < 0.1;
    const at = doors[(dice() * doors.length) | 0];
    const colour = (dice() * dice() * 5) | 0 || (dice() * 3) | 0;
    // A star twice as bright is about three times as rare.
    const size = (1 - dice() * 0.99999) ** -0.29;
    places[k * 3] = wild ? (dice() * 2 - 1) * SPAN : ((((at % COLUMNS) + dice()) / COLUMNS) * 2 - 1) * SPAN;
    places[k * 3 + 1] = wild ? (dice() * 2 - 1) * 60 : (1 - ((Math.floor(at / COLUMNS) + dice()) / ROWS) * 2) * HALF;
    places[k * 3 + 2] = Math.min(1.05, 0.2 * size);
    if (!wild) cell[k] = at;
    tint[k] = colour;
    force[k] = Math.min(255, 80 * size);
  }
  return { count, real, places: places as typeof places | null, cell, tint, force };
}
type Stars = ReturnType<typeof strew>;

/** Their colours, for the day and for the night: each takes a little of the light it stands in, and gives way where that is bright. */
function dye(light: Uint8ClampedArray, { count, cell, tint, force }: Stars) {
  const ink = new Uint8Array(count * 4);
  for (let k = 0; k < count; k++) {
    const own = TINTS[tint[k]];
    const p = cell[k] * 4;
    for (let a = 0; a < 3; a++) ink[k * 4 + a] = p < 0 ? own[a] : mix(own[a], Math.min(255, 90 + light[p + a] * 1.1), 0.35);
    ink[k * 4 + 3] = p < 0 ? force[k] : force[k] * (1 - 0.62 * ease(0.3, 0.9, (light[p] + light[p + 1]) / 510));
  }
  return ink;
}

interface Program {
  program: WebGLProgram;
  at: Record<string, WebGLUniformLocation | null>;
}
interface Scene {
  look: Look;
  light: WebGLTexture;
  stars: WebGLVertexArrayObject;
}
export interface Sky {
  /** Whether a theme's sky is ready, or on its way. */
  has(theme: Theme): boolean;
  /** Shows a theme's sky once it is ready; false if another one has been asked for meanwhile, or the graphics are gone. */
  show(theme: Theme, light: HTMLImageElement | null): Promise<boolean>;
}

const pause = () => new Promise((resolve) => setTimeout(resolve));
const SPOKEN = ["role", "tabindex", "aria-label", "aria-valuenow", "aria-valuemin", "aria-valuemax"];

/**
 * The sky in `root`, on its canvas; null where the graphics can't do it (a computer without a graphics card would draw
 * it in software and freeze). `still`: it turns at once, without gliding. `lost` is called when the browser takes the
 * graphics away.
 */
export function sky(root: HTMLElement, { still, lost }: { still: boolean; lost: () => void }): Sky | null {
  const canvas = root.querySelector("canvas")!;
  const context = canvas.getContext("webgl2", { alpha: false, antialias: false, failIfMajorPerformanceCaveat: true, powerPreference: "low-power" });
  if (!context) return null;
  const gl = context;

  function build(vertex: string, fragment: string): Program {
    const program = gl.createProgram();
    for (const [kind, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
      const shader = gl.createShader(kind)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) || "shader");
    const at: Program["at"] = {};
    for (let i = 0; i < gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS); i++) {
      const { name } = gl.getActiveUniform(program, i)!;
      at[name] = gl.getUniformLocation(program, name);
    }
    return { program, at };
  }
  let lightProgram: Program;
  let starProgram: Program;
  try {
    lightProgram = build(FULL_VERTEX, LIGHT_FRAGMENT);
    starProgram = build(STAR_VERTEX, STAR_FRAGMENT);
  } catch (error) {
    console.warn("sky:", error);
    return null;
  }

  const empty = gl.createVertexArray();
  const ready: Partial<Record<Theme, Promise<Scene>>> = {};
  let stars: Stars | null = null;
  let places: WebGLBuffer | null = null;
  let now: Scene | null = null;
  let wanted: Theme | null = null;
  let width = 0;
  let height = 0;
  let density = 1;
  let turn = 0;
  let frame = 0;

  function attribute(index: number, buffer: WebGLBuffer, size: number, type: number, normalized: boolean) {
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.enableVertexAttribArray(index);
    gl.vertexAttribPointer(index, size, type, normalized, 0, 0);
  }
  function filled(data: Float32Array<ArrayBuffer> | Uint8Array<ArrayBuffer>): WebGLBuffer {
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    return buffer;
  }
  /** In steps, with a pause between so that a slow phone stays awake. */
  async function prepare(theme: Theme, image: HTMLImageElement): Promise<Scene> {
    const data = pixels(image);
    await pause();
    stars ??= strew(data, Math.round(clamp((innerWidth * innerHeight) / 1.3e6, 0.42, 2.2) * 270000));
    await pause();
    const ink = dye(data, stars);
    await pause();
    const light = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, light);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const array = gl.createVertexArray();
    gl.bindVertexArray(array);
    if (stars.places) places = filled(stars.places);
    stars.places = null;
    attribute(0, places!, 3, gl.FLOAT, false);
    attribute(1, filled(ink), 4, gl.UNSIGNED_BYTE, true);
    await pause();
    return { look: LOOK[theme], light, stars: array };
  }

  /** Draws the sky, with a `part` of the strewn stars. */
  function draw(part = 1) {
    if (!now || !stars || !width) return;
    const place = lie(width, height, turn);
    const { look } = now;
    turn = place.turn;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.bindTexture(gl.TEXTURE_2D, now.light);
    const start = ({ program, at }: Program, array: WebGLVertexArrayObject) => {
      gl.useProgram(program);
      gl.bindVertexArray(array);
      gl.uniform2f(at.R, width, height);
      gl.uniform2f(at.C, ...place.middle);
      gl.uniform2f(at.A, ...place.band);
      gl.uniform1f(at.deg, place.degree);
      gl.uniform1f(at.D, density);
      return at;
    };
    const light = start(lightProgram, empty);
    gl.disable(gl.BLEND);
    gl.uniform3f(light.up, ...look.up);
    gl.uniform3f(light.low, ...look.low);
    gl.uniform4f(light.edge, ...look.edge);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    const points = start(starProgram, now.stars);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.uniform1f(points.dusk, look.dusk);
    gl.uniform1f(points.size, clamp(height / 720, 0.8, 1.12));
    gl.drawArrays(gl.POINTS, 0, stars.real + Math.round((stars.count - stars.real) * part));
  }
  /** Says where the sky stands, and how far it can be turned in a window of this shape. */
  function tell() {
    const { reach } = lie(width, height);
    root.setAttribute("aria-valuemin", String(Math.round(reach[0])));
    root.setAttribute("aria-valuemax", String(Math.round(reach[1])));
    root.setAttribute("aria-valuenow", String(Math.round(turn)));
  }
  function resize() {
    const box = root.getBoundingClientRect();
    if (!box.width || !box.height) return;
    ({ width, height } = box);
    density = Math.min(2, Math.max(1.5, devicePixelRatio || 1), Math.sqrt(6e6 / width / height));
    canvas.width = Math.round(width * density);
    canvas.height = Math.round(height * density);
    draw();
    if (now) tell();
  }
  resize();
  new ResizeObserver(resize).observe(root);
  canvas.addEventListener("webglcontextlost", () => {
    cancelAnimationFrame(frame);
    now = null;
    for (const name of SPOKEN) root.removeAttribute(name);
    root.setAttribute("aria-hidden", "true");
    lost();
  });

  /*
   * A drag turns the sky along the band, and it swings on for a moment. A tap brings the tapped place to the middle, the
   * arrow keys go in steps, Home goes back. Up and down stays free for scrolling. Where the frames come slowly it moves
   * with fewer stars; at rest they are all there.
   */
  let hand: { id: number; x: number; y: number; turn: number; time: number; far: boolean } | null = null;
  let speed = 0;
  let goal: number | null = null;
  let last = 0;
  let part = 1;
  const ask = (next: FrameRequestCallback) => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(next);
  };
  const rest = () => {
    goal = null;
    speed = 0;
    draw();
    tell();
  };
  function move(time: number) {
    const gap = time - last;
    const step = clamp(gap, 1, 50);
    last = time;
    if (gap > 34 && gap < 400) part = Math.max(0.12, part * 0.8);
    if (goal === null) {
      turn += speed * step;
      speed *= Math.exp(-step / 260);
    } else turn += (goal - turn) * (1 - Math.exp(-step / 170));
    const was = turn;
    draw(part);
    const free = turn === was;
    if (free && (goal === null ? Math.abs(speed) > 0.0008 : Math.abs(goal - turn) > 0.04)) ask(move);
    else {
      if (free) turn = goal ?? turn;
      ask(rest);
    }
  }
  const glide = () => {
    last = performance.now();
    ask(move);
  };
  const goTo = (x: number) => {
    goal = clamp(x, ...lie(width, height).reach);
    if (!still) return glide();
    turn = goal;
    ask(rest);
  };

  root.addEventListener("pointerdown", (e) => {
    if (e.button || hand || !now) return;
    cancelAnimationFrame(frame);
    speed = 0;
    goal = null;
    hand = { id: e.pointerId, x: e.clientX, y: e.clientY, turn, time: e.timeStamp, far: false };
    root.setPointerCapture(e.pointerId);
  });
  root.addEventListener("pointermove", (e) => {
    if (hand?.id !== e.pointerId) return;
    const x = e.clientX - hand.x;
    const y = e.clientY - hand.y;
    // A finger that goes up or down scrolls the page; the browser says so only after its first moves.
    if (!hand.far && (Math.hypot(x, y) < 5 || (e.pointerType === "touch" && Math.abs(y) > Math.abs(x)))) return;
    hand.far = true;
    root.dataset.held = "";
    const { band, degree } = lie(width, height, turn);
    const was = turn;
    turn = hand.turn - (x * band[0] + y * band[1]) / degree;
    speed = mix(speed, (turn - was) / Math.max(1, e.timeStamp - hand.time), 0.4);
    hand.time = e.timeStamp;
    ask(() => draw(part));
  });
  for (const name of ["pointerup", "pointercancel", "lostpointercapture"] as const) {
    root.addEventListener(name, (e) => {
      if (hand?.id !== e.pointerId) return;
      const { far, time } = hand;
      hand = null;
      delete root.dataset.held;
      if (name !== "pointerup") return ask(rest);
      if (!far) {
        const box = root.getBoundingClientRect();
        const { middle, band, degree } = lie(width, height, turn);
        goTo(((e.clientX - box.left - middle[0]) * band[0] + (e.clientY - box.top - middle[1]) * band[1]) / degree);
      } else if (still || e.timeStamp - time > 60) ask(rest);
      else glide();
    });
  }
  root.addEventListener("keydown", (e) => {
    const step = e.key === "ArrowLeft" ? -10 : e.key === "ArrowRight" ? 10 : 0;
    if (!now || (!step && e.key !== "Home")) return;
    e.preventDefault();
    goTo(step ? (goal ?? turn) + step : 0);
  });

  return {
    has: (theme) => theme in ready,
    async show(theme, image) {
      wanted = theme;
      const scene = await (ready[theme] ??= prepare(theme, image!));
      if (wanted !== theme || gl.isContextLost()) return false;
      now = scene;
      root.removeAttribute("aria-hidden");
      root.tabIndex = 0;
      root.setAttribute("role", "slider");
      root.setAttribute("aria-label", root.dataset.name ?? "");
      rest();
      return true;
    },
  };
}
