/** AqarPro AI against a real Frappe site (GEM-03, GEM-21). Skipped unless MAXPRO_LIVE=1; see docs/42-sign-in-testing.md.
 * The first two tests need no AI service: the suggested questions are answered from the records. The others replace the
 * AI answer, so they check what the page does with one, not how well a model answers. */
import {randomInt} from 'node:crypto';
import {expect, test, type Page} from '@playwright/test';

test.skip(!process.env.MAXPRO_LIVE, 'Needs a live Frappe site (MAXPRO_LIVE=1).');
test.describe.configure({timeout: 90_000});

const open = (page: Page) => page.getByRole('button', {name: 'AqarPro AI', exact: true}).click();
const chat = (page: Page) => page.getByRole('dialog', {name: 'AqarPro AI'});
const answer = {text: 'Done.', ai: true, cards: [], pages: [], proposal: null, reply: null, changed: false};
const endpoint = '**/api/method/aqarpro.api.assistant.';
const connected = (page: Page) => page.route(`${endpoint}status`, route => route.fulfill({json: {message: {connected: true}}}));

async function joinAsAgency(page: Page) {
  await page.goto('/en/register?as=agency');
  await page.getByLabel('Mobile number or email').fill(`55${randomInt(100000, 999999)}`);
  await page.getByRole('button', {name: 'Continue', exact: true}).click();
  await page.getByRole('textbox', {name: '6-digit code'}).fill(process.env.MAXPRO_TEST_CODE ?? '123456');
  await page.getByLabel('Your name').fill('E2E Assistant');
  await page.getByLabel(/Company name|Agency name/).fill(`E2E Assistant ${Date.now()}`);
  await page.getByRole('checkbox', {name: /I accept the/}).check();
  await page.getByRole('button', {name: 'Create my account'}).click();
  await page.waitForURL('**/workspace**');
}

test('a visitor sees the newest homes and opens one', async ({page}) => {
  await page.goto('/en/pricing');
  await open(page);
  await chat(page).getByRole('button', {name: 'Show me the newest homes'}).click();
  const home = chat(page).getByRole('listitem').getByRole('link').first();
  await expect(home).toBeVisible();
  await home.click();
  await page.waitForURL('**/properties/*');
  await expect(page.getByRole('heading', {level: 1})).toBeVisible();
});

test('a new agency learns what needs it first', async ({page}) => {
  await joinAsAgency(page);
  await open(page);
  await chat(page).getByRole('button', {name: 'What needs me first today?'}).click();
  await chat(page).getByRole('link', {name: 'Verification'}).click();
  await page.waitForURL('**/workspace/verification');
});

test('a reply is shown to copy, never sent, and an error can be retried', async ({page}) => {
  await joinAsAgency(page);
  await connected(page);
  let calls = 0;
  await page.route(`${endpoint}ask`, route => {
    calls += 1;
    if (calls === 1) return route.fulfill({status: 503, json: {exc_type: 'AqarUnavailableError', message: 'The AI service did not answer.'}});
    return route.fulfill({json: {message: {...answer, text: 'Here is a reply:\n- short\n- polite', reply: {enquiryId: 'LE-1', name: 'Mona', text: 'Hello, yes, it is available.'}}}});
  });
  await open(page);
  const box = chat(page).getByRole('textbox', {name: 'Your question'});
  await box.fill('Write a reply');
  await box.press('Enter');
  await expect(chat(page).getByRole('alert')).toContainText('did not answer');
  await chat(page).getByRole('button', {name: 'Try again'}).click();
  await expect(chat(page).getByText('Hello, yes, it is available.')).toBeVisible();
  await expect(chat(page).getByText('Write a reply', {exact: true})).toHaveCount(1);
  await expect(chat(page).getByRole('link', {name: 'Open the conversation'})).toHaveAttribute('href', /\/workspace\/inbox\?lead=LE-1$/);
  await expect(chat(page).getByRole('button', {name: /^Send/})).toBeDisabled();
});

test('a suggested text is saved only after a click', async ({page}) => {
  await joinAsAgency(page);
  await connected(page);
  const saved: unknown[] = [];
  await page.route('**/api/method/aqarpro.api.property.revise', route => {saved.push(route.request().postDataJSON()); return route.fulfill({json: {message: {id: 'AQ-1'}}});});
  await page.route(`${endpoint}ask`, route => route.fulfill({json: {message: {...answer, proposal: {propertyId: 'AQ-1', revision: 3, texts: {titleEn: 'Sea view flat', descriptionEn: 'Bright.'}}}}}));
  await open(page);
  const box = chat(page).getByRole('textbox', {name: 'Your question'});
  await box.fill('Write the text');
  await box.press('Enter');
  await expect(chat(page).getByText('Sea view flat')).toBeVisible();
  expect(saved).toEqual([]);
  await chat(page).getByRole('button', {name: 'Use this text'}).click();
  await expect(chat(page).getByText('Saved on the draft')).toBeVisible();
  expect(saved).toEqual([{name: 'AQ-1', expected_revision: 3, changes: {facts: {titleEn: 'Sea view flat', descriptionEn: 'Bright.'}}, action: 'AqarPro AI text accepted'}]);
});
