'use client';
/** The units of a public project and the enquiry form beside them: asking about a unit fills in the form. */
import {useLocale} from 'next-intl';
import {createContext, useContext, useState} from 'react';
import {propertyTypeAr} from '@/lib/crm-productivity';
import {qar, statusNames, type PublicUnit} from '@/lib/projects';
import {EnquiryForm} from './enquiry-form';

const Choice = createContext<{unit: string; choose: (id: string) => void}>({unit: '', choose: () => undefined});
export function ProjectChoice({children}: {children: React.ReactNode}) {
  const [unit, choose] = useState('');
  return <Choice.Provider value={{unit, choose}}>{children}</Choice.Provider>;
}

const FIRST = 20;
export function UnitTable({units}: {units: PublicUnit[]}) {
  const ar = useLocale() === 'ar', t = (en: string, arabic: string) => ar ? arabic : en, {choose} = useContext(Choice);
  const [beds, setBeds] = useState(''), [open, setOpen] = useState(false), [all, setAll] = useState(false);
  const sizes = [...new Set(units.map(u => u.beds))].sort((a, b) => a - b);
  const found = units.filter(u => (!beds || u.beds === Number(beds)) && (!open || u.status === 'available')), shown = all ? found : found.slice(0, FIRST);
  return <>
    <div className="pj-filter">
      {sizes.length > 1 && <label>{t('Bedrooms', 'غرف النوم')}<select value={beds} onChange={e => setBeds(e.target.value)}><option value="">{t('Any', 'الكل')}</option>{sizes.map(n => <option key={n} value={n}>{n || t('Studio or none', 'استوديو أو بدون')}</option>)}</select></label>}
      <label><input type="checkbox" checked={open} onChange={e => setOpen(e.target.checked)}/>{t('Only available', 'المتاحة فقط')}</label>
      <span role="status">{t(found.length === 1 ? '1 unit' : `${found.length} units`, `عدد الوحدات: ${found.length}`)}</span>
    </div>
    {/* Rows become cards on a phone, so every cell carries its own label. */}
    <table className="pj-public-units"><thead><tr>{[t('Unit', 'الوحدة'), t('Type', 'النوع'), t('Floor', 'الطابق'), t('Bedrooms', 'غرف النوم'), t('Size', 'المساحة'), t('Price', 'السعر')].map(h => <th key={h} scope="col">{h}</th>)}<th scope="col"><span className="sr-only">{t('Ask', 'اسأل')}</span></th></tr></thead>
      <tbody>{shown.map(u => <tr key={u.id} data-status={u.status}>
        <th scope="row" data-label={t('Unit', 'الوحدة')}><bdi>{u.number}</bdi></th><td data-label={t('Type', 'النوع')}>{ar ? propertyTypeAr[u.type] ?? u.type : u.type}</td>
        <td data-label={t('Floor', 'الطابق')}><bdi>{u.floor || '–'}</bdi></td><td data-label={t('Bedrooms', 'غرف النوم')}>{u.beds || '–'}</td>
        <td data-label={t('Size', 'المساحة')}>{u.areaSqm.toLocaleString('en-US')} {t('m²', 'م²')}</td><td data-label={t('Price', 'السعر')}>{u.priceQar ? <bdi>{qar(u.priceQar, ar)}</bdi> : '–'}</td>
        <td>{u.status === 'available' ? <a href="#enquire" aria-label={t(`Ask about unit ${u.number}`, `اسأل عن الوحدة ${u.number}`)} onClick={() => choose(u.id)}>{t('Ask', 'اسأل')}</a> : <span>{statusNames[u.status][ar ? 1 : 0]}</span>}</td>
      </tr>)}</tbody></table>
    {!all && found.length > FIRST && <button type="button" className="mk-button mk-outline" onClick={() => setAll(true)}>{t(`Show all ${found.length} units`, `عرض كل الوحدات (${found.length})`)}</button>}
  </>;
}

export function ProjectEnquiry({project, units}: {project: string; units: PublicUnit[]}) {
  const ar = useLocale() === 'ar', t = (en: string, arabic: string) => ar ? arabic : en, {unit, choose} = useContext(Choice);
  return <EnquiryForm projectId={project} propertyId={unit}>
    <label className="px-field">{t('Unit', 'الوحدة')}<select value={unit} onChange={e => choose(e.target.value)}><option value="">{t('The project in general', 'المشروع بشكل عام')}</option>
      {units.filter(u => u.status === 'available').map(u => <option key={u.id} value={u.id}>{u.number}{u.priceQar ? ` · ${qar(u.priceQar, ar)}` : ''}</option>)}</select></label>
  </EnquiryForm>;
}
