'use client';
/** After an invitation is emailed, the owner can also send the same link on WhatsApp (meeting 17.12.26, point 19). */
import {Check, Copy, MessageCircle} from 'lucide-react';
import {useLocale} from 'next-intl';
import {useState} from 'react';
import {westernDigits} from '@/lib/identifier';

export type SentInvite = {email: string; url: string; organization: string; role: string};

export function inviteMessage(invite: SentInvite, ar: boolean) {
  return ar
    ? `دعوة للانضمام إلى ${invite.organization} على عقار برو. افتح الرابط واقبل الدعوة خلال 7 أيام: ${invite.url}`
    : `You're invited to join ${invite.organization} on AqarPro. Open the link and accept within 7 days: ${invite.url}`;
}

export function InviteShare({invite}: {invite: SentInvite}) {
  const ar = useLocale() === 'ar';
  const t = (en: string, arabic: string) => (ar ? arabic : en);
  const [mobile, setMobile] = useState('');
  const [copied, setCopied] = useState(false);
  const digits = westernDigits(mobile).replace(/\D/g, '');
  // A Qatari number may be typed without the country code.
  const number = digits.length === 8 ? `974${digits}` : digits.replace(/^00/, '');
  const text = encodeURIComponent(inviteMessage(invite, ar));
  const href = number.length >= 8 ? `https://wa.me/${number}?text=${text}` : `https://wa.me/?text=${text}`;
  return <div className="oa-invite-share" role="status">
    <p><Check size={16} aria-hidden="true"/> {t(`Invitation emailed to ${invite.email}. You can also send it on WhatsApp.`, `أُرسلت الدعوة إلى ${invite.email}. يمكنك أيضًا إرسالها عبر واتساب.`)}</p>
    <label className="px-field">{t('Their WhatsApp number (optional)', 'رقم واتساب الخاص به (اختياري)')}
      <input type="tel" dir="ltr" inputMode="tel" autoComplete="off" maxLength={20} value={mobile} onChange={e => setMobile(e.target.value)} placeholder="+974 5555 1234"/></label>
    <div className="oa-invite-actions">
      <a className="px-button px-button-dark" href={href} target="_blank" rel="noopener noreferrer"><MessageCircle size={16} aria-hidden="true"/> {t('Send on WhatsApp', 'أرسل عبر واتساب')}</a>
      <button type="button" className="px-button px-button-outline" onClick={async () => {try {await navigator.clipboard.writeText(invite.url); setCopied(true);} catch {setCopied(false);}}}>
        {copied ? <Check size={16} aria-hidden="true"/> : <Copy size={16} aria-hidden="true"/>} {copied ? t('Link copied', 'نُسخ الرابط') : t('Copy link', 'انسخ الرابط')}</button>
    </div>
    <small>{t('The link works once, for the email above. Anyone who gets it can see the invitation, so send it only to this person.', 'الرابط يعمل مرة واحدة وللبريد أعلاه فقط. من يصله الرابط يرى الدعوة، فأرسله لهذا الشخص فقط.')}</small>
  </div>;
}
