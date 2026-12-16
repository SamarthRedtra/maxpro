import {Suspense} from 'react';
import {publicMetadata} from '@/lib/marketing-metadata';
import {GeminiDemoProvider} from '@/components/gemini/demo-provider';
import {DemoEntry} from '@/components/agency/demo-entry';
import {AuthPage} from '@/components/auth/auth-page';
import {isFrappeMode} from '@/lib/data-mode';
export default function Page(){
  if(isFrappeMode)return <Suspense><AuthPage register/></Suspense>;
  return <GeminiDemoProvider><DemoEntry register/></GeminiDemoProvider>;
}

export async function generateMetadata({params}:{params:Promise<{locale:string}>}){const {locale}=await params;if(isFrappeMode)return publicMetadata(locale,'/register',['Create your account','أنشئ حسابك'],['Create an AqarPro account with a mobile number or email.','أنشئ حسابك في عقار برو برقم الجوال أو البريد.'],true);return publicMetadata(locale,'/register',["Create a fictional demo agency", "أنشئ وكالة تجريبية خيالية"],['Fictional prototype preview. No live services, verified listings or real account access.','معاينة نموذج خيالي. لا توجد خدمات متصلة أو عقارات موثقة أو حسابات فعلية.'],true);}
