/** One published listing (GEM-02/17, change 0033), from the approved publishing snapshot. What is missing is left out, never shown as zero. */
import {BadgeCheck, Check, FileText, MapPin, Maximize2, MessageCircle} from 'lucide-react';
import Image from 'next/image';
import {getLocale} from 'next-intl/server';
import {MarketingLayout} from '@/components/marketing/marketing-layout';
import {Link} from '@/i18n/navigation';
import {propertyTypeAr} from '@/lib/crm-productivity';
import {mediaSrc} from '@/lib/frappe/client';
import type {PublicProperty} from '@/lib/frappe-repository';
import {homePath} from '@/lib/home-address';
import {amenityName, furnishingName, homePlaces, homePoint, homesHref, mapAddress, propertyPrice} from '@/lib/homes';
import {siteOrigin} from '@/lib/marketing-metadata';
import {placeName} from '@/lib/place-names';
import {EnquiryForm} from './enquiry-form';
import {ListingPhotos} from './listing-photos';
import {initials, PropertyCard} from './property-card';
import {PortalBadges} from './portal-badges';
import {ReportListing} from './report-listing';
import {SaveHome} from './save-home';
import {ShareListing} from './share-listing';

export async function ListingPage({p, similar}: {p: PublicProperty; similar: PublicProperty[]}) {
  const ar = (await getLocale()) === 'ar', t = (en: string, arabic: string) => ar ? arabic : en;
  const title = (ar && p.title_ar) || p.title_en || p.title_ar, text = (ar && p.description_ar) || p.description_en || p.description_ar, path = `/${ar ? 'ar' : 'en'}${homePath(p)}`, address = siteOrigin ? new URL(path, siteOrigin).href : path;
  const places = homePlaces(p), place = places.map(name => placeName(name, ar)).join(ar ? '، ' : ', '), point = homePoint(p);
  const amenities = [...new Set((p.amenities ?? []).filter(Boolean))], plans = (p.floor_plans ?? []).map(mediaSrc).filter(Boolean);
  const advertiser = p.advertiser?.name ?? '', rent = p.purpose === 'rent', reference = p.reference || p.id;
  const facts = ([
    [t('Bedrooms', 'غرف النوم'), p.bedrooms || null],
    [t('Bathrooms', 'الحمامات'), p.bathrooms || null],
    [t('Size', 'المساحة'), p.area_sqm ? `${p.area_sqm.toLocaleString('en-US')} ${t('m²', 'م²')}` : null],
    [t('Type', 'النوع'), (ar && propertyTypeAr[p.property_type]) || p.property_type],
    [t('Furnishing', 'الأثاث'), furnishingName(p, ar)],
    [t('Permit number', 'رقم الترخيص'), p.permit],
    [t('Listing number', 'رقم الإعلان'), reference],
  ] as const).filter(([, value]) => value);
  const message = t(`Hello, I am interested in "${title}" (listing ${reference}).`, `مرحبًا، أنا مهتم بالعقار «${title}» (إعلان رقم ${reference}).`) + (siteOrigin ? `\n${address}` : '');
  const whatsapp = /^\d{8,15}$/.test(p.advertiser?.whatsapp ?? '') ? `https://wa.me/${p.advertiser.whatsapp}?text=${encodeURIComponent(message)}` : null;
  const chat = (label: string) => whatsapp && <a className="mk-button mk-outline hd-whatsapp" href={whatsapp} target="_blank" rel="noopener noreferrer"><MessageCircle size={18} aria-hidden="true"/>{label}</a>;
  const verified = p.advertiser?.verified && <BadgeCheck size={17} aria-hidden="true"/>;

  return <MarketingLayout><div className="hd container">
    <nav className="hd-trail" aria-label={t('You are here', 'أنت هنا')}><ol>
      <li><Link href="/properties">{t('Homes', 'العقارات')}</Link></li>
      <li><Link href={homesHref({purpose: rent ? 'rent' : 'sale'})}>{rent ? t('For rent', 'للإيجار') : t('For sale', 'للبيع')}</Link></li>
      {p.district && <li><Link href={homesHref({area: p.district})}><bdi>{placeName(p.district, ar)}</bdi></Link></li>}
    </ol></nav>
    <header className="hd-head">
      <div><h1><bdi>{title}</bdi></h1>{place && <p><MapPin size={18} aria-hidden="true"/><bdi>{place}</bdi></p>}
        {advertiser && <p className="hd-by">{verified}<span><bdi>{advertiser}</bdi>{verified && ` · ${t('Papers checked', 'أوراقه موثّقة')}`}</span></p>}
        <PortalBadges p={p} ar={ar}/></div>
      <div className="hd-offer"><p className="hd-price"><bdi>{propertyPrice(p, ar)}</bdi></p>
        <div><a href="#enquire" className="mk-button mk-primary">{t('Contact advertiser', 'تواصل مع المعلن')}</a>{chat(t('WhatsApp', 'واتساب'))}</div></div>
      <div className="hd-actions"><SaveHome label id={p.id} title={title}/><ShareListing title={title} address={address}/></div>
    </header>
    <ListingPhotos photos={(p.images ?? []).map(mediaSrc).filter(Boolean)} title={title}/>

    <div className="hd-columns">
      <div className="hd-about">
        <dl className="hd-facts">{facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd><bdi>{value}</bdi></dd></div>)}</dl>
        {text && <section><h2>{t('About this property', 'عن هذا العقار')}</h2><p className="hd-text" dir="auto">{text}</p></section>}
        {amenities.length > 0 && <section><h2>{t('Amenities', 'المرافق')}</h2><ul className="hd-amenities">{amenities.map(name => <li key={name}><Check size={17} aria-hidden="true"/><bdi>{amenityName(name, ar)}</bdi></li>)}</ul></section>}
        {plans.length > 0 && <section><h2>{t('Floor plan', 'مخطط الطابق')}</h2><div className="hd-plans">{plans.map((plan, i) => {
          const label = plans.length > 1 ? t(`Open floor plan ${i + 1}`, `افتح مخطط الطابق ${i + 1}`) : t('Open the floor plan', 'افتح مخطط الطابق');
          return /\.(png|jpe?g|webp|avif)$/i.test(plan)
            ? <a key={plan} href={plan} target="_blank" rel="noopener" aria-label={label} className="hd-plan"><Image src={plan} alt="" fill sizes="(max-width: 900px) 100vw, 720px"/><span className="hd-all" aria-hidden="true"><Maximize2 size={17}/>{t('Enlarge', 'تكبير')}</span></a>
            : <a key={plan} href={plan} target="_blank" rel="noopener" className="mk-text-link"><FileText size={17} aria-hidden="true"/>{label}</a>;
        })}</div></section>}
        {place && <section><h2>{t('Location', 'الموقع')}</h2><p><bdi>{place}</bdi></p>
          {point && <iframe className="hd-map" src={mapAddress(point)} title={t(`Map of ${place}`, `خريطة ${place}`)} loading="lazy" sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"/>}
          <a className="mk-text-link" target="_blank" rel="noopener noreferrer" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(point ? point.join(',') : `${places.join(', ')}, Qatar`)}`}><MapPin size={17} aria-hidden="true"/>{point ? t('Open in Google Maps', 'افتح في خرائط جوجل') : t('See the area in Google Maps', 'اعرض المنطقة في خرائط جوجل')}</a></section>}
      </div>

      <aside className="hd-contact" id="enquire" aria-labelledby="hd-contact-title">
        <div className="hd-advertiser"><span className="hx-mark" aria-hidden="true">{initials(advertiser)}</span><div>
          <p><strong><bdi>{advertiser}</bdi></strong></p>
          {p.advertiser?.verified && <p className="hd-verified">{verified}{t('Papers checked by AqarPro', 'تحقّق عقار برو من أوراقه')}</p>}
          {p.advertiser?.license && <p>{t('License', 'الترخيص')} <bdi>{p.advertiser.license}</bdi></p>}
          <Link href={homesHref({agency: p.organizationId})}>{t('All their homes', 'كل عقاراته')}</Link></div></div>
        {chat(t('Chat on WhatsApp', 'تحدث عبر واتساب'))}
        <h2 id="hd-contact-title">{t('Ask about this property', 'اسأل عن هذا العقار')}</h2>
        <EnquiryForm propertyId={p.id}/>
      </aside>
    </div>
    <ReportListing id={p.id}/>

    {similar.length > 0 && <section className="hd-similar"><h2>{t('Similar homes', 'عقارات مشابهة')}</h2><div className="px-home-row">{similar.map(home => <PropertyCard key={home.id} p={home} ar={ar}/>)}</div></section>}
  </div></MarketingLayout>;
}
