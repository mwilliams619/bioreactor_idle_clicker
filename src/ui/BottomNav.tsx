import { hasAffordableResearch } from '../core/actions';
import { game, tab, type Tab } from './store';

const TABS: { id: Tab; label: string }[] = [
  { id: 'upgrades', label: 'Upgrades' },
  { id: 'scientists', label: 'Scientists' },
  { id: 'research', label: 'Research' },
  { id: 'notebook', label: 'Notebook' },
];

export function BottomNav() {
  const ready = hasAffordableResearch(game.value);
  return (
    <nav class="bottom-nav" data-testid="bottom-nav" aria-label="Main">
      {TABS.map(({ id, label }) => (
        <button
          key={id}
          data-testid={`tab-${id}`}
          aria-current={tab.value === id ? 'page' : undefined}
          onClick={() => (tab.value = id)}
        >
          {label}
          {id === 'research' && ready && <em>Ready</em>}
        </button>
      ))}
    </nav>
  );
}
