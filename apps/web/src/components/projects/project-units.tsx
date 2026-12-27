'use client';
/** The units of one project: add, change, set availability, and import a spreadsheet. */
import {Download, Pencil, Plus, Trash2, Upload} from 'lucide-react';
import {useLocale} from 'next-intl';
import {useState} from 'react';
import {Section} from '@/components/prototype/primitives';
import {NativeSelect} from '@/components/ui/field';
import {Link} from '@/i18n/navigation';
import {propertyTypeAr, propertyTypes} from '@/lib/crm-productivity';
import {frappeApi} from '@/lib/frappe-repository';
import {westernDigits} from '@/lib/identifier';
import {qar, statusNames, UNIT_TEMPLATE, unitStatuses, type Project, type ProjectUnit, type UnitStatus} from '@/lib/projects';

type Run = (work: () => Promise<Project>) => Promise<boolean>;
type Draft = Record<'number' | 'floor' | 'type' | 'beds' | 'baths' | 'areaSqm' | 'priceQar', string> & {status: UnitStatus};
const empty: Draft = {number: '', floor: '', type: 'Apartment', beds: '', baths: '', areaSqm: '', priceQar: '', status: 'available'};
const draftOf = (u: ProjectUnit): Draft => ({...u, beds: String(u.beds || ''), baths: String(u.baths || ''), areaSqm: String(u.areaSqm || ''), priceQar: String(u.priceQar || '')});

export function ProjectUnits({project, editable, busy, run}: {project: Project; editable: boolean; busy: boolean; run: Run}) {
  const ar = useLocale() === 'ar', t = (en: string, arabic: string) => ar ? arabic : en;
  const [editing, setEditing] = useState<string | null>(null), [filter, setFilter] = useState<UnitStatus | 'all'>('all'), [note, setNote] = useState('');
  const shown = project.units.filter(u => filter === 'all' || u.status === filter), edited = project.units.find(u => u.id === editing);

  function template() {
    // The mark at the start tells Excel that the file is UTF-8.
    const url = URL.createObjectURL(new Blob(['\ufeff', UNIT_TEMPLATE], {type: 'text/csv'})), a = document.createElement('a');
    a.href = url; a.download = 'aqarpro-units.csv'; a.click();
    URL.revokeObjectURL(url);
  }
  function importFile(file: File) {
    setNote('');
    void run(async () => {
      const {added, updated, project: next} = await frappeApi.importUnits(project.id, file);
      setNote(t(`${added} added, ${updated} updated.`, `أُضيفت ${added} وحُدّثت ${updated}.`));
      return next;
    });
  }

  return <Section title={`${t('Units', 'الوحدات')} · ${project.units.length}`} subtitle={t('Availability changes on the website at once. Everything else waits until you publish again.', 'تتغير حالة التوفر على الموقع فورًا. أما بقية التغييرات فتنتظر النشر من جديد.')}
    actions={editable ? <div className="pj-actions">
      <button type="button" className="px-text-button" onClick={template}><Download size={16} aria-hidden="true"/>{t('Template', 'النموذج')}</button>
      <label className={`px-button px-button-outline pj-file${busy ? ' is-busy' : ''}`}><Upload size={16} aria-hidden="true"/>{t('Import spreadsheet', 'استيراد جدول')}
        <input type="file" accept=".csv,.xlsx" disabled={busy} onChange={e => {const file = e.target.files?.[0]; e.target.value = ''; if (file) importFile(file);}}/></label>
      <button type="button" className="px-button px-button-dark" onClick={() => setEditing('new')}><Plus size={16} aria-hidden="true"/>{t('Add unit', 'إضافة وحدة')}</button>
    </div> : undefined}>
    {note && <p role="status" className="pj-note">{note}</p>}
    {editable && editing && (editing === 'new' || edited) && <UnitForm key={editing} start={edited ? draftOf(edited) : empty} known={Boolean(edited)} busy={busy} onCancel={() => setEditing(null)}
      onSave={async unit => {if (await run(() => frappeApi.saveUnit(project.id, unit, edited?.id))) setEditing(null);}}/>}
    {project.units.length > 0 ? <>
      <div className="px-toolbar"><NativeSelect aria-label={t('Show units', 'عرض الوحدات')} value={filter} onChange={e => setFilter(e.target.value as UnitStatus | 'all')}>
        <option value="all">{t('All units', 'كل الوحدات')} ({project.units.length})</option>{unitStatuses.map(s => <option key={s} value={s}>{statusNames[s][ar ? 1 : 0]} ({project.counts[s]})</option>)}</NativeSelect></div>
      <div className="px-table-scroll" tabIndex={0} role="region" aria-label={t('Units', 'الوحدات')}><table className="px-table pj-units">
        <thead><tr>{[t('Unit', 'الوحدة'), t('Type', 'النوع'), t('Floor', 'الطابق'), t('Bedrooms', 'غرف النوم'), t('Size', 'المساحة'), t('Price', 'السعر'), t('Availability', 'التوفر')].map(h => <th key={h} scope="col">{h}</th>)}{editable && <th scope="col"><span className="gm-sr-only">{t('Actions', 'الإجراءات')}</span></th>}</tr></thead>
        <tbody>{shown.map(u => <tr key={u.id}>
          <th scope="row"><Link href={`/workspace/inventory/${u.id}`}><bdi>{u.number}</bdi></Link></th>
          <td>{ar ? propertyTypeAr[u.type] ?? u.type : u.type}</td><td><bdi>{u.floor || '–'}</bdi></td><td>{u.beds || '–'}</td>
          <td>{u.areaSqm ? `${u.areaSqm} ${t('m²', 'م²')}` : '–'}</td><td><bdi>{u.priceQar ? qar(u.priceQar, ar) : '–'}</bdi></td>
          <td>{editable ? <NativeSelect aria-label={t(`Availability of unit ${u.number}`, `توفر الوحدة ${u.number}`)} value={u.status} disabled={busy} onChange={e => void run(() => frappeApi.setUnitStatus(u.id, e.target.value as UnitStatus))}>
            {unitStatuses.map(s => <option key={s} value={s}>{statusNames[s][ar ? 1 : 0]}</option>)}</NativeSelect> : statusNames[u.status][ar ? 1 : 0]}</td>
          {editable && <td><div className="pj-row-actions">
            <button type="button" aria-label={t(`Edit unit ${u.number}`, `تعديل الوحدة ${u.number}`)} onClick={() => setEditing(u.id)}><Pencil size={17} aria-hidden="true"/></button>
            <button type="button" disabled={busy} aria-label={t(`Remove unit ${u.number}`, `إزالة الوحدة ${u.number}`)} onClick={() => {if (window.confirm(t(`Remove unit ${u.number} from the project? Its enquiries are kept.`, `إزالة الوحدة ${u.number} من المشروع؟ ستبقى استفساراتها محفوظة.`))) void run(() => frappeApi.removeUnit(u.id));}}><Trash2 size={17} aria-hidden="true"/></button>
          </div></td>}
        </tr>)}</tbody></table></div>
    </> : !editing && <div className="px-empty"><strong>{t('No units yet', 'لا توجد وحدات بعد')}</strong><p>{t('Add them one by one, or download the template, fill it in and import it.', 'أضفها واحدة تلو الأخرى، أو نزّل النموذج واملأه ثم استورده.')}</p></div>}
  </Section>;
}

