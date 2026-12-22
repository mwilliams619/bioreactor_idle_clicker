import { expect, test } from '@playwright/test';

test('shows the portrait layout at 390x844', async ({ page }) => {
  await page.goto('/');
  for (const id of ['top-bar', 'bioreactor', 'petri-dish', 'upgrade-bar', 'bottom-nav']) {
    await expect(page.getByTestId(id)).toBeVisible();
  }
  const box = await page.getByTestId('app').boundingBox();
  expect(box?.width).toBe(390);
  expect(box?.height).toBe(844);
  // Nothing scrolls: the layout fits the screen.
  const overflow = await page.evaluate(() => document.documentElement.scrollHeight > innerHeight);
  expect(overflow).toBe(false);
  await page.screenshot({ path: 'test-results/m0-layout.png' });
});
