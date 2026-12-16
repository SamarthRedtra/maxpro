/** Plans and prices from the server, and the WhatsApp number (GEM-01, GEM-16). Needs a live Frappe site (MAXPRO_LIVE=1). */
import {randomInt} from 'node:crypto';
import {expect, test} from '@playwright/test';

test.skip(!process.env.MAXPRO_LIVE, 'Needs a live Frappe site (MAXPRO_LIVE=1).');
const CODE = process.env.MAXPRO_TEST_CODE ?? '123456';
const WHATSAPP = process.env.MAXPRO_WHATSAPP ?? '97466162278';
type Plan = {id: string; label: string; audience: string; monthlyQar: number; priceFrom: boolean; selfService: boolean};

test('the pricing page shows exactly the plans and prices staff set', async ({page}) => {
  const plans: Plan[] = (await (await page.request.get('/frappe/api/method/aqarpro.api.public.list_plans')).json()).message;
  expect(plans.length).toBeGreaterThan(1);
  for (const locale of ['en', 'ar']) {
    await page.goto(`/${locale}/pricing`);
    await expect(page.locator('.mk-live-plan')).toHaveCount(plans.length);
    for (const plan of plans) {
      const card = page.locator(`[data-plan="${plan.id}"]`), amount = plan.monthlyQar.toLocaleString('en-US');
      await expect(card.locator('.mk-plan-price bdi')).toHaveText(locale === 'ar'
        ? `${plan.priceFrom ? 'من ' : ''}${amount} ر.ق` : `${plan.priceFrom ? 'from ' : ''}QAR ${amount}`);
      await expect(card.locator('a[href*="/register"]')).toHaveCount(plan.selfService ? 1 : 0);
    }
    await expect(page.locator('main')).not.toContainText(/725|1,800|preview/i);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  }
});

test('every WhatsApp button opens the AqarPro number', async ({page}) => {
  for (const path of ['/en/sign-in', '/ar/sign-in', '/en/pricing', '/en/contact', '/ar/contact']) {
    await page.goto(path);
    const links = page.locator('a[href*="wa.me"]');
    await expect(links.first()).toBeVisible();
    for (const href of await links.evaluateAll(all => all.map(a => (a as HTMLAnchorElement).href))) expect(href).toContain(`https://wa.me/${WHATSAPP}?text=`);
  }
});

test('a new agency starts on Agency Starter, moves up, and must ask for Enterprise', async ({page}) => {
  await page.goto('/en/register?as=agency');
  await page.getByLabel('Mobile number or email').fill(`e2e-${Date.now()}-${randomInt(1000, 9999)}@example.com`);
  await page.getByRole('button', {name: 'Continue', exact: true}).click();
  await page.getByRole('textbox', {name: '6-digit code'}).fill(CODE);
  await page.getByLabel('Your name').fill('E2E Plans');
  const company = page.getByLabel(/agency|company/i).and(page.getByRole('textbox'));
  if (await company.count()) await company.first().fill(`E2E Plans ${randomInt(1e5, 1e6)}`);
  await page.getByRole('checkbox', {name: /I accept the/}).check();
  await page.getByRole('button', {name: 'Create my account'}).click();
  await page.waitForURL(/workspace/);
  await page.goto('/en/workspace/billing');
  const cards = page.locator('.gm-plan-selector button');
  await expect(cards).toHaveCount(4);
  await expect(page.locator('.gm-plan-selector')).toContainText('from QAR 499');
  await cards.filter({hasText: 'Enterprise'}).click();
  await expect(page.getByRole('link', {name: 'Ask on WhatsApp'})).toBeVisible();
  await expect(page.getByText('This plan is agreed with AqarPro.', {exact: false})).toBeVisible();
  await cards.filter({hasText: 'Agency Professional'}).click();
  await page.locator('.oa-change-preview').getByRole('button').last().click();
  await expect(page.locator('main')).toContainText('Agency Professional');
  await page.reload();
  await expect(page.locator('main')).toContainText(/Agency Professional · /);
});
