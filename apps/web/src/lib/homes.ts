/** Search, areas and advertisers on the public website. Everything is worked out from the published listings. */
import {propertyTypeAr} from './crm-productivity';
import type {PublicProperty} from './frappe-repository';
import {westernDigits} from './identifier';
import type {Bilingual} from './marketing-content';
import {placeName} from './place-names';

export const homeSorts = ['price-low', 'price-high'] as const;
export type HomeQuery = {
  purpose?: 'rent' | 'sale'; q?: string; type?: string; beds?: number; max?: number; sort?: typeof homeSorts[number];
  area?: string; agency?: string; amenity?: string; furnished?: boolean;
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
      && (!query.q || matchesText(p, query.q));
  });
  if (!query.sort) return found;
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

/** Amenities a quick search asks for, as the results page names them. */
export const amenityNames: ReadonlyMap<string, Bilingual> = new Map([['pool', ['Pool', 'مسبح']], ['covered parking', ['Covered parking', 'موقف مغطى']], ['gym', ['Gym', 'نادٍ رياضي']]] as const);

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
