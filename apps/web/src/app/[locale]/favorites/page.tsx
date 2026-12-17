import {publicMetadata} from '@/lib/marketing-metadata';
import {SavedExperiences} from '@/components/prototype/extended';
import {isFrappeMode} from '@/lib/data-mode';
import {redirect} from '@/i18n/navigation';
export default async function Page({params}:{params:Promise<{locale:string}>}){
  if(isFrappeMode)redirect({href:'/account#saved',locale:(await params).locale});
  return <SavedExperiences mode='favorites'/>;
}

export async function generateMetadata({params}:{params:Promise<{locale:string}>}){const {locale}=await params;return publicMetadata(locale,'/favorites',["Saved fictional properties", "العقارات الخيالية المحفوظة"],['Fictional prototype preview. No live services, verified listings or real account access.','معاينة نموذج خيالي. لا توجد خدمات متصلة أو عقارات موثقة أو حسابات فعلية.'],true);}
