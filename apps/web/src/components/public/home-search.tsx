import {Search, SlidersHorizontal} from 'lucide-react';
import Form from 'next/form';
import {getPathname} from '@/i18n/navigation';
import {propertyTypeAr} from '@/lib/crm-productivity';
import type {HomeQuery} from '@/lib/homes';
import {pick, type MarketingLocale} from '@/lib/marketing-content';

/** The search bar on the home page and above the results. A plain GET form, so it also works before the scripts load. */
export function HomeSearch({locale, types, query = {purpose: 'rent'}}: {locale: MarketingLocale; types: string[]; query?: HomeQuery}) {
  const t = (en: string, ar: string) => pick(locale, [en, ar]), money = (n: number) => n.toLocaleString('en-US');
  const filters = [query.type, query.beds, query.max, query.sort].filter(Boolean).length;
  // Not fields of their own, but a new search keeps them.
  const kept = {area: query.area, agency: query.agency, amenity: query.amenity, furnished: query.furnished && '1', portal: query.portal};
  return <Form key={JSON.stringify(query)} action={getPathname({href: '/properties', locale})} className="hx-search" role="search" aria-label={t('Search homes', 'البحث عن عقار')}>
    <fieldset className="hx-tabs"><legend>{t('Rent or buy', 'إيجار أو شراء')}</legend>
      {([['rent', t('Rent', 'إيجار')], ['sale', t('Buy', 'شراء')], ['', t('All homes', 'كل العقارات')]] as const).map(([value, label]) =>
        <label key={value}><input type="radio" name="purpose" value={value} defaultChecked={(query.purpose ?? '') === value}/><span>{label}</span></label>)}
    </fieldset>
    <div className="hx-bar">
      <label className="hx-words"><Search size={20} aria-hidden="true"/><span>{t('Area, type or agency', 'المنطقة أو النوع أو الوكالة')}</span>
        <input type="search" name="q" defaultValue={query.q} maxLength={100} placeholder={t('Try: apartment in The Pearl', 'جرّب: شقة في اللؤلؤة')}/></label>
      <details className="hx-filters"><summary><SlidersHorizontal size={18} aria-hidden="true"/>{t('Filters', 'خيارات البحث')}{filters > 0 && <b>{filters}</b>}</summary>
        <div className="hx-panel">
          <label>{t('Type of home', 'نوع العقار')}<select className="ui-native-select" name="type" defaultValue={query.type ?? ''}><option value="">{t('Any type', 'كل الأنواع')}</option>
            {types.map(type => <option key={type} value={type}>{(locale === 'ar' && propertyTypeAr[type]) || type}</option>)}</select></label>
          <label>{t('Bedrooms', 'غرف النوم')}<select className="ui-native-select" name="beds" defaultValue={query.beds ?? ''}><option value="">{t('Any number', 'أي عدد')}</option>
            {[1, 2, 3, 4, 5].map(n => <option key={n} value={n}>{t(`${n} or more`, `${n} أو أكثر`)}</option>)}</select></label>
          <label>{t('Highest price (QAR)', 'أعلى سعر (ر.ق)')}<input className="ui-input" name="max" inputMode="numeric" defaultValue={query.max && money(query.max)} placeholder={t('Any price', 'أي سعر')}/></label>
          <label>{t('Order', 'الترتيب')}<select className="ui-native-select" name="sort" defaultValue={query.sort ?? ''}><option value="">{t('Usual order', 'الترتيب المعتاد')}</option><option value="newest">{t('Newest first', 'الأحدث أولًا')}</option>
            <option value="price-low">{t('Lowest price first', 'الأقل سعرًا أولًا')}</option><option value="price-high">{t('Highest price first', 'الأعلى سعرًا أولًا')}</option></select></label>
        </div>
      </details>
      {Object.entries(kept).map(([name, value]) => value && <input key={name} type="hidden" name={name} value={value}/>)}
      <button type="submit" className="mk-button mk-primary">{t('Search', 'ابحث')}</button>
    </div>
  </Form>;
}
