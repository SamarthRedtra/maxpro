/** AQP-UJ-001 sign-in against a real Frappe site (GEM-01, GEM-16). Skipped unless MAXPRO_LIVE=1, because the other
 * specs run in browser-demo mode. How to start the two servers: docs/42-sign-in-testing.md. The people made here are
 * all called "E2E …", so they are easy to find and delete. */
import {createHmac, randomInt} from 'node:crypto';
import {expect, test, type Page} from '@playwright/test';

test.skip(!process.env.MAXPRO_LIVE, 'Needs a live Frappe site (MAXPRO_LIVE=1).');
test.describe.configure({timeout: 90_000});

const CODE = process.env.MAXPRO_TEST_CODE ?? '123456';
const mobile = () => `55${randomInt(100000, 999999)}`;
const email = () => `e2e-${Date.now()}-${randomInt(1000, 9999)}@example.com`;

/** Compares the path only, because a sign-in address can carry the target in ?next=. */
const at = (path: string) => (url: URL) => url.pathname.replace(/^\/(en|ar)(?=\/.)/, '').startsWith(path.replace(/^\/en(?=\/.)/, ''));

async function enter(page: Page, who: string) {
  await page.getByLabel('Mobile number or email').fill(who);
  await page.getByRole('button', {name: 'Continue', exact: true}).click();
  await page.getByRole('textbox', {name: '6-digit code'}).fill(CODE);
}
async function introduce(page: Page, name: string) {
  await page.getByLabel('Your name').fill(name);
  await page.getByRole('checkbox', {name: /I accept the/}).check();
  await page.getByRole('button', {name: 'Create my account'}).click();
}
function totp(secret: string, at = Date.now()) {
  const bits = [...secret.replace(/\s|=/g, '')].map(c => 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'.indexOf(c).toString(2).padStart(5, '0')).join('');
  const key = Buffer.from(bits.match(/.{8}/g)!.map(b => parseInt(b, 2)));
  const counter = Buffer.alloc(8); counter.writeBigUInt64BE(BigInt(Math.floor(at / 30000)));
  const h = createHmac('sha1', key).update(counter).digest(), o = h[19] & 15;
  return String((h.readUInt32BE(o) & 0x7fffffff) % 1e6).padStart(6, '0');
}

test('REG-03: a seeker joins with a mobile number, signs out and comes back', async ({page}) => {
  const number = mobile();
  await page.goto('/en/sign-in');
  await enter(page, number);
  await expect(page.getByRole('checkbox', {name: /Email me/})).not.toBeChecked();
  await expect(page.getByRole('checkbox', {name: /WhatsApp/})).not.toBeChecked();
  await page.getByRole('radio', {name: /Find a property/}).check();
  await introduce(page, 'E2E Seeker');
  await page.waitForURL(url => !url.pathname.includes('sign-in'));
  await page.goto('/en/account');
  await expect(page.getByRole('heading', {name: 'E2E Seeker'})).toBeVisible();
  await page.getByRole('button', {name: 'Sign out', exact: true}).click();
  await page.waitForURL(at('/en'));
  await page.goto('/en/account');
  await page.waitForURL(at('/en/sign-in'));
  await enter(page, number);
  await page.waitForURL(at('/en/account'));
  await expect(page.getByRole('heading', {name: 'E2E Seeker'})).toBeVisible();
});

test('REG-05: a visitor saves a home, joins over the page, and the home is saved', async ({page}) => {
  await page.goto('/en/properties');
  const heart = page.getByRole('button', {name: /^Save: /}).first();
  const title = (await heart.getAttribute('aria-label'))!.replace('Save: ', '');
  await heart.click();
  await expect(page.getByRole('dialog', {name: 'Save this home'})).toBeVisible();
  await enter(page, mobile());
  await expect(page.getByRole('radio')).toHaveCount(0);
  await introduce(page, 'E2E Saver');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page).toHaveURL(/\/en\/properties$/);
  await expect(page.getByRole('button', {name: `Saved: ${title}`}).first()).toHaveAttribute('aria-pressed', 'true');
  await page.goto('/en/account');
  await expect(page.getByRole('link', {name: title}).first()).toBeVisible();
});

