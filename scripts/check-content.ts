// Release gate for card content (PLAN.md section 6).
import { existsSync } from 'node:fs';
import type { CardText } from '../src/data/cards';
import { CHASSIS } from '../src/data/chassis';
import { PRODUCTS } from '../src/data/products';

const problems: string[] = [];

function check(card: CardText & { icon: string }, needsSource: boolean) {
  const report = (problem: string) => problems.push(`${card.name}: ${problem}`);
  if (needsSource && card.sources.length === 0) report('no source');
  if (!existsSync(`src/assets/icons/${card.icon}.png`)) report('no icon');
  if (!card.oneLiner) report('no one-liner');
  if (!card.nerdNote) report('no science note');
  if (card.oneLiner.length > 90) report('one-liner over 90 characters');
  if (card.nerdNote.length > 280) report('science note over 280 characters');
  if (!card.verified) report('not verified');
  else if (!card.reviewedOn) report('no review date');
}

for (const c of CHASSIS) check(c, !c.gameConcept);
for (const p of PRODUCTS) {
  check(p, true);
  if (!p.status) problems.push(`${p.name}: no status`);
}

if (problems.length > 0) {
  console.error(`check: ${problems.length} problem(s)\n  ` + problems.join('\n  '));
  process.exit(1);
}
console.log(`check: ${CHASSIS.length + PRODUCTS.length} cards OK.`);
