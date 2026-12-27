/** The live home page, for people looking for a home (GEM-01/02/17). The page for agencies is /for-agencies. */
import type {ReactNode} from 'react';
import Image from 'next/image';
import {ChevronRight} from 'lucide-react';
import {Link} from '@/i18n/navigation';
import {HomeRow} from '@/components/public/home-row';
import {HomeSearch} from '@/components/public/home-search';
import {HomesUnavailable} from '@/components/public/homes-unavailable';
import {initials, PropertyCard} from '@/components/public/property-card';
import {mediaSrc} from '@/lib/frappe/client';
import type {PublicProperty} from '@/lib/frappe-repository';
import {filterHomes, homeAdvertisers, homeAreas, homesHref, homeTypes, newestFirst, portalCounts, quickSearches} from '@/lib/homes';
import {pick, type MarketingLocale} from '@/lib/marketing-content';
import {placeName} from '@/lib/place-names';
import {publicGet, publicHomes} from '@/lib/server/frappe';
import {sitePhotos} from '@/lib/site-photos';
import {MarketingLayout, SectionHeading, TextLink} from './marketing-layout';

type Branding = {logo: string | null};
/** Approved photos of an area. Other areas show a home that is published there. */
const areaPhotos: ReadonlyMap<string, string> = new Map([['West Bay', sitePhotos.properties.src]]);
const ROW = 8, FULL_LINE = 4, TILES = 7;
const cheapestRent = {purpose: 'rent', sort: 'price-low'} as const;

function Homes({homes, locale, title, body, href, link, children}: {homes: PublicProperty[]; locale: MarketingLocale; title: string; body: string; href: string; link: string; children?: ReactNode}) {
  return <section className="mk-section hx-homes"><div className="container">
    <div className="mx-section-intro"><SectionHeading title={title} body={body}/><TextLink href={href}>{link}</TextLink></div>
    {children}
    <HomeRow>{homes.map(p => <li key={p.id}><PropertyCard p={p} ar={locale === 'ar'}/></li>)}</HomeRow>
  </div></section>;
}

/** The areas or advertisers that did not get a tile or card, so that none is hidden. */
const More = ({label, links}: {label: string; links: [href: string, name: string][]}) => links.length > 0 &&
  <nav className="hx-more" aria-label={label}><span>{label}</span>{links.map(([href, name]) => <Link key={href} href={href}><bdi>{name}</bdi></Link>)}</nav>;

