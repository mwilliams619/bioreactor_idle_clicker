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
  /** null until the design notes supply a status. */
  status: 'available' | 'development' | 'moonshot' | null;
  oneLiner: string; // 90 characters max
  nerdNote: string; // 280 characters max
  realHost?: string; // when the real organism differs from the game branch
  sources: string[];
  verified: boolean;
  reviewedOn?: string;
};

/** Card text is blank until drafted from docs/DESIGN.md. `npm run check` fails while any of it is missing. */
const DRAFT = {
  icon: '',
  status: null,
  oneLiner: '',
  nerdNote: '',
  sources: [],
  verified: false,
};

export const PRODUCTS: Product[] = [
  {
    ...DRAFT,
    id: 'riboflavin',
    name: 'Riboflavin',
    chassis: 'yeast',
    rpCost: 0,
    baseRate: 1,
    color: '#f2c230',
    realHost: 'Ashbya gossypii and Bacillus subtilis',
    sources: ['https://link.springer.com/doi/10.1007/s10295-016-1842-7'],
  },
  {
    ...DRAFT,
    id: 'ethanol',
    name: 'Ethanol',
    chassis: 'yeast',
    rpCost: 93,
    baseRate: 2,
    color: '#e8a33d',
  },
  {
    ...DRAFT,
    id: 'artemisinin',
    name: 'Artemisinin precursor',
    chassis: 'yeast',
    rpCost: 830,
    baseRate: 8,
    color: '#8fbf5a',
  },
  {
    ...DRAFT,
    id: 'lactic-acid',
    name: 'Lactic acid',
    chassis: 'ecoli',
    rpCost: 490,
    baseRate: 5,
    color: '#f0e6d2',
  },
  {
    ...DRAFT,
    id: 'propanediol',
    name: '1,3-Propanediol',
    chassis: 'ecoli',
    rpCost: 4_300,
    baseRate: 14,
    color: '#7cc4e8',
  },
  {
    ...DRAFT,
    id: 'insulin',
    name: 'Insulin',
    chassis: 'ecoli',
    rpCost: 10_000,
    baseRate: 25,
    color: '#5b8def',
  },
  {
    ...DRAFT,
    id: 'rhamnolipids',
    name: 'Rhamnolipids',
    chassis: 'pputida',
    rpCost: 84_000,
    baseRate: 50,
    color: '#58c9b9',
  },
  {
    ...DRAFT,
    id: 'muconic-acid',
    name: 'Muconic acid',
    chassis: 'pputida',
    rpCost: 84_000,
    baseRate: 90,
    color: '#d9d2f0',
  },
  {
    ...DRAFT,
    id: 'sophorolipids',
    name: 'Sophorolipids',
    chassis: 'pputida',
    rpCost: 430_000,
    baseRate: 150,
    color: '#f5d58a',
    realHost: 'Starmerella bombicola',
    sources: ['https://www.thechemicalengineer.com/news/evonik-commercialises-first-biosurfactants/'],
  },
  {
    ...DRAFT,
    id: 'ground-meat',
    name: 'Ground meat',
    chassis: 'stemcells',
    rpCost: 790_000,
    baseRate: 300,
    color: '#c8503c',
  },
  {
    ...DRAFT,
    id: 'sausage',
    name: 'Sausage',
    chassis: 'stemcells',
    rpCost: 790_000,
    baseRate: 500,
    color: '#b5452f',
  },
  {
    ...DRAFT,
    id: 'chicken-nuggets',
    name: 'Chicken nuggets',
    chassis: 'stemcells',
    rpCost: 1_100_000,
    baseRate: 900,
    color: '#d99a4e',
  },
  {
    ...DRAFT,
    id: 'steak',
    name: 'Steak',
    chassis: 'stemcells',
    rpCost: 8_200_000,
    baseRate: 100_000,
    color: '#a8323a',
  },
  {
    ...DRAFT,
    id: 'transplant-organs',
    name: 'Transplant organs',
    chassis: 'stemcells',
    rpCost: 36_000_000,
    baseRate: 2_500_000,
    color: '#e0607a',
  },
  {
    ...DRAFT,
    id: 'citric-acid',
    name: 'Citric acid',
    chassis: 'aspergillus',
    rpCost: 1_300_000,
    baseRate: 1_800,
    color: '#d7e84a',
  },
  {
    ...DRAFT,
    id: 'polyketide-antibiotic',
    name: 'Polyketide antibiotic',
    chassis: 'aspergillus',
    rpCost: 3_200_000,
    baseRate: 3_000,
    color: '#e07b39',
  },
  {
    ...DRAFT,
    id: 'ergothioneine',
    name: 'Ergothioneine',
    chassis: 'aspergillus',
    rpCost: 3_200_000,
    baseRate: 5_000,
    color: '#b08d6a',
  },
  {
    ...DRAFT,
    id: 'propargylglycine',
    name: 'L-Propargylglycine',
    chassis: 'streptomyces',
    rpCost: 3_800_000,
    baseRate: 10_000,
    color: '#9b7fd4',
  },
  {
    ...DRAFT,
    id: 'norleucine',
    name: 'Norleucine',
    chassis: 'streptomyces',
    rpCost: 4_400_000,
    baseRate: 17_000,
    color: '#6fa8a0',
    realHost: 'E. coli',
  },
  {
    ...DRAFT,
    id: 'fluorinated-amino-acid',
    name: 'Fluorinated amino acid',
    chassis: 'streptomyces',
    rpCost: 7_000_000,
    baseRate: 30_000,
    color: '#62e0c8',
  },
  {
    ...DRAFT,
    id: 'space-carotenoids',
    name: 'Space carotenoids',
    chassis: 'moonshot',
    rpCost: 7_500_000,
    baseRate: 60_000,
    color: '#ff7a2f',
  },
  {
    ...DRAFT,
    id: 'follistatin',
    name: 'Follistatin',
    chassis: 'moonshot',
    rpCost: 12_000_000,
    baseRate: 150_000,
    color: '#d65fb0',
  },
  {
    ...DRAFT,
    id: 'ai-phage',
    name: 'AI-designed phage',
    chassis: 'moonshot',
    rpCost: 12_000_000,
    baseRate: 250_000,
    color: '#4fd1ff',
  },
  {
    ...DRAFT,
    id: 'binder-protein',
    name: 'De novo binder protein',
    chassis: 'moonshot',
    rpCost: 16_000_000,
    baseRate: 400_000,
    color: '#a06bff',
  },
  {
    ...DRAFT,
    id: 'co2-acetone',
    name: 'CO₂-derived acetone',
    chassis: 'moonshot',
    rpCost: 20_000_000,
    baseRate: 700_000,
    color: '#a9c7d1',
  },
  {
    ...DRAFT,
    id: 'xenobots',
    name: 'Xenobots',
    chassis: 'moonshot',
    rpCost: 24_000_000,
    baseRate: 1_200_000,
    color: '#7ee07a',
  },
];

export const PRODUCT_BY_ID = new Map(PRODUCTS.map((p) => [p.id, p]));
