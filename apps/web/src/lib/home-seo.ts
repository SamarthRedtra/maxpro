/** What a search engine and a shared link say about one listing. Only values the listing has are named. */
import {mediaSrc} from './frappe/client';
import type {PublicProperty} from './frappe-repository';
import {homePath} from './home-address';
import {furnishingName, homeFacts, homePlaces, homePoint, propertyPrice} from './homes';
import {siteOrigin} from './marketing-metadata';
import {placeName} from './place-names';

export function homeSummary(p: PublicProperty, ar: boolean): string {
  const place = homePlaces(p).map(name => placeName(name, ar)).join(ar ? '، ' : ', ');
  return [propertyPrice(p, ar), ...homeFacts(p, ar), furnishingName(p, ar), place, p.advertiser?.name].filter(Boolean).join(' · ');
}

const buildings: Readonly<Record<string, string>> = {Apartment: 'Apartment', Studio: 'Apartment', Penthouse: 'Apartment', Villa: 'House', Townhouse: 'House'};
const homes: ReadonlySet<string> = new Set(['Apartment', 'House']);

/** schema.org RealEstateListing as text that is safe inside a <script>: a title cannot close the tag. Null without a public address. */
export function homeStructuredData(p: PublicProperty, ar: boolean): string | null {
  if (!siteOrigin) return null;
  const absolute = (path: string) => new URL(path, siteOrigin!).href, places = homePlaces(p), point = homePoint(p), kind = buildings[p.property_type] ?? 'Place', rent = p.purpose === 'rent';
  const price = p.price_qar ? {price: p.price_qar, priceCurrency: 'QAR'} : null;
  const data = {
    '@context': 'https://schema.org', '@type': 'RealEstateListing', url: absolute(`/${ar ? 'ar' : 'en'}${homePath(p)}`), inLanguage: ar ? 'ar' : 'en',
    name: (ar && p.title_ar) || p.title_en || p.title_ar, description: (ar && p.description_ar) || p.description_en || p.description_ar || undefined, identifier: p.reference || p.id,
    image: p.images?.length ? p.images.map(photo => absolute(mediaSrc(photo))) : undefined,
    mainEntity: {
      '@type': kind,
      address: {'@type': 'PostalAddress', addressLocality: places[0], addressRegion: places[1], addressCountry: 'QA'},
      ...(point && {geo: {'@type': 'GeoCoordinates', latitude: point[0], longitude: point[1]}}),
      ...(homes.has(kind) && {
        numberOfBedrooms: p.bedrooms || undefined, numberOfBathroomsTotal: p.bathrooms || undefined,
        ...(p.area_sqm && {floorSize: {'@type': 'QuantitativeValue', value: p.area_sqm, unitCode: 'MTK'}}),
      }),
      ...(p.amenities?.length && {amenityFeature: p.amenities.map(name => ({'@type': 'LocationFeatureSpecification', name, value: true}))}),
    },
    offers: price && {
      '@type': 'Offer', ...price, businessFunction: `http://purl.org/goodrelations/v1#${rent ? 'LeaseOut' : 'Sell'}`,
      ...(rent && {priceSpecification: {'@type': 'UnitPriceSpecification', ...price, unitCode: p.rental_frequency === 'year' ? 'ANN' : 'MON'}}),
      ...(p.advertiser?.name && {seller: {'@type': 'Organization', name: p.advertiser.name}}),
    } || undefined,
  };
  return JSON.stringify(data).replace(/</g, '\\u003c');
}
