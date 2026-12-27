/** Search, areas and advertisers on the public website. Everything is worked out from the published listings. */
import {propertyTypeAr} from './crm-productivity';
import type {PublicProperty} from './frappe-repository';
import {westernDigits} from './identifier';
import type {Bilingual} from './marketing-content';
import {placeName} from './place-names';

/** The district, then the city, without saying the same name twice. */
export const homePlaces = (p: PublicProperty): string[] => [...new Set([p.district, p.city].filter(Boolean))];

/** Where the home is on a map, when the advertiser gave a usable point. */
export const homePoint = (p: PublicProperty) => mapPoint(p.latitude, p.longitude);
export function mapPoint(north?: string | null, east?: string | null): [number, number] | null {
  // An empty position is stored as 0, 0; every listing is in or near Qatar.
  const latitude = Number(north || NaN), longitude = Number(east || NaN);
  return latitude > 24 && latitude < 27 && longitude > 50 && longitude < 52.5 ? [latitude, longitude] : null;
}

/** OpenStreetMap's own embeddable map, with a pin on the home: about 1.5 km across. It needs no key. */
export function mapAddress([latitude, longitude]: [number, number]): string {
  const box = [longitude - .008, latitude - .004, longitude + .008, latitude + .004].map(edge => edge.toFixed(5));
  return `https://www.openstreetmap.org/export/embed.html?${new URLSearchParams({bbox: box.join(','), layer: 'mapnik', marker: `${latitude},${longitude}`})}`;
}

export function propertyPrice(p: PublicProperty, ar: boolean): string {
  if (!p.price_qar) return ar ? 'السعر عند الطلب' : 'Price on request';
  const amount = p.price_qar.toLocaleString('en-US'), price = ar ? `${amount} ر.ق` : `QAR ${amount}`;
  if (p.purpose !== 'rent') return price;
  return ar ? `${price} / ${p.rental_frequency === 'year' ? 'سنة' : 'شهر'}` : `${price} / ${p.rental_frequency ?? 'month'}`;
}

export const arabicCount = (n: number, [one, two, few, many]: readonly [string, string, string, string]) => n === 1 ? one : n === 2 ? two : `${n} ${n <= 10 ? few : many}`;
export const homeFacts = (p: PublicProperty, ar: boolean): string[] => [
  p.bedrooms ? (ar ? arabicCount(p.bedrooms, ['غرفة واحدة', 'غرفتان', 'غرف', 'غرفة']) : `${p.bedrooms} bed`) : '',
  p.bathrooms ? (ar ? arabicCount(p.bathrooms, ['حمام واحد', 'حمامان', 'حمامات', 'حمامًا']) : `${p.bathrooms} bath`) : '',
  p.area_sqm ? `${p.area_sqm} ${ar ? 'م²' : 'm²'}` : '',
].filter(Boolean);

const furnishings: ReadonlyMap<string, string> = new Map([['Furnished', 'مفروش'], ['Semi-furnished', 'شبه مفروش'], ['Unfurnished', 'غير مفروش']]);
/** Empty when the advertiser did not say, so the page never guesses. */
export const furnishingName = (p: PublicProperty, ar: boolean): string => {const arabic = furnishings.get(p.furnishing ?? ''); return arabic ? (ar ? arabic : p.furnishing!) : '';};

/** The property portals, by the names people know them by in both languages. */
export const portalNames = {'property-finder': 'Property Finder', 'qatar-living': 'Qatar Living', 'bayut-dubizzle': 'Bayut / Dubizzle'} as const;
export type PortalId = keyof typeof portalNames;
const portalIds = Object.keys(portalNames) as PortalId[];
export const homePortals = (p: PublicProperty) => portalIds.flatMap(id => {const found = p.portals?.find(portal => portal.id === id); return found ? [{id, name: portalNames[id], live: found.live}] : [];});

export const homeSorts = ['newest', 'price-low', 'price-high'] as const;
export type HomeQuery = {
  purpose?: 'rent' | 'sale'; q?: string; type?: string; beds?: number; max?: number; sort?: typeof homeSorts[number];
  area?: string; agency?: string; amenity?: string; furnished?: boolean; portal?: PortalId;
};
export type SearchParams = Record<string, string | string[] | undefined>;

export function readHomeQuery(params: SearchParams): HomeQuery {
  const text = (key: string) => {const value = params[key]; return (Array.isArray(value) ? value[0] : value)?.trim().slice(0, 100) || undefined;};
  // "12,000", "12k" and Arabic digits are all read as a number.
  const number = (key: string) => {const value = Number(westernDigits(text(key) ?? '').replace(/[,٬\s]/g, '').replace(/^([\d.]+)k$/i, (_, n) => String(n * 1000))); return value > 0 && Number.isFinite(value) ? value : undefined;};
  const purpose = text('purpose'), sort = text('sort');
  return {
    purpose: purpose === 'rent' || purpose === 'sale' ? purpose : undefined, sort: homeSorts.find(value => value === sort),
    q: text('q'), type: text('type'), beds: number('beds'), max: number('max'),
    area: text('area'), agency: text('agency'), amenity: text('amenity'), furnished: text('furnished') === '1' || undefined,
    portal: portalIds.find(id => id === text('portal')),
  };
}

