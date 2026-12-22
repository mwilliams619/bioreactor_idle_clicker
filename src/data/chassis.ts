import { CARDS, type CardText } from './cards';

export type ChassisId =
  | 'yeast'
  | 'ecoli'
  | 'pputida'
  | 'stemcells'
  | 'aspergillus'
  | 'streptomyces'
  | 'cautoethanogenum'
  | 'moonshot';

type Economy = {
  id: ChassisId;
  /** Name used in the card sheet's organism column. */
  shortName: string;
  rpCost: number;
  /** Key in cards.ts, and the icon's file name. */
  icon: string;
  requires?: ChassisId;
  /** Not a real organism, so it needs no source. */
  gameConcept?: boolean;
};

export type Chassis = Economy & CardText;

const ECONOMY: Economy[] = [
  { id: 'yeast', shortName: 'Yeast', rpCost: 0, icon: 'org_yeast' },
  { id: 'ecoli', shortName: 'E. coli', rpCost: 330, icon: 'org_e_coli' },
  { id: 'pputida', shortName: 'Pseudomonas putida', rpCost: 41_000, icon: 'org_pseudomonas_putida' },
  { id: 'stemcells', shortName: 'Stem cells', rpCost: 430_000, icon: 'org_stem_cells', requires: 'ecoli' },
  { id: 'aspergillus', shortName: 'Aspergillus', rpCost: 1_300_000, icon: 'org_aspergillus' },
  {
    id: 'cautoethanogenum',
    shortName: 'C. autoethanogenum',
    rpCost: 2_500_000,
    icon: 'org_clostridium_autoethanogenum',
  },
  { id: 'streptomyces', shortName: 'Streptomyces', rpCost: 3_800_000, icon: 'org_streptomyces' },
  { id: 'moonshot', shortName: 'Moonshot', rpCost: 7_500_000, icon: 'org_moonshot_chassis', gameConcept: true },
];

export const CHASSIS: Chassis[] = ECONOMY.map((c) => ({ ...CARDS[c.icon]!, ...c }));

export const CHASSIS_BY_ID = new Map(CHASSIS.map((c) => [c.id, c]));
