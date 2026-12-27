'use client';
import {modeText} from '@/lib/live-copy';
import {pricingVisible} from '@/lib/pricing-visibility';
import Link from 'next/link';
import Image from 'next/image';
import {ChevronDown,Globe2,Heart,Menu,X} from 'lucide-react';
import {useLocale} from 'next-intl';
import {usePathname,useRouter} from 'next/navigation';
import {Fragment,useEffect,useRef,useState} from 'react';
import {Link as LocaleLink} from '@/i18n/navigation';
import {isFrappeMode} from '@/lib/data-mode';
import {featureLinks,pick,publicBrand} from '@/lib/marketing-content';
import {useSession} from '@/lib/session-store';
export function BrandMark({onDark=false}:{onDark?:boolean}){
 return <span className="brand"><Image className="brand-logo" src={onDark?publicBrand.logoOnDark:publicBrand.logo} alt={publicBrand.logoAlt} width={1275} height={380} sizes="148px"/></span>;
}
export function LanguageLink(){const locale=useLocale(),pathname=usePathname(),router=useRouter(),nextLocale=locale==='ar'?'en':'ar';const path=pathname.replace(/^\/(en|ar)(?=\/|$)/,`/${nextLocale}`);return <Link href={path} className="language-link" lang={nextLocale} onClick={e=>{e.preventDefault();router.push(`${path}${window.location.search}${window.location.hash}`)}} aria-label={nextLocale==='ar'?'Switch to Arabic':'Switch to English'}><Globe2 size={16}/><span>{nextLocale==='ar'?'العربية':'English'}</span></Link>}
export function SiteHeader(){
 const locale=useLocale(),ar=locale==='ar',t=(en:string,arabic:string)=>modeText(en,arabic,ar);
 const [expanded,setExpanded]=useState(false),[scrolled,setScrolled]=useState(false);
 const dialog=useRef<HTMLDialogElement>(null),trigger=useRef<HTMLButtonElement>(null),header=useRef<HTMLElement>(null);
 const pathname=usePathname();
 const {session}=useSession(),signedIn=Boolean(session?.authenticated),member=Boolean(session?.memberships.length||session?.user?.platformAdmin);
 useEffect(()=>{const update=()=>setScrolled(window.scrollY>24);update();window.addEventListener('scroll',update,{passive:true});return()=>window.removeEventListener('scroll',update)},[]);
 useEffect(()=>{if(!expanded)return;const node=dialog.current,returnFocus=trigger.current,previous=document.body.style.overflow;node?.showModal();document.body.style.overflow='hidden';return()=>{node?.close();document.body.style.overflow=previous;returnFocus?.focus()}},[expanded]);
 useEffect(()=>{const close=(e:PointerEvent)=>{if(!header.current?.querySelector('.mk-nav-disclosure')?.contains(e.target as Node))header.current?.querySelectorAll('details[open]').forEach(d=>d.removeAttribute('open'))};document.addEventListener('pointerdown',close);return()=>document.removeEventListener('pointerdown',close)},[]);
 const link=(href:string,label:string)=> <LocaleLink href={href} aria-current={pathname===`/${locale}${href}`?'page':undefined} onClick={()=>{setExpanded(false);header.current?.querySelectorAll('details[open]').forEach(d=>d.removeAttribute('open'))}}>{label}</LocaleLink>;
 const homes=[['/properties?purpose=rent',t('Rent','إيجار')],['/properties?purpose=sale',t('Buy','شراء')],['/projects',t('New projects','مشاريع جديدة')],['/#areas',t('Areas','المناطق')],['/#agencies',t('Find an agency','ابحث عن وكالة')]] as const;
 return <header ref={header} className={`site-header mk-header ${scrolled?'is-scrolled':''}`} onKeyDown={e=>{if(e.key==='Escape'){const details=header.current?.querySelector('details[open]');details?.removeAttribute('open');(details?.querySelector('summary') as HTMLElement)?.focus()}}}>
  <a className="mk-skip" href="#main-content">{t('Skip to content','انتقل إلى المحتوى')}</a>
  <div className="container header-inner"><LocaleLink href="/" className="logo-link" aria-label={t('AqarPro home','الرئيسية لعقار برو')}><BrandMark/></LocaleLink>
   <nav className="desktop-nav" aria-label={t('Main navigation','التنقل الرئيسي')}>
    {isFrappeMode&&homes.map(([href,label])=><Fragment key={href}>{link(href,label)}</Fragment>)}
    <details className="mk-nav-disclosure"><summary aria-current={['/features/','/solutions','/for-agencies'].some(part=>pathname.includes(part))?'true':undefined}>{isFrappeMode?t('For agencies','للوكالات'):t('Platform','المنصة')}<ChevronDown size={14}/></summary><div>{isFrappeMode&&link('/for-agencies',t('AqarPro for agencies','عقار برو للوكالات'))}{link('/solutions',t('Platform overview','نظرة على المنصة'))}{featureLinks.map(f=><span key={f.slug}>{link(`/features/${f.slug}`,pick(locale,f.title))}</span>)}{link('/solutions/agencies',isFrappeMode?t('An agency day','يوم في وكالة'):t('For agencies','للوكالات'))}{isFrappeMode&&link('/integrations',t('Integrations','التكاملات'))}{link('/roadmap',t('What comes next','ما القادم'))}</div></details>
    {!isFrappeMode&&<>{link('/how-it-works',t('How it works','كيف تعمل المنصة'))}{link('/features/ai-assistance',t('AI capabilities','قدرات المساعدة الذكية'))}{link('/integrations',t('Integrations','التكاملات'))}</>}{pricingVisible&&link('/pricing',t('Pricing','الأسعار'))}
   </nav><div className="header-actions"><LanguageLink/>{isFrappeMode?<><LocaleLink href="/account#saved" className="header-saved" aria-label={t('Saved homes','العقارات المحفوظة')}><Heart size={19} aria-hidden="true"/></LocaleLink><LocaleLink href={member?'/workspace':signedIn?'/account':'/register?as=advertise'} className="mk-button mk-primary header-cta">{member?t('Workspace','مساحة العمل'):t('List a property','أعلن عن عقار')}</LocaleLink><LocaleLink href={signedIn?'/account':'/sign-in'} className="mk-button header-account">{signedIn?t('Account','حسابي'):t('Sign in','الدخول')}</LocaleLink></>:<><LocaleLink href="/sign-in" className="header-sign-in">{t('Sign in','الدخول')}</LocaleLink><LocaleLink href="/sign-in" className="mk-button mk-primary header-cta">{t('Explore demo','استكشف التجربة')}</LocaleLink></>}<button ref={trigger} type="button" className="mobile-menu-toggle" onClick={()=>setExpanded(true)} aria-label={t('Open navigation','فتح القائمة')} aria-haspopup="dialog" aria-expanded={expanded} aria-controls="marketing-mobile-menu"><Menu size={23}/></button></div>
  </div>
  <dialog ref={dialog} id="marketing-mobile-menu" className="mk-mobile-dialog" aria-label={t('Mobile navigation','قائمة التنقل')} onKeyDown={e=>{if(e.key!=='Tab')return;const controls=Array.from(e.currentTarget.querySelectorAll<HTMLElement>('a[href],button:not([disabled])'));const first=controls[0],last=controls[controls.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus()}}} onCancel={e=>{e.preventDefault();setExpanded(false)}} onClick={e=>{if(e.target===e.currentTarget)setExpanded(false)}}>
   <div className="mk-mobile-top"><BrandMark/><button type="button" autoFocus aria-label={t('Close navigation','إغلاق القائمة')} onClick={()=>setExpanded(false)}><X size={24}/></button></div>
   <nav aria-label={t('Mobile navigation','التنقل على الهاتف')}>{isFrappeMode?<>{homes.map(([href,label])=><Fragment key={href}>{link(href,label)}</Fragment>)}<div className="mk-mobile-account"><LocaleLink className="mk-button mk-primary" href={member?'/workspace':signedIn?'/account':'/register?as=advertise'} onClick={()=>setExpanded(false)}>{member?t('Workspace','مساحة العمل'):t('List a property','أعلن عن عقار')}</LocaleLink><LocaleLink className="mk-button header-account" href={signedIn?'/account':'/sign-in'} onClick={()=>setExpanded(false)}>{signedIn?t('Account','حسابي'):t('Sign in','الدخول')}</LocaleLink></div>{link('/for-agencies',t('AqarPro for agencies','عقار برو للوكالات'))}</>:<>{link('/solutions',t('Platform overview','نظرة على المنصة'))}{link('/solutions/agencies',t('For agencies','للوكالات'))}</>}<span className="mk-label">{t('Features','المزايا')}</span>{featureLinks.map(f=><span className="mk-mobile-feature" key={f.slug}>{link(`/features/${f.slug}`,pick(locale,f.title))}</span>)}{link('/integrations',t('Integrations','التكاملات'))}{pricingVisible&&link('/pricing',t('Pricing','الأسعار'))}{link('/how-it-works',t('How it works','كيف تعمل المنصة'))}{link('/roadmap',t('What comes next','ما القادم'))}{!isFrappeMode&&<>{link('/sign-in',t('Return to a demo agency','العودة إلى وكالة تجريبية'))}{link('/register',t('Create a demo agency','إنشاء وكالة تجريبية'))}</>}</nav>
   {!isFrappeMode&&<p className="mk-fine">{t('Fictional prototype · no live connections','نموذج خيالي · لا توجد اتصالات فعلية')}</p>}
  </dialog>
 </header>;
}
