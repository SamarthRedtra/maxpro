'use client';
/** Live only. One project: what is still missing, its facts, photos, units and the way to the website (openspec 0035). */
import {ArrowLeft, ArrowUpRight, FileText, Inbox, Star, Trash2, Upload} from 'lucide-react';
import Image from 'next/image';
import {useLocale} from 'next-intl';
import {useEffect, useRef, useState} from 'react';
import {useGeminiDemo} from '@/components/gemini/demo-provider';
import {messageOf} from '@/components/gemini/frappe-store';
import {WorkspaceLoading} from '@/components/prototype/loading-state';
import {Intro, Pill, Section} from '@/components/prototype/primitives';
import {NativeSelect} from '@/components/ui/field';
import {Link} from '@/i18n/navigation';
import {frappeApi} from '@/lib/frappe-repository';
import {mediaSrc} from '@/lib/frappe/client';
import {can} from '@/lib/organization-engine';
import {constructionNames, constructionStages, missingNames, projectName, projectPath, type Construction, type Project, type ProjectFacts} from '@/lib/projects';
import {ProjectUnits} from './project-units';

const FACTS = ['nameEn', 'nameAr', 'descriptionEn', 'descriptionAr', 'city', 'district', 'latitude', 'longitude', 'licence', 'construction', 'handover', 'payments'] as const;
const factsOf = (p: Project) => Object.fromEntries(FACTS.map(key => [key, p[key]])) as ProjectFacts;
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

