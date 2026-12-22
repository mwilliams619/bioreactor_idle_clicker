// Study, unlock and select buttons, shared by the Research list and the Notebook cards.
import { canStudyChassis, canUnlockProduct } from '../core/actions';
import { formatCost } from '../core/format';
import type { GameState } from '../core/state';
import { STARTER_PRODUCT, STARTER_TAPS } from '../data/balance';
import { CHASSIS_BY_ID, type Chassis } from '../data/chassis';
import type { Product } from '../data/products';
import { dispatch } from './store';

export function StudyButton({ chassis, state }: { chassis: Chassis; state: GameState }) {
  if (state.chassis.includes(chassis.id)) return <small>Studied</small>;
  if (chassis.requires && !state.chassis.includes(chassis.requires)) {
    return <small>Needs {CHASSIS_BY_ID.get(chassis.requires)!.shortName}</small>;
  }
  const cost = formatCost(chassis.rpCost);
  return (
    <button
      class="rp-button"
      data-testid={`study-${chassis.id}`}
      aria-label={`Study ${chassis.name}, ${cost} RP`}
      disabled={!canStudyChassis(state, chassis.id)}
      onClick={() => dispatch({ type: 'studyChassis', id: chassis.id })}
    >
      Study · {cost} RP
    </button>
  );
}

export function ProductButton({ product, state }: { product: Product; state: GameState }) {
  const { id, name } = product;
  if (state.selectedProduct === id) return <small class="in-tank">In the tank</small>;
  if (state.products.includes(id)) {
    return (
      <button
        class="rp-button"
        data-testid={`select-${id}`}
        aria-label={`Put ${name} in the tank`}
        onClick={() => dispatch({ type: 'selectProduct', id })}
      >
        Put in tank
      </button>
    );
  }
  if (id === STARTER_PRODUCT) {
    return (
      <small>
        Tap the bioreactor: {state.starterTaps}/{STARTER_TAPS}
      </small>
    );
  }
  if (!state.chassis.includes(product.chassis)) {
    return <small>Study {CHASSIS_BY_ID.get(product.chassis)!.shortName} first</small>;
  }
  const cost = formatCost(product.rpCost);
  return (
    <button
      class="rp-button"
      data-testid={`unlock-${id}`}
      aria-label={`Unlock ${name}, ${cost} RP`}
      disabled={!canUnlockProduct(state, id)}
      onClick={() => dispatch({ type: 'unlockProduct', id })}
    >
      Unlock · {cost} RP
    </button>
  );
}
