/** End-to-end journey against a running AqarPro Frappe bench.
 * Run: MAXPRO_E2E_FRAPPE=1 PLAYWRIGHT_BASE_URL=http://localhost:3110 pnpm exec playwright test frappe-integration --project=chromium
 * (Next dev server started with NEXT_PUBLIC_MAXPRO_DATA_MODE=frappe.) */
import {expect, test, type Page} from '@playwright/test';

test.skip(!process.env.MAXPRO_E2E_FRAPPE, 'Requires a running Frappe bench and Next in frappe mode.');
const base = process.env.PLAYWRIGHT_BASE_URL ?? 'http://localhost:3110';

async function api<T>(page: Page, method: string, args: Record<string, unknown> = {}, httpMethod: 'GET' | 'POST' = 'POST'): Promise<T> {
  return page.evaluate(async ({method, args, httpMethod}) => {
    const s = await (await fetch('/frappe/api/method/aqarpro.api.session.get_session')).json();
    const url = `/frappe/api/method/${method}` + (httpMethod === 'GET' ? `?${new URLSearchParams(Object.entries(args).map(([k, v]) => [k, typeof v === 'object' ? JSON.stringify(v) : String(v)]))}` : '');
    const res = await fetch(url, {method: httpMethod, headers: {'Content-Type': 'application/json', 'X-Frappe-CSRF-Token': s.message.csrfToken}, body: httpMethod === 'POST' ? JSON.stringify(args) : undefined});
    const json = await res.json();
    if (!res.ok) throw new Error(`${method}: ${json.exc_type} ${json._server_messages ?? ''}`);
    return json.message;
  }, {method, args, httpMethod}) as Promise<T>;
}

test('signup → property → AI copy → media → publish → feed → lead', async ({page}) => {
  test.setTimeout(180_000);
  const stamp = Date.now();
  const email = `e2e${stamp}@example.com`;
  const orgName = `E2E Realty ${stamp}`;

  // Signup through the real form; lands in the authenticated workspace.
  await page.goto(`${base}/en/register`);
  await page.waitForLoadState('networkidle');
  await page.getByLabel('Full name').fill('E2E Owner');
  await page.getByLabel('Work email').fill(email);
  await page.getByLabel('Password (min. 10 characters)').fill('E2e-Password-123!');
  await page.getByLabel('Organization name', {exact: true}).fill(orgName);
  await page.getByRole('button', {name: 'Create organization'}).click();
  await page.waitForURL(/\/en\/workspace/);
  await expect(page.getByText(orgName).first()).toBeVisible({timeout: 30_000});
  await expect(page.getByRole('button', {name: 'Sign out'})).toBeVisible();

  // Pro plan for 2 portals (owner applies plan change server-side).
  await api(page, 'aqarpro.api.billing.apply_plan_change', {organization: orgName, plan: 'pro'});

  // Create a property through the inventory UI (optimistic id is adopted by the server).
  const created = await api<{id: string}>(page, 'aqarpro.api.property.create', {organization: orgName, client_id: `PRP-${crypto.randomUUID()}`});
  const id = created.id;
  await api(page, 'aqarpro.api.property.revise', {name: id, expected_revision: 1, action: 'Facts entered', changes: {facts: {
    titleEn: 'E2E Marina apartment', titleAr: 'شقة المارينا', descriptionEn: 'Bright apartment.', descriptionAr: 'شقة مشرقة.', propertyType: 'Apartment',
    purpose: 'rent', priceQar: 11000, depositQar: 11000, cheques: 4, areaSqm: 110, beds: 2, baths: 2, city: 'Doha', district: 'The Pearl',
    latitude: '25.37', longitude: '51.55', permit: 'E2E-PERMIT', ownerApproved: true, amenities: ['Parking'], rentalFrequency: 'month', furnishing: 'Furnished'}}});

  // AI draft (template provider when no model key is configured) consumes one credit.
  const ai = await api<{provider: string; credits: {used: number}}>(page, 'aqarpro.api.ai.generate_listing_copy', {property_name: id, expected_revision: 2});
  expect(ai.credits.used).toBe(1);

  // Upload media through the media workbench UI (real upload + EXIF strip).
  await page.goto(`${base}/en/workspace/inventory/${id}/media`);
  await page.waitForLoadState('networkidle');
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
  await page.getByLabel('Select local media files').setInputFiles([1, 2, 3].map(i => ({name: `room${i}.png`, mimeType: 'image/png', buffer: png})));
  await expect(page.getByText(/3 file\(s\) uploaded/)).toBeVisible({timeout: 30_000});

  // Classify rooms + add a floor plan + approve the revision (server enforces review rules).
  type Prop = {revision: number; media: {id: string; name: string; room: string; kind: string; availability: string; sampleKey: string | null}[]};
  let prop = await api<Prop>(page, 'aqarpro.api.property.get_property', {name: id}, 'GET');
  const rooms = ['Living room', 'Bedroom', 'Kitchen'];
  prop = (await api<{property: Prop}>(page, 'aqarpro.api.property.revise', {name: id, expected_revision: prop.revision, action: 'Rooms classified',
    changes: {media: prop.media.map((m, i) => ({...m, room: rooms[i] ?? 'Other'}))}})).property;
  const plan = await page.evaluate(async (docname) => {
    const s = await (await fetch('/frappe/api/method/aqarpro.api.session.get_session')).json();
    const form = new FormData();
    const bytes = Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='), c => c.charCodeAt(0));
    form.append('file', new Blob([bytes], {type: 'image/png'}), 'floor-plan.png');
    form.append('doctype', 'Aqar Property'); form.append('docname', docname); form.append('is_private', '0');
    const res = await fetch('/frappe/api/method/upload_file', {method: 'POST', body: form, headers: {'X-Frappe-CSRF-Token': s.message.csrfToken}});
    const json = await res.json();
    if (!json.message) throw new Error(`upload_file: ${json.exc_type} ${json._server_messages ?? ''}`);
    return json.message.file_url as string;
  }, id);
  prop = (await api<{property: Prop}>(page, 'aqarpro.api.property.attach_media', {name: id, expected_revision: prop.revision, file_url: plan, room: 'Floor plan', kind: 'floor-plan', label: 'Plan'})).property;
  prop = (await api<{property: Prop}>(page, 'aqarpro.api.property.revise', {name: id, expected_revision: prop.revision, changes: {}, action: 'Approved', approved: true})).property;

  // Prepare Property Finder and publish; quota + preflight enforced server-side.
  await api(page, 'aqarpro.api.connectors.prepare_connector', {organization: orgName, connector_id: 'property-finder', prepared: true, acknowledged: true});
  const queued = await api<{jobs: {serverStatus: string; missing: string[]}[]}>(page, 'aqarpro.api.publishing.approve_and_queue', {name: id, expected_revision: prop.revision, destinations: ['property-finder'], approved: true});
  expect(queued.jobs[0].missing).toEqual([]);
  expect(queued.jobs[0].serverStatus).toBe('queued');

  // Live feed URL works for a guest and moves the job to in-feed.
  const feeds = await api<{destination: string; urls: Record<string, string>}[]>(page, 'aqarpro.api.feeds.get_feeds', {organization: orgName}, 'GET');
  const pf = feeds.find(f => f.destination === 'property-finder')!;
  const xml = await (await page.request.get(pf.urls.xml)).text();
  expect(xml).toContain(`<reference_number>${id}</reference_number>`);

  // Feeds page shows the live panel; publishing activity reflects the partner fetch.
  await page.goto(`${base}/en/workspace/hub/feeds`);
  await expect(page.getByText('Live partner feed URLs')).toBeVisible({timeout: 30_000});
  await page.goto(`${base}/en/workspace/hub/jobs`);
  await expect(page.getByText(/In partner feed/).first()).toBeVisible({timeout: 30_000});

  // Public listing + signed website enquiry → CRM lead with round-robin/backlog decision.
  await page.goto(`${base}/en/properties/${id}`);
  await page.waitForLoadState('networkidle');
  await expect(page.getByRole('heading', {name: 'E2E Marina apartment'})).toBeVisible();
  await page.getByLabel('Name').fill('Website Buyer');
  await page.getByLabel('Email').fill(`buyer${stamp}@example.com`);
  await page.getByLabel(/advertiser may contact me/).check();
  await page.getByRole('button', {name: 'Send enquiry'}).click();
  await expect(page.getByText(/advertiser’s team will contact you/)).toBeVisible({timeout: 30_000});
  const crm = await api<{crm: {leads: {propertyId: string; source: string}[]}}>(page, 'aqarpro.api.crm.get_crm', {organization: orgName}, 'GET');
  expect(crm.crm.leads.some(l => l.propertyId === id && l.source === 'Website')).toBe(true);

  // Leads UI renders the server lead.
  await page.goto(`${base}/en/workspace/leads`);
  await expect(page.getByText('Website Buyer').first()).toBeVisible({timeout: 30_000});
});

