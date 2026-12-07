/** The listing as a WhatsApp message the agent sends from their own phone (wa.me): no AqarPro number,
 * Meta template or opt-in is involved, because the agent picks the chat themselves. */
import type {CanonicalProperty} from './canonical-property';
import {overviewKeys,overviewOptions} from './gemini-product';

/** Statuses that keep a listing on the public page (aqarpro utils.quotas.ACTIVE_JOB_STATUSES). */
const LIVE=['queued','in-feed','accepted','retry-wait'];
export const hasPublicPage=(p:CanonicalProperty)=>p.publications.some(x=>LIVE.includes(x.serverStatus??''));
export const hasArabicCopy=(p:CanonicalProperty)=>!!p.facts.titleAr.trim()||!!p.facts.descriptionAr.trim();
export const whatsappShareUrl=(text:string)=>`https://wa.me/?text=${encodeURIComponent(text)}`;

const DESCRIPTION_LIMIT=900;

export function shareMessage(p:CanonicalProperty,lang:'en'|'ar',url=''):string{
 const f=p.facts,ar=lang==='ar';
 const title=(ar?f.titleAr:'')||f.titleEn;
 const description=((ar?f.descriptionAr:'')||f.descriptionEn).trim();
 const price=f.priceQar>0?(ar?`${f.priceQar.toLocaleString('en-US')} ر.ق${f.purpose==='rent'?(f.rentalFrequency==='year'?' / سنة':' / شهر'):''}`:`QAR ${f.priceQar.toLocaleString('en-US')}${f.purpose==='rent'?(f.rentalFrequency==='year'?' / year':' / month'):''}`):'';
 const specs=[f.beds>0?(ar?`${f.beds} غرف نوم`:`${f.beds} bed`):f.propertyType==='Studio'?(ar?'استوديو':'Studio'):'',f.baths>0?(ar?`${f.baths} حمام`:`${f.baths} bath`):'',f.areaSqm>0?(ar?`${f.areaSqm} م²`:`${f.areaSqm} m²`):'',f.furnishing&&f.furnishing!=='Unspecified'?f.furnishing:''].filter(Boolean).join(' · ');
 const place=[f.district,f.city].filter(Boolean).join(', ');
 const overview=overviewKeys.filter(k=>f[k]).map(k=>{const o=overviewOptions[k];const v=f[k] as keyof typeof o.values;return `${ar?o.label[1]:o.label[0]}: ${ar?o.values[v]??v:v}`;}).join(' · ');
 const short=description.length>DESCRIPTION_LIMIT?`${description.slice(0,DESCRIPTION_LIMIT).replace(/\s+\S*$/,'')}…`:description;
 return [title&&`*${title}*`,[place,price].filter(Boolean).join(' — '),specs,overview,short,url].filter(Boolean).join('\n\n');
}
