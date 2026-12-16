/** "Ready to publish" checklist: what a property still needs, in the order an agent fixes it.
 * Required items block portals; recommended ones only improve the listing. Arabic is optional. */
import {usableMedia,type CanonicalProperty} from './canonical-property';
import {overviewKeys} from './gemini-product';

export type ReadinessItem={key:string;en:string;ar:string;done:boolean;level:'required'|'recommended';fix:{step:number;field?:string}|{href:string}};

export function readinessItems(p:CanonicalProperty,verified:boolean):ReadinessItem[]{
 const f=p.facts;
 const photos=p.media.filter(m=>m.kind==='image'&&m.room!=='Other'&&m.room!=='Floor plan'&&usableMedia(m)).length;
 const coords=[f.latitude,f.longitude].every(v=>v.trim()&&Number.isFinite(Number(v)))&&Math.abs(Number(f.latitude))<=90&&Math.abs(Number(f.longitude))<=180;
 const overview=overviewKeys.filter(k=>!!f[k]).length;
 const items:ReadinessItem[]=[
  {key:'titleEn',en:'Title',ar:'العنوان',done:!!f.titleEn.trim(),level:'required',fix:{step:1,field:'titleEn'}},
  {key:'descriptionEn',en:'Description',ar:'الوصف',done:!!f.descriptionEn.trim(),level:'required',fix:{step:1,field:'descriptionEn'}},
  {key:'priceQar',en:'Price',ar:'السعر',done:f.priceQar>0,level:'required',fix:{step:0,field:'priceQar'}},
  {key:'areaSqm',en:'Area and bathrooms',ar:'المساحة والحمامات',done:f.areaSqm>0&&f.baths>=1,level:'required',fix:{step:0,field:'areaSqm'}},
  {key:'district',en:'City and district',ar:'المدينة والمنطقة',done:!!f.city.trim()&&!!f.district.trim(),level:'required',fix:{step:0,field:'district'}},
  {key:'property-media',en:`At least 3 room photos (${Math.min(photos,3)}/3)`,ar:`3 صور للغرف على الأقل (${Math.min(photos,3)}/3)`,done:photos>=3,level:'required',fix:{step:1,field:'property-media'}},
  {key:'latitude',en:'Location pin',ar:'موقع العقار',done:coords,level:'required',fix:{step:1,field:'latitude'}},
  {key:'permit',en:'Permit number and owner authorization',ar:'رقم التصريح وتفويض المالك',done:!!f.permit.trim()&&f.ownerApproved,level:'required',fix:{step:1,field:'permit'}},
  {key:'verification',en:'Agency verification (CR, Computer Card, trade license)',ar:'توثيق الوكالة (السجل التجاري، البطاقة المنشأة، الرخصة التجارية)',done:verified,level:'required',fix:{href:'/workspace/verification'}},
  {key:'overview',en:`Overview details (${overview}/${overviewKeys.length})`,ar:`تفاصيل النظرة العامة (${overview}/${overviewKeys.length})`,done:overview>=4,level:'recommended',fix:{step:1,field:'parking'}},
  {key:'arabic',en:'Arabic title and description (optional)',ar:'العنوان والوصف بالعربية (اختياري)',done:!!f.titleAr.trim()&&!!f.descriptionAr.trim(),level:'recommended',fix:{step:1,field:'titleAr'}},
 ];
 return items;
}

/** The server approves a review once the English title, description and price exist (property.revise). */
export const canMarkReady=(p:CanonicalProperty)=>!!p.facts.titleEn.trim()&&!!p.facts.descriptionEn.trim()&&p.facts.priceQar>0;
