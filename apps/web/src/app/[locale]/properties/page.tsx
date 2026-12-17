import {publicMetadata} from '@/lib/marketing-metadata';
import {PublicProperties} from '@/components/prototype/public-pages';
import {LivePropertyList} from '@/components/public/live-properties';
import {isFrappeMode} from '@/lib/data-mode';
import {readHomeQuery, type SearchParams} from '@/lib/homes';
import {publicHomes} from '@/lib/server/frappe';

export default async function Page({searchParams}: {searchParams: Promise<SearchParams>}) {
  if (!isFrappeMode) return <PublicProperties/>;
  return <LivePropertyList loaded={await publicHomes()} query={readHomeQuery(await searchParams)}/>;
}

export async function generateMetadata({params}: {params: Promise<{locale: string}>}) {
  const {locale} = await params;
  return isFrappeMode
    ? publicMetadata(locale, '/properties', ['Search homes in Qatar', 'ابحث عن عقار في قطر'], ['Filter homes to rent and buy by area, type, bedrooms and price.', 'صفِّ العقارات للإيجار والبيع حسب المنطقة والنوع وغرف النوم والسعر.'])
    : publicMetadata(locale, '/properties', ['Sample property showcase', 'عرض عقارات نموذجية'], ['Fictional prototype preview. No live services, verified listings or real account access.', 'معاينة نموذج خيالي. لا توجد خدمات متصلة أو عقارات موثقة أو حسابات فعلية.'], false);
}
