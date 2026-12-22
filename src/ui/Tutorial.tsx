import { formatNumber } from '../core/format';
import { tutorialStep } from '../core/tutorial';
import { TUTORIAL_TEXT } from '../data/tutorial';
import { dispatch, game, tab } from './store';

export function Tutorial() {
  const step = tutorialStep(game.value);
  if (!step) return null;
  const end = () => dispatch({ type: 'endTutorial' });
  return (
    <aside class="tutorial" data-testid="tutorial" data-step={step.id} aria-label="Tutorial">
      <p>
        <span role="status">{TUTORIAL_TEXT[step.id]}</span>
        {step.progress && (
          <b>
            {' '}
            {formatNumber(Math.floor(step.progress.have))}/{formatNumber(step.progress.need)}
          </b>
        )}
      </p>
      {step.id === 'study' && tab.value !== 'research' && (
        <button class="go" onClick={() => (tab.value = 'research')}>
          Research
        </button>
      )}
      {step.id === 'done' ? (
        <button class="go" onClick={end}>
          Got it
        </button>
      ) : (
        <button class="skip" onClick={end}>
          Skip
        </button>
      )}
    </aside>
  );
}
