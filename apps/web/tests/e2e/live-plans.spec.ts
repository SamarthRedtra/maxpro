/** Plans and prices from the server, and the WhatsApp number (GEM-01, GEM-16). Needs a live Frappe site (MAXPRO_LIVE=1). */
import {randomInt} from 'node:crypto';
import {expect, test} from '@playwright/test';

test.skip(!process.env.MAXPRO_LIVE, 'Needs a live Frappe site (MAXPRO_LIVE=1).');
const CODE = process.env.MAXPRO_TEST_CODE ?? '123456';
const WHATSAPP = process.env.MAXPRO_WHATSAPP ?? '97466162278';
type Plan = {id: string; label: string; audience: string; monthlyQar: number | null; annualQar: number | null; priceFrom: boolean; selfService: boolean};

const price = (amount: number | null, from: boolean, ar: boolean) => {
  if (amount === null) return ar ? 'السعر عند الطلب' : 'Price on request';
  if (amount === 0) return ar ? 'مجانية' : 'Free';
  const text = amount.toLocaleString('en-US');
  return ar ? `${from ? 'من ' : ''}${text} ر.ق` : `${from ? 'from ' : ''}QAR ${text}`;
};

// Product and Commercial Blueprint v1 (openspec 0034).
test('the pricing page shows exactly the plans and prices staff set, monthly and yearly', async ({page}) => {
  const plans: Plan[] = (await (await page.request.get('/frappe/api/method/aqarpro.api.public.list_plans')).json()).message;
  expect(plans.length).toBeGreaterThan(1);
  for (const locale of ['en', 'ar']) {
    const ar = locale === 'ar';
    await page.goto(`/${locale}/pricing`);
    await expect(page.locator('.mk-live-plan')).toHaveCount(plans.length + 1);  // and the free card for home seekers
    await expect(page.locator('[data-plan="seeker"] .mk-plan-price bdi')).toHaveText(ar ? 'مجانية' : 'Free');
    for (const plan of plans) {
      const card = page.locator(`[data-plan="${plan.id}"]`);
      await expect(card.locator('.mk-price-monthly bdi')).toHaveText(price(plan.monthlyQar, plan.priceFrom, ar));
      await expect(card.locator('a[href*="/register"]')).toHaveCount(plan.selfService ? 1 : 0);
    }
    await page.locator('.mk-cycle label').nth(1).click();
    for (const plan of plans.filter(p => p.annualQar)) {
      const card = page.locator(`[data-plan="${plan.id}"]`);
      await expect(card.locator('.mk-price-annual bdi')).toHaveText(price(plan.annualQar, false, ar));
      await expect(card.locator('.mk-price-annual')).toContainText(ar ? 'أشهر مجانًا' : '2 months free');
      await expect(card.locator('.mk-price-monthly')).toBeHidden();
    }
    await expect(page.locator('main')).not.toContainText(/QAR 179|725|1,800|preview/i);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  }
});

test('sign-up offers Freelancer and Developer', async ({page}) => {
  await page.goto('/en/register?as=advertise');
  await page.getByLabel('Mobile number or email').fill(`e2e-${Date.now()}-${randomInt(1000, 9999)}@example.com`);
  await page.getByRole('button', {name: 'Continue', exact: true}).click();
  await page.getByRole('textbox', {name: '6-digit code'}).fill(CODE);
  await expect(page.getByRole('radio', {name: /Freelancer/})).toBeVisible();
  await expect(page.getByRole('radio', {name: /Developer/})).toBeVisible();
});

test('every WhatsApp button opens the AqarPro number', async ({page}) => {
  for (const path of ['/en/sign-in', '/ar/sign-in', '/en/pricing', '/en/contact', '/ar/contact']) {
    await page.goto(path);
    const links = page.locator('a[href*="wa.me"]');
    await expect(links.first()).toBeVisible();
    for (const href of await links.evaluateAll(all => all.map(a => (a as HTMLAnchorElement).href))) expect(href).toContain(`https://wa.me/${WHATSAPP}?text=`);
  }
});

test('a new agency starts on Agency Advance, sees its plan and credits, moves up yearly, and must ask for Agency Custom', async ({page}) => {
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
  // The menu shows the plan, an upgrade link and the week's shared AI credits (points 17 and 22).
  const card = page.locator('.ws-plan-card');
  if (await page.locator('.mobile-open').isVisible()) await page.locator('.mobile-open').click();
  await expect(card).toContainText('Agency Advance');
  await expect(card).toContainText('AI credits this week');
  await expect(card.getByRole('link', {name: 'Upgrade plan'})).toBeVisible();
  await page.goto('/en/workspace/billing');
  const cards = page.locator('.gm-plan-selector button');
  await expect(cards).toHaveCount(3);
  await expect(page.locator('.gm-plan-selector')).toContainText('QAR 699 per month');
  await page.locator('.oa-cycle label').nth(1).click();
  await expect(page.locator('.gm-plan-selector')).toContainText('QAR 6,990 per year');
  await cards.filter({hasText: 'Agency Custom'}).click();
  await expect(page.getByRole('link', {name: 'Ask on WhatsApp'})).toBeVisible();
  await expect(page.getByText('This plan is agreed with AqarPro.', {exact: false})).toBeVisible();
  await cards.filter({hasText: 'Agency Premium'}).click();
  await page.locator('.oa-change-preview').getByRole('button').last().click();
  await expect(page.locator('main')).toContainText('Agency Premium');
  await page.reload();
  await expect(page.locator('main')).toContainText(/Agency Premium · /);
  await expect(page.locator('.ws-ai-usage')).toContainText('of 100 left this week');
  // The dashboard leads to invoices and receipts (point 21).
  await page.goto('/en/workspace');
  await expect(page.getByRole('link', {name: 'Invoices & receipts'})).toBeVisible();
});
