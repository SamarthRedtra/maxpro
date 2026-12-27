/** Public listings rendered from approved publishing snapshots (Frappe mode, GEM-17). */
import {getLocale} from 'next-intl/server';
import {Link} from '@/i18n/navigation';
import {MarketingLayout} from '@/components/marketing/marketing-layout';
import {amenityNames, filterHomes, homesHref, homeTypes, portalNames, type HomeQuery} from '@/lib/homes';
import type {MarketingLocale} from '@/lib/marketing-content';
import {placeName} from '@/lib/place-names';
import type {publicHomes} from '@/lib/server/frappe';
import {HomeSearch} from './home-search';
import {HomesUnavailable} from './homes-unavailable';
import {PropertyCard} from './property-card';
import {X} from 'lucide-react';

/** Search results. `loaded` is null when the server cannot be reached, which is not the same as finding nothing. */
export async function LivePropertyList({loaded, query}: {loaded: Awaited<ReturnType<typeof publicHomes>>; query: HomeQuery}) {
  const locale = (await getLocale()) as MarketingLocale, ar = locale === 'ar', t = (en: string, arabic: string) => ar ? arabic : en;
  const all = loaded?.homes ?? [], found = filterHomes(all, query), searching = Object.values(query).some(Boolean);
  const title = query.purpose === 'rent' ? t('Homes to rent', 'عقارات للإيجار') : query.purpose === 'sale' ? t('Homes for sale', 'عقارات للبيع') : t('Homes in Qatar', 'عقارات في قطر');
  // Chosen on the home page and not part of the search bar, so they are shown and can be removed here.
  const chosen = ([['area', query.area && placeName(query.area, ar)], ['agency', query.agency && (all.find(p => p.organizationId === query.agency)?.advertiser?.name ?? t('One agency', 'وكالة واحدة'))],
    ['amenity', query.amenity && (amenityNames.get(query.amenity)?.[ar ? 1 : 0] ?? query.amenity)], ['furnished', query.furnished && t('Furnished', 'مفروش')], ['portal', query.portal && portalNames[query.portal]]] as const).filter(([, label]) => label);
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
