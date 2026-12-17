/** Public listings rendered from approved publishing snapshots (Frappe mode, GEM-17). */
import {getLocale} from 'next-intl/server';
import {Link} from '@/i18n/navigation';
import {SiteHeader} from '@/components/marketing/site-header';
import {SiteFooter} from '@/components/marketing/site-footer';
import {MarketingLayout} from '@/components/marketing/marketing-layout';
import type {PublicProperty} from '@/lib/frappe-repository';
import {amenityNames, filterHomes, homesHref, homeTypes, type HomeQuery} from '@/lib/homes';
import type {MarketingLocale} from '@/lib/marketing-content';
import {placeName} from '@/lib/place-names';
import type {publicHomes} from '@/lib/server/frappe';
import {EnquiryForm} from './enquiry-form';
import {HomeSearch} from './home-search';
import {HomesUnavailable} from './homes-unavailable';
import {mediaSrc} from '@/lib/frappe/client';
import {PropertyCard} from './property-card';
import {SaveHome} from './save-home';
import {propertyTypeAr} from '@/lib/crm-productivity';
import {X} from 'lucide-react';

const price = (p: PublicProperty, ar: boolean) => `${(p.price_qar ?? 0).toLocaleString(ar ? 'ar-QA' : 'en-QA')} ${ar ? 'ر.ق' : 'QAR'}${p.purpose === 'rent' ? (ar ? (p.rental_frequency === 'year' ? ' / سنة' : ' / شهر') : ` / ${p.rental_frequency ?? 'month'}`) : ''}`;

/** Search results. `loaded` is null when the server cannot be reached, which is not the same as finding nothing. */
export async function LivePropertyList({loaded, query}: {loaded: Awaited<ReturnType<typeof publicHomes>>; query: HomeQuery}) {
  const locale = (await getLocale()) as MarketingLocale, ar = locale === 'ar', t = (en: string, arabic: string) => ar ? arabic : en;
  const all = loaded?.homes ?? [], found = filterHomes(all, query), searching = Object.values(query).some(Boolean);
  const title = query.purpose === 'rent' ? t('Homes to rent', 'عقارات للإيجار') : query.purpose === 'sale' ? t('Homes for sale', 'عقارات للبيع') : t('Homes in Qatar', 'عقارات في قطر');
  // Chosen on the home page and not part of the search bar, so they are shown and can be removed here.
  const chosen = ([['area', query.area && placeName(query.area, ar)], ['agency', query.agency && (all.find(p => p.organizationId === query.agency)?.advertiser?.name ?? t('One agency', 'وكالة واحدة'))],
    ['amenity', query.amenity && (amenityNames.get(query.amenity)?.[ar ? 1 : 0] ?? query.amenity)], ['furnished', query.furnished && t('Furnished', 'مفروش')]] as const).filter(([, label]) => label);
  return <MarketingLayout><div className="hx-results container">
    <h1>{title}</h1>
    <p>{t('Published by agencies and owners on AqarPro.', 'تنشرها وكالات وملاك على عقار برو.')}</p>
    <HomeSearch locale={locale} types={homeTypes(all)} query={query}/>
    {loaded ? <>
      <div className="hx-found"><p role="status">{t(found.length === 1 ? '1 home' : `${found.length} homes`, `عدد العقارات: ${found.length}`)}</p>
        {chosen.map(([key, label]) => <Link key={key} href={homesHref({...query, [key]: undefined})} aria-label={t(`Remove ${label}`, `إزالة ${label}`)}><bdi>{label}</bdi><X size={15} aria-hidden="true"/></Link>)}
        {searching && <Link href="/properties" className="mk-text-link">{t('Clear all', 'مسح الكل')}</Link>}</div>
      {loaded.more && <p className="mk-fine">{t(`This page searches ${all.length} homes. There may be more.`, `تبحث هذه الصفحة في ${all.length} عقار. وقد يوجد المزيد.`)}</p>}
      {found.length ? <div className="px-home-row">{found.map(p => <PropertyCard key={p.id} p={p} ar={ar}/>)}</div>
        : <div className="hx-none"><h2>{searching ? t('No homes match this search.', 'لا توجد عقارات تطابق هذا البحث.') : t('No homes are published right now.', 'لا توجد عقارات منشورة الآن.')}</h2>
          {searching && <><p>{t('Try fewer words, a higher price or another area.', 'جرّب كلمات أقل أو سعرًا أعلى أو منطقة أخرى.')}</p><Link href="/properties" className="mk-button mk-primary">{t('Show all homes', 'عرض كل العقارات')}</Link></>}</div>}
    </> : <HomesUnavailable/>}
  </div></MarketingLayout>;
}

export async function LivePropertyDetail({p}: {p: PublicProperty}) {
  const ar = (await getLocale()) === 'ar';
  return (
    <>
      <SiteHeader/>
      <main id="main-content" className="container px-public-detail">
        <div className="px-public-breadcrumb"><Link href="/properties">{ar ? 'العقارات' : 'Properties'}</Link> / <span>{p.reference}</span></div>
        <div className="px-public-detail-title"><div><h1 dir="auto">{ar ? p.title_ar || p.title_en : p.title_en}</h1><p>{p.district}, {p.city}</p></div><div className="px-property-main-price">{price(p, ar)}<SaveHome label id={p.id} title={(ar && p.title_ar) || p.title_en}/></div></div>
        <div className="px-property-hero-grid">
          <div className="px-public-main-photo" role="img" aria-label={(ar && p.title_ar) || p.title_en} style={{backgroundImage: p.images?.[0] ? `url(${mediaSrc(p.images[0])})` : undefined}}/>
          <div className="px-public-secondary-photos">{(p.images ?? []).slice(1, 3).map((u, i) => <div key={u} role="img" aria-label={ar ? `صورة ${i + 2}` : `Photo ${i + 2}`} style={{backgroundImage: `url(${mediaSrc(u)})`}}/>)}</div>
        </div>
        <div className="px-property-page-grid">
          <div>
            <div className="px-property-feature-line"><span><b>{p.bedrooms}</b> {ar ? 'غرف' : 'beds'}</span><span><b>{p.bathrooms}</b> {ar ? 'حمامات' : 'baths'}</span><span><b>{p.area_sqm ?? 0}</b> {ar ? 'م²' : 'm²'}</span><span><b>{(ar && propertyTypeAr[p.property_type ?? '']) || p.property_type}</b></span></div>
            <div className="px-property-editorial"><p dir="auto">{ar ? p.description_ar || p.description_en : p.description_en}</p></div>
          </div>
          <aside className="px-public-enquiry" id="enquire">
            <div className="px-advertiser-identity"><span><strong>{p.advertiser?.name}</strong><small>{p.reference}</small></span></div>
            <h3>{ar ? 'استفسر عن هذا العقار' : 'Enquire about this property'}</h3>
            <EnquiryForm propertyId={p.id}/>
          </aside>
        </div>
      </main>
      <SiteFooter/>
    </>
  );
}
