/** Public listings rendered from approved publishing snapshots (Frappe mode, GEM-17). */
import {getLocale} from 'next-intl/server';
import {Link} from '@/i18n/navigation';
import {SiteHeader} from '@/components/marketing/site-header';
import {SiteFooter} from '@/components/marketing/site-footer';
import type {PublicProperty} from '@/lib/frappe-repository';
import {EnquiryForm} from './enquiry-form';
import {mediaSrc} from '@/lib/frappe/client';
import {SaveHome} from './save-home';
import {propertyTypeAr} from '@/lib/crm-productivity';


const price = (p: PublicProperty, ar: boolean) => `${(p.price_qar ?? 0).toLocaleString(ar ? 'ar-QA' : 'en-QA')} ${ar ? 'ر.ق' : 'QAR'}${p.purpose === 'rent' ? (ar ? (p.rental_frequency === 'year' ? ' / سنة' : ' / شهر') : ` / ${p.rental_frequency ?? 'month'}`) : ''}`;

export async function LivePropertyList({items}: {items: PublicProperty[]}) {
  const ar = (await getLocale()) === 'ar';
  return (
    <>
      <SiteHeader/>
      <main id="main-content">
        <section className="px-public-heading"><div className="container"><h1>{ar ? 'عقارات منشورة' : 'Published properties'}</h1><p>{ar ? 'إعلانات معتمدة من مؤسسات موثقة على عقار برو.' : 'Approved listings from verified advertisers on AqarPro.'}</p></div></section>
        <section className="container px-property-search">
          <div className="px-public-results-head"><div><strong>{items.length} {ar ? 'عقار' : 'properties'}</strong></div></div>
          {!items.length && <div className="px-empty">{ar ? 'لا توجد عقارات منشورة حالياً.' : 'No published properties yet.'}</div>}
          <div className="px-data-grid">{items.map(p => (
            <div key={p.id} className="save-home-card"><Link href={`/properties/${p.id}`} className="px-media-card">
              <div style={{backgroundImage: p.images?.[0] ? `url(${mediaSrc(p.images[0])})` : undefined}}/>
              <strong dir="auto">{ar ? p.title_ar || p.title_en : p.title_en}</strong>
              <span><bdi>{p.district}</bdi>{ar ? '، ' : ', '}<bdi>{p.city}</bdi> · <bdi>{p.bedrooms} {ar ? 'غرف' : 'bd'}</bdi> · <bdi>{p.area_sqm ?? 0} {ar ? 'م²' : 'm²'}</bdi></span>
              <span className="px-media-price">{price(p, ar)}</span>
            </Link><SaveHome id={p.id} title={(ar && p.title_ar) || p.title_en}/></div>
          ))}</div>
        </section>
      </main>
      <SiteFooter/>
    </>
  );
}

export async function LivePropertyDetail({p}: {p: PublicProperty}) {
  const ar = (await getLocale()) === 'ar';
  return (
    <>
      <SiteHeader/>
      <main id="main-content" className="container px-public-detail">
        <div className="px-public-breadcrumb"><Link href="/properties">{ar ? 'العقارات' : 'Properties'}</Link> / <span>{p.reference}</span></div>
        <div className="px-public-detail-title"><div><h1 dir="auto">{ar ? p.title_ar || p.title_en : p.title_en}</h1><p>{p.district}, {p.city}</p></div><div className="px-property-main-price">{price(p, ar)}<SaveHome label id={p.id} title={(ar && p.title_ar) || p.title_en}/></div></div>
        <div className="px-property-hero-grid">
          <div className="px-public-main-photo" role="img" aria-label={(ar && p.title_ar) || p.title_en} style={{backgroundImage: p.images?.[0] ? `url(${mediaSrc(p.images[0])})` : undefined}}/>
          <div className="px-public-secondary-photos">{(p.images ?? []).slice(1, 3).map((u, i) => <div key={u} role="img" aria-label={ar ? `صورة ${i + 2}` : `Photo ${i + 2}`} style={{backgroundImage: `url(${mediaSrc(u)})`}}/>)}</div>
        </div>
        <div className="px-property-page-grid">
          <div>
            <div className="px-property-feature-line"><span><b>{p.bedrooms}</b> {ar ? 'غرف' : 'beds'}</span><span><b>{p.bathrooms}</b> {ar ? 'حمامات' : 'baths'}</span><span><b>{p.area_sqm ?? 0}</b> {ar ? 'م²' : 'm²'}</span><span><b>{(ar && propertyTypeAr[p.property_type ?? '']) || p.property_type}</b></span></div>
            <div className="px-property-editorial"><p dir="auto">{ar ? p.description_ar || p.description_en : p.description_en}</p></div>
          </div>
          <aside className="px-public-enquiry">
            <div className="px-advertiser-identity"><span><strong>{p.advertiser?.name}</strong><small>{p.reference}</small></span></div>
            <h3>{ar ? 'استفسر عن هذا العقار' : 'Enquire about this property'}</h3>
            <EnquiryForm propertyId={p.id}/>
          </aside>
        </div>
      </main>
      <SiteFooter/>
    </>
  );
}
