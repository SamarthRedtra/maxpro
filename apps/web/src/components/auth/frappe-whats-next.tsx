'use client';

import {useCallback, useEffect, useMemo, useState} from 'react';
import {useLocale} from 'next-intl';
import {ArrowRight} from 'lucide-react';
import {Link} from '@/i18n/navigation';
import {activeOrganizationId} from '@/lib/organization-engine';
import {frappeApi, type OnboardingChecklist} from '@/lib/frappe-repository';
import {primaryGoLiveAction} from '@/lib/onboarding-groups';
import {isFrappeMode} from '@/lib/data-mode';
import {useGeminiDemo} from '@/components/gemini/demo-provider';
import type {CanonicalProperty} from '@/lib/canonical-property';
import {propertyNextAction} from '@/lib/daily-workspace';
import {propertyContentChecks} from '@/lib/property-completeness';

function listingNeedsWork(p: CanonicalProperty) {
  return p.status !== 'archived' && (propertyContentChecks(p).some(c => !c.complete) || !p.source.factsReviewed || !p.source.copyReviewed);
}

export function FrappeWhatsNext() {
  const ar = useLocale() === 'ar';
  const t = (en: string, arabic: string) => (ar ? arabic : en);
  const {state, hydrated} = useGeminiDemo();
  const organizationId = activeOrganizationId(state.organization);
  const [checklist, setChecklist] = useState<OnboardingChecklist | null>(null);

  const load = useCallback(() => {
    if (!isFrappeMode || !hydrated || !organizationId || organizationId === 'LOADING') return;
    frappeApi.onboardingChecklist(organizationId).then(setChecklist).catch(() => setChecklist(null));
  }, [hydrated, organizationId]);

  useEffect(() => {load();}, [load]);

  const properties = useMemo(() => Object.values(state.properties), [state.properties]);
  const attentionProperty = useMemo(() => properties.find(listingNeedsWork), [properties]);

  if (!isFrappeMode || !hydrated || !checklist) return null;

  const setupIncomplete = !checklist.complete;
  const propertyWork = attentionProperty ? propertyNextAction(attentionProperty, ar) : null;
  if (!setupIncomplete && !propertyWork) return null;

  let title = t('What’s next', 'التالي');
  let description = '';
  let href = '/workspace/setup';
  let action = t('Open setup', 'فتح الإعداد');

  if (propertyWork) {
    const listingTitle = (ar ? attentionProperty!.facts.titleAr : attentionProperty!.facts.titleEn) || t('Untitled draft', 'مسودة دون عنوان');
    title = t('Continue your listing', 'تابع إعلانك');
    description = `${listingTitle} — ${propertyWork.label}`;
    href = propertyWork.href;
    action = propertyWork.label;
  } else if (setupIncomplete) {
    const primary = primaryGoLiveAction(checklist, t, ar);
    description = t(
      `${checklist.completed} of ${checklist.total} setup steps complete.`,
      `${checklist.completed} من ${checklist.total} خطوات إعداد مكتملة.`,
    ) + (checklist.capabilities.canPublishPortals ? '' : t(' Verification unlocks portals; you can still add properties.', ' التحقق يفعّل البوابات؛ يمكنك إضافة العقارات الآن.'));
    href = primary.href;
    action = primary.label;
  }

  return (
    <section className="ag-whats-next" aria-labelledby="frappe-whats-next-title">
      <header>
        <h2 id="frappe-whats-next-title">{title}</h2>
        <Link className="px-button px-button-dark" href={href}>
          {action}<ArrowRight size={16}/>
        </Link>
      </header>
      <p className="ag-help">{description}</p>
      {setupIncomplete && (
        <Link className="px-text-link" href="/workspace/setup">{t('View full setup', 'عرض الإعداد الكامل')}<ArrowRight size={14}/></Link>
      )}
    </section>
  );
}