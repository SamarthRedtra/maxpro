'use client';
/** The full-page frame around the sign-in flow: form on one side, a home on the other. */
import dynamic from 'next/dynamic';
import {LoaderCircle, X} from 'lucide-react';
import Image from 'next/image';
import {useLocale} from 'next-intl';
import {useSearchParams} from 'next/navigation';
import {useCallback} from 'react';
import {BrandMark, LanguageLink} from '@/components/marketing/site-header';
import {Link} from '@/i18n/navigation';
import type {AccountType} from '@/lib/frappe-repository';

// Every page links here, so Next.js prefetches this page everywhere. Kept apart, the form and its phone library (180 KB)
// do not travel with the browser demo, which never shows them. No server rendering: a form that shows before its code
// is there loses what people type.
const AuthFlow = dynamic(() => import('./auth-flow').then(m => m.AuthFlow), {ssr: false, loading: Waiting});

function Waiting() {
  return <p className="auth-waiting" role="status"><LoaderCircle className="auth-spin" size={24} aria-hidden="true"/><span className="sr-only">{useLocale() === 'ar' ? 'جارٍ التحميل…' : 'Loading…'}</span></p>;
}

// Freelancers can join (meeting 17.12.26, point 4), and developers too (openspec 0035).
const ACCOUNT_TYPES: AccountType[] = ['seeker', 'landlord', 'agency', 'broker', 'developer', 'property-manager'];
const SOCIAL_ERRORS: Record<string, [string, string]> = {
  cancelled: ['Nothing was shared. Choose another way to continue.', 'لم تتم مشاركة أي شيء. اختر طريقة أخرى للمتابعة.'],
  expired: ['That took too long. Please try again.', 'استغرق ذلك وقتًا طويلًا. حاول مرة أخرى.'],
  failed: ['That did not work. Use your mobile or email instead.', 'لم ينجح ذلك. استخدم جوالك أو بريدك.'],
};

/** Same-site paths only. */
export const safePath = (path: string | null) => (path && /^\/(?![/\\])/.test(path) ? path : null);

export function AuthFrame({children}: {children: React.ReactNode}) {
  const ar = useLocale() === 'ar';
  return <div className="auth-page">
    <div className="auth-side">
      <header className="auth-top"><Link href="/" aria-label={ar ? 'الرئيسية لعقار برو' : 'AqarPro home'}><BrandMark/></Link><span><LanguageLink/><Link href="/" className="auth-close" aria-label={ar ? 'إغلاق' : 'Close'}><X size={20}/></Link></span></header>
      <main id="main-content">{children}</main>
      <footer className="auth-foot"><Link href="/terms">{ar ? 'الشروط' : 'Terms'}</Link><Link href="/privacy">{ar ? 'الخصوصية' : 'Privacy'}</Link><Link href="/contact">{ar ? 'المساعدة' : 'Help'}</Link></footer>
    </div>
    <div className="auth-view" aria-hidden="true"><div><Image src="/demo-media/exterior.jpg" alt="" fill priority sizes="(max-width: 1023px) 1px, 50vw"/><p>{ar ? 'بيتك القادم في قطر يبدأ من هنا.' : 'Your next home in Qatar starts here.'}</p></div></div>
  </div>;
}

export function AuthPage({register = false}: {register?: boolean}) {
  const locale = useLocale();
  const ar = locale === 'ar';
  const params = useSearchParams();
  const next = safePath(params.get('next'));
  const asked = params.get('as') as AccountType | null;
  const accountType = asked && ACCOUNT_TYPES.includes(asked) ? asked : undefined;
  const problem = SOCIAL_ERRORS[params.get('error') ?? ''];
  // A full page load on purpose: it starts the workspace with a clean store and the new cookie.
  const onDone = useCallback(({home}: {home: string}) => {window.location.assign(next ?? `/${locale}${home}`);}, [next, locale]);
  return <AuthFrame><AuthFlow key={params.get('ticket') ?? ''} accountType={accountType} advertising={params.get('as') === 'advertise' || Boolean(next?.match(/^\/(en|ar)\/workspace/))} ticket={params.get('ticket')} initialIdentifier={params.get('mobile') ?? params.get('email') ?? ''} next={next ?? ''} notice={problem?.[ar ? 1 : 0]} onDone={onDone}
    title={register ? (ar ? 'أنشئ حسابك' : 'Create your account') : undefined}
    intro={register ? (ar ? 'أدخل جوالك أو بريدك. إن كان لديك حساب فسندخلك إليه.' : 'Start with your mobile or email. If you already have an account, we sign you in.') : undefined}/></AuthFrame>;
}
