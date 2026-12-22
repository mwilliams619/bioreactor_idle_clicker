export type ChassisId =
  | 'yeast'
  | 'ecoli'
  | 'pputida'
  | 'stemcells'
  | 'aspergillus'
  | 'streptomyces'
  | 'moonshot';

export type Chassis = {
  id: ChassisId;
  name: string;
  rpCost: number;
  requires?: ChassisId;
};

export const CHASSIS: Chassis[] = [
  { id: 'yeast', name: 'Yeast', rpCost: 0 },
  { id: 'ecoli', name: 'E. coli', rpCost: 330 },
  { id: 'pputida', name: 'Pseudomonas putida', rpCost: 41_000 },
  { id: 'stemcells', name: 'Stem cells', rpCost: 430_000, requires: 'ecoli' },
  { id: 'aspergillus', name: 'Aspergillus', rpCost: 1_300_000 },
  { id: 'streptomyces', name: 'Streptomyces', rpCost: 3_800_000 },
  { id: 'moonshot', name: 'Moonshot chassis', rpCost: 7_500_000 },
];

export const CHASSIS_BY_ID = new Map(CHASSIS.map((c) => [c.id, c]));
