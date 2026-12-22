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

  for (const tab of ['scientists', 'research', 'notebook', 'upgrades']) {
    await page.getByTestId(`tab-${tab}`).tap();
    await expectBigTargets(page);
  }

  // Five taps earn Riboflavin; income then pays for the first upgrade.
  const upgrade = page.getByTestId('buy-bioreactor');
  await expect(upgrade).toBeDisabled();
  for (let i = 0; i < 5; i++) await page.getByTestId('bioreactor').tap();
  await page.getByTestId('tab-research').tap();
  await expect(page.getByTestId('product-riboflavin')).toContainText('In the tank');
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

test('the tutorial can be finished from a clean save, and resumes after a reload', async ({ page }) => {
  // Run the game clock 40 times faster, so earning 330 RP takes seconds.
  await page.addInitScript(() => {
    const realNow = Date.now.bind(Date);
    const start = realNow();
    Date.now = () => start + (realNow() - start) * 40;
  });
  await page.goto('/');
  const tutorial = page.getByTestId('tutorial');
  await expect(tutorial).toHaveAttribute('data-step', 'tapReactor');
  for (let i = 0; i < 5; i++) await page.getByTestId('bioreactor').tap();
  await expect(tutorial).toHaveAttribute('data-step', 'tapPetri');
  await page.getByTestId('petri-dish').tap();

  await page.reload();
  await expect(tutorial).toHaveAttribute('data-step', 'tapPetri');

  await page.getByTestId('tab-scientists').tap();
  const grad = page.getByTestId('buy-grad');
  for (let hired = 0; hired < 3; hired++) {
    await expect(grad).toBeEnabled({ timeout: 10_000 });
    await grad.tap();
  }
  // Five taps every 10 ms from inside the page; real taps through Playwright take far longer each.
  await page.evaluate(async () => {
    const dish = document.querySelector('[data-testid="petri-dish"]')!;
    const press = { bubbles: true, button: 0, clientX: 300, clientY: 400 };
    while (document.querySelector('[data-step="tapPetri"]')) {
      for (let i = 0; i < 5; i++) dish.dispatchEvent(new PointerEvent('pointerdown', press));
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
  });

  await expect(tutorial).toHaveAttribute('data-step', 'study');
  await tutorial.getByRole('button', { name: 'Research' }).tap();
  await page.getByTestId('study-ecoli').tap();
  await expect(tutorial).toHaveAttribute('data-step', 'done');
  await tutorial.getByRole('button', { name: 'Got it' }).tap();
  await expect(tutorial).toBeHidden();
  await page.reload();
  await expect(page.getByTestId('app')).toBeVisible();
  await expect(tutorial).toBeHidden();
});

test('the notebook shows every card with its icon', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('tutorial').getByRole('button', { name: 'Skip' }).tap();
  await page.getByTestId('tab-notebook').tap();

  const cards = page.locator('article.card:has(img)');
  const brokenIcons = () =>
    page.locator('article.card img').evaluateAll(async (images) => {
      await Promise.all(images.map((i) => (i as HTMLImageElement).decode().catch(() => {})));
      return images.filter((i) => (i as HTMLImageElement).naturalWidth !== 32).length;
    });
  await expect(cards).toHaveCount(8);
  expect(await brokenIcons()).toBe(0);
  await expect(page.getByTestId('card-yeast').locator('.nerd-note')).toBeVisible();
  await expect(page.getByTestId('card-ecoli').locator('.nerd-note')).toHaveCount(0);

  await page.getByTestId('page-products').tap();
  await expect(cards).toHaveCount(33);
  expect(await brokenIcons()).toBe(0);
  // Locked moonshots show their science note; other locked cards do not.
  await expect(page.getByTestId('card-xenobots').locator('.nerd-note')).toHaveCount(1);
  await expect(page.getByTestId('card-xenobots').locator('.badge')).toHaveText('Moonshot');
  await expect(page.getByTestId('card-insulin').locator('.nerd-note')).toHaveCount(0);
});
