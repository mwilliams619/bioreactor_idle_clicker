import { STARTER_PRODUCT, STARTER_TAPS, TUTORIAL_CHASSIS } from '../data/balance';
import { CHASSIS_BY_ID } from '../data/chassis';
import type { TutorialStepId } from '../data/tutorial';
import { canStudyChassis } from './actions';
import type { GameState } from './state';

export type TutorialStep = { id: TutorialStepId; progress?: { have: number; need: number } };

/** The current step, worked out from the state so it always resumes in the right place. Null when over. */
export function tutorialStep(state: GameState): TutorialStep | null {
  if (state.tutorialDone) return null;
  if (state.chassis.includes(TUTORIAL_CHASSIS)) return { id: 'done' };
  if (!state.products.includes(STARTER_PRODUCT)) {
    return { id: 'tapReactor', progress: { have: state.starterTaps, need: STARTER_TAPS } };
  }
  if (canStudyChassis(state, TUTORIAL_CHASSIS)) return { id: 'study' };
  return {
    id: 'tapPetri',
    progress: { have: state.rp, need: CHASSIS_BY_ID.get(TUTORIAL_CHASSIS)!.rpCost },
  };
}
