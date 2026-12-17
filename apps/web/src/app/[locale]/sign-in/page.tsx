import {Suspense} from 'react';
import {publicMetadata} from '@/lib/marketing-metadata';
import {GeminiDemoProvider} from '@/components/gemini/demo-provider';
import {DemoEntry} from '@/components/agency/demo-entry';
import {AuthPage} from '@/components/auth/auth-page';
import {isFrappeMode} from '@/lib/data-mode';
export default function Page(){
  if(!isFrappeMode)return <GeminiDemoProvider><DemoEntry/></GeminiDemoProvider>;
  return <Suspense><AuthPage/></Suspense>;
}

export async function generateMetadata({params}:{params:Promise<{locale:string}>}){const {locale}=await params;if(isFrappeMode)return publicMetadata(locale,'/sign-in',['Sign in','تسجيل الدخول'],['Sign in or create your AqarPro account with a mobile number or email.','سجّل الدخول أو أنشئ حسابك في عقار برو برقم الجوال أو البريد.'],true);return publicMetadata(locale,'/sign-in',["Enter a fictional agency", "ادخل وكالة خيالية"],['Fictional prototype preview. No live services, verified listings or real account access.','معاينة نموذج خيالي. لا توجد خدمات متصلة أو عقارات موثقة أو حسابات فعلية.'],true);}