test('REG-07 and REG-10: an owner and an agency each land on their own verification papers', async ({page}) => {
  await page.goto('/en/register?as=advertise');
  await enter(page, email());
  await expect(page.getByRole('radio', {name: /broker/i})).toHaveCount(0);
  await page.getByRole('radio', {name: /Property owner/}).check();
  await introduce(page, 'E2E Owner');
  await page.waitForURL(at('/workspace'));
  await page.goto('/en/workspace/verification');
  await expect(page.getByLabel('QID number')).toBeVisible();
  await expect(page.getByLabel('CR number')).toHaveCount(0);

  await page.context().clearCookies();
  await page.goto('/en/register?as=agency');
  await enter(page, email());
  await page.getByLabel('Company name').fill(`E2E Agency ${randomInt(1e5, 1e6)}`);
  await introduce(page, 'E2E Agent');
  await page.waitForURL(at('/workspace'));
  await page.goto('/en/workspace/verification');
  await expect(page.getByLabel('CR number')).toBeVisible();
  await expect(page.getByLabel('Company name in Arabic')).toBeVisible();
});

test('REG-08: a seeker starts advertising with the same account', async ({page}) => {
  await page.goto('/en/sign-in?as=seeker');
  await enter(page, mobile());
  await introduce(page, 'E2E Both');
  await page.waitForURL(url => !url.pathname.includes('sign-in'));
  await page.goto('/en/account');
  await page.getByRole('button', {name: /Have a property/}).click();
  await page.getByRole('radio', {name: /Property owner/}).check();
  await page.getByRole('button', {name: 'Start advertising'}).click();
  await page.waitForURL(at('/workspace'));
  // Still signed in: the workspace loads, and the account is the same one.
  await expect(page.getByRole('link', {name: 'Add your first property'})).toBeVisible();
  await page.goto('/en/account');
  await expect(page.getByRole('heading', {name: 'E2E Both'})).toBeVisible();
});

test('B4 and B10: second contact, password, two-step sign-in and recovery', async ({page}) => {
  const number = mobile(), address = email(), password = `Pearl-${randomInt(1e8, 9e8)}-tower`;
  await page.goto('/en/sign-in?as=seeker');
  await enter(page, number);
  await introduce(page, 'E2E Careful');
  await page.waitForURL(url => !url.pathname.includes('sign-in'));
  await page.goto('/en/account');
  await page.getByRole('button', {name: 'Add Email'}).click();
  await page.getByLabel('New email').fill(address);
  await page.getByRole('button', {name: 'Send code'}).click();
  await page.getByRole('textbox', {name: '6-digit code'}).fill(CODE);
  await expect(page.getByText('Confirmed')).toHaveCount(2);

  await page.getByRole('button', {name: 'Add password'}).click();
  await page.getByLabel(/New password/).fill(password);
  await page.getByRole('button', {name: 'Save password'}).click();
  await expect(page.getByText('Saved. Other devices were signed out.')).toBeVisible();

  await page.getByRole('button', {name: 'Turn on'}).click();
  const secret = (await page.locator('.auth-qr code').textContent())!;
  // The previous code is still good, unless its time runs out between typing and sending.
  const left = 30000 - Date.now() % 30000;
  if (left < 5000) await page.waitForTimeout(left);
  await page.getByLabel('Code from the app').fill(totp(secret, Date.now() - 30000));
  await page.locator('.acc-edit').getByRole('button', {name: 'Turn on'}).click();
  const recovery = (await page.locator('.auth-recovery li').first().textContent())!;
  await page.getByRole('button', {name: 'I saved them'}).click();
  await page.getByRole('button', {name: 'Sign out', exact: true}).click();
  await page.waitForURL(at('/en'));

  // Code, then the app.
  await page.goto('/en/sign-in');
  await enter(page, number);
  await page.getByLabel('Code', {exact: true}).fill(totp(secret));
  await page.getByRole('button', {name: 'Continue', exact: true}).click();
  await page.waitForURL(at('/en/account'));
  await page.getByRole('button', {name: 'Sign out', exact: true}).click();
  await page.waitForURL(at('/en'));

  // Password, then a recovery code.
  await page.goto('/en/sign-in');
  await page.getByRole('button', {name: 'Use a password instead'}).click();
  await page.getByLabel('Mobile number or email').fill(address);
  await page.getByLabel('Password', {exact: true}).fill(password);
  await page.getByRole('button', {name: 'Sign in', exact: true}).click();
  await page.getByLabel('Code', {exact: true}).fill(recovery);
  await page.getByRole('button', {name: 'Continue', exact: true}).click();
  await page.waitForURL(at('/en/account'));
});

