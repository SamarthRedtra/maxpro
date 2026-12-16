'use client';

import {useCallback, useEffect, useState} from 'react';
import {useLocale} from 'next-intl';
import {ArrowRight} from 'lucide-react';
import {Link} from '@/i18n/navigation';
import {frappeApi, type OnboardingChecklist} from '@/lib/frappe-repository';
import {primaryGoLiveAction} from '@/lib/onboarding-groups';
import {isFrappeMode} from '@/lib/data-mode';

/** Compact dashboard strip; full grouped checklist lives on /workspace/setup. */
export function FrappeGettingStarted({organizationId}: {organizationId: string}) {
  const ar = useLocale() === 'ar';
  const t = (en: string, arabic: string) => (ar ? arabic : en);
  const [data, setData] = useState<OnboardingChecklist | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    if (!isFrappeMode() || !organizationId) return;
    setLoading(true);
    frappeApi.onboardingChecklist(organizationId).then(setData).catch(() => setData(null)).finally(() => setLoading(false));
  }, [organizationId]);

  useEffect(() => {load();}, [load]);

  if (!isFrappeMode() || loading || !data) return null;
  if (data.dismissed && data.complete) return null;
  if (data.complete) return null;

  const primary = primaryGoLiveAction(data, t, ar);
  const pct = data.total ? Math.round((data.completed / data.total) * 100) : 0;

  return (
    <section className="ag-setup-strip" aria-label={t('Setup progress', 'تقدم الإعداد')}>
      <div>
        <span className="px-overline">{t('SETUP', 'الإعداد')}</span>
        <p>
          {data.completed}/{data.total} {t('steps complete', 'خطوات مكتملة')}
          {!data.capabilities.canPublishPortals && (
            <> · {t('Verification unlocks portals', 'التحقق يفعّل البوابات')}</>
          )}
        </p>
        <progress max={100} value={pct} aria-hidden="true"/>
      </div>
      <div className="ag-setup-strip-actions">
        <Link className="px-button px-button-dark" href={primary.href}>
          {primary.label}<ArrowRight size={16}/>
        </Link>
        <Link className="px-text-link" href="/workspace/setup">{t('Open setup', 'فتح الإعداد')}</Link>
      </div>
    </section>
  );
}