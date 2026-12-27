/** Developer projects and their units (openspec 0035). The server decides what is missing and what visitors see. */
import type {Bilingual} from './marketing-content';

export const unitStatuses = ['available', 'reserved', 'sold'] as const;
export type UnitStatus = typeof unitStatuses[number];
export const constructionStages = ['planned', 'under-construction', 'completed'] as const;
export type Construction = typeof constructionStages[number];
export type UnitFacts = {number: string; floor: string; type: string; beds: number; baths: number; areaSqm: number; priceQar: number; status: UnitStatus};
export type ProjectUnit = UnitFacts & {id: string};
export type ProjectFacts = {
  nameEn: string; nameAr: string; descriptionEn: string; descriptionAr: string; city: string; district: string; latitude: string; longitude: string;
  licence: string; construction: Construction; handover: string; payments: {en: string; ar: string; percent: number}[];
};
export type MissingPart = 'description' | 'location' | 'licence' | 'photo' | 'units' | 'unit-details' | 'payment-total' | 'verification';
export type Project = ProjectFacts & {
  id: string; organizationId: string; revision: number; photos: {id: string; url: string}[]; brochure: string | null; published: boolean; changed: boolean;
  missing: MissingPart[]; units: ProjectUnit[]; counts: Record<UnitStatus, number>; enquiries: number;
};
export type ProjectRow = Pick<Project, 'id' | 'nameEn' | 'nameAr' | 'city' | 'district' | 'published' | 'handover' | 'counts'> & {cover: string | null};
export type PublicProject = ProjectFacts & {
  id: string; photos: string[]; brochure: string | null; counts: Record<UnitStatus, number>; fromPrice: number | null; beds: number[];
  advertiser: {name: string; license: string; verified: boolean; whatsapp: string | null};
};
export type PublicUnit = Omit<ProjectUnit, 'priceQar'> & {priceQar: number | null};
export type PublicProjectPage = PublicProject & {units: PublicUnit[]};

export const statusNames: Record<UnitStatus, Bilingual> = {available: ['Available', 'متاحة'], reserved: ['Reserved', 'محجوزة'], sold: ['Sold', 'مباعة']};
export const constructionNames: Record<Construction, Bilingual> = {planned: ['Planned', 'مخطط له'], 'under-construction': ['Under construction', 'قيد الإنشاء'], completed: ['Completed', 'مكتمل']};
export const missingNames: Record<MissingPart, Bilingual> = {
  description: ['Write a description in English', 'اكتب وصفًا بالإنجليزية'],
  location: ['Add the city and area', 'أضف المدينة والمنطقة'],
  licence: ['Add the licence or advertising permit number', 'أضف رقم الترخيص أو تصريح الإعلان'],
  photo: ['Upload at least one photo', 'ارفع صورة واحدة على الأقل'],
  units: ['Add at least one unit', 'أضف وحدة واحدة على الأقل'],
  'unit-details': ['Give every unit a price and a size', 'أدخل السعر والمساحة لكل وحدة'],
  'payment-total': ['Make the payment steps add up to 100%', 'اجعل مجموع دفعات خطة السداد 100%'],
  verification: ['Get your company verified by AqarPro', 'وثّق شركتك لدى عقار برو'],
};

export const qar = (amount: number, ar: boolean) => ar ? `${amount.toLocaleString('en-US')} ر.ق` : `QAR ${amount.toLocaleString('en-US')}`;
export const projectName = (p: Pick<ProjectFacts, 'nameEn' | 'nameAr'>, ar: boolean) => (ar && p.nameAr) || p.nameEn;

/** "June 2028": the day a building is handed over is never known this early. */
export function handoverDate(date: string, ar: boolean): string {
  if (!/^\d{4}-\d\d-\d\d$/.test(date)) return '';
  return new Date(`${date}T00:00:00Z`).toLocaleDateString(ar ? 'ar-QA-u-nu-latn' : 'en-GB', {month: 'long', year: 'numeric', timeZone: 'UTC'});
}

export function projectPath({id, nameEn}: Pick<PublicProject, 'id' | 'nameEn'>): string {
  const slug = nameEn.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean).join('-').slice(0, 60).replace(/-$/, '');
  return `/projects/${slug ? `${slug}-` : ''}${encodeURIComponent(id)}`;
}
/** Only the id at the end is read, so an address keeps working when the project is renamed. */
export const projectId = (segment: string): string => /(?:^|-)(PJ-\d{9})$/.exec(segment)?.[1] ?? segment;

export const UNIT_TEMPLATE = 'Unit,Type,Floor,Bedrooms,Bathrooms,Area (sqm),Price (QAR),Status\n101,Apartment,1,2,2,110,1650000,Available\n';
