import {publicMetadata} from '@/lib/marketing-metadata';
import {SiteHeader} from '@/components/marketing/site-header';
import {SiteFooter} from '@/components/marketing/site-footer';
import {LinkExpired} from '@/components/auth/link-expired';

/** WhatsApp sign-in links are single use and last 15 minutes; aqarpro.api.session.whatsapp_login sends stale ones here. */
export default function Page(){return <><SiteHeader/><LinkExpired/><SiteFooter/></>;}

export async function generateMetadata({params}:{params:Promise<{locale:string}>}){const {locale}=await params;return publicMetadata(locale,'/link-expired',['Sign-in link expired','انتهت صلاحية رابط الدخول'],['Get a new sign-in link on WhatsApp or sign in with an email code.','احصل على رابط دخول جديد عبر واتساب أو سجّل الدخول برمز البريد.'],true);}
