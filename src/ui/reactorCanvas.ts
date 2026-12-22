// Placeholder bioreactor art, drawn on a small canvas and scaled up with hard pixels.
export const WIDTH = 100;
export const HEIGHT = 160;

const TANK = { x: 14, y: 30, w: 72, h: 116 };
const LIQUID_TOP = 52;
const FLOOR = TANK.y + TANK.h - 4;
const MAX_BUBBLES = 140;
const EMPTY_BROTH = '#4a655d';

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

  const draw = (now: number) => {
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    energy = Math.max(0, energy - dt * 2.5);
    spin += dt * (3 + energy * 22);
    if (Math.random() < dt * 7) addBubble(FLOOR);

    ctx.clearRect(0, 0, WIDTH, HEIGHT);

    // Broth, with a surface that sloshes after a tap.
    const surface = (x: number) =>
      Math.round(LIQUID_TOP + Math.sin(x / 9 + now / 260) * (0.8 + energy * 3));
    ctx.fillStyle = '#0a1412';
    ctx.fillRect(TANK.x, TANK.y, TANK.w, TANK.h);
    ctx.fillStyle = getColor() ?? EMPTY_BROTH;
    for (let x = TANK.x; x < TANK.x + TANK.w; x += 2) {
      const top = surface(x);
      ctx.fillRect(x, top, 2, TANK.y + TANK.h - top);
    }
    ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
    ctx.fillRect(TANK.x + TANK.w - 16, LIQUID_TOP + 4, 16, TANK.y + TANK.h - LIQUID_TOP - 4);

    // Stirrer.
    ctx.fillStyle = '#33474a';
    ctx.fillRect(49, 24, 2, 108);
    for (const y of [92, 128]) {
      const half = Math.round(4 + Math.abs(Math.cos(spin)) * 13);
      ctx.fillRect(50 - half, y, half * 2, 5);
    }

    // Bubbles.
    bubbles = bubbles.filter((b) => b.y > surface(b.x) + 1);
    for (const b of bubbles) {
      b.y -= b.speed * (1 + energy) * dt;
      const x = Math.round(b.x + Math.sin(now / 200 + b.phase) * 1.5);
      const y = Math.round(b.y);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.fillRect(x, y, b.size, b.size);
      if (b.size > 2) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
        ctx.fillRect(x, y, 1, 1);
      }
    }

    // Glass, head plate, motor and feet.
    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.fillRect(TANK.x + 6, TANK.y + 8, 3, TANK.h - 26);
    ctx.strokeStyle = '#a9c4bd';
    ctx.lineWidth = 2;
    ctx.strokeRect(TANK.x, TANK.y, TANK.w, TANK.h);
    ctx.fillStyle = '#7d9791';
    ctx.fillRect(TANK.x - 4, TANK.y - 6, TANK.w + 8, 8);
    ctx.fillRect(22, 14, 6, 12);
    ctx.fillRect(72, 14, 6, 12);
    ctx.fillRect(TANK.x + 6, TANK.y + TANK.h, 8, 10);
    ctx.fillRect(TANK.x + TANK.w - 14, TANK.y + TANK.h, 8, 10);
    ctx.fillStyle = '#54696a';
    ctx.fillRect(40, 6, 20, 18);

    frame = requestAnimationFrame(draw);
  };
  frame = requestAnimationFrame(draw);

  return {
    burst() {
      energy = 1;
      for (let i = 0; i < 9; i++) addBubble(FLOOR - Math.random() * 40);
    },
    stop: () => cancelAnimationFrame(frame),
  };
}