export async function HomesHome({locale}: {locale: MarketingLocale}) {
  const t = (en: string, ar: string) => pick(locale, [en, ar]);
  const loaded = await publicHomes(), homes = loaded?.homes ?? [];
  const areas = homeAreas(homes), advertisers = homeAdvertisers(homes), searches = quickSearches(homes), portals = portalCounts(homes);
  const brands = await Promise.all(advertisers.slice(0, ROW).map(async a => ({...a, branding: await publicGet<Branding>('aqarpro.api.public.get_branding', {organization: a.id})})));
  const rent = homes.filter(p => p.purpose === 'rent'), sale = homes.filter(p => p.purpose === 'sale');
  // The server sends a limited number of homes, so a full answer means "at least this many".
  const count = (n: number) => `${n}${n && loaded?.more ? '+' : ''}`;
  const numbers = [
    [homesHref({purpose: 'rent'}), count(rent.length), t('Homes to rent', 'عقارات للإيجار')],
    [homesHref({purpose: 'sale'}), count(sale.length), t('Homes for sale', 'عقارات للبيع')],
    ['#agencies', count(advertisers.length), t('Agencies and owners', 'وكالات وملاك')],
    ['#areas', count(areas.length), t('Areas with homes', 'مناطق فيها عقارات')],
  ].filter(([, number]) => number !== '0');
  const guides = [
    {photo: sitePhotos.marketing, href: '/how-it-works', title: t('How AqarPro works', 'كيف يعمل عقار برو'), body: t('Follow one property from the first details to the first enquiry.', 'تابع عقارًا واحدًا من أول التفاصيل إلى أول استفسار.')},
    {photo: sitePhotos.broker, href: '/faq', title: t('Questions and answers', 'أسئلة وأجوبة'), body: t('Languages, channels, plans and what is connected today.', 'اللغات والقنوات والباقات وما هو متصل اليوم.')},
    {photo: sitePhotos.owner, href: '/resources', title: t('Why clear details matter', 'لماذا تهم التفاصيل الواضحة'), body: t('One record keeps the price, place and size the same everywhere.', 'سجل واحد يُبقي السعر والموقع والمساحة متطابقة في كل مكان.')},
  ];
  const steps = [
    [t('Create your account', 'أنشئ حسابك'), t('Use a mobile number or email. AqarPro checks your documents before you publish.', 'استخدم رقم جوال أو بريدًا. يتحقق عقار برو من مستنداتك قبل النشر.')],
    [t('Add your property', 'أضف عقارك'), t('Price, location, permit number and at least three photos.', 'السعر والموقع ورقم التصريح وثلاث صور على الأقل.')],
    [t('Choose portals and approve', 'اختر البوابات ووافق'), t('Nothing is published before you approve it. Enquiries come to your inbox.', 'لا يُنشر شيء قبل موافقتك. وتصل الاستفسارات إلى صندوقك.')],
  ];
  return <MarketingLayout><div className="hx-home">
    <section className="hx-hero">
      <div className="hx-hero-photo"><Image src={sitePhotos.hero.src} alt={pick(locale, sitePhotos.hero.alt)} fill sizes="100vw" loading="eager" fetchPriority="high"/></div>
      <div className="container">
        <Link className="hx-offer" href="/for-agencies">{t('Agencies and owners: start with a free trial', 'للوكالات والملاك: ابدأ بفترة تجريبية مجانية')}</Link>
        <h1>{t('Find your next', 'اعثر على')}<br/>{t('home in Qatar.', 'بيتك القادم في قطر.')}</h1>
        <p>{t('Homes to rent and buy, published by the agencies and owners behind them.', 'عقارات للإيجار والبيع، تنشرها الوكالات والملاك المسؤولون عنها.')}</p>
        <HomeSearch locale={locale} types={homeTypes(homes)}/>
      </div>
    </section>

    {homes.length > 0 && <nav className="hx-numbers" aria-label={t('Homes on AqarPro today', 'العقارات على عقار برو اليوم')}><ul className="container">
      {numbers.map(([href, number, label]) => <li key={href}><Link href={href}><strong>{number}</strong><span>{label}</span></Link></li>)}
    </ul></nav>}

    {homes.length > 0
      ? <Homes homes={newestFirst(homes).slice(0, ROW)} locale={locale} title={t('Recently added', 'أضيفت مؤخرًا')} body={t('The newest homes from the agencies and owners who use AqarPro.', 'أحدث العقارات من الوكالات والملاك الذين يستخدمون عقار برو.')} href={homesHref({sort: 'newest'})} link={t('All homes, newest first', 'كل العقارات، الأحدث أولًا')}>
        {portals.length > 0 && <nav className="hx-portals" aria-labelledby="hx-portals"><span id="hx-portals">{t('By platform', 'حسب المنصة')}</span>
          {portals.map(({id, name, count: added}) => <Link key={id} href={homesHref({portal: id, sort: 'newest'})}><bdi>{name}</bdi> <b><span className="sr-only">{t('Homes:', 'عدد العقارات:')} </span>{count(added)}</b></Link>)}</nav>}
      </Homes>
      : <section className="mk-section" id="areas"><div className="container" id="agencies">{loaded
        ? <div className="hx-none"><h2>{t('No homes are published right now.', 'لا توجد عقارات منشورة الآن.')}</h2></div>
        : <HomesUnavailable/>}</div></section>}

    {searches.length > 2 && <section className="mk-section hx-quick"><div className="container">
      <SectionHeading title={t('Start with what matters to you', 'ابدأ بما يهمك')} body={t('Each one opens the homes that match today.', 'يفتح كل خيار العقارات المطابقة اليوم.')}/>
      <ul>{searches.map(({query, title, body, count: found}) => <li key={title[0]}><Link href={homesHref(query)}>
        <h3>{pick(locale, title)}</h3><p>{pick(locale, body)}</p><span><span className="sr-only">{t('Homes found:', 'عدد العقارات:')} </span>{count(found)}<ChevronRight size={18} aria-hidden="true"/></span>
      </Link></li>)}</ul>
    </div></section>}

    {areas.length > 0 && <section className="mk-section hx-areas" id="areas"><div className="container">
      <div className="mx-section-intro"><SectionHeading title={t('Homes by area', 'العقارات حسب المنطقة')} body={t('Where the homes on AqarPro are today.', 'أين توجد العقارات على عقار برو اليوم.')}/></div>
      <ul data-tiles={Math.min(areas.length, TILES)}>{areas.slice(0, TILES).map(area => {
        const photo = areaPhotos.get(area.name) ?? mediaSrc(area.photo);
        return <li key={area.name}><Link href={homesHref({area: area.name})}>
          {photo && <Image src={photo} alt="" fill sizes="(max-width: 760px) 100vw, (max-width: 1100px) 50vw, 820px"/>}
          <div><h3><bdi>{placeName(area.name, locale === 'ar')}</bdi></h3><dl>{([[t('To rent', 'للإيجار'), area.rent], [t('For sale', 'للبيع'), area.sale]] as const).map(([label, n]) => n > 0 && <div key={label}><dt>{label}</dt><dd>{count(n)}</dd></div>)}</dl></div>
        </Link></li>;
      })}</ul>
      <More label={t('More areas', 'مناطق أخرى')} links={areas.slice(TILES).map(area => [homesHref({area: area.name}), placeName(area.name, locale === 'ar')])}/>
    </div></section>}

    {sale.length >= FULL_LINE
      ? <Homes homes={sale.slice(0, ROW)} locale={locale} title={t('Homes for sale', 'عقارات للبيع')} body={t('Published homes you can buy.', 'عقارات منشورة متاحة للشراء.')} href={homesHref({purpose: 'sale'})} link={t('View all for sale', 'كل العقارات للبيع')}/>
      : rent.length >= FULL_LINE && <Homes homes={filterHomes(rent, cheapestRent).slice(0, ROW)} locale={locale} title={t('Homes to rent by price', 'عقارات للإيجار حسب السعر')} body={t('Starting with the lowest rent.', 'بدءًا من أقل إيجار.')} href={homesHref(cheapestRent)} link={t('View all to rent', 'كل العقارات للإيجار')}/>}

    {brands.length > 0 && <section className="mk-section hx-agencies" id="agencies"><div className="container">
      <div className="mx-section-intro"><SectionHeading title={t('Agencies and owners on AqarPro', 'وكالات وملاك على عقار برو')} body={t('Each one has homes published today. Check a company’s licence before you pay anyone.', 'لكل منهم عقارات منشورة اليوم. تحقق من ترخيص الشركة قبل أي دفع.')}/><TextLink href="/for-agencies">{t('Join as an agency', 'انضم كوكالة')}</TextLink></div>
      <ul>{brands.map(({id, name, count: published, areas: places, branding}) => {
        const logo = mediaSrc(branding?.logo);
        return <li key={id}><Link href={homesHref({agency: id})}>
          {logo ? <Image className="hx-mark" src={logo} alt="" width={56} height={56}/> : <span className="hx-mark" aria-hidden="true">{initials(name)}</span>}
          <h3><bdi>{name}</bdi></h3>
          <p>{t(published === 1 ? '1 home' : `${count(published)} homes`, `عدد العقارات: ${count(published)}`)}</p>
          <p>{places.slice(0, 3).map((place, i) => <span key={place}>{i > 0 && t(', ', '، ')}<bdi>{placeName(place, locale === 'ar')}</bdi></span>)}</p>
        </Link></li>;
      })}</ul>
      <More label={t('More agencies and owners', 'وكالات وملاك آخرون')} links={advertisers.slice(ROW).map(({id, name}) => [homesHref({agency: id}), name])}/>
    </div></section>}

    <section className="mk-section hx-guides"><div className="container">
      <SectionHeading title={t('Good to know', 'معلومات تفيدك')} body={t('Short guides to the website and how homes are published on it.', 'أدلة قصيرة عن الموقع وكيف تُنشر العقارات عليه.')}/>
      <ul>{guides.map(({photo, href, title, body}) => <li key={href}><Link href={href}>
        <div><Image src={photo.src} alt="" fill sizes="(max-width: 760px) 100vw, 410px"/></div><h3>{title}</h3><p>{body}</p><span>{t('Read more', 'اقرأ المزيد')}</span>
      </Link></li>)}</ul>
    </div></section>

    <section className="mk-section hx-list"><div className="container">
      <div className="hx-list-panel">
        <div className="hx-list-photo"><Image src={sitePhotos.closing.src} alt={pick(locale, sitePhotos.closing.alt)} fill sizes="(max-width: 1000px) 100vw, 560px"/></div>
        <div className="hx-list-text">
          <SectionHeading title={t('List your property on AqarPro', 'أعلن عن عقارك على عقار برو')} body={t('Rent it out or sell it. Start with a free trial, no card needed.', 'أجّره أو بِعه. ابدأ بفترة تجريبية مجانية، دون بطاقة.')}/>
          <ol>{steps.map(([title, body]) => <li key={title}><h3>{title}</h3><p>{body}</p></li>)}</ol>
          <Link href="/register?as=advertise" className="mk-button mk-primary">{t('List a property', 'أعلن عن عقار')}</Link>
        </div>
      </div>
      <div className="hx-pair">
        <div><h2>{t('Have a question?', 'لديك سؤال؟')}</h2><p>{t('Ask us about a home, a listing or your account.', 'اسألنا عن عقار أو إعلان أو عن حسابك.')}</p><Link href="/contact" className="mk-button mk-outline">{t('Contact us', 'تواصل معنا')}</Link></div>
        <div><h2>{t('For agencies', 'للوكالات')}</h2><p>{t('Listings, marketing and enquiries in one place for your whole team.', 'الإعلانات والتسويق والاستفسارات في مكان واحد لكل فريقك.')}</p><Link href="/for-agencies" className="mk-button mk-outline">{t('See AqarPro for agencies', 'عقار برو للوكالات')}</Link></div>
      </div>
    </div></section>
  </div></MarketingLayout>;
}
