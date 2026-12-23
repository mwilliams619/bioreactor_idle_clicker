// Quick buying list under the tank. Tapping a name opens its Notebook card.
import { productPerSecond } from '../core/economy';
import { formatNumber } from '../core/format';
import type { GameState } from '../core/state';
import { CHASSIS, type Chassis } from '../data/chassis';
import { PRODUCTS, type Product } from '../data/products';
import { FreezeButton } from './Freeze';
import { Icon } from './Icon';
import { ProductButton, StudyButton } from './ResearchButtons';
import { game, openCard } from './store';

export function Research() {
  const s = game.value;
  return (
    <section class="panel" data-testid="research" aria-label="Research">
      <FreezeButton />
      {CHASSIS.map((chassis) => (
        <ChassisGroup key={chassis.id} chassis={chassis} state={s} />
      ))}
    </section>
  );
}

function ChassisGroup({ chassis, state }: { chassis: Chassis; state: GameState }) {
  const products = PRODUCTS.filter((p) => p.chassis === chassis.id);
  const studied = state.chassis.includes(chassis.id);
  return (
    <div class="group">
      <div class="row row-chassis">
        <button class="row-info" onClick={() => openCard(chassis.id, 'chassis')}>
          <Icon name={chassis.icon} locked={!studied} />
          <span class="row-name">
            <b>{chassis.shortName}</b>
            {!studied && <small>{products.length} products</small>}
          </span>
        </button>
        <StudyButton chassis={chassis} state={state} />
      </div>
      {studied && products.map((p) => <ProductRow key={p.id} product={p} state={state} />)}
    </div>
  );
}

function ProductRow({ product, state }: { product: Product; state: GameState }) {
  const owned = state.products.includes(product.id);
  return (
    <div class="row" data-testid={`product-${product.id}`}>
      <button class="row-info" onClick={() => openCard(product.id, 'products')}>
        <Icon name={product.icon} locked={!owned} />
        <span class="row-name">
          {product.name}
          <small>
            {owned ? '' : '+'}${formatNumber(productPerSecond(state, product.id))}/s
          </small>
        </span>
      </button>
      <ProductButton product={product} state={state} />
    </div>
  );
}
