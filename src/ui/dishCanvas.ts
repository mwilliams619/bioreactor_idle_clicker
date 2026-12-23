// Petri dish art: colonies that grow, split and shift colour, plus a pipette that visits when tapped.
// Purely decorative. Nothing here reads or changes the game state.
import { reducedMotion } from './motion';

const DISH = 72;
const WIDTH = DISH + 6; // spare room on the right, out to the screen edge, for the pipette
const CX = DISH / 2;
const RIM = 34;
const AGAR = 28;
const SIZE = AGAR * 2 + 1; // the colony layer, one pixel per cell

const IDLE_COLONIES = 8; // splitting stops here, so an idle plate stays sparse and taps stand out
const THIN_EVERY = 1.5; // once tapping stops, seconds between colonies dying back to the idle number
const MAX_COLONIES = 28; // tapping can fill the plate this far; then the oldest die back
const MAX_DROPS = 20;
const EDGE = 0.37; // field strength at a colony's edge
const REACH = 1.6; // how far past its edge a colony's field extends, which lets neighbours merge

const PIPETTE_HOVER = 9;
const PIPETTE_OUT = WIDTH - CX + 3; // tip position, from the dish centre, that is past the right edge
const DIAGONAL = Math.SQRT1_2; // the pipette leans 45 degrees, tip to the lower left
const PIPETTE_LINGER = 1.1; // seconds after the last tap
const DROP_MAX_WAIT = 0.16;
const DROP_FALL = 0.12;

const DROP_COLOR = '#c4e2ff';
const COLONY_COLORS = [
  [143, 199, 255],
  [111, 224, 200],
  [184, 233, 134],
  [247, 215, 116],
  [245, 159, 176],
  [195, 166, 255],
] as const;

type Rgb = readonly [number, number, number];
// Positions are relative to the centre of the dish.
type Colony = { x: number; y: number; r: number; max: number; hue: number; age: number; life: number; splitIn: number };
type Drop = { x: number; y: number; fromX: number; fromY: number; wait: number; fall: number };
type Ripple = { x: number; y: number; age: number };

export type DishCanvas = { drop(clientX: number, clientY: number): void; stop(): void };

const between = (low: number, high: number) => low + Math.random() * (high - low);

function newColony(x: number, y: number, hue: number): Colony {
  return { x, y, r: 0.8, max: between(3.5, 7), hue, age: 0, life: between(25, 50), splitIn: between(4, 10) };
}

function randomSpot(): [number, number] {
  const angle = Math.random() * Math.PI * 2;
  const distance = Math.sqrt(Math.random()) * (AGAR - 7);
  return [Math.cos(angle) * distance, Math.sin(angle) * distance];
}

function colonyColor(hue: number): Rgb {
  const n = COLONY_COLORS.length;
  const from = COLONY_COLORS[Math.floor(hue) % n]!;
  const to = COLONY_COLORS[(Math.floor(hue) + 1) % n]!;
  const t = hue % 1;
  return [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t, from[2] + (to[2] - from[2]) * t];
}

// Kept between visits, so the plate is as you left it when you come back from the notebook.
let colonies: Colony[] = Array.from({ length: 3 }, (_, i) => {
  const colony = newColony(...randomSpot(), i * 2.1);
  colony.r = colony.max * between(0.4, 0.9);
  return colony;
});

let thinIn = THIN_EVERY;

