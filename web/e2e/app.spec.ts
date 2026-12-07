import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

/** How far the page is wider than the screen (should be 0: no sideways scrolling). */
const overflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

const PAGES = [
  { path: './', heading: /Flip\. Clash\./ },
  { path: 'play', heading: 'Set up your match' },
  { path: 'stats', heading: 'No matches yet' },
  { path: 'rules', heading: 'The rules of War' },
  { path: 'story', heading: /From assignment/ },
];

for (const { path, heading } of PAGES) {
  test(`${path} opens directly and has no accessibility violations`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();
    // Let the entrance animations finish before checking colours and contrast.
    await page.waitForTimeout(1200);
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
      .analyze();
    expect(results.violations.map((v) => `${v.id}: ${v.nodes.length} × ${v.help}`)).toEqual([]);

    // Nothing may push the page wider than the screen (it would zoom out on phones).
    expect(await overflow(page)).toBeLessThanOrEqual(0);
  });
}

test('a Classic match with seed 7 plays the same game as the terminal version', async ({
  page,
}) => {
  await page.goto('play?seed=7&games=1&mode=classic&length=full');
  await page.getByRole('button', { name: /Deal the cards/ }).click();
  await page.getByRole('button', { name: /^Flip/ }).click();
  await expect(page.getByRole('img', { name: 'King of Clubs' })).toBeVisible();
  expect(await overflow(page)).toBeLessThanOrEqual(0);
  await page.getByRole('button', { name: /Skip to end/ }).click();

  await expect(page.getByRole('heading', { name: 'Victory' })).toBeVisible({ timeout: 10_000 });
  await expect(page.getByText('104', { exact: true })).toBeVisible();
  await expect(page.getByText('war-card --auto 1 --seed 7')).toBeVisible();
  expect(await overflow(page)).toBeLessThanOrEqual(0);

  await page.getByRole('link', { name: /Your stats/ }).click();
  await expect(page.getByText('1 of 1 match won')).toBeVisible();
});

test('works offline once it has loaded', async ({ page, context }) => {
  await page.goto('./');
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload(); // now the service worker controls the page
  await context.setOffline(true);

  await page.goto('rules');
  await expect(page.getByRole('heading', { name: 'The rules of War' })).toBeVisible();
  await page.getByRole('link', { name: 'New match' }).click();
  await expect(page.getByRole('heading', { name: 'Set up your match' })).toBeVisible();
});

test('Tactics fits on screen and accepts a card choice', async ({ page }) => {
  await page.goto('play?seed=3&games=1&mode=tactics&length=quick&difficulty=hard');
  await page.getByRole('button', { name: /Deal the cards/ }).click();
  const hand = page.getByRole('group', { name: 'Your hand' });
  await hand.getByRole('button').first().click();
  await expect(page.getByText(/Round 1 \/ 50/)).toBeVisible();
  expect(await overflow(page)).toBeLessThanOrEqual(0);
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
});