test('sign in with an emailed code', async ({page}) => {
  test.skip(!process.env.MAXPRO_E2E_LOGIN_CODE, 'Needs the fixed local sign-in code (site config assistant_test_code).');
  test.setTimeout(90_000);
  const stamp = Date.now();
  const email = `qa.code${stamp}@example.com`;
  await page.goto(`${base}/en/sign-in`);
  await api(page, 'aqarpro.api.organizations.signup', {email, full_name: 'QA Code', password: 'E2e-Password-123!', organization_name: `QA Code ${stamp}`});
  await api(page, 'aqarpro.api.session.logout');

  await page.goto(`${base}/en/sign-in?next=%2Fen%2Fworkspace`);
  await page.getByLabel('Email', {exact: true}).fill(email);
  await page.getByRole('button', {name: 'Email me a code'}).click();
  await expect(page.getByText('6-digit code')).toBeVisible();
  await page.getByLabel('Code', {exact: true}).fill('000000');
  await page.getByRole('button', {name: 'Sign in', exact: true}).click();
  await expect(page.getByText('That code is wrong or has expired')).toBeVisible();
  await page.getByLabel('Code', {exact: true}).fill(process.env.MAXPRO_E2E_LOGIN_CODE!);
  await page.getByRole('button', {name: 'Sign in', exact: true}).click();
  await page.waitForURL(/\/en\/workspace/);
  await expect(page.getByText(`QA Code ${stamp}`).first()).toBeAttached({timeout: 30_000});
});

test('chat on WhatsApp opens the assistant number', async ({page}) => {
  await page.route('**/aqarpro.api.public.get_assistant_contact*', route => route.fulfill({json: {message: {whatsapp: '97450000000'}}}));
  await page.goto(`${base}/en`);
  await expect(page.getByRole('link', {name: 'Chat on WhatsApp'})).toHaveAttribute('href', 'https://wa.me/97450000000?text=Hi');
  await page.goto(`${base}/ar`);
  await expect(page.getByRole('link', {name: 'تحدث معنا على واتساب'})).toHaveAttribute('href', `https://wa.me/97450000000?text=${encodeURIComponent('مرحبا')}`);
});
