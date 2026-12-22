import type { ComponentChildren } from 'preact';
import { productPerSecond } from '../core/economy';
import { formatNumber } from '../core/format';
import type { GameState } from '../core/state';
import type { CardText, Status } from '../data/cards';
import type { Chassis } from '../data/chassis';
import { PRODUCTS, type Product } from '../data/products';
import { Icon } from './Icon';
import { ProductButton, StudyButton } from './ResearchButtons';

const BADGES: Record<Status, string> = {
  available: 'Available Now',
  development: 'In Development',
  moonshot: 'Moonshot',
};

type CardProps = {
  id: string;
  card: CardText & { icon: string };
  owned: boolean;
  /** Whether the science note can be read yet. */
  readable: boolean;
  lockedText: string;
  stats: [string, string][];
  action: ComponentChildren;
};

function Card({ id, card, owned, readable, lockedText, stats, action }: CardProps) {
  return (
    <article class="card" id={`card-${id}`} data-testid={`card-${id}`} tabIndex={-1}>
      <div class="card-head">
        <Icon name={card.icon} scale={2} locked={!owned} />
        <div>
          <h3>{card.name}</h3>
          {card.status && <span class={`badge badge-${card.status}`}>{BADGES[card.status]}</span>}
        </div>
      </div>
      <p class="one-liner">{card.oneLiner}</p>
      {readable ? <p class="nerd-note">{card.nerdNote}</p> : <p class="locked-note">{lockedText}</p>}
      <dl>
        {stats.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <div class="card-foot">
        {readable &&
          card.sources.map((url, i) => (
            <a key={url} href={url} target="_blank" rel="noopener noreferrer">
              Source {i + 1}
            </a>
          ))}
        {!card.verified && <small>Draft, not yet reviewed</small>}
        {action}
      </div>
    </article>
  );
}

export function ProductCard({ product, state }: { product: Product; state: GameState }) {
  const owned = state.products.includes(product.id);
  const moonshot = product.status === 'moonshot' || product.chassis === 'moonshot';
  const stats: [string, string][] = [
    [owned ? 'Earns' : 'Would earn', `$${formatNumber(productPerSecond(state, product.id))}/s`],
  ];
  if (product.realHost) stats.push(['Really made by', product.realHost]);
  return (
    <Card
      id={product.id}
      card={product}
      owned={owned}
      readable={owned || moonshot || state.revealed.includes(product.id)}
      lockedText="Unlock to read the science."
      stats={stats}
      action={<ProductButton product={product} state={state} />}
    />
  );
}

export function ChassisCard({ chassis, state }: { chassis: Chassis; state: GameState }) {
  const owned = state.chassis.includes(chassis.id);
  const products = PRODUCTS.filter((p) => p.chassis === chassis.id);
  const unlocked = products.filter((p) => state.products.includes(p.id)).length;
  return (
    <Card
      id={chassis.id}
      card={chassis}
      owned={owned}
      readable={owned || chassis.id === 'moonshot' || state.revealed.includes(chassis.id)}
      lockedText="Study it to read the science."
      stats={[['Products unlocked', `${unlocked} of ${products.length}`]]}
      action={<StudyButton chassis={chassis} state={state} />}
    />
  );
}
