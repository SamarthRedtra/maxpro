import Image from 'next/image';
import {ArrowRight} from 'lucide-react';
import {Link} from '@/i18n/navigation';
import {SiteHeader} from './site-header';
import {SiteFooter} from './site-footer';
import {isFrappeMode} from '@/lib/data-mode';
import {demoLabel,pick,prototypeNote,type MarketingLocale} from '@/lib/marketing-content';
import {sitePhotos} from '@/lib/site-photos';
export {ProductShot} from './product-shot';
export function MarketingLayout({children}:{children:React.ReactNode}){return <><SiteHeader/><main id="main-content" className="mk-site">{children}</main><SiteFooter/></>}
export function DemoCTA({locale,secondary=false}:{locale:MarketingLocale;secondary?:boolean}){return <Link href={isFrappeMode?'/register?as=advertise':'/sign-in'} className={`mk-button ${secondary?'mk-outline':'mk-primary'}`}>{pick(locale,isFrappeMode?['Get started','ابدأ الآن']:demoLabel)}</Link>}
export function TextLink({href,children}:{href:string;children:React.ReactNode}){return <Link href={href} className="mk-text-link">{children}<ArrowRight size={17}/></Link>}
export function SectionHeading({index,title,body}:{index?:string;title:string;body?:string}){return <div className="mk-section-heading">{index&&<span className="mk-label">{index}</span>}<h2>{title}</h2>{body&&<p>{body}</p>}</div>}
export function PageHero({locale,eyebrow,title,body,children}:{locale:MarketingLocale;eyebrow:string;title:string;body:string;children?:React.ReactNode}){return <section className="mk-page-hero"><div className="container"><span className="mk-label">{eyebrow}</span><div className="mk-page-hero-grid"><h1>{title}</h1><div><p>{body}</p><DemoCTA locale={locale}/></div></div>{children}</div></section>}
export function FinalCTA({locale}:{locale:MarketingLocale}){return <section className="mk-final"><div className="container"><div className="mk-final-panel"><Image src={sitePhotos.closing.src} alt="" fill sizes="(max-width: 1320px) 100vw, 1240px"/><div><h2>{pick(locale,['Your next property.\nA better way to work.','عقارك التالي.\nوطريقة أفضل للعمل.'])}</h2><div className="mk-actions"><DemoCTA locale={locale}/><TextLink href={isFrappeMode?'/faq':'/contact'}>{pick(locale,isFrappeMode?['Questions & answers','أسئلة وأجوبة']:['Explore the contact preview','استكشف معاينة التواصل'])}</TextLink></div>{!isFrappeMode&&<p className="mk-fine">{pick(locale,prototypeNote)}</p>}</div></div></div></section>}
