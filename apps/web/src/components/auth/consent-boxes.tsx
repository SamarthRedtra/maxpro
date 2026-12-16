'use client';
import {useLocale} from 'next-intl';
import {Link} from '@/i18n/navigation';

export const noConsents = {terms: false, marketing: false, whatsapp: false};
export type ConsentChoices = typeof noConsents;
export const consentPayload = (c: ConsentChoices): Record<string, boolean> => ({terms: c.terms, privacy: c.terms, marketing: c.marketing, whatsapp_contact: c.whatsapp});

/** What everyone answers once when they become a person on AqarPro. Nothing starts ticked. */
export function ConsentBoxes({value, onChange}: {value: ConsentChoices; onChange: (v: ConsentChoices) => void}) {
  const ar = useLocale() === 'ar';
  const t = (en: string, arabic: string) => (ar ? arabic : en);
  const box = (key: keyof ConsentChoices, label: React.ReactNode) => <label className="auth-check"><input type="checkbox" checked={value[key]} onChange={e => onChange({...value, [key]: e.target.checked})}/><span>{label}</span></label>;
  return <div className="auth-checks">
    {box('terms', <>{t('I accept the ', 'أوافق على ')}<Link href="/terms" target="_blank">{t('Terms', 'الشروط')}</Link>{t(' and ', ' و')}<Link href="/privacy" target="_blank">{t('Privacy policy', 'سياسة الخصوصية')}</Link></>)}
    {box('marketing', <>{t('Email me new homes and offers', 'أرسلوا لي العقارات والعروض الجديدة بالبريد')} <small>{t('optional', 'اختياري')}</small></>)}
    {box('whatsapp', <>{t('Message me on WhatsApp', 'راسلوني عبر واتساب')} <small>{t('optional', 'اختياري')}</small></>)}
  </div>;
}
