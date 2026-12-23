// Bioreactor art, drawn on a small canvas and scaled up with hard pixels.
import { reducedMotion } from './motion';

export const WIDTH = 100;
export const HEIGHT = 160;

const TANK = { x: 14, y: 30, w: 72, h: 116 };
const LIQUID_TOP = 52;
const FLOOR = TANK.y + TANK.h - 4;
const MAX_BUBBLES = 140;
const EMPTY_BROTH = '#5d8074';
const OUTLINE = '#101a22';

type Bubble = { x: number; y: number; size: number; speed: number; phase: number };

export type ReactorCanvas = { burst(): void; stop(): void };

export function startReactorCanvas(
  canvas: HTMLCanvasElement,
  getColor: () => string | undefined,
): ReactorCanvas {
  const ctx = canvas.getContext('2d')!;
  let bubbles: Bubble[] = [];
  let energy = 0; // 1 right after a tap, fading to 0
  let spin = 0;
  let last = performance.now();
  let frame = 0;

  const addBubble = (y: number) => {
    if (bubbles.length >= MAX_BUBBLES) return;
    bubbles.push({
      x: TANK.x + 8 + Math.random() * (TANK.w - 16),
      y,
      size: 1 + Math.floor(Math.random() * 4),
      speed: 22 + Math.random() * 30,
      phase: Math.random() * 6,
    });
  };

  const rect = (color: string, x: number, y: number, w: number, h: number) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };

  /** A steel part: dark outline, light top edge, shaded lower edge. */
  const steel = (x: number, y: number, w: number, h: number, body = '#8ba39f') => {
    rect(OUTLINE, x - 1, y - 1, w + 2, h + 2);
    rect(body, x, y, w, h);
    rect('#c9dbd6', x, y, w, 1);
    rect('#5b7274', x, y + h - 1, w, 1);
  };

  const draw = (now: number) => {
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    const still = reducedMotion();
    energy = still ? 0 : Math.max(0, energy - dt * 2.5);
    if (still) bubbles = [];
    else {
      spin += dt * (3 + energy * 22);
      if (Math.random() < dt * 7) addBubble(FLOOR);
    }

    ctx.clearRect(0, 0, WIDTH, HEIGHT);
    const right = TANK.x + TANK.w;
    const bottom = TANK.y + TANK.h;

    // Legs.
    steel(TANK.x + 6, bottom, 8, 11, '#6f8788');
    steel(right - 14, bottom, 8, 11, '#6f8788');

    // Glass and headspace, with cut corners at the base.
    rect(OUTLINE, TANK.x - 3, TANK.y, TANK.w + 6, TANK.h - 3);
    rect(OUTLINE, TANK.x, bottom - 4, TANK.w, 7);
    rect('#a9c4bd', TANK.x - 2, TANK.y, TANK.w + 4, TANK.h - 4);
    rect('#a9c4bd', TANK.x + 1, bottom - 4, TANK.w - 2, 6);
    rect('#0f1f1f', TANK.x, TANK.y, TANK.w, TANK.h - 4);
    rect('#0f1f1f', TANK.x + 3, bottom - 4, TANK.w - 6, 4);

    // Broth, with a foamy surface that sloshes after a tap.
    const surface = (x: number) =>
      still ? LIQUID_TOP : Math.round(LIQUID_TOP + Math.sin(x / 9 + now / 260) * (0.8 + energy * 3));
    const broth = getColor() ?? EMPTY_BROTH;
    for (let x = TANK.x; x < right; x += 2) {
      const top = surface(x);
      const inCorner = x < TANK.x + 3 || x >= right - 3;
      rect(broth, x, top, 2, bottom - top - (inCorner ? 4 : 0));
      rect('rgba(255, 255, 255, 0.55)', x, top, 2, 2);
      if (x % 6 === 0) rect('rgba(255, 255, 255, 0.35)', x, top + 2, 2, 1);
    }
    // Depth: darker towards the right wall and the base.
    rect('rgba(8, 20, 40, 0.14)', right - 22, LIQUID_TOP + 6, 22, bottom - LIQUID_TOP - 10);
    rect('rgba(8, 20, 40, 0.16)', right - 9, LIQUID_TOP + 6, 9, bottom - LIQUID_TOP - 10);
    rect('rgba(8, 20, 40, 0.14)', TANK.x + 3, bottom - 16, TANK.w - 6, 16);

    // Level marks.
    for (let y = 66; y < bottom - 12; y += 12) rect('rgba(255, 255, 255, 0.45)', right - 8, y, y % 24 === 18 ? 6 : 4, 1);

    // Probe on the left, stirrer in the middle, gas ring at the base.
    rect('#3a5055', 27, TANK.y, 3, 64);
    rect('#c9dbd6', 27, TANK.y, 1, 64);
    rect('#f0c863', 27, TANK.y + 64, 3, 5);
    rect('#33474a', 49, TANK.y, 3, 102);
    rect('#7d9791', 49, TANK.y, 1, 102);
    for (const [y, offset] of [[88, 0], [124, 0.8]] as const) {
      const half = Math.round(4 + Math.abs(Math.cos(spin + offset)) * 13);
      rect(OUTLINE, 50 - half - 1, y - 1, half * 2 + 3, 7);
      rect('#8ba39f', 50 - half, y, half * 2 + 1, 5);
      rect('#c9dbd6', 50 - half, y, half * 2 + 1, 1);
    }
    rect('#33474a', 34, FLOOR - 1, 33, 2);

    bubbles = bubbles.filter((b) => b.y > surface(b.x) + 1);
    for (const b of bubbles) {
      b.y -= b.speed * (1 + energy) * dt;
      const x = Math.round(b.x + Math.sin(now / 200 + b.phase) * 1.5);
      const y = Math.round(b.y);
      rect('rgba(255, 255, 255, 0.5)', x, y, b.size, b.size);
      if (b.size > 2) rect('rgba(255, 255, 255, 0.9)', x, y, 1, 1);
    }

    // Shine on the glass.
    rect('rgba(255, 255, 255, 0.3)', TANK.x + 4, TANK.y + 8, 3, TANK.h - 34);
    rect('rgba(255, 255, 255, 0.3)', TANK.x + 4, bottom - 22, 3, 6);

    // Ports, motor and head plate.
    steel(24, 16, 8, 12);
    steel(68, 16, 8, 12);
    rect('#d2604f', 24, 13, 8, 3);
    rect('#5b8def', 68, 13, 8, 3);
    steel(46, 20, 9, 8);
    steel(39, 4, 23, 17, '#5f7678');
    for (let y = 8; y < 18; y += 3) rect('#45595c', 42, y, 17, 1);
    steel(TANK.x - 5, TANK.y - 6, TANK.w + 10, 8);
    for (let x = TANK.x; x < right; x += 12) rect('#5b7274', x, TANK.y - 3, 2, 2);

    frame = requestAnimationFrame(draw);
  };
  frame = requestAnimationFrame(draw);

  return {
    burst() {
      if (reducedMotion()) return;
      energy = 1;
      for (let i = 0; i < 9; i++) addBubble(FLOOR - Math.random() * 40);
    },
    stop: () => cancelAnimationFrame(frame),
  };
}
