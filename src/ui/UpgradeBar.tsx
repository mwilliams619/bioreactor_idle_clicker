import { microbesAtCap, quoteUpgrade } from '../core/economy';
import { UPGRADE_IDS, UPGRADES } from '../data/balance';
import { BuyAmountPicker, BuyButton } from './BuyControls';
import { SENSORS_NOTE } from '../data/tutorial';
import { SENSORS_NOTE_ID } from './Notebook';
import { buyAmount, dispatch, game, openCard } from './store';

export function UpgradeBar() {
  const s = game.value;
  return (
    <section class="panel" data-testid="upgrade-bar" aria-label="Upgrades">
      <BuyAmountPicker />
      <div class="buy-grid">
        {UPGRADE_IDS.map((id) => {
          const capped = id === 'microbes' && microbesAtCap(s);
          return (
            <div class="buy-cell" key={id}>
              <BuyButton
                id={id}
                name={UPGRADES[id].name}
                owned={`Lv ${s.levels[id]}`}
                effect={capped ? SENSORS_NOTE.short : UPGRADES[id].effect}
                quote={quoteUpgrade(s, id, buyAmount.value)}
                onBuy={(count) => dispatch({ type: 'buyUpgrade', id, count })}
              />
              {capped && (
                <button
                  class="why"
                  data-testid="sensors-why"
                  aria-label={`Why? ${SENSORS_NOTE.title}`}
                  onClick={() => openCard(SENSORS_NOTE_ID, 'chassis')}
                >
                  Why?
                </button>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
