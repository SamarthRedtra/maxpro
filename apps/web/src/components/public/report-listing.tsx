'use client';
import {Flag} from 'lucide-react';
import {useLocale} from 'next-intl';
import {useState} from 'react';
import {frappeApi, type ReportReason} from '@/lib/frappe-repository';

const reasons: readonly (readonly [ReportReason, string, string])[] = [
  ['details', 'The price or details are wrong', 'السعر أو التفاصيل غير صحيحة'],
  ['unavailable', 'It is no longer available', 'العقار لم يعد متاحًا'],
  ['photos', 'The photos are not of this home', 'الصور ليست لهذا العقار'],
  ['fraud', 'It looks like fraud', 'يبدو احتياليًا'],
  ['other', 'Something else', 'سبب آخر'],
];

/** Goes to AqarPro, not to the advertiser. */
export function ReportListing({id}: {id: string}) {
  const ar = useLocale() === 'ar', t = (en: string, arabic: string) => ar ? arabic : en;
  const [reason, setReason] = useState<ReportReason | ''>(''), [details, setDetails] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle'), [error, setError] = useState('');
  async function send() {
    if (!reason) return;
    setError(''); setState('sending');
    try {await frappeApi.reportListing(id, reason, details.trim()); setState('sent');}
    catch {setState('idle'); setError(t('Your report was not sent. Please try again.', 'لم يُرسل بلاغك. حاول مرة أخرى.'));}
  }
  if (state === 'sent') return <p className="hd-report" role="status">{t('Thank you. AqarPro will look at this listing.', 'شكرًا لك. سيراجع عقار برو هذا الإعلان.')}</p>;
  return <details className="hd-report">
    <summary><Flag size={16} aria-hidden="true"/>{t('Report this listing', 'الإبلاغ عن هذا الإعلان')}</summary>
    <form onSubmit={e => {e.preventDefault(); void send();}}>
      <fieldset><legend>{t('What is wrong?', 'ما المشكلة؟')}</legend>
        {reasons.map(([value, en, arabic]) => <label key={value}><input type="radio" name="reason" required value={value} checked={reason === value} onChange={() => setReason(value)}/>{t(en, arabic)}</label>)}
      </fieldset>
      <label className="px-field">{t('Anything to add? (optional)', 'هل تريد إضافة شيء؟ (اختياري)')}<textarea rows={3} maxLength={1000} value={details} onChange={e => setDetails(e.target.value)}/></label>
      <button className="mk-button mk-outline" disabled={state === 'sending'}>{state === 'sending' ? t('Sending…', 'جارٍ الإرسال…') : t('Send to AqarPro', 'إرسال إلى عقار برو')}</button>
      {error && <p role="alert" className="gm-error">{error}</p>}
    </form>
  </details>;
}
