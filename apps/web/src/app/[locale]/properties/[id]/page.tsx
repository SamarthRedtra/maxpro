import {publicMetadata} from '@/lib/marketing-metadata';
import {notFound} from 'next/navigation';
import {listings} from '@/lib/prototype-data';
import {PublicProperty} from '@/components/prototype/public-pages';
import {LocalPropertyPreview} from '@/components/agency/local-property-preview';
import {MarketingLayout} from '@/components/marketing/marketing-layout';
import {HomesUnavailable} from '@/components/public/homes-unavailable';
import {ListingPage} from '@/components/public/listing-page';
import {isFrappeMode} from '@/lib/data-mode';
import {mediaSrc} from '@/lib/frappe/client';
import {homeId,homePath} from '@/lib/home-address';
import {homeStructuredData,homeSummary} from '@/lib/home-seo';
import {similarHomes} from '@/lib/homes';
import {publicHome,publicHomes} from '@/lib/server/frappe';
export default async function Page({params,searchParams}:{params:Promise<{locale:string;id:string}>;searchParams:Promise<{preview?:string}>}){
  const {locale,id}=await params;const {preview}=await searchParams;
  if(isFrappeMode){
    const [p,loaded]=await Promise.all([publicHome(homeId(id)),publicHomes()]);
    if(!p)return <MarketingLayout><div className="hd container"><HomesUnavailable/></div></MarketingLayout>;
    if(p==='missing')notFound();
    const data=homeStructuredData(p,locale==='ar');
    return <>{data&&<script type="application/ld+json" dangerouslySetInnerHTML={{__html:data}}/>}<ListingPage p={p} similar={similarHomes(p,loaded?.homes??[])}/></>;
  }
  if(preview==='local'||/^DEMO-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))return <LocalPropertyPreview id={id}/>;
  if(!listings.some(x=>x.id===id))notFound();
  return <PublicProperty id={id}/>;
}

export async function generateMetadata({params}:{params:Promise<{locale:string;id:string}>}){
  const {locale,id}=await params;
  if(isFrappeMode){
    const p=await publicHome(homeId(id));
    // Not "noindex" when the server is busy: that would take a live listing out of search results.
    if(!p)return publicMetadata(locale,`/properties/${encodeURIComponent(id)}`,['Homes in Qatar','عقارات في قطر'],['Homes to rent and buy in Qatar.','عقارات للإيجار والبيع في قطر.']);
    if(p==='missing')return publicMetadata(locale,`/properties/${encodeURIComponent(id)}`,['Home not found','العقار غير موجود'],['This listing is not published on AqarPro.','هذا الإعلان غير منشور على عقار برو.'],true);
    return publicMetadata(locale,homePath(p),[p.title_en||p.title_ar,p.title_ar||p.title_en],[homeSummary(p,false),homeSummary(p,true)],false,mediaSrc(p.images?.[0])||undefined);
  }
  return publicMetadata(locale,`/properties/${encodeURIComponent(id)}`,["Sample property detail", "تفاصيل عقار نموذجي"],['Fictional demonstration record. Identity, availability and commercial facts are unverified.','سجل تجريبي خيالي. الهوية والتوفر والحقائق التجارية غير متحقق منها.'],true);
}
