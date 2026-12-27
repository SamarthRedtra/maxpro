import type {Metadata} from 'next';
import {pricingVisible} from '@/lib/pricing-visibility';
import {isFrappeMode} from './data-mode';
import {pick,publicBrand,type Bilingual} from './marketing-content';
/** The public address, fixed when the site is built (NEXT_PUBLIC_SITE_URL). Without it the live site names no address
 *  at all and stays out of search results; only the browser demo falls back to this computer. */
export const siteOrigin=process.env.NEXT_PUBLIC_SITE_URL?new URL(process.env.NEXT_PUBLIC_SITE_URL):isFrappeMode?null:new URL('http://localhost:3000');
export const publicMarketingRoutes=['',...(isFrappeMode?['/for-agencies']:[]),'/solutions','/how-it-works','/features/property-management','/features/publish-and-promote','/features/ai-assistance','/features/leads-and-inbox','/integrations','/solutions/agencies',...(pricingVisible?['/pricing']:[]),'/about','/contact','/faq','/resources','/roadmap','/properties',...(isFrappeMode?['/projects']:['/agencies'])];
export function publicMetadata(locale:string,path:string,title:Bilingual,description:Bilingual,noindex=false,image='/site/share.png'):Metadata{
 const name=`${pick(locale,title)} | ${publicBrand.name}`,body=pick(locale,description),robots={index:!!process.env.NEXT_PUBLIC_SITE_URL&&!noindex,follow:!noindex};
 if(!siteOrigin)return {title:name,description:body,robots};
 return {title:name,description:body,alternates:{canonical:`/${locale}${path}`,languages:{en:`/en${path}`,ar:`/ar${path}`,'x-default':`/en${path}`}},robots,openGraph:{type:'website',title:name,description:body,url:`/${locale}${path}`,locale:locale==='ar'?'ar_QA':'en_QA',alternateLocale:locale==='ar'?'en_QA':'ar_QA',siteName:publicBrand.name,images:[image==='/site/share.png'?{url:image,width:1200,height:630,alt:publicBrand.name}:image]},twitter:{card:'summary_large_image',title:name,description:body,images:[image]}};
}