export function ProjectEditor({id}: {id: string}) {
  const ar = useLocale() === 'ar', t = (en: string, arabic: string) => ar ? arabic : en;
  const {state, hydrated, reload} = useGeminiDemo();
  const [project, setProject] = useState<Project | null>(null), [draft, setDraft] = useState<ProjectFacts | null>(null);
  const [error, setError] = useState(''), [saved, setSaved] = useState(''), [busy, setBusy] = useState(false);
  // Units are also properties, so the rest of the workspace is read again when the member leaves this page.
  const touched = useRef(false), latest = useRef(reload);
  useEffect(() => {latest.current = reload;}, [reload]);
  useEffect(() => () => {if (touched.current) void latest.current();}, []);
  useEffect(() => {
    let current = true;
    frappeApi.project(id).then(found => {if (current) {setProject(found); setDraft(factsOf(found));}}, e => {if (current) setError(messageOf(e));});
    return () => {current = false;};
  }, [id]);
  const changes = project && draft ? Object.fromEntries(FACTS.filter(key => !same(draft[key], project[key])).map(key => [key, draft[key]])) : {}, dirty = Object.keys(changes).length > 0;
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const back = <div className="px-back"><Link href="/workspace/projects"><ArrowLeft size={16} className="pj-arrow" aria-hidden="true"/>{t('All projects', 'كل المشاريع')}</Link></div>;
  if (!project || !draft || !hydrated) return <>{back}{error ? <p role="alert" className="gm-error">{error}</p> : <WorkspaceLoading/>}</>;
  const editable = can(state.organization, 'property.edit'), publisher = can(state.organization, 'publish');

  async function run(work: () => Promise<Project>, done = ''): Promise<boolean> {
    setBusy(true); setError(''); setSaved('');
    try {setProject(await work()); touched.current = true; setSaved(done); return true;} catch (e) {setError(messageOf(e)); return false;} finally {setBusy(false);}
  }
  async function save(e: React.FormEvent) {
    e.preventDefault();
    let next: Project | null = null;
    if (await run(async () => next = await frappeApi.updateProject(project!.id, project!.revision, changes), t('Saved.', 'تم الحفظ.')) && next) setDraft(factsOf(next));
  }
  const set = <K extends keyof ProjectFacts>(key: K, value: ProjectFacts[K]) => {setDraft({...draft, [key]: value}); setSaved('');};
  type TextKey = Exclude<keyof ProjectFacts, 'payments' | 'construction'>;
  const input = (key: TextKey, label: string, more: React.InputHTMLAttributes<HTMLInputElement> = {}) => <label className="px-field">{label}<input maxLength={100} dir="auto" {...more} value={draft[key]} onChange={e => set(key, e.target.value)}/></label>;
  const area = (key: 'descriptionEn' | 'descriptionAr', label: string) => <label className="px-field">{label}<textarea rows={5} maxLength={12000} dir={key === 'descriptionAr' ? 'rtl' : 'ltr'} value={draft[key]} onChange={e => set(key, e.target.value)}/></label>;
  const total = draft.payments.reduce((sum, row) => sum + (Number(row.percent) || 0), 0);
  const payment = (at: number, value: Partial<ProjectFacts['payments'][number]>) => set('payments', draft.payments.map((row, i) => i === at ? {...row, ...value} : row));
  const upload = (kind: 'photo' | 'brochure') => async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = [...e.target.files ?? []]; e.target.value = '';
    // One by one: each upload is a new version of the project.
    for (const file of files) if (!await run(() => frappeApi.uploadProjectFile(project.id, kind, file))) break;
  };
  const arrange = (photos: string[]) => void run(() => frappeApi.arrangeProjectPhotos(project.id, project.revision, photos));
  const ids = project.photos.map(photo => photo.id);

  return <div className="pj-page">{back}
    <Intro title={projectName(project, ar)} aside={<Pill tone={project.published ? 'good' : 'neutral'}>{project.published ? t('On the website', 'على الموقع') : t('Not published', 'غير منشور')}</Pill>}
      action={project.published ? <Link className="px-button px-button-outline" href={projectPath(project)} target="_blank">{t('See the public page', 'عرض الصفحة العامة')}<ArrowUpRight size={16} aria-hidden="true"/></Link> : undefined}/>
    {error && <p role="alert" className="gm-error">{error}</p>}

    <Section title={t('Website', 'الموقع')} actions={publisher ? <div className="pj-actions">
      {project.published && <button type="button" className="px-button px-button-outline" disabled={busy} onClick={() => void run(() => frappeApi.unpublishProject(project.id))}>{t('Take off the website', 'إزالة من الموقع')}</button>}
      {(!project.published || project.changed) && <button type="button" className="px-button px-button-dark" disabled={busy || dirty || project.missing.length > 0}
        onClick={() => void run(() => frappeApi.publishProject(project.id, project.revision))}>{project.published ? t('Publish the changes', 'نشر التغييرات') : t('Publish', 'نشر')}</button>}
    </div> : undefined}>
      <div className="pj-body">
        {project.missing.length > 0 ? <><p>{project.published ? t('Before you can publish the changes:', 'قبل نشر التغييرات:') : t('Before you can publish:', 'قبل النشر:')}</p>
          <ul className="pj-missing">{project.missing.map(part => <li key={part}>{part === 'verification' ? <Link href="/workspace/verification">{missingNames[part][ar ? 1 : 0]}</Link> : missingNames[part][ar ? 1 : 0]}</li>)}</ul></>
          : <p>{dirty ? t('Save your changes below first.', 'احفظ تغييراتك أدناه أولًا.') : project.changed ? t('Visitors still see the version you published before. Publish again to show your changes.', 'ما زال الزوار يرون النسخة المنشورة سابقًا. انشر من جديد لإظهار تغييراتك.')
            : project.published ? t('Visitors see everything on this page.', 'يرى الزوار كل ما في هذه الصفحة.') : t('Everything is ready to publish.', 'كل شيء جاهز للنشر.')}</p>}
        {!publisher && <p>{t('An owner or manager publishes the project.', 'ينشر المشروعَ المالكُ أو المدير.')}</p>}
        <p><Link className="px-text-link" href={`/workspace/leads?project=${project.id}`}><Inbox size={16} aria-hidden="true"/>{t(`Enquiries: ${project.enquiries}`, `الاستفسارات: ${project.enquiries}`)}</Link></p>
      </div>
    </Section>

    <Section title={t('About the project', 'عن المشروع')}><form className="pj-form" onSubmit={save}><fieldset disabled={!editable}>
      <div className="pj-fields">
        {input('nameEn', t('Name in English', 'الاسم بالإنجليزية'), {required: true})}{input('nameAr', t('Name in Arabic', 'الاسم بالعربية'), {dir: 'rtl'})}
        {input('city', t('City', 'المدينة'))}{input('district', t('Area', 'المنطقة'))}
        <label className="px-field">{t('Construction', 'الإنشاء')}<NativeSelect value={draft.construction} onChange={e => set('construction', e.target.value as Construction)}>{constructionStages.map(s => <option key={s} value={s}>{constructionNames[s][ar ? 1 : 0]}</option>)}</NativeSelect></label>
        {input('handover', t('Handover date', 'تاريخ التسليم'), {type: 'date'})}
        {input('licence', t('Licence or advertising permit number', 'رقم الترخيص أو تصريح الإعلان'), {dir: 'ltr'})}<span aria-hidden="true"/>
        {input('latitude', t('Latitude (optional)', 'خط العرض (اختياري)'), {dir: 'ltr', inputMode: 'decimal', maxLength: 30})}{input('longitude', t('Longitude (optional)', 'خط الطول (اختياري)'), {dir: 'ltr', inputMode: 'decimal', maxLength: 30})}
        {area('descriptionEn', t('Description in English', 'الوصف بالإنجليزية'))}{area('descriptionAr', t('Description in Arabic', 'الوصف بالعربية'))}
      </div>
      <h3>{t('Payment plan', 'خطة السداد')}</h3>
      {draft.payments.map((row, i) => <div className="pj-payment" key={i}>
        <label className="px-field">{t('Step in English', 'الدفعة بالإنجليزية')}<input required maxLength={140} dir="ltr" placeholder="Booking" value={row.en} onChange={e => payment(i, {en: e.target.value})}/></label>
        <label className="px-field">{t('Step in Arabic', 'الدفعة بالعربية')}<input maxLength={140} dir="rtl" placeholder="الحجز" value={row.ar} onChange={e => payment(i, {ar: e.target.value})}/></label>
        <label className="px-field">{t('Percent', 'النسبة')}<input required type="number" min={0.01} max={100} step="any" dir="ltr" value={row.percent || ''} onChange={e => payment(i, {percent: Number(e.target.value)})}/></label>
        <button type="button" className="pj-icon" aria-label={t(`Remove step ${i + 1}`, `إزالة الدفعة ${i + 1}`)} onClick={() => set('payments', draft.payments.filter((_, at) => at !== i))}><Trash2 size={17} aria-hidden="true"/></button>
      </div>)}
      {draft.payments.length > 0 && <p className="pj-note" role="status">{t(`Total: ${+total.toFixed(2)}%`, `المجموع: ${+total.toFixed(2)}%`)}{Math.abs(total - 100) > .01 && ` · ${missingNames['payment-total'][ar ? 1 : 0]}`}</p>}
      {draft.payments.length < 20 && <button type="button" className="px-text-button" onClick={() => set('payments', [...draft.payments, {en: '', ar: '', percent: 0}])}>{t('Add a payment step', 'إضافة دفعة')}</button>}
      <div className="pj-actions pj-save"><button className="px-button px-button-dark" disabled={busy || !dirty}>{t('Save', 'حفظ')}</button><span role="status">{saved || (dirty ? t('Not saved yet', 'لم يُحفظ بعد') : '')}</span></div>
    </fieldset></form></Section>

    <Section title={t('Photos and brochure', 'الصور والكتيّب')} subtitle={t('The first photo is the cover. JPG, PNG or WebP, up to 10 MB each.', 'الصورة الأولى هي الغلاف. JPG أو PNG أو WebP، حتى 10 ميغابايت لكل صورة.')}
      actions={editable ? <label className={`px-button px-button-outline pj-file${busy ? ' is-busy' : ''}`}><Upload size={16} aria-hidden="true"/>{t('Upload photos', 'رفع الصور')}<input type="file" multiple accept=".jpg,.jpeg,.png,.webp" disabled={busy} onChange={upload('photo')}/></label> : undefined}>
      <div className="pj-body">
        {project.photos.length > 0 ? <ul className="pj-photos">{project.photos.map((photo, i) => <li key={photo.id}><Image src={mediaSrc(photo.url)} alt={t(`Photo ${i + 1}`, `الصورة ${i + 1}`)} fill sizes="220px"/>
          {i === 0 && <b>{t('Cover', 'الغلاف')}</b>}
          {editable && <span>{i > 0 && <button type="button" disabled={busy} aria-label={t(`Use photo ${i + 1} as the cover`, `اجعل الصورة ${i + 1} غلافًا`)} onClick={() => arrange([photo.id, ...ids.filter(other => other !== photo.id)])}><Star size={16} aria-hidden="true"/></button>}
            <button type="button" disabled={busy} aria-label={t(`Remove photo ${i + 1}`, `إزالة الصورة ${i + 1}`)} onClick={() => arrange(ids.filter(other => other !== photo.id))}><Trash2 size={16} aria-hidden="true"/></button></span>}
        </li>)}</ul> : <p>{t('No photos yet.', 'لا توجد صور بعد.')}</p>}
        <div className="pj-actions pj-brochure">{project.brochure && <a className="px-text-link" href={mediaSrc(project.brochure)} target="_blank" rel="noopener"><FileText size={16} aria-hidden="true"/>{t('Open the brochure', 'فتح الكتيّب')}</a>}
          {editable && <label className={`px-text-button pj-file${busy ? ' is-busy' : ''}`}><Upload size={16} aria-hidden="true"/>{project.brochure ? t('Replace the brochure', 'استبدال الكتيّب') : t('Upload a brochure (PDF)', 'رفع كتيّب (PDF)')}<input type="file" accept=".pdf" disabled={busy} onChange={upload('brochure')}/></label>}
          {editable && project.brochure && <button type="button" className="px-text-button" disabled={busy} onClick={() => void run(() => frappeApi.removeProjectBrochure(project.id, project.revision))}>{t('Remove', 'إزالة')}</button>}</div>
      </div>
    </Section>

    <ProjectUnits project={project} editable={editable} busy={busy} run={run}/>
  </div>;
}
