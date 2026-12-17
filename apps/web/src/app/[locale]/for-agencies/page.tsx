import {MarketingHome} from '@/components/marketing/home-page';
import {redirect} from '@/i18n/navigation';
import {isFrappeMode} from '@/lib/data-mode';
import {publicMetadata} from '@/lib/marketing-metadata';
import type {MarketingLocale} from '@/lib/marketing-content';

export async function generateMetadata({params}: {params: Promise<{locale: string}>}) {
  const {locale} = await params;
  return publicMetadata(locale, '/for-agencies', ['AqarPro for agencies and owners', 'عقار برو للوكالات والملاك'], ['Listings, marketing and enquiries in one place for property agencies and owners in Qatar.', 'الإعلانات والتسويق والاستفسارات في مكان واحد للوكالات والملاك في قطر.']);
}

/** In the browser demo this is the home page itself. */
export default async function Page({params}: {params: Promise<{locale: string}>}) {
  const locale = (await params).locale as MarketingLocale;
  if (!isFrappeMode) redirect({href: '/', locale});
  return <MarketingHome locale={locale}/>;
}
