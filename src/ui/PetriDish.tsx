import { rpPerTap } from '../core/economy';
import { formatNumber } from '../core/format';
import { dispatch, game } from './store';
import { floatText, tapProps } from './tap';

export function PetriDish({ hint }: { hint: boolean }) {
  const tap = tapProps((x, y) => {
    const earned = rpPerTap(game.peek());
    if (!dispatch({ type: 'tapPetri', at: Date.now() })) return;
    floatText(`+${formatNumber(earned)} RP`, x, y, 'rp');
  });

  return (
    <button class={`tap-target petri-dish ${hint ? 'hint' : ''}`} data-testid="petri-dish" aria-label="Tap the petri dish for research points" {...tap}>
      <span class="dish" aria-hidden="true">
        <i /><i /><i /><i /><i />
      </span>
      <span class="tap-label">+{formatNumber(rpPerTap(game.value))} RP per tap</span>
    </button>
  );
}
