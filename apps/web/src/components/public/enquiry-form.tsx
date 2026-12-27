'use client';
import {modeText} from '@/lib/live-copy';
import {useState} from 'react';
import {useLocale} from 'next-intl';
import dynamic from 'next/dynamic';
import {useSession} from '@/lib/session-store';

const AuthDialog = dynamic(() => import('@/components/auth/auth-dialog').then(m => m.AuthDialog), {ssr: false});

/** Nobody needs an account to enquire (REG-01). The account is offered afterwards, with the details already given. */
export function EnquiryForm({propertyId, projectId, children}: {propertyId: string; projectId?: string; children?: React.ReactNode}) {
  const ar = useLocale() === 'ar';
  const t = (en: string, arabic: string) => modeText(en,arabic,ar);
  const {session, ready} = useSession();
  const user = session?.user;
  const [typed, setTyped] = useState<{name?: string; email?: string; phone?: string}>({});
  const [form, setForm] = useState({message: '', consent: false, marketing: false});
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [error, setError] = useState('');
  const [joining, setJoining] = useState(false);
  const name = typed.name ?? user?.fullName ?? '', email = typed.email ?? user?.email ?? '', phone = typed.phone ?? user?.mobile ?? '';

  async function send() {
    setError('');
    if (!email.trim() && !phone.trim()) return setError(t('Add a phone number or an email so the advertiser can reply.', 'أضف رقم هاتف أو بريداً إلكترونياً ليتمكن المعلن من الرد.'));
    setState('sending');
    const res = await fetch('/api/enquiry', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({...form, name, email, phone, property: propertyId, project: projectId, page: window.location.pathname})}).catch(() => null);
    if (res?.ok) return setState('sent');
    const json = await res?.json().catch(() => ({}));
    setError(json?.error ?? t('Your enquiry was not sent. Please try again.', 'لم يُرسل استفسارك. حاول مرة أخرى.'));
    setState('idle');
  }

  if (state === 'sent') return <div className="px-enquiry-sent" role="status">
    <p>{t('Sent. The advertiser’s team will contact you.', 'تم الإرسال. سيتواصل معك فريق المعلن.')}</p>
    {session?.authenticated
      // A full page load: the account page may have been prefetched while signed out, as a redirect to sign-in.
      ? <a href={`/${ar ? 'ar' : 'en'}/account#enquiries`}>{t('See your enquiries', 'عرض استفساراتك')}</a>
      : ready && <>
        <p>{t('Want to keep track of it? Your details are already filled in, so it takes one code.', 'هل تريد متابعته؟ بياناتك مُدخلة بالفعل، ويكفي رمز واحد.')}</p>
        <button type="button" className="px-button px-button-outline" onClick={() => setJoining(true)}>{t('Keep it in my account', 'احفظه في حسابي')}</button>
      </>}
    {joining && <AuthDialog open onOpenChange={setJoining} title={t('Keep track of your enquiry', 'تابع استفسارك')} identifier={phone.trim() || email.trim()} onDone={() => setJoining(false)}/>}
  </div>;

  return (
    <form onSubmit={e => {e.preventDefault(); void send();}}>
      {children}
      <label className="px-field">{t('Name', 'الاسم')}<input required autoComplete="name" maxLength={140} value={name} onChange={e => setTyped({...typed, name: e.target.value})}/></label>
      <label className="px-field">{t('Phone', 'الهاتف')}<input type="tel" dir="ltr" autoComplete="tel" maxLength={30} value={phone} onChange={e => setTyped({...typed, phone: e.target.value})}/></label>
      <label className="px-field">{t('Email', 'البريد الإلكتروني')}<input type="email" dir="ltr" autoComplete="email" maxLength={140} value={email} onChange={e => setTyped({...typed, email: e.target.value})}/></label>
      <label className="px-field">{t('Message', 'الرسالة')}<textarea rows={3} maxLength={2000} value={form.message} onChange={e => setForm({...form, message: e.target.value})}/></label>
      <label className="px-approval"><input type="checkbox" checked={form.consent} onChange={e => setForm({...form, consent: e.target.checked})}/> {projectId ? t('I agree that the developer may contact me about this project.', 'أوافق على أن يتواصل معي المطوّر بخصوص هذا المشروع.') : t('I agree that the advertiser may contact me about this property.', 'أوافق على أن يتواصل معي المعلن بخصوص هذا العقار.')}</label>
      <label className="px-approval"><input type="checkbox" checked={form.marketing} onChange={e => setForm({...form, marketing: e.target.checked})}/> {t('Send me news and offers from AqarPro. (optional)', 'أرسلوا لي أخبار وعروض عقار برو. (اختياري)')}</label>
      <button className="px-button px-button-dark" disabled={state === 'sending'}>{state === 'sending' ? t('Sending…', 'جارٍ الإرسال…') : t('Send enquiry', 'إرسال الاستفسار')}</button>
      {error && <p role="alert" className="gm-error">{error}</p>}
    </form>
  );
}
