/** Launch gaps (change 0033). The rules run everywhere; the pages need the website in live mode (MAXPRO_LIVE=1). Workspace answers are
 *  given by the test, so nothing is written to a company. */
import {expect, test, type Page} from '@playwright/test';
import {seedProperties} from '../../src/lib/canonical-property';
import type {OnboardingChecklist, PublicProperty} from '../../src/lib/frappe-repository';
import {homeId, homePath} from '../../src/lib/home-address';
import {homeStructuredData, homeSummary} from '../../src/lib/home-seo';
import {homeFacts, homePoint, similarHomes} from '../../src/lib/homes';
import {seedCrm} from '../../src/lib/lead-crm';
import {seedOrganization} from '../../src/lib/organization-engine';
import {publicHome} from '../../src/lib/server/frappe';

const home = (id: string, more: Partial<PublicProperty> = {}): PublicProperty => ({
  id, organizationId: 'A', reference: id, title_en: `Home ${id}`, title_ar: '', description_en: '', description_ar: '', purpose: 'rent', property_type: 'Apartment',
  price_qar: 9000, rental_frequency: 'month', area_sqm: 100, bedrooms: 2, bathrooms: 2, city: 'Doha', district: 'The Pearl', images: [], furnishing: 'Unspecified', amenities: [], advertiser: {name: 'Agency A'}, ...more,
});
const uuid = 'PRP-073af9aa-0000-4000-8000-000000000001';

test.describe('rules', () => {
  test('a listing address can be read, and old and shortened addresses still find the home', () => {
    expect(homePath({id: 'AQ-104233871', title_en: '3BR apartment, West Bay'})).toBe('/properties/3br-apartment-west-bay-AQ-104233871');
    expect(homePath({id: 'AQ-104233871', title_en: 'شقة بإطلالة'})).toBe('/properties/AQ-104233871');
    for (const id of ['AQ-104233871', uuid]) {
      expect(homeId(id)).toBe(id);
      expect(homeId(`any-title-at-all-${id}`)).toBe(id);
      expect(homeId(homePath({id, title_en: 'Home AQ-99999 next to AQ-12345'}).split('/').pop()!)).toBe(id);
    }
    expect(homeId('nothing-here')).toBe('nothing-here');
  });

  test('similar homes have the same purpose and are near or alike', () => {
    const open = home('1'), found = similarHomes(open, [open, home('2', {purpose: 'sale'}), home('3', {district: 'West Bay', bedrooms: 3}), home('4', {property_type: 'Villa'}), home('5', {district: 'West Bay', property_type: 'Villa'}), home('6', {district: 'West Bay', bedrooms: 5})]);
    expect(found.map(p => p.id)).toEqual(['4', '3']);
    expect(similarHomes(open, Array.from({length: 9}, (_, i) => home(`n${i}`)))).toHaveLength(4);
  });

  test('search engines get only what is known, and text cannot leave the page data', () => {
    const full = home('AQ-104233871', {furnishing: 'Furnished', amenities: ['Pool']}), data = JSON.parse(homeStructuredData(full, false)!);
    expect(data).toMatchObject({'@type': 'RealEstateListing', identifier: 'AQ-104233871', offers: {price: 9000, priceCurrency: 'QAR'}, mainEntity: {numberOfBedrooms: 2}});
    const bare = homeStructuredData(home('AQ-104233872', {price_qar: null, bedrooms: 0, bathrooms: 0, area_sqm: null, title_en: '</script><script>alert(1)</script>'}), false)!;
    expect(bare).not.toContain('</script>');
    expect(JSON.parse(bare).name).toBe('</script><script>alert(1)</script>');
    expect(bare).not.toMatch(/"offers"|numberOfBedrooms|numberOfBathrooms|floorSize/);
    expect(homeSummary(full, false)).toContain('QAR 9,000');
    expect(homeSummary(home('1', {bedrooms: 0, price_qar: null}), false)).not.toMatch(/\b0\b|NaN|null/);
  });

  test('a map point outside Qatar, or an empty one, is not a point', () => {
    expect(homePoint(home('1', {latitude: '25.3712', longitude: '51.5503'}))).toEqual([25.3712, 51.5503]);
    for (const [latitude, longitude] of [['', ''], ['0', '0'], ['abc', '51'], [null, null]] as const) expect(homePoint(home('1', {latitude, longitude}))).toBeNull();
  });

  test('Arabic counts use the right word for one, two, a few and many', () => {
    const words = (n: number) => homeFacts(home('1', {bedrooms: n, bathrooms: n, area_sqm: null}), true).join(' · ');
    expect([1, 2, 3, 11].map(words)).toEqual(['غرفة واحدة · حمام واحد', 'غرفتان · حمامان', '3 غرف · 3 حمامات', '11 غرفة · 11 حمامًا']);
  });

  test('a busy or broken server does not turn a listing into "not found"', async () => {
    const real = globalThis.fetch, answer = async (reply: () => Promise<Response>) => {globalThis.fetch = reply as typeof fetch; try {return await publicHome('AQ-104233871');} finally {globalThis.fetch = real;}};
    expect(await answer(async () => Response.json({exc_type: 'DoesNotExistError'}, {status: 404}))).toBe('missing');
    for (const status of [417, 429, 500, 503]) expect(await answer(async () => Response.json({}, {status})), `${status}`).toBeNull();
    expect(await answer(async () => {throw new TypeError('no connection');})).toBeNull();
    expect(await answer(async () => Response.json({message: home('AQ-104233871')}))).toMatchObject({id: 'AQ-104233871'});
  });
});

