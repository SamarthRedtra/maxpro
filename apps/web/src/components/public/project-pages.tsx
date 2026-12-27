/** New projects by developers (openspec 0035): the approved version of each project, with today's availability. */
import {BadgeCheck, FileText, MapPin, MessageCircle} from 'lucide-react';
import Image from 'next/image';
import {getLocale} from 'next-intl/server';
import {MarketingLayout} from '@/components/marketing/marketing-layout';
import {Link} from '@/i18n/navigation';
import {mediaSrc} from '@/lib/frappe/client';
import {mapAddress, mapPoint} from '@/lib/homes';
import {siteOrigin} from '@/lib/marketing-metadata';
import {placeName} from '@/lib/place-names';
import {constructionNames, handoverDate, projectName, projectPath, qar, type PublicProject, type PublicProjectPage} from '@/lib/projects';
import {HomesUnavailable} from './homes-unavailable';
import {ListingPhotos} from './listing-photos';
import {ProjectChoice, ProjectEnquiry, UnitTable} from './project-choice';
import {initials} from './property-card';
import {ShareListing} from './share-listing';

const placeOf = (p: PublicProject, ar: boolean) => [...new Set([p.district, p.city].filter(Boolean))].map(name => placeName(name, ar)).join(ar ? '، ' : ', ');
const from = (p: PublicProject, ar: boolean) => p.fromPrice ? `${ar ? 'من' : 'From'} ${qar(p.fromPrice, ar)}` : ar ? 'لا توجد وحدات متاحة الآن' : 'No units available now';

export async function ProjectResults({projects}: {projects: PublicProject[] | null}) {
  const ar = (await getLocale()) === 'ar', t = (en: string, arabic: string) => ar ? arabic : en;
  return <MarketingLayout><div className="hx-results container">
    <h1>{t('New projects in Qatar', 'مشاريع جديدة في قطر')}</h1>
    <p>{t('Published by developers on AqarPro, with the units that are still available.', 'ينشرها المطورون على عقار برو، مع الوحدات التي ما زالت متاحة.')}</p>
    {!projects ? <HomesUnavailable/> : projects.length ? <div className="px-home-row">{projects.map(p => {
      const photo = mediaSrc(p.photos[0]), name = projectName(p, ar), when = handoverDate(p.handover, ar);
      return <article key={p.id} className="px-home-card save-home-card">
        <div className="px-home-photo"><Image src={photo} alt="" fill sizes="(max-width: 600px) 80vw, (max-width: 1100px) 45vw, 300px"/><b>{constructionNames[p.construction][ar ? 1 : 0]}</b></div>
        <div className="px-home-facts"><p><bdi>{placeOf(p, ar)}</bdi></p><h3><Link href={projectPath(p)}><bdi>{name}</bdi></Link></h3>
          <p>{t(`${p.counts.available} available`, `المتاح: ${p.counts.available}`)}{when && ` · ${t('Handover', 'التسليم')} ${when}`}</p>
          <p className="px-home-price"><bdi>{from(p, ar)}</bdi></p></div>
        <div className="px-home-contact"><span className="hx-mark" aria-hidden="true">{initials(p.advertiser.name)}</span><p><bdi>{p.advertiser.name}</bdi></p>
          <Link href={`${projectPath(p)}#enquire`} className="mk-button mk-outline" aria-label={t(`Contact about ${name}`, `تواصل بشأن ${name}`)}>{t('Contact', 'تواصل')}</Link></div>
      </article>;
    })}</div> : <div className="hx-none"><h2>{t('No projects are published right now.', 'لا توجد مشاريع منشورة الآن.')}</h2><p>{t('Homes from agencies and owners are listed separately.', 'عقارات الوكالات والملاك معروضة في صفحة أخرى.')}</p><Link href="/properties" className="mk-button mk-primary">{t('See homes instead', 'شاهد العقارات')}</Link></div>}
  </div></MarketingLayout>;
}

