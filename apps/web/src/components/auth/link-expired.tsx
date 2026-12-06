'use client';
import {useLocale} from 'next-intl';
import {Link} from '@/i18n/navigation';
import {WhatsAppChatLink} from '@/components/whatsapp-chat-link';

export function LinkExpired(){
 const ar=useLocale()==='ar';
 return <main id="main-content"><section className="px-public-heading"><div className="container"><h1>{ar?'انتهت صلاحية رابط الدخول':'This sign-in link has expired'}</h1><p>{ar?'روابط الدخول من واتساب تُستخدم مرة واحدة وتنتهي بعد 15 دقيقة لحماية حسابك. حسابك سليم؛ احصل على رابط جديد.':'Links from WhatsApp work once and expire after 15 minutes to keep your account safe. Your account is fine; just get a new link.'}</p></div></section>
  <div className="container px-information-layout"><div className="px-info-form">
   <WhatsAppChatLink className="px-button px-button-dark" label={['Get a new link on WhatsApp','احصل على رابط جديد عبر واتساب']} message="login"/>
   <Link className="px-button px-button-outline" href="/sign-in">{ar?'تسجيل الدخول برمز البريد':'Sign in with an email code'}</Link>
  </div></div></main>;
}