export function homesHref(query: HomeQuery): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) if (value) params.set(key, value === true ? '1' : String(value));
  return params.size ? `/properties?${params}` : '/properties';
}

/** Yearly rents are compared by the month, so "up to 10,000" means the same for every home to rent. */
const comparablePrice = (p: PublicProperty) => p.price_qar && p.purpose === 'rent' && p.rental_frequency === 'year' ? p.price_qar / 12 : p.price_qar;

/** Letters and digits only, with one spelling per Arabic letter, without "ال" and without a plural "s".
 *  "3 bedrooms", "3-bed" and "3 غرف" are one word, so the 3 is not looked for anywhere else. */
const words = (text: string) => westernDigits(text).toLowerCase().normalize('NFKD').replace(/\p{M}/gu, '').replace(/ة/g, 'ه').replace(/ى/g, 'ي')
  .replace(/(\d+)[\s-]*(?:br|bed|غرف)\p{L}*/gu, '$1br ').split(/[^\p{L}\p{N}]+/u).filter(Boolean).map(word => word.replace(/^ال(?=..)/, '').replace(/(?<=[a-z]{3})s$/, ''));
const filler = new Set(['a', 'an', 'the', 'in', 'at', 'near', 'with', 'for', 'to', 'of', 'and', 'في', 'من', 'مع', 'و']);
/** Arabic plurals that share no beginning with the singular, and other everyday names for a type. */
const typeWords = new Map([['Apartment', 'شقق flat'], ['Villa', 'فلل'], ['Commercial office', 'مكاتب'], ['Land', 'أراضي'], ['Compound', 'مجمعات']]);

/** Every word must start a word of the listing, so "villas" finds a villa and "furnished" does not find "unfurnished". */
function matchesText(p: PublicProperty, q: string): boolean {
  const listing = words([p.title_en, p.title_ar, p.district, p.city, placeName(`${p.district}, ${p.city}`, true), p.property_type, propertyTypeAr[p.property_type], typeWords.get(p.property_type),
    p.reference, p.advertiser?.name, p.furnishing, ...(p.amenities ?? []), p.bedrooms ? `${p.bedrooms}br bedroom غرف غرفة نوم` : '',
    p.purpose === 'rent' ? 'rent للإيجار إيجار' : 'buy sale للبيع بيع شراء'].filter(Boolean).join(' '));
  return words(q).filter(word => !filler.has(word)).every(word => listing.some(part => part.startsWith(word)));
}

export function filterHomes(homes: PublicProperty[], query: HomeQuery): PublicProperty[] {
  const found = homes.filter(p => {
    const price = comparablePrice(p);
    return (!query.purpose || p.purpose === query.purpose)
      && (!query.type || p.property_type === query.type)
      && (!query.area || p.district === query.area)
      && (!query.agency || p.organizationId === query.agency)
      && (!query.beds || p.bedrooms >= query.beds)
      && (!query.max || (!!price && price <= query.max))
      && (!query.furnished || p.furnishing === 'Furnished')
      && (!query.amenity || !!p.amenities?.some(name => name.toLowerCase().includes(query.amenity!.toLowerCase())))
      && (!query.portal || homePortals(p).some(portal => portal.id === query.portal))
      && (!query.q || matchesText(p, query.q));
  });
  if (!query.sort) return found;
  if (query.sort === 'newest') return newestFirst(found);
  // A home without a price goes last in both directions.
  const way = query.sort === 'price-low' ? 1 : -1;
  return found.sort((a, b) => {const x = comparablePrice(a), y = comparablePrice(b); return !x || !y ? Number(!x) - Number(!y) : (x - y) * way;});
}

const groupBy = (homes: PublicProperty[], key: (p: PublicProperty) => string) => {
  const groups = new Map<string, PublicProperty[]>();
  for (const p of homes) if (key(p)) groups.set(key(p), [...(groups.get(key(p)) ?? []), p]);
  return [...groups].sort((a, b) => b[1].length - a[1].length);
};

export const homeTypes = (homes: PublicProperty[]) => [...new Set(homes.map(p => p.property_type).filter(Boolean))].sort();

export const homeAreas = (homes: PublicProperty[]) => groupBy(homes, p => p.district).map(([name, list]) => ({
  name, rent: list.filter(p => p.purpose === 'rent').length, sale: list.filter(p => p.purpose === 'sale').length, photo: list.find(p => p.images?.length)?.images[0],
}));

