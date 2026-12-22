// Game logic must stay pure TypeScript with no DOM or UI access (PLAN.md section 1).
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const FORBIDDEN = [
  /\bdocument\./,
  /\bwindow\./,
  /\blocalStorage\b/,
  /\bnavigator\./,
  /from ['"]preact/,
  /from ['"]@preact/,
  /from ['"]\.\.\/ui/,
];

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const path = join(dir, e.name);
    if (e.isDirectory()) return sourceFiles(path);
    return /\.tsx?$/.test(e.name) ? [path] : [];
  });
}

describe('core and data purity', () => {
  for (const dir of ['src/core', 'src/data']) {
    for (const file of sourceFiles(dir)) {
      it(`${file} has no DOM or UI access`, () => {
        const text = readFileSync(file, 'utf8');
        for (const pattern of FORBIDDEN) expect(text).not.toMatch(pattern);
      });
    }
  }

  it('finds the data files', () => {
    expect(sourceFiles('src/data').length).toBeGreaterThan(0);
  });
});
