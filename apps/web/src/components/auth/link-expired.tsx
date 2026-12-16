'use client';
import {useLocale} from 'next-intl';
import {Link} from '@/i18n/navigation';
import {WhatsAppChatLink} from '@/components/whatsapp-chat-link';
import {AuthFrame} from './auth-page';

export function LinkExpired() {
  const ar = useLocale() === 'ar';
  return <AuthFrame><div className="auth-flow">
    <header className="auth-head"><h1>{ar ? 'انتهت صلاحية هذا الرابط' : 'This link has expired'}</h1><p>{ar ? 'لحماية حسابك، يعمل رابط واتساب مرة واحدة ولمدة 15 دقيقة. احصل على رابط جديد أو ادخل برمز.' : 'To keep your account safe, a WhatsApp link works once and for 15 minutes. Get a new one, or use a code.'}</p></header>
    <div className="auth-form"><Link className="auth-submit" href="/sign-in">{ar ? 'الدخول برمز' : 'Sign in with a code'}</Link>
      <WhatsAppChatLink className="auth-other" label={['Get a new link on WhatsApp', 'احصل على رابط جديد عبر واتساب']} message="login"/></div>
  </div></AuthFrame>;
}