function UnitForm({start, known, busy, onSave, onCancel}: {start: Draft; known: boolean; busy: boolean; onSave: (unit: Draft) => void; onCancel: () => void}) {
  const ar = useLocale() === 'ar', t = (en: string, arabic: string) => ar ? arabic : en, [draft, setDraft] = useState(start);
  const input = (key: 'number' | 'floor' | 'beds' | 'baths' | 'areaSqm' | 'priceQar', label: string, numeric = true) => <label className="px-field">{label}
    <input required={key === 'number'} autoFocus={key === 'number'} maxLength={30} dir="ltr" inputMode={numeric ? 'decimal' : undefined} value={draft[key]} onChange={e => setDraft({...draft, [key]: numeric ? westernDigits(e.target.value) : e.target.value})}/></label>;
  return <form className="pj-form pj-unit-form" onSubmit={e => {e.preventDefault(); onSave(draft);}}>
    <h3>{known ? t(`Unit ${start.number}`, `الوحدة ${start.number}`) : t('New unit', 'وحدة جديدة')}</h3>
    <div className="pj-fields pj-fields-small">
      {input('number', t('Unit number', 'رقم الوحدة'), false)}
      <label className="px-field">{t('Type', 'النوع')}<NativeSelect value={draft.type} onChange={e => setDraft({...draft, type: e.target.value})}>{propertyTypes.map(type => <option key={type} value={type}>{ar ? propertyTypeAr[type] : type}</option>)}</NativeSelect></label>
      {input('floor', t('Floor', 'الطابق'), false)}{input('beds', t('Bedrooms', 'غرف النوم'))}{input('baths', t('Bathrooms', 'الحمامات'))}{input('areaSqm', t('Size (m²)', 'المساحة (م²)'))}{input('priceQar', t('Price (QAR)', 'السعر (ر.ق)'))}
      <label className="px-field">{t('Availability', 'التوفر')}<NativeSelect value={draft.status} onChange={e => setDraft({...draft, status: e.target.value as UnitStatus})}>{unitStatuses.map(s => <option key={s} value={s}>{statusNames[s][ar ? 1 : 0]}</option>)}</NativeSelect></label>
    </div>
    <div className="pj-actions"><button className="px-button px-button-dark" disabled={busy}>{known ? t('Save unit', 'حفظ الوحدة') : t('Add unit', 'إضافة الوحدة')}</button><button type="button" className="px-button px-button-outline" onClick={onCancel}>{t('Cancel', 'إلغاء')}</button></div>
  </form>;
}
