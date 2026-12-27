/** Finding a home on the public website (GEM-02/17, change 0031). The search rules run everywhere; the pages need a live Frappe site (MAXPRO_LIVE=1). */
import {expect, test} from '@playwright/test';
import type {PublicProperty} from '../../src/lib/frappe-repository';
import {filterHomes, homeAdvertisers, homeAreas, homesHref, homePortals, portalCounts, quickSearches, readHomeQuery} from '../../src/lib/homes';
import {placeName} from '../../src/lib/place-names';
import {publicHomes} from '../../src/lib/server/frappe';

const home = (id: string, more: Partial<PublicProperty> = {}): PublicProperty => ({
  id, organizationId: 'A', reference: id, title_en: `Home ${id}`, title_ar: '', description_en: '', description_ar: '', purpose: 'rent', property_type: 'Apartment',
  price_qar: 9000, rental_frequency: 'month', area_sqm: 100, bedrooms: 2, bathrooms: 2, city: 'Doha', district: 'The Pearl', images: [], furnishing: 'Unspecified', amenities: [], advertiser: {name: 'Agency A'}, ...more,
});
const homes = [
  home('1', {title_ar: 'شقة بإطلالة، الخليج الغربي', district: 'West Bay', purpose: 'sale', price_qar: 2_000_000, bedrooms: 3, amenities: ['Shared pool']}),
  home('2', {price_qar: 108_000, rental_frequency: 'year', furnishing: 'Furnished'}),
  home('3', {property_type: 'Villa', price_qar: 16_000, bedrooms: 4, organizationId: 'B', advertiser: {name: 'Owner B'}}),
  home('4', {price_qar: null}),
];
const ids = (params: Record<string, string>) => filterHomes(homes, readHomeQuery(params)).map(p => p.id);

test('every filter narrows the homes, alone and together', () => {
  expect(ids({})).toEqual(['1', '2', '3', '4']);
  expect(ids({purpose: 'sale'})).toEqual(['1']);
  expect(ids({type: 'Villa', beds: '4'})).toEqual(['3']);
  expect(ids({area: 'The Pearl', furnished: '1'})).toEqual(['2']);
  expect(ids({agency: 'B'})).toEqual(['3']);
  expect(ids({amenity: 'pool'})).toEqual(['1']);
  expect(ids({purpose: 'sale', type: 'Villa'})).toEqual([]);
});

test('a home names only the portals the server sent, and can be found by portal', () => {
  const a = home('a', {portals: [{id: 'qatar-living', live: false}, {id: 'property-finder', live: true}, {id: 'something-else', live: true}]});
  const b = home('b', {portals: [{id: 'qatar-living', live: true}]}), older = home('c');
  expect(homePortals(a).map(({name, live}) => [name, live])).toEqual([['Property Finder', true], ['Qatar Living', false]]);
  expect(homePortals(older)).toEqual([]);
  expect(portalCounts([a, b, older]).map(({id, count}) => [id, count])).toEqual([['property-finder', 1], ['qatar-living', 2]]);
  expect(filterHomes([a, b, older], readHomeQuery({portal: 'qatar-living'})).map(p => p.id)).toEqual(['a', 'b']);
  expect(readHomeQuery({portal: 'constructor'}).portal).toBeUndefined();
});

test('a yearly rent is compared by the month, and a home without a price never passes a price limit', () => {
  expect(ids({purpose: 'rent', max: '10,000'})).toEqual(['2']);
  expect(ids({purpose: 'rent', max: '١٠٠٠٠'})).toEqual(['2']);
  expect(ids({purpose: 'rent', max: '10k'})).toEqual(['2']);
  expect(ids({purpose: 'rent', sort: 'price-low'})).toEqual(['2', '3', '4']);
  expect(ids({purpose: 'rent', sort: 'price-high'})).toEqual(['3', '2', '4']);
});

test('words are found in both languages, in any order, without the small words', () => {
  expect(ids({q: 'apartment in the pearl'})).toEqual(['2', '4']);
  expect(ids({q: 'villa owner b'})).toEqual(['3']);
  expect(ids({q: 'الخليج الغربى'})).toEqual(['1']);
  expect(ids({q: 'villas'})).toEqual(['3']);
  expect(ids({q: 'فلل'})).toEqual(['3']);
  expect(ids({q: 'شقق اللؤلؤة'})).toEqual(['2', '4']);
  for (const q of ['4 bedroom', '4-bed villa', '4br', '4 غرف نوم', '٤ غرف']) expect(ids({q}), q).toEqual(['3']);
  expect(ids({q: 'bedroom'})).toHaveLength(4);
  expect(ids({q: 'penthouse'})).toEqual([]);
  expect(filterHomes([home('5', {furnishing: 'Unfurnished'})], {q: 'furnished'})).toEqual([]);
});

test('a wrong or hostile address is read as no filter', () => {
  expect(readHomeQuery({purpose: 'steal', beds: '-2', max: 'abc', sort: 'x', q: '   '})).toEqual(readHomeQuery({}));
  expect(readHomeQuery({q: 'a'.repeat(5000)}).q).toHaveLength(100);
  expect(homesHref(readHomeQuery({purpose: 'rent', q: '', max: '12,000', area: 'West Bay'}))).toBe('/properties?purpose=rent&max=12000&area=West+Bay');
});

