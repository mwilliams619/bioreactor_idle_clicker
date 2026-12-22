// Every economy constant (PLAN.md section 4). Unlock costs sit on the cards in chassis.ts and products.ts.

export type UpgradeId = 'bioreactor' | 'sensors' | 'microbes' | 'taps';
export type ScientistId = 'grad' | 'postdoc' | 'pi';

export const UPGRADES: Record<
  UpgradeId,
  { name: string; effect: string; base: number; growth: number }
> = {
  bioreactor: { name: 'Bioreactor', effect: 'More $ from everything', base: 15, growth: 1.22 },
  sensors: { name: 'Sensors', effect: '+5% $/s, room for 2 more Microbes', base: 100, growth: 1.35 },
  microbes: { name: 'Microbes', effect: '+8% $/s each', base: 50, growth: 1.28 },
  taps: { name: 'Tap power', effect: 'Taps earn more $ and RP', base: 200, growth: 2 },
};

export const SCIENTISTS: Record<
  ScientistId,
  { name: string; base: number; growth: number; rpPerSecond: number }
> = {
  grad: { name: 'Grad Student', base: 100, growth: 1.3, rpPerSecond: 0.2 },
  postdoc: { name: 'Postdoc', base: 100_000, growth: 1.35, rpPerSecond: 2 },
  pi: { name: 'PI', base: 100_000_000, growth: 1.4, rpPerSecond: 20 },
};

export const UPGRADE_IDS = Object.keys(UPGRADES) as UpgradeId[];
export const SCIENTIST_IDS = Object.keys(SCIENTISTS) as ScientistId[];

/** Bioreactor output doubles every this many levels. */
export const BIO_DOUBLING_LEVELS = 25;
export const SENSOR_BONUS = 0.05;
/** Microbes levels supported per Sensors level. */
export const MICROBES_PER_SENSOR = 2;
/** How much each Microbes level above the cap still counts. */
export const OVER_CAP_WEIGHT = 0.25;
export const MICROBE_MULTIPLIER = 1.08;

/** Share of $/s paid per tap at Tap power 1, and the share each further level adds. */
export const MONEY_TAP_RATE_SHARE = 0.02;
export const MONEY_TAP_SHARE_PER_LEVEL = 0.01;
export const RP_TAP_BASE = 0.5;
export const RP_TAP_RATE_SHARE = 0.05;
export const RP_TAP_SHARE_PER_LEVEL = 0.005;
export const MAX_TAPS_PER_SECOND = 15;

export const OFFLINE_CAP_SECONDS = 8 * 60 * 60;

export const STARTER_CHASSIS = 'yeast';
export const STARTER_PRODUCT = 'riboflavin';
/** Bioreactor taps that earn the starter product for free. */
export const STARTER_TAPS = 5;

/** Studying this ends the tutorial. */
export const TUTORIAL_CHASSIS = 'ecoli';

export const FREEZE_CHASSIS = 'aspergillus';
export const FREEZE_STEP = 0.1;
export const FREEZE_LOG_OFFSET = 10;
export const FREEZE_MIN_STEPS = 1;
