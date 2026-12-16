import {publicMetadata} from '@/lib/marketing-metadata';
import {GeminiDemoProvider} from '@/components/gemini/demo-provider';
import {DemoEntry} from '@/components/agency/demo-entry';
import {OnboardingWizard} from '@/components/auth/onboarding-wizard';
import {SiteHeader} from '@/components/marketing/site-header';
import {SiteFooter} from '@/components/marketing/site-footer';
import {isFrappeMode} from '@/lib/data-mode';
export default function Page(){
  if(isFrappeMode)return <><SiteHeader/><OnboardingWizard/><SiteFooter/></>;
  return <GeminiDemoProvider><DemoEntry register/></GeminiDemoProvider>;
}

export async function generateMetadata({params}:{params:Promise<{locale:string}>}){const {locale}=await params;return publicMetadata(locale,'/register',["Create a fictional demo agency", "أنشئ وكالة تجريبية خيالية"],['Fictional prototype preview. No live services, verified listings or real account access.','معاينة نموذج خيالي. لا توجد خدمات متصلة أو عقارات موثقة أو حسابات فعلية.'],true);}
