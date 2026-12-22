import { expect, it } from 'vitest';
import { apply } from '../src/core/actions';
import { newGame } from '../src/core/state';
import { tutorialStep } from '../src/core/tutorial';

it('walks from the first tap to E. coli', () => {
  let s = newGame();
  expect(tutorialStep(s)).toEqual({ id: 'tapReactor', progress: { have: 0, need: 5 } });
  for (let i = 0; i < 5; i++) s = apply(s, { type: 'tapReactor', at: i });
  expect(tutorialStep(s)).toEqual({ id: 'tapPetri', progress: { have: 0, need: 330 } });
  s = { ...s, rp: 330 };
  expect(tutorialStep(s)).toEqual({ id: 'study' });
  s = apply(s, { type: 'studyChassis', id: 'ecoli' });
  expect(tutorialStep(s)).toEqual({ id: 'done' });
  s = apply(s, { type: 'endTutorial' });
  expect(tutorialStep(s)).toBeNull();
});

it('can be skipped at any step, and stays skipped', () => {
  const s = apply(newGame(), { type: 'endTutorial' });
  expect(tutorialStep(s)).toBeNull();
  expect(tutorialStep(apply(s, { type: 'tapReactor', at: 0 }))).toBeNull();
  expect(apply(s, { type: 'endTutorial' })).toBe(s);
});
