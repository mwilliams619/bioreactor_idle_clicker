import { MICROBES_PER_SENSOR, OVER_CAP_WEIGHT } from './balance';

export type TutorialStepId = 'tapReactor' | 'tapPetri' | 'study' | 'done';

export const TUTORIAL_TEXT: Record<TutorialStepId, string> = {
  tapReactor: 'Tap the bioreactor to earn money.',
  tapPetri: 'Riboflavin now earns for you. Tap the petri dish for research points. Grad Students help.',
  study: 'You have enough research points to study E. coli.',
  done: 'E. coli studied! Unlock its products in Research, and read about them in the Notebook.',
};

/** Shown when Microbes outgrow Sensors. Describes the game rule only, so it needs no source. */
export const SENSORS_NOTE = {
  title: "You can't control what you can't measure",
  text:
    `Each Sensors level lets you control ${MICROBES_PER_SENSOR} Microbes levels. ` +
    `Microbes past that limit give only ${OVER_CAP_WEIGHT * 100}% of their effect until you raise Sensors.`,
  short: `Past Sensors limit: ${OVER_CAP_WEIGHT * 100}% effect`,
};
