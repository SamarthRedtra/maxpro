import {test, expect} from './fixtures';
import {roadmapAreas} from '../../src/lib/roadmap-content';

for (const ar of [false, true]) {
  const locale = ar ? 'ar' : 'en';
  test(`${locale}: the home page leads to what works today and what comes next`, async ({page}) => {
    await page.goto(`/${locale}`);
    await page.getByRole('link', {name: ar ? 'شاهد ما يعمل اليوم' : 'See what works today'}).click();
    await expect(page).toHaveURL(new RegExp(`/${locale}/roadmap$`));
    const areas = page.locator('.mk-road-areas > li');
    await expect(areas).toHaveCount(roadmapAreas.length);
    for (const [i, area] of roadmapAreas.entries()) {
      await expect(areas.nth(i).getByRole('heading')).toHaveText(area.title[ar ? 1 : 0]);
      await expect(areas.nth(i).locator('.mk-road-status')).toHaveCount(area.items.length);
    }
    for (const width of [1440, 1024, 768, 375]) {
      await page.setViewportSize({width, height: 900});
      expect(await page.evaluate(() => document.documentElement.scrollWidth), `${width}`).toBeLessThanOrEqual(width);
    }
  });
}

test('the public plan holds no prices, dates or competitor names', () => {
  expect(JSON.stringify(roadmapAreas)).not.toMatch(/QAR|ر\.ق|20\d\d|month \d|Qatar Living|Property Finder|UAE|Saudi/i);
});