function updateColonies(dt: number, resting: boolean) {
  const born: Colony[] = [];
  let living = colonies.filter((c) => c.age < c.life).length;

  for (const c of colonies) {
    c.age += dt;
    c.hue += dt * 0.09;
    if (c.age >= c.life) {
      c.r -= dt * 1.6;
      continue;
    }
    c.r += (c.max - c.r) * Math.min(1, dt * 0.7);
    c.splitIn -= dt;
    if (c.splitIn <= 0 && c.r > c.max * 0.85) {
      c.splitIn = between(5, 11);
      if (living >= IDLE_COLONIES) continue;
      living++;
      // Both halves start on top of each other; the push below pulls them apart.
      const angle = Math.random() * Math.PI * 2;
      const half = newColony(c.x + Math.cos(angle) * 0.8, c.y + Math.sin(angle) * 0.8, c.hue + between(0.4, 1.2));
      c.r *= 0.78;
      half.r = c.r;
      born.push(half);
    }
  }
  colonies = colonies.filter((c) => c.r > 0.4).concat(born);
  if (colonies.length < 3) colonies.push(newColony(...randomSpot(), between(0, 6)));

  // The oldest make room when the plate is overfull.
  const crowd = colonies.filter((c) => c.age < c.life);
  crowd.slice(0, Math.max(0, crowd.length - MAX_COLONIES)).forEach((c) => (c.age = c.life));

  // After a burst of tapping, thin out one at a time, oldest first.
  thinIn = resting && crowd.length > IDLE_COLONIES ? thinIn - dt : THIN_EVERY;
  if (thinIn <= 0) {
    thinIn = THIN_EVERY;
    crowd[0]!.age = crowd[0]!.life;
  }

  for (let i = 0; i < colonies.length; i++) {
    const a = colonies[i]!;
    for (let j = i + 1; j < colonies.length; j++) {
      const b = colonies[j]!;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const distance = Math.hypot(dx, dy) || 0.01;
      const overlap = (a.r + b.r) * 1.1 - distance;
      if (overlap <= 0) continue;
      const push = (Math.min(overlap, 4) * dt * 0.6) / distance;
      a.x -= dx * push;
      a.y -= dy * push;
      b.x += dx * push;
      b.y += dy * push;
    }
  }
  for (const c of colonies) {
    const distance = Math.hypot(c.x, c.y);
    const limit = AGAR - 1 - c.r;
    if (distance > limit) {
      c.x *= limit / distance;
      c.y *= limit / distance;
    }
  }
}

