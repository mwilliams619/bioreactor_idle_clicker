import { useEffect, useRef } from 'preact/hooks';
import { moneyPerTap } from '../core/economy';
import { formatNumber } from '../core/format';
import { PRODUCT_BY_ID } from '../data/products';
import { HEIGHT, startReactorCanvas, WIDTH, type ReactorCanvas } from './reactorCanvas';
import { dispatch, game } from './store';
import { floatText, tapProps } from './tap';

export function Bioreactor({ hint }: { hint: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const art = useRef<ReactorCanvas | null>(null);

  useEffect(() => {
    art.current = startReactorCanvas(
      canvas.current!,
      () => PRODUCT_BY_ID.get(game.peek().selectedProduct ?? '')?.color,
    );
    return () => art.current?.stop();
  }, []);

  const tap = tapProps((x, y) => {
    const earned = moneyPerTap(game.peek());
    if (!dispatch({ type: 'tapReactor', at: Date.now() })) return;
    art.current?.burst();
    floatText(`+$${formatNumber(earned)}`, x, y, 'money');
  });

  return (
    <button class={`tap-target bioreactor ${hint ? 'hint' : ''}`} data-testid="bioreactor" aria-label="Tap the bioreactor for money" {...tap}>
      <canvas ref={canvas} class="bioreactor-canvas" width={WIDTH} height={HEIGHT} />
      <span class="tap-label">+${formatNumber(moneyPerTap(game.value))} per tap</span>
    </button>
  );
}
