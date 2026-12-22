// Plain chassis and product list. The Lab Notebook replaces it in Milestone 3.
import { canStudyChassis, canUnlockProduct } from '../core/actions';
import { productPerSecond } from '../core/economy';
import { formatCost, formatNumber } from '../core/format';
import type { GameState } from '../core/state';
import { STARTER_PRODUCT, STARTER_TAPS } from '../data/balance';
import { CHASSIS, CHASSIS_BY_ID, type Chassis } from '../data/chassis';
import { PRODUCTS, type Product } from '../data/products';
import { dispatch, game } from './store';

export function Research() {
  const s = game.value;
  return (
    <section class="panel" data-testid="research" aria-label="Research">
      {CHASSIS.map((chassis) => (
        <ChassisGroup key={chassis.id} chassis={chassis} state={s} />
      ))}
    </section>
  );
}

function ChassisGroup({ chassis, state }: { chassis: Chassis; state: GameState }) {
  const products = PRODUCTS.filter((p) => p.chassis === chassis.id);
  const studied = state.chassis.includes(chassis.id);
  const missing =
    chassis.requires && !state.chassis.includes(chassis.requires)
      ? CHASSIS_BY_ID.get(chassis.requires)
      : undefined;
  return (
    <div class="group">
      <div class="row row-chassis">
        <h2>{chassis.name}</h2>
        {studied ? (
          <small>Studied</small>
        ) : (
          <>
            <small>{missing ? `Needs ${missing.name}` : `${products.length} products`}</small>
            <button
              class="rp-button"
              data-testid={`study-${chassis.id}`}
              aria-label={`Study ${chassis.name}, ${formatCost(chassis.rpCost)} RP`}
              disabled={!canStudyChassis(state, chassis.id)}
              onClick={() => dispatch({ type: 'studyChassis', id: chassis.id })}
            >
              Study · {formatCost(chassis.rpCost)} RP
            </button>
          </>
        )}
      </div>
      {studied && products.map((p) => <ProductRow key={p.id} product={p} state={state} />)}
    </div>
  );
}

function ProductRow({ product, state }: { product: Product; state: GameState }) {
  const { id, name, color } = product;
  const rate = `$${formatNumber(productPerSecond(state, id))}/s`;
  const swatch = <i class="swatch" style={{ background: color }} aria-hidden="true" />;
  if (state.products.includes(id)) {
    const selected = state.selectedProduct === id;
    return (
      <button
        class="row row-owned"
        data-testid={`product-${id}`}
        aria-pressed={selected}
        onClick={() => dispatch({ type: 'selectProduct', id })}
      >
        {swatch}
        <span class="row-name">{name}</span>
        <small>{selected ? `In the tank · ${rate}` : rate}</small>
      </button>
    );
  }
  return (
    <div class="row" data-testid={`product-${id}`}>
      {swatch}
      <span class="row-name">
        {name}
        <small>+{rate}</small>
      </span>
      {id === STARTER_PRODUCT ? (
        <small>
          Tap the bioreactor: {state.starterTaps}/{STARTER_TAPS}
        </small>
      ) : (
        <button
          class="rp-button"
          data-testid={`unlock-${id}`}
          aria-label={`Unlock ${name}, ${formatCost(product.rpCost)} RP`}
          disabled={!canUnlockProduct(state, id)}
          onClick={() => dispatch({ type: 'unlockProduct', id })}
        >
          Unlock · {formatCost(product.rpCost)} RP
        </button>
      )}
    </div>
  );
}
