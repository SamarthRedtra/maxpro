import Image from 'next/image';
import {Link} from '@/i18n/navigation';
import {propertyTypeAr} from '@/lib/crm-productivity';
import {mediaSrc} from '@/lib/frappe/client';
import type {PublicProperty} from '@/lib/frappe-repository';
import {SaveHome} from './save-home';

export function propertyPrice(p: PublicProperty, ar: boolean): string {
  if (!p.price_qar) return ar ? 'السعر عند الطلب' : 'Price on request';
  const amount = p.price_qar.toLocaleString('en-US'), price = ar ? `${amount} ر.ق` : `QAR ${amount}`;
  if (p.purpose !== 'rent') return price;
  return ar ? `${price} / ${p.rental_frequency === 'year' ? 'سنة' : 'شهر'}` : `${price} / ${p.rental_frequency ?? 'month'}`;
}

/** One published listing. Used wherever listings are shown, so it takes the language as a prop. */
export function PropertyCard({p, ar}: {p: PublicProperty; ar: boolean}) {
  const title = (ar && p.title_ar) || p.title_en, photo = mediaSrc(p.images?.[0]);
  const facts = [
    p.bedrooms ? (ar ? `${p.bedrooms} غرف` : `${p.bedrooms} bed`) : null,
    p.bathrooms ? (ar ? `${p.bathrooms} حمام` : `${p.bathrooms} bath`) : null,
    p.area_sqm ? `${p.area_sqm} ${ar ? 'م²' : 'm²'}` : null,
  ].filter(Boolean);
  return <article className="px-home-card save-home-card">
    <div className="px-home-photo">{photo
      ? <Image src={photo} alt="" fill sizes="(max-width: 600px) 80vw, (max-width: 1100px) 45vw, 300px"/>
      : <span>{ar ? 'لا توجد صورة' : 'No photo yet'}</span>}</div>
    <p className="px-home-price"><bdi>{propertyPrice(p, ar)}</bdi></p>
    <h3 dir="auto"><Link href={`/properties/${p.id}`}>{title}</Link></h3>
    <p>{[(ar && propertyTypeAr[p.property_type]) || p.property_type, p.district].filter(Boolean).map((text, i) => <span key={text}>{i > 0 && ' · '}<bdi>{text}</bdi></span>)}</p>
    {facts.length > 0 && <p>{facts.map((text, i) => <span key={text}>{i > 0 && ' · '}<bdi>{text}</bdi></span>)}</p>}
    <p className="px-home-agency"><bdi>{p.advertiser?.name}</bdi></p>
    <SaveHome id={p.id} title={title}/>
  </article>;
}