test('REG-01: a guest enquires, then keeps it in an account', async ({page}) => {
  const number = mobile();
  await page.goto('/en/properties');
  await page.locator('a[href*="/en/properties/"]').first().click();
  await page.getByLabel('Name', {exact: true}).fill('E2E Guest');
  await page.getByLabel('Phone').fill(number);
  await expect(page.getByRole('checkbox', {name: /news and offers/})).not.toBeChecked();
  await page.getByRole('checkbox', {name: /advertiser may contact me/}).check();
  await page.getByRole('button', {name: 'Send enquiry'}).click();
  await page.getByRole('button', {name: 'Keep it in my account'}).click();
  await expect(page.getByLabel('Mobile number or email')).toHaveValue(/55/);
  await page.getByRole('button', {name: 'Continue', exact: true}).click();
  await page.getByRole('textbox', {name: '6-digit code'}).fill(CODE);
  await introduce(page, 'E2E Guest');
  await page.getByRole('link', {name: 'See your enquiries'}).click();
  await expect(page.locator('#enquiries li')).toHaveCount(1);
});

test('REG-21: a wrong code and a wrong password are refused in plain words', async ({page}) => {
  await page.goto('/en/sign-in');
  await page.getByLabel('Mobile number or email').fill(mobile());
  await page.getByRole('button', {name: 'Continue', exact: true}).click();
  await page.getByRole('textbox', {name: '6-digit code'}).fill('000000');
  await expect(page.locator('.auth-alert')).toBeVisible();
  await page.getByRole('button', {name: 'Change'}).click();
  await page.getByRole('button', {name: 'Use a password instead'}).click();
  await page.getByLabel('Mobile number or email').fill(email());
  await page.getByLabel('Password', {exact: true}).fill('not-the-password');
  await page.getByRole('button', {name: 'Sign in', exact: true}).click();
  await expect(page.locator('.auth-alert')).toBeVisible();
});

test('B8 and REG-20: papers go in, a reviewer asks for more, then approves', async ({page, browser}) => {
  const admin = process.env.MAXPRO_ADMIN, password = process.env.MAXPRO_ADMIN_PASSWORD;
  test.skip(!admin || !password, 'Needs MAXPRO_ADMIN and MAXPRO_ADMIN_PASSWORD.');
  const name = `E2E Deed ${randomInt(1e5, 1e6)}`;
  const damaged = {name: 'paper.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4 cut off')};
  const photo = {name: 'paper.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64')};
  const submit = async () => {
    await page.goto('/en/workspace/verification');
    await page.getByLabel('QID number').fill('28563412345');
    for (const i of [0, 1]) {
      await page.locator('.ag-kyc-upload input').nth(i).setInputFiles(photo);
      await expect(page.getByText('Uploaded', {exact: true})).toHaveCount(i + 1);
    }
    await page.getByRole('button', {name: 'Send for verification'}).click();
    await expect(page.getByText('Under review by AqarPro')).toBeVisible();
  };
  await page.goto('/en/register?as=landlord');
  await enter(page, email());
  await introduce(page, name);
  await page.waitForURL(at('/workspace'));
  await page.goto('/en/workspace/verification');
  await page.locator('.ag-kyc-upload input').first().setInputFiles(damaged);
  await expect(page.getByText('This PDF is damaged.', {exact: false})).toBeVisible();
  await submit();

  const staff = await (await browser.newContext()).newPage();
  await staff.goto('/en/sign-in?next=/en/workspace/admin');
  await staff.getByRole('button', {name: 'Use a password instead'}).click();
  await staff.getByLabel('Mobile number or email').fill(admin!);
  await staff.getByLabel('Password', {exact: true}).fill(password!);
  await staff.getByRole('button', {name: 'Sign in', exact: true}).click();
  await staff.waitForURL(at('/workspace/admin'));
  const decide = async (note: string, button: string) => {
    await staff.goto('/en/workspace/admin');
    await staff.getByLabel('Search organizations').fill(name);
    await staff.getByRole('button', {name: `Inspect ${name}`}).click();
    await expect(staff.locator('.ag-kyc-review')).toHaveCount(1);
    await expect(staff.locator('.ag-kyc-review')).toContainText(name);
    await staff.getByLabel(/Decision note/).fill(note);
    await staff.getByRole('button', {name: button, exact: true}).click();
  };
  await decide('Please send the back of the QID.', 'Ask for more information');
  await expect(staff.getByText('Waiting for more information')).toBeVisible();
  await page.reload();
  await expect(page.getByText('Please send the back of the QID.')).toBeVisible();
  await submit();
  await decide('All clear.', 'Approve');
  await expect(staff.locator('.ag-kyc-review').getByText('Verified', {exact: true})).toBeVisible();
  await page.reload();
  await expect(page.getByText('You are verified')).toBeVisible();
});
