'use client';

import {modeText} from '@/lib/live-copy';
import {useEffect, useState} from 'react';
import {useLocale} from 'next-intl';
import {ArrowRight, Check} from 'lucide-react';
import {Link} from '@/i18n/navigation';
import {Intro} from '@/components/prototype/primitives';
import {AcceptTerms} from './accept-terms';
import {activeOrganizationId} from '@/lib/organization-engine';
import {frappeApi, type OnboardingChecklist} from '@/lib/frappe-repository';
import {primaryGoLiveAction} from '@/lib/onboarding-groups';
import {isFrappeMode} from '@/lib/data-mode';
import {useGeminiDemo} from '@/components/gemini/demo-provider';

/** Single flat checklist — Account → Trust → Go live steps in API order. */
export function FrappeSetupPage() {
  const ar = useLocale() === 'ar';
  const t = (en: string, arabic: string) => (ar ? arabic : en);
  const {state, hydrated} = useGeminiDemo();
  const organizationId = activeOrganizationId(state.organization);
  const [result, setResult] = useState<{id: string; data: OnboardingChecklist | null} | null>(null);

  useEffect(() => {
    if (!isFrappeMode || !hydrated || !organizationId || organizationId === 'LOADING') return;
    let cancelled = false;
    const done = (data: OnboardingChecklist | null) => {if (!cancelled) setResult({id: organizationId, data});};
    frappeApi.onboardingChecklist(organizationId).then(done, () => done(null));
    return () => {cancelled = true;};
  }, [hydrated, organizationId]);
  const loading = result?.id !== organizationId;
  const data = loading ? null : result?.data ?? null;

  if (!isFrappeMode) return null;
  if (!hydrated || loading) return <p role="status">{t('Loading setup…', 'جارٍ تحميل الإعداد…')}</p>;
  if (!data) return <p role="alert">{t('Could not load setup progress.', 'تعذر تحميل تقدم الإعداد.')}</p>;

  const primary = primaryGoLiveAction(data, t, ar);
  const pct = data.total ? Math.round((data.completed / data.total) * 100) : 0;

  return (
    <div className="ag-setup-page ag-setup-simple">
      <Intro
        eyebrow={t('SETUP', 'الإعداد')}
        title={data.complete ? t('Setup complete', 'اكتمل الإعداد') : t('Finish setup', 'أكمل الإعداد')}
        description={data.capabilities.canPublishPortals ? t('Complete each item below. You can use AqarPro meanwhile.', 'أكمل كل بند أدناه. يمكنك استخدام عقار برو في هذه الأثناء.') : t(
          'Complete each item below. Verification unlocks portal syndication; you can still add properties and connect WhatsApp.',
          'أكمل كل بند أدناه. يفعّل التحقق النشر على البوابات؛ يمكنك إضافة العقارات وربط واتساب الآن.',
        )}
        action={!data.complete ? (
          <Link className="px-button px-button-dark" href={primary.href}>
            {primary.label}<ArrowRight size={16}/>
          </Link>
        ) : undefined}
      />

      <p className="ag-help">{data.completed}/{data.total} {t('done', 'مكتمل')} · {pct}%</p>

      {!data.capabilities.canPublishPortals && (
        <p className="ag-setup-callout" role="status">
          {t('Portals unlock after verification.', 'تُفعَّل البوابات بعد التحقق.')}
          <Link href="/workspace/verification"> {t('Submit verification', 'إرسال التحقق')}</Link>
        </p>
      )}

      <ol className="ag-setup-simple-list">
        {data.steps.map((s, i) => (
          <li key={s.id} className={s.done ? 'complete' : ''}>
            <span aria-hidden="true">{s.done ? <Check size={16}/> : i + 1}</span>
            {s.id === 'consent' ? <AcceptTerms label={modeText(s.label, s.label, ar)} done={s.done} organizationId={organizationId} onAccepted={next => setResult({id: organizationId, data: next})}/>
              : <Link href={s.href}>{modeText(s.label,s.label,ar)}{!s.done && <small>{t('To do', 'للتنفيذ')}</small>}</Link>}
          </li>
        ))}
      </ol>
    </div>
  );
}