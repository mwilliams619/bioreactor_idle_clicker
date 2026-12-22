import { moneyPerSecond, rpPerSecond } from '../core/economy';
import { formatNumber } from '../core/format';
import { game, notice } from './store';

export function TopBar() {
  const s = game.value;
  return (
    <header class="top-bar" data-testid="top-bar">
      <div class="stat stat-money">
        <strong data-testid="money">${formatNumber(s.money)}</strong>
        <small>${formatNumber(moneyPerSecond(s))}/s</small>
      </div>
      <div class="stat stat-rp">
        <strong data-testid="rp">{formatNumber(s.rp)} RP</strong>
        <small>{formatNumber(rpPerSecond(s))} RP/s</small>
      </div>
      {notice.value && (
        <button class="notice" onClick={() => (notice.value = null)}>
          {notice.value} <u>Dismiss</u>
        </button>
      )}
    </header>
  );
}
