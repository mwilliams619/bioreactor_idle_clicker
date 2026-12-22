import type { ChassisId } from './chassis';

/** Card and balance data for one product. Shape from PLAN.md section 6. */
export type Product = {
  id: string;
  name: string;
  chassis: ChassisId;
  rpCost: number;
  baseRate: number;
  icon: string;
  color: string;
  status: 'available' | 'development' | 'moonshot';
  oneLiner: string; // 90 characters max
  nerdNote: string; // 280 characters max
  realHost?: string; // when the real organism differs from the game branch
  sources: string[];
  verified: boolean;
  reviewedOn?: string;
};

// Filled in from Milestone 1.
export const PRODUCTS: Product[] = [];