export function startDishCanvas(canvas: HTMLCanvasElement): DishCanvas {
  const ctx = canvas.getContext('2d')!;
  const layer = document.createElement('canvas');
  layer.width = layer.height = SIZE;
  const layerCtx = layer.getContext('2d')!;
  const image = layerCtx.createImageData(SIZE, SIZE);
  const field = new Float32Array(SIZE * SIZE * 4); // strength, then colour weighted by strength

  let drops: Drop[] = [];
  let ripples: Ripple[] = [];
  const pipette = { x: 0, y: 0, away: true, toX: 0, toY: 0, sinceTap: Infinity, lift: 0, press: 0 };
  let height = DISH;
  let cy = height - RIM - 1;
  let last = performance.now();
  let frame = 0;

  // The canvas fills its column, so the pipette really does leave past the edge of the lab.
  const resize = () => {
    const { clientWidth, clientHeight } = canvas;
    if (!clientWidth) return;
    height = Math.max(DISH, Math.round((clientHeight / clientWidth) * WIDTH));
    canvas.width = WIDTH;
    canvas.height = height;
    cy = height - RIM - 1;
  };
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();

  const disc = (x: number, y: number, r: number, color: string) => {
    ctx.fillStyle = color;
    for (let row = -Math.floor(r); row <= r; row++) {
      const half = Math.round(Math.sqrt(r * r - row * row));
      ctx.fillRect(x - half, y + row, half * 2, 1);
    }
  };

  const drawColonies = () => {
    field.fill(0);
    for (const c of colonies) {
      const [red, green, blue] = colonyColor(c.hue);
      const reach = c.r * REACH;
      const x0 = Math.max(0, Math.floor(c.x + AGAR - reach));
      const x1 = Math.min(SIZE - 1, Math.ceil(c.x + AGAR + reach));
      const y0 = Math.max(0, Math.floor(c.y + AGAR - reach));
      const y1 = Math.min(SIZE - 1, Math.ceil(c.y + AGAR + reach));
      for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) {
          const near = 1 - ((x - AGAR - c.x) ** 2 + (y - AGAR - c.y) ** 2) / (reach * reach);
          if (near <= 0) continue;
          const strength = near * near;
          const i = (y * SIZE + x) * 4;
          field[i]! += strength;
          field[i + 1]! += red * strength;
          field[i + 2]! += green * strength;
          field[i + 3]! += blue * strength;
        }
      }
    }
    for (let i = 0; i < field.length; i += 4) {
      const strength = field[i]!;
      const inside = strength >= EDGE;
      image.data[i + 3] = inside ? 255 : 0;
      if (!inside) continue;
      // Dark rim, flat body, pale raised middle.
      const shade = strength < 0.52 ? 0.66 : strength < 0.84 ? 0.9 : 1.1;
      image.data[i] = (field[i + 1]! / strength) * shade;
      image.data[i + 1] = (field[i + 2]! / strength) * shade;
      image.data[i + 2] = (field[i + 3]! / strength) * shade;
    }
    layerCtx.putImageData(image, 0, 0);
    ctx.drawImage(layer, CX - AGAR, cy - AGAR);
  };

  const drawPipette = () => {
    if (pipette.away) return;
    const tipX = Math.round(CX + pipette.x);
    const tipY = Math.round(pipette.y);
    // Fills a box given in the pipette's own upright frame (across from its middle, up from its tip),
    // leaning it pixel by pixel. Rotating the canvas instead would blur the edges.
    const part = (color: string, left: number, bottom: number, w: number, h: number) => {
      ctx.fillStyle = color;
      const x0 = Math.floor((left + bottom) * DIAGONAL);
      const x1 = Math.ceil((left + w + bottom + h) * DIAGONAL);
      const y0 = Math.floor((left - bottom - h) * DIAGONAL);
      const y1 = Math.ceil((left + w - bottom) * DIAGONAL);
      for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) {
          const across = (x + y) * DIAGONAL;
          const up = (x - y) * DIAGONAL;
          if (across < left || across >= left + w || up < bottom || up >= bottom + h) continue;
          ctx.fillRect(tipX + x, tipY + y, 1, 1);
        }
      }
    };
    // Disposable tip, with the liquid showing through.
    part('#dcebe7', -1, 0, 2, 5);
    part('#dcebe7', -2, 5, 4, 7);
    part('#8fc7ff', -1, 2, 2, 8);
    // Shaft, body and thumb button.
    part('#7d9791', -2, 12, 4, 7);
    part('#a9c4bd', -2, 12, 1.5, 7);
    part('#e6f2ee', -5, 19, 10, 22);
    part('#a9c4bd', 2, 19, 3, 22);
    part('#1f4568', -3, 24, 5, 9);
    part('#8fc7ff', -2, 27, 3, 3);
    part('#7d9791', 5, 36, 4, 3);
    const stem = 6 - pipette.press * 4;
    part('#7d9791', -1, 41, 2, stem);
    part('#5fd3a0', -3, 41 + stem, 6, 3);
  };

  const updatePipette = (dt: number) => {
    pipette.sinceTap += dt;
    pipette.press = Math.max(0, pipette.press - dt * 7);
    if (pipette.sinceTap < PIPETTE_LINGER || drops.length > 0) {
      pipette.lift = 0;
      const ease = 1 - Math.exp(-dt * 26);
      pipette.x += (pipette.toX - pipette.x) * ease;
      pipette.y += (cy + pipette.toY - PIPETTE_HOVER - pipette.y) * ease;
    } else if (!pipette.away) {
      // Pull back along its own length.
      pipette.lift += dt * 300;
      pipette.x += pipette.lift * dt;
      pipette.y -= pipette.lift * dt;
      pipette.away = pipette.x > PIPETTE_OUT;
    }
  };

  const updateDrops = (dt: number) => {
    for (const d of drops) {
      if (d.fall === 0) {
        d.wait += dt;
        const above = Math.hypot(pipette.x - d.x, pipette.y - (cy + d.y - PIPETTE_HOVER));
        if (above > 5 && d.wait < DROP_MAX_WAIT) continue;
        d.fromX = pipette.x;
        d.fromY = pipette.y - cy;
        pipette.press = 1;
      }
      d.fall += dt / DROP_FALL;
      if (d.fall < 1) continue;
      ripples.push({ x: d.x, y: d.y, age: 0 });
      colonies.push(newColony(d.x, d.y, between(0, COLONY_COLORS.length)));
    }
    drops = drops.filter((d) => d.fall < 1);
    for (const r of ripples) r.age += dt / 0.4;
    ripples = ripples.filter((r) => r.age < 1);
  };

  const draw = (now: number) => {
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    updatePipette(dt);
    updateDrops(dt);
    updateColonies(dt, pipette.sinceTap > PIPETTE_LINGER);

    ctx.clearRect(0, 0, WIDTH, height);
    disc(CX, cy, RIM, '#a9c4bd');
    disc(CX, cy, RIM - 2, '#1c313a');
    disc(CX, cy, AGAR + 1, '#28434f');
    drawColonies();

    for (const r of ripples) {
      ctx.fillStyle = `rgba(196, 226, 255, ${0.9 * (1 - r.age)})`;
      const radius = 1.5 + r.age * 6;
      for (let i = 0; i < 20; i++) {
        const angle = (i / 20) * Math.PI * 2;
        const x = r.x + Math.cos(angle) * radius;
        const y = r.y + Math.sin(angle) * radius;
        if (Math.hypot(x, y) < AGAR) ctx.fillRect(Math.round(CX + x), Math.round(cy + y), 1, 1);
      }
    }

    // Light on the glass.
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    for (let angle = 3.5; angle < 4.4; angle += 0.03) {
      ctx.fillRect(Math.round(CX + Math.cos(angle) * 30.5), Math.round(cy + Math.sin(angle) * 30.5), 1, 1);
    }

    ctx.fillStyle = DROP_COLOR;
    for (const d of drops) {
      if (d.fall === 0) continue;
      const x = Math.round(CX + d.fromX + (d.x - d.fromX) * d.fall);
      const y = Math.round(cy + d.fromY + (d.y - d.fromY) * d.fall * d.fall);
      ctx.fillRect(x - 1, y - 1, 3, 3);
      ctx.fillRect(x, y - 2, 1, 1);
    }
    drawPipette();
    frame = requestAnimationFrame(draw);
  };
  frame = requestAnimationFrame(draw);

  return {
    drop(clientX, clientY) {
      const box = canvas.getBoundingClientRect();
      let x = ((clientX - box.x) / box.width) * WIDTH - CX + between(-1.5, 1.5);
      let y = ((clientY - box.y) / box.height) * height - cy + between(-1.5, 1.5);
      // Presses beside the dish, and keyboard presses, land somewhere on the agar.
      if (Math.hypot(x, y) > AGAR - 3) [x, y] = randomSpot();
      if (reducedMotion()) {
        // The colony simply appears: no pipette, falling drop or ripple.
        colonies.push(newColony(x, y, between(0, COLONY_COLORS.length)));
        return;
      }
      if (pipette.away) {
        pipette.away = false;
        pipette.x = PIPETTE_OUT;
        pipette.y = cy + y - PIPETTE_HOVER - (PIPETTE_OUT - x);
      }
      pipette.toX = x;
      pipette.toY = y;
      pipette.sinceTap = 0;
      if (drops.length < MAX_DROPS) drops.push({ x, y, fromX: 0, fromY: 0, wait: 0, fall: 0 });
    },
    stop() {
      cancelAnimationFrame(frame);
      observer.disconnect();
    },
  };
}