export const homeAdvertisers = (homes: PublicProperty[]) => groupBy(homes, p => p.organizationId).map(([id, list]) => ({
  id, name: list[0].advertiser?.name || id, count: list.length, areas: [...new Set(list.map(p => p.district).filter(Boolean))],
}));

/** The portals that have at least one of these homes. */
export const portalCounts = (homes: PublicProperty[]) => portalIds
  .map(id => ({id, name: portalNames[id], count: filterHomes(homes, {portal: id}).length})).filter(portal => portal.count);

/** Amenities as both languages name them. One that is not here keeps the advertiser's words. */
export const amenityNames: ReadonlyMap<string, Bilingual> = new Map([
  ['pool', ['Pool', 'مسبح']], ['covered parking', ['Covered parking', 'موقف مغطى']], ['gym', ['Gym', 'نادٍ رياضي']], ['parking', ['Parking', 'موقف سيارات']],
  ['security', ['Security', 'أمن']], ['central ac', ['Central AC', 'تكييف مركزي']], ['balcony', ['Balcony', 'شرفة']], ['elevator', ['Elevator', 'مصعد']],
  ['maid room', ['Maid room', 'غرفة خادمة']], ['pets allowed', ['Pets allowed', 'يُسمح بالحيوانات الأليفة']], ['sea view', ['Sea view', 'إطلالة بحرية']], ['concierge', ['Concierge', 'خدمة استقبال']],
] as const);
export const amenityName = (name: string, ar: boolean): string => ar ? amenityNames.get(name.trim().toLowerCase())?.[1] ?? name : name;

/** Homes someone looking at this one may also want: the same purpose, then the same area, or the same type with one bedroom
 *  more or less. Nothing is added to fill the row. */
export function similarHomes(p: PublicProperty, homes: PublicProperty[], limit = 4): PublicProperty[] {
  const price = comparablePrice(p) || 0, near = (home: PublicProperty) => !!p.district && home.district === p.district;
  return homes
    .filter(home => home.id !== p.id && home.purpose === p.purpose && (near(home) || (home.property_type === p.property_type && Math.abs(home.bedrooms - p.bedrooms) <= 1)))
    .sort((a, b) => Number(near(b)) - Number(near(a)) || Math.abs((comparablePrice(a) || 0) - price) - Math.abs((comparablePrice(b) || 0) - price))
    .slice(0, limit);
}

const ideas: {query: HomeQuery; title: Bilingual; body: Bilingual}[] = [
  {query: {furnished: true}, title: ['Furnished homes', 'عقارات مفروشة'], body: ['Move in without buying furniture first.', 'انتقل دون شراء الأثاث أولًا.']},
  {query: {purpose: 'rent', max: 10000}, title: ['Up to QAR 10,000 a month', 'حتى 10,000 ر.ق شهريًا'], body: ['Homes to rent on a smaller budget.', 'عقارات للإيجار بميزانية أقل.']},
  {query: {beds: 3}, title: ['Three bedrooms or more', 'ثلاث غرف نوم أو أكثر'], body: ['Room for a family, guests or a home office.', 'مساحة للعائلة أو الضيوف أو مكتب منزلي.']},
  {query: {amenity: 'pool'}, title: ['With a pool', 'مع مسبح'], body: ['Private, or shared with the building or compound.', 'خاص، أو مشترك في المبنى أو المجمع.']},
  {query: {amenity: 'covered parking'}, title: ['Covered parking', 'موقف مغطى'], body: ['A shaded place for the car in summer.', 'مكان مظلل للسيارة في الصيف.']},
  {query: {type: 'Villa'}, title: ['Villas', 'فلل'], body: ['More space and your own front door.', 'مساحة أكبر وباب خاص بك.']},
  {query: {type: 'Apartment'}, title: ['Apartments', 'شقق'], body: ['From one bedroom to family size.', 'من غرفة واحدة إلى حجم العائلة.']},
  {query: {amenity: 'gym'}, title: ['With a gym', 'مع نادٍ رياضي'], body: ['Exercise without leaving the building.', 'تمرّن دون مغادرة المبنى.']},
];

/** Up to six shortcuts. One that would find nothing is left out. */
export const quickSearches = (homes: PublicProperty[]) =>
  ideas.map(idea => ({...idea, count: filterHomes(homes, idea.query).length})).filter(idea => idea.count).slice(0, 6);

/** The homes first listed most recently come first; a home without the date goes last (meeting 17.12.26, point 1). */
export function newestFirst(homes: PublicProperty[]): PublicProperty[] {
  const at = (p: PublicProperty) => (p.listed_at ? Date.parse(p.listed_at) || 0 : 0);
  return [...homes].sort((a, b) => at(b) - at(a));
}
