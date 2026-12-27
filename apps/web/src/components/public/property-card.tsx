import Image from 'next/image';
import {Images} from 'lucide-react';
import {Link} from '@/i18n/navigation';
import {propertyTypeAr} from '@/lib/crm-productivity';
import {mediaSrc} from '@/lib/frappe/client';
import type {PublicProperty} from '@/lib/frappe-repository';
import {homePath} from '@/lib/home-address';
import {arabicCount, homeFacts, homePlaces, propertyPrice} from '@/lib/homes';
import {placeName} from '@/lib/place-names';
import {PortalBadges} from './portal-badges';
import {SaveHome} from './save-home';

/** The first letters of a company's name, where it has no logo. */
export const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map(word => [...word][0]).join('').toUpperCase();

/** One published listing. Used wherever listings are shown, so it takes the language as a prop. */
export function PropertyCard({p, ar}: {p: PublicProperty; ar: boolean}) {
  const title = (ar && p.title_ar) || p.title_en, photo = mediaSrc(p.images?.[0]), count = p.images?.length ?? 0, advertiser = p.advertiser?.name ?? '';
  const facts = homeFacts(p, ar), path = homePath(p);
  return <article className="px-home-card save-home-card">
    <div className="px-home-photo">{photo
      ? <Image src={photo} alt="" fill sizes="(max-width: 600px) 80vw, (max-width: 1100px) 45vw, 300px"/>
      : <span>{ar ? 'لا توجد صورة' : 'No photo yet'}</span>}
      <b>{p.purpose === 'rent' ? (ar ? 'للإيجار' : 'For rent') : (ar ? 'للبيع' : 'For sale')}</b>
      {count > 1 && <small><Images size={14} aria-hidden="true"/>{ar ? arabicCount(count, ['صورة', 'صورتان', 'صور', 'صورة']) : `${count} photos`}</small>}
    </div>
    <div className="px-home-facts">
      <p>{homePlaces(p).map((place, i) => <span key={place}>{i > 0 && (ar ? '، ' : ', ')}<bdi>{placeName(place, ar)}</bdi></span>)}</p>
      <h3><Link href={path}><bdi>{title}</bdi></Link></h3>
      {facts.length > 0 && <p>{facts.map((text, i) => <span key={text}>{i > 0 && ' · '}<bdi>{text}</bdi></span>)}</p>}
      <p className="px-home-price"><bdi>{propertyPrice(p, ar)}</bdi></p>
      <p>{(ar && propertyTypeAr[p.property_type]) || p.property_type}</p>
      <PortalBadges p={p} ar={ar}/>
    </div>
    <div className="px-home-contact">
      <span className="hx-mark" aria-hidden="true">{initials(advertiser)}</span><p><bdi>{advertiser}</bdi></p>
      <Link href={`${path}#enquire`} className="mk-button mk-outline" aria-label={ar ? `تواصل بشأن ${title}` : `Contact about ${title}`}>{ar ? 'تواصل' : 'Contact'}</Link>
    </div>
    <SaveHome id={p.id} title={title}/>
  </article>;
}