test('areas, advertisers and quick searches count only published homes', () => {
  expect(homeAreas(homes).map(({name, rent, sale}) => [name, rent, sale])).toEqual([['The Pearl', 3, 0], ['West Bay', 0, 1]]);
  expect(homeAdvertisers(homes).map(({id, count}) => [id, count])).toEqual([['A', 3], ['B', 1]]);
  // The number on a shortcut is the number of homes its link opens.
  for (const {query, count} of quickSearches(homes)) expect(ids(Object.fromEntries(new URL(homesHref(query), 'http://x').searchParams))).toHaveLength(count);
  expect(quickSearches(homes).map(idea => [idea.title[0], idea.count])).toContainEqual(['Furnished homes', 1]);
  expect(quickSearches([])).toEqual([]);
});

test('a failed or slow load is told apart from having no homes, and a full answer may not be everything', async () => {
  const original = globalThis.fetch, answer = (body: unknown, status = 200) => {globalThis.fetch = async () => new Response(JSON.stringify(body), {status});};
  try {
    answer({message: []}); expect(await publicHomes()).toEqual({homes: [], more: false});
    answer({message: homes}); expect(await publicHomes()).toEqual({homes, more: false});
    answer({message: Array.from({length: 100}, (_, i) => home(`${i}`))}); expect((await publicHomes())?.more).toBe(true);
    answer({}, 503); expect(await publicHomes()).toBeNull();
    let signal: AbortSignal | null | undefined;
    globalThis.fetch = async (_url, init) => {signal = init?.signal; throw new TypeError('offline');};
    expect(await publicHomes()).toBeNull();
    expect(signal).toBeInstanceOf(AbortSignal);
  } finally {globalThis.fetch = original;}
});

test.describe('live pages', () => {
  test.skip(!process.env.MAXPRO_LIVE, 'Needs a live Frappe site (MAXPRO_LIVE=1).');
  const published = async (page: import('@playwright/test').Page): Promise<PublicProperty[]> =>
    (await (await page.request.get('/frappe/api/method/aqarpro.api.public.list_properties?limit=100')).json()).message;

  for (const locale of ['en', 'ar'] as const) {
    const ar = locale === 'ar';
    test(`${locale}: the home page shows only numbers, areas and advertisers that exist`, async ({page}) => {
      const all = await published(page), plus = all.length >= 100 ? '+' : '';
      await page.goto(`/${locale}`);
      await expect(page.locator('h1')).toHaveCount(1);
      await expect(page.locator('.hx-numbers a[href*="purpose=rent"] strong')).toHaveText(`${all.filter(p => p.purpose === 'rent').length}${plus}`);
      await expect(page.locator('.hx-homes').first().locator('article')).toHaveCount(Math.min(all.length, 8));
      const places = new Set(all.map(p => p.district)), companies = new Set(all.map(p => p.organizationId));
      await expect(page.locator('.hx-numbers a[href$="#areas"] strong')).toHaveText(`${places.size}${plus}`);
      await expect(page.locator('.hx-numbers a[href$="#agencies"] strong')).toHaveText(`${companies.size}${plus}`);
      // Every area and advertiser can be reached, and nothing else is named.
      const reached = async (part: string, key: string) => (await page.locator(`${part} a[href*="${key}="]`).evaluateAll((links, name) => links.map(a => new URL((a as HTMLAnchorElement).href).searchParams.get(name)), key)).sort();
      expect(await reached('.hx-areas', 'area')).toEqual([...places].sort());
      expect(await reached('.hx-agencies', 'agency')).toEqual([...companies].sort());
      for (const width of [320, 375, 768, 1024, 1440]) {
        await page.setViewportSize({width, height: 900});
        expect(await page.evaluate(() => document.documentElement.scrollWidth), `${width}`).toBeLessThanOrEqual(width);
      }
    });

    test(`${locale}: search, filter, remove and clear, with the choice kept in the address`, async ({page}) => {
      const all = await published(page), results = page.locator('.hx-results article');
      await page.goto(`/${locale}`);
      await page.locator('.hx-tabs label').nth(1).click();
      await page.getByRole('button', {name: ar ? 'ابحث' : 'Search', exact: true}).click();
      await expect(page).toHaveURL(new RegExp(`/${locale}/properties\\?.*purpose=sale`));
      await expect(results).toHaveCount(all.filter(p => p.purpose === 'sale').length);
      const area = all[0].district;
      await page.goto(`/${locale}/properties?area=${encodeURIComponent(area)}`);
      await expect(results).toHaveCount(all.filter(p => p.district === area).length);
      await page.reload();
      await expect(results).toHaveCount(all.filter(p => p.district === area).length);
      await page.getByRole('link', {name: ar ? `إزالة ${placeName(area, true)}` : `Remove ${area}`}).click();
      await expect(results).toHaveCount(all.length);
      expect((await page.request.get(`/${locale}/properties?amenity=constructor&area=__proto__`)).status()).toBe(200);
      await page.goto(`/${locale}/properties?q=no-such-home`);
      await expect(page.getByRole('heading', {name: ar ? 'لا توجد عقارات تطابق هذا البحث.' : 'No homes match this search.'})).toBeVisible();
      await page.getByRole('link', {name: ar ? 'عرض كل العقارات' : 'Show all homes'}).click();
      await expect(results).toHaveCount(all.length);
    });

    test(`${locale}: "Contact" opens the enquiry form, and the agency page has its own address`, async ({page}) => {
      await page.goto(`/${locale}`);
      await page.locator('.px-home-contact a').first().click();
      await expect(page).toHaveURL(/\/properties\/[^/]+#enquire$/);
      await expect(page.locator('#enquire')).toBeInViewport();
      await page.goto(`/${locale}/for-agencies`);
      await expect(page.getByTestId('product-preview').getByRole('tab')).toHaveCount(4);
    });
  }
});
