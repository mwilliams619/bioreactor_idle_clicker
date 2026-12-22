import type { BuyAmount, Quote } from '../core/economy';
import { formatCost } from '../core/format';
import { buyAmount } from './store';

const AMOUNTS: { value: BuyAmount; label: string }[] = [
  { value: 1, label: '×1' },
  { value: 10, label: '×10' },
  { value: 'max', label: 'Max' },
];

export function BuyAmountPicker() {
  return (
    <div class="amounts" role="group" aria-label="Buy amount">
      {AMOUNTS.map(({ value, label }) => (
        <button key={label} aria-pressed={buyAmount.value === value} onClick={() => (buyAmount.value = value)}>
          {label}
        </button>
      ))}
    </div>
  );
}

type Props = {
  id: string;
  name: string;
  owned: string;
  effect: string;
  quote: Quote;
  onBuy: (count: number) => void;
};

export function BuyButton({ id, name, owned, effect, quote, onBuy }: Props) {
  return (
    <button class="buy" data-testid={`buy-${id}`} disabled={!quote.affordable} onClick={() => onBuy(quote.count)}>
      <span class="buy-title">
        <b>{name}</b> <span>{owned}</span>
      </span>
      <small>{effect}</small>
      <span class="price">
        {quote.count > 1 && <span class="count">+{quote.count}</span>} ${formatCost(quote.cost)}
      </span>
    </button>
  );
}