export async function ProjectPage({p}: {p: PublicProjectPage}) {
  const ar = (await getLocale()) === 'ar', t = (en: string, arabic: string) => ar ? arabic : en;
  const name = projectName(p, ar), place = placeOf(p, ar), text = (ar && p.descriptionAr) || p.descriptionEn, path = `/${ar ? 'ar' : 'en'}${projectPath(p)}`, address = siteOrigin ? new URL(path, siteOrigin).href : path;
  const point = mapPoint(p.latitude, p.longitude), total = p.units.length;
  const facts = ([
    [t('Construction', 'الإنشاء'), constructionNames[p.construction][ar ? 1 : 0]], [t('Handover', 'التسليم'), handoverDate(p.handover, ar)],
    [t('Units available', 'الوحدات المتاحة'), t(`${p.counts.available} of ${total}`, `${p.counts.available} من ${total}`)], [t('Bedrooms', 'غرف النوم'), p.beds.length > 1 ? `${p.beds[0]}–${p.beds.at(-1)}` : p.beds[0]],
    [t('Licence or permit', 'الترخيص أو التصريح'), p.licence], [t('Project number', 'رقم المشروع'), p.id],
  ] as const).filter(([, value]) => value);
  const message = t(`Hello, I am interested in the project "${p.nameEn}" (${p.id}).`, `مرحبًا، أنا مهتم بمشروع «${name}» (${p.id}).`) + (siteOrigin ? `\n${address}` : '');
  const whatsapp = /^\d{8,15}$/.test(p.advertiser.whatsapp ?? '') ? `https://wa.me/${p.advertiser.whatsapp}?text=${encodeURIComponent(message)}` : null;
  const verified = p.advertiser.verified && <BadgeCheck size={17} aria-hidden="true"/>;

  return <MarketingLayout><ProjectChoice><div className="hd container">
    <nav className="hd-trail" aria-label={t('You are here', 'أنت هنا')}><ol><li><Link href="/projects">{t('New projects', 'مشاريع جديدة')}</Link></li><li><bdi>{name}</bdi></li></ol></nav>
    <header className="hd-head">
      <div><h1><bdi>{name}</bdi></h1><p><MapPin size={18} aria-hidden="true"/><bdi>{place}</bdi></p>
        <p className="hd-by">{verified}<span><bdi>{p.advertiser.name}</bdi>{verified && ` · ${t('Papers checked', 'أوراقه موثّقة')}`}</span></p></div>
      <div className="hd-offer"><p className="hd-price"><bdi>{from(p, ar)}</bdi></p><div><a href="#enquire" className="mk-button mk-primary">{t('Contact developer', 'تواصل مع المطوّر')}</a></div></div>
      <div className="hd-actions"><ShareListing title={name} address={address}/></div>
    </header>
    <ListingPhotos photos={[...new Set(p.photos.map(mediaSrc).filter(Boolean))]} title={name}/>
    <div className="hd-columns">
      <div className="hd-about">
        <dl className="hd-facts">{facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd><bdi>{value}</bdi></dd></div>)}</dl>
        {text && <section><h2>{t('About this project', 'عن هذا المشروع')}</h2><p className="hd-text" dir="auto">{text}</p>
          {p.brochure && <a className="mk-text-link" href={mediaSrc(p.brochure)} target="_blank" rel="noopener"><FileText size={17} aria-hidden="true"/>{t('Open the brochure (PDF)', 'افتح الكتيّب (PDF)')}</a>}</section>}
        <section><h2>{t('Units', 'الوحدات')}</h2><UnitTable units={p.units}/></section>
        {p.payments.length > 0 && <section><h2>{t('Payment plan', 'خطة السداد')}</h2><ol className="pj-plan">{p.payments.map((row, i) => <li key={i}><b>{row.percent}%</b><span><bdi>{(ar && row.ar) || row.en}</bdi></span></li>)}</ol></section>}
        <section><h2>{t('Location', 'الموقع')}</h2><p><bdi>{place}</bdi></p>
          {point && <iframe className="hd-map" src={mapAddress(point)} title={t(`Map of ${place}`, `خريطة ${place}`)} loading="lazy" sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"/>}
          <a className="mk-text-link" target="_blank" rel="noopener noreferrer" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(point ? point.join(',') : `${p.district}, ${p.city}, Qatar`)}`}><MapPin size={17} aria-hidden="true"/>{t('Open in Google Maps', 'افتح في خرائط جوجل')}</a></section>
      </div>
      <aside className="hd-contact" id="enquire" aria-labelledby="pj-contact-title">
        <div className="hd-advertiser"><span className="hx-mark" aria-hidden="true">{initials(p.advertiser.name)}</span><div><p><strong><bdi>{p.advertiser.name}</bdi></strong></p>
          {verified && <p className="hd-verified">{verified}{t('Papers checked by AqarPro', 'تحقّق عقار برو من أوراقه')}</p>}
          {p.advertiser.license && <p>{t('License', 'الترخيص')} <bdi>{p.advertiser.license}</bdi></p>}</div></div>
        {whatsapp && <a className="mk-button mk-outline hd-whatsapp" href={whatsapp} target="_blank" rel="noopener noreferrer"><MessageCircle size={18} aria-hidden="true"/>{t('Chat on WhatsApp', 'تحدث عبر واتساب')}</a>}
        <h2 id="pj-contact-title">{t('Ask about this project', 'اسأل عن هذا المشروع')}</h2>
        <ProjectEnquiry project={p.id} units={p.units}/>
      </aside>
    </div>
  </div></ProjectChoice></MarketingLayout>;
}
