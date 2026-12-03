'use client';
import {useState} from 'react';
import {useLocale} from 'next-intl';

export function EnquiryForm({propertyId}: {propertyId: string}) {
  const ar = useLocale() === 'ar';
  const [form, setForm] = useState({name: '', email: '', phone: '', message: '', consent: false});
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | string>('idle');
  return (
    <form onSubmit={async e => {
      e.preventDefault();
      setState('sending');
      const res = await fetch('/api/enquiry', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({...form, property: propertyId})});
      const json = await res.json().catch(() => ({}));
      setState(res.ok ? 'sent' : json.error ?? 'error');
    }}>
      <label className="px-field">{ar ? 'الاسم' : 'Name'}<input required maxLength={140} value={form.name} onChange={e => setForm({...form, name: e.target.value})}/></label>
      <label className="px-field">{ar ? 'البريد الإلكتروني' : 'Email'}<input type="email" maxLength={140} value={form.email} onChange={e => setForm({...form, email: e.target.value})}/></label>
      <label className="px-field">{ar ? 'الهاتف' : 'Phone'}<input type="tel" maxLength={30} value={form.phone} onChange={e => setForm({...form, phone: e.target.value})}/></label>
      <label className="px-field">{ar ? 'الرسالة' : 'Message'}<textarea rows={3} maxLength={2000} value={form.message} onChange={e => setForm({...form, message: e.target.value})}/></label>
      <label className="px-approval"><input type="checkbox" checked={form.consent} onChange={e => setForm({...form, consent: e.target.checked})}/> {ar ? 'أوافق على أن يتواصل معي المعلن بخصوص هذا العقار.' : 'I agree that the advertiser may contact me about this property.'}</label>
      <button className="px-button px-button-dark" disabled={state === 'sending' || state === 'sent'}>{state === 'sent' ? (ar ? 'تم الإرسال' : 'Sent') : (ar ? 'إرسال الاستفسار' : 'Send enquiry')}</button>
      {state !== 'idle' && state !== 'sending' && <p role="status" className="px-form-feedback">{state === 'sent' ? (ar ? 'شكراً، سيتواصل معك فريق المعلن.' : 'Thank you — the advertiser’s team will contact you.') : state}</p>}
    </form>
  );
}
