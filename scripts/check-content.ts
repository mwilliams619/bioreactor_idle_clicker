// Release gate for card content (PLAN.md section 6).
import { PRODUCTS } from '../src/data/products';

const problems: string[] = [];

for (const p of PRODUCTS) {
  if (p.sources.length === 0) problems.push(`${p.id}: no source`);
  if (!p.icon) problems.push(`${p.id}: no icon`);
  if (!p.reviewedOn) problems.push(`${p.id}: no review date`);
  if (!p.status) problems.push(`${p.id}: no status`);
  if (!p.oneLiner) problems.push(`${p.id}: no one-liner`);
  if (!p.nerdNote) problems.push(`${p.id}: no nerd note`);
  if (!p.verified) problems.push(`${p.id}: not verified`);
  if (p.oneLiner.length > 90) problems.push(`${p.id}: one-liner over 90 characters`);
  if (p.nerdNote.length > 280) problems.push(`${p.id}: nerd note over 280 characters`);
}

if (problems.length > 0) {
  console.error(`check: ${problems.length} problem(s)\n  ` + problems.join('\n  '));
  process.exit(1);
}
console.log(`check: ${PRODUCTS.length} product(s) OK.`);
