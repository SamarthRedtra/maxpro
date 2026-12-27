'use client';
/** Live only. A developer's projects (openspec 0035). */
import {Building2, Plus} from 'lucide-react';
import Image from 'next/image';
import {useLocale} from 'next-intl';
import {useEffect, useState} from 'react';
import {useGeminiDemo} from '@/components/gemini/demo-provider';
import {messageOf} from '@/components/gemini/frappe-store';
import {WorkspaceLoading} from '@/components/prototype/loading-state';
import {Intro, Pill, Section} from '@/components/prototype/primitives';
import {Link, useRouter} from '@/i18n/navigation';
import {frappeApi} from '@/lib/frappe-repository';
import {mediaSrc} from '@/lib/frappe/client';
import {can, workspaceOrganization} from '@/lib/organization-engine';
import {placeName} from '@/lib/place-names';
import {handoverDate, projectName, statusNames, unitStatuses, type ProjectRow} from '@/lib/projects';

export function ProjectsPage() {
  const ar = useLocale() === 'ar', t = (en: string, arabic: string) => ar ? arabic : en;
  const {state, hydrated} = useGeminiDemo(), organization = workspaceOrganization(state.organization);
  if (!hydrated || organization.id === 'LOADING') return <WorkspaceLoading/>;
  if (organization.type !== 'developer') return <><Intro title={t('Projects', 'المشاريع')}/><p className="oa-denied" role="status">{t('Projects are for developer accounts. Contact AqarPro to set one up.', 'المشاريع متاحة لحسابات المطورين. تواصل مع عقار برو لإعداد حساب مطوّر.')}</p></>;
  return <ProjectList key={organization.id} organization={organization.id} editable={can(state.organization, 'property.edit')}/>;
}

function ProjectList({organization, editable}: {organization: string; editable: boolean}) {
  const ar = useLocale() === 'ar', t = (en: string, arabic: string) => ar ? arabic : en, router = useRouter();
  const [rows, setRows] = useState<ProjectRow[] | null>(null), [error, setError] = useState('');
  const [adding, setAdding] = useState(false), [busy, setBusy] = useState(false), [draft, setDraft] = useState({nameEn: '', nameAr: '', city: '', district: ''});
  useEffect(() => {
    let current = true;
    frappeApi.projects(organization).then(found => {if (current) setRows(found);}, e => {if (current) setError(messageOf(e));});
    return () => {current = false;};
  }, [organization]);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError('');
    try {router.push(`/workspace/projects/${(await frappeApi.createProject(organization, draft)).id}`);} catch (problem) {setError(messageOf(problem)); setBusy(false);}
  }
  const field = (key: keyof typeof draft, label: string, required = false) => <label className="px-field">{label}
    <input required={required} maxLength={100} dir={key === 'nameAr' ? 'rtl' : 'auto'} value={draft[key]} onChange={e => setDraft({...draft, [key]: e.target.value})}/></label>;

  return <div className="pj-page">
    <Intro title={t('Projects', 'المشاريع')} description={t('Your buildings and compounds, with every unit and whether it is still available.', 'مبانيك ومجمعاتك، مع كل وحدة وهل ما زالت متاحة.')}
      action={editable && !adding ? <button type="button" className="px-button px-button-dark" onClick={() => setAdding(true)}><Plus size={16} aria-hidden="true"/>{t('New project', 'مشروع جديد')}</button> : undefined}/>
    {error && <p role="alert" className="gm-error">{error}</p>}
    {adding && <Section title={t('New project', 'مشروع جديد')} subtitle={t('Start with the name. Everything can be changed later, and nothing is public until you publish.', 'ابدأ بالاسم. يمكنك تغيير كل شيء لاحقًا، ولا يظهر شيء للعامة قبل النشر.')}>
      <form onSubmit={create} className="pj-form">
        <div className="pj-fields">{field('nameEn', t('Name in English', 'الاسم بالإنجليزية'), true)}{field('nameAr', t('Name in Arabic', 'الاسم بالعربية'))}{field('city', t('City', 'المدينة'))}{field('district', t('Area', 'المنطقة'))}</div>
        <div className="pj-actions"><button className="px-button px-button-dark" disabled={busy}>{busy ? t('Creating…', 'جارٍ الإنشاء…') : t('Create project', 'إنشاء المشروع')}</button>
          <button type="button" className="px-button px-button-outline" onClick={() => setAdding(false)}>{t('Cancel', 'إلغاء')}</button></div>
      </form></Section>}
    {!rows ? !error && <WorkspaceLoading/> : rows.length ? <ul className="pj-cards">{rows.map(p => {
      const total = unitStatuses.reduce((sum, status) => sum + p.counts[status], 0), when = handoverDate(p.handover, ar);
      return <li key={p.id} className="pj-card">
        <div className="pj-cover">{p.cover ? <Image src={mediaSrc(p.cover)} alt="" fill sizes="(max-width: 700px) 100vw, 380px"/> : <Building2 size={30} aria-hidden="true"/>}</div>
        <div className="pj-card-text"><Pill tone={p.published ? 'good' : 'neutral'}>{p.published ? t('On the website', 'على الموقع') : t('Not published', 'غير منشور')}</Pill>
          <h2><Link href={`/workspace/projects/${p.id}`}><bdi>{projectName(p, ar)}</bdi></Link></h2>
          <p>{[p.district, p.city].filter(Boolean).map(name => placeName(name, ar)).join(ar ? '، ' : ', ') || t('No location yet', 'لم يُحدد الموقع بعد')}{when && ` · ${t('Handover', 'التسليم')} ${when}`}</p>
          <p>{total ? unitStatuses.map(status => `${p.counts[status]} ${statusNames[status][ar ? 1 : 0].toLowerCase()}`).join(' · ') : t('No units yet', 'لا توجد وحدات بعد')}</p></div>
      </li>;
    })}</ul> : !adding && <div className="px-empty pj-empty"><Building2 size={26} aria-hidden="true"/><strong>{t('No projects yet', 'لا توجد مشاريع بعد')}</strong><p>{t('Create your first project, then add its units one by one or from a spreadsheet.', 'أنشئ مشروعك الأول، ثم أضف وحداته واحدة تلو الأخرى أو من جدول بيانات.')}</p></div>}
  </div>;
}
