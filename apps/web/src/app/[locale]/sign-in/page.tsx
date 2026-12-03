import {Suspense} from 'react';
import {publicMetadata} from '@/lib/marketing-metadata';
import {GeminiDemoProvider} from '@/components/gemini/demo-provider';
import {DemoEntry} from '@/components/agency/demo-entry';
import {SignInForm} from '@/components/auth/auth-forms';
import {SiteHeader} from '@/components/marketing/site-header';
import {SiteFooter} from '@/components/marketing/site-footer';
import {isFrappeMode} from '@/lib/data-mode';
export default function Page(){
  if(!isFrappeMode)return <GeminiDemoProvider><DemoEntry/></GeminiDemoProvider>;
  return <><SiteHeader/><Suspense><SignInForm/></Suspense><SiteFooter/></>;
}

export async function generateMetadata({params}:{params:Promise<{locale:string}>}){const {locale}=await params;return publicMetadata(locale,'/sign-in',["Enter a fictional agency", "ادخل وكالة خيالية"],['Fictional prototype preview. No live services, verified listings or real account access.','معاينة نموذج خيالي. لا توجد خدمات متصلة أو عقارات موثقة أو حسابات فعلية.'],true);}
