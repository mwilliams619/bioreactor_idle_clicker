import { quoteHire } from '../core/economy';
import { SCIENTIST_IDS, SCIENTISTS } from '../data/balance';
import { BuyAmountPicker, BuyButton } from './BuyControls';
import { buyAmount, dispatch, game } from './store';

export function Scientists() {
  const s = game.value;
  return (
    <section class="panel" data-testid="scientists" aria-label="Scientists">
      <BuyAmountPicker />
      {SCIENTIST_IDS.map((id) => (
        <BuyButton
          key={id}
          id={id}
          name={SCIENTISTS[id].name}
          owned={`${s.scientists[id]} hired`}
          effect={`${SCIENTISTS[id].rpPerSecond} RP/s each`}
          quote={quoteHire(s, id, buyAmount.value)}
          onBuy={(count) => dispatch({ type: 'hire', id, count })}
        />
      ))}
    </section>
  );
}
