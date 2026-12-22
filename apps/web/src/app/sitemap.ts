import type {MetadataRoute} from 'next';
import {isFrappeMode} from '@/lib/data-mode';
import {homePath} from '@/lib/home-address';
import {publicMarketingRoutes,siteOrigin} from '@/lib/marketing-metadata';
import {publicHomes} from '@/lib/server/frappe';
/** Listings come and go: the map is made again when it is asked for and older than five minutes. */
export const revalidate=300;
export default async function sitemap():Promise<MetadataRoute.Sitemap>{
 const origin=siteOrigin;
 if(!origin)return [];
 const homes=isFrappeMode?(await publicHomes())?.homes??[]:[],href=(path:string)=>new URL(path,origin).href;
 return [...publicMarketingRoutes,...homes.map(homePath)].flatMap(path=>['en','ar'].map(locale=>({url:href(`/${locale}${path}`),alternates:{languages:{en:href(`/en${path}`),ar:href(`/ar${path}`)}}})));
}
