import { BottomNav } from './BottomNav';
import { Bioreactor } from './Bioreactor';
import { PetriDish } from './PetriDish';
import { Research } from './Research';
import { Scientists } from './Scientists';
import { tab } from './store';
import { TopBar } from './TopBar';
import { UpgradeBar } from './UpgradeBar';

const PANELS = { upgrades: UpgradeBar, scientists: Scientists, research: Research };

export function App() {
  const Panel = PANELS[tab.value];
  return (
    <div class="app" data-testid="app">
      <TopBar />
      <main class="stage">
        <Bioreactor />
        <PetriDish />
      </main>
      <Panel />
      <BottomNav />
    </div>
  );
}
