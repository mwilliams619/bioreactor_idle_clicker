import { moneyPerSecond, rpPerSecond } from '../core/economy';
import { formatNumber } from '../core/format';
import { freezeBonusPercent } from '../core/prestige';
import { muted, toggleMute } from './sound';
import { game, notice } from './store';

export function TopBar() {
  const s = game.value;
  const bonus = freezeBonusPercent(s);
  return (
    <header class="top-bar" data-testid="top-bar">
      <div class="stat stat-money">
        <strong data-testid="money">${formatNumber(s.money)}</strong>
        <small>${formatNumber(moneyPerSecond(s))}/s</small>
      </div>
      {bonus > 0 && (
        <small class="bonus" data-testid="bonus">
          Strain +{bonus}%
        </small>
      )}
      <div class="stat stat-rp">
        <strong data-testid="rp">{formatNumber(s.rp)} RP</strong>
        <small>{formatNumber(rpPerSecond(s))} RP/s</small>
      </div>
      <button class="mute" data-testid="mute" aria-label="Sound" aria-pressed={!muted.value} onClick={toggleMute}>
        <svg width="24" height="24" viewBox="0 0 12 12" shape-rendering="crispEdges" fill="currentColor" aria-hidden="true">
          <path d="M1 4h2v4H1zM3 3h1v6H3zM4 2h1v8H4zM5 1h1v10H5z" />
          {muted.value ? (
            <path d="M7 4h1v1H7zM8 5h1v1H8zM9 6h1v1H9zM10 7h1v1h-1zM10 4h1v1h-1zM9 5h1v1H9zM8 6h1v1H8zM7 7h1v1H7z" />
          ) : (
            <path d="M7 4h1v4H7zM9 3h1v6H9z" />
          )}
        </svg>
      </button>
      {notice.value && (
        <button class="notice" onClick={() => (notice.value = null)}>
          {notice.value} <u>Dismiss</u>
        </button>
      )}
    </header>
  );
}
