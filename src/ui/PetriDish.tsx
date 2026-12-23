import { useEffect, useRef } from 'preact/hooks';
import { rpPerTap } from '../core/economy';
import { formatNumber } from '../core/format';
import { startDishCanvas, type DishCanvas } from './dishCanvas';
import { dispatch, game } from './store';
import { floatText, tapProps } from './tap';

export function PetriDish({ hint }: { hint: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const art = useRef<DishCanvas | null>(null);

  useEffect(() => {
    art.current = startDishCanvas(canvas.current!);
    return () => art.current?.stop();
  }, []);

  const tap = tapProps((x, y) => {
    const earned = rpPerTap(game.peek());
    if (!dispatch({ type: 'tapPetri', at: Date.now() })) return;
    art.current?.drop(x, y);
    floatText(`+${formatNumber(earned)} RP`, x, y, 'rp');
  });

  return (
    <button class={`tap-target petri-dish ${hint ? 'hint' : ''}`} data-testid="petri-dish" aria-label="Tap the petri dish for research points" {...tap}>
      <span class="dish" aria-hidden="true">
        <canvas ref={canvas} class="dish-canvas" />
      </span>
      <span class="tap-label">+{formatNumber(rpPerTap(game.value))} RP per tap</span>
    </button>
  );
}
