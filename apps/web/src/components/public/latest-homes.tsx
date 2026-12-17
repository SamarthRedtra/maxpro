import {SectionHeading, TextLink} from '@/components/marketing/marketing-layout';
import type {PublicProperty} from '@/lib/frappe-repository';
import {pick, type MarketingLocale} from '@/lib/marketing-content';
import {publicGet} from '@/lib/server/frappe';
import {PropertyCard} from './property-card';

/** The newest published listings on the home page. Fewer than three would look empty, so nothing is shown. */
export async function LatestHomes({locale}: {locale: MarketingLocale}) {
  const homes = await publicGet<PublicProperty[]>('aqarpro.api.public.list_properties', {limit: '4'});
  if (!homes || homes.length < 3) return null;
  return <section className="mk-section mx-latest"><div className="container">
    <div className="mx-section-intro"><SectionHeading title={pick(locale, ['Homes on AqarPro now.', 'عقارات على عقار برو الآن.'])} body={pick(locale, ['Published by the agencies and owners who use it.', 'ينشرها الوكلاء والملاك الذين يستخدمونه.'])}/><TextLink href="/properties">{pick(locale, ['Browse all homes', 'تصفح كل العقارات'])}</TextLink></div>
    <div className="px-home-row">{homes.map(p => <PropertyCard key={p.id} p={p} ar={locale === 'ar'}/>)}</div>
  </div></section>;
}
