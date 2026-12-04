import {InviteAccept} from '@/components/auth/auth-forms';
import {SiteHeader} from '@/components/marketing/site-header';
import {SiteFooter} from '@/components/marketing/site-footer';
import {isFrappeMode} from '@/lib/data-mode';
export default async function Page({params}:{params:Promise<{locale:string;token:string}>}){
  const {locale,token}=await params;
  if(isFrappeMode)return <><SiteHeader/><InviteAccept token={token}/><SiteFooter/></>;
  const ar=locale==='ar';
  return <><SiteHeader/><main id="main-content"><section className="px-public-heading"><div className="container"><h1>{ar?'دعوات الفريق':'Team invitations'}</h1><p>{ar?'قبول الدعوات متاح عند ربط المنصة بخادم AqarPro. هذه النسخة التجريبية المحلية لا ترسل دعوات.':'Accepting invitations is available when the workspace is connected to the AqarPro server. This local prototype does not send invitations.'}</p></div></section></main><SiteFooter/></>;
}
