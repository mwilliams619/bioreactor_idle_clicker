import { quoteUpgrade } from '../core/economy';
import { UPGRADE_IDS, UPGRADES } from '../data/balance';
import { BuyAmountPicker, BuyButton } from './BuyControls';
import { buyAmount, dispatch, game } from './store';

export function UpgradeBar() {
  const s = game.value;
  return (
    <section class="panel" data-testid="upgrade-bar" aria-label="Upgrades">
      <BuyAmountPicker />
      <div class="buy-grid">
        {UPGRADE_IDS.map((id) => (
          <BuyButton
            key={id}
            id={id}
            name={UPGRADES[id].name}
            owned={`Lv ${s.levels[id]}`}
            effect={UPGRADES[id].effect}
            quote={quoteUpgrade(s, id, buyAmount.value)}
            onBuy={(count) => dispatch({ type: 'buyUpgrade', id, count })}
          />
        ))}
      </div>
    </section>
  );
}
