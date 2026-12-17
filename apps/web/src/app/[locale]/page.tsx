import {getLocale} from 'next-intl/server';
import {MarketingHome} from '@/components/marketing/home-page';
import {HomesHome} from '@/components/marketing/homes-home';
import {isFrappeMode} from '@/lib/data-mode';
import {publicMetadata} from '@/lib/marketing-metadata';
import type {MarketingLocale} from '@/lib/marketing-content';

export async function generateMetadata({params}: {params: Promise<{locale: string}>}) {
  const {locale} = await params;
  return isFrappeMode
    ? publicMetadata(locale, '', ['Homes to rent and buy in Qatar', 'عقارات للإيجار والبيع في قطر'], ['Search homes to rent and buy in Qatar, published by the agencies and owners behind them.', 'ابحث عن عقارات للإيجار والبيع في قطر، تنشرها الوكالات والملاك المسؤولون عنها.'])
    : publicMetadata(locale, '', ['One property. Every channel. All in hand.', 'عقار واحد. كل القنوات. والإدارة بين يديك.'], ['Prepare property listings, bilingual content, channel reviews and enquiries in one fictional agency workspace.', 'جهّز إعلانات العقارات والمحتوى باللغتين ومراجعة القنوات والاستفسارات في مساحة وكالة تجريبية.']);
}

export default async function Page() {
  const locale = await getLocale() as MarketingLocale;
  return isFrappeMode ? <HomesHome locale={locale}/> : <MarketingHome locale={locale}/>;
}
