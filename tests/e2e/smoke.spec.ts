import { expect, test, type Page } from '@playwright/test';

/** Every enabled or disabled button on screen is at least 44×44. */
async function expectBigTargets(page: Page) {
  const small = await page.evaluate(() =>
    [...document.querySelectorAll('button')]
      .map((b) => ({ text: b.textContent, box: b.getBoundingClientRect() }))
      .filter(({ box }) => box.width < 44 || box.height < 44)
      .map(({ text }) => text),
  );
  expect(small).toEqual([]);
}

test('a new player can tap, buy, unlock and come back later', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');

  const box = await page.getByTestId('app').boundingBox();
  expect(box).toMatchObject({ width: 390, height: 844 });
  const overflow = await page.evaluate(
    () => document.documentElement.scrollHeight > innerHeight || document.documentElement.scrollWidth > innerWidth,
  );
  expect(overflow).toBe(false);

  for (const tab of ['scientists', 'research', 'upgrades']) {
    await page.getByTestId(`tab-${tab}`).tap();
    await expectBigTargets(page);
  }

  // Five taps earn Riboflavin; income then pays for the first upgrade.
  const upgrade = page.getByTestId('buy-bioreactor');
  await expect(upgrade).toBeDisabled();
  for (let i = 0; i < 5; i++) await page.getByTestId('bioreactor').tap();
  await page.getByTestId('tab-research').tap();
  await expect(page.getByTestId('product-riboflavin')).toHaveAttribute('aria-pressed', 'true');
  await page.getByTestId('tab-upgrades').tap();
  for (let i = 0; i < 10; i++) {
    await page.getByTestId('bioreactor').tap();
    await page.waitForTimeout(70);
  }
  await upgrade.tap();
  await expect(upgrade).toContainText('Lv 2');

  await page.getByTestId('petri-dish').tap();
  await expect(page.getByTestId('rp')).toHaveText('0.5 RP');

  await page.reload();
  await expect(page.getByTestId('buy-bioreactor')).toContainText('Lv 2');
  await expect(page.getByTestId('rp')).toHaveText('0.5 RP');
  expect(errors).toEqual([]);
});
