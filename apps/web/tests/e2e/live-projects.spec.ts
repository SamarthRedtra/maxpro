/** Developer projects, from the first unit to an enquiry (openspec 0035).
 *  Needs a live Frappe site (MAXPRO_LIVE=1) and MAXPRO_DEVELOPER, the email of the owner of a verified developer company. */
import {readFileSync} from 'node:fs';
import {expect, test, type Page} from '@playwright/test';

const DEVELOPER = process.env.MAXPRO_DEVELOPER ?? '';
test.skip(!process.env.MAXPRO_LIVE || !DEVELOPER, 'Needs a live Frappe site (MAXPRO_LIVE=1) and MAXPRO_DEVELOPER.');
test.describe.configure({mode: 'serial', timeout: 90_000});
test.use({actionTimeout: 10_000});
const CODE = process.env.MAXPRO_TEST_CODE ?? '123456', name = `E2E Tower ${Date.now()}`;
let page: Page, path = '';

const fits = async (p: Page) => expect(await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
const section = (title: string | RegExp) => page.locator('section').filter({has: page.getByRole('heading', {name: title})}).last();
const shot = async (p: Page, file: string) => {if (process.env.MAXPRO_SHOTS) await p.screenshot({path: `${process.env.MAXPRO_SHOTS}/${file}.png`, fullPage: true});};

test.beforeAll(async ({browser}) => {
  page = await (await browser.newContext({viewport: {width: 1280, height: 900}})).newPage();
  page.setDefaultTimeout(10_000);
  await page.goto('/en/sign-in');
  await page.getByLabel('Mobile number or email').fill(DEVELOPER);
  await page.getByRole('button', {name: 'Continue', exact: true}).click();
  await page.getByRole('textbox', {name: '6-digit code'}).fill(CODE);
  await page.waitForURL(/\/en\/(workspace|account)/);
});
test.afterAll(async () => page?.context().close());

test('a developer creates a project, adds units and publishes it', async () => {
  await page.goto('/en/workspace');
  await page.getByRole('link', {name: 'Projects', exact: true}).first().click();
  await page.getByRole('button', {name: 'New project'}).click();
  await page.getByLabel('Name in English').fill(name);
  await page.getByLabel('Name in Arabic').fill('برج التجربة');
  await page.getByLabel('City').fill('Lusail');
  await page.getByLabel('Area').fill('Lusail Marina');
  await page.getByRole('button', {name: 'Create project'}).click();
  await page.waitForURL(/\/workspace\/projects\/PJ-\d{9}$/);
  await expect(page.getByRole('button', {name: 'Publish', exact: true})).toBeDisabled();
  await expect(section('Website')).toContainText('Upload at least one photo');

  const about = section('About the project');
  await about.getByLabel('Construction').selectOption('under-construction');
  await about.getByLabel('Handover date').fill('2028-06-30');
  await about.getByLabel(/^Licence/).fill('E2E-1');
  await about.getByLabel('Description in English').fill('Two towers by the water.');
  await about.getByLabel('Description in Arabic').fill('برجان على الواجهة البحرية.');
  for (const [i, [en, ar, percent]] of [['Booking', 'الحجز', '20'], ['Handover', 'التسليم', '80']].entries()) {
    await about.getByRole('button', {name: 'Add a payment step'}).click();
    await about.getByLabel('Step in English').nth(i).fill(en);
    await about.getByLabel('Step in Arabic').nth(i).fill(ar);
    await about.getByLabel('Percent').nth(i).fill(percent);
  }
  await expect(about).toContainText('Total: 100%');
  await about.getByRole('button', {name: 'Save', exact: true}).click();
  await expect(about.getByText('Saved.')).toBeVisible();

  const photos = ['public/site/share.png', 'public/site/share.png'].map((file, i) => ({name: `photo-${i}.png`, mimeType: 'image/png', buffer: readFileSync(file)}));
  await page.locator('input[type=file][multiple]').setInputFiles(photos);
  await expect(page.getByRole('img', {name: 'Photo 2'})).toBeVisible();

  const units = section(/^Units/);
  await units.getByRole('button', {name: 'Add unit'}).click();
  await units.getByLabel('Unit number').fill('1204');
  await units.getByLabel('Floor').fill('12');
  await units.getByLabel('Bedrooms').fill('2');
  await units.getByLabel('Bathrooms').fill('2');
  await units.getByLabel('Size (m²)').fill('118');
  await units.getByLabel('Price (QAR)').fill('1,950,000');
  await units.locator('form').getByRole('button', {name: 'Add unit'}).click();
  await expect(units.getByRole('row', {name: /1204/})).toContainText('QAR 1,950,000');
  await units.locator('input[type=file]').setInputFiles({name: 'units.csv', mimeType: 'text/csv', buffer: Buffer.from('Unit,Type,Floor,Bedrooms,Bathrooms,Area (sqm),Price (QAR),Status\n1204,Apartment,12,2,2,120,"1,900,000",Available\n1301,Penthouse,13,4,5,300,5000000,Reserved\n')});
  await expect(units.getByText('1 added, 1 updated.')).toBeVisible();
  await expect(units.getByRole('row', {name: /1204/})).toContainText('QAR 1,900,000');

  await page.getByRole('button', {name: 'Publish', exact: true}).click();
  await expect(section('Website')).toContainText('Visitors see everything on this page.');
  path = (await page.getByRole('link', {name: 'See the public page'}).getAttribute('href'))!.replace(/^\/en/, '');
  expect(path).toMatch(/^\/projects\/e2e-tower-\d+-PJ-\d{9}$/);
  await fits(page);
  await shot(page, 'editor-en');
  for (const [locale, width] of [['ar', 1280], ['ar', 390], ['en', 390]] as const) {
    await page.setViewportSize({width, height: 850});
    await page.goto(`/${locale}/workspace/projects/${path.slice(-12)}`);
    await expect(page.locator('.pj-units tbody tr')).toHaveCount(2);
    await fits(page);
    await shot(page, `editor-${locale}-${width}`);
  }
  await page.setViewportSize({width: 1280, height: 900});
});

test('a visitor finds the project, sees the units and asks about one', async ({browser}) => {
  const context = await browser.newContext({viewport: {width: 1280, height: 900}}), visitor = await context.newPage();
  visitor.setDefaultTimeout(10_000);
  // The list is read again from the server once a minute.
  await expect(async () => {await visitor.goto('/en/projects'); await expect(visitor.getByRole('link', {name, exact: true})).toBeVisible({timeout: 1000});}).toPass({timeout: 75_000, intervals: [3000]});
  await shot(visitor, 'projects-en');
  await visitor.getByRole('link', {name, exact: true}).click();
  await expect(visitor.getByRole('heading', {level: 1})).toHaveText(name);
  await expect(visitor.locator('.hd-price')).toHaveText('From QAR 1,900,000');
  await expect(visitor.locator('.hd-facts')).toContainText('June 2028');
  await expect(visitor.locator('.pj-plan')).toContainText('Booking');
  await expect(visitor.locator('.pj-public-units tbody tr')).toHaveCount(2);
  await visitor.getByLabel('Only available').check();
  await expect(visitor.locator('.pj-public-units tbody tr')).toHaveCount(1);
  await visitor.getByRole('link', {name: 'Ask about unit 1204'}).click();
  const form = visitor.locator('#enquire form');
  await expect(form.getByLabel('Unit')).toContainText('1204');
  expect(await form.getByLabel('Unit').inputValue()).not.toBe('');
  await form.getByLabel('Unit').selectOption('');
  await form.getByLabel(/name/i).fill('E2E Visitor');
  await form.getByLabel(/mobile|phone/i).fill('55123456');
  await form.getByRole('checkbox').first().check();
  await form.getByRole('button').last().click();
  await expect(visitor.locator('#enquire [role=status]')).toBeVisible();
  for (const [locale, width] of [['en', 1280], ['ar', 1280], ['en', 390], ['ar', 390]] as const) {
    await visitor.setViewportSize({width, height: 850});
    await visitor.goto(`/${locale}${path}`);
    await expect(visitor.getByRole('heading', {level: 1})).toHaveText(locale === 'ar' ? 'برج التجربة' : name);
    await fits(visitor);
    await shot(visitor, `project-${locale}-${width}`);
  }
  expect((await visitor.goto('/en/projects/PJ-000000000'))?.status()).toBe(404);
  await context.close();
});

test('the enquiry names the project, and a sold unit is shown as sold at once', async () => {
  const id = path.slice(-12);
  await page.goto(`/en/workspace/leads?project=${id}`);
  await expect(page.getByRole('link', {name: `Project: ${name}`}).first()).toBeVisible();
  await shot(page, 'leads');
  // An enquiry about the whole project has no property, and must still be workable.
  await page.getByRole('link', {name: 'E2E Visitor'}).first().click();
  await page.waitForURL(/\/workspace\/leads\/.+/);
  await expect(page.locator('main')).toContainText(name);
  await shot(page, 'lead');
  await page.getByLabel('Lead stage').selectOption('Contacted');
  await expect(async () => {await page.reload(); await expect(page.getByLabel('Lead stage')).toHaveValue('Contacted', {timeout: 5000});}).toPass({timeout: 20_000});
  await page.goto(`/en/workspace/projects/${id}`);
  await expect(section('Website')).toContainText('Enquiries: 1');
  await page.getByLabel('Availability of unit 1204').selectOption('sold');
  await expect(section(/^Units/).getByRole('option', {name: 'Sold (1)'})).toBeAttached();
  await page.goto(`/en${path}`);
  await expect(page.locator('.pj-public-units tbody tr').first()).toContainText('Sold');
  await expect(page.locator('.hd-price')).toHaveText('No units available now');

  await page.goto(`/en/workspace/projects/${id}`);
  await page.getByRole('button', {name: 'Take off the website'}).click();
  await expect(page.getByRole('button', {name: 'Publish', exact: true})).toBeVisible();
  expect((await page.request.get(`/en${path}`)).status()).toBe(404);
});
