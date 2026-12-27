'use client';
/** Live only. The owner of an agency turns it into a developer account (openspec 0035). The server decides who may. */
import {useLocale} from 'next-intl';
import {useEffect, useRef, useState} from 'react';
import {useGeminiDemo} from '@/components/gemini/demo-provider';
import {messageOf} from '@/components/gemini/frappe-store';
import {Section} from '@/components/prototype/primitives';
import {useRouter} from '@/i18n/navigation';
import {frappeApi} from '@/lib/frappe-repository';
import type {OrganizationProfile} from '@/lib/organization-engine';

export function DeveloperSwitch({org}: {org: OrganizationProfile}) {
  const ar = useLocale() === 'ar', t = (en: string, arabic: string) => ar ? arabic : en, router = useRouter();
  const {state, reload} = useGeminiDemo(), box = useRef<HTMLDivElement>(null);
  const [asking, setAsking] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const offered = state.organization.actor === 'owner' && (org.type === 'agency' || org.type === 'property-manager');
  // The page is drawn after its data arrives, too late for the browser to follow the #developer link itself.
  useEffect(() => {if (offered && window.location.hash === '#developer') box.current?.scrollIntoView();}, [offered]);
  if (!offered) return null;

  async function change() {
    setBusy(true); setError('');
    try {
      await frappeApi.becomeDeveloper(org.id, org.revision);
      await reload();
      router.push('/workspace/projects');
    } catch (problem) {setError(messageOf(problem)); setBusy(false);}
  }
  return <div id="developer" ref={box} className="pj-switch"><Section title={t('Switch to a developer account', 'التحويل إلى حساب مطوّر')} subtitle={t('For companies that build and sell their own projects.', 'للشركات التي تبني مشاريعها وتبيعها.')}>
    <div className="pj-body">
      <ul>
        <li>{t('You get Projects in the menu, with units, availability and a public page for each project.', 'يظهر قسم المشاريع في القائمة، مع الوحدات وتوفرها وصفحة عامة لكل مشروع.')}</li>
        <li>{t('Your properties, team, enquiries and verification stay as they are.', 'تبقى عقاراتك وفريقك واستفساراتك وتوثيقك كما هي.')}</li>
        <li>{t('Your plan and its limits stay until AqarPro agrees a developer plan with you.', 'تبقى باقتك وحدودها حتى يتفق معك عقار برو على باقة المطوّرين.')}</li>
        <li>{t('Once you add a project, you cannot switch back yourself.', 'بعد إضافة مشروع، لا يمكنك الرجوع بنفسك.')}</li>
      </ul>
      {error && <p role="alert" className="gm-error">{error}</p>}
      {asking ? <div className="pj-actions" role="group" aria-label={t('Confirm the switch', 'تأكيد التحويل')}>
        <button type="button" autoFocus className="px-button px-button-dark" disabled={busy} onClick={() => void change()}>{busy ? t('Switching…', 'جارٍ التحويل…') : t('Yes, switch this company', 'نعم، حوّل هذه الشركة')}</button>
        <button type="button" className="px-button px-button-outline" disabled={busy} onClick={() => setAsking(false)}>{t('Cancel', 'إلغاء')}</button>
      </div> : <button type="button" className="px-button px-button-outline" onClick={() => setAsking(true)}>{t('Switch to a developer account', 'التحويل إلى حساب مطوّر')}</button>}
    </div>
  </Section></div>;
}
