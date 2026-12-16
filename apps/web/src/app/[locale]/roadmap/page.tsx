import {getLocale} from 'next-intl/server';
import {RoadmapPage} from '@/components/marketing/roadmap-page';
import type {MarketingLocale} from '@/lib/marketing-content';
import {publicMetadata} from '@/lib/marketing-metadata';

export async function generateMetadata({params}: {params: Promise<{locale: string}>}) {
  return publicMetadata((await params).locale, '/roadmap', ['What works today and what comes next', 'ما يعمل اليوم وما القادم'],
    ['The six areas AqarPro builds for property in Qatar, and how far each one is.', 'المجالات الستة التي يبنيها عقار برو للعقارات في قطر، ومدى تقدم كل منها.']);
}
export default async function Page() {
  return <RoadmapPage locale={await getLocale() as MarketingLocale}/>;
}
