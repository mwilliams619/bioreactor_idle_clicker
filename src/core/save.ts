import { SCIENTIST_IDS, UPGRADE_IDS } from '../data/balance';
import { CHASSIS_BY_ID, type ChassisId } from '../data/chassis';
import { PRODUCT_BY_ID } from '../data/products';
import { applyOffline, type OfflineResult } from './offline';
import { newGame, type GameState } from './state';

/** 1: first release. 2: added the Tap power upgrade. */
export const SAVE_VERSION = 2;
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
  if (file.version !== 1 && file.version !== SAVE_VERSION) throw new Error(`unsupported save version ${file.version}`);
  const s = record(file.state);
  const levels = record(s.levels);
  if (file.version === 1) levels.taps = 1;
  const scientists = record(s.scientists);
  const fresh = newGame();
  for (const id of UPGRADE_IDS) fresh.levels[id] = integer(levels[id], 1);
  for (const id of SCIENTIST_IDS) fresh.scientists[id] = integer(scientists[id], 0);

  const products = strings(s.products);
  const chassis = strings(s.chassis);
  if (!products.every((id) => PRODUCT_BY_ID.has(id))) throw new Error('unknown product');
  if (!chassis.every((id) => CHASSIS_BY_ID.has(id as ChassisId))) throw new Error('unknown chassis');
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
    },
  };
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
