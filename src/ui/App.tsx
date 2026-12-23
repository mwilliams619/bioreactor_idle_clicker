import { tutorialStep } from '../core/tutorial';
import { Away } from './Away';
import { BottomNav } from './BottomNav';
import { Bioreactor } from './Bioreactor';
import { FreezeDialog } from './Freeze';
import { Notebook } from './Notebook';
import { PetriDish } from './PetriDish';
import { Research } from './Research';
import { Scientists } from './Scientists';
import { game, tab } from './store';
import { TopBar } from './TopBar';
import { Tutorial } from './Tutorial';
import { UpgradeBar } from './UpgradeBar';

const PANELS = { upgrades: UpgradeBar, scientists: Scientists, research: Research };

export function App() {
  return (
    <div class="app" data-testid="app">
      <TopBar />
      <Tutorial />
      {tab.value === 'notebook' ? <Notebook /> : <Lab panel={PANELS[tab.value]} />}
      <BottomNav />
      <FreezeDialog />
      <Away />
    </div>
  );
}

function Lab({ panel: Panel }: { panel: () => preact.JSX.Element }) {
  const step = tutorialStep(game.value)?.id;
  return (
    <>
      <main class="stage">
        <Bioreactor hint={step === 'tapReactor'} />
        <PetriDish hint={step === 'tapPetri'} />
      </main>
      <Panel />
    </>
  );
}
