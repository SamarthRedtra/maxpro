import {publicMetadata} from '@/lib/marketing-metadata';
import {PublicProperties} from '@/components/prototype/public-pages';
import {LivePropertyList} from '@/components/public/live-properties';
import {isFrappeMode} from '@/lib/data-mode';
import {publicGet} from '@/lib/server/frappe';
import type {PublicProperty} from '@/lib/frappe-repository';
export default async function Page(){
  if(!isFrappeMode)return <PublicProperties/>;
  const items=await publicGet<PublicProperty[]>('aqarpro.api.public.list_properties',{limit:'60'});
  return <LivePropertyList items={items??[]}/>;
}

export async function generateMetadata({params}:{params:Promise<{locale:string}>}){const {locale}=await params;return publicMetadata(locale,'/properties',["Sample property showcase", "عرض عقارات نموذجية"],['Fictional prototype preview. No live services, verified listings or real account access.','معاينة نموذج خيالي. لا توجد خدمات متصلة أو عقارات موثقة أو حسابات فعلية.'],false);}
