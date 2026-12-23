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

/** Start from a late-game save, last written `secondsAgo`. Later reloads keep their own save. */
async function seedSave(page: Page, secondsAgo: number) {
  await page.addInitScript((ago) => {
    if (localStorage.getItem('bioreactor.save')) return;
    const state = {
      money: 5e13, rp: 2e6, lifetimeMoney: 2e14, starterTaps: 5, tutorialDone: true, freezeSteps: 1,
      levels: { bioreactor: 90, sensors: 40, microbes: 70, taps: 30 },
      scientists: { grad: 40, postdoc: 20, pi: 5 },
      chassis: ['yeast', 'ecoli', 'aspergillus'],
      products: ['riboflavin', 'ethanol', 'insulin', 'citric-acid'],
      selectedProduct: 'citric-acid',
      revealed: ['yeast', 'ecoli', 'aspergillus', 'riboflavin', 'ethanol', 'insulin', 'citric-acid'],
    };
    localStorage.setItem('bioreactor.save', JSON.stringify({ version: 3, savedAt: Date.now() - ago * 1000, state }));
  }, secondsAgo);
}

test('freezing the strain keeps one product and the bonus', async ({ page }) => {
  await seedSave(page, 0);
  await page.goto('/');
  await page.getByTestId('tab-research').tap();
  await page.getByTestId('freeze').tap();
  const dialog = page.getByTestId('freeze-dialog');
  await expect(dialog).toContainText('+40% money and RP forever (+50% in total)');
  await expect(page.getByTestId('freeze-confirm')).toBeDisabled();

  await dialog.getByRole('button', { name: 'Cancel' }).tap();
  await expect(page.getByTestId('bonus')).toHaveText('Strain +10%');
  await expectBigTargets(page);

  await page.getByTestId('freeze').tap();
  await page.getByTestId('keep-insulin').tap();
  await page.getByTestId('freeze-confirm').tap();
  await expect(dialog).toBeHidden();
  await page.reload();
  await expect(page.getByTestId('bonus')).toHaveText('Strain +50%');
  await expect(page.getByTestId('buy-bioreactor')).toContainText('Lv 1');
  await page.getByTestId('tab-research').tap();
  await expect(page.getByTestId('product-insulin')).toContainText('In the tank');
  await expect(page.getByTestId('unlock-ethanol')).toBeVisible();
  await expect(page.getByTestId('study-aspergillus')).toBeVisible();
  await expect(page.getByTestId('freeze')).toHaveCount(0);
});

test('shows what was earned while away, and remembers mute', async ({ page }) => {
  await seedSave(page, 2 * 3600 + 10 * 60);
  await page.goto('/');
  const away = page.getByTestId('away');
  await expect(away).toContainText('2 h 10 min');
  await away.getByRole('button').tap();
  await expect(away).toBeHidden();

  const sound = page.getByTestId('mute');
  await expect(sound).toHaveAttribute('aria-pressed', 'true');
  await sound.tap();
  await page.reload();
  await expect(sound).toHaveAttribute('aria-pressed', 'false');
  await expect(away).toBeHidden();
});
