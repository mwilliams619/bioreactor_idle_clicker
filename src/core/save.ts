import { SCIENTIST_IDS, TUTORIAL_CHASSIS, UPGRADE_IDS } from '../data/balance';
import { CHASSIS_BY_ID, type ChassisId } from '../data/chassis';
import { PRODUCT_BY_ID } from '../data/products';
import { applyOffline, type OfflineResult } from './offline';
import { newGame, type GameState } from './state';

/**
 * 1: first release.
 * 2: added the Tap power upgrade.
 * 3: added the tutorial; new card sheet renamed three products and moved others to new organisms.
 */
export const SAVE_VERSION = 3;
export const SAVE_KEY = 'bioreactor.save';
export const BACKUP_KEY = 'bioreactor.save.backup';

/** The part of the browser's storage API that saving needs. */
export type SaveStorage = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
};

export type LoadResult = {
  status: 'new' | 'loaded' | 'corrupt';
  state: GameState;
  offline: OfflineResult | null;
};

export function serialize(state: GameState, nowMs: number): string {
  const { recentTaps: _, ...saved } = state;
  return JSON.stringify({ version: SAVE_VERSION, savedAt: nowMs, state: saved });
}

/** Reads this version and older ones. Throws if the text is not a valid save. */
export function deserialize(text: string): { state: GameState; savedAt: number } {
  const file = record(JSON.parse(text));
  const version = integer(file.version, 1);
  if (version > SAVE_VERSION) throw new Error(`unsupported save version ${version}`);
  const s = record(file.state);
  if (version < 2) record(s.levels).taps = 1;
  if (version < 3) migrateTo3(s);
  const levels = record(s.levels);
  const scientists = record(s.scientists);
  const fresh = newGame();
  for (const id of UPGRADE_IDS) fresh.levels[id] = integer(levels[id], 1);
  for (const id of SCIENTIST_IDS) fresh.scientists[id] = integer(scientists[id], 0);

  const products = strings(s.products);
  const chassis = strings(s.chassis);
  if (!products.every((id) => PRODUCT_BY_ID.has(id))) throw new Error('unknown product');
  if (!chassis.every((id) => CHASSIS_BY_ID.has(id as ChassisId))) throw new Error('unknown chassis');
  if (typeof s.tutorialDone !== 'boolean') throw new Error('expected true or false');
  const selected = s.selectedProduct;
  if (selected !== null && !products.includes(selected as string)) {
    throw new Error('selected product is not unlocked');
  }

  return {
    savedAt: amount(file.savedAt),
    state: {
      ...fresh,
      money: amount(s.money),
      rp: amount(s.rp),
      lifetimeMoney: amount(s.lifetimeMoney),
      starterTaps: integer(s.starterTaps, 0),
      chassis: chassis as ChassisId[],
      products,
      selectedProduct: selected as string | null,
      freezeSteps: integer(s.freezeSteps, 0),
      revealed: strings(s.revealed),
      tutorialDone: s.tutorialDone,
    },
  };
}

const RENAMED_IN_3: Record<string, string> = {
  'chicken-nuggets': 'cultivated-chicken',
  'polyketide-antibiotic': 'lovastatin',
  'co2-acetone': 'waste-gas-acetone',
};

function migrateTo3(s: Record<string, unknown>) {
  const rename = (id: string) => RENAMED_IN_3[id] ?? id;
  const products = strings(s.products).map(rename);
  const homes = products.flatMap((id) => PRODUCT_BY_ID.get(id)?.chassis ?? []);
  s.products = products;
  // An owned product always has its organism studied, even if it moved.
  const chassis = [...new Set([...strings(s.chassis), ...homes])];
  s.chassis = chassis;
  s.revealed = [...new Set([...strings(s.revealed).map(rename), ...chassis])];
  if (typeof s.selectedProduct === 'string') s.selectedProduct = rename(s.selectedProduct);
  s.tutorialDone = chassis.includes(TUTORIAL_CHASSIS) || s.freezeSteps !== 0;
}

export function saveGame(storage: SaveStorage, state: GameState, nowMs: number): void {
  storage.setItem(SAVE_KEY, serialize(state, nowMs));
}

/** Load and pay offline earnings. An unreadable save is copied to BACKUP_KEY and a new game starts. */
export function loadGame(storage: SaveStorage, nowMs: number): LoadResult {
  const text = storage.getItem(SAVE_KEY);
  if (text === null) return { status: 'new', state: newGame(), offline: null };
  try {
    const { state, savedAt } = deserialize(text);
    const offline = applyOffline(state, (nowMs - savedAt) / 1000);
    return { status: 'loaded', state: offline.state, offline };
  } catch {
    try {
      storage.setItem(BACKUP_KEY, text);
    } catch {
      // Storage is full: starting the game matters more than the backup.
    }
    return { status: 'corrupt', state: newGame(), offline: null };
  }
}

function record(value: unknown): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error('expected an object');
  }
  return value as Record<string, unknown>;
}

function amount(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    throw new Error('expected a non-negative number');
  }
  return value;
}

function integer(value: unknown, min: number): number {
  if (!Number.isInteger(value) || (value as number) < min) throw new Error('expected an integer');
  return value as number;
}

function strings(value: unknown): string[] {
  if (!Array.isArray(value) || !value.every((v) => typeof v === 'string')) {
    throw new Error('expected a list of strings');
  }
  return [...new Set(value as string[])];
}
