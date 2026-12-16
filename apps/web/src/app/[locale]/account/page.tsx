import {AccountPage} from '@/components/auth/account-page';
import {SiteFooter} from '@/components/marketing/site-footer';
import {SiteHeader} from '@/components/marketing/site-header';
import {redirect} from '@/i18n/navigation';
import {isFrappeMode} from '@/lib/data-mode';
import {publicMetadata} from '@/lib/marketing-metadata';

export default async function Page({params}: {params: Promise<{locale: string}>}) {
  // The demo has no accounts of its own.
  if (!isFrappeMode) redirect({href: '/sign-in', locale: (await params).locale});
  return <><SiteHeader/><AccountPage/><SiteFooter/></>;
}

export async function generateMetadata({params}: {params: Promise<{locale: string}>}) {
  const {locale} = await params;
  return publicMetadata(locale, '/account', ['Your account', 'حسابك'], ['Sign-in details, saved homes and enquiries.', 'بيانات الدخول والعقارات المحفوظة والاستفسارات.'], true);
}
