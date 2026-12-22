import {
  MAX_TAPS_PER_SECOND,
  STARTER_PRODUCT,
  STARTER_TAPS,
  type ScientistId,
  type UpgradeId,
} from '../data/balance';
import { CHASSIS_BY_ID, type ChassisId } from '../data/chassis';
import { PRODUCT_BY_ID } from '../data/products';
import { hireCost, moneyPerTap, rpPerTap, upgradeCost } from './economy';
import { freeze } from './prestige';
import type { GameState } from './state';
import { earnMoney } from './tick';

export type Action =
  /** `at` is the tap time in milliseconds, used only for the tap limit. */
  | { type: 'tapReactor'; at: number }
  | { type: 'tapPetri'; at: number }
  | { type: 'buyUpgrade'; id: UpgradeId }
  | { type: 'hire'; id: ScientistId }
  | { type: 'studyChassis'; id: ChassisId }
  | { type: 'unlockProduct'; id: string }
  | { type: 'selectProduct'; id: string }
  | { type: 'freeze'; keepProduct: string };

export function canStudyChassis(state: GameState, id: ChassisId): boolean {
  const chassis = CHASSIS_BY_ID.get(id);
  if (!chassis || state.chassis.includes(id)) return false;
  if (chassis.requires && !state.chassis.includes(chassis.requires)) return false;
  return state.rp >= chassis.rpCost;
}

export function canUnlockProduct(state: GameState, id: string): boolean {
  const product = PRODUCT_BY_ID.get(id);
  if (!product || state.products.includes(id)) return false;
  // The starter product is earned by tapping, never bought.
  if (id === STARTER_PRODUCT) return false;
  return state.chassis.includes(product.chassis) && state.rp >= product.rpCost;
}

function reveal(revealed: string[], id: string): string[] {
  return revealed.includes(id) ? revealed : [...revealed, id];
}

function addProduct(state: GameState, id: string): GameState {
  return {
    ...state,
    products: [...state.products, id],
    selectedProduct: state.selectedProduct ?? id,
    revealed: reveal(state.revealed, id),
  };
}

/** Records the tap, or returns null when it is over the limit. Both tap targets share the limit. */
function acceptTap(state: GameState, at: number): GameState | null {
  const recent = state.recentTaps.filter((t) => t > at - 1000 && t <= at);
  if (recent.length >= MAX_TAPS_PER_SECOND) return null;
  return { ...state, recentTaps: [...recent, at] };
}

/** Apply a player action. An action that is not allowed returns the same state object. */
export function apply(state: GameState, action: Action): GameState {
  switch (action.type) {
    case 'tapReactor': {
      const tapped = acceptTap(state, action.at);
      if (!tapped) return state;
      const earned = earnMoney(tapped, moneyPerTap(state));
      if (state.starterTaps >= STARTER_TAPS) return earned;
      const counted = { ...earned, starterTaps: state.starterTaps + 1 };
      return counted.starterTaps >= STARTER_TAPS && !state.products.includes(STARTER_PRODUCT)
        ? addProduct(counted, STARTER_PRODUCT)
        : counted;
    }
    case 'tapPetri': {
      const tapped = acceptTap(state, action.at);
      return tapped ? { ...tapped, rp: state.rp + rpPerTap(state) } : state;
    }
    case 'buyUpgrade': {
      const cost = upgradeCost(state, action.id);
      if (state.money < cost) return state;
      return {
        ...state,
        money: state.money - cost,
        levels: { ...state.levels, [action.id]: state.levels[action.id] + 1 },
      };
    }
    case 'hire': {
      const cost = hireCost(state, action.id);
      if (state.money < cost) return state;
      return {
        ...state,
        money: state.money - cost,
        scientists: { ...state.scientists, [action.id]: state.scientists[action.id] + 1 },
      };
    }
    case 'studyChassis': {
      if (!canStudyChassis(state, action.id)) return state;
      return {
        ...state,
        rp: state.rp - CHASSIS_BY_ID.get(action.id)!.rpCost,
        chassis: [...state.chassis, action.id],
        revealed: reveal(state.revealed, action.id),
      };
    }
    case 'unlockProduct': {
      if (!canUnlockProduct(state, action.id)) return state;
      const paid = { ...state, rp: state.rp - PRODUCT_BY_ID.get(action.id)!.rpCost };
      return addProduct(paid, action.id);
    }
    case 'selectProduct':
      return state.products.includes(action.id)
        ? { ...state, selectedProduct: action.id }
        : state;
    case 'freeze':
      return freeze(state, action.keepProduct);
  }
}
