import type {PublicProperty} from './frappe-repository';

const ID = /(?:^|-)(AQ-\d{5,}|(?:PRP|DEMO)-[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})$/;

/** `/properties/sea-view-apartment-the-pearl-AQ-104233871`. Only the id at the end is read, so an address keeps working
 *  when the title changes, and addresses with the id alone still work. Both languages use the English words. */
export function homePath({id, title_en}: Pick<PublicProperty, 'id' | 'title_en'>): string {
  const words = (title_en ?? '').normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
  let slug = '';
  for (const word of words) {
    if (slug.length + word.length > 60) break;
    slug += `${word}-`;
  }
  return `/properties/${slug}${encodeURIComponent(id)}`;
}

/** The listing id in an address. Anything without a known id is passed on as it is, and the server does not find it. */
export const homeId = (segment: string): string => ID.exec(segment)?.[1] ?? segment;
