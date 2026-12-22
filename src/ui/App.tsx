import { TopBar } from './TopBar';
import { Bioreactor } from './Bioreactor';
import { PetriDish } from './PetriDish';
import { UpgradeBar } from './UpgradeBar';
import { BottomNav } from './BottomNav';

export function App() {
  return (
    <div class="app" data-testid="app">
      <TopBar />
      <main class="stage">
        <Bioreactor />
        <PetriDish />
      </main>
      <UpgradeBar />
      <BottomNav />
    </div>
  );
}
