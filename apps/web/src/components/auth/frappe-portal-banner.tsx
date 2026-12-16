'use client';

import {useEffect, useState} from 'react';
import {useLocale} from 'next-intl';
import {Link} from '@/i18n/navigation';
import {frappeApi} from '@/lib/frappe-repository';
import {isFrappeMode} from '@/lib/data-mode';

export function FrappePortalPublishBanner() {
  const ar = useLocale() === 'ar';
  const t = (en: string, arabic: string) => (ar ? arabic : en);
  const [canPortals, setCanPortals] = useState<boolean | null>(null);

  useEffect(() => {
    if (!isFrappeMode()) return;
    frappeApi.session().then(s => {
      setCanPortals(s.organization?.capabilities?.canPublishPortals ?? null);
    }).catch(() => setCanPortals(null));
  }, []);

  if (!isFrappeMode() || canPortals === null || canPortals) return null;

  return (
    <p className="ag-setup-callout" role="status">
      {t(
        'Portal syndication is queued until business verification is approved. Prepare your listing here; fix blockers in the property editor before queuing.',
        'يبقى النشر على البوابات بانتظار اعتماد التحقق. جهّز إعلانك هنا؛ أصلح العوائق في محرر العقار قبل الإضافة للقائمة.',
      )}
      <Link href="/workspace/verification"> {t('Submit verification', 'إرسال التحقق')}</Link>
    </p>
  );
}