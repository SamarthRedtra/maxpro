'use client';

import {useState} from 'react';
import {useLocale} from 'next-intl';
import {Link} from '@/i18n/navigation';
import {frappeApi, type OnboardingChecklist} from '@/lib/frappe-repository';

/** The terms step of Setup. People who joined before acceptance was recorded answer here, once, for themselves. */
export function AcceptTerms({label, done, organizationId, onAccepted}: {label: string; done: boolean; organizationId: string; onAccepted: (next: OnboardingChecklist) => void}) {
  const ar = useLocale() === 'ar', t = (en: string, arabic: string) => ar ? arabic : en;
  const [agreed, setAgreed] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState('');
  if (done) return <strong>{label}</strong>;
  async function accept() {
    setError(''); setBusy(true);
    try {onAccepted(await frappeApi.acceptTerms(organizationId, window.location.pathname));}
    catch {setError(t('Your answer was not saved. Please try again.', 'لم تُحفظ موافقتك. حاول مرة أخرى.')); setBusy(false);}
  }
  return <form id="terms" className="ag-setup-terms" onSubmit={e => {e.preventDefault(); void accept();}}>
    <strong>{label}<small>{t('To do', 'للتنفيذ')}</small></strong>
    <label><input type="checkbox" required checked={agreed} onChange={e => setAgreed(e.target.checked)}/><span>{t('I accept the ', 'أوافق على ')}<Link href="/terms" target="_blank">{t('Terms', 'الشروط')}</Link>{t(' and ', ' و')}<Link href="/privacy" target="_blank">{t('Privacy policy', 'سياسة الخصوصية')}</Link></span></label>
    <button className="px-button px-button-dark" disabled={busy}>{busy ? t('Saving…', 'جارٍ الحفظ…') : t('Accept', 'موافق')}</button>
    {error && <p role="alert" className="gm-error">{error}</p>}
  </form>;
}
