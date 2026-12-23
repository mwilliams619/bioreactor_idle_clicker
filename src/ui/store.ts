// Connects the pure game logic to the browser: clock, storage and the state signal.
import { signal } from '@preact/signals';
import { apply, type Action } from '../core/actions';
import type { BuyAmount } from '../core/economy';
import { applyOffline, type OfflineResult } from '../core/offline';
import { loadGame, saveGame, type SaveStorage } from '../core/save';
import { newGame, type GameState } from '../core/state';
import { playFor } from './sound';

const TICK_MS = 100;
const SAVE_MS = 10_000;
/** Shorter absences are paid without a summary. */
const AWAY_SECONDS = 5 * 60;

export const game = signal<GameState>(newGame());
export const buyAmount = signal<BuyAmount>(1);
export type Tab = 'upgrades' | 'scientists' | 'research' | 'notebook';
export const tab = signal<Tab>('upgrades');
export type NotebookTab = 'chassis' | 'products';
export const notebookTab = signal<NotebookTab>('chassis');
/** Card the Notebook should scroll to when it opens. */
export const focusCard = signal<string | null>(null);

export function openCard(id: string, page: NotebookTab) {
  notebookTab.value = page;
  focusCard.value = id;
  tab.value = 'notebook';
}

export const notice = signal<string | null>(null);

/** Income from the last long absence, until the player dismisses it. */
export const away = signal<OfflineResult | null>(null);

let storage: SaveStorage | null = null;
let lastTick = 0;
let lastSave = 0;

/** Returns whether the action changed anything. */
export function dispatch(action: Action): boolean {
  const before = game.peek();
  game.value = apply(before, action);
  const changed = game.peek() !== before;
  if (changed) playFor(action);
  return changed;
}

/** Pay income up to now. Long gaps (app in the background) get the offline cap. */
function advance(now: number) {
  const result = applyOffline(game.peek(), (now - lastTick) / 1000);
  game.value = result.state;
  lastTick = now;
  reportAway(result);
}

function reportAway(result: OfflineResult) {
  if (result.seconds >= AWAY_SECONDS && result.money + result.rp > 0) away.value = result;
}

export function saveNow() {
  const now = Date.now();
  advance(now);
  lastSave = now;
  if (!storage) return;
  try {
    saveGame(storage, game.peek(), now);
  } catch {
    notice.value = 'Could not save. This browser’s storage is full or blocked.';
  }
}

export function startGame() {
  lastTick = lastSave = Date.now();
  try {
    storage = window.localStorage;
    const loaded = loadGame(storage, lastTick);
    game.value = loaded.state;
    if (loaded.offline) reportAway(loaded.offline);
    if (loaded.status === 'corrupt') {
      notice.value = 'Your save could not be read, so a new game started. The old save was kept as a backup.';
    }
  } catch {
    storage = null;
    notice.value = 'Storage is blocked, so progress will not be saved.';
  }

  const frame = () => {
    const now = Date.now();
    // Also catches a clock that was moved backwards.
    if (Math.abs(now - lastTick) >= TICK_MS) advance(now);
    if (Math.abs(now - lastSave) >= SAVE_MS) saveNow();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);

  // Phones often kill a background page without warning, so save as soon as it is hidden.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') saveNow();
  });
  window.addEventListener('pagehide', saveNow);
}