test.describe('live listing page', () => {
  test.skip(!process.env.MAXPRO_LIVE, 'Needs the website in live mode (MAXPRO_LIVE=1).');
  const published = async (page: Page): Promise<PublicProperty[]> => (await (await page.request.get('/frappe/api/method/aqarpro.api.public.list_properties?limit=100')).json()).message;

  for (const locale of ['en', 'ar'] as const) {
    const ar = locale === 'ar', t = (en: string, arabic: string) => ar ? arabic : en;
    test(`${locale}: the photos open, move and close with the keyboard`, async ({page}) => {
      const p = (await published(page)).find(x => x.images.length > 1); test.skip(!p, 'No listing with two photos.');
      await page.goto(`/${locale}${homePath(p!)}`);
      const first = page.locator('.hd-photos>button').first(), viewer = page.getByRole('dialog'), total = p!.images.length;
      await expect.poll(() => first.locator('img').evaluate(img => (img as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
      await first.focus(); await page.keyboard.press('Enter');
      await expect(viewer.getByText(t(`Photo 1 of ${total}`, `الصورة 1 من ${total}`), {exact: true})).toBeVisible();
      await page.keyboard.press(ar ? 'ArrowLeft' : 'ArrowRight');
      await expect(viewer.getByText(t(`Photo 2 of ${total}`, `الصورة 2 من ${total}`), {exact: true})).toBeVisible();
      await page.keyboard.press(ar ? 'ArrowRight' : 'ArrowLeft'); await page.keyboard.press(ar ? 'ArrowRight' : 'ArrowLeft');
      await expect(viewer.getByText(t(`Photo ${total} of ${total}`, `الصورة ${total} من ${total}`), {exact: true})).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(viewer).toHaveCount(0);
      await expect(first).toBeFocused();
    });

    test(`${locale}: each listing shows its facts, only known ones, and has its own address for search engines`, async ({page}) => {
      for (const p of await published(page)) {
        const answer = await page.goto(`/${locale}/properties/${p.id}`);
        expect(answer!.status()).toBe(200);
        await expect(page.locator('h1')).toHaveText((ar && p.title_ar) || p.title_en);
        const facts = page.locator('.hd-facts');
        await expect(facts).toContainText(p.reference || p.id);
        if (!p.bedrooms) await expect(facts).not.toContainText(t('Bedrooms', 'غرف النوم'));
        if (!p.area_sqm) await expect(facts).not.toContainText(t('Size', 'المساحة'));
        await expect(page.locator('.hd-verified')).toHaveCount(p.advertiser.verified ? 1 : 0);
        await expect(page.locator('.hd-whatsapp')).toHaveCount(p.advertiser.whatsapp ? 2 : 0);
        if (p.advertiser.whatsapp) {
          const link = new URL((await page.locator('.hd-whatsapp').first().getAttribute('href'))!);
          expect(`${link.host}${link.pathname}`).toBe(`wa.me/${p.advertiser.whatsapp}`);
          expect(link.searchParams.get('text')).toContain(p.reference || p.id);
        }
        const canonical = page.locator('link[rel="canonical"]');
        if (await canonical.count()) expect(decodeURI((await canonical.getAttribute('href'))!)).toMatch(new RegExp(`/${locale}${homePath(p)}$`));
        await expect(page.locator('body')).not.toContainText(/fictional|localhost|MaxPro/i);
      }
      expect((await page.request.get(`/${locale}/properties/AQ-999999999`)).status()).toBe(404);
    });

    test(`${locale}: the advertiser can be reached from the first screen, and keyboard focus is always visible`, async ({page}) => {
      const [p] = await published(page);
      await page.goto(`/${locale}${homePath(p)}`);
      const contact = page.locator('.hd-offer a').first();
      await expect(contact).toBeInViewport({ratio: 1});
      await page.getByRole('button', {name: t('Share', 'مشاركة')}).focus();
      await page.keyboard.press('Tab');
      const photo = page.locator('.hd-photos>button').first();
      await expect(photo).toBeFocused();
      expect(await photo.evaluate(el => getComputedStyle(el, '::after').borderTopWidth)).toBe('4px');
      await contact.click();
      await expect(page.locator('#enquire')).toBeInViewport();
    });

    test(`${locale}: a visitor can report a listing, and hears when it was not sent`, async ({page}) => {
      const sent: Record<string, string>[] = []; let fail = true;
      await page.route('**/aqarpro.api.public.report_property', route => {sent.push(route.request().postDataJSON()); return fail ? route.fulfill({status: 503, json: {exc_type: 'AqarUnavailableError'}}) : route.fulfill({json: {message: {ok: true}}});});
      const [p] = await published(page);
      await page.goto(`/${locale}${homePath(p)}`);
      await page.getByText(t('Report this listing', 'الإبلاغ عن هذا الإعلان')).click();
      const send = page.getByRole('button', {name: t('Send to AqarPro', 'إرسال إلى عقار برو')});
      await send.click();
      expect(sent).toHaveLength(0);
      await page.getByRole('radio', {name: t('It is no longer available', 'العقار لم يعد متاحًا')}).check();
      await send.click();
      await expect(page.locator('.hd-report [role=alert]')).toBeVisible();
      fail = false; await send.click();
      await expect(page.locator('.hd-report[role=status]')).toBeVisible();
      expect(sent.at(-1)).toMatchObject({name: p.id, reason: 'unavailable'});
    });

    test(`${locale}: nothing from the demo is left on the public pages`, async ({page}) => {
      for (const [from, to] of [['/agencies', '#agencies'], ['/agencies/pearl-gate-realty', '#agencies'], ['/map', '/properties'], ['/compare', '/properties']] as const) {
        const answer = await page.request.get(`/${locale}${from}`, {maxRedirects: 0});
        expect(answer.status(), from).toBe(307);
        expect(answer.headers().location).toContain(to);
      }
      for (const path of ['', '/for-agencies', '/solutions', '/solutions/agencies', '/how-it-works', '/integrations', '/pricing', '/about', '/contact', '/faq', '/resources', '/terms', '/privacy']) {
        await page.goto(`/${locale}${path}`);
        const head = `${await page.title()} ${await page.locator('meta[name="description"]').getAttribute('content')}`;
        expect(head, path).not.toMatch(/fictional|sample|demo|prototype|draft|MaxPro|خيالي|تجريبي|نموذج|مسودة|ماكس/i);
        await expect(page.locator('main'), path).not.toContainText(/independent broker|for brokers|Google Ads|Bayut|وسيط مستقل/i);
      }
    });
  }

  for (const locale of ['en', 'ar'] as const) test(`${locale}: the map pins the exact position, and a listing without one only links to its area`, async ({page}) => {
    await page.route('https://www.openstreetmap.org/**', route => route.fulfill({contentType: 'text/html', body: '<p>Map</p>'}));
    const homes = await published(page), position = (p: PublicProperty) => Number(p.latitude) ? `${Number(p.latitude)},${Number(p.longitude)}` : null;
    for (const p of [homes.find(position), homes.find(x => !position(x))]) {
      if (!p) continue;
      await page.goto(`/${locale}${homePath(p)}`);
      const map = page.locator('iframe.hd-map'), google = new URL((await page.locator('a[href^="https://www.google.com/maps"]').getAttribute('href'))!);
      await expect(map).toHaveCount(position(p) ? 1 : 0);
      if (!position(p)) {expect(google.searchParams.get('query')).toContain('Qatar'); continue;}
      const address = new URL((await map.getAttribute('src'))!), [west, south, east, north] = address.searchParams.get('bbox')!.split(',').map(Number);
      expect(address.host).toBe('www.openstreetmap.org');
      expect(address.searchParams.get('marker')).toBe(position(p));
      expect(google.searchParams.get('query')).toBe(position(p));
      expect((south + north) / 2).toBeCloseTo(Number(p.latitude), 4);
      expect((west + east) / 2).toBeCloseTo(Number(p.longitude), 4);
      await expect(map).toHaveAttribute('title', locale === 'ar' ? /^خريطة / : /^Map of /);
      await map.scrollIntoViewIfNeeded();
      await expect(page.frameLocator('iframe.hd-map').getByText('Map')).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    }
  });

  test('the assistant knows which listing is open, names its number and links to the readable address', async ({page}) => {
    const [first, second] = await published(page), asked: {page: {home?: string}}[] = [];
    // Answered here, so the test does not depend on an AI service being set up on this site.
    await page.route('**/aqarpro.api.assistant.status', route => route.fulfill({json: {message: {connected: true}}}));
    await page.route('**/aqarpro.api.assistant.ask_public', route => {
      asked.push(route.request().postDataJSON());
      return route.fulfill({json: {message: {text: 'This one fits.', ai: true, pages: [], changed: false, proposal: null, reply: null, cards: [{kind: 'home', id: second.id, reference: second.reference, title: second.title_en, titleAr: '', propertyType: second.property_type, purpose: 'rent', price: 9000, frequency: 'month', beds: 2, place: {en: 'Doha', ar: 'الدوحة'}, image: null}]}}});
    });
    await page.goto(`/en${homePath(first)}`);
    await page.getByRole('button', {name: 'AqarPro AI', exact: true}).click();
    const chat = page.getByRole('dialog', {name: 'AqarPro AI'});
    await chat.getByRole('textbox').fill('Anything similar?');
    await page.keyboard.press('Enter');
    const card = chat.getByRole('listitem').getByRole('link').first();
    await expect(card).toContainText(second.reference);
    expect(asked[0].page.home).toBe(first.id);
    await card.click();
    await expect(page).toHaveURL(new RegExp(`${homePath(second)}$`));
    await expect(page.locator('h1')).toHaveText(second.title_en);
  });

  test('"Share" copies the readable address when the browser has no share sheet', async ({page, context}) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.addInitScript(() => Object.defineProperty(navigator, 'share', {value: undefined}));
    const [p] = await published(page);
    await page.goto(`/en/properties/${p.id}`);
    await page.getByRole('button', {name: 'Share'}).click();
    await expect(page.getByText('Link copied')).toBeVisible();
    // The site's own address when one is set, also when the visitor is on a preview of the site.
    const canonical = page.locator('link[rel="canonical"]'), copied = await page.evaluate(() => navigator.clipboard.readText());
    expect(copied).toBe(await canonical.count() ? await canonical.getAttribute('href') : new URL(`/en${homePath(p)}`, page.url()).href);
  });

  test('search engines may read the public pages but not the workspace', async ({page}) => {
    const robots = await (await page.request.get('/robots.txt')).text();
    expect(robots).toMatch(/Allow: \/en/); expect(robots).toMatch(/Disallow: \/en\/workspace/); expect(robots).not.toMatch(/localhost|Disallow: \/\s/);
    expect(await (await page.request.get('/sitemap.xml')).text()).not.toMatch(/localhost|\/(?:en|ar)\/(?:agencies|map|compare)</);
  });
});

test.describe('live workspace', () => {
  test.skip(!process.env.MAXPRO_LIVE, 'Needs the website in live mode (MAXPRO_LIVE=1).');
  type Sent = {method: string; body: Record<string, unknown>};

  /** A signed-in owner of a company, answered by the test. */
  async function signIn(page: Page, change: (o: ReturnType<typeof seedOrganization>) => void = () => {}, preparedConnectors: string[] = []): Promise<Sent[]> {
    const repo = seedOrganization(), id = repo.activeOrganizationId ?? repo.organizations[0].id, sent: Sent[] = [];
    repo.organizations = repo.organizations.filter(o => o.id === id); repo.members = repo.members.filter(m => m.organizationId === id);
    Object.assign(repo, {activeOrganizationId: id, actor: 'owner', audit: []}); change(repo);
    const properties = seedProperties(), org = repo.organizations[0];
    const steps = [{id: 'consent', label: 'Terms and privacy accepted', done: false, href: '/workspace/setup'}, {id: 'property', label: 'Add your first property', done: true, href: '/workspace/inventory/new'}];
    const capabilities = {canPublishPortals: true} as OnboardingChecklist['capabilities'];
    const checklist = (): OnboardingChecklist => ({steps, completed: steps.filter(s => s.done).length, total: 2, complete: steps.every(s => s.done), dismissed: false, emailVerified: true, capabilities});
    await page.context().addCookies([{name: 'sid', value: 'test-session', url: `http://localhost:${process.env.PLAYWRIGHT_PORT ?? 3000}`}]);
    await page.route('**/frappe/api/method/**', async route => {
      const request = route.request(), method = new URL(request.url()).pathname.split('aqarpro.api.')[1] ?? '';
      if (request.method() === 'POST') sent.push({method, body: request.postDataJSON()});
      if (method === 'onboarding.accept_terms') steps[0].done = true;
      const message = method === 'session.get_session' ? {authenticated: true, csrfToken: 'x', user: {id: 'owner', fullName: 'Test Owner', email: 'owner@example.com', mobile: null, emailVerified: true, mobileNeeded: false, twoFactor: false, platformAdmin: false}, memberships: [{id: 'M1', organizationId: id, organizationName: org.name, role: 'owner'}], defaultOrganizationId: id, organization: {id, status: 'Active', verification: 'Verified', type: 'Agency', country: 'QA', capabilities}, checklistSummary: null}
        : method === 'workspace.bootstrap' ? {organizationSchemaVersion: 1, organization: repo, schemaVersion: 1, connectorSchemaVersion: 2, campaignSchemaVersion: 1, campaigns: [], crmSchemaVersion: 1, crm: seedCrm(properties), plan: 'agency', preparedConnectors, jobs: [], assignMethod: 'round-robin', fallbackAgent: '', activeAgents: [], properties}
          : method.startsWith('onboarding.') ? checklist() : null;
      await route.fulfill({json: {message}});
    });
    return sent;
  }
  const choices = (page: Page, label: string) => page.getByRole('combobox', {name: label}).first().locator('option');

  for (const locale of ['en', 'ar'] as const) {
    const ar = locale === 'ar', t = (en: string, arabic: string) => ar ? arabic : en;
    test(`${locale}: someone whose acceptance is missing accepts the terms on Setup`, async ({page}) => {
      const sent = await signIn(page);
      await page.goto(`/${locale}/workspace/setup`);
      await page.getByRole('button', {name: t('Accept', 'موافق'), exact: true}).click();
      expect(sent.filter(s => s.method === 'onboarding.accept_terms')).toHaveLength(0);
      await page.locator('#terms input').check();
      await page.getByRole('button', {name: t('Accept', 'موافق'), exact: true}).click();
      await expect(page.locator('#terms')).toHaveCount(0);
      expect(sent.find(s => s.method === 'onboarding.accept_terms')?.body).toMatchObject({source_page: `/${locale}/workspace/setup`});
    });

    test(`${locale}: a team has owners, managers and agents, and the company is in Qatar`, async ({page}) => {
      await signIn(page);
      await page.goto(`/${locale}/workspace/team`);
      const roles = t('Agency owner|Agency manager|Agency agent', 'مالك الوكالة|مدير الوكالة|وكيل الوكالة').split('|');
      await expect(choices(page, t('Invitation role', 'دور المدعو'))).toHaveText(roles);
      await expect(page.locator('table').last().locator('thead th')).toHaveText([/./, ...roles]);
      await page.goto(`/${locale}/workspace/organization`);
      await expect(choices(page, t('Country', 'الدولة'))).toHaveText([t('Qatar', 'قطر')]);
    });

    test(`${locale}: Invoices says there are none, and the public WhatsApp number is saved without losing other settings`, async ({page}) => {
      const sent = await signIn(page);
      for (const path of ['', '/INV-2026-0419']) {
        await page.goto(`/${locale}/workspace/billing/invoices${path}`);
        await expect(page.getByRole('heading', {name: t('No invoices yet', 'لا توجد فواتير بعد')})).toBeVisible();
        await expect(page.locator('main')).not.toContainText(/example|not found|توضيحي|نموذج/i);
      }
      await page.goto(`/${locale}/workspace/organization`);
      await page.getByLabel(t('Public WhatsApp number', 'رقم واتساب العام')).fill('+974 6600 1234');
      await page.locator('form').filter({has: page.locator('input[type=tel]')}).getByRole('button').click();
      await expect.poll(() => sent.find(s => s.method === 'organizations.update_settings')?.body.settings).toEqual({...seedOrganization().organizations[0].settings, publicWhatsapp: '+974 6600 1234'});
    });

    test(`${locale}: portals outside the launch are offered only to a company that already uses them`, async ({page}) => {
      await signIn(page);
      for (const path of ['/workspace/hub', '/workspace/settings/integrations', '/workspace/publish', `/workspace/inventory/${Object.keys(seedProperties())[0]}/edit`]) {
        await page.goto(`/${locale}${path}`);
        await expect(page.locator('main'), path).toContainText(/Property Finder|بروبرتي فايندر|البوابات|portals/i);
        await expect(page.locator('main'), path).not.toContainText(/Bayut|Google Ads|إعلانات جوجل/);
      }
    });
  }

  for (const prepared of [false, true]) test(`an address that names Google Ads opens it only for a company that ${prepared ? 'uses' : 'does not use'} it`, async ({page}) => {
    await signIn(page, () => {}, prepared ? ['google-ads'] : []);
    const home = Object.keys(seedProperties())[0], google = prepared ? 1 : 0;
    await page.goto(`/en/workspace/campaigns/new?property=${home}&channel=google-ads`);
    await expect(page.locator('option[value="meta-catalog"]').first()).toBeAttached();
    await expect(page.locator('option[value="google-ads"]')).toHaveCount(google);
    await page.goto('/en/workspace/campaigns');
    await expect(page.locator('.cm-nav').getByRole('link', {name: /Meta catalogue/i})).toBeVisible();
    await expect(page.locator('.cm-nav a[href$="/integrations/google-ads"]')).toHaveCount(google);
    await page.goto(`/en/workspace/publish?property=${home}&goal=advertising&channels=google-ads,meta-ads&channel=google-ads`);
    const tabs = page.locator('#selected-channel-workflow').getByRole('button');
    await expect(tabs).toHaveCount(prepared ? 2 : 1);
    await expect(tabs.filter({hasText: 'Google'})).toHaveCount(google);
  });

  test('a role or a country someone already has is kept', async ({page}) => {
    await signIn(page, repo => {repo.organizations[0].country = 'AE'; repo.members[0].role = 'broker';});
    await page.goto('/en/workspace/organization');
    await expect(choices(page, 'Country')).toHaveText(['Qatar', 'United Arab Emirates']);
    await page.goto('/en/workspace/team');
    await expect(page.locator('td select').first().locator('option:checked')).toHaveText('Independent broker');
  });
});
